"""Record the existing Story Quest replay at a fixed frame rate in desktop Chrome.

No account, microphone, or external video service. Needs Playwright, Chrome
with WebCodecs AVC support, NumPy, and FFmpeg. Keeps work files in a temp dir.
"""
import argparse
import base64
import json
import math
from pathlib import Path
import subprocess
import tempfile
import wave

import numpy as np
from playwright.sync_api import sync_playwright

STORY = Path(__file__).resolve().parents[1] / "story_quest"
HZ, FPS = 48000, 30
TICK = HZ // FPS
BOOT = r"""async ({route,fps,images})=>{
  const el=document.getElementById("magic")
  el.style.cssText="position:fixed;top:0;left:0;width:1440px;height:960px"
  let elapsed=0, tick, error
  window.requestAnimationFrame = cb => { tick=cb; return 1 }
  Object.defineProperty(performance,"now",{value:()=>elapsed})
  window.storyAsset=path=>images[path.slice(4,-5)]
  const magic=createMagic(el)
  if(!await magic.ready)throw new Error('The 3D stage needs WebGL and local illustrations')
  const frames=storyReel(route)
  const layers={}
  for(const name of new Set(frames.map(a=>a[1]))) {
    const im = new Image(); im.src=images[name]
    await im.decode()
    layers[name]=im
  }
  document.body.style.background="#16152d"
  const canvas=document.createElement('canvas')
  canvas.width=1440;canvas.height=1080
  const ctx=canvas.getContext("2d",{alpha:false,willReadFrequently:true})
  const chunks=[]
  const encoder=new VideoEncoder({
    output(chunk){const view=new Uint8Array(chunk.byteLength);chunk.copyTo(view);chunks.push(view)},
    error(e){error=e}
  })
  encoder.configure({codec:"avc1.420032",avc:{format:"annexb"},width:1440,height:1080,
    framerate:fps,bitrate:5350000,hardwareAcceleration:"prefer-software",latencyMode:"realtime"})
  const lastFrame=document.createElement('canvas')
  lastFrame.width=1440;lastFrame.height=960
  const save=lastFrame.getContext('2d',{alpha:false})
  const ease=t=>t>=1?1:t*t*(3-2*t)
  let previous, camera=storyCamera()
  window.capture=async({index,first,count})=>{
    const [key,art,mode,x,y]=frames[index]
    const [speaker,en,ko]=storyLines[key]
    const time=n=>n*1000/fps
    elapsed=time(first)
    magic.scene(art,mode,route)
    magic.cue(key)
    if(x)magic.guide(x,y)
    magic.power(key==='call'?1:0)
    const prev=previous
    const target=storyCamera(key), from=prev===art?camera:storyCamera()
    for(let j=0;j<count;++j){
      const n=first+j
      elapsed=time(n)
      tick(elapsed)
      const u=ease(j/(fps*storyMoveTime(key)))
      camera=target.map((v,i)=>from[i]+u*(v-from[i]))
      const [z,dx,dy]=camera
      ctx.save()
      ctx.setTransform(z,0,0,z,dx*1440,dy*960)
      ctx.drawImage(layers[art],0,0,1440,960)
      ctx.drawImage(el,0,0,1440,960)
      ctx.restore()
      if(prev && prev!==art && j<fps*.29) {
        ctx.globalAlpha=1-ease((j+1)/(fps*.29))
        ctx.drawImage(lastFrame,0,0)
        ctx.globalAlpha=1
      }
      if(j===count-1)save.drawImage(canvas,0,0)
      ctx.fillStyle="#1c1a39";ctx.fillRect(0,960,1440,120)
      ctx.fillStyle=speaker==="Luna"?"#d5bdff":"#ffdb77"
      ctx.fillRect(0,960,1440,2)
      ctx.textAlign='center'
      ctx.font='bold 28px Georgia'
      ctx.fillText(speaker,94,1029)
      ctx.font='bold 36px "Trebuchet MS", "Segoe UI",sans-serif'
      ctx.fillStyle="#fffbed"
      ctx.fillText(en,780,1011,1220)
      ctx.font='500 26px "Noto Sans KR","Malgun Gothic",sans-serif'
      ctx.fillStyle="#ded8fa"
      ctx.fillText(ko,780,1057,1220)
      if(n<10 || (index===frames.length-1 && j>=count-fps)){
        ctx.fillStyle="#18162e"
        ctx.globalAlpha=n<10?(1-n/10):(1-(count-j-1)/fps)
        ctx.fillRect(0,0,1440,1080)
        ctx.globalAlpha=1
      }
      if(error)throw error
      if(encoder.encodeQueueSize>6)await new Promise(resolve=>encoder.addEventListener('dequeue',resolve,{once:true}))
      const frame=new VideoFrame(canvas,{timestamp:Math.round(1000000*n/fps)})
      encoder.encode(frame,{keyFrame:j===0 || j%(fps*3)===0});frame.close()
    }
    previous=art
    await encoder.flush()
    const blob=new Blob(chunks)
    chunks.length=0
    return new Promise(resolve=>{const r=new FileReader();r.onload=()=>resolve(r.result.split(',')[1]); r.readAsDataURL(blob)})
  }
  return frames.map(f=>f[0])
}"""


def decode(name):
    raw = subprocess.check_output(["ffmpeg", "-v", "error", "-i", str(STORY / "audio" / (name + ".mp3")),
                                   "-ac", "2", "-ar", str(HZ), "-f", "f32le", "-"])
    return np.frombuffer(raw, dtype="<f4").reshape((-1, 2))


def audio(keys, path):
    lines = [decode(key) for key in keys]
    script = (STORY / "acting.js").read_text("utf8")
    acting = json.loads(script.split("window.storyActing = ")[1].strip().removesuffix(";"))
    counts = [math.ceil((len(samples) / HZ + acting[key]["gap"]) * FPS)
              for samples, key in zip(lines, keys)]
    length = sum(counts) * TICK
    bed = decode("moonlight")
    mix = np.tile(bed, (math.ceil(length / len(bed)), 1))[:length] * .23
    mix[-2*HZ:] *= np.linspace(1, 0, 2*HZ)[:, None]
    pos = 0
    effects = {}
    for count, voice, key in zip(counts, lines, keys):
        mix[pos:pos+len(voice)] += voice * .96
        cues = acting[key]["fx"].copy()
        if "after" in acting[key]:
            cues.append(acting[key]["after"])
        for name, when, gain in cues:
            if name not in effects:
                effects[name] = decode("fx-" + name)
            at = pos + round(when * HZ)
            clip = effects[name][:length-at]
            mix[at:at+len(clip)] += clip * gain
        pos += count * TICK
    mix *= min(1, .94 / np.max(np.abs(mix)))
    with wave.open(str(path), "wb") as out:
        out.setparams((2, 2, HZ, 0, "NONE", "NONE"))
        out.writeframes((np.clip(mix,-.98,.98)*32767).astype("<i2").tobytes())
    return counts


def record(browser, route, output, work):
    page = browser.new_page(viewport={"width":1440,"height":1080},reduced_motion="no-preference")
    page.goto((STORY / "lines.js").as_uri())
    page.set_content('<!doctype html><meta charset="utf-8"><canvas id="magic"></canvas>')
    for js in ("lines","reel","acting","luna-acting","story-rig","flight","map-prop","fairy","magic"):
        page.add_script_tag(content=(STORY/(js+".js")).read_text(encoding="utf8"))
    images = {p.stem: "data:image/webp;base64," + base64.b64encode(p.read_bytes()).decode()
              for p in (STORY/"art").glob("*.webp")}
    keys = page.evaluate(BOOT,dict(route=route, fps=FPS, images=images))
    counts = audio(keys, work/"track.wav")
    first = 0
    with (work/"story.h264").open("wb") as f:
        for i,(key,count) in enumerate(zip(keys,counts)):
            data = page.evaluate("spec=>window.capture(spec)",dict(index=i,first=first,count=count))
            f.write(base64.b64decode(data,validate=True))
            first += count
            print(route,key,first,flush=True)
    page.close()
    subprocess.run(["ffmpeg","-n","-v","error","-r",str(FPS),"-i",str(work/"story.h264"),
                    "-i",str(work/"track.wav"),"-c:v","copy","-c:a","aac","-b:a","160k",
                    "-movflags","+faststart",str(output)],check=True)


if __name__ == "__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("route",choices=("sky","garden"))
    parser.add_argument("output",type=Path)
    args=parser.parse_args()
    with tempfile.TemporaryDirectory() as tmp, sync_playwright() as pw:
        chrome=pw.chromium.launch(channel="chrome")
        record(chrome,args.route,args.output,Path(tmp))
        chrome.close()

"""Capture the story's own 3D title and two shelf portraits with a transparent WebGL stage."""
from pathlib import Path
import base64
from playwright.sync_api import sync_playwright

from build_preview import story_page

ROOT=Path(__file__).resolve().parents[1]
STORY=ROOT/'story_quest'

def capture():
    _,assets=story_page()
    imgs={key:url for key,url in assets.items() if key.startswith('art/')}
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel="chrome")
        page=browser.new_page(viewport={"width":1536,"height":1024})
        page.goto((STORY/"lines.js").as_uri())
        page.set_content('<!doctype html><meta charset="utf-8"><canvas id="stage" width="1536" height="1024"></canvas>')
        for name in ('lines','reel','acting','luna-acting','story-rig','flight','map-prop','fairy','magic'):
            page.add_script_tag(content=(STORY/(name+'.js')).read_text('utf8'))
        stills=page.evaluate("""async images=>{
          window.storyAsset=name=>images[name]
          const stage=document.querySelector('#stage')
          const cast=window.createStoryFairy(stage,()=>{})
          if(!await cast.ready)throw Error('WebGL unavailable')
          const c=stage.getContext('2d')
          cast.plate(c,'moon')
          cast.draw(c,'moon','cover',1.35,{key:'',sec:0,amplitude:0},1,false)
          const result={'title-3d':stage.toDataURL('image/webp',.92)}
          cast.dispose()
          let ms=0,tick
          Object.defineProperty(performance,'now',{value:()=>ms})
          window.requestAnimationFrame=callback=>{tick=callback;return 1}
          const player=window.createMagic(stage)
          if(!await player.ready)throw Error('WebGL unavailable')
          const poster=document.createElement('canvas')
          poster.width=540;poster.height=360
          for(const route of ['sky','garden']){
            player.scene(route,'shine',route);player.cue('promise')
            ms+=1840;tick(ms)
            poster.getContext('2d').drawImage(stage,0,0,540,360)
            result['ending-'+route]=poster.toDataURL('image/webp',.88)
          }
          return result
        }""",imgs)
        browser.close()
    for name,data in stills.items():
        if not data.startswith('data:image/webp;base64,'):
            raise ValueError('WebP rendering failed')
        (STORY/'art'/(name+'.webp')).write_bytes(base64.b64decode(data.split(',')[1]))

if __name__=='__main__':
    capture()

// The microphone is connected only to a volume meter. No recorder, network or storage.
;(() => {
  'use strict'
  window.createStorySound = (asset, onPower) => {
    const music = new Audio(asset('audio/moonlight.mp3'))
    const speech = new Audio()
    const tracks = new Map(), playing = new Set(), cues = []
    for(const name of ['bell','wings','paper','hinge','drop','splash','knock']){
      const clip=new Audio(asset('audio/fx-'+name+'.mp3'))
      clip.preload='auto'
      tracks.set(name,clip)
    }
    let ramp
    music.volume = .23
    music.loop = true
    music.preload = 'none'
    let ctx, muted=false, bgm=true, active=false, reading=false, token=0
    let micId=0, stream, analyser, frame, listening=false
    function unlock(){
      const AudioCtx = window.AudioContext || window.webkitAudioContext
      if (AudioCtx && !ctx) {
        try { ctx = new AudioCtx() } catch {}
      }
      if (ctx?.state === 'suspended') ctx.resume().catch(()=>{})
    }
    function mix(){
      cancelAnimationFrame(ramp)
      if(!active || muted || !bgm || listening || document.hidden) return music.pause()
      if(music.paused) music.play().catch(()=>{})
      const from=music.volume, target=reading ? .22 : .32
      const start=performance.now(), duration=reading?230:800
      function fade(now){
        const u=Math.min(1,Math.max(0,(now-start)/duration))
        music.volume=from+(target-from)*u*u*(3-2*u)
        if(u<1)ramp=requestAnimationFrame(fade)
      }
      if(from!==target)ramp=requestAnimationFrame(fade)
    }
    function hush(){
      for(const clip of playing)clip.pause()
      playing.clear()
    }
    function stop(){
      token++
      while(cues.length)clearTimeout(cues.pop())
      speech.onplaying=speech.onended=speech.onerror=null
      speech.pause()
      reading=false
      mix()
    }
    function say(key, rate, done, onStart, movie=false){
      stop()
      if(muted){onStart?.();return false}
      reading=true
      mix()
      const request=token
      let started=false,finished=false
      const finish=ok=>{
        if(request!==token || finished)return
        finished=true
        speech.onplaying=speech.onended=speech.onerror=null
        reading=false
        if(!started)onStart?.()
        mix()
        done(ok)
      }
      speech.src=asset('audio/'+key+'.mp3')
      speech.volume=.96
      speech.onplaying=()=>{
        if(started || request!==token)return
        started=true
        onStart?.(speech.currentTime)
        const track=window.storyActing[key]
        const list=track.fx.slice()
        if(movie && track.after)list.push(track.after)
        for(const [name,at,volume] of list){
          const play=()=>{if(token===request)fx(name,volume)}
          if(!at)play()
          else cues.push(setTimeout(play,1000*Math.max(0,at-speech.currentTime)/rate))
        }
      }
      speech.onended=()=>finish(true)
      speech.onerror=()=>finish(false)
      speech.playbackRate=rate
      speech.play().catch(()=>finish(false))
      return true
    }
    function fx(type,volume=.56){
      if(!active || muted || listening || document.hidden)return
      const sample=tracks.get(type)
      if(!sample)return
      const clip=playing.has(sample)?sample.cloneNode():sample
      playing.add(clip)
      clip.onended=clip.onerror=()=>playing.delete(clip)
      clip.volume=volume
      clip.currentTime=0
      clip.play().catch(()=>playing.delete(clip))
    }
    function cancelMic(){
      micId++
      cancelAnimationFrame(frame)
      stream?.getTracks().forEach(track=>track.stop())
      stream=null
      analyser?.disconnect()
      analyser=null
      listening=false
      onPower(0)
      mix()
    }
    async function listen(ready,finish){
      cancelMic()
      stop()
      hush()
      unlock()
      listening=true
      mix()
      const id=micId
      const complete=state=>{ if(id===micId){ cancelMic(); finish(state) } }
      try{
        if(!ctx || !navigator.mediaDevices?.getUserMedia) return complete('unavailable')
        const source=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}})
        if(id!==micId){ source.getTracks().forEach(t=>t.stop()); return }
        stream=source
        analyser=ctx.createAnalyser()
        analyser.fftSize=1024
        ctx.createMediaStreamSource(stream).connect(analyser)
        const samples=new Float32Array(analyser.fftSize)
        const start=performance.now()
        let last=start, voiced=0, quiet=0
        ready()
        function tick(now){
          if(id!==micId) return
          analyser.getFloatTimeDomainData(samples)
          let sum=0
          for(const x of samples) sum+=x*x
          const volume=Math.sqrt(sum/samples.length)
          const dt=Math.min(80,now-last);last=now
          if(volume>.014){ voiced+=dt;quiet=0 }else quiet+=dt
          onPower(Math.min(1,volume*10+voiced/1050))
          if((voiced>240 && quiet>490) || (voiced>380 && now-start>3500)) return complete('ok')
          if(now-start>8000) return complete(voiced>180?'ok':'quiet')
          frame=requestAnimationFrame(tick)
        }
        frame=requestAnimationFrame(tick)
      }catch {complete('unavailable')}
    }
    return {
      start(){active=true;unlock();mix()},
      pause(){active=false;cancelMic();stop();hush()},
      setMute(v){ muted=v; if(v){stop();hush()} mix() },
      setMusic(v){ bgm=v;mix() },
      fx,stop,hush,say,listen,cancelMic,
      get muted(){return muted}, get music(){return bgm}, get listening(){return listening}
    }
  }
})();

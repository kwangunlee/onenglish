// Extract a jaw envelope from the same clip the browser plays. No audio is routed
// through a second output. The media clock also tracks rate changes and pauses.
async function speechShape(src){
  const Offline=window.OfflineAudioContext||window.webkitOfflineAudioContext
  if(!Offline)return null
  const bytes=src.startsWith('data:')?
    Uint8Array.from(atob(src.slice(src.indexOf(',')+1)),v=>v.charCodeAt(0)).buffer:
    await (await fetch(src,{credentials:'same-origin'})).arrayBuffer()
  const buffer=await new Offline(1,1,16000).decodeAudioData(bytes)
  const pcm=buffer.getChannelData(0),hop=Math.round(.016*buffer.sampleRate)
  const n=Math.ceil(pcm.length/hop),energy=new Float32Array(n),round=new Float32Array(n)
  for(let i=0;i<n;i++){
    const end=Math.min(pcm.length,(i+2)*hop)
    let sum=0,diff=0
    for(let k=i*hop;k<end;k++){
      sum+=pcm[k]*pcm[k]
      diff+=(pcm[k]-(pcm[k-1]||0))**2
    }
    energy[i]=Math.sqrt(sum/(2*hop))
    // Bright, noisy consonants use less jaw excursion than voiced vowels.
    round[i]=Math.min(1,Math.max(0,1.33-2.6*Math.sqrt(diff/(sum+.00001))))
  }
  const high=Math.max(.016,energy.slice().sort()[Math.floor(.93*n)])
  return time=>{
    const i=Math.min(n-1,Math.max(0,Math.floor((time+.018)*buffer.sampleRate/hop)))
    const level=Math.min(1,Math.max(0,energy[i]/high-.04))
    return [Math.sqrt(level)*(.84+.16*round[i]),round[i]]
  }
}

function companion(canvas,id,options){
  if(!canvas||!['luna','luna_adult','rocky','mochi','zoom'].includes(id))return
  const c=canvas.getContext('2d',{alpha:false})
  if(!c)return
  const host=canvas.closest('.actor'),toggle=host.querySelector('.motion')
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)')
  const background=document.createElement('canvas')
  background.width=background.height=512
  const painter=background.getContext('2d')
  const size=Math.min(640,Math.max(320,Math.round(host.clientWidth*(devicePixelRatio||1)*1.35)))
  canvas.width=canvas.height=size
  c.setTransform(size/512,0,0,size/512,0,0)
  const clamp=(x,min=0,max=1)=>Math.max(min,Math.min(max,x))
  const start=performance.now()/1000
  const rect=()=>canvas.getBoundingClientRect()
  let stopped=false,frozen=reduced.matches,visible=true,frame=0,lastFrame=0
  try{frozen=sessionStorage.getItem('oe-motion')==='off'||(reduced.matches&&sessionStorage.getItem('oe-motion')!=='on')}catch{}
  let nodAt=-10
  const action=reactions(id,options,host)
  const dimension=host.querySelector('.dimension')
  const owner=host.closest('#oe')
  let toy,has3D=true,prefer3D=true,hasSpoken=!!options.review
  try{prefer3D=sessionStorage.getItem('oe-display')!=='2d'}catch{}
  function display(){
    const which=toy?'3d':'2d'
    const target=toy?'2D':'3D'
    if(host.dataset.display!==which){
      if(toy)drawDepthScenery(painter,id)
      else drawScenery(painter,id)
    }
    host.dataset.display=which
    dimension.textContent=which.toUpperCase()
    dimension.title=target+'로 보기'
    dimension.setAttribute('aria-label',dimension.title)
    dimension.hidden=!has3D
  }
  function discard(){
    if(!owner.toyCache)return
    clearTimeout(owner.toyCache.expire)
    owner.toyCache.toy.dispose()
    owner.toyCache=null
  }
  function setupToy(){
    if(owner.toyCache&&owner.toyCache.id!==id)discard()
    if(prefer3D&&has3D){
      try{
        if(!owner.toyCache)owner.toyCache={id,toy:createToyStage(id,size)}
        clearTimeout(owner.toyCache.expire)
        toy=owner.toyCache.toy
      }catch{
        has3D=false
        toy=null
      }
    }else toy=null
    display()
  }
  let blinkAt=start+1.5+Math.random()*1.9,pointAt=-10,lookX=0,lookY=0
  let player=null,shape=null,deviceVoice=false,echo=false,recording=false,thinking=false
  let soundAt=start,lastSource='',lastTrack=null
  let micContext,meter,samples
  const p={t:0,breath:0,turn:0,tilt:0,nod:0,blink:0,think:0,listen:0,happy:0,
    talk:0,round:0,wave:0,gazeX:0,gazeY:0}
  action.reset(p)
  const now=()=>performance.now()/1000
  function react(event){
    if(!frozen&&!stopped)action.trigger(event,now())
  }
  function state(){
    const mode=thinking?'thinking':recording||echo?'listening':player||deviceVoice?'speaking':'idle'
    host.dataset.state=mode
    host.querySelector('.turn-label').textContent={thinking:'생각 중',listening:'듣고 있어요',speaking:'말하는 중',idle:''}[mode]
  }
  function quiet(){
    player=shape=null
    echo=deviceVoice=false
    state()
  }
  function say(audio,src,ownRecording=false){
    if(stopped)return
    player=audio
    echo=ownRecording
    deviceVoice=!audio
    soundAt=now()
    if(ownRecording)react('listening')
    else if(hasSpoken||(!options.greet&&!options.answered))react('repeat')
    hasSpoken=true
    state()
    if(ownRecording||!src||frozen)return
    if(lastSource!==src){
      lastSource=src
      lastTrack=speechShape(src).catch(()=>null)
    }
    lastTrack.then(track=>{if(!stopped&&player===audio)shape=track})
  }
  function listen(stream){
    recording=!!stream
    state()
    if(micContext)micContext.close().catch(()=>{})
    micContext=meter=samples=null
    if(!stream||frozen)return
    react("listening")
    try{
      micContext=new AudioContext()
      meter=micContext.createAnalyser()
      meter.fftSize=1024
      samples=new Float32Array(meter.fftSize)
      // Only meter the already-authorized stream while recording. Never monitor into speakers.
      micContext.createMediaStreamSource(stream).connect(meter)
    }catch{meter=null}
  }
  function draw(){
    c.drawImage(background,0,0,512,512)
    c.save()
    if(toy){
      try{toy.draw(c,p)}
      catch{
        toy=null
        has3D=false
        discard()
        display()
        c.drawImage(background,0,0,512,512)
      }
    }
    if(!toy){
      if(id==='zoom')drawRacer(c,p,drawFace)
      else if(id==='rocky'||id==='mochi')drawPlush(c,id,p,drawFace)
      else drawLuna(c,p,drawFace)
    }
    c.restore()
    drawReaction(c,id,p)
  }
  function tick(ms){
    if(stopped||!visible||document.hidden||frozen)return
    if(!canvas.isConnected){close();return}
    frame=requestAnimationFrame(tick)
    if(ms-lastFrame<30)return
    const dt=clamp((ms-lastFrame)/1000,.008,.09),t=ms/1000
    lastFrame=ms
    const ease=(key,value,tau)=>p[key]+=(value-p[key])*(1-Math.exp(-dt/tau))
    const pulse=(from,len)=>Math.sin(Math.PI*clamp((t-from)/len))**2
    const playing=player&&!player.paused&&!player.ended&&player.readyState>=2
    const voiceTime=playing?player.currentTime:t-soundAt
    let mouth=0,round=0
    if(!echo&&(playing||deviceVoice)){
      if(shape&&playing)[mouth,round]=shape(voiceTime)
      else{
        mouth=.38+.24*Math.sin(voiceTime*23)+.19*Math.sin(voiceTime*41)
        round=.43+.4*Math.cos(voiceTime*14)
      }
    }
    ease('talk',clamp(mouth),mouth>p.talk?.029:.047)
    ease('round',round,.058)
    ease('listen',recording||echo?1:0,.19)
    ease('think',thinking?1:0,.2)
    if(meter){
      meter.getFloatTimeDomainData(samples)
      let power=0
      for(const v of samples)power+=v*v
      if(power/samples.length>.00012&&t-nodAt>1.55)nodAt=t
    }else if((recording||echo)&&t-nodAt>2.5)nodAt=t
    if(t-blinkAt>.18)blinkAt=t+2.2+Math.random()*3.25
    p.blink=pulse(blinkAt,.165)
    p.nod=pulse(nodAt,.52)+.3*pulse(nodAt+.51,.36)
    p.t=t
    p.breath=Math.sin(t*1.87)
    const focus=clamp((pointAt+1.8-t)*2)
    p.gazeX=focus*lookX+.46*p.think+.11*Math.sin(t*.93)
    p.gazeY=focus*lookY-.89*p.think+.06*p.breath
    // Let stressed syllables move the head slightly between bigger actions.
    const stress=p.talk*(1-p.listen)*(1-p.think)
    p.tilt=.037*Math.sin(t*1.63)+p.listen*.087-.077*p.think+.028*p.happy+.023*stress
    p.nod+=.085*stress
    action.update(p,t,dt,focus)
    draw()
  }
  function schedule(){
    cancelAnimationFrame(frame)
    if(!stopped&&!frozen&&visible&&!document.hidden)frame=requestAnimationFrame(tick)
  }
  function point(e){
    if(frozen)return
    const r=rect()
    lookX=clamp((e.clientX-r.left)/r.width*2-1,-1,1)
    lookY=clamp((e.clientY-r.top)/r.height*2-1,-1,1)
    pointAt=performance.now()/1000
  }
  function greet(){
    if(frozen||thinking||recording)return
    react('tap')
  }
  function controls(){
    toggle.setAttribute('aria-label',frozen?'캐릭터 움직임 켜기':'캐릭터 움직임 멈추기')
    toggle.title=toggle.getAttribute('aria-label')
    toggle.classList.toggle('paused',frozen)
    canvas.parentElement.disabled=frozen
    host.dataset.motion=frozen?'off':'on'
  }
  function pause(){
    frozen=!frozen
    try{sessionStorage.setItem('oe-motion',frozen?'off':'on')}catch{}
    if(frozen){
      action.reset(p)
      Object.assign(p,{breath:0,listen:0,think:0,blink:0,talk:0,round:0,wave:0,happy:.12,nod:0,tilt:0,turn:0,gazeX:0,gazeY:0})
      draw()
    }else greet()
    controls()
    schedule()
  }
  const visibility=typeof IntersectionObserver==='function'?new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting
    schedule()
  }):null
  function close(){
    if(stopped)return
    stopped=true
    cancelAnimationFrame(frame)
    visibility?.disconnect()
    document.removeEventListener('visibilitychange',schedule)
    canvas.removeEventListener('pointermove',point)
    canvas.removeEventListener('pointerdown',point)
    canvas.parentElement.onclick=toggle.onclick=dimension.onclick=null
    // Reuse the same GPU objects when Streamlit mounts the next utterance.
    if(owner.toyCache)owner.toyCache.expire=setTimeout(discard,2200)
    listen(null)
    quiet()
    lastTrack=null
    lastSource=''
  }
  setupToy()
  dimension.onclick=()=>{
    prefer3D=!toy
    try{sessionStorage.setItem('oe-display',prefer3D?'3d':'2d')}catch{}
    setupToy()
    draw()
  }
  draw()
  if(options.greet)react('start')
  else if(options.answered)react('answer')
  state()
  controls()
  toggle.hidden=false
  canvas.hidden=false
  canvas.parentElement.onclick=greet
  toggle.onclick=pause
  canvas.addEventListener('pointermove',point)
  canvas.addEventListener('pointerdown',point)
  document.addEventListener('visibilitychange',schedule)
  visibility?.observe(canvas)
  schedule()
  return {say,quiet,listen,close,think(){thinking=true;react('thinking');state()}}
}

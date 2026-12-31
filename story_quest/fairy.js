// Real-time story choreography. Positions are in the 1536 × 1024 illustration.
// The face, body, cloth and wings use separate joints in local 3D coordinates.
;(()=>{
  'use strict'
  const {sin,cos,min,max,PI}=Math
  const bound=x=>min(1,max(0,x))
  const ramp=(x,a,b)=>{const n=bound((x-a)/(b-a));return n*n*(3-2*n)}
  const hold=(s,a,b,c,d)=>ramp(s,a,b)*(1-ramp(s,c,d))
  const lerp=(a,b,u)=>a+u*(b-a)
  const sets=['alley','moon','fork','garden','sky']
  const picture=name=>{
    const im=new Image()
    const path='art/'+name+'.webp'
    im.src=window.storyAsset?window.storyAsset(path):path
    return im
  }
  function pose(art,mode,t,key,s,rate,amplitude,fixed,hover){
    const e=window.lunaExpression(art,mode,t,s,key,amplitude)
    const {concern,surprise,curious,joy,voice}=e
    const dur=window.storyActing[key]?.duration||3.5
    const u=bound(s/dur)
    const life=hold(s,0,.31,dur-.28,dur+.28)
    const gasp=window.storyActing.two.beats.gasp
    const wave=sin(t*1.79+.37*sin(t*.68))
    const bob=sin(t*2.82-.65+.46*sin(1.71*t))
    let x=340,y=435,scale=77,face=.43,look=0,roll=-.21,lean=.09,bank=.02
    let turn=0,depth=0,focus=.14
    if(mode==='cover'){
      x=730;y=412;scale=122
      face=.14+.49*hold(t%7,2.12,2.85,4.76,5.42)
      look=.032+face*.29;roll=-.12;lean=.04
      e.dx=face*1.07;e.dy=.34*face
    }else if(art==='alley'){
      x=1110;y=386;scale=93;face=-.43;roll=.225
      look=.08
      if(key==='rain'){
        const hear=hold(s,.03,.45,1.38,2.1)+.79*hold(s,3.16,3.6,4.28,5.07)
        face+=.31*hear
        look+=.21*hold(s,2.20,2.58,3.12,3.6)-.17*hear
        bank=.116*hear;depth=.41*hear
      }else if(key==='gate'){
        const ask=hold(s,0,.30,.69,1.42)
        face+=.45*ask-.13*life;e.dx=lerp(e.dx,0,ask)
      }else if(key==='empty'){
        const down=ramp(s,1.26,2.13)
        look+=.31*down;face+=.18*down;lean+=.19*down;roll+=.18*down
        x-=64*down;y+=37*down-25*surprise
      }
    }else if(art==='moon'){
      x=452;y=372;scale=102;face=.46;look=.24;roll=-.36;lean=.19
      if(key==='two'){
        const up=hold(s,.26,.55,.83,1.26)
        const back=hold(s,.052,.31,.42,1.05)+.87*hold(s,gasp-.02,gasp+.25,gasp+.37,gasp+1.12)
        const point=hold(s,2.45,3.1,3.85,4.60)
        look-=.58*up+.12*back;face+=.13*up-.27*hold(s,2.25,2.71,3.04,3.72)
        roll+=.27*back-.056*point
        x-=43*back-18*point;y-=46*back-17*point;lean-=.25*back;depth=.54*back
      }
      if(key==='moon'||key==='above'){
        const high=key==='above'
        look+=(high?-.54:.048)*life
        roll+=(high?.22:-.088)*life;x+=32*life;y+=(high?-33:13)*life
      }
      if(mode==='reveal'){
        const a=key==='hello'?s:key==='pip'?5.08+s:t
        const leap=hold(a,.04,.36,.57,1.3)
        const up=ramp(a,.16,.87)
        const worry=hold(a,2.81,3.67,4.72,5.37)
        x+=-47*leap+29*worry;y+=-39*leap-8*up+24*worry
        roll+=.22*leap+.12*up-.13*worry
        face+=.105*up-.095*leap;look-=.36*up-.199*ramp(a,.87,2.15)
        lean+=-.16*leap+.07*worry;depth=.43*worry
      }
    }else if(art==='map'){
      x=686;y=344;scale=154
      face=.32*e.dx;look=.185*e.dy;lean=0;roll=0;focus=.03
    }else if(art==='fork'){
      const opening=key==='open'||(!key&&t<2.6)
      const rotate=opening?0:ramp(s,.025,.89)
      const left=key==='choose'?hold(s,1.14,1.59,2.42,2.93):0
      const right=key==='choose'?hold(s,2.72,3.32,4.14,4.98):0
      x=769-33*sin(rotate*PI);y=672-59*sin(rotate*PI);scale=70
      roll=.09*sin(rotate*PI)+.041*left-.041*right;lean=.015
      turn=PI*(1-rotate);depth=.75*sin(rotate*PI)
      face=-.54*left+.54*right-.37*sin(rotate*PI)
      e.dx=right-left;e.dy=-.57*right
      look=-.13*(1-rotate)-.19*right
    }else{
      const show=key==='brave'||key==='order'||key==='call'
      const toChild=show?hold(s,0,.39,dur-.28,dur+.26):0
      const welcome=mode==='shine'?ramp(t,.12,1.23):0
      const high=key==='star'?life:key==='signal'?.63*life:0
      x=301+23*welcome;y=432-17*welcome;scale=75
      face=.49-.47*toChild+.08*high;look=.08-.35*high+.14*concern
      e.dx=lerp(e.dx,.04,toChild)
      roll=-.23+.15*toChild-.055*welcome
      y-=22*joy+23*surprise;depth=.64*toChild
      if(mode==='shine'){
        const follow=hold(t,.30,1.3,3.36,5.12)
        look-=.28*follow;e.dy-=.64*follow;x-=36*follow
      }
    }
    // Attention shifts to the reader's pointer only in the quiet parts of a shot.
    const attend=hover.strength*(mode==='cover'?1:art==='fork'&&turn>0?0:.78*ramp(s,dur+.2,dur+.56))
    const gazeX=Math.tanh((hover.x-x)/390),gazeY=Math.tanh((hover.y-y)/315)
    face=lerp(face,.53*gazeX,attend);look=lerp(look,.28*gazeY,attend)
    e.dx=lerp(e.dx,gazeX,attend);e.dy=lerp(e.dy,gazeY,attend)
    if(art!=='map'){
      x+=(art==='fork'?4:10)*wave
      y+=(art==='fork'?5:12)*bob+3*sin(t*4.21)
      roll+=.026*sin(2.24*t+.6);face+=.033*wave
      depth+=.1*wave
    }
    const nod=life*(.032*sin(5.21*s)+.045*voice)
    const yaw=face
    return {...e,art,mode,t,key,sec:s,rate,amplitude,x,y,scale,turn,depth,lean,roll,
      yaw,pitch:look+nod,tilt:bank+.047*wave+.071*concern,
      wave:0,listen:surprise+.52*curious,think:curious*.79,shy:.34*concern,
      flourish:0,cheer:joy,bounce:surprise*.65,nod,breath:sin(2.24*t),
      talk:fixed?0:bound(max(voice*1.18,.89*surprise)),round:max(e.round,surprise),
      soft:bound(1.16*concern+.52*surprise),happy:bound(.16+.79*joy-.27*concern),
      gazeX:e.dx*.85,gazeY:e.dy*.8,blink:fixed?0:e.blink,focus}
  }
  function makeStage(small,texture){
    const {getThree,makeToyKit,studioLight,buildFairy3D}=window.storyRig
    const T=getThree()
    const canvas=document.createElement('canvas')
    const flags={alpha:true,antialias:true,powerPreference:'low-power'}
    let gl=canvas.getContext('webgl2',flags)||canvas.getContext('webgl',flags)
    if(!gl)throw Error('WebGL unavailable')
    const ext=gl.getExtension('WEBGL_debug_renderer_info')
    const reduced=ext && /swiftshader|llvmpipe|software|basic render|warp/i.test(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL))
    if(reduced){
      gl.getExtension('WEBGL_lose_context')?.loseContext()
      const low=document.createElement('canvas')
      flags.antialias=false
      gl=low.getContext('webgl2',flags)||low.getContext('webgl',flags)
      if(!gl)throw Error('WebGL unavailable')
    }
    const renderer=new T.WebGLRenderer({...flags,context:gl,canvas:gl.canvas})
    renderer.setSize(reduced?304:small?584:896,reduced?304:small?584:896,false)
    renderer.setClearColor(0,0)
    const scene=new T.Scene()
    const base=new T.Group(),root=new T.Group()
    scene.add(base,root)
    const kit=makeToyKit(T,root),move=buildFairy3D(kit)
    const rig=kit.rig
    const flight=window.createStoryFlight(kit,rig)
    const map=texture?window.createStoryMap({...kit,root:base},texture):null
    const perspective=new T.PerspectiveCamera(2*Math.atan(4.1/14)*180/PI,1,.1,35)
    perspective.position.set(0,-1.2,14)
    const ortho=new T.OrthographicCamera(-4.1,4.1,2.9,-5.3,.1,30)
    ortho.position.z=14
    const hemi=new T.HemisphereLight(0xfff2ff,0xffc7b0,1.94)
    const key=new T.DirectionalLight(0xffeed9,2.08)
    const edge=new T.DirectionalLight(0xffe6ff,3.35)
    const fill=new T.DirectionalLight(0xb6caff,.85)
    key.position.set(-3.8,5,6.2);edge.position.set(3.5,3.7,-4.2);fill.position.set(4,.54,4)
    const warm=new T.PointLight(0xffc560,3,10,1.7)
    scene.add(hemi,key,edge,fill,warm)
    if(!reduced){
      renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
      key.castShadow=true;key.shadow.mapSize.set(1024,1024)
      Object.assign(key.shadow.camera,{left:-3.85,right:3.85,top:3.7,bottom:-4.4,near:1,far:18})
      key.shadow.normalBias=.023;key.shadow.bias=-.00044;key.shadow.radius=3.45
      if(renderer.capabilities.isWebGL2 && gl.getExtension('EXT_color_buffer_float')){
        scene.environment=studioLight(T)
        hemi.intensity=.87;key.intensity=1.83;fill.intensity=.41;edge.intensity=2.65
      }
    }
    const pin=new T.Vector3(),warmMap=new T.Color(0xfff6e0),cold=new T.Color(0xe3daff)
    const storage=document.createElement('canvas')
    storage.width=storage.height=gl.canvas.width
    const frame=storage.getContext('2d',{willReadFrequently:true})
    let last=-1,lastKey='',lastArt=''
    return {
      gl,renderer,reduced,rig,
      paint(c,p){
        const {x,y,scale:q,t,art}=p,close=art==='map'
        const camera=close?ortho:perspective
        const render=art!==lastArt||lastKey!==p.key||t<last||t-last>=(reduced?.04:.0160)
        if(render){
          last=t;lastArt=art;lastKey=p.key
          move(p);kit.pose(p)
          root.position.z=p.depth
          root.rotation.set(p.lean,p.turn,p.roll,'ZXY')
          // A turn starts at the eyes. The shoulders arrive a little later.
          const follow=.069*sin(t*2.27-.52)+p.roll*.087-.085*p.surprise
          rig.body.rotation.y=p.yaw*.48+follow
          rig.neck.rotation.y=p.yaw*.52-follow
          rig.neck.rotation.x=p.pitch-p.lean+.024*sin(2*t+.8)
          rig.neck.rotation.z=-p.tilt-.63*p.roll+.04*p.joy
          rig.dress.rotation.z=.064*sin(t*2.2)-.13*p.roll
          rig.dress.rotation.y=-.08*sin(t*2.27-1.05)-.04*p.yaw
          flight(p);map?.(p)
          edge.color.copy(art==='garden'||art==='moon'?warmMap:cold)
          warm.position.set(art==='alley'?-3:3.2,art==='moon'&&p.mode!=='reveal'?-3:-.6,2.1)
          warm.intensity=close?.65:p.mode==='shine'?4.1+1.7*sin(4*t):p.mode==='reveal'?4.6:1.77
          renderer.render(scene,camera)
          // Keep a stable last frame across the browser's WebGL buffer swaps.
          frame.globalCompositeOperation='copy';frame.drawImage(gl.canvas,0,0)
          rig.clip.getWorldPosition(pin).project(camera)
        }
        if(art==='alley'||art==='moon'||art==='fork'){
          const ground=art==='alley'?784:art==='fork'?942:p.mode==='cover'?882:770
          const size=min(1.2,max(.33,1-(ground-y-q*3.6)/340))
          c.save();c.translate(x+p.roll*q*2,ground);c.scale(q*1.69*size,q*.27*size)
          const g=c.createRadialGradient(0,0,0,0,0,1)
          g.addColorStop(0,'rgba(23,15,71,'+.45*size+')');g.addColorStop(1,'rgba(36,14,81,0)')
          c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
        }
        c.save()
        c.imageSmoothingEnabled=true
        c.imageSmoothingQuality='medium'
        c.drawImage(storage,x-4.1*q,y-2.9*q,8.2*q,8.2*q)
        c.restore()
        if(Math.cos(p.turn+p.yaw)>.55){
          // Resolve the location of the hairpin from the posed skeleton.
          const px=x+pin.x*q*4.1,py=y+(1.2-pin.y*4.1)*q
          const sparkle=.11+.23*(.5+.5*sin(3.82*t))+.14*p.surprise
          c.save();c.globalCompositeOperation='screen';c.globalAlpha=sparkle
          const g=c.createRadialGradient(px,py,0,px,py,.8*q)
          g.addColorStop(0,'#ffdd69');g.addColorStop(1,'#fd922900')
          c.fillStyle=g;c.fillRect(px-q,py-q,q*2,q*2)
          c.restore()
        }
      },
      dispose(){
        const resources=new Set()
        scene.traverse(m=>{
          if(m.geometry)resources.add(m.geometry)
          if(m.material){
            resources.add(m.material)
            for(const v of Object.values(m.material))if(v?.isTexture)resources.add(v)
          }
        })
        resources.forEach(x=>x.dispose())
        scene.environment?.dispose()
        key.shadow.dispose();renderer.dispose()
        renderer.forceContextLoss()
      }
    }
  }

  window.createStoryFairy=(output,refresh)=>{
    const plates={},pointer={strength:0,x:760,y:510,time:-3000}
    const media=sets.map(name=>{plates[name]=picture('bg-'+name);return plates[name]})
    const rawFile=location.protocol==='file:'&&!window.storyAsset
    const paper=rawFile?null:picture('map')
    if(paper)media.push(paper)
    let stage,disposed=false,active=false,prev=0
    function state(value){
      active=value
      output.dataset.luna=value?'3d':'illustration'
    }
    const target=output.parentElement
    function point(event){
      const rect=output.getBoundingClientRect()
      pointer.x=(event.clientX-rect.left)*1536/rect.width
      pointer.y=(event.clientY-rect.top)*1024/rect.height
      pointer.time=performance.now()
    }
    target?.addEventListener('pointermove',point,{passive:true})
    target?.addEventListener('pointerdown',point,{passive:true})
    const ready=Promise.all(media.map(im=>im.decode())).then(()=>{
      if(disposed)return
      if(paper){
        const bg=document.createElement('canvas')
        bg.width=1536;bg.height=1024
        const brush=bg.getContext('2d')
        brush.filter='blur(7px)'
        brush.drawImage(plates.moon,-288,-77,1850,1234)
        plates.map=bg
      }
      stage=makeStage(output.clientWidth<630,paper)
      if(disposed){stage.dispose();return}
      stage.gl.canvas.addEventListener('webglcontextlost',()=>{state(false);refresh()})
      state(true);refresh()
      return true
    }).catch(err=>{
      state(false);console.warn('Story Quest illustration mode',err)
      if(!disposed)refresh()
      return false
    })
    return {
      ready,get active(){return active},
      plate(c,art){
        if(!active||!plates[art]||disposed||stage.gl.isContextLost())return false
        c.drawImage(plates[art],0,0,1536,1024)
        return true
      },
      draw(c,art,mode,t,act,rate,fixed){
        const now=performance.now()
        pointer.strength=lerp(pointer.strength,fixed?0:1-ramp(now-pointer.time,850,2050),1-Math.exp(-min(100,now-prev)/120))
        prev=now
        const p=pose(art,mode,t,act.key,fixed?act.u:act.sec,rate,act.amplitude,fixed,pointer)
        stage.paint(c,p)
      },
      dispose(){
        disposed=true;stage?.dispose()
        target?.removeEventListener('pointermove',point);target?.removeEventListener('pointerdown',point)
      }
    }
  }
})()

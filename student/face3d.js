// Rounded eye sockets and a curved lip surface, parented to the skull.
function makeToyFace(kit,head,o){
  const {T,group,mesh,oval,mat,tube}=kit
  const {eyesY=0,eyesZ=1,eyeYaw=.28,gap=.60,eye=.25,browZ=eyesZ-.045,
    lip=.3,lipY=-.55,lipZ=1.1,lipPitch=0,blue=false,lashes=false,brows=true}=o
  const eyes=[]
  const pearl=new T.MeshBasicMaterial({color:0xfffefc})
  const ink=mat(blue?0x0f233c:0x39192b,{roughness:.77})
  // The iris and pupil share one convex surface so the rim never separates
  // when the character looks sideways. Warm radial fibres catch the lower light.
  const cap=new T.SphereGeometry(1,64,36,0,Math.PI*2,0,Math.PI*.5)
  const colors=[],pos=cap.attributes.position
  const limbal=new T.Color(blue?0x092344:0x291121),inner=new T.Color(0x130c1d)
  const tint=new T.Color(blue?0x368aaa:o.purple?0x985193:0x87411b)
  const light=new T.Color(blue?0x94eaff:o.purple?0xffb688:0xffbb69)
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=-pos.getZ(i),r=Math.hypot(x,y-.056)
    const a=Math.atan2(y,x),fibre=.04*Math.sin(a*37)+.034*Math.cos(a*28)
    const hue=tint.clone().lerp(light,Math.max(.04,-.53*y+fibre))
    hue.lerp(limbal,T.MathUtils.smoothstep(Math.hypot(x,y),.83,1))
    hue.lerp(inner,1-T.MathUtils.smoothstep(r,.637,.702))
    colors.push(hue.r,hue.g,hue.b)
  }
  cap.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  cap.rotateX(Math.PI/2)
  const iris=mat(0xffffff,{vertexColors:true,roughness:.24})
  const highlight=new T.MeshBasicMaterial({color:0xffe3bc})
  for(const s of [-1,1]){
    const socket=group(head,s*gap,eyesY,eyesZ)
    socket.rotation.y=s*eyeYaw
    socket.rotation.x=o.eyePitch||0
    const lids=group(socket,0,0,.022)
    lids.scale.setScalar(eye)
    const sclera=blue?ink:mat(0xfff5f3,{roughness:.36})
    oval(lids,ink,0,.026,0,1.06,1.09,.34)
    oval(lids,sclera,0,-.042,.033,1.022,1.035,.392)
    const focus=group(lids,0,0,.20)
    mesh(focus,cap,iris).scale.set(.9,.975,.436)
    oval(focus,pearl,-.271,.362,.392,.174,.165,.042)
    oval(focus,pearl,-.033,.485,.384,.064,.062,.03)
    oval(focus,highlight,.418,-.472,.334,.076,.072,.025)
    if(lashes){
      for(const [x,y] of [[.92,.36],[.74,.65]]){
        tube(lids,ink,[[s*x,y,.035],[s*(x+.18),y+.057,.06],[s*(x+.29),y+.21,.082]],.071)
      }
    }
    const wink=tube(socket,ink,[[-eye*.86,0,.066],[0,eye*.22,.086],[eye*.86,0,.066]],.023)
    const brow=group(head,s*gap,eyesY+1.45*eye,browZ)
    if(brows){
      brow.rotation.y=s*eyeYaw
      const style=mat(o.purple?0x985573:0x7e3c20)
      const line=tube(brow,style,[[-eye*.55,0,0],[-eye*.12,.056,.018],[eye*.14,.052,.018],[eye*.53,0,0]],.03)
      for(const side of [-1,1])oval(brow,style,side*eye*.535,0,0,.03,.03,.03)
      line.castShadow=false
    }
    for(const part of [socket,brow])part.traverse(m=>{m.castShadow=false})
    eyes.push({s,lids,focus,wink,brow})
  }
  const mouth=group(head,0,lipY,lipZ+.027)
  mouth.rotation.x=lipPitch
  // The jaw and lip corners move independently. Each band conforms to the muzzle.
  const bands=[]
  const steps=20
  function band(color,z){
    const geometry=new T.PlaneGeometry(1,1,steps,1)
    const paint=new T.MeshBasicMaterial({color,side:T.DoubleSide})
    const obj=mesh(mouth,geometry,paint)
    obj.frustumCulled=false
    obj.castShadow=false
    obj.receiveShadow=false
    const positions=geometry.getAttribute('position')
    positions.setUsage(T.DynamicDrawUsage)
    bands.push((width,contour)=>{
      for(let i=0;i<=steps;i++){
        const u=2*i/steps-1,x=width*u
        const [upper,lower]=contour(u)
        for(let row=0;row<2;row++){
          const y=row?lower:upper
          positions.setXYZ(i+row*(steps+1),x,y,z-x*x*(o.lipCurve??.43)-.29*y*y)
        }
      }
      positions.needsUpdate=true
    })
    return obj
  }
  band(blue?0x145fb4:0x802530,0)
  band(blue?0x251939:0x561326,.011)
  const tongue=band(0xff8290,.019)
  const teeth=band(0xfff8eb,.022)
  function updateMouth(p){
    const jaw=p.talk,round=jaw*p.round
    const w=lip*(.81+.13*p.happy+.12*jaw-.41*round)
    const h=lip*(.077+.82*jaw+.11*p.happy)
    const curve=lip*(.255+.09*p.happy-.19*jaw-.108*(p.soft||0))
    const top=u=>-curve*(1-u*u)
    const bottom=u=>top(u)-h*Math.pow(Math.max(0,1-u*u),.68)
    const edge=blue?.035:.016
    bands[0](w+edge,u=>{
      const v=Math.sqrt(1-u*u)*edge
      return [top(u)+v,bottom(u)-v]
    })
    bands[1](w,u=>[top(u),bottom(u)])
    tongue.visible=jaw>.13
    if(tongue.visible)bands[2](w*.72,u=>{
      const low=bottom(u*.72)
      return [low+.36*h*(1-u*u),low+.006]
    })
    teeth.visible=jaw>.41&&round<.55
    if(teeth.visible)bands[3](w*.8,u=>{
      const y=top(u*.8)
      return [y,y-Math.min(.056,h*.29)*(1-u**4)]
    })
  }
  return p=>{
    for(const {s,lids,focus,wink,brow} of eyes){
      const blink=Math.max(p.blink,s<0?p.wink||0:0)
      wink.visible=blink>.81
      lids.visible=!wink.visible
      lids.scale.y=eye*(1-.94*blink)*(1+.045*p.listen-.085*p.happy)
      focus.position.x=-.054*s+.117*T.MathUtils.clamp(p.gazeX,-1,1)
      focus.position.y=-.016-.136*T.MathUtils.clamp(p.gazeY,-1,1)
      brow.position.y=eyesY+eye*(1.45+.095*p.talk+.11*p.listen+.23*p.curious+.12*p.cheer+(s>0?.23*p.think:0))
      brow.rotation.z=-s*.16+s*(p.soft||0)*.34
    }
    updateMouth(p)
  }
}

// Geometry in metres, with the camera looking down the negative Z axis.
function makeToyKit(T,root){
  const sphere=new T.SphereGeometry(1,32,22)
  const colours=new Map(),poses=[]
  function mat(hex,opts={}){
    return new T.MeshStandardMaterial({color:hex,roughness:.63,...opts})
  }
  function material(paint){
    if(paint?.isMaterial)return paint
    if(!colours.has(paint))colours.set(paint,mat(paint))
    return colours.get(paint)
  }
  function group(parent,x=0,y=0,z=0){
    const g=new T.Group()
    g.position.set(x,y,z)
    parent.add(g)
    return g
  }
  function mesh(parent,geometry,paint,x=0,y=0,z=0){
    const m=new T.Mesh(geometry,material(paint))
    m.position.set(x,y,z)
    parent.add(m)
    m.castShadow=!m.material.transparent
    m.receiveShadow=true
    return m
  }
  function oval(parent,paint,x,y,z,w,h,d){
    const m=mesh(parent,sphere,paint,x,y,z)
    m.scale.set(w,h,d)
    return m
  }
  function tube(parent,paint,points,r){
    const path=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)))
    return mesh(parent,new T.TubeGeometry(path,Math.max(10,points.length*3),r,8,false),paint)
  }
  function star(parent,paint,x,y,z,r,depth=.08,n=5){
    const path=new T.Shape()
    for(let i=0;i<n*2;i++){
      const a=i*Math.PI/n,rad=i%2?r*.52:r*.93
      path[i?'lineTo':'moveTo'](-Math.sin(a)*rad,Math.cos(a)*rad)
    }
    path.closePath()
    const bevel=Math.min(r*.095,depth*.45)
    return mesh(parent,new T.ExtrudeGeometry(path,{depth,bevelEnabled:true,bevelSegments:4,
      bevelSize:bevel,bevelThickness:bevel}),paint,x,y,z-depth*.5)
  }
  function face(head,options){poses.push(makeToyFace(kit,head,options))}
  const kit={T,root,mat,group,mesh,oval,tube,star,face,pose:p=>poses.forEach(update=>update(p))}
  return kit
}

// An HDR panorama of a small photographic studio. The broad softboxes light the
// diffuse surfaces and leave shaped reflections in polished paint and glass.
let studioPixels
function studioLight(T){
  const w=256,h=128
  if(!studioPixels){
    const data=new Uint16Array(w*h*4)
    const panel=(a,center,width)=>Math.max(0,Math.min(1,(width-Math.abs(a-center))*28+.5))
    const half=T.DataUtils.toHalfFloat
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const u=((i+.5)/w-.5)*2*Math.PI
      const y=Math.sin(((j+.5)/h-.5)*Math.PI)
      const sky=.075+.12*(1+y)+.11*y*y
      const warm=panel(u,2.24,.41)*panel(y,.43,.305)*3.6
      const cool=panel(u,.36,.19)*panel(y,.22,.46)*2.65
      const edge=panel(u,-.63,.44)*panel(y,.35,.178)*4.3
      const floor=panel(y,-.63,.28)*.12
      const n=4*(j*w+i)
      data[n]=half(sky+warm+.75*cool+edge+floor)
      data[n+1]=half(sky+.95*warm+.89*cool+.9*edge+.71*floor)
      data[n+2]=half(sky+.87*warm+cool+edge+.55*floor)
      data[n+3]=half(1)
    }
    studioPixels=data
  }
  const env=new T.DataTexture(studioPixels,w,h,T.RGBAFormat,T.HalfFloatType)
  env.mapping=T.EquirectangularReflectionMapping
  env.colorSpace=T.LinearSRGBColorSpace
  env.magFilter=env.minFilter=T.LinearFilter
  env.needsUpdate=true
  return env
}

function createToyStage(id,size){
  const T=lessonThree()
  const scene=new T.Scene()
  const camera=new T.OrthographicCamera(-2.56,2.56,2.56,-2.56,.1,25)
  camera.position.set(0,0,10)
  const root=new T.Group()
  scene.add(root)
  const kit=makeToyKit(T,root)
  const move=id==='zoom'?buildRacer3D(kit):id.startsWith('luna')?buildFairy3D(kit):buildPlush3D(kit,id)
  const ambient=new T.HemisphereLight(0xfff8ff,0xffe6da,1.87)
  scene.add(ambient)
  const key=new T.DirectionalLight(0xfff1df,1.84)
  key.position.set(-3.8,6.5,5)
  key.castShadow=true
  key.shadow.mapSize.set(1024,1024)
  Object.assign(key.shadow.camera,{left:-3.35,right:3.35,top:3.35,bottom:-3.35,near:2,far:18})
  key.shadow.radius=3.4
  key.shadow.normalBias=.017
  key.shadow.bias=-.00045
  scene.add(key)
  const rim=new T.DirectionalLight(0xfff3ff,3.1)
  rim.position.set(3.4,4,-4)
  scene.add(rim)
  const soft=new T.DirectionalLight(0xc2d9ff,.78)
  soft.position.set(3,.3,5)
  scene.add(soft)
  const surface=document.createElement('canvas')
  const flags={alpha:true,antialias:true,powerPreference:'low-power'}
  const context=surface.getContext('webgl2',flags)||surface.getContext('webgl',flags)
  if(!context)throw new Error('WebGL unavailable')
  const renderer=new T.WebGLRenderer({...flags,canvas:surface,context})
  renderer.setSize(size,size,false)
  renderer.setClearColor(0x000000,0)
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  if(renderer.capabilities.isWebGL2 && context.getExtension('EXT_color_buffer_float')){
    scene.environment=studioLight(T)
    ambient.intensity=.77
    key.intensity=1.68
    soft.intensity=.41
    rim.intensity=2.45
  }
  return {
    draw(c,p){
      if(context.isContextLost())throw new Error('WebGL context lost')
      move(p)
      kit.pose(p)
      renderer.render(scene,camera)
      c.drawImage(surface,0,0,512,512)
    },
    dispose(){
      const resources=new Set()
      root.traverse(obj=>{
        if(obj.geometry)resources.add(obj.geometry)
        for(const material of [obj.material].flat().filter(Boolean)){
          resources.add(material)
          for(const v of Object.values(material))if(v?.isTexture)resources.add(v)
        }
      })
      resources.forEach(r=>r.dispose())
      scene.environment?.dispose()
      key.shadow.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
    }
  }
}

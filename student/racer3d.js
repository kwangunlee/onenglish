// Zoom. The front faces +Z, the four axles are parallel to X at rest.
function buildRacer3D(kit){
  const {T,root,group,oval,mat,tube,star,face}=kit
  const {sin,cos,abs,sqrt,PI,max,min}=Math
  const car=group(root), sprung=group(car,0,-.6,0), shell=group(sprung,0,.6,0)
  function mesh(parent,geometry,material,x=0,y=0,z=0){
    const obj=new T.Mesh(geometry,material)
    obj.castShadow=obj.receiveShadow=!material.transparent
    obj.position.set(x,y,z)
    parent.add(obj)
    return obj
  }
  function surface(points,indices){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(points,3))
    g.setIndex(indices)
    g.computeVertexNormals()
    return g
  }
  // Tiny lacquer flakes and moulded rubber grain sit below a smooth clear coat.
  // Repeat a small seeded tile so no external environment or image is required.
  const grainBytes=new Uint8Array(128*128*4)
  let seed=3921
  const rand=()=>((seed=seed*16807%2147483647)/2147483647)
  for(let i=0;i<grainBytes.length;i+=4){
    grainBytes.set([128+32*(rand()-.5),128+32*(rand()-.5),253,255],i)
  }
  const grain=new T.DataTexture(grainBytes,128,128)
  grain.wrapS=grain.wrapT=T.RepeatWrapping
  grain.minFilter=T.LinearMipMapLinearFilter
  grain.magFilter=T.LinearFilter
  grain.generateMipmaps=grain.needsUpdate=true
  const coat={clearcoat:.94,clearcoatRoughness:.16,envMapIntensity:.93,
    normalMap:grain,normalScale:new T.Vector2(.22,.22),vertexColors:true}
  const candy=new T.MeshPhysicalMaterial({...coat,color:0xe21022,metalness:.42,roughness:.3})
  const satin=new T.MeshPhysicalMaterial({...coat,color:0xfff6ec,metalness:.2,roughness:.26})
  const pearl=mat(0xfff9e8,{roughness:.25,metalness:.25})
  const trim=mat(0x751228,{roughness:.3,metalness:.28})
  const gold=mat(0xffbd62,{roughness:.23,metalness:.62})
  const silver=mat(0xe6e1df,{roughness:.24,metalness:.79})
  const steel=mat(0x382d36,{roughness:.46,metalness:.45})
  const white=new T.MeshBasicMaterial({color:0xfffffc})
  // A ring loft with an elliptical nose and broad shoulders. The stripe uses
  // the same continuous normals as the red paint, without a floating decal.
  const ring=84, v=[], ii=[], bands=[]
  function arc(a,e){
    const x=sin(a), y=cos(a), r=(abs(x)**e+abs(y)**e)**(-1/e)
    return [r*x,r*y]
  }
  const stations=[-1]
  for(let i=1;i<24;i++)stations.push(-1+.85*(1-cos(i*PI/48)))
  stations.push(-.174,-.166,-.15,-.075,0,.075,.15,.166,.174)
  for(let i=23;i>=1;i--)stations.push(1-.85*(1-cos(i*PI/48)))
  stations.push(1)
  for(let i=0;i<stations.length;i++){
    const u=stations[i], k=(1-u**4)**.25
    for(let j=0;j<ring;j++){
      const [a,b]=arc(2*PI*j/ring,3.3)
      v.push(2*u*(1+.017*b*k),-.456+.745*a*k-.036*u*u,1.55*b*k)
      if(i===stations.length-1)continue
      const q=i*ring+j, n=i*ring+(j+1)%ring
      ii.push(q,q+ring,n,n,q+ring,n+ring)
    }
    if(i!==stations.length-1)bands.push((u>=-.15&&u<.15)||(u>=-.174&&u<-.166)||(u>=.166&&u<.174)?1:0)
  }
  const body=surface(v,ii)
  const uv=[],ao=[]
  for(let i=0;i<v.length;i+=3){
    const [x,y,z]=[v[i],v[i+1],v[i+2]]
    uv.push(x*.93,(y+z*.19)*.93)
    const recess=max(0,1-Math.hypot(abs(x)-1.268,y+.604,z-1.488)/.63)
    const skirt=max(0,-y-.59)
    const shade=1-.50*recess-.61*skirt-.05*abs(x)
    ao.push(shade,shade,shade)
  }
  body.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  body.setAttribute('color',new T.Float32BufferAttribute(ao,3))
  for(let first=0;first<bands.length;){
    let next=first+1
    while(next<bands.length&&bands[first]===bands[next])next++
    body.addGroup(first*ring*6,(next-first)*ring*6,bands[first])
    first=next
  }
  mesh(shell,body,[candy,satin])
  oval(shell,steel,0,-1.18,.24,1.43,.205,1.12)
  tube(shell,trim,[[-1.53,-1.026,.89],[-.93,-1.158,1.23],[0,-1.182,1.368],[.93,-1.158,1.23],[1.53,-1.026,.89]],.076)
  tube(shell,silver,[[-.78,-1.165,1.352],[0,-1.185,1.445],[.78,-1.165,1.352]],.019)
  // A blue inner capsule and a very thin, clear outer shell give the visor
  // depth without the extra scene render required by physical transmission.
  const cabin=group(shell,0,.245,.04)
  const rx=1.48, ry=1.68, rz=1.24
  const glass=new T.SphereGeometry(1,72,40,0,2*PI,0,1.70)
  const colors=[]
  const horizon=new T.Color(0xb5e1ff), sky=new T.Color(0x459bfa)
  for(let i=0;i<glass.attributes.position.count;i++){
    const y=glass.attributes.position.getY(i),x=glass.attributes.position.getX(i)
    const h=y-.06*x*x
    const color=new T.Color(0x897297).lerp(horizon,min(1,max(0,h/.18)))
      .lerp(sky,min(1,max(0,h-.12)*1.25))
    colors.push(color.r,color.g,color.b)
  }
  glass.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  const inner=mesh(cabin,glass,mat(0xffffff,{vertexColors:true,roughness:.48,
    metalness:.02,envMapIntensity:.52,emissive:0x112c54}))
  inner.scale.set(rx,ry,rz).multiplyScalar(.993)
  inner.receiveShadow=false
  const crystal=new T.MeshPhysicalMaterial({color:0xa4ddff,roughness:.13,
    metalness:0,ior:1.46,clearcoat:.28,clearcoatRoughness:.15,
    transparent:true,opacity:.26,depthWrite:false,envMapIntensity:1.54})
  // A cool edge and a refracted warm horizon follow the viewing angle.
  crystal.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float viewCos = clamp(dot(normal,geometryViewDir), 0.0, 1.0);
      float edge = pow(1.0-viewCos, 2.6);
      float horizon = exp(-180.0*pow(abs(normal.y-.058),2.0));
      vec3 ray = reflect(-geometryViewDir, normal);
      float strip = (1.-smoothstep(.045,.105,abs(ray.z+.35))) *
         smoothstep(.13,.27,ray.y)*(1.-smoothstep(.71,.86,ray.y));
      outgoingLight += vec3(.74,.91,1.)*strip;
      outgoingLight += vec3(.40,.78,1.05)*edge+vec3(.33,.11,.03)*horizon;
      diffuseColor.a = min(1., diffuseColor.a+.76*edge+.14*horizon+.22*strip);
      #include <opaque_fragment>
    `)
  }
  const visor=mesh(cabin,glass,crystal)
  visor.scale.set(rx,ry,rz)
  const glints=[]
  for(const side of [-1,1]){
    const pts=[], ix=[]
    for(let j=0;j<=24;j++){
      const k=j/24, h=.16+.79*k, w=(.058+.025*side)*sin(PI*k)**.57
      const l=1.23+.035*side-.33*k
      for(const a of [l-w,l+w])pts.push(side*rx*1.004*sin(a)*cos(h),ry*1.004*sin(h),rz*1.004*cos(a)*cos(h))
      const i=j*2
      if(j<24)ix.push(i,i+1,i+2,i+1,i+3,i+2)
    }
    const shine=new T.MeshBasicMaterial({color:0xf6ffff,transparent:true,side:T.DoubleSide,depthWrite:false})
    shine.forceSinglePass=true
    mesh(cabin,surface(pts,ix),shine)
    glints.push(shine)
  }
  const seal=[]
  for(let i=0;i<=48;i++){
    const a=PI*i/48
    seal.push([1.458*cos(a),-.004-.079*sin(a)**3,1.24*sin(a)])
  }
  tube(cabin,steel,seal,.027)
  tube(cabin,silver,seal.map(([x,y,z])=>[x,y+.024,z+.008]),.012)
  const sparkle=star(cabin,white,1.07,.92,.555,.112,.019,4)
  face(cabin,{gap:.54,eye:.24,eyesY:.585,eyesZ:1.079,eyeYaw:.356,eyePitch:-.164,
    lipY:.42,lipZ:1.23,lip:.306,lipPitch:-.163,lipCurve:.28,
    brows:false,blue:true,blush:false,lashes:false})
  // Revolve the rounded tyre cross-section. The two grooves and directional
  // treads have real depth, so their edges move as the wheels turn.
  const rubber=mat(0x2a2630,{roughness:.72,normalMap:grain,normalScale:new T.Vector2(.86,.86)})
  const tread=mat(0x332f37,{roughness:.68})
  const profile=[[.255,-.41],[.47,-.43],[.62,-.4],[.711,-.34],[.758,-.25],
    [.77,-.17],[.73,-.15],[.77,-.132],[.773,-.026],[.747,0],[.773,.026],
    [.77,.132],[.73,.15],[.77,.17],[.758,.25],[.711,.34],[.65,.396],
    [.625,.404],[.619,.398],[.61,.405],[.54,.419],[.527,.423],[.519,.416],
    [.51,.427],[.47,.43],[.255,.41]]
  const tyre=new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),64)
  const rubberV=[],rubberI=[]
  // Split normals at the four small chamfers of each tread block.
  for(let j=0;j<26;j++){
    for(const side of [-1,1]){
      for(const [from,to,r0,r1] of [[.018,.126,.775,.771],[.178,.304,.771,.741]]){
        function point(x,n,offset){
          const r=r0+(r1-r0)*(x-from)/(to-from)+offset
          const a=2*PI*j/26+.39*x+n
          return [r*sin(a),side*x,r*cos(a)]
        }
        function quad(a,b,c,d){
          const i=rubberV.length/3
          rubberV.push(...a,...b,...c,...d)
          if(side===1)rubberI.push(i,i+1,i+2,i,i+2,i+3)
          else rubberI.push(i,i+2,i+1,i,i+3,i+2)
        }
        const block=(x,y,w,h)=>[point(x,-w,h),point(x,w,h),point(y,w,h),point(y,-w,h)]
        const base=block(from,to,.098,-.003)
        const top=block(from+.014,to-.014,.071,.013)
        quad(...top)
        for(let k=0;k<4;k++){
          const n=(k+1)%4
          quad(base[k],base[n],top[n],top[k])
        }
      }
    }
  }
  const lug=surface(rubberV,rubberI)
  const rimGeo=new T.TorusGeometry(.395,.036,10,40)
  const beadGeo=new T.TorusGeometry(.332,.014,6,36)
  const hubGeo=new T.CylinderGeometry(.395,.395,.881,40)
  // All five bolt heads share one geometry and one draw per wheel.
  const detail=new T.SphereGeometry(.028,10,6)
  const boltV=[],boltI=[]
  for(let i=0;i<5;i++){
    const angle=2*PI*(i+.5)/5, offset=boltV.length/3
    const pos=detail.attributes.position
    for(let k=0;k<pos.count;k++){
      boltV.push(pos.getX(k)+.258*sin(angle),pos.getY(k)+.45,pos.getZ(k)-.258*cos(angle))
    }
    for(const index of detail.index.array)boltI.push(index+offset)
  }
  const bolts=surface(boltV,boltI)
  detail.dispose()
  const axleCap=new T.CylinderGeometry(.23,.23,.036,32)
  const wheels=[]
  for(const side of [-1,1]){
    for(const axle of [-1,1]){
      const pivot=group(car,1.675*side,-1.156,axle===1?.576:-1.045)
      const rotor=group(pivot)
      rotor.rotation.z=-side*PI/2
      mesh(rotor,tyre,rubber)
      mesh(rotor,lug,tread)
      mesh(rotor,hubGeo,steel)
      mesh(rotor,rimGeo,silver,0,.443).rotation.x=PI/2
      mesh(rotor,beadGeo,gold,0,.46).rotation.x=PI/2
      star(rotor,pearl,0,.457,0,.32,.032,5).rotation.x=-PI/2
      oval(rotor,gold,0,.481,0,.114,.046,.114)
      mesh(rotor,axleCap,silver,0,-.442)
      mesh(rotor,bolts,silver)
      wheels.push({pivot,rotor,side,axle})
    }
  }
  // Road shadows stay on the ground when the suspension rebounds.
  function radialMap(falloff){
    const pixels=new Uint8Array(64*64*4)
    for(let i=0;i<4096;i++){
      const d=Math.hypot((i%64)-31.5,Math.floor(i/64)-31.5)/32
      pixels.set([255,255,255,Math.round(255*falloff(min(1,d)))],4*i)
    }
    const map=new T.DataTexture(pixels,64,64)
    map.minFilter=map.magFilter=T.LinearFilter
    map.needsUpdate=true
    return map
  }
  const shade=radialMap(d=>(1-d*d)**2)
  function contact(width,height,y){
    const spot=new T.Sprite(new T.SpriteMaterial({
      map:shade,color:0x180f21,transparent:true,depthWrite:false
    }))
    spot.scale.set(width,height,1)
    spot.position.set(0,y,-3.1)
    root.add(spot)
    return spot
  }
  const floor=contact(4.99,.58,-1.86)
  for(const wheel of wheels)wheel.contact=contact(1.41,.172,-1.923)
  const halo=radialMap(d=>Math.exp(-6*d*d)*(1-d))
  const lamps=[]
  const bezel=new T.TorusGeometry(.315,.026,12,48)
  const trimRing=new T.TorusGeometry(.335,.044,10,48)
  const gasket=new T.TorusGeometry(.286,.016,8,48)
  const lens=new T.MeshPhysicalMaterial({color:0xfff8ed,transparent:true,depthWrite:false,
    roughness:.12,metalness:.03,clearcoat:.83,clearcoatRoughness:.09,opacity:.2})
  // Faceted parabolic bowls behind convex clear glass.
  const dishV=[],dishI=[]
  const spokes=72
  for(let j=0;j<5;j++){
    const r=.049+.06*j
    for(let k=0;k<spokes;k++){
      const a=k*PI*2/spokes
      dishV.push(r*cos(a),r*sin(a),.03+.007*j*j+(k%2)*.012)
      if(j===4)continue
      const i=j*spokes+k,n=j*spokes+(k+1)%spokes
      dishI.push(i,i+spokes,n,i+spokes,n+spokes,n)
    }
  }
  const bowl=surface(dishV,dishI)
  const reflector=mat(0xffc868,{flatShading:true,metalness:.48,roughness:.22,
    emissive:0xf79829,emissiveIntensity:.32})
  for(const side of [-1,1]){
    const lamp=group(shell,side*1.268,-.604,1.488)
    lamp.rotation.y=.219*side
    lamp.rotation.x=.068
    mesh(lamp,trimRing,trim)
    mesh(lamp,bezel,silver,0,0,.089)
    mesh(lamp,gasket,steel,0,0,.133)
    mesh(lamp,bowl,reflector)
    const light=mat(0xffe063,{emissive:0xffbc3c,emissiveIntensity:.67,roughness:.22})
    oval(lamp,light,0,0,.089,.157,.157,.067)
    const core=new T.MeshBasicMaterial({color:0xfffffc})
    oval(lamp,core,0,0,.144,.092,.092,.027)
    const cover=oval(lamp,lens,0,0,.14,.289,.289,.094)
    cover.renderOrder=1
    const aura=new T.Sprite(new T.SpriteMaterial({map:halo,color:0xffdf80,
      transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
    lamp.add(aura)
    aura.renderOrder=2
    aura.position.z=.241
    lamps.push({light,aura,side,core})
    // Side badges and rear running lights appear during turns.
    oval(shell,gold,side*1.994,-.436,0,.027,.222,.227)
    star(shell,pearl,side*2.026,-.436,0,.155,.022,5).rotation.y=side*PI/2
    oval(shell,trim,1.35*side,-.50,-1.46,.246,.16,.07)
  }
  // Build a prop only on first use, and keep hidden assemblies out of the draw list.
  const props=[]
  function attach(parent,xyz,drive,build){
    let base,move
    props.push(a=>{
      const k=drive(a)||0
      if(k<.008){if(base)base.visible=false;return}
      if(!base){base=group(parent,...xyz);move=build(base)}
      base.visible=true
      base.scale.setScalar(k)
      move?.(a,k)
    })
  }
  function box(parent,material,x,y,z,w,h,d){
    return mesh(parent,new T.BoxGeometry(w,h,d),material,x,y,z)
  }
  const pink=mat(0xff4772,{roughness:.31}), blue=mat(0x1477ae)
  for(const s of [-1,1]){
    attach(shell,[s*1.385,.132,0],a=>max(a.twin||0,(a.flag||0)*s),g=>{
      tube(g,silver,[[0,0,0],[0,1.61,0]],.026)
      oval(g,gold,0,1.61,0,.058,.058,.058)
      const cloth=new T.PlaneGeometry(.66,.48,6,4).toNonIndexed()
      const pos=cloth.attributes.position,colors=[]
      for(let i=0;i<pos.count;i++){
        const tile=Math.floor(i/6)
        const value=(tile+Math.floor(tile/6))%2?.032:1
        colors.push(value,value,value)
      }
      cloth.setAttribute('color',new T.Float32BufferAttribute(colors,3))
      mesh(g,cloth,mat(0xffffff,{vertexColors:true,side:T.DoubleSide}),s*.33,1.305,0)
      return a=>{
        const flutter=a.flutter||0
        g.rotation.z=-s*(.097+.095*flutter)
        for(let i=0;i<pos.count;i++){
          const x=.5+s*pos.getX(i)/.66
          pos.setZ(i,x*.106*sin(6*x+flutter*2))
        }
        pos.needsUpdate=true
        cloth.computeVertexNormals()
      }
    })
    attach(shell,[1.32*s,.186,.13],a=>max(a.mirrors||0,(a.mirror||0)*s),g=>{
      tube(g,steel,[[0,0,0],[s*.16,.24,0],[s*.36,.305,0]],.056)
      oval(g,trim,s*.398,.317,0,.307,.207,.124)
      oval(g,silver,s*.398,.317,.06,.274,.169,.104)
      oval(g,mat(0x7ed4ff,{roughness:.13,metalness:.23}),s*.398,.317,.1,.245,.142,.086)
      return a=>{
        g.rotation.z=s*(a.ear||0)+.31*(a.mirrorTurn||0)
        g.rotation.y=.49*(a.mirrorTurn||0)
      }
    })
    attach(shell,[1.31*s,.166,-.02],a=>max((a.aerial||0)*s,(a.flower||0)*s),g=>{
      const stem=tube(g,silver,[[0,0,0],[0,1.58,0]],.029)
      const tip=star(g,gold,0,1.58,0,.247)
      const bloom=group(g,0,1.58,0)
      const leaf=mat(0x429359)
      for(let i=0;i<6;i++){
        const a=i*PI/3
        oval(bloom,pink,.187*sin(a),.187*cos(a),0,.115,.165,.08).rotation.z=-a
      }
      oval(bloom,gold,0,0,.089,.135,.135,.088)
      return a=>{
        const flower=!!a.flower
        bloom.visible=flower
        tip.visible=!flower
        stem.material=flower?leaf:silver
        g.rotation.z=-s*(.255+(a.rod||0))
        bloom.rotation.z=(a.rod||0)*2
      }
    })
    attach(cabin,[0,0,0],a=>a.wipe,g=>{
      const points=new Float32Array(13*6),indices=[]
      for(let i=0;i<24;i+=2)indices.push(i,i+1,i+2,i+1,i+3,i+2)
      const strip=surface(points,indices)
      const blade=mesh(g,strip,mat(0x282735,{side:T.DoubleSide}))
      blade.frustumCulled=false
      const drops=[]
      for(const [x,y] of [[.905,.52],[1.17,.39],[1.17,.77],[.92,1.08]]){
        drops.push(oval(g,blue,s*x,y,rz*sqrt(1-(x/rx)**2-(y/ry)**2)+.012,.041,.069,.034))
      }
      oval(g,steel,s*1.053,.038,.906,.068,.067,.063)
      return (a,k)=>{
        g.scale.setScalar(1)
        for(const d of drops)d.scale.set(.041,.069,.034).multiplyScalar(.001+(a.rain||0))
        const pos=strip.attributes.position,sw=a.sweep||0
        for(let i=0;i<pos.count;i++){
          const f=Math.floor(i/2)*k/12
          const x=1.053+(.25-.42*sw)*f+(i%2-.5)*.048*k
          const y=.038+(.61+.52*sw)*f
          pos.setXYZ(i,s*x,y,rz*sqrt(max(.001,1-(x/rx)**2-(y/ry)**2))+.038)
        }
        pos.needsUpdate=true
        strip.computeVertexNormals()
      }
    })
    attach(car,[s*1.067,-1.47,.27],a=>max(0,((a.spring||0)-.08)*4.2),g=>{
      const turns=[]
      for(let i=0;i<=36;i++)turns.push([.09*cos(i*.70),.54*i/36,.09*sin(i*.70)])
      tube(g,gold,turns,.026)
      tube(g,steel,[[0,0,0],[s*.41,0,0]],.064)
    })
  }
  attach(shell,[0,-.62,1.65],a=>a.book,g=>{
    for(const s of [-1,1]){
      const half=group(g)
      half.rotation.y=-s*.28
      box(half,blue,s*.314,0,0,.634,.78,.067)
      box(half,pearl,s*.299,.01,.063,.576,.674,.06)
      for(let i=0;i<3;i++)box(half,steel,s*.28,.133-.117*i,.098,i===2?.27:.387,.024,.015)
    }
    const leaf=group(g,0,0,.128)
    box(leaf,pearl,.277,0,0,.55,.64,.01)
    star(leaf,gold,.28,.047,.02,.15,.018)
    return a=>{leaf.rotation.y=-.323-2.496*(a.page||0)}
  })
  attach(shell,[0,-.573,1.69],a=>a.signal,g=>{
    box(g,steel,0,0,0,1.248,.437,.142)
    const lights=[0xff3925,0xffb100,0x32ec74].map((color,i)=>{
      const bulb=mat(color,{emissive:color})
      oval(g,bulb,.397*(i-1),0,.09,.163,.163,.061)
      return bulb
    })
    return a=>lights.forEach((bulb,i)=>{
      const on=Math.round(2*(a.green||0))===i
      bulb.emissiveIntensity=on?.72:0
      bulb.color.copy(bulb.emissive).multiplyScalar(on?1:.08)
    })
  })
  attach(shell,[0,-.60,1.676],a=>a.medal,g=>{
    for(const s of [-1,1])box(g,blue,s*.176,-.19,-.06,.208,.592,.061).rotation.z=s*.39
    oval(g,gold,0,.096,0,.375,.375,.087)
    mesh(g,new T.TorusGeometry(.323,.022,6,30),pearl,0,.096,.06)
    star(g,trim,0,.096,.1,.25,.045)
  })
  attach(shell,[0,-.585,1.66],a=>a.compass,g=>{
    oval(g,pearl,0,0,0,.414,.414,.061)
    mesh(g,new T.TorusGeometry(.401,.035,8,32),gold,0,0,.027)
    for(let i=0;i<4;i++){
      const theta=PI*i/2
      box(g,steel,.329*sin(theta),.329*cos(theta),.068,.029,.09,.014).rotation.z=-theta
    }
    const needle=group(g,0,0,.102)
    for(const s of [-1,1]){
      mesh(needle,new T.ConeGeometry(.081,.291,4),s>0?pink:blue,0,.145*s,0).rotation.z=s<0?PI:0
    }
    oval(g,gold,0,0,.151,.062,.062,.049)
    return a=>{needle.rotation.z=-(a.needle||0)}
  })
  attach(shell,[0,-.567,1.65],a=>a.heart,g=>{
    const h=new T.Shape()
    h.moveTo(0,.18)
    h.bezierCurveTo(-.355,.68,-.83,.113,0,-.438)
    h.bezierCurveTo(.83,.113,.355,.68,0,.18)
    mesh(g,new T.ExtrudeGeometry(h,{depth:.074,bevelSegments:4,bevelSize:.05,bevelThickness:.047}),pink)
    return (a,k)=>{g.rotation.y=(k-.86)*1.2;g.position.y=-.79+.29*k}
  })
  attach(cabin,[0,.584,1.39],a=>a.shades,g=>{
    const dark=mat(0x182036,{roughness:.13,metalness:.41,transparent:true,opacity:.84})
    tube(g,steel,[[-.19,0,0],[0,.05,0],[.19,0,0]],.035)
    for(const s of [-1,1]){
      const lens=group(g,.54*s,0,-.023)
      lens.rotation.y=s*.19
      mesh(lens,new T.TorusGeometry(.376,.032,8,32),gold).scale.y=.81
      oval(lens,dark,0,0,0,.376,.302,.064)
      tube(lens,steel,[[s*.375,0,0],[s*.76,-.044,-.55]],.034)
    }
    return (a,k)=>{g.position.y=.584+.97*(1-k)}
  })
  attach(shell,[0,-.52,1.768],a=>a.cone,g=>{
    mesh(g,new T.ConeGeometry(.247,.66,18),gold,0,-.147,0).rotation.z=PI
    const scoop=group(g,0,.18)
    oval(scoop,pink,0,.046,0,.303,.273,.279)
    oval(scoop,pearl,0,.219,0,.189,.151,.165)
    oval(scoop,trim,.021,.351,.016,.078,.078,.084)
    return a=>{
      const taste=a.taste||0
      scoop.scale.setScalar(1-.61*taste)
      g.position.y=-.52+.56*sin(PI*taste)
      g.rotation.z=.19-.41*taste
    }
  })
  attach(shell,[0,-.44,1.949],a=>a.ball,g=>{
    oval(g,pearl,0,0,0,.258,.258,.258)
    for(const v of [[0,0,1],[0,0,-1],[0,1,0],[0,-1,0],[1,0,0],[-1,0,0]]){
      const patch=mesh(g,new T.CylinderGeometry(.097,.097,.024,5),steel,...v.map(x=>x*.245))
      patch.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(...v))
    }
    return a=>{
      g.position.x=1.22*(a.ballX||0)
      g.position.y=-.976+.935*(a.ballY||0)
      g.rotation.z=-2.65*(a.ballX||0)
    }
  })
  attach(shell,[0,.424,0],a=>a.stars,g=>{
    const stars=[0,1,2].map(i=>star(g,i===1?pearl:gold,0,0,0,.183,.053))
    return (a,k)=>{
      g.scale.setScalar(1)
      stars.forEach((obj,i)=>{
        const phi=.94*cos(a.orbit||0)+.46*(i-1)
        obj.scale.setScalar(k)
        obj.position.set(1.9*sin(phi),-.22+1.98*cos(phi),.49+.33*cos(2*phi))
        obj.rotation.z=(a.orbit||0)+phi
      })
    }
  })
  return p=>{
    const a=p.act||{}
    for(const pose of props)pose(a)
    const {back=0,lane=0,wheelie=0,launch=0,paw=0,fold=0,roll=0,toe=0}=a
    const {t,cheer=0,shy=0,wave=0,bounce=0,curious=0,flourish=0}=p
    const nod=p.nod||0, hello=wave*sin(9*t), victory=cheer*max(0,sin(8*t))**2
    const spring=bounce*sin(7*t), spin=flourish*sin(6*t)
    const yaw=.85*(p.yaw||0)+.078*spin
    const size=(1-.186*abs(yaw))*(1-back-.05*abs(paw)-.039*fold-.084*abs(toe))
    car.scale.setScalar(size)
    const road=-1.93+.96*back
    car.position.x=.79*lane
    car.position.y=road+1.93*size+.23*victory+.1*max(0,spring)+launch+.19*wheelie
    car.rotation.order='YXZ'
    car.rotation.x=-.205*wheelie
    car.rotation.y=yaw
    sprung.position.y=-.6+.022*p.breath+.025*p.talk+.05*wave+.065*spring
      -.06*shy-.05*nod+.05*curious+.044*p.happy+(a.spring||0)
    sprung.rotation.z=-.62*p.tilt+.083*hello+.09*curious+.087*spin-.044*shy+(a.bank||0)+.02*(a.rumble||0)
    sprung.rotation.x=.65*(p.pitch||0)+.049*nod-.06*victory+.06*shy-.025*spring
    cabin.rotation.z=.046*curious+.022*p.listen-.026*shy
    cabin.rotation.x=.033*nod-.039*p.think+.044*shy
    const steer=.20*hello+.16*curious+.31*spin-.19*(p.turn||0)+(a.steer||0)
    const weight=max(.12,1-.65*victory-.26*max(0,spring)-1.65*launch)
    floor.scale.x=4.99*size
    floor.position.set(car.position.x,road+.07,-3.1)
    floor.material.opacity=.56*weight
    for(const {pivot,rotor,side,axle,contact} of wheels){
      const raised=axle===1?max(0,paw*side):0
      contact.position.y=road
      contact.position.x=car.position.x+(pivot.position.x*cos(yaw)+pivot.position.z*sin(yaw))*size
      contact.material.opacity=(axle===1?.78*(1-.8*max(raised,wheelie)):.41)*weight
      pivot.rotation.y=axle===1 ? max(-.64,min(.64,steer+side*(.095-.19*shy+toe))) : -.06*spin
      pivot.rotation.z=side*(fold*1.18+raised*.227)
      pivot.position.y=-1.156+.043*max(0,side*hello)+.019*side*spring+.36*raised
      rotor.rotation.y=side*(roll+.3*spring+.65*spin+.28*victory+.04*hello)*(1+side*steer*.19)
    }
    for(const {light,aura,side,core} of lamps){
      const blink=wave*(.5+.5*side*sin(10*t))
      const flash=(side<0?a.flashL:a.flashR)||0
      const power=max(.01,.51+.57*blink+.57*victory+.28*cheer+.18*p.talk-.25*shy+.14*curious+1.5*flash-.44*(a.dim||0))
      core.color.setScalar(min(1,power*2.1))
      light.emissiveIntensity=.22+power
      aura.material.opacity=min(.92,power*.85)
      aura.scale.setScalar(1.26+power*.51)
    }
    sparkle.scale.setScalar(.012+.47*max(0,cos(2*t))**20+cheer*.56+flourish*.9)
    sparkle.rotation.z=.44*sin(4*t)+spin
    glints[0].opacity=.26+.05*sin(2*t+yaw*3)
    glints[1].opacity=.36-.06*sin(2*t+yaw*3)
  }
}

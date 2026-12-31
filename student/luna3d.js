// Luna's rig: independent shoulders, elbows, hands, neck, hair ties and two pairs of wings.
function buildFairy3D(kit){
  const {T,root,mat,group,mesh,star,face,oval,tube}=kit
  const body=group(root), dress=group(body,0,-1.19,.04)
  // Fine longitudinal fibres in the hair, woven satin on the dress.
  let seed=4921
  function random(){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return seed/4294967296
  }
  function textile(hair){
    const n=512,canvas=document.createElement('canvas')
    canvas.width=canvas.height=n
    const c=canvas.getContext('2d')
    const data=c.createImageData(n,n)
    for(let x=0;x<n;x++){
      const shade=hair?(.5-random())*40+9*Math.sin(x*.15)+8*Math.sin(x*.245):0
      for(let y=0;y<n;y++){
        const k=4*(n*y+x)
        const detail=hair?shade+.9*Math.sin(x+y*.083):
          11*Math.sin(x*Math.PI/2)*Math.cos(y*Math.PI/2)+9*Math.sin((x+y)*Math.PI/4)
        const value=226+detail+random()*14
        data.data[k]=data.data[k+1]=data.data[k+2]=value
        data.data[k+3]=255
      }
    }
    c.putImageData(data,0,0)
    const texture=new T.CanvasTexture(canvas)
    texture.wrapS=texture.wrapT=T.RepeatWrapping
    texture.anisotropy=4
    texture.colorSpace=T.SRGBColorSpace
    return texture
  }
  const hairMap=textile(true),satin=textile(false)
  const hair=tint=>mat(tint,{map:hairMap,bumpMap:hairMap,bumpScale:.007,roughness:.52})
  const silk=tint=>mat(tint,{map:satin,bumpMap:satin,bumpScale:.017,roughness:.7})
  const flesh={roughness:.77,emissive:0xb44726,emissiveIntensity:.085}
  const skin=mat(0xffc8a8,flesh)
  const cloth=silk(0xa058e7)
  const frill=silk(0xf5c5ff)
  const plum=hair(0x8147bb)
  const lilac=hair(0xc28cf6)
  const sheen=hair(0xd3a0fc)
  const gold=mat(0xffb329,{metalness:.22,roughness:.36})
  const pale=mat(0xffec8a,{emissive:0xffc04b,emissiveIntensity:.22})
  const hairline=hair(0xa970e6)
  const neck=group(body,0,.39,0)
  const arms=[],wings=[],ties=[]
  function between(m,a,b,width,extra){
    const vec=new T.Vector3().subVectors(b,a)
    m.position.copy(a).addScaledVector(vec,.5)
    m.scale.set(width,vec.length()/2+extra,width)
    m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),vec.normalize())
  }
  // A tapered lock swept along a spline with its highlights in the direction of growth.
  function lock(parent,points,colour,radius,zScale=.6){
    const curve=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)))
    const vertices=[],indices=[],uv=[],colors=[],rings=38,sides=36
    for(let i=0;i<=rings;i++){
      const t=i/rings,q=curve.getPoint(t),d=curve.getTangent(t)
      const r=.002+radius*Math.pow(Math.sin(t*Math.PI),.59)*(1.36-.75*t)
      const normal=new T.Vector3(-d.y,d.x,0).normalize()
      for(let j=0;j<=sides;j++){
        const a=j*Math.PI*2/sides
        const v=q.clone().addScaledVector(normal,r*Math.cos(a))
        vertices.push(v.x,v.y,v.z+Math.sin(a)*r*zScale)
        const k=i*(sides+1)+j
        if(i<rings&&j<sides)indices.push(k,k+1,k+sides+1,k+1,k+sides+2,k+sides+1)
        uv.push(j/sides+.018*Math.sin(Math.PI*t),t)
        const shine=.8+.25*Math.sin(t*3.14)+.08*Math.sin(13*t+Math.cos(a))
        colors.push(shine,shine,1)
      }
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    geo.setIndex(indices);geo.computeVertexNormals()
    const surface=colour.clone()
    surface.vertexColors=true
    mesh(parent,geo,surface)
  }
  // Flared skirt with a softly scalloped hem.
  const skirt=new T.LatheGeometry([[.43,0],[.54,-.08],[.64,-.28],[.76,-.51],[1.1,-1.02],[1.15,-1.15],[1.29,-1.55]]
    .reverse().map(v=>new T.Vector2(...v)),64)
  const a=skirt.attributes.position
  for(let i=0;i<a.count;i++){
    const k=1+.052*Math.cos(12*Math.atan2(a.getZ(i),a.getX(i)))*Math.abs(a.getY(i))
    a.setXYZ(i,a.getX(i)*k,a.getY(i),a.getZ(i)*k)
  }
  skirt.computeVertexNormals()
  mesh(dress,skirt,cloth,0,-.55,0)
  oval(dress,cloth,0,-.16,0,.59,.69,.43)
  oval(dress,frill,0,-.59,0,.585,.102,.45)
  oval(body,skin,0,-.85,0,.24,.36,.221)
  for(let i=-3;i<=3;i++){
    const angle=i*.4
    oval(dress,frill,.4*Math.sin(angle),.23-.088*Math.cos(angle),.35*Math.cos(angle),.118,.132,.098)
  }
  const pendant=star(dress,pale,0,-.19,.444,.178,.04,4)
  for(const side of [-1,1]){
    for(let i=0;i<2;i++){
      const hinge=group(body,side*.33,-1.42,-.39)
      const wing=mat(i?0xe6a2fa:0xd6bbff,{transparent:true,opacity:.72,roughness:.27,emissive:0x7d55d4,
        emissiveIntensity:.23,depthWrite:false})
      const pane=group(hinge,side*(i?.67:.99),0,0),w=i?.73:1.08,h=i?.285:.41
      oval(pane,wing,0,0,0,w,h,.103)
      const loop=[]
      for(let j=0;j<=40;j++){
        const angle=j*Math.PI/20
        loop.push([w*Math.cos(angle),h*Math.sin(angle),.008])
      }
      tube(pane,0xffe5ff,loop,.017)
      for(const bend of [-1,1]){
        const vein=[]
        for(let j=0;j<=16;j++){
          const t=j/16
          vein.push([side*w*(t*1.87-.91),bend*h*.44*Math.sin(t*Math.PI),.083])
        }
        tube(pane,frill,vein,.009).castShadow=false
      }
      for(let j=0;j<5;j++)star(pane,0xfff4ff,(j-2)*w*.31,.34*h*Math.sin(j*5),.104,j===3?.102:.039,.016,4)
      wings.push({hinge,side,i})
    }
    const shoulder=group(body,side*.54,-1.235,.04)
    oval(shoulder,frill,0,0,0,.299,.32,.305)
    const upper=oval(body,skin,0,0,0,1,1,1),lower=oval(body,skin,0,0,0,1,1,1)
    const hand=group(body)
    oval(hand,skin,0,.07,0,.17,.18,.112)
    const fingers=[]
    for(let j=0;j<4;j++){
      const bone=group(hand,(j-1.5)*.078,.135,0)
      const length=[.195,.235,.215,.164][side>0?j:3-j]
      oval(bone,skin,0,length*.52,0,.048,length*.69,.05)
      fingers.push(bone)
    }
    oval(hand,skin,-side*.151,.094,.035,.068,.145,.075).rotation.z=side*.79
    const joint=oval(body,skin,0,0,0,.154,.157,.154)
    arms.push({side,shoulder,upper,lower,joint,hand,fingers})
  }
  // Blend colour across the face itself so the blush follows the cheeks at any angle.
  const skinGeo=new T.SphereGeometry(1,112,80)
  const tone=[],pos=skinGeo.attributes.position
  const base=new T.Color(0xffcdb1),pink=new T.Color(0xff8284),warm=new T.Color(0xee9477)
  for(let i=0;i<pos.count;i++){
    const x=Math.abs(pos.getX(i)),y=pos.getY(i),z=pos.getZ(i)
    const distance=(x-.61)**2/.046+(y+.332)**2/.021
    const tint=base.clone().lerp(warm,.21*Math.max(0,1-z)).lerp(pink,.79*Math.exp(-distance))
    tone.push(tint.r,tint.g,tint.b)
  }
  skinGeo.setAttribute('color',new T.Float32BufferAttribute(tone,3))
  mesh(neck,skinGeo,mat(0xffffff,{vertexColors:true,...flesh})).scale.set(1.34,1.295,1.186)
  oval(neck,plum,0,.17,-.36,1.46,1.415,1.15)
  oval(neck,lilac,0,.405,-.214,1.445,1.203,1.167)
  for(const s of [-1,1]){
    oval(neck,skin,1.288*s,-.197,0,.2,.28,.178)
    oval(neck,0xf79c94,1.348*s,-.197,.137,.09,.159,.055)
    oval(neck,pale,1.37*s,-.422,.11,.063,.074,.06)
    const tie=group(neck,s*1.3,.112,-.35)
    ties.push({tie,s})
    oval(tie,0xea7cce,.043*s,0,0,.188,.337,.366)
    oval(tie,lilac,s*.435,-.13,-.054,.565,.68,.63).rotation.z=s*.32
    for(let j=0;j<4;j++){
      const x=(j-1.5)*.14
      lock(tie,[[s*.1,.045,.25],[s*(.44+x),.30,.454],[s*(.59+x),-.09,.534],[s*(.42+x),-.61,.26],[s*.31,-.722,.09]],
        [lilac,sheen,lilac,hairline][j],.15,.49)
    }
    lock(neck,[[s*1.1,.84,.5],[s*1.29,.31,.57],[s*1.18,-.27,.541],[s*1.25,-.64,.27]],lilac,.125)
  }
  // Fringe follows the curve of the forehead, leaving room for eyebrow expressions.
  lock(neck,[[.5,1.18,.545],[-.24,1.12,.67],[-.92,.715,.756],[-1.35,.207,.59],[-1.58,.248,.34]],hairline,.355,.73)
  lock(neck,[[.56,1.234,.45],[-.19,1.213,.848],[-.814,.827,.94],[-1.237,.385,.784],[-1.505,.354,.41]],lilac,.353)
  lock(neck,[[.093,1.26,.57],[.678,1.022,.803],[1.066,.546,.805],[1.379,.28,.556],[1.55,.367,.343]],lilac,.33)
  lock(neck,[[.38,1.3,.309],[.257,1.067,.783],[-.083,.727,1.01],[-.449,.51,1.105],[-.746,.371,1.01]],lilac,.342,.74)
  lock(neck,[[.4,1.182,.705],[.365,.839,.997],[.152,.573,1.103],[-.076,.397,1.13]],lilac,.197,.63)
  const clip=group(neck,.48,1.13,1.03)
  clip.rotation.z=-.18
  star(clip,gold,0,0,0,.455,.132)
  star(clip,pale,0,.008,.081,.343,.052)
  oval(clip,0xffffe9,-.1,.097,.126,.049,.049,.036)
  face(neck,{gap:.55,eye:.258,eyesY:-.084,eyesZ:1.077,eyeYaw:.42,eyePitch:.07,
    lip:.296,lipY:-.585,lipZ:1.065,lipPitch:.49,browZ:1.05,lashes:true,purple:true})
  oval(neck,skin,0,-.41,1.114,.093,.059,.09)
  // Build each prop only on its first appearance. All geometry remains a
  // child of the stage, so normal stage disposal covers hidden props too.
  const attachments=new Map()
  function makeProp(name){
    const z={bunny:1.03,book:1.02,wand:1.22,umbrella:1.18}[name]||1.56
    const g=group(body,0,0,z)
    let animate
    const rose=0xf3639d,ivory=0xfffaf0
    if(name==='wand'||name==='spark'){
      const h=name==='wand'?.82:0
      if(h){
        tube(g,gold,[[0,-.19,0],[0,h,0]],.042)
        for(let j=0;j<4;j++)oval(g,frill,0,.24+j*.079,0,.055,.021,.055)
        oval(g,pale,0,-.2,0,.062,.069,.062)
      }
      const tip=group(g,0,h,0)
      star(tip,gold,0,0,0,.245,.09)
      star(tip,pale,0,0,.057,.174,.041)
      star(tip,ivory,-.049,.057,.09,.06,.02,4)
      star(tip,ivory,.22,.17,.078,.073,.02,4)
      star(tip,pale,-.24,-.13,.065,.049,.015,4)
      animate=p=>{tip.rotation.y=.39*Math.sin(7*p.t)}
    }else if(name==='heart'){
      const curve=new T.Shape()
      curve.moveTo(0,-.18)
      curve.bezierCurveTo(-.043,-.12,-.21,-.051,-.21,.074)
      curve.bezierCurveTo(-.21,.204,-.079,.208,0,.104)
      curve.bezierCurveTo(.079,.208,.21,.204,.21,.074)
      curve.bezierCurveTo(.21,-.051,.043,-.12,0,-.18)
      mesh(g,new T.ExtrudeGeometry(curve,{depth:.05,bevelSegments:6,bevelSize:.036,bevelThickness:.061}),rose)
      oval(g,0xffe0e3,-.13,.124,.119,.046,.024,.016).rotation.z=.75
      star(g,ivory,.24,.19,.09,.074,.017,4)
    }else if(name==='bunny'){
      oval(g,ivory,0,-.21,0,.287,.289,.237)
      oval(g,ivory,0,.124,0,.341,.271,.263)
      for(const s of [-1,1]){
        const ear=group(g,.143*s,.492,0)
        ear.rotation.z=-.19*s
        oval(ear,ivory,0,0,0,.102,.235,.093)
        oval(ear,0xffabc0,0,0,.056,.053,.166,.041)
        oval(g,0x542558,.119*s,.118,.25,.037,.043,.024)
        oval(g,ivory,.119*s-.013,.132,.269,.013,.013,.012)
        oval(g,0xff9bbb,.193*s,.05,.203,.052,.031,.014)
        oval(g,ivory,.252*s,-.175,.09,.09,.134,.11)
        oval(g,ivory,.177*s,-.43,.106,.148,.11,.139)
      }
      oval(g,rose,0,.072,.263,.037,.024,.028)
      star(g,gold,0,-.18,.242,.106,.039)
      animate=p=>{g.rotation.y=.2*Math.sin(4*p.t)}
    }else if(name==='book'){
      const sheet=new T.BoxGeometry(.593,.733,.049)
      for(const s of [-1,1]){
        const side=group(g)
        side.rotation.y=.31*s
        mesh(side,new T.BoxGeometry(.68,.82,.092),0x4d479f,.33*s,0,0)
        mesh(side,sheet,ivory,.311*s,.005,.071)
        if(s<0)star(side,gold,-.32,.008,.104,.202,.034)
        else for(let j=0;j<4;j++){
          const end=j===3?.37:.519
          tube(side,0x9963d1,[[.097,.19-j*.118,.104],[end,.19-j*.118,.104]],.015)
        }
      }
      const leaf=group(g,0,0,.11)
      mesh(leaf,sheet,0xffefc2,.307,0,0)
      star(leaf,rose,.31,.008,.054,.138,.028,4)
      animate=p=>{leaf.rotation.y=.32-(Math.PI+.64)*(p.act.page||0)}
    }else if(name==='bloom'){
      tube(g,0x56ac77,[[0,-.17,0],[.034,.165,0],[0,.51,0]],.028)
      for(const s of [-1,1])oval(g,0x78c983,.103*s,.227,0,.118,.052,.067).rotation.z=s*.43
      const flower=group(g,0,.508,.016)
      for(let j=0;j<6;j++){
        const petal=group(flower)
        petal.rotation.z=Math.PI*j/3
        oval(petal,j%2?0xff8db7:0xffb0ce,0,.159,0,.093,.124,.068)
      }
      oval(flower,pale,0,0,.062,.115,.115,.088)
      animate=p=>{flower.scale.setScalar(.32+.68*(p.act.bloomOpen||0))}
    }else if(name==='snow'){
      const ice=mat(0xb0eaff,{emissive:0x8fddff,emissiveIntensity:.35})
      for(let i=0;i<6;i++){
        const branch=group(g)
        branch.rotation.z=i*Math.PI/3
        tube(branch,ice,[[0,0,0],[0,.227,0]],.019)
        tube(branch,ivory,[[-.066,.196,0],[0,.133,0],[.066,.196,0]],.015)
        oval(branch,ivory,0,.245,0,.026,.026,.026)
      }
      star(g,ivory,0,0,.028,.091,.034,6)
    }else if(name==='umbrella'){
      tube(g,gold,[[.12,-.151,0],[.106,-.23,0],[.015,-.209,0],[0,0,0],[0,1.26,0]],.031)
      for(let i=0;i<8;i++){
        const arc=Math.PI/4
        const panel=mesh(g,new T.SphereGeometry(1,8,8,i*arc,arc,0,Math.PI/2),i%2?0xe889df:0x995dec,0,.77,0)
        panel.scale.set(.624,.455,.624)
        oval(g,pale,-.622*Math.cos(i*arc),.766,.622*Math.sin(i*arc),.035,.043,.035)
      }
      star(g,pale,0,1.292,0,.105,.039)
    }else if(name==='berry'){
      oval(g,0xed3654,0,-.004,0,.183,.212,.18)
      for(let i=0;i<7;i++){
        const leaf=group(g,0,.174,0)
        leaf.rotation.y=i*Math.PI/3.5
        oval(leaf,0x60bc69,0,0,.068,.054,.03,.125).rotation.x=.37
        const x=(i%3-1)*.093,y=.083-.085*Math.floor(i/3)
        oval(g,pale,x,y,Math.sqrt(.0324-x*x-.75*y*y),.013,.025,.012)
      }
    }
    return {g,animate}
  }
  function showProps(p){
    for(const name of ['wand','spark','heart','bunny','book','bloom','snow','umbrella','berry']){
      const pose=lunaObject(p,name)
      if(!pose){
        if(attachments.has(name))attachments.get(name).g.visible=false
        continue
      }
      if(!attachments.has(name))attachments.set(name,makeProp(name))
      const {g,animate}=attachments.get(name)
      g.visible=true
      g.position.x=pose.x
      g.position.y=pose.y
      g.rotation.z=pose.roll
      g.scale.setScalar(pose.r)
      animate?.(p)
    }
  }
  return p=>{
    const {t,listen,shy,flourish,cheer,curious,bounce}=p
    const {lean=0,rise=0,skirt=0,wing=0,spread=0,fold=0,ear=0,sway=0,gem=0}=p.act||{}
    const beat=Math.sin(t*8)
    body.position.set(lean,.023*p.breath+.15*bounce+.036*cheer-.07*shy+rise,0)
    body.rotation.y=p.yaw*.32
    dress.rotation.z=.04*p.turn+.035*flourish+sway
    dress.scale.x=1+.23*skirt
    neck.rotation.order='YXZ'
    neck.rotation.set(.68*p.pitch+.088*p.nod-.04*cheer+.098*shy,.68*p.yaw,
      -.035-p.tilt-.11*curious+.1*shy)
    neck.position.z=.105*listen+.05*curious
    pendant.rotation.y=p.turn*.24
    pendant.scale.setScalar(1+.54*gem)
    pendant.position.z=.444+.79*Math.min(1,gem*3)
    for(const {tie,s} of ties){
      const pull=Math.max(0,ear*s)
      tie.position.x=s*(1.3+.29*pull)
      tie.rotation.z=.11*s+.074*Math.sin(3*t+s*.54)+s*.18*bounce-p.tilt-ear
      tie.rotation.x=.09*Math.cos(t*1.99)-.16*p.nod
    }
    for(const {hinge,side,i} of wings){
      hinge.rotation.z=side*((i?-.34:.487)+Math.sin(t*3.9+i)*.04+.068*cheer+
        (i?-.48:.56)*spread+.42*wing)
      hinge.rotation.y=side*(.21+.135*Math.sin(5*t)+.28*flourish*beat+.13*listen+fold*.99+.84*wing)
    }
    for(const {side:s,upper,lower,joint,hand,fingers,shoulder} of arms){
      const target=lunaLimb(p,s)
      const elbow=joint.position.set(target.ex,target.ey,target.ez)
      const reach=hand.position.set(target.x,target.y,target.z)
      between(upper,shoulder.position,elbow,.159,.147)
      between(lower,elbow,reach,.14,.122)
      hand.rotation.z=target.roll
      hand.rotation.y=target.yaw
      hand.scale.setScalar(target.size)
      fingers.forEach((f,i)=>{
        f.rotation.z=target.fingers[i].angle
        f.rotation.x=target.fingers[i].bend
      })
    }
    showProps(p)
  }
}

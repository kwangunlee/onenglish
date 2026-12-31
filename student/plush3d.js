// Two sewn toys. All meshes and materials belong to this instance of the rig.
function buildPlush3D(kit,id) {
  const {T,root,group,oval,mat,tube,star,face}=kit
  const dog=id==='rocky', sides=[-1,1], pi=Math.PI
  const puppet=group(root), body=group(puppet,0,-1.35,-.12)
  const head=group(puppet,0,.42,.08)
  const ears=[], hands=[], loops=[]
  const mesh=(parent,geometry,material,x,y,z)=>{
    const m=new T.Mesh(geometry,material)
    m.position.set(x,y,z)
    m.castShadow=m.receiveShadow=true
    parent.add(m)
    return m
  }
  let seed=192837
  const rand=()=> (seed=seed*16807%2147483647)/2147483647
  const clamp=v=>Math.max(0,Math.min(1,v))
  // Tileable warp and weft. The over-under pattern also becomes the relief
  // of the cloth. Smooth comb marks sit under the longer three-dimensional pile.
  function weave(mode) {
    const size=128, bytes=new Uint8Array(size*size*4)
    const checks=mode==='checks', knit=mode==='knit'
    for(let y=0;y<size;y++) for(let x=0;x<size;x++){
      const a=x*pi/4,b=y*pi/4
      const warp=Math.cos(a+.36*Math.sin(b))
      const weft=Math.cos(b+.36*Math.sin(a))
      const relief=((x>>3)+(y>>3))%2?warp+.3*weft:weft+.3*warp
      const nap=Math.cos(a*1.5+.62*Math.sin(b*.5)+.9*Math.cos(a*.25+b*.25))
      const n=checks?251:knit?212+27*relief+8*rand():227+9*nap+17*rand()
      const i=(size*y+x)*4
      const band=checks?((x>=64?1:0)+(y>=64?1:0)):0
      bytes[i]=n
      bytes[i+1]=n*(1-.35*band)
      bytes[i+2]=n*(1-.25*band)
      bytes[i+3]=255
    }
    const map=new T.DataTexture(bytes,size,size)
    map.wrapS=map.wrapT=T.RepeatWrapping
    map.repeat.set(checks?18:knit?5:12,checks?9:knit?3:6)
    map.generateMipmaps=true
    map.minFilter=T.LinearMipmapLinearFilter
    map.magFilter=T.LinearFilter
    map.needsUpdate=true
    return map
  }
  const nap=weave('nap'), knit=weave('knit')
  const fabric=color=>mat(color,{map:nap,bumpMap:nap,bumpScale:.006,roughness:.94,envMapIntensity:.68})
  const textile=color=>mat(color,{map:knit,bumpMap:knit,bumpScale:.013,roughness:.79,envMapIntensity:.74})
  const fur=fabric(dog?0xe6974c:0xffdfb6)
  const cream=fabric(0xffebd2), earFur=dog?fabric(0xbb662e):fur
  const lining=fabric(0xff96a0)
  const nose=mat(dog?0x39231f:0xa44e24,{roughness:.43,bumpMap:nap,bumpScale:.009})
  const cloth=textile(dog?0x275db7:0xff739c)
  const seam=textile(dog?0x5189d2:0xe54676)
  const pad=fabric(dog?0x9f522a:0xf69596)

  // A single indexed surface is sampled in proportion to triangle area.
  // Each bristle is a tapered, directionally combed triangle. The normals are
  // interpolated from the backing surface so both sides share the same light.
  const pile=mat(0xffffff,{roughness:.93,side:T.DoubleSide,vertexColors:true,envMapIntensity:.68})
  pile.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <normal_fragment_begin>',
        '#include <normal_fragment_begin>\nnormal *= faceDirection;')
      .replace('#include <opaque_fragment>',[
        'float fuzz = pow(1.0 - clamp(normal.z,0.0,1.0), 3.0);',
        'outgoingLight += (0.096 + 0.23*diffuseColor.rgb)*fuzz;',
        '#include <opaque_fragment>'
      ].join('\n'))
  }
  const rose=new T.Color(dog?0xf0804b:0xff7c86)
  function tint(color,x,y,z,part) {
    if(part==='head'&&z>0){
      const u=Math.abs(x),dx=u-(dog?1.013:1.178),dy=y+.422
      const flush=Math.exp(-14*(dx*dx+dy*dy))
      color.lerp(rose,(dog?.38:.83)*flush)
      if(dog&&y>.88){
        const base=y-.931-.066*Math.cos(u*3.9)
        const edge=1-(x/.659)**2-((y-.87)/.715)**2
        color.lerp(cream.color,clamp(.52+Math.min(base*12,edge*6)))
      }
      const sockets=Math.exp(-11*((u-(dog?.65:.685))**2+(y+.025)**2))
      const jaw=Math.exp(-2.8*((x/.93)**2+((y+.696)/.64)**2))
      const underBow=dog?0:Math.exp(-6*(x*x+(y-1.37)**2))
      color.multiplyScalar(1-.42*sockets-.38*jaw-.17*underBow)
    }else if(part==='muzzle'){
      const underNose=Math.exp(-22*(x*x+(y-.301)**2))
      color.multiplyScalar(1-.45*underNose-.13*clamp(-y*1.9))
    }else if(part==='ear'){
      color.multiplyScalar(1-.18*clamp(y+.5))
    }
    return color
  }
  function fuzz(obj,part,count,length) {
    const geo=obj.geometry,idx=geo.index.array,pos=geo.attributes.position,norm=geo.attributes.normal
    const vec=()=>new T.Vector3()
    const a=vec(),b=vec(),c=vec(),n=vec(),tip=vec(),sv=vec(),v=vec(),q=vec()
    const areas=new Float32Array(idx.length/3)
    const point=(dst,i)=>dst.fromBufferAttribute(pos,i).multiply(obj.scale)
    let area=0
    for(let i=0;i<idx.length;i+=3){
      point(a,idx[i]);point(b,idx[i+1]);point(c,idx[i+2])
      area+=b.sub(a).cross(c.sub(a)).length()
      areas[i/3]=area
    }
    const color=new T.Color()
    if(part==='head'||part==='muzzle'){
      const clothColor=obj.material.color
      const rgb=new Float32Array(pos.count*3)
      for(let i=0;i<pos.count;i++){
        point(a,i)
        tint(color.copy(clothColor),a.x,a.y,a.z,part).toArray(rgb,3*i)
      }
      obj.material=obj.material.clone()
      obj.material.color.setHex(0xffffff)
      obj.material.vertexColors=true
      geo.setAttribute('color',new T.BufferAttribute(rgb,3))
    }
    const vertices=new Float32Array(count*9)
    const normals=new Int16Array(count*9),colors=new Uint8ClampedArray(count*9)
    const basis=geo.attributes.color
    let k=0, triangle=0
    for(let i=0;i<count;i++){
      const target=(i+rand())/count*area
      while(triangle<areas.length-1&&areas[triangle]<target)triangle++
      const j=triangle*3
      const r=Math.sqrt(rand()), s=rand()*r
      const ia=idx[j],ib=idx[j+1],ic=idx[j+2]
      function interp(dst,attribute){
        return dst.fromBufferAttribute(attribute,ia).multiplyScalar(1-r)
          .addScaledVector(q.fromBufferAttribute(attribute,ib),r-s)
          .addScaledVector(q.fromBufferAttribute(attribute,ic),s)
      }
      interp(a,pos).multiply(obj.scale)
      interp(n,norm).divide(obj.scale).normalize()
      // No pile over the articulated eyelids, eyebrows, lips or paw pads.
      if((part==='head'||part==='ear'||part==='muzzle')&&n.z<-.79)continue
      if(part==='head'&&a.z>0){
        const dx=Math.abs(a.x)-(dog?.655:.688)
        if(dx*dx+(a.y+.021)**2<.077 || (Math.abs(dx)<.204&&a.y>.283&&a.y<.536))continue
      }
      if(part==='muzzle'&&Math.abs(a.x)<.39&&a.y<.025&&a.y>-.46&&a.z>0)continue
      if(part==='ear'&&!dog&&obj.material===fur&&a.z>0&&(a.x/.525)**2+(a.y/.565)**2<.93)continue
      if(part==='paw'&&n.z>.608)continue
      if(basis){
        interp(v,basis)
        color.setRGB(v.x,v.y,v.z)
      }else tint(color.copy(obj.material.color),a.x,a.y,a.z,part)
      // Neighbouring fibres share a slow swirl and tuft length. Each tip
      // separates slightly, with a few longer guard hairs at the contour.
      const tuft=Math.sin(a.x*26+a.y*9+Math.sin(a.z*31))*Math.cos(a.y*29-a.z*12)
      const side=Math.sin(a.y*8+a.x*9+a.z*7)*.31+.27*tuft
      const len=length*(.53+.48*rand()+.226*tuft+(rand()>.96?.44:0))
      const spread=length*(.062+rand()*.089)
      v.set(a.x*.56+side+(rand()-.5)*.71,
            (part==='muzzle'?a.y*1.8-.4:-.92)+.36*tuft+(rand()-.5)*.6,
            -.32+(rand()-.5)*.57)
      v.addScaledVector(n,-n.dot(v)).normalize()
      sv.crossVectors(v,n).normalize().multiplyScalar(spread)
      tip.copy(a).addScaledVector(n,len*(.337+.433*rand())).addScaledVector(v,len*1.22)
      a.addScaledVector(n,-.004)
      b.copy(a).sub(sv).toArray(vertices,k)
      c.copy(a).add(sv).toArray(vertices,k+3)
      tip.toArray(vertices,k+6)
      const variance=.868+.18*rand()+tuft*.05
      n.addScaledVector(v,.12*(rand()-.5)).normalize()
      for(let l=0;l<3;l++){
        const tintFactor=255*variance*(l===2?1.14:.78),light=l===2?10:0
        colors[k]=color.r*tintFactor+light
        colors[k+1]=color.g*tintFactor+light*.79
        colors[k+2]=color.b*tintFactor+light*.58
        normals[k++]=n.x*32767
        normals[k++]=n.y*32767
        normals[k++]=n.z*32767
      }
    }
    const fibres=new T.BufferGeometry()
    fibres.setAttribute('position',new T.BufferAttribute(vertices.subarray(0,k),3))
    fibres.setAttribute('normal',new T.BufferAttribute(normals.subarray(0,k),3,true))
    fibres.setAttribute('color',new T.BufferAttribute(new Uint8Array(colors.buffer,0,k),3,true))
    const coat=mesh(obj,fibres,pile,0,0,0)
    coat.scale.set(1/obj.scale.x,1/obj.scale.y,1/obj.scale.z)
    coat.castShadow=false
    return obj
  }

  // Sculpt a unit sphere, recalculating the normals on the final contours.
  function soft(parent,m,x,y,z,shape){
    const geo=new T.SphereGeometry(1,48,32)
    const pos=geo.attributes.position
    for(let i=0;i<pos.count;i++){
      const a=pos.getX(i), b=pos.getY(i), c=pos.getZ(i)
      pos.setXYZ(i,...shape(a,b,c))
    }
    geo.computeVertexNormals()
    return mesh(parent,geo,m,x,y,z)
  }
  const width=dog?1.48:1.735, height=dog?1.52:1.44
  const depth=dog?1.225:1.26
  const profile=v=>1-.088*v+.075*v*v
  const surface=(x,y)=>{
    const v=y/height
    return depth*Math.sqrt(Math.max(0,1-v*v-(x/(width*profile(v)))**2))
  }
  const skull=fuzz(soft(head,fur,0,0,0,(x,y,z)=>[x*width*profile(y),y*height,z*depth]),
                   'head',41000,.068)
  for(const side of sides){
    const pivot=group(head,side*(dog?1.19:1.26),dog?.69:.94,dog?-.06:-.18)
    ears.push({side,pivot})
    if(dog){
      // Pendulous ears, widening towards the heavy end.
      fuzz(soft(pivot,earFur,0,-.70,0,(x,y,z)=>[
        side*(.355-.31*y+.042*(1-y*y))+x*.587*(1-.22*y),
        y*1.145, z*.485+.15*(1-y*y)-.055*y
      ]),'ear',10400,.063)
    }else{
      fuzz(oval(pivot,fur,.047*side,.08,0,.782,.824,.472),'ear',8700,.065)
      fuzz(oval(pivot,lining,.047*side,.075,.249,.523,.566,.273),'ear',2900,.029)
    }
  }
  let bow
  if(!dog){
    bow=group(head,0,1.326,.631)
    for(const side of sides){
      const loop=group(bow,side*.062,0,0)
      loops.push({side,loop})
      fuzz(soft(loop,cloth,side*.364,.033,0,(x,y,z)=>{
        const spread=1+.6*x*side
        const pleat=.033*Math.cos(y*10+x*side*1.1)*(1-x*side)*z
        return [x*.435,y*.365*spread,z*.174*spread+pleat]
      }),'ribbon',1450,.024)
    }
    fuzz(oval(bow,cloth,0,0,.113,.197,.218,.171),'ribbon',420,.025)
  }
  const muzzleY=dog?-.717:-.696
  const muzzleZ=dog?1.013:1.058
  fuzz(soft(head,cream,0,muzzleY,muzzleZ,(x,y,z)=>{
    const groove=Math.exp(-120*x*x)
    return [x*(dog?.919:.815),y*.605,z*(.422+.076*clamp(y)*(1-y)*(1-2*groove))]
  }),'muzzle',9400,.047)
  const snout=soft(head,nose,0,-.358,muzzleZ+.369,(x,y,z)=>[
    x*(dog?.311:.265)*(1+.14*y),y*(dog?.199:.17),z*.162
  ])
  tube(head,fabric(dog?0xb87b53:0xd49362),[
    [0,-.538,muzzleZ+.398],[0,-.615,muzzleZ+.411],[0,-.715,muzzleZ+.422]
  ],.009)
  const gap=dog?.655:.688, eye=dog?.265:.28, eyesY=-.021
  face(head,{
    gap,eye,eyesY,eyesZ:surface(gap,eyesY)-.024,eyeYaw:dog?.385:.313,
    browZ:surface(gap,eyesY+1.45*eye)+.012,
    lipY:muzzleY-.024,lipZ:muzzleZ+.426,lip:dog?.364:.34,lipPitch:.19,
    blush:false,lashes:!dog
  })

  let tail,medal,fruit
  if(dog){
    tail=group(body,-.829,-.566,-.434)
    fuzz(oval(tail,fur,-.404,.025,0,.683,.237,.214),'tail',1500,.052)
    fuzz(oval(tail,cream,-.944,.082,0,.267,.196,.192),'tail',610,.063)
    fuzz(oval(body,fur,0,-.754,0,1.035,1.073,.707),'body',4300,.056)
    oval(body,cloth,0,-.212,.009,1.132,1.104,.835)
    for(const side of sides){
      const collar=oval(body,seam,side*.398,.204,.69,.455,.22,.132)
      collar.rotation.z=side*.382
      tube(body,cloth,[[side*.069,.16,.838],[side*.458,.03,.78],[side*.7,.238,.666]],.043)
      tube(body,seam,[[side*.059,-.44,.819],[side*.067,-.668,.774],[side*.067,-.815,.693]],.018)
    }
    medal=group(body,0,-.112,.934)
    // One lightweight stitch strip follows the curved denim along each hem.
    const stitches=[],normals=[]
    const stitch=(x,y,dx,dy)=>{
      for(const [u,v] of [[0,-1],[1,-1],[1,1],[1,1],[0,1],[0,-1]]){
        const a=x+dx*u-.184*dy*v,b=y+dy*u+.184*dx*v
        const z=Math.sqrt(Math.max(0,1-(a/1.132)**2-((b+.212)/1.104)**2))
        stitches.push(a,b,.018+.835*z)
        normals.push(a/1.132,(b+.212)/1.104,z)
      }
    }
    for(let i=-9;i<=9;i++){
      const a=i*.079
      stitch(a,-.77+.18*a*a,.043,a*.0155)
    }
    for(const side of sides)for(let i=0;i<4;i++)stitch(.109*side,-.697+i*.071,0,.039)
    const embroidery=new T.BufferGeometry()
    embroidery.setAttribute('position',new T.Float32BufferAttribute(stitches,3))
    embroidery.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
    mesh(body,embroidery,mat(0x98bbe9),0,0,0).castShadow=false
    const gold=mat(0xffba25,{roughness:.31,metalness:.32})
    oval(medal,gold,0,0,0,.387,.387,.115)
    mesh(medal,new T.TorusGeometry(.329,.033,12,48),mat(0xffdf60),0,0,.077)
    star(medal,mat(0xa45a1c),0,0,.127,.247,.044,5)
  }else{
    const gingham=weave('checks')
    const cotton=mat(0xffafc5,{map:gingham,bumpMap:knit,bumpScale:.014,roughness:.95,envMapIntensity:.72})
    oval(body,cloth,0,-.079,0,1.033,1.02,.769)
    soft(body,cotton,0,-.975,0,(x,y,z)=>[
      x*1.493*(1-.413*y),y*1.179,z*.893*(1-.284*y)
    ])
    oval(body,seam,0,-.403,0,1.109,.158,.819)
    fruit=group(body,0,-.299,1.384)
    const red=mat(0xea2b21,{roughness:.345,bumpMap:nap,bumpScale:.01})
    const green=mat(0x78ac26,{roughness:.75})
    const kernel=mat(0xffcc57)
    soft(fruit,red,0,0,0,(x,y,z)=>[x*.36*(1+.328*y),y*.435,z*.313*(1+.328*y)])
    for(let i=0;i<6;i++){
      const a=i*pi/3
      const leaf=group(fruit,0,.359,0)
      leaf.rotation.y=a
      oval(leaf,green,0,.022,.13,.087,.049,.174).rotation.x=.333
    }
    tube(fruit,green,[[0,.4,0],[.011,.493,.003],[.049,.559,.008]],.038)
    for(let j=0;j<4;j++){
      const v=.538-j*.398, ring=(1+.328*v)*Math.sqrt(1-v*v)
      for(let i=0;i<6-j;i++){
        const a=(i-(5-j)/2)*.526
        const seed=oval(fruit,kernel,.36*ring*Math.sin(a),.435*v,.313*ring*Math.cos(a),.021,.037,.023)
        seed.rotation.y=a
        seed.rotation.z=-a*.26
      }
    }
  }

  // Props share the torso's transform with the hands, including on turns.
  // Their geometry is allocated once and culled in the resting pose.
  const book=group(body,0,-.134,1.599)
  const paper=mat(0xffeed1), coverPaint=mat(dog?0x245787:0xb53765)
  const coverGeo=new T.BoxGeometry(.856,.851,.117)
  const pageGeo=new T.BoxGeometry(.787,.775,.092)
  const lineGeo=new T.BoxGeometry(.47,.027,.018)
  const leaves=[]
  for(const side of sides){
    const cover=group(book)
    leaves.push({side,cover})
    mesh(cover,coverGeo,coverPaint,.428*side,0,0)
    mesh(cover,pageGeo,paper,.396*side,0,.072)
    for(let i=0;i<3;i++)mesh(cover,lineGeo,coverPaint,.412*side,-.074-i*.085,.121)
    star(cover,side===1?0xffb528:0xf97276,.374*side,.16,.13,.162,.036)
  }
  const page=group(book,0,0,.131)
  mesh(page,new T.BoxGeometry(.771,.761,.012),paper,.391,0,0)
  star(page,0xffad27,.345,.095,.014,.213,.018)
  let ball,bloom,umbrella,canopy
  if(dog){
    ball=group(body)
    oval(ball,mat(0xff743b,{roughness:.4}),0,0,0,.443,.443,.443)
    const stripe=new T.TorusGeometry(.416,.028,9,40)
    for(const side of sides){
      mesh(ball,stripe,paper,side*.159,0,0).rotation.y=pi/2
    }
    for(const side of sides)star(ball,0xffe46c,0,0,side*.442,.143,.018)
  }else{
    bloom=group(body)
    tube(bloom,0x55973d,[[0,-.861,0],[-.062,-.42,.036],[0,0,0]],.032)
    oval(bloom,0x74b547,.084,-.454,.029,.175,.071,.043).rotation.z=.56
    for(let i=0;i<7;i++){
      const a=2*pi*i/7
      oval(bloom,i%2?0xffe7ec:0xfff9d8,-.245*Math.sin(a),.245*Math.cos(a),0,.125,.212,.067).rotation.z=a
    }
    oval(bloom,0xffb332,0,0,.072,.153,.155,.099)
    umbrella=group(body)
    tube(umbrella,0x9b4928,[[-.14,-.062,0],[-.082,-.175,0],[.047,-.1,0],[.05,.26,0],[.05,1.82,0]],.035)
    canopy=group(umbrella,.05,1.78,0)
    oval(canopy,0xffb32e,0,.578,0,.066,.083,.065)
    for(let i=0;i<8;i++){
      const shell=new T.SphereGeometry(1,10,9,i*pi/4,pi/4,0,pi*.484)
      const panel=mesh(canopy,shell,i%2?paper:cloth,0,0,0)
      panel.scale.set(.735,.552,.735)
    }
    canopy.rotation.x=.23
  }
  function props(a){
    const open=clamp(a.book||0)
    book.visible=open>.001
    if(book.visible){
      book.position.y=-1.74+1.606*open
      for(const {cover,side} of leaves)cover.rotation.y=-side*(.27+.85*(1-open))
      page.rotation.y=-pi*(a.page||0)
      book.rotation.x=-.117
    }
    if(dog){
      const w=a.ball||0
      ball.visible=w>.003
      if(ball.visible){
        ball.position.set(a.bx/w,1.35+a.by/w-(1-clamp(w))*1.726,.12+a.bz/w)
        ball.rotation.set(.286,.294,a.bs/w)
      }
    }else{
      const blossom=a.flower||0
      bloom.visible=blossom>.003
      if(bloom.visible){
        bloom.position.set(a.budX/blossom,a.budY/blossom+1.35,1.712)
        bloom.rotation.z=a.budTilt
        bloom.scale.setScalar(clamp(blossom))
      }
      const rain=a.umbrella||0
      umbrella.visible=rain>.003
      if(umbrella.visible){
        const side=a.canopy/rain
        umbrella.position.set(side*1.474,.501,1.535)
        umbrella.rotation.z=side*.063+a.umbrellaTilt
        umbrella.scale.setScalar(clamp(rain))
        canopy.scale.set(clamp(rain*2),1,clamp(rain*2))
      }
    }
  }

  // Shoulders and elbows rotate separately. The paw's local orientation is
  // compensated at the wrist to keep soft pads facing forward during a wave.
  for(const side of sides){
    const shoulder=group(body,side*.927,-.012,.34)
    const elbow=group(shoulder,0,-.585,0)
    const wrist=group(elbow,0,-.574,0)
    shoulder.rotation.order='ZXY'
    elbow.rotation.order='ZXY'
    oval(shoulder,cloth,0,-.066,0,.448,.449,.427)
    const upper=fuzz(oval(shoulder,fur,0,-.343,0,.37,.508,.373),'arm',1750,.048)
    const lower=fuzz(oval(elbow,fur,0,-.246,0,.35,.503,.361),'arm',1950,.048)
    fuzz(oval(wrist,dog?cream:fur,0,0,0,.417,.467,.375),'paw',3810,.052)
    oval(wrist,pad,0,-.075,.35,.223,.166,.042)
    for(const i of sides) {
      oval(wrist,pad,.093*i,.207,.323,.078,.09,.04)
      oval(wrist,pad,.251*i,.102,.284,.065,.077,.041)
    }
    hands.push({side,shoulder,elbow,wrist,upper,lower,counter:new T.Quaternion()})
  }
  // Analytic two-bone reach. Use the usual forward-kinematic wrist as the
  // starting point for each blend and keep the elbow bending outwards.
  const axis=new T.Vector3(0,-1,0),aim=new T.Vector3(),half=new T.Vector3()
  const fore=new T.Vector3(),pole=new T.Vector3(),basis=new T.Quaternion(),target=new T.Quaternion()
  const wristEuler=new T.Euler(0,0,0,'ZXY')
  function reach(rig,a){
    const {side,shoulder,elbow,wrist,upper,lower,counter}=rig
    const w=side<0?a.lh:a.rh
    if(!w)return
    const f=clamp(w),q=f/w
    const x=side<0?a.lx:a.rx,y=side<0?a.ly:a.ry,z=side<0?a.lz:a.rz
    const pad=side<0?a.lp:a.rp,roll=side<0?a.lr:a.rr
    // Recover body-space hand position and orientation before moving the arm.
    aim.copy(wrist.position).applyQuaternion(elbow.quaternion).add(elbow.position)
      .applyQuaternion(shoulder.quaternion).add(shoulder.position).multiplyScalar(1-f)
    aim.x+=q*x;aim.y+=q*y+1.35*f;aim.z+=q*z+.12*f
    counter.multiplyQuaternions(shoulder.quaternion,elbow.quaternion).multiply(wrist.quaternion)
    const lift=f*clamp((y/w+1.47)*.512)
    shoulder.position.y+=lift*.822
    shoulder.position.z+=lift*.803+.179*f
    shoulder.position.x+=.15*lift*side
    aim.sub(shoulder.position)
    const span=aim.length()
    const length=Math.max(.581,span*.514)
    half.copy(aim).multiplyScalar(.5)
    pole.set(side,-.74,-.487).projectOnPlane(aim).normalize()
    half.addScaledVector(pole,Math.sqrt(Math.max(0,length*length-span*span*.25)))
    fore.subVectors(aim,half).normalize()
    shoulder.quaternion.setFromUnitVectors(axis,half.normalize())
    basis.setFromUnitVectors(axis,fore)
    elbow.quaternion.copy(shoulder.quaternion).invert().multiply(basis)
    elbow.position.y=wrist.position.y=-length
    upper.position.y=-.568*length;upper.scale.y=.862*length
    lower.position.y=-.426*length;lower.scale.y=.866*length
    target.setFromEuler(wristEuler.set(2.291*(1-pad/w),0,roll/w))
    wrist.quaternion.copy(basis).invert().multiply(counter.slerp(target,f))
  }
  // Only large shapes need a shadow pass. Seeds, glints, embroidery and
  // the moving lip contours stay crisp without casting tiny jagged marks.
  const size=new T.Vector3()
  puppet.updateMatrixWorld(true)
  puppet.traverse(m=>{
    if(!m.isMesh||!m.castShadow)return
    size.setFromMatrixScale(m.matrixWorld)
    if(m.geometry.type==='TubeGeometry'||size.x*size.y*size.z<.024)m.castShadow=false
  })
  return p=>{
    const a=p.act||{}
    const {ear=0,earBias=0,flap=0,ribbon=0,dip=0,sink=0,sway=0,recoil=0,
      nose:boop=0,chest=0,sniff=0,badge=0,spin=0,tail:liftTail=0,wag=0}=a
    const {t,breath,nod,tilt,wave,talk,listen,think,happy}=p
    const {yaw=0,pitch=0,cheer=0,curious=0,bounce=0,shy=0,flourish=0}=p
    const oscillation=Math.sin(t*11), beat=wave*oscillation
    puppet.scale.setScalar(1-.116*recoil)
    puppet.position.y=.104*bounce+.041*cheer+.012*happy-sink-.12*recoil
    puppet.position.x=sway
    body.scale.set(1+.048*chest,1+.068*chest,1+.097*chest)
    body.rotation.y=yaw*.3
    body.rotation.z=tilt*.177+.021*beat-.052*flourish-.328*sway
    body.position.y=-1.35+.023*breath+.023*cheer
    head.position.y=.42+.034*breath-.091*nod+.036*listen+.027*happy-.077*shy-dip+.051*chest
    head.scale.setScalar(1+.049*boop)
    snout.scale.set(1+.098*sniff+.123*boop,1+.081*sniff+.105*boop,1+.211*boop)
    snout.position.y=-.358+.032*sniff
    head.rotation.order='YXZ'
    head.rotation.set(pitch+.059*nod+.079*shy-.035*cheer,yaw,
      -tilt+.022*beat+.088*curious-.071*shy+.027*think)
    for(const {side,pivot} of ears){
      const perk=.102*listen+.133*curious+.084*cheer-.081*shy
      const raise=ear+side*earBias
      pivot.rotation.z=side*(.025*Math.sin(2.8*t+side)+perk*(dog?.62:1)+.052*bounce+.032*beat+
        (dog?.096:.25)*raise)
      pivot.position.y=(dog?.69:.94)+(dog?.147:.081)*raise
      pivot.rotation.x=.028*nod+.019*talk+.359*flap-.125*raise
      pivot.rotation.y=side*(.21*raise+.144*flap)
    }
    skull.material.color.setRGB(1,1-.052*shy,1-.059*shy)
    for(const {side,loop} of loops)loop.rotation.z=side*(.048+.058*bounce+.028*beat+.029*talk)+.035*Math.sin(t*2.6)
    if(dog){
      tail.rotation.z=-.59-.24*Math.sin(t*8)*(.25+happy+wave)-.22*liftTail-.619*wag
      tail.position.x=-.829-.294*liftTail
      tail.position.y=-.566+.236*liftTail
      medal.rotation.z=-.058*beat-.067*tilt+spin
      medal.position.z=.934+.446*badge
      medal.position.y=-.112+.076*badge
      medal.scale.setScalar(1+.188*badge)
    }else{
      bow.rotation.z=ribbon*.196
      bow.position.x=.126*ribbon
      fruit.position.set(-.139*wave,-.286+.307*cheer+.464*shy+.17*flourish+.014*breath,
                         1.32+.201*shy+.183*flourish)
      fruit.rotation.z=.055*Math.sin(t*2.4)-.123*flourish
      fruit.rotation.x=-.147*flourish+.082*cheer
      const f=a.fruit||0, w=1-clamp(f),q=f?clamp(f)/f:0
      fruit.position.multiplyScalar(w)
      fruit.position.x+=(a.fx||0)*q
      fruit.position.y+=(a.fy||0)*q+1.35*clamp(f)-2.17*(a.tuck||0)
      fruit.position.z+=(a.fz||0)*q+.12*clamp(f)
      fruit.rotation.z=fruit.rotation.z*w+(a.fr||0)*q
      fruit.rotation.y=(a.fs||0)*q
    }
    props(a)
    for(const rig of hands){
      const {side,shoulder,elbow,wrist,counter,upper,lower}=rig
      const hi=side===1?wave:0
      const chin=side===-1?(curious+think*.41)*(dog?1:.32):0
      const out=side===1?flourish:0
      const lift=dog?cheer:0
      const cover=dog&&side===-1?shy:0
      const fold=dog?0:(1-hi)
      const cuddle=fold*(cheer+shy*1.61+flourish*.68)
      shoulder.position.set(side*(.927-.114*cuddle-.074*chin),-.012,.34)
      shoulder.rotation.y=elbow.rotation.y=0
      elbow.position.y=-.585;wrist.position.y=-.574
      upper.scale.y=.508;upper.position.y=-.343
      lower.scale.y=.503;lower.position.y=-.246
      shoulder.rotation.z=side*(.138+.035*breath+.021*listen+1.34*hi+1.46*lift+1.12*out*(dog?1:0)-.31*fold-.36*chin-.34*cover)
      shoulder.rotation.x=-.184-.348*hi-.395*lift-1.622*chin-1.831*cover-.644*fold-.31*cuddle
      elbow.rotation.z=side*(.813*hi+.617*lift+.232*out*(dog?1:0)+.158*hi*oscillation-.688*fold)
      elbow.rotation.x=-.132-.193*hi-.13*lift-.739*chin-.85*cover-.813*fold-.147*cuddle
      wrist.quaternion.copy(elbow.quaternion).invert().multiply(counter.copy(shoulder.quaternion).invert())
      wrist.rotateZ(side*(.17+hi*(.179+.342*oscillation)+.12*lift-.55*fold))
      wrist.rotateX(2.14*(1-hi-lift)-.253*out)
      reach(rig,a)
    }
    // Keep the frame inside the portrait even in full ear flicks and hops.
    puppet.scale.multiplyScalar(1-.053*Math.max(Math.abs(earBias),Math.abs(ear),Math.abs(sway)*5))
  }
}

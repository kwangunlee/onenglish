// Full-body stage movement for Story Quest's fairy. Coordinates are relative to
// the shoulders and hips, so the silhouette follows her bank and head turns.
;(() => {
  'use strict'
  const {PI,sin,cos,sqrt,max,min}=Math
  const clamp=x=>min(1,max(0,x))
  const ramp=(x,a,b)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u)}
  const hold=(x,a,b,c,d)=>ramp(x,a,b)*(1-ramp(x,c,d))

  // Wrist target, outward hand angle, pitch, yaw, finger curl and pointing.
  // Left and right share local targets, mirrored around the sternum.
  const pose={
    rest:   [1.05,-2.05,.35,2.72,.17,.67,.41,0],
    glide:  [1.49,-1.71,.01,2.17,.03,.61,.21,0],
    ear:    [1.11,-.73,.78,.16,-.19,.66,.15,0],
    startle:[1.12,-.71,.79,.19,.15,.05,.05,0],
    heart:  [.30,-1.53,.79,-.36,.10,.51,.74,0],
    call:   [.65,-.68,1.20,-.23,.12,1.04,.20,0],
    offer:  [1.32,-1.38,.73,1.10,.40,-.71,.26,0],
    down:   [1.20,-2.04,.69,2.34,.10,.26,1.15,1],
    across: [1.58,-1.20,.48,1.45,.02,.02,1.14,1],
    up:     [1.49,-.79,.49,.77,.04,.04,1.16,1],
    joy:    [1.53,-.76,.45,.75,.15,.05,.04,0],
    wave:   [1.35,-.64,.52,.21,.17,.24,.06,0]
  }
  function gesture(p,s,target){
    const {t,sec:u,key:k}=p
    const right=s>0
    const take=window.storyActing?.[k]
    const end=take?.duration||3
    const v=clamp(u/end)
    const mix=(name,amount)=>{
      const b=pose[name]
      for(let j=0;j<b.length;j++)target[j]+=(b[j]-target[j])*amount
    }
    target.set(pose.rest)
    mix('glide',.19+.055*sin(2.18*t+s*.62))
    if(p.mode==='cover'){
      mix(right?'offer':'wave',.92)
      if(!right)target[3]+=.36*sin(t*5.22)*hold(t%6,.1,.46,1.9,2.25)
      return
    }
    const line=hold(u,0,.37,end-.12,end+.35)
    if(k==='rain'){
      if(!right)mix('ear',hold(u,.02,.47,1.43,2.27)+.9*hold(u,2.95,3.36,4.35,5.05))
      else mix('glide',line*.84)
    }else if(k==='gate'){
      mix(right?'heart':'across',line)
    }else if(k==='empty'){
      mix('offer',hold(v,0,.13,.30,.47))
      mix(right?'heart':'down',hold(u,1.46,2.21,end-.05,end+.2))
    }else if(k==='two'){
      // A startled intake, a glance at the sky, then a second, smaller recoil.
      const gasp=take?.beats?.gasp??1.69
      mix('startle',hold(u,.05,.29,.44,.89))
      mix(right?'up':'heart',hold(u,.45,.81,1.08,1.51))
      mix(right?'startle':'heart',hold(u,gasp,gasp+.24,gasp+.56,gasp+.97))
      mix(right?'down':'heart',hold(u,2.54,3.12,3.96,end+.45))
    }else if(k==='moon'||k==='star'||k==='bell'||k==='above'){
      const show=k==='star'||k==='above'?'up':k==='bell'?'across':'down'
      mix(right?show:'glide',line)
      if(k==='bell'&&right)target[3]+=.47*line
    }else if(k==='hello'){
      mix('startle',hold(u,.04,.28,.65,1.28))
      mix(right?'offer':'heart',hold(u,.86,1.54,2.37,3.12))
      mix(right?'offer':'heart',hold(u,2.65,3.44,end-.05,end+.25)*.85)
    }else if(k==='pip'||k==='dim'||k==='gift'){
      mix('heart',line*(right?.62:.96))
    }else if(k==='open'){
      mix('glide',.85)
      mix('joy',.6*hold(u,.32,.92,1.31,2.16))
    }else if(k==='choose'){
      mix('glide',.72*(1-ramp(u,0,.5)))
      mix('offer',hold(u,0,.53,1.26,1.74))
      mix(right?'up':'across',right?hold(u,3.1,3.48,4.26,4.89):hold(u,1.38,1.82,2.54,2.97))
    }else if(k==='order'||k==='brave'){
      mix(right?'offer':'heart',line)
    }else if(k==='call'){
      mix('call',hold(u,0,.32,end-.19,end+.37))
    }else if(k==='signal'||k==='shine'){
      mix(right?'up':'heart',line*.93)
    }else if(k==='reunion'||k==='petals'||k==='lights'){
      mix('joy',hold(u,.07,.54,1.18,1.95))
      mix(right?'offer':'heart',hold(u,1.48,2.12,end-.11,end+.37))
    }else if(k==='promise'){
      const goodbye=hold(u,.1,.62,end+.74,end+1.48)
      mix(right?'wave':'heart',goodbye)
      if(right)target[3]+=.34*sin(8*u)*goodbye
    }else{
      mix(right?'offer':'glide',.51*line)
    }
    target[1]+=.038*sin(t*2.54+s*.39)
    target[3]+=.065*sin(t*2.26+s*.38)
  }

  // Painted gossamer over a curved membrane. The fringe, veins and constellations
  // share the membrane UVs and deform with it, including when seen from the back.
  function gossamer(T,lower){
    const canvas=document.createElement('canvas')
    canvas.width=512;canvas.height=224
    const c=canvas.getContext('2d')
    const fill=c.createLinearGradient(0,211,508,18)
    fill.addColorStop(0,'rgba(176,134,255,.76)')
    fill.addColorStop(.36,lower?'rgba(245,168,248,.58)':'rgba(159,185,255,.65)')
    fill.addColorStop(.8,lower?'rgba(255,207,248,.63)':'rgba(146,245,255,.55)')
    fill.addColorStop(1,'rgba(255,246,255,.99)')
    c.fillStyle=fill;c.fillRect(0,0,512,224)
    c.lineCap='round'
    for(const sign of [-1,1]){
      c.beginPath()
      for(let i=0;i<=96;i++){
        const u=i/96
        c.lineTo(512*u,112+sign*112*profile(u))
      }
      c.strokeStyle='#e8e3ff';c.lineWidth=13;c.stroke()
      c.strokeStyle='#fffce5';c.lineWidth=7;c.stroke()
      c.beginPath()
      c.moveTo(24,112);c.bezierCurveTo(142,112+sign*14,266,112+sign*112,482,112+sign*18)
      c.lineWidth=3;c.strokeStyle='#fff9ffb5';c.stroke()
      c.beginPath()
      c.moveTo(70,112);c.bezierCurveTo(174,112,312,112+sign*30,490,112)
      c.lineWidth=2;c.strokeStyle='#fffcccaf';c.stroke()
    }
    for(const [x,y,r] of [[171,131,4],[234,83,9],[279,127,4],[319,87,5],[370,118,23],[412,152,7],[436,79,4]]){
      c.fillStyle='#fffdee';c.beginPath()
      for(let i=0;i<8;i++){
        const a=PI*i/4,k=i%2?.28:1
        c.lineTo(x+cos(a)*k*r,y+sin(a)*k*r*1.25)
      }
      c.closePath();c.fill()
    }
    const tex=new T.CanvasTexture(canvas)
    tex.colorSpace=T.SRGBColorSpace
    tex.anisotropy=2
    const material=new T.MeshPhongMaterial({map:tex,emissiveMap:tex,emissive:0xc0b1ff,
      color:0xb5a8de,specular:0x9ec0ff,shininess:24,depthWrite:false,
      side:T.DoubleSide,transparent:true,forceSinglePass:true})
    material.forceSinglePass=true
    return material
  }
  function profile(u){
    return Math.sqrt(Math.max(0,4*u*(1-u)))*(.63+.54*u)
  }

  // A regular surface with a pair of precomputed bend shapes. Only two blend
  // weights change per frame, even when exporting the story at full resolution.
  function surface(T,cols,rows,point){
    const pos=[],uv=[],col=[],idx=[],bend=[],twist=[]
    for(let j=0;j<=rows;j++){
      for(let i=0;i<=cols;i++){
        const u=i/cols,v=j/rows,n=j*(cols+1)+i
        const vertex=point(u,v,j)
        pos.push(...vertex.pos);uv.push(...(vertex.uv||[u,v]))
        if(vertex.color)col.push(...vertex.color.toArray())
        if(vertex.bend) {
          bend.push(...vertex.bend)
          twist.push(...vertex.twist)
        }
        if(i<cols&&j<rows)idx.push(n,n+1,n+cols+1,n+1,n+cols+2,n+cols+1)
      }
    }
    const geo=new T.BufferGeometry()
    const attribute=(a,size=3)=>new T.Float32BufferAttribute(a,size)
    geo.setIndex(idx);geo.setAttribute('position',attribute(pos));geo.setAttribute('uv',attribute(uv,2))
    if(col.length)geo.setAttribute('color',attribute(col))
    if(bend.length){
      geo.morphTargetsRelative=true
      geo.morphAttributes.position=[attribute(bend),attribute(twist)]
    }
    geo.computeVertexNormals()
    return geo
  }

  function attachWings(kit,wings){
    const {T,mesh}=kit
    const wingPaint=[gossamer(T,false),gossamer(T,true)]
    for(const w of wings){
      const {i,side:s,hinge}=w
      for(const pane of hinge.children)pane.visible=false
      hinge.position.set(s*.28,i?-1.42:-1.31,-.54)
      const geo=surface(T,32,10,(a,b)=>{
        const u=.5-.5*cos(PI*a)
        const v=(2*b-1)*profile(u)
        return {
          pos:[s*(i?2.19:2.645)*u,(i?.49:.665)*v+.095*sin(PI*u),.17*v*v-.11*u*u],
          uv:[u,.5+.5*v],bend:[0,.065*u*u,.29*u*u],twist:[0,.07*v*u,v*u*.25]
        }
      })
      const membrane=mesh(hinge,geo,wingPaint[i])
      membrane.receiveShadow=membrane.castShadow=false
      membrane.renderOrder=i?2:1
      w.membrane=membrane
    }
    return p=>{
      const t=p.t
      const flutter=t*13.25+.51*sin(2.79*t)+.18*sin(1.14*t)
      const surprise=p.surprise||0,joy=p.joy||0
      for(const {i,side:s,hinge,membrane} of wings){
        const phase=flutter-i*.59+s*.054
        const stroke=sin(phase),drag=cos(phase)
        const spring=.045*sin(3.2*t+.25*s)
        const spread=stroke*(.29+.14*surprise+.05*joy)
        hinge.rotation.set(.15*drag,s*(.36+spread+.045*i),
          s*((i?-.44:.36)+spring+.095*drag+.09*joy),'ZXY')
        membrane.morphTargetInfluences[0]=drag
        membrane.morphTargetInfluences[1]=stroke
        membrane.material.emissiveIntensity=.37+.12*stroke+.2*surprise
      }
    }
  }

  function makeSkirt(kit,rig){
    const {T,mesh}=kit
    const {dress,cloth}=rig
    const plain=dress.children.find(child=>child.geometry?.type==='LatheGeometry')
    if(plain)plain.visible=false
    const sash=dress.children.find(child=>child.position.y===-.59)
    if(sash)sash.scale.set(.635,.085,.588)
    const silk=cloth.clone()
    silk.color.set(0xffffff)
    silk.vertexColors=true
    silk.side=T.DoubleSide
    const rings=[
      [.45,0,0x9142d9],[.58,.12,0x9951e1],[.72,.39,0xbb78fe],[.90,.70,0xb871fc],
      [1.04,.93,0xa259eb],[1.12,1.05,0xad67e9],[1.13,1.066,0xffedf4],
      [1.144,1.09,0xffedb4],[1.15,1.10,0xb272f1],[1.183,1.142,0xc17cfc],
      [1.10,1.148,0xe6b6ef],[1.19,1.214,0xffd4ff],[1.18,1.22,0xfcefff]
    ]
    const geo=surface(T,120,rings.length-1,(u,v,j)=>{
      const [radius,drop,tint]=rings[j]
      const a=u*2*PI,f=drop/1.22
      const lobe=cos(12*a)
      const r=radius*(1+(.022+.053*f)*lobe*f)
      const y=-drop+.048*lobe*f**3
      const l=.96+.05*lobe
      return {
        pos:[r*sin(a),y,-r*cos(a)],uv:[u,1-v],color:new T.Color(tint).multiplyScalar(l),
        bend:[.093*f*f,.075*f*f*sin(a),-.038*f*f],
        twist:[-.051*f*f*cos(a),.045*f*f*sin(3*a),.054*f*f*sin(a)]
      }
    })
    const skirt=mesh(dress,geo,silk,0,-.55,0)
    return p=>{
      skirt.morphTargetInfluences[0]=.74*sin(2.27*p.t+.47)+.26*cos(p.t*3.81)
      skirt.morphTargetInfluences[1]=.9*sin(4.45*p.t+.61)
      skirt.rotation.y=.09*sin(2.3*p.t-.45)-.12*(p.turn||0)
      skirt.rotation.x=-.042+.036*cos(2.5*p.t)
    }
  }

  function makeLegs(kit,rig){
    const {T,group,mesh,star}=kit
    const {body,skin,pale,cloth}=rig
    const sphere=new T.SphereGeometry(1,14,10)
    const limb=(parent,material,x,y,z,w,h,d)=>{
      const obj=mesh(parent,sphere,material,x,y,z)
      obj.scale.set(w,h,d)
      return obj
    }
    const slipper=cloth.clone()
    slipper.color.set(0xa759df)
    slipper.roughness=.42
    const trim=kit.mat(0xfdd3ff,{roughness:.52})
    const shoeGeometry=surface(T,24,16,(u,v)=>{
      const a=u*PI*2,r=sin(PI*v)**.68
      return {pos:[.216*r*sin(a),.075-.46*v+.12*v**4,
        .39*v-.115-.237*r*cos(a)]}
    })
    const legs=[-1,1].map(s=>{
      const hip=group(body,s*.32,-2.31,0)
      const knee=group(hip,0,-.66,0)
      const foot=group(knee,0,-.57,0)
      limb(hip,skin,0,-.32,0,.184,.51,.184)
      limb(knee,skin,0,-.22,0,.169,.431,.168)
      const shoe=mesh(foot,shoeGeometry,slipper)
      shoe.material.side=T.DoubleSide
      limb(foot,trim,0,-.04,.016,.187,.052,.184)
      const buckle=star(foot,pale,0,-.153,.334,.083,.02,4)
      buckle.rotation.x=.25
      return {hip,knee,foot,s}
    })
    return p=>{
      const t=p.t
      for(const {s,hip,knee,foot} of legs){
        hip.visible=p.art!=='map'
        const kick=.5+.5*sin(2.22*t+.24*sin(t*.75)+s*1.33)
        const tuck=(p.surprise||0)*.19+(p.joy||0)*.12
        hip.rotation.set(-.19-.21*kick-tuck,.16*s,s*(.006+.062*kick))
        knee.rotation.x=.39+.52*kick+.17*s+tuck
        knee.rotation.z=-s*.11
        foot.rotation.set(.12+.095*sin(2.37*t+s),s*.17,s*(.046+.105*kick))
      }
    }
  }

  // Keep the outside of each elbow rounded as it bends. Two short tangent
  // segments meet at a quadratic arc, with circular rings normal to the arm.
  function sleeve(kit,rig,arm){
    const {T,mesh}=kit
    const {upper,lower,joint}=arm
    upper.visible=lower.visible=joint.visible=false
    const rings=[
      [0,.16],[.16,.16],[.28,.157],[.36,.149],
      [.405,.147],[.455,.146],[.5,.146],[.545,.144],[.595,.144],
      [.64,.142],[.73,.139],[.85,.129],[.94,.113],[1,.105]
    ]
    const steps=12
    const geo=new T.BufferGeometry(),indices=[]
    const attr=()=>new T.BufferAttribute(new Float32Array(rings.length*steps*3),3).setUsage(T.DynamicDrawUsage)
    const positions=attr(),normals=attr()
    const circle=Array.from({length:steps},(_,i)=>[cos(2*PI*i/steps),sin(2*PI*i/steps)])
    for(let k=0;k<rings.length-1;k++)for(let i=0;i<steps;i++){
      const a=k*steps+i,b=k*steps+(i+1)%steps
      indices.push(a,b,a+steps,b,b+steps,a+steps)
    }
    geo.setIndex(indices)
    geo.setAttribute('position',positions)
    geo.setAttribute('normal',normals)
    const skin=mesh(rig.body,geo,rig.skin)
    skin.frustumCulled=false
    const A=new T.Vector3(),B=new T.Vector3(),normal=new T.Vector3()
    const q=new T.Vector3(),d=new T.Vector3(),cross=new T.Vector3()
    return (start,elbow,end,visible)=>{
      skin.visible=visible
      if(!visible)return
      A.subVectors(elbow,start);B.subVectors(end,elbow)
      normal.crossVectors(A,B).normalize()
      let n=0
      for(const [t,r] of rings){
        const u=clamp((t-.36)/.28)
        q.copy(start).addScaledVector(A,2*min(t,.36)+.28*(2*u-u*u))
          .addScaledVector(B,.28*u*u+2*max(0,t-.64))
        d.copy(A).lerp(B,u).normalize()
        cross.crossVectors(d,normal)
        for(const [c,s] of circle){
          const x=c*normal.x+s*cross.x,y=c*normal.y+s*cross.y,z=c*normal.z+s*cross.z
          positions.setXYZ(n,q.x+r*x,q.y+r*y,q.z+r*z)
          normals.setXYZ(n++,x,y,z)
        }
      }
      positions.needsUpdate=normals.needsUpdate=true
    }
  }

  function makeArms(kit,rig){
    const {T}=kit
    const {arms}=rig
    for(const arm of arms)arm.sleeve=sleeve(kit,rig,arm)
    const pole=new T.Vector3(),n=new T.Vector3(),wrist=new T.Vector3(),elbow=new T.Vector3()
    const target=new Float32Array(8)
    return p=>{
      for(const arm of arms){
        const {side:s,shoulder,hand,fingers}=arm
        shoulder.visible=hand.visible=p.art!=='map'
        if(p.art==='map'){arm.sleeve(null,null,null,false);continue}
        gesture(p,s,target)
        const [x,y,z,angle,pitch,yaw,curl,point]=target
        wrist.set(s*x,y,z)
        n.subVectors(wrist,shoulder.position)
        const length=n.length()
        n.normalize()
        // Two-link elbow solve. The pole stays outside the bodice when the
        // hands come to her heart and trails behind the forearm on a reach.
        pole.set(s*.72,-.98,-.58)
        pole.addScaledVector(n,-pole.dot(n)).normalize()
        const h=sqrt(max(.0025,.61**2-(.5*length)**2))
        elbow.copy(shoulder.position).lerp(wrist,.5).addScaledVector(pole,h)
        arm.sleeve(shoulder.position,elbow,wrist,true)
        hand.position.copy(wrist)
        hand.rotation.set(pitch,s*yaw,-s*angle,'ZXY')
        fingers.forEach((f,j)=>{
          const index=j===(s>0?0:3)
          f.rotation.x=(index?1-point:1)*(curl+.067*j+.58*point)
          f.scale.y=index?1+.26*point:1
          f.rotation.z=(1.5-j)*(.055+.10*(1-clamp(curl)))
        })
      }
    }
  }

  window.createStoryFlight=(kit,rig)=>{
    const wings=attachWings(kit,rig.wings)
    const skirt=makeSkirt(kit,rig)
    const legs=makeLegs(kit,rig)
    const arms=makeArms(kit,rig)
    return p=>{wings(p);skirt(p);legs(p);arms(p)}
  }
})()

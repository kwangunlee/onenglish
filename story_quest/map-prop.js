// A folded map held in front of Luna. The lettering-free watercolour is sampled
// in its original coordinates, keeping the three touch targets on the drawings.
;(() => {
  'use strict'
  window.createStoryMap = (kit,image) => {
    const {T,root,mat,mesh,group,oval}=kit
    const unit=154, centerX=686, centerY=690
    const page=group(root,0,(344-centerY)/unit,1.85)
    page.visible=false
    const artwork=new T.Texture(image)
    artwork.colorSpace=T.SRGBColorSpace
    artwork.anisotropy=4
    artwork.needsUpdate=true
    const {sin,PI,exp}=Math
    const paper=mat(0xf8f6f4,{
      roughness:.98,vertexColors:true,map:artwork,
      emissive:0xffeace,emissiveMap:artwork,emissiveIntensity:.087
    })
    // Each pair of edges is traced just inside the printed paper. The two
    // creases are shared positions, with split normals for an actual ridge.
    // [upper x, upper y, lower x, lower y]
    const outline=[
      [[222,464,167,907],[294,473,235,904],[370,484,320,903],
       [434,495,399,906],[498,508,480,915],[562,524,551,933]],
      [[562,524,551,933],[639,509,630,917],[706,499,700,908],
       [763,500,766,914],[822,507,818,921],[878,519,862,933]],
      [[878,519,862,933],[967,495,925,919],[1041,478,999,911],
       [1105,464,1073,902],[1140,458,1143,897],[1161,456,1176,882]]
    ]
    const depths=[.148,-.238,.219,-.089]
    const gripY=625
    const mixes=(a,b,f)=>a+(b-a)*f
    const bound=x=>Math.max(0,Math.min(x,1))
    const smooth=x=>{const v=bound(x);return v*v*(3-2*v)}
    const vertices=[],uv=[],colour=[],indices=[]
    const cols=37,rows=38
    for(const [side,points] of outline.entries()){
      const start=vertices.length/3
      for(let i=0;i<=cols;i++){
        const u=i/cols
        const a=Math.min(points.length-2,Math.floor(u*(points.length-1)))
        const [xt,yt,xb,yb]=points[a].map((v,j)=>mixes(v,points[a+1][j],u*(points.length-1)-a))
        for(let j=0;j<=rows;j++){
          const v=j/rows
          const x=mixes(xt,xb,v)+(side===0?10*(1-u)**5:side===2?-16*u**4:0)*sin(v*PI)
          const y=mixes(yt,yb,v)
          const z=mixes(depths[side],depths[side+1],u)+
            (.041+.026*(v-.5))*sin(u*PI)+.025*sin(PI*v)
          vertices.push((x-centerX)/unit,(centerY-y)/unit,z)
          uv.push(x/1536,1-y/1024)
          const crease=side===0?u:side===1?1-u:0
          const ridge=side===1?u:side===2?1-u:0
          const pressure=exp(-(((x-(side===0?217:1151))/37)**2+((y-gripY-8)/41)**2))
          const occlusion=1-.215*crease**21+.063*ridge**27-.36*pressure
          const shade=occlusion*(1-.08*v+.045*sin(PI*v))
          colour.push(shade,shade,shade)
          if(i<cols&&j<rows){
            const n=start+i*(rows+1)+j
            indices.push(n,n+1,n+rows+1,n+1,n+rows+2,n+rows+1)
          }
        }
      }
    }
    // The old printed hands overlap the edges. Give just those triangles
    // a separate UV island in a blank area of the same paper.
    const patches=new Map()
    for(let i=0;i<indices.length;i+=3){
      const tri=indices.slice(i,i+3)
      if(!tri.some(k=>{
        const x=uv[2*k]*1536,y=(1-uv[2*k+1])*1024
        return y>554&&y<685&&(x<249||x>1115)
      }))continue
      for(const [j,k] of tri.entries()){
        if(!patches.has(k)){
          patches.set(k,vertices.length/3)
          vertices.push(...vertices.slice(3*k,3*k+3))
          colour.push(...colour.slice(3*k,3*k+3))
          uv.push(uv[2*k]+(uv[2*k]<.5?495:-427)/1536,uv[2*k+1]+25/1024)
        }
        indices[i+j]=patches.get(k)
      }
    }
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
    geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    geometry.setAttribute('color',new T.Float32BufferAttribute(colour,3))
    geometry.setIndex(indices)
    geometry.computeVertexNormals()
    mesh(page,geometry,paper)
    const back=mesh(page,geometry,mat(0xb18055,{side:T.DoubleSide}),0,-.017,-.024)
    back.scale.x=1.003
    back.castShadow=false

    const hands=[]
    const skin=mat(0xffc8a8,{roughness:.77,emissive:0xb44726,emissiveIntensity:.085})
    for(const side of [-1,1]){
      const left=side===-1
      const x=left?211:1152
      const grip=group(page,(x-centerX)/unit,(centerY-gripY)/unit,depths[left?0:3]+.023)
      oval(grip,skin,side*.062,-.043,-.131,.242,.286,.17)
      for(let j=0;j<3;j++){
        const pad=oval(grip,skin,side*(.199-.022*(j-1)**2),.133-j*.151,-.035,
          .123-.009*j,.10-.005*j,.122)
        pad.rotation.z=side*(.21-.16*j)
      }
      const thumb=group(grip,side*.13,-.115,.049)
      oval(thumb,skin,0,.142,.066,.145,.269,.134)
      hands.push({side,thumb})
    }
    return p=>{
      page.visible=p.art==='map'
      if(!page.visible)return
      const t=p.t
      const rise=1-smooth(t/.64)
      const settle=sin(9*(t-.53))*exp(-3.2*Math.max(0,t-.53))*smooth(t/.53)
      // After the page turn, movement at any target stays within a few pixels.
      page.position.y=(344-centerY)/unit-.51*rise+.046*settle+.014*sin(2.4*t)
      page.rotation.x=.174*rise-.031*settle+.014*sin(2.4*t-.48)
      page.rotation.z=.03*rise+.004*sin(1.75*t)
      page.rotation.y=.016*sin(1.4*t+.7)
      for(const {side,thumb} of hands){
        thumb.rotation.z=side*(.80+.046*sin(t*3.9+side)+.08*settle)
      }
    }
  }
})()

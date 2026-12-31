// A sprung cabin rides on two independently rolling tyres.
function drawRacer(ctx,p,face){
  const c=ctx,{cos,sin,PI}=Math,t=p.t,turn=p.turn
  const grad=(g,s)=>{s.forEach((v,i)=>g.addColorStop(i/(s.length-1),v));return g}
  const vert=(a,b,...s)=>grad(c.createLinearGradient(0,a,0,b),s)
  const horiz=(a,b,...s)=>grad(c.createLinearGradient(a,0,b,0),s)
  const glow=(x,y,r,...s)=>grad(c.createRadialGradient(x,y,0,x,y,r),s)
  const shape=s=>typeof s==='string'?new Path2D(s):s
  function fill(path,color){c.fillStyle=color;c.fill(shape(path))}
  function line(path,color,w){c.lineWidth=w;c.strokeStyle=color;c.stroke(shape(path))}
  function oval(x,y,w,h,color,a=0){
    c.beginPath()
    c.ellipse(x,y,w,h,a,0,PI*2)
    c.fillStyle=color
    c.fill()
  }
  // Small reusable texture of soft fibres. It moves with the fabric.
  if(!drawRacer.fleece){
    const tile=typeof OffscreenCanvas==='function'?new OffscreenCanvas(128,128):c.canvas.ownerDocument.createElement('canvas')
    tile.width=tile.height=128
    const f=tile.getContext('2d')
    let seed=217
    const rand=()=>((seed=seed*16807%2147483647)/2147483647)
    f.lineWidth=.67
    for(const ink of ['#fff9ed65','#2d101644']){
      f.strokeStyle=ink
      f.beginPath()
      for(let i=0;i<4000;i++){
        const x=128*rand(), y=128*rand(), a=6.28*rand()
        f.moveTo(x,y)
        f.lineTo(x+cos(a)*1.6,y+sin(a)*1.9)
      }
      f.stroke()
    }
    drawRacer.fleece=c.createPattern(tile,'repeat')
  }
  function fabric(path){
    c.save();c.globalAlpha*=.43;fill(path,drawRacer.fleece);c.restore()
  }
  const {cheer=0,bounce=0,curious=0,flourish=0,shy=0,yaw=0,pitch=0}=p
  const a=p.act||{}
  const {back=0,lane=0,paw=0,fold=0,wheelie=0,launch=0,roll=0,toe=0}=a
  const spring=bounce*sin(7*t),spin=flourish*sin(6*t),hello=p.wave*sin(9*t)
  const lift=cheer*Math.max(0,sin(8*t))**2
  const pulse=.5+.10*sin(t*2.6)+.22*p.talk+.22*p.happy+.38*p.wave+.4*lift-.27*shy
  const up=-3*p.breath-5*p.talk-7*p.happy-8*p.wave+6*p.nod+8*shy-7*spring-4*curious-86*(a.spring||0)-22*wheelie
  const sway=p.tilt*.65+turn*.04+sin(t*2.2)*.008-.071*hello-.08*curious-.08*spin+.04*shy-(a.bank||0)-.02*(a.rumble||0)
  const steer=.27*hello+.2*curious+.38*spin-.18*turn+(a.steer||0)
  const scale=1-back-.052*Math.abs(paw)-.11*fold
  c.save()
  c.lineCap=c.lineJoin='round'
  c.translate(256+lane*79,450-94*back)
  c.scale(scale,scale)
  c.translate(0,-450)
  c.save()
  c.translate(0,450)
  c.scale(1,.099)
  oval(0,0,244,244,glow(0,0,244,'#261829aa','#35203282','#39213500'))
  c.restore()
  for(const s of [-1,1]){
    oval(s*159,451,67,9,'#30152144')
    oval(s*159,451,51,5,'#25132361')
  }
  c.translate(0,-23*lift-10*Math.max(0,spring)-94*launch)
  for(const s of [-1,1]){
    oval(s*119,372,43,63,glow(s*119-16,389,68,'#58434a','#2d202b','#160f21'))
  }
  c.save()
  c.translate(turn*6,up*.52)
  fill('M-110 332 H110 L96 373 Q92 392 74 393 Q0 398 -74 393 Q-92 392 -96 373Z',vert(355,396,'#241525','#503136','#613933','#37222b'))
  line('M-80 389 Q0 394 80 389','#e69a7433',2)
  c.restore()
  if(a.spring>.08){
    for(const s of [-1,1]){
      const coil=new Path2D()
      for(let k=0;k<=48;k++)coil.lineTo(s*102+9*sin(k*.77),405-k*(22+76*a.spring)/48)
      line(coil,'#e8ac55',4)
    }
  }
  for(const s of [-1,1]){
    c.save()
    const raised=Math.max(0,s*paw)
    const hop=-4*Math.max(0,s*hello)+s*2*spring-39*raised-46*wheelie
    c.translate(s*159,369+hop)
    c.rotate(s*-.025+turn*.06+steer*.18+s*shy*.13-s*(fold*1.18+.22*raised+toe*.56))
    c.scale(s*(1+s*steer*.13),1)
    const tire=shape('M-62 -7 C-62 -61 -46 -88 -6 -88 C40 -91 62 -64 65 -13 C68 52 45 83 11 85 L-9 85 C-47 85 -63 52 -62 -7Z')
    fill(tire,horiz(-62,66,'#170f1d','#38272f','#634849','#503b40','#392633','#583b3d'))
    c.save()
    c.clip(tire)
    fill(tire,vert(-89,86,'#ffead876','#24172b66','#261a2400','#150c1d99'))
    for(let i=0;i<13;i++){
      const a=((PI*4+roll+.3*spring+.65*spin+.28*lift+.04*hello+i*PI/13)%PI)-PI/2
      const y=85*sin(a), k=cos(a)
      c.beginPath()
      c.moveTo(18-k*5,y-4*k)
      c.quadraticCurveTo(36,y+5*k,44,y+6*k)
      c.lineTo(61,y-2*k)
      c.strokeStyle='#100b192d'
      c.lineWidth=2*k+.2
      c.stroke()
    }
    fabric(tire)
    c.save()
    c.translate(-s*(11*steer+18*yaw),0)
    oval(-10,-18,39,69,'#24111b88')
    oval(-9,-18,33,65,horiz(-40,25,'#765041','#e2ae80','#fff2c8','#d39465'))
    oval(-12,-21,27,62,vert(0,45,'#5630289e','#ffebc800'))
    c.restore()
    oval(0,-25,100,70,glow(0,-35,91,'#240c14ca','#30141db4','#180f1800'))
    c.restore()
    line(tire,vert(-65,80,'#ffe0ca99','#fbd6c449','#eb9f7400'),1.6)
    c.restore()
  }
  c.save()
  c.translate(6*turn+8*yaw,318+up+18*pitch)
  c.rotate(sway)
  c.translate(0,-318)
  c.save()
  c.translate(6*turn,232+3*p.nod)
  c.rotate(.38*p.tilt-.036*p.listen-.047*curious+.027*shy)
  c.scale(1+.013*p.breath,1+.018*p.breath+.027*p.listen)
  c.translate(0,-232)
  const dome=shape('M-151 245 C-151 133 -86 60 0 60 C86 60 151 133 151 245Z')
  fill(dome,vert(60,242,'#95ebff','#77bcff','#91caff','#cae7ff','#a4baed'))
  c.save()
  c.clip(dome)
  fill(dome,horiz(-151,151,'#fcffffad','#86bef54a','#b7deff00','#c2eaff0a','#e9f9ffcc'))
  fill(dome,glow(-24,244,182,'#faeaff9e','#e8ddff32','#97d3ff00'))
  fill('M-160 240 Q-125 193 -75 207 Q-11 227 99 207 Q134 206 159 228 L159 259 H-160Z',vert(204,243,'#db9fd53d','#b287c55f','#7860a580'))
  fill('M-142 202 C-132 117 -67 63 2 63 Q94 64 132 164 Q78 108 17 107 Q-89 104 -142 202',vert(68,132,'#ffffffe3','#ffffff36','#ffffff00'))
  c.save()
  c.translate(turn*8+yaw*20,177+6*p.nod-4*p.listen+4*shy+15*pitch)
  face(c,p,{eyesY:0,gap:56,eye:25,lipY:16,lip:29,blue:true,blush:false,lashes:false,brows:false})
  c.restore()
  c.translate(3*sin(t*1.2)-turn*6,0)
  fill('M-119 159 Q-114 118 -67 93 Q-56 86 -47 89 Q-91 111 -106 151 Q-120 189 -119 159',vert(86,168,'#fffffff0','#ffffff16'))
  fill('M79 94 Q114 117 125 161 Q128 180 118 166 Q108 138 85 121 Q114 142 100 123 Q93 106 79 94',vert(102,167,'#ffffff37','#ffffffdf','#ffffff64'))
  oval(-126,172,4,13,'#ffffffa6',.39)
  oval(67,92,7.8,3.5,'#ffffffaf',.53)
  c.restore()
  line(dome,vert(59,236,'#fff','#f6feffd4','#d5eaff83','#fce7fa'),3.4)
  line('M-145 218 Q-141 166 -116 131','#ffffff90',2.8)
  c.restore()
  const hood=shape('M-118 229 C-173 226 -207 254 -204 308 C-201 360 -179 375 -128 376 Q0 383 128 376 C179 375 201 360 204 308 C207 254 173 226 118 229 Q0 235 -118 229Z')
  fill(hood,vert(228,381,'#ff928c','#ff3834','#f4221b','#e11c11','#891021'))
  c.save()
  c.clip(hood)
  fill(hood,horiz(-208,208,'#ff915d6e','#ff6c3700','#fb2b0f00','#ff763874'))
  fill(hood,glow(-189,225,116,'#fff3efa8','#ffb0de42','#fd788c00'))
  fill(hood,glow(182,243,115,'#ffdca7bb','#ff827345','#ff6f4c00'))
  c.save()
  c.translate(9*turn+26*yaw,0)
  const stripe=shape('M-27 225 C-31 271 -31 337 -29 386 H29 C31 337 31 271 27 225Z')
  fill(stripe,vert(228,381,'#fffbf0','#fff7ed','#fff2e9','#efd9d0','#cda796'))
  line(stripe,'#fff8da73',1.6)
  c.restore()
  fabric(hood)
  line('M-187 254 Q-168 225 -113 230 Q0 235 113 230 Q164 227 184 254','#fffcf179',4)
  c.restore()
  line(hood,vert(227,380,'#fff5f7cc','#ffccaa55','#8d163f2a'),1.8)
  for(const s of [-1,1]){
    c.save()
    c.translate(s*130+5*turn+20*yaw,319+1.2*s*sin(1.8*t))
    const power=Math.max(.04,pulse+.33*s*hello+1.05*((s<0?a.flashL:a.flashR)||0)-.49*(a.dim||0))
    c.save()
    c.scale(s,1)
    c.globalAlpha*=Math.min(1,power*.66)
    fill('M-23 0 L-27 151 L106 151 L24 0Z',vert(5,145,'#fff8c78c','#fff0aa44','#fff6c600'))
    c.restore()
    oval(0,0,36,36,vert(-36,36,'#ae101a','#e53013','#ffa64a'))
    oval(0,0,33,33,vert(-33,33,'#ffb648','#e65b14','#98200e'))
    oval(0,0,29.5,29.5,'#b9340c')
    oval(0,0,27,27,glow(-2,-3,30,'#ffffff','#fffcda','#ffdc6a','#f5761b'))
    c.save()
    c.globalAlpha*=Math.min(1,.6+power*.45)
    const r=51+15*power
    oval(0,0,r,r,glow(0,0,r,'#ffffdcee','#fff38787','#ff8a231c','#ff770000'))
    c.restore()
    oval(-1,-2,19,19,glow(-2,-3,21,'#fff','#fffff9c4','#fffff900'))
    oval(-11,-16,7,2.4,'#fff9cbda',-.56)
    c.restore()
  }
  // Keep the same visual cues when WebGL isn't available.
  function item(weight,x,y,draw,angle=0){
    if(!(weight>.008))return
    c.save()
    c.translate(x,y)
    c.rotate(angle)
    c.scale(weight,weight)
    draw()
    c.restore()
  }
  const gold='#ffca49',ink='#33253b',cream='#fff9e9'
  function badge(radius,colour=gold){
    const path=new Path2D()
    for(let i=0;i<10;i++){
      const r=i%2?radius*.48:radius
      path.lineTo(r*sin(i*PI/5),-r*cos(i*PI/5))
    }
    path.closePath()
    fill(path,colour)
    line(path,'#ac5623',2)
  }
  for(const s of [-1,1]){
    item(Math.max(a.twin||0,(a.flag||0)*s),s*133,237,()=>{
      c.scale(s,1)
      line('M0 0V-153',ink,5)
      oval(0,-154,6,6,gold)
      for(let y=0;y<4;y++)for(let x=0;x<6;x++){
        c.fillStyle=(x+y)%2?cream:ink
        c.fillRect(x*10,-147+y*11+4*sin(x+(a.flutter||0)),10.5,11.5)
      }
    },s*(.09+.094*(a.flutter||0)))
    item(Math.max(a.mirrors||0,(a.mirror||0)*s),s*133,237,()=>{
      c.scale(s,1)
      line('M0 0 Q13 -29 41 -31',ink,9)
      oval(40,-31,31,20,'#aa2227')
      oval(40,-31,25,15,vert(-46,-15,cream,'#80c9e9','#4485b0'))
    },-s*(a.ear||0)-.31*(a.mirrorTurn||0))
    item(Math.max((a.aerial||0)*s,(a.flower||0)*s),s*125,237,()=>{
      line('M0 0V-146',a.flower?'#418e56':ink,5)
      c.translate(0,-146)
      if(a.flower){
        for(let k=0;k<6;k++){
          c.rotate(PI/3)
          oval(0,-17,10,15,'#fd4985')
        }
        oval(0,0,12,12,gold)
      }else badge(24)
    },s*(.245+(a.rod||0)))
    item(a.wipe,s*105,223,()=>{
      c.scale(s,1)
      const q=a.sweep||0
      for(const [x,y] of [[-12,-54],[8,-34],[12,-72],[-25,-105]]){
        oval(x,y,3*(a.rain||0),6*(a.rain||0),'#337caf')
      }
      line('M0 0 L'+(23-43*q)+' '+(-64-47*q),ink,6)
      oval(0,0,7,6,'#544458')
    })
  }
  item(a.book,0,311,()=>{
    c.fillStyle='#1e6395';c.fillRect(-64,-40,128,80)
    c.fillStyle=cream;c.fillRect(-59,-35,118,70)
    for(const side of [-1,1]){
      for(let k=0;k<3;k++)line('M'+side*11+' '+(k*11-13)+'h'+side*34,ink,3)
    }
    c.scale(cos((a.page||0)*PI),1)
    c.fillStyle='#ffeab3';c.fillRect(0,-32,57,64)
    c.translate(27,0);badge(14)
  })
  item(a.signal,0,314,()=>{
    c.fillStyle=ink;c.fillRect(-61,-22,122,44)
    for(const [i,col] of ['#ff3d38','#ffd126','#37e18b'].entries())
      oval((i-1)*39,0,15,15,i===Math.round((a.green||0)*2)?col:'#645056')
  })
  item(a.medal,0,310,()=>{
    fill('M-20 0L-30 43L0 28L30 43L20 0Z','#347fc0')
    oval(0,-8,35,35,vert(-39,23,'#fffabb',gold,'#d48d28'))
    c.translate(0,-8);badge(21,'#a93138')
  })
  item(a.compass,0,314,()=>{
    oval(0,0,43,43,gold)
    oval(0,0,37,37,cream)
    for(let i=0;i<4;i++){line('M0 -29V-34',ink,3);c.rotate(PI/2)}
    c.rotate(a.needle||0)
    fill('M0 -29L8 0H-8Z','#d52c61')
    fill('M0 29L8 0H-8Z','#2265a1')
    oval(0,0,5,5,gold)
  })
  item(a.heart,0,313,()=>{
    fill('M0 -18C-35 -68 -83 -12 0 45C83 -12 35 -68 0 -18',vert(-39,45,'#ff96b2','#fa3265','#bd1647'))
    oval(-22,-20,10,5,'#ffffffac',-.45)
  })
  item(a.shades,turn*8+yaw*20,177+6*p.nod-4*p.listen+4*shy+15*pitch,()=>{
    line('M-106 0H106',ink,6)
    for(const s of [-1,1]){
      oval(s*56,0,40,33,gold)
      oval(s*56,0,36,29,vert(-29,29,'#425372','#1b1226'))
      line('M'+(s*56-17)+' -8l13 -10','#ffffffbb',4)
    }
  })
  item(a.cone,0,305-56*sin(PI*(a.taste||0)),()=>{
    fill('M-23 -18H23L0 48Z',gold)
    c.translate(0,-19)
    c.scale(1-.6*(a.taste||0),1-.6*(a.taste||0))
    oval(0,-3,30,25,'#ff77a8')
    oval(0,-21,18,14,cream)
    oval(0,-36,8,8,'#be2438')
  },.19-.41*(a.taste||0))
  item(a.ball,122*(a.ballX||0),353-93*(a.ballY||0),()=>{
    oval(0,0,26,26,vert(-26,26,cream,'#bbb3bf'))
    fill('M0 -11L10 -4L7 8H-7L-10 -4Z',ink)
    for(let k=0;k<5;k++){c.rotate(2*PI/5);oval(0,22,6,3,ink)}
  },2.65*(a.ballX||0))
  if(a.stars)for(let k=-1;k<=1;k++){
    const phi=.94*cos(a.orbit||0)+k*.46
    item(a.stars,190*sin(phi),232-197*cos(phi),()=>badge(18),phi)
  }
  const flash=Math.max(0,cos(t*2.25))**10+p.wave*.4+cheer*.5+flourish*.65
  if(flash>.03){
    c.save()
    c.translate(112+sin(t)*2,127)
    c.scale(flash,flash)
    oval(0,0,15,15,glow(0,0,15,'#fffeffd4','#ffffff00'))
    fill('M0 -13 Q1 -1 10 0 Q1 1 0 13 Q-1 1 -10 0 Q-1 -1 0 -13','#fff')
    c.restore()
  }
  c.restore()
  c.restore()
}

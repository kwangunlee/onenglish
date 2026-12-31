// Starlight fairy. The hair, ribbons, fingers, wings and bodice have separate pivots.
function drawLuna(c,p,face){
  const t=p.t,a=p.act||{}
  const {lean=0,rise=0,skirt=0,wing=0,spread=0,fold=0,ear=0,sway=0,gem=0}=a
  const mix=(g,colors)=>{
    colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col))
    return g
  }
  const lit=(x,y,r,...colors)=>mix(c.createRadialGradient(x,y,0,x,y,r),colors)
  const shade=(x,y,X,Y,...colors)=>mix(c.createLinearGradient(x,y,X,Y),colors)
  const shape=(d,paint,edge,width=1.5)=>{
    const path=new Path2D(d)
    c.fillStyle=paint
    c.fill(path)
    if(edge){c.lineWidth=width;c.strokeStyle=edge;c.stroke(path)}
  }
  const ball=(x,y,w,h,color,angle=0)=>{
    c.beginPath();c.ellipse(x,y,w,h,angle,0,2*Math.PI);c.fillStyle=color;c.fill()
  }
  function star(x,y,r,n,paint,rotate=0,stroke=''){
    c.save();c.translate(x,y);c.rotate(rotate)
    c.beginPath()
    for(let i=0;i<2*n;i++){
      const a=Math.PI*i/n
      const l=r*(i%2?(n===4?.24:.6):1)
      c.lineTo(l*Math.sin(a),-l*Math.cos(a))
    }
    c.closePath()
    c.fillStyle=paint;c.fill()
    if(stroke){c.lineJoin='round';c.strokeStyle=stroke;c.lineWidth=r*.14;c.stroke()}
    c.restore()
  }
  // All foreground parts use the same projected coordinates as the 3D rig.
  function drawArm(side){
    const {x,y,ex,ey,size,roll,yaw,fingers}=lunaLimb(p,side)
    function segment(x0,y0,x1,y1,width){
      const len=Math.hypot(x1-x0,y1-y0)
      c.save()
      c.translate(x0,y0)
      c.rotate(Math.atan2(y1-y0,x1-x0))
      c.strokeStyle=shade(0,-width,0,width,'#ffebd9','#ffdbbe','#f3ae96','#da847c')
      c.lineWidth=2*width
      c.lineCap='round'
      c.beginPath();c.moveTo(0,0);c.lineTo(len,0);c.stroke()
      c.restore()
    }
    c.save()
    segment(62*side,126,100*ex,-100*ey,15)
    segment(100*ex,-100*ey,100*x,-100*y,13)
    c.translate(100*x,-100*y)
    c.rotate(-roll)
    c.scale(size*Math.cos(yaw*.72),size)
    for(let j=0;j<4;j++){
      const index=side>0?j:3-j,reach=[22,26,23,18][index]*Math.cos(fingers[j].bend)
      c.save()
      c.translate(8.6*(j-1.5),-13)
      c.rotate(-fingers[j].angle)
      ball(0,-reach*.5,5.35,6+reach*.51,shade(-6,0,6,0,'#ed9987','#ffdfc5','#ffedd8','#f3a38b'))
      c.restore()
    }
    ball(0,-8,18,19,lit(-6,-15,30,'#fff2dc','#ffdbba','#e68e7e'))
    ball(-side*16,-10,7,14,lit(-side*16,-17,24,'#ffeacf','#ffbea2'),-side*.73)
    c.restore()
  }
  function paintProp(name){
    const item=lunaObject(p,name)
    if(!item)return
    const {x,y,r,roll}=item
    c.save()
    c.translate(100*x,-100*y)
    c.rotate(-roll)
    c.scale(r,r)
    const gold=shade(-5,0,6,0,'#e3972c','#fff8ad','#ffc244')
    const cream=lit(-9,-18,47,'white','#fff9ed','#f4d3c4')
    if(name==='spark'||name==='wand'){
      if(name==='wand'){
        c.fillStyle=gold
        c.fillRect(-4,-83,8,101)
        for(let j=0;j<4;j++)ball(0,-24-j*8,5.4,2,'#e782d3')
        ball(0,20,6,7,gold)
        c.translate(0,-82)
      }
      star(0,0,23,5,lit(-9,-12,40,'#ffffc1','#ffcc46','#ff9e29'),0,'#fff1a7')
      star(-7,-5,7,4,'white')
      star(22,-17,7,4,'#fffec2')
      star(-24,13,6,4,'white')
    }else if(name==='heart'){
      shape('M0 -10 C-12 -30 -43 -9 0 20 C43 -9 12 -30 0 -10',
        lit(-12,-12,37,'#ffd4d8','#ff7499','#db286c'),'#ffdee6',2)
      ball(-13,-11,4,2,'white',-.65)
      star(24,-19,7,4,'white')
    }else if(name==='bunny'){
      ball(0,21,29,29,cream)
      for(const s of [-1,1]){
        ball(14*s,-49,10,24,cream,s*.19)
        ball(14*s,-49,5,17,'#ffabc0',s*.19)
        ball(25*s,17,9,13,cream)
        ball(18*s,43,15,11,cream)
      }
      ball(0,-12,34,27,cream)
      for(const s of [-1,1]){
        ball(12*s,-12,4,4.3,'#542558')
        ball(12*s-1,-13,1.3,1.3,'white')
        ball(19*s,-5,5,3,'#ff9bbb')
      }
      ball(0,-7,4,2.4,'#f3639d')
      star(0,18,11,5,gold)
    }else if(name==='book'){
      for(const s of [-1,1]){
        c.save();c.scale(s,1)
        shape('M0 -34 Q27 -44 65 -41 L65 37 Q26 34 0 41Z','#574999','#f1bc51',2)
        shape('M0 -32 Q28 -42 61 -38 L61 34 Q32 31 0 37Z',shade(0,0,61,0,'#fde3b6','#fff9e8','#fff8cf'))
        if(s<0)star(32,0,19,5,'#ffc322')
        else for(let j=0;j<4;j++){
          c.fillStyle='#9963d1'
          c.fillRect(9,-19+12*j,j===3?29:42,3)
        }
        c.restore()
      }
      c.scale(Math.cos(Math.PI*(a.page||0)),1)
      shape('M0 -32 Q28 -42 61 -38 L61 34 Q32 31 0 37Z',cream)
      star(30,1,13,4,'#f3639d')
    }else if(name==='bloom'){
      shape('M-2 17 Q4 -16 -2 -51 L2 -51 Q8 -16 2 17Z','#489e69')
      for(const s of [-1,1])ball(s*10,-24,12,5,lit(0,-21,21,'#cded93','#56b275'),-s*.43)
      c.translate(0,-51)
      const open=.32+.68*(a.bloomOpen||0)
      c.scale(open,open)
      for(let j=0;j<6;j++){
        c.rotate(Math.PI/3)
        ball(0,-16,9,13,lit(-4,-23,22,'#ffe0e7','#ff94bc','#e15399'))
      }
      ball(0,0,11,11,lit(-4,-5,18,'#fff7bc','#ffc633','#ef8e17'))
    }else if(name==='snow'){
      for(let j=0;j<6;j++){
        c.rotate(Math.PI/3)
        c.fillStyle='#afe6ff'
        c.fillRect(-2,-23,4,23)
        ball(0,-24,3,3,'white')
        for(const s of [-1,1])ball(s*3,-16,6,1.6,'white',-s*.76)
      }
      star(0,0,10,6,'white')
    }else if(name==='umbrella'){
      shape('M-3 -126 L3 -126 L3 16 Q4 24 11 16 L16 17 Q12 34 -3 21Z',gold)
      star(0,-129,10,5,'#ffda69')
      for(const s of [-1,1]){
        c.save();c.scale(s,1)
        shape('M0 -122 Q52 -122 63 -77 Q51 -87 42 -77 L0 -77Z',lit(30,-113,52,'#ecbdff','#9559e8','#7525b0'))
        shape('M0 -122 Q32 -118 42 -77 Q19 -89 0 -77Z',lit(14,-113,47,'#ffdaf7','#e889df','#cb54ab'))
        ball(63,-77,3.5,4,gold);ball(42,-77,3.5,4,gold)
        c.restore()
      }
    }else if(name==='berry'){
      ball(0,0,19,21,lit(-8,-11,31,'#ffb5ab','#ff5265','#c81b38'))
      for(let j=0;j<7;j++)ball((j%3-1)*9,-8+Math.floor(j/3)*9,1.4,2.5,'#fff2ab')
      for(let i=-2;i<=2;i++)ball(i*5,-17,4,10,'#65b966',i*.66)
    }
    c.restore()
  }
  c.save()
  c.translate(256+100*lean,345+4*p.breath+5*p.nod-4*p.wave-14*p.bounce+6*p.shy-100*rise)
  const fit=1+.019*p.listen-.1*Math.abs(lean)-.064*Math.abs(ear)-.18*Math.max(0,rise)
  c.scale(fit,fit)
  // Four translucent wing lobes hinged behind the shoulders.
  for(const s of [-1,1]){
    c.save()
    c.translate(s*50,43)
    c.scale(s*(1-.61*fold-.25*Math.abs(wing)),1+.26*spread)
    c.rotate(-.1-.38*wing-.16*spread+.045*Math.sin(t*4.6)+(p.wave+p.flourish)*.15*Math.sin(t*10))
    shape('M 0 0 C 67 -71 189 -135 182 -79 C 177 -25 91 28 0 19Z',
      shade(21,2,169,-68,'#ffe4ffed','#bbabffed','#ffecf8de'),'#fff6ffd9',3)
    shape('M 1 15 Q 154 -6 141 59 C 134 99 50 54 1 15Z',
      shade(0,8,130,60,'#ffeffbd6','#b397ffd6','#ffd9fbef'),'#fff6ffd9',3)
    shape('M 21 5 Q 95 -26 166 -74 Q 88 -16 21 5 M 37 24 Q 96 27 125 48 Q 88 32 37 24','#fff8fc8f')
    for(let i=0;i<16;i++){
      const x=56+(i*83)%97
      const y=(i%4===0?40:-x*.34)+(i*47)%26-13
      star(x,y,(i%5?2.2:9)*(1+.27*Math.sin(t*3+i)),4,'#ffffef',.1)
    }
    c.restore()
  }
  const cloth=lit(-28,27,152,'#f3cdff','#b57aee','#7947bd','#55378f')
  c.save()
  c.rotate(-sway)
  c.scale(1+.24*skirt,1)
  shape('M-65 28 Q-42 -17 -11 -18 L27 -17 Q73 8 65 59 Q61 85 63 99 L171 246 H-178 L-62 100Z',cloth)
  for(const s of [-1,1]){
    c.save();c.scale(s,1)
    shape('M18 100 Q45 154 55 234 L33 235 Q38 181 18 100 M45 102 Q72 138 101 231 L84 231 Q76 171 45 102',
      shade(0,100,0,199,'#f9e3ff00','#ffe6ff4d','#fff4ff08'))
    c.restore()
  }
  c.restore()
  for(const side of [-1,1]){
    c.save()
    c.scale(side,1)
    c.translate(62,28)
    ball(2,4,36,39,lit(5,-13,55,'#ffe3ff','#c994f8','#8759c5','#7141ad'))
    ball(14,13,26,26,lit(12,0,35,'#efcaff','#be8bef','#8752bf'))
    c.restore()
  }
  ball(0,-12,28,36,lit(11,5,42,'#ffdac4','#e89081','#b66669'))
  for(let j=0;j<7;j++){
    const a=j*.39-1.17
    ball(47*Math.sin(a),-4+20*Math.cos(a),14,11,shade(0,6,0,29,'#fff2ff','#ddaaf9','#be7ae9'),-a*.36)
  }
  shape('M-65 85 Q0 97 66 84 L70 104 Q0 116 -67 103Z',shade(-69,0,65,0,'#a86cea','#f4c6ff','#9c63e0'))
  star(0,53,20,4,'#ffe5ff')
  star(24,36,7,4,'white')
  star(-23,69,7,4,'white')

  // Head follows a neck joint; pigtails lag behind turns of the head.
  c.save()
  c.translate(9*p.turn,-146+7*p.nod)
  c.rotate(-.058+p.tilt+.075*p.curious)
  const hair=(x,y,r)=>lit(x,y,r,'#fff2ff','#debaff','#b38ee9','#8960c3','#674599')
  const lock=(x,y,a,b,rot)=>ball(x,y,a,b,hair(x-a*.26,y-b*.6,1.7*b),rot)
  for(const s of [-1,1]){
    c.save()
    c.translate(s*(161+17*Math.max(0,ear*s)),2)
    c.scale(s,1)
    c.rotate(.25+s*ear-.12*s*p.tilt+.08*Math.sin(t*2.4+s*.4)+p.nod*.13)
    lock(17,12,68,76,.27)
    for(let j=0;j<6;j++){
      c.save()
      c.translate(10*j-30,0)
      shape('M -20 -49 Q 58 -32 7 74 Q 52 -37 -20 -49','#fdf2ff54')
      c.restore()
    }
    ball(-40,2,19,42,shade(-51,-30,-33,23,'#ffd0fb','#d563ba','#9450b0'))
    c.restore()
  }
  lock(0,-12,156,152,.04)
  for(const s of [-1,1]){
    ball(s*127,41,24,32,lit(s*119,34,42,'#ffe2cb','#ffb6a7','#cb726a'),-s*.45)
    ball(s*129,44,13,18,'#ee908988',-s*.37)
  }
  c.save()
  c.translate(p.turn*5,1)
  shape('M-135 -18 Q -119 -123 2 -118 Q119 -119 134 -21 C160 97 76 132 0 132 C-74 132 -159 96 -135 -18',
        lit(19,0,163,'#ffe9d5','#ffdec5','#ffcdb2','#f79f9a','#db7985'))
  face(c,p,{eyesY:26,gap:59,eye:26,lipY:74,lip:29,lashes:true,purple:true,blush:true})
  ball(p.turn*9,54,9.3,6.4,shade(0,48,0,61,'#fff4dd','#ffbca0','#d17a6a78'))
  ball(p.turn*9-2,51,3.2,1.65,'#fffbeca0')
  c.restore()
  // Individually shaded lilac bangs and temple curls.
  c.translate(-p.turn*6,0)
  shape('M -137 5 Q-174 -113 -54 -154 Q 43 -192 120 -103 Q145 -80 148 -6 Q 89 -24 62 -91 Q 26 -43 -52 -24 L-43 -57 Q-107 2 -137 5',
        hair(-51,-128,174))
  shape('M37 -123 C-86 -181 -117 16 -171 -9 C-126 57 -66 -59 -25 -95 Q-45 -46 -71 -24 Q21 -38 37 -123',
        shade(-67,-143,-30,-8,'#fff0ff','#d6acff','#b389ed','#966acc','#8661c1'))
  shape('M41 -121 Q -15 -117 -21 -64 Q-28 -39 -59 -20 Q 7 -31 28 -72 Q21 -53 5 -35 Q 59 -52 60 -112Z',
        hair(-1,-111,97))
  shape('M 33 -119 C123 -157 129 13 175 -22 Q 149 23 103 -15 Q77 -37 43 -96Z',
        shade(103,-141,92,-5,'#fff4ff','#dbb9ff','#b88beb','#9463bd'))
  shape('M -141 10 Q -147 68 -108 89 Q -129 51 -117 -7 M 130 -10 Q158 45 112 84 Q130 54 117 -23',shade(0,-16,0,82,'#9662bd','#cea2ff','#8765c0'))
  for(let j=0;j<8;j++){
    c.save()
    c.translate(j*3,j*1.2)
    shape('M-151 -7 Q-125 -110 -46 -131 Q-127 -106 -151 -7 M60 -120 Q107 -97 120 -54 Q100 -102 60 -120','#ffffff27')
    c.restore()
  }
  c.translate(44,-126)
  star(0,4,46,5,'#80509a75',-.11,'#65407e35')
  star(0,0,46,5,shade(-9,-45,5,41,'#fffcc3','#ffe37d','#ffc34b','#df821a'),-.11,'#fff1a8')
  star(0,-1,36,5,lit(-13,-18,47,'#fff8be','#ffd251','#ffae30'),-.11,'#f8aa3f')
  star(-11,-11,8+3*Math.sin(t*3),4,'#fffde6')
  c.restore()
  c.translate(0,-89)
  paintProp('book')
  paintProp('bunny')
  drawArm(-1)
  drawArm(1)
  if(gem>.03)star(0,138,24*gem,4,'#fff799',0,'white')
  for(const name of ['wand','spark','heart','snow','umbrella','berry','bloom'])paintProp(name)
  c.restore()
}

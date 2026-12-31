// A two-second overlay in the same 512 × 512 space as the portrait.
// Every path is sampled at the requested phase, without a simulation clock or retained particles.
function drawReaction(ctx, id, p) {
  const age = p.fxTime, fx = p.fx
  if (!fx || !(age > 0 && age < 1)) return

  const c = ctx, PI = Math.PI, TAU = PI * 2
  const sin = Math.sin, cos = Math.cos
  const clamp = x => Math.max(0, Math.min(1, x))
  const ease = x => 1 - (1 - x) ** 3
  const smooth = x => { const v = clamp(x); return v * v * (3 - 2 * v) }
  // Index each choice independently. A late frame can skip an object without
  // changing the shape, colour or trajectory of any of the following objects.
  function noise(i) {
    let n = Math.imul((p.seed | 0) ^ Math.imul(i + 1, 0x9e3779b1), 0x21f0aaad)
    n = Math.imul(n ^ (n >>> 16), 0x735a2d97)
    return ((n ^ (n >>> 15)) >>> 0) / 4294967296
  }
  const side = noise(0) > .5 ? 1 : -1
  const edge = (s, x) => s < 0 ? x : 512 - x
  const gold = ['#fffbd5', '#ffdc54', '#ffac20', '#db6619']
  const peach = ['#ffe5c2', '#ffab74', '#ff7658', '#d44459']
  const pink = ['#ffe3ec', '#ff94b2', '#f55a88', '#bb2f6c']
  const red = ['#ffe4b6', '#ff7f62', '#e83b44', '#b12649']
  const blue = ['#e7fbff', '#8edfff', '#50b1f9', '#395fcb']
  const lilac = ['#fff0ff', '#dabaff', '#a780fa', '#7350c7']
  const colors = id === 'rocky' ? [gold, blue, peach, lilac] :
    id === 'mochi' ? [pink, peach, gold, lilac] :
    id === 'zoom' ? [red, gold, blue, peach] : [gold, lilac, pink, blue]
  const tint = i => colors[(i + Math.floor(noise(1) * 3)) % colors.length]

  function local(x, y, angle, sx, sy, alpha, paint) {
    if (alpha <= 0 || Math.abs(sx * sy) < .0001) return
    c.save()
    c.globalAlpha *= clamp(alpha)
    c.translate(x, y)
    c.rotate(angle)
    c.scale(sx, sy)
    paint()
    c.restore()
  }
  function fill(path, color) {
    c.fillStyle = color
    c.fill(path)
  }
  function ink(path, color, width) {
    c.strokeStyle = color
    c.lineWidth = width
    c.stroke(path)
  }
  function oval(x, y, rx, ry, color, angle = 0) {
    const path = new Path2D()
    path.ellipse(x, y, rx, ry, angle, 0, TAU)
    fill(path,color)
  }
  function gloss(pal, y1 = -1, y2 = 1) {
    const gradient = c.createLinearGradient(-.33,y1,.36,y2)
    gradient.addColorStop(0, pal[0])
    gradient.addColorStop(.34, pal[1])
    gradient.addColorStop(.75, pal[2])
    gradient.addColorStop(1, pal[3])
    return gradient
  }
  function halo(r, color) {
    const g = c.createRadialGradient(0,0,0,0,0,r)
    g.addColorStop(0, color + 'ce')
    g.addColorStop(.45, color + '66')
    g.addColorStop(1, color + '00')
    oval(0,0,r,r,g)
  }
  function candy(path, pal) {
    local(0,.095,0,1,1,.95,() => {
      ink(path, pal[3], .11)
      fill(path, pal[3])
    })
    fill(path, gloss(pal))
    ink(path, '#fff9e4e6', .074)
  }
  function pop(u) {
    return smooth(u/.135) * (1 + .11 * sin(PI*clamp((u-.1)/.17))) * smooth((1-u)/.16)
  }
  function life(i, delay, duration, draw) {
    const u = (age - i*delay - .025*noise(21+i)) / duration
    if (u > 0 && u < 1) draw(u, smooth(u/.09)*smooth((1-u)/.22))
  }
  function glint(x, y, radius, a, phase, color = '#fff2ae') {
    const k = radius * (.76 + .24 * sin(phase * TAU))
    local(x,y,.19*sin(phase*PI),k,k,a,() => {
      halo(1.75,color)
      fill(new Path2D('M0 -1.3 Q.08 -.09 1 0 Q.08 .1 0 1.3 Q-.08 .1 -1 0 Q-.08 -.09 0 -1.3'), '#fffdf4')
    })
  }
  function star(pal) {
    const path = new Path2D()
    for (let j=0;j<10;j++) {
      const a = j*PI/5 - PI/2
      const r = j%2 ? .49 : 1.06
      const t = j%2 ? .13 : .088
      const x = r*cos(a), y = r*sin(a)
      const rx = (j%2 ? .055 : -.12)*cos(a), ry = (j%2 ? .055 : -.12)*sin(a)
      const x0=x+rx+t*sin(a), y0=y+ry-t*cos(a)
      if (!j) path.moveTo(x0,y0)
      else path.lineTo(x0,y0)
      path.quadraticCurveTo(x,y,x+rx-t*sin(a),y+ry+t*cos(a))
    }
    path.closePath()
    halo(1.4,pal[1])
    candy(path,pal)
    ink(new Path2D('M-.69 -.22 Q-.27 -.19 -.17 -.44 L-.04 -.7'),'#ffffffcd',.083)
    oval(.27,.39,.16,.044,'#ffeabf9c',.44)
  }
  function heart(pal) {
    const path = new Path2D('M0 -.48 C-.62 -1.26 -1.46 -.27 -.57 .41 L-.11 .84 Q0 .94 .11 .84 L.57 .41 C1.46 -.27 .62 -1.26 0 -.48Z')
    candy(path,pal)
    oval(-.44,-.41,.23,.106,'#fff7f6dc',-.49)
    oval(-.66,-.19,.061,.06,'#fffaf7')
    ink(new Path2D('M.54 .24 Q.85 -.05 .69 -.32'),'#ffc3b99e',.088)
  }
  // The near-vertical flight lanes stay outside the cheeks. The top lane
  // stops short of the corner reserved for the pause control.
  function hello() {
    const count = noise(16) > .54 ? 3 : 4
    for (let i=0;i<count;i++) life(i,.082,.72,(u,a) => {
      const s = i%2 ? -side : side
      const x = i === 2 ? 74+noise(53)*240 : edge(s,48 + 7*sin(5*u+i))
      const y = (i===2 ? 85 : i===3 ? 343 : (s>0 ? 223 : 179)) - 47*ease(u) + 6*sin(u*TAU)
      const r = (i===3 ? 11 : 17 + 6*noise(i+6))*pop(u)
      local(x,y,.34*sin(u*TAU+i)-.55*(1-u),r,r,a,() => star(i===0?gold:tint(i)))
      if (i<2) {
        local(x,y,-.1+.14*sin(u*PI),s,1,a*(1-smooth((u-.48)/.38)),() => {
          for (let j=0;j<2;j++) {
            const l=24+j*8+u*6
            const arc=new Path2D(`M${l-9} -21 Q${l+8} -10 ${l+3} 9`)
            ink(arc,colors[j][2],4.1-j)
            ink(arc,'#fffbe9',2.3-j*.62)
          }
        })
        glint(x-s*22,y+24,6,a,u*2)
      }
    })
  }
  function joy() {
    for (let i=0;i<12;i++) life(i,.014,.78,(u,a) => {
      const s = i%2 ? side : -side, q=noise(i+64), w=noise(i+86)
      // Impulse, gravity, then a flutter as the ribbon loses momentum.
      const x = edge(s,43+18*cos(5*u+q*TAU)+11*w)
      const impulse = 572 - 49*Math.floor(i/2) + 12*q
      const y = 369 + 11*w - impulse*u + 401*u*u
      const angle = (1.7+2*w)*PI*u + i, size=10+6*q
      if (i%4 === 3) {
        glint(x,y,7+5*q,a,u*2.3)
        return
      }
      local(x,y,angle,size*(.56+.44*Math.abs(cos(angle*.84))),size,a,() => {
        const pal=tint(i)
        fill(new Path2D('M-.54 -.32 Q.18 -.12 .41 .39 L.23 .86 Q-.05 .17 -.74 .01Z'),pal[3])
        fill(new Path2D('M-.54 -.32 Q-.81 -.74 .24 -1 L.42 -.58 Q-.42 -.41 -.74 .01Z'),gloss(pal,-1,-.09))
        fill(new Path2D('M.41 .39 Q.54 .57 -.31 1 L-.54 .67 Q.15 .39 .26 .19Z'),gloss(pal,.2,1))
        ink(new Path2D('M-.52 -.39 Q-.34 -.68 .13 -.81'),'#fff7d599',.08)
      })
    })
  }
  function love() {
    const count=2+Math.floor(3*noise(31))
    for(let i=0;i<count;i++) life(i,.105,.65,(u,a) => {
      const s = i%2 ? side : -side
      const x = edge(s,48+14*sin(5*u+2*i))
      const y = 333 + 24*(i%2) - (s>0 ? 162 : 214)*u - 20*sin(u*PI)
      const k = (i<2 ? 24 : 15)*pop(u)
      local(x,y,.23*sin(5*u+i)+s*.16,k*(1+.08*sin(u*TAU)),k,a,() => heart(i%2 ? peach : pink))
      glint(x+12,y-17,6,a,u*2.2+i)
    })
  }
  function magic() {
    const height = 47+noise(35)*13
    function point(v) {
      if (v<.46) {
        const k=v/.46
        return [51-18*sin(k*PI),345-235*k]
      }
      const k=(v-.46)/.54
      return [51+302*k*k,110+(height-110)*ease(k)+12*sin(k*TAU)]
    }
    const head = smooth(age/.9)
    const fade = smooth(age/.09)*smooth((1-age)/.19)
    const trail = new Path2D()
    for(let i=0;i<=30;i++) {
      const [x,y] = point(clamp(head - (1-i/30)*.29))
      if(!i) trail.moveTo(x,y)
      else trail.lineTo(x,y)
    }
    local(0,0,0,1,1,fade,() => {
      ink(trail,'#ffbc454f',10)
      ink(trail,'#ffe692bc',4)
      ink(trail,'#fffee2',1.7)
    })
    for(let j=0;j<24;j++) {
      const offset=(j+1)/24
      const v=head-offset*.4
      if (v<0) continue
      const [x,y]=point(v)
      const dx=(noise(120+j)-.5)*42*offset
      const dy=(noise(160+j)-.45)*43*offset + 15*offset*offset
      const a=fade*(1-offset)
      if(j%4===0) glint(x+dx,y+dy,7,a,age*3+j*.22)
      else oval(x+dx,y+dy,2.4*(1-offset),2.4*(1-offset),j%2?'#ffb752':'#fff8cf')
    }
    const [x,y]=point(head), r=(16+5*sin(age*PI))*pop(age)
    local(x,y,-.3+head*PI*1.97,r,r,fade,() => star(gold))
    for(let i=0;i<4;i++) {
      const q=clamp((age-.75)*4), v=i*PI/2+.4
      glint(x+31*cos(v)*ease(q),y+29*sin(v)*ease(q),7,fade*smooth(q*4),age*2+i/4)
    }
  }
  function paws() {
    for (let i=0;i<4;i++) life(i,.138,.56,(u,a) => {
      const x = edge(side, 47+(i%2 ? 10 : -9)+4*noise(i+7))
      const y = 370-64*i-12*ease(u)
      const r=(19+noise(i+51)*4)*pop(u)
      const pal = [peach,blue,gold,peach][i]
      local(x,y,side*(i%2 ? .21 : -.2),r,r*(1-.17*cos(12*u)*Math.exp(-u*7)),a,() => {
        halo(1.32,pal[0])
        candy(new Path2D('M0 -.14 C-.33 -.16 -.3 .08 -.58 .34 C-.82 .63 -.56 .97 -.24 .84 Q0 .75 .24 .84 C.56 .97 .82 .63 .58 .34 C.3 .08 .33 -.16 0 -.14Z'),pal)
        oval(-.24,.29,.16,.065,'#fff7dc9e',-.66)
        for(const [tx,ty,angle] of [[-.76,-.15,-.42],[-.29,-.57,-.16],[.29,-.57,.16],[.76,-.15,.42]]) {
          local(tx,ty,angle,1,1,1,() => {
            oval(0,.06,.23,.32,pal[3])
            oval(0,0,.23,.32,'#fffbec')
            oval(0,0,.195,.278,gloss(pal,-.28,.28))
            oval(-.055,-.135,.061,.075,'#fff8edc7')
          })
        }
      })
      if(i%2) glint(x+19,y-16,6,a,u*1.7)
    })
  }
  function petal() {
    const path = new Path2D('M0 1C-.42 .68 -1.13 -.91 -.21 -.92 L0 -.67 L.21 -.92 C1.13 -.91 .42 .68 0 1Z')
    fill(path,gloss(['#fff6e9','#ffcede','#ff9dbb','#e64277']))
    ink(path,'#fff3e196',.053)
    ink(new Path2D('M0 .9 Q.27 .2 0 -.42'),'#ff72a25e',.058)
    ink(new Path2D('M-.43 -.05 Q-.63 -.57 -.36 -.75'),'#fff6ebe6',.069)
  }
  function drift(snow) {
    for(let i=0;i<(snow ? 8 : 9);i++) life(i,.034,.702,(u,a) => {
      const s=i%2 ? side : -side
      const q=noise(14+i), phase=TAU*noise(47+i)
      const x=edge(s,48+22*sin(phase+u*(snow?4:6)))
      const start=(s>0 ? 152 : 60)+(4-Math.floor(i/2))*16+13*q
      const y=start + (s>0 ? 151 : 194)*u + (snow ? 35 : 42)*u*u
      const k=(snow ? 7+7*q : 10+7*q)*pop(u)
      const roll=phase+(snow ? u*2 : 3.4*u+sin(u*6))
      const squeeze=snow ? 1 : .2+.8*Math.abs(sin(phase+u*7))
      local(x,y,roll,k*squeeze,k,a,() => {
        if(!snow) { petal(); return }
        halo(1.58,'#cef7ff')
        const branch = new Path2D('M0 0V-1M-.23 -.82L0 -.56L.23 -.82')
        for(let j=0;j<6;j++) {
          c.rotate(PI/3)
          ink(branch,'#63a8e0bd',.205)
          ink(branch,'#f2fdff',.117)
        }
        oval(0,0,.21,.21,'#fff')
      })
      if(i%3===0) glint(x+14,y-16,5,a,u*2,snow?'#dbfaff':'#ffddca')
    })
  }
  function race() {
    // The chequered flag waves from its pole, the free edge following slightly later.
    life(0,0,.86,(u,a) => {
      const k = pop(u)
      local(51+noise(24)*35,96-13*ease(u),-.17+.12*sin(TAU*u),k,k,a,() => {
        ink(new Path2D('M0 10V-48'),'#8f4563',5)
        ink(new Path2D('M-1 8V-48'),'#ffd089',2)
        oval(0,-49,4.5,4.5,gloss(gold,-54,-44))
        const wave = x => 5*sin(.9*x-TAU*1.9*u)*(x/6)
        for(let x=0;x<6;x++) for(let y=0;y<4;y++) {
          const px=x*9, py=-45+9*y+wave(x), slope=wave(x+1)-wave(x)
          fill(new Path2D(`M${px} ${py}l9.45 ${slope}v9.42l-9.45 ${-slope}Z`),
            (x+y)%2 ? '#39314c' : '#fff9eb')
        }
        oval(0,-50,2.1,1.1,'#fff')
      })
    })
    for(let i=0;i<6;i++) life(i,.045,.54,(u,a) => {
      const s=i%2?side:-side
      const x=edge(s,49-23*ease(u))
      const y=202+(i%3)*36+u*36
      local(x,y,-s*.27,-s,1,a,() => {
        const len=30+27*sin(PI*u)
        const ray=new Path2D(`M0 -3 Q${len*.5} -4 ${len} -1 V1 Q${len*.3} 5 0 3 Q-6 1 0 -3Z`)
        fill(ray,gloss(i%3===1?red:gold,-4,3))
        ink(ray,'#fff4d9',1.55)
        ink(new Path2D(`M12 9h${len*.44}`),'#fff9e8',2)
      })
    })
    for(let i=0;i<8;i++) life(i,.05,.595,(u,a) => {
      const s=i%2?side:-side
      const k=(9+8*noise(51+i))*(.48+u)
      const x=edge(s,74-50*ease(u)+12*sin(i))
      const y=396-(17+noise(96+i)*50)*u
      local(x,y,0,k,k,a*.83,() => {
        const g=c.createRadialGradient(-.26,-.52,.12,0,0,1)
        g.addColorStop(0,'#ffffff')
        g.addColorStop(.7,'#f5f6ff')
        g.addColorStop(1,'#d3d1e9')
        oval(0,0,1,1,g)
      })
    })
  }
  // Keep the centre clear for mouth shapes and the character's own props.
  function rain(){
    for(let i=0;i<11;i++)life(i,.053,.443,(u,a)=>{
      const s=i%2?-1:1,x=edge(s,28+noise(i+4)*61)+23*(.5-u)
      const y=26+noise(i+5)*115+u*u*231
      const r=(6+noise(i+23)*7)*pop(u)
      local(x,y,.18,r,r*(1.18+.32*u),a,()=>{
        candy(new Path2D('M0 -1.13 Q-.11 -.57 -.56 -.13 C-1.45 1.15 1.45 1.15 .56 -.13 Q.12 -.57 0 -1.13'),blue)
        oval(-.27,.06,.1,.23,'#fff')
      })
      if(u>.84){
        const splash=(u-.84)/.16
        local(x,y,0,r*(1+splash),r*.35,1-splash,()=>ink(new Path2D('M-1 0 Q0 1 1 0'),'#c5f5ff',.22))
      }
    })
  }
  function travel(){
    const position=u=>[edge(side,28+455*u),48+205*(1-u)**3+32*sin(TAU*u)]
    const u=smooth(age), [x,y]=position(u)
    c.save()
    c.globalAlpha=pop(age)
    c.setLineDash([5,9])
    const path=new Path2D()
    for(let j=0;j<=22;j++){
      const [a,b]=position(clamp(u-.49*(1-j/22)))
      if(!j)path.moveTo(a,b);else path.lineTo(a,b)
    }
    ink(path,'#ffffff',3)
    c.restore()
    const angle=side*Math.atan((615*(1-u)**2-32*TAU*cos(TAU*u))/455)
    local(x,y,angle,-side*pop(age),pop(age),1,()=>{
      const plane=new Path2D('M-26 -20 L31 0 L-22 22 L-14 2 Z')
      fill(plane,'#f6fbff')
      ink(plane,'#6a94d3',2.7)
      fill(new Path2D('M-14 2 L31 0 L-22 22Z'),'#9bdcff')
      fill(new Path2D('M-25 -18 L30 0 L-15 -3Z'),'#c1e9ff')
      fill(new Path2D('M-14 2 L-20 9 L29 0Z'),'#557bbe')
      ink(plane,'#ffffff',1.7)
    })
  }
  function food(){
    for(let i=0;i<3;i++)life(i,.168,.622,(u,a)=>{
      const s=i%2?side:-side,x=edge(s,49+13*sin(u*TAU))
      const y=305-214*u+38*sin(u*TAU+i*2.9)
      const r=(17+i*3)*pop(u)
      local(x,y,(s*.98+i)*(1-u),r,r,a,()=>{
        oval(0,.075,1,1,'#a55725')
        oval(0,0,1,1,'#fff4d8')
        oval(0,0,.915,.915,gloss(['#ffedaa','#ffcd7b','#efa353','#ce692d']))
        for(const [dx,dy] of [[-.35,-.48],[-.48,.23],[.24,.4],[.57,-.08],[.12,-.24]]){
          oval(dx,dy,.134,.15,'#764233',dx)
          oval(dx-.04,dy-.06,.061,.056,'#c47c47')
        }
      })
      glint(x+28,y-14,8,a,u)
    })
  }
  function sport(){
    const u=age,bounces=u*2.65,phase=bounces%1
    const r=26*pop(u)
    const x=edge(side,51+17*sin(u*TAU))
    const y=378-(206-88*u)*4*phase*(1-phase)
    local(x,397,0,1,1,pop(u)*.37,()=>oval(0,0,24-10*sin(phase*PI),5,'#573849'))
    const squash=Math.max(0,1-9*Math.min(phase,1-phase))
    local(x,y,0,r*(1+.12*squash),r*(1-.16*squash),1,()=>{
      oval(0,0,1.05,1.05,'#fffdf1')
      oval(0,0,.96,.96,gloss(['#ffdc7f','#fc8a2d','#ea590e','#982914']))
      c.save()
      c.rotate(side*u*8)
      ink(new Path2D('M-.95 0H.95 M0 -.95V.95 M-.71 -.62Q-.15 0-.71 .62 M.71 -.62Q.15 0 .71 .62'),'#7e3926',.074)
      c.restore()
      oval(-.32,-.52,.225,.077,'#fff9d5cd',-.51)
    })
  }
  function study(){
    const u=smooth(age), x=edge(side,58+21*sin(3*PI*u)),y=123+116*u
    for(let i=0;i<24;i++){
      const t=i/24
      if(t<u)oval(edge(side,58+21*sin(3*PI*t)),123+116*t,3,3,'#ffda4d')
    }
    const k=pop(age)
    local(x,y,.55*side,k,k,k,()=>{
      const body=new Path2D('M0 0L-8 -18V-68Q0 -76 8 -68V-18Z')
      ink(body,'white',4)
      fill(body,'#ffdaa0')
      fill(new Path2D('M-8 -57H8V-18H-8Z'),'#ffc128')
      fill(new Path2D('M3 -57H8V-18H3Z'),'#ea8722')
      fill(new Path2D('M-8 -57V-68Q0 -76 8 -68V-57Z'),'#ff7ca1')
      ink(new Path2D('M-8 -57H8'),'#95bdde',6)
      fill(new Path2D('M0 0L-3 -7H3Z'),'#4a3244')
    })
    glint(x,y,9,k,u)
  }
  function surprised(){
    for(const s of [-1,1])for(let j=-1;j<=1;j++){
      const a=pop(age)
      const theta=.28+.44*j
      const x=edge(s,77+25*sin(theta)),y=92-33*cos(theta)
      const r=a*(j===0?1:.68)*(1+.085*sin(4*TAU*age))
      local(x,y,s*theta,r,r,a,()=>{
        const path=new Path2D('M-3 6 L-6 -19 Q0 -27 6 -19 L3 6 Z')
        ink(path,'white',4)
        fill(path,j===0?'#ffa925':'#fe7184')
        oval(0,14,5,5,'white')
        oval(0,14,3.8,3.8,'#f48729')
      })
    }
  }

  function wonder() {
    const x = 68+noise(20)*66, y = 72-17*ease(age)+4*sin(age*TAU)
    const r = pop(age)*28
    local(x,y,-.22+.35*sin(PI*age*1.32),r,r,1,() => {
      const path = new Path2D('M-.53 -.37 C-.59 -1.28 .72 -1.24 .54 -.43 C.47 -.14 .01 -.22 0 .27')
      const pal=id==='mochi'?pink:colors[1]
      halo(1.56,pal[0])
      local(0,.09,0,1,1,1,() => ink(path,pal[3],.44))
      ink(path,'#fffbed',.45)
      ink(path,gloss(pal,-1,.49),.342)
      ink(new Path2D('M-.52 -.55 Q-.41 -.89 -.06 -.89'),'#fffcef',.062)
      oval(0,.87,.24,.226,pal[3])
      oval(0,.81,.242,.222,'#fffcec')
      oval(0,.81,.2,.19,gloss(pal,.63,1))
      oval(-.05,.732,.065,.04,'#fff')
    })
    for(let i=0;i<3;i++) {
      const v=.4+TAU*i/3+.29*sin(age*TAU)
      glint(x+39*cos(v),y+38*sin(v),7+i,pop(age),age*2+i*.24)
    }
  }
  function music() {
    for(let i=0;i<3;i++) life(i,.144,.666,(u,a) => {
      const s=i%2?side:-side, x=edge(s,45+10*sin(TAU*u+i))
      const y=326+24*i-166*u-30*sin(u*PI)
      const size=15*pop(u)
      local(x,y,.24*sin(TAU*u+2*i),size,size,a,() => {
        const pal=tint(i)
        const note = i===1 ?
          'M-.5 .56V-.87L.9 -1.13V.3' :
          'M0 .47V-1.1 Q.72 -.94 .72 -.41'
        const bar = new Path2D(note)
        ink(bar,'#fff5df',.41)
        ink(bar,gloss(pal),.27)
        if(i===1) ink(new Path2D('M-.46 -.56L.85 -.82'),pal[2],.15)
        const bead = (bx,by) => {
          oval(bx,by+.08,.56,.4,pal[3],-.46)
          oval(bx,by,.56,.4,'#fff6ec',-.46)
          oval(bx,by,.5,.34,gloss(pal,by-.35,by+.35),-.46)
          oval(bx-.1,by-.12,.18,.052,'#fff',-.49)
        }
        if(i===1){ bead(-.86,.57); bead(.54,.31) }
        else bead(-.36,.52)
      })
      glint(x+18,y-14,6,a,u*1.82)
    })
  }
  function sun() {
    const k = (20+noise(65)*4)*pop(age)
    const x = 68+noise(57)*103, y=70-21*ease(age)+6*sin(PI*age)
    local(x,y,0,k,k,1,() => {
      halo(2.13,'#ffd777')
      local(0,0,.71*age,1,1,1,() => {
        for(let j=0;j<10;j++) {
          c.rotate(TAU/10)
          const length=.26+.055*sin(age*TAU*2+j)
          oval(0,-1.42,.129,length+.03,'#ffb130')
          oval(-.02,-1.47,.115,length,gloss(gold,-1.75,-1.12))
          oval(-.042,-1.55,.035,.115,'#fff9c1')
        }
      })
      const g=c.createRadialGradient(-.33,-.45,.08,0,0,1)
      g.addColorStop(0,'#fffad2')
      g.addColorStop(.52,'#ffe264')
      g.addColorStop(.9,'#ffb125')
      g.addColorStop(1,'#f78027')
      oval(0,0,1.045,1.045,'#fffbd4')
      oval(0,0,1,1,g)
      oval(-.39,-.54,.29,.132,'#fffcedd9',-.52)
      oval(-.66,-.27,.082,.082,'#fff9cf')
    })
    glint(x+32,y+23,9,pop(age),age*2)
    glint(x-37,y-7,6,pop(age),age*2+.4)
  }

  c.save()
  try {
    c.lineJoin='round'
    c.lineCap='round'
    switch (fx) {
      case 'hello': hello(); break
      case 'joy': joy(); break
      case 'love': love(); break
      case 'magic': magic(); break
      case 'paws': paws(); break
      case 'petals': drift(false); break
      case 'race': race(); break
      case 'wonder': wonder(); break
      case 'music': music(); break
      case 'sun': sun(); break
      case 'snow': drift(true); break
      case 'food': food(); break
      case 'rain': rain(); break
      case 'travel': travel(); break
      case 'study': study(); break
      case 'sport': sport(); break
      case 'surprise': surprised(); break
    }
  } finally {
    c.restore()
  }
}

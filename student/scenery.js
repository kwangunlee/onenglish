// A single deterministic paint pass per character, in 512 × 512 stage coordinates.
function drawScenery(ctx, id) {
  const c = ctx, tau = Math.PI * 2
  let seed = 57481
  function rand(a = 0, b = 1) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return a + (b - a) * (seed / 4294967296)
  }
  const pick = list => list[Math.floor(rand(0, list.length))]
  function stops(g, colors) {
    colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v))
    return g
  }
  const linear = (x, y, u, v, ...colors) => stops(c.createLinearGradient(x, y, u, v), colors)
  const down = (y, v, ...colors) => linear(0, y, 0, v, ...colors)
  const across = (x, u, ...colors) => linear(x, 0, u, 0, ...colors)
  const radial = (x, y, r, ...colors) => stops(c.createRadialGradient(x, y, 0, x, y, r), colors)
  function shape(path, color) {
    c.fillStyle = color
    c.fill(typeof path === 'string' ? new Path2D(path) : path)
  }
  function stroke(path, color, width) {
    c.strokeStyle = color
    c.lineWidth = width
    c.stroke(typeof path === 'string' ? new Path2D(path) : path)
  }
  function rect(x, y, w, h, color) {
    c.fillStyle = color
    c.fillRect(x, y, w, h)
  }
  function oval(x, y, rx, ry, color, rot = 0) {
    c.beginPath()
    c.ellipse(x, y, rx, ry, rot, 0, tau)
    c.fillStyle = color
    c.fill()
  }
  function local(x, y, scale, angle, draw) {
    c.save()
    c.translate(x, y)
    c.rotate(angle)
    c.scale(scale, scale)
    draw()
    c.restore()
  }
  function glow(x, y, r, color) {
    rect(x-r, y-r, r*2, r*2, radial(x, y, r, color, color.slice(0, 7)+'00'))
  }
  function sphere(x, y, r, ...colors) {
    oval(x, y, r, r, radial(x+r*.28, y-r*.58, r*1.57, ...colors))
  }
  function puff(x, y, scale, palette) {
    local(x, y, scale, 0, () => {
      for (const [dx, dy, r] of [[-27,4,24],[26,5,22],[1,-8,31],[-15,7,21],[41,13,14],[10,13,22]]) {
        sphere(dx, dy, r, ...palette)
      }
    })
  }
  function cloud(x, y, s) {
    c.save()
    c.globalAlpha *= .78
    puff(x,y,s,['#fffdfa','#f5f5ff','#b3cef3'])
    c.restore()
  }
  function star(x, y, r) {
    glow(x, y, 2.1*r, '#ffb977a6')
    local(x, y, r, -.08, () => {
      const p = new Path2D()
      for (let i=0; i<10; i++) {
        const a = i*tau/10 - tau/4, d = i%2 ? .57 : 1
        p.lineTo(Math.cos(a)*d, Math.sin(a)*d)
      }
      p.closePath()
      const gold = radial(-.1,-.15,1.05,'#fffde6','#fff4ad','#ffb478')
      stroke(p,'#fff2c7',.11)
      shape(p,gold)
    })
  }
  function moonGarden() {
    rect(0,0,512,512,down(0,512,'#6151bd','#ac87ed','#dec2fb','#b689e7','#8966c3'))
    glow(366,104,258,'#cba8ff99')
    glow(86,411,225,'#ffc8f4b0')
    for (let i=0;i<145;i++) {
      const x=rand(0,512), y=rand(0,495), r=rand(.3,1.65)
      glow(x,y,r*4,'#fff0abb0')
      oval(x,y,r,r,'#fffde8aa')
    }
    for (const pt of [[178,34,13],[133,70,4],[486,169,7],[20,312,6],[40,426,16],[468,414,25],[395,24,4]]) star(...pt)
    glow(65,61,78,'#ffd885bf')
    const moon = 'M88 16C38 10 16 61 44 89C68 112 107 101 119 69C92 97 44 67 66 32Q73 21 88 16'
    c.save()
    c.shadowColor='#ffbd7c'
    c.shadowBlur=10
    shape(moon,linear(37,20,92,94,'#fff9cf','#fff3b5','#ffcf7c'))
    c.restore()
    stroke(moon,'#fff5c2',1.9)
    function turret(x,y,w,h) {
      local(x,y,w/25,0,() => {
        rect(-10,0,20,h,across(-10,10,'#c584c7','#ffd6e7','#fff3e6','#e9a6d5'))
        rect(-10,0,20,8,down(0,8,'#aa5da8ad','#f7c8db00'))
        for (let j=9;j<h-7;j+=18) {
          oval(0,j+4,3.6,6,'#bb70b0')
          glow(0,j+4,10,'#ffb562')
          oval(0,j+4,2.8,5,'#fff7bf')
        }
        stroke('M0 -21V-37','#ffd5b5',1.4)
        shape('M0 -37Q6 -40 17 -33Q6 -34 0 -30','#ffc187')
        shape('M-15 1 Q-7 -7 0 -26 Q5 -11 15 1 Z',across(-13,13,'#8b59ad','#d68ae6','#ffd6ed'))
        oval(0,1,15,2,'#ffe5dc')
        sphere(0,-25,2.7,'#fff7bb','#f49a58')
      })
    }
    glow(440,81,78,'#fff4dd77')
    turret(466,58,23,43)
    turret(402,64,19,49)
    turret(433,44,28,45)
    rect(397,70,78,33,down(70,103,'#ffd8df','#eeb4de'))
    turret(387,75,18,42)
    turret(486,77,17,39)
    shape('M424 101V86 Q433 68 442 86V101','#c06ba3')
    shape('M426 101V86 Q433 72 440 86V101','#fff3aa')
    glow(433,90,25,'#ffed99cc')
    const lilac=['#ffe5ff','#d299ec','#9b69c6']
    puff(392,102,.67,lilac)
    puff(481,108,.77,lilac)
    puff(438,113,.7,lilac)
    puff(12,124,.96,lilac)
    puff(68,142,.55,lilac)
    for (let i=0;i<7;i++) puff(i*90,rand(453,500),rand(.9,1.5),lilac)
    for (let i=0;i<7;i++) puff(i*84,rand(504,528),rand(.88,1.6),['#fff1fa','#f8b6f2','#bc85d8'])
    glow(469,444,86,'#ffdcba80')
  }
  function blossom(x, y, r, pink) {
    local(x,y,r,rand(-1,1),() => {
      oval(-.08,.17,.82,.83,pink?'#952d603c':'#6e5c2535')
      for (let i=0;i<5;i++) {
        c.rotate(tau/5)
        oval(0,-.46,.37,.57,down(-1,.1,...(pink?
          ['#ffeddd','#ff9db5','#eb538c']:['#ffffff','#fffdf3','#ebdce6'])))
      }
      sphere(0,0,.31,'#fffbd3','#ffbc3e','#da7029')
    })
  }
  function leaf(x,y,size,a) {
    local(x,y,size,a,() => {
      shape('M0 0Q-0.94 .3 0 1.2 Q.85 .48 0 0',
        linear(-.34,.3,.36,.6,'#556d22','#89a828','#e6ec54'))
      stroke('M0 .05Q-.08 .37 0 1.05','#fbf39591',.038)
    })
  }
  function peach(x,y,r) {
    local(x,y,r,rand(-.22,.22),() => {
      stroke('M0 -.64Q-.21 -1.04 0 -1.44','#784127',.11)
      oval(.02,.12,1,.98,'#9f514958')
      const body = 'M0 -.83C-1.3 -1.47 -1.44 .71 -.2 .96Q.01 1.1 .2 .96C1.48 .75 1.27 -1.41 0 -.83'
      shape(body,radial(.36,-.55,1.5,'#fff5c8','#ff8786','#ed586d','#ffb659','#ffd49e'))
      stroke('M0 -.81 Q.4 -.31 .17 .31','#a940403a',.049)
      oval(.57,-.44,.13,.28,'#fff6de78',-.51)
      stroke('M0 .98Q.68 .96 .93 .34','#ffebba99',.06)
    })
  }
  function canopy(orchard) {
    const main = 'M-33 166C6 81 69 33 167 -9 M59 51Q91 13 85 -43'
    for (let i=0; i<28; i++) {
      const x=rand(-23,221)
      leaf(x,rand(-43,5),rand(20,51),rand(-1.12,1.24))
    }
    stroke(main,'#613f2a',36)
    stroke(main,linear(42,16,83,66,'#3c381c','#805129','#b97437','#e7ae58'),31)
    stroke('M-14 119Q42 31 158 -10','#ffd99e43',5)
    stroke('M-15 93Q38 31 47 -21 M102 15 Q157 0 226 -11','#8f5927',10)
    for (let i=0;i<18;i++) {
      const x=rand(-15,253)
      leaf(x,66*Math.exp(-x/87)-20+rand(-13,12),rand(22,47),rand(-1.2,1.4))
    }
    if (orchard) {
      peach(56,52,36)
      leaf(43,17,43,1.16)
      blossom(169,23,27,true)
      blossom(115,1,18,true)
      stroke('M533 58Q450 -19 374 -21','#86512c',16)
      for(let i=0; i<10; i++) leaf(rand(410,525),rand(-28,15),rand(19,48),rand(-1.2,1.4))
      peach(464,34,24)
      blossom(490,19,24,true)
    }
    glow(158,-9,142,'#fff18940')
  }
  function hillTree(x,y,r,pink) {
    const palette = pink ? ['#fff3e4','#ffafb8','#da7090'] : ['#dbea66','#83b255','#417766']
    sphere(x,y,r*.84,...palette)
    for (let i=0; i<14; i++) {
      const a=rand(0,tau)
      sphere(x+Math.cos(a)*r*.62,y+Math.sin(a)*r*.49,rand(.21,.44)*r,...palette)
    }
    for (let i=0;i<13;i++) {
      const bx=x+rand(-.76,.76)*r, by=y-r*rand(.11,.69)
      sphere(bx,by,r*rand(.09,.24),...palette)
      if (pink) blossom(bx,by,r*.09,true)
    }
  }
  function meadow(orchard) {
    const ground = orchard ? 365 : 290
    shape(`M-4 ${ground + 48} Q153 ${ground-23} 264 ${ground+2} T520 ${ground-4} V520 H-4 Z`,
      down(ground-18,501,'#fff8af','#b1cb47','#689c30','#94b63a'))
    for (let i=0;i<420;i++) {
      const x=rand(0,512),y=rand(ground+49,520),s=.2+(y-ground)/200
      if (x>134 && x<379 && y<466) continue
      if(i%3===0) sphere(x,y,rand(2,9)*s,'#fffdae90','#fde87000')
      local(x,y,s,rand(-.75,.75),() => {
        shape('M-2 0Q-5 -10 3 -19Q1 -11 2 0',down(-18,1,pick(['#f3efa3','#eeeb6f','#96c644']),'#5f8e2b80'))
      })
    }
    for(let i=0;i<31;i++) {
      const x=pick([rand(-4,122),rand(390,520)]),y=rand(ground+47,508)
      const r=rand(2,8)*(y-ground)/95
      stroke(`M${x} ${y}l${r*.48} ${r*2.8}`,'#75952d',r*.25)
      blossom(x,y,r,orchard || i%7===0)
    }
  }
  function park() {
    rect(0,0,512,512,down(0,403,'#4c9af6','#a0dbff','#fff9d7'))
    glow(412,29,202,'#fffdd685')
    cloud(464,58,1.16)
    cloud(15,141,.8)
    shape('M103 240L383 160L488 106L530 145V303H70Z',down(107,247,'#95b9e3','#729acd','#dce6c9'))
    shape('M426 141L488 106L530 145L503 139L490 125L481 136L471 127','#e4f1ffab')
    rect(0,227,512,140,down(227,330,'#5f9b6d','#9fc852'))
    for(let i=0;i<16;i++) hillTree(i*37,222+rand(-28,20),rand(33,61),false)
    glow(342,206,312,'#fff2e299')
    shape('M0 271Q138 363 520 243 V512 H0Z',down(242,378,'#fff8b0','#a4cc50','#629f38'))
    for(let i=0;i<55;i++){
      const x=rand(366,512),y=rand(304,371)
      blossom(x,y,rand(1,5),false)
    }
    meadow(false)
    rect(-6,378,216,23,down(378,401,'#f8d88c','#ce813c','#894c34'))
    for (const x of [13,65,118]) {
      const wood=across(x-9,x+9,'#9c572c','#e6a258','#ffe19e')
      oval(x,362,9,11,wood)
      rect(x-9,362,18,75,wood)
      sphere(x,387,2.3,'#dec6a8','#875336')
      oval(x,437,15,5,'#6c69176b')
      for (let i=0; i<5;i++) leaf(x+rand(-9,9),440,rand(8,23),rand(2.32,4.23))
    }
    for(const [x,y,r] of [[26,493,44],[492,500,55],[455,510,21]]) {
      sphere(x,y,r,'#fff4dd','#b9a7a1','#7f7b91','#68657c')
      oval(x+r*.29,y-r*.78,r*.33,r*.09,'#fffbe6aa',.26)
    }
    for(const pt of [[18,416,11],[66,451,13],[422,461,18],[476,426,17],[506,389,12]]) blossom(...pt,false)
    canopy(false)
  }
  function orchard() {
    rect(0,0,512,512,down(0,512,'#ffa4af','#fff3d9','#d9efd9','#8fcc99','#d7c677'))
    for(let i=0;i<12;i++) hillTree(i*51,212+rand(-13,16),rand(32,65),false)
    for(let i=0;i<11;i++) hillTree(i*52,rand(62,122),rand(52,109),true)
    stroke('M20 285Q31 188 0 147M21 222Q39 163 82 160','#9d634b',19)
    hillTree(32,152,65,true)
    for(let i=0;i<74;i++) {
      const r=rand(3,12)
      sphere(rand(0,512),rand(5,195),r,'#fffde8ad','#ffefe600')
    }
    glow(348,123,341,'#fff5d6b9')
    local(470,192,1,0,() => {
      rect(-35,-10,78,64,across(-35,43,'#edbf99','#fce5bb','#d29278'))
      shape('M-42 -6L-6 -53L43 -7','#fff2d0')
      shape('M-7 -53L47 -52L72 -11L34 -8','#de7561')
      stroke('M-44 -5L-6 -53L38 -6','#a46450',8)
      stroke('M-45 -8L-6 -56L38 -9','#ffb48b',5)
      for (const x of [-25,11]) {
        rect(x,6,14,20,'#7e5855')
        rect(x+2,9,10,14,'#ffe786')
        rect(x+6,8,2,15,'#96585b')
        glow(x+7,15,26,'#ffda7077')
      }
      rect(-8,26,16,28,'#935649')
    })
    rect(-5,255,522,155,down(255,390,'#6ba6a7','#b4dfec','#fbd7c8','#a2d9de'))
    for(let i=0;i<120;i++) oval(rand(0,512),rand(257,380),rand(1,18),rand(.4,2.3),'#fff6d17d')
    const bridge='M357 333 C381 239 516 243 533 330'
    stroke(bridge,'#88615a',35)
    stroke(bridge,down(261,327,'#e7bf95','#b27e63'),27)
    stroke('M357 324 C381 231 516 234 533 320','#ffebc7',8)
    for (let i=0; i<5;i++) hillTree(340+i*9,344,rand(16,30),false)
    for (let i=0;i<8;i++) hillTree(i*17-15,259,rand(12,26),false)
    meadow(true)
    shape('M-5 455Q372 393 517 461L519 534H-8Z',down(430,514,'#fff3dc','#ffd6db'))
    c.save()
    c.clip(new Path2D('M-5 455Q372 393 517 461L519 534H-8Z'))
    for (let i=-3;i<17;i++) {
      stroke(`M${i*40} 422 l${(i-6)*7} 112`,'#ff659c5c',20)
    }
    for (let i=0;i<4;i++) stroke(`M-2 ${457+i*24}l529 -22`,'#ff739b69',12)
    c.restore()
    local(47,375,.93,0,() => {
      stroke('M-41 -3 C-42 -89 35 -93 37 -7','#aa5932',14)
      stroke('M-41 -5 C-42 -92 35 -96 37 -9','#ffbe65',9)
      const basket='M-67 -9Q0 -23 72 -9 L54 80Q0 98 -51 80Z'
      shape(basket,across(-64,72,'#ab5527','#ffbb65','#965027'))
      c.save()
      c.clip(new Path2D(basket))
      for(let i=0;i<11;i++) stroke(`M-60 ${i*8}q74 13 131 0`,'#7e31185e',3)
      for(let i=0;i<10;i++) stroke(`M${-59+i*14} 1v84`,'#ffdd858c',5)
      c.restore()
      for (let i=0;i<10;i++) oval(i*15-65,5,9,10,'#ffeadb')
      stroke('M-65 -5Q0 6 68 -5','#fff7ec',11)
      peach(28,78,18)
      leaf(26,66,14,-1.7)
    })
    blossom(469,450,21,true)
    blossom(431,427,11,true)
    canopy(true)
  }
  function speedway() {
    rect(0,0,512,512,down(0,300,'#6aaaf8','#c3e9ff','#ffebb8'))
    cloud(192,36,.58)
    cloud(439,26,.85)
    glow(478,11,182,'#fffecda9')
    shape('M0 147Q105 207 287 122Q424 58 527 82V368H0',down(83,214,'#c7df72','#9db553','#7cb456'))
    for (let i=0;i<6;i++) hillTree(rand(-25,118),rand(112,140),rand(20,36),false)
    for (let i=0;i<4;i++) hillTree(rand(426,518),rand(74,86),rand(15,24),false)
    shape('M-5 151 Q202 224 518 88V512H-5',down(98,306,'#f7eb8f','#8aaa36','#649735'))
    const line='M-52 321 C-2 220 149 229 76 204 C-45 172 73 148 222 155 L280 155 C359 164 447 149 415 136 Q392 125 349 125 Q461 103 482 129 C505 159 342 178 436 197 Q516 211 566 234'
    const road=line+' V520 H-55 Z'
    stroke(line,'#fbf2d7',36)
    c.save()
    c.lineCap='butt'
    c.setLineDash([20,24])
    stroke(line,'#fb5756',34)
    c.restore()
    shape(road,down(130,511,'#a9a3b1','#867e98','#666378','#8b7a86'))
    stroke(line,'#fff6f2',4)
    glow(427,254,235,'#ffdbbc52')
    function flag(x,y,s) {
      local(x,y,s,0,() => {
        rect(-3,-2,6,127,across(-3,3,'#614146','#ffcd77','#794239'))
        shape('M1 1 Q26 -2 55 18 Q36 21 1 36Z',linear(5,6,46,20,'#ad2247','#ff5251','#ff9c73'))
        sphere(0,-2,4,'#fffcdf','#f19338')
      })
    }
    flag(32,27,1)
    flag(455,88,.48)
    flag(390,90,.37)
    flag(506,86,.4)
    function stripe(x,y,w,h) {
      for(let i=0;i<3;i++) rect(x,y+h*i/3,w,h/3,i===1?'#ff554a':'#fff4d1')
    }
    stripe(77,100,13,49)
    stripe(197,99,13,50)
    const wave = x => 89 - Math.sin(Math.PI*x/8)*12
    for(let i=0;i<8;i++) for(let j=0;j<2;j++) {
      const x=77+i*16.5, y=wave(i)+j*16, h=wave(i+1)-wave(i)
      shape(`M${x} ${y}l17 ${h}v17l-17 ${-h}Z`,(i+j)%2?'#342e47':'#fff8ea')
    }
    c.save()
    c.clip(new Path2D(road))
    for(let i=0;i<490;i++){
      oval(rand(0,512),rand(158,511),rand(.2,2.4),rand(.2,.8),'#fbdedf36')
    }
    for(let j=0;j<3;j++) for(let i=-1;i<10;i++) {
      const x=256+(i-4.5)*(58+j*6)
      shape(`M${x} ${447+j*24}h${58+j*6}l${(i-3.5)*6} 24h${-64-j*6}Z`,(i+j)%2?'#fff9ecc4':'#302d4a7a')
    }
    c.restore()
  }
  c.save()
  c.lineCap = 'round'
  c.lineJoin = 'round'
  if (id==='rocky') park()
  else if (id==='mochi') orchard()
  else if (id==='zoom') speedway()
  else moonGarden()
  c.restore()
}

// Still image for the 3D portrait. Two focus planes share one illustration;
// light scattered in the distance stays soft even over a nearby sharp object.
function drawDepthScenery(ctx, id) {
  const park = id === 'rocky', orchard = id === 'mochi', race = id === 'zoom'
  const night = !park && !orchard && !race
  const size = 512, pad = 18, tau = Math.PI * 2
  let seed = night ? 22973 : park ? 19553 : orchard ? 88647 : 47783
  function random(a=0, b=1) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return a + (b-a)*seed/4294967296
  }
  function surface(w=size) {
    const canvas = typeof OffscreenCanvas === 'function'
      ? new OffscreenCanvas(w,w) : document.createElement('canvas')
    canvas.width = canvas.height = w
    return canvas.getContext('2d')
  }
  const source = surface()
  drawScenery(source,id)
  let g = source
  function ramp(gradient, ...colors) {
    colors.forEach((color,i) => gradient.addColorStop(i/(colors.length-1),color))
    return gradient
  }
  function wash(top, mid, bottom) {
    g.fillStyle = ramp(g.createLinearGradient(0,0,0,size),top,mid,bottom)
    g.fillRect(0,0,size,size)
  }
  function ellipse(x,y,w,h,color,angle=0) {
    g.fillStyle=color
    g.beginPath()
    g.ellipse(x,y,w,h,angle,0,tau)
    g.fill()
  }
  function patch(x,y,r,color) {
    const gradient = g.createRadialGradient(x,y,0,x,y,r)
    gradient.addColorStop(0,color)
    gradient.addColorStop(.45,color.slice(0,7)+
      Math.round(parseInt(color.slice(7),16)*.49).toString(16).padStart(2,'0'))
    gradient.addColorStop(1,color.slice(0,7)+'00')
    g.fillStyle = gradient
    g.fillRect(x-r,y-r,2*r,2*r)
  }
  function line(d,width,color) {
    g.lineCap='round'
    g.lineWidth=width
    g.strokeStyle=color
    g.stroke(new Path2D(d))
  }
  function local(x,y,angle,sx,sy,draw) {
    g.save()
    g.translate(x,y)
    g.rotate(angle)
    g.scale(sx,sy)
    draw()
    g.restore()
  }
  // Several layers of warm and cool flecks break up the round outlines of
  // distant foliage. The focus pass merges them into clusters of sunlit leaves.
  function foliage(y, depth, colors) {
    for (let i=0; i<165; i++) {
      const x=random(-20,532)
      const cy=y+depth*Math.sin(x/84)*.25+random(-depth,depth)
      const r=random(3,21)
      for(let j=0; j<6; j++) {
        const color=colors[Math.floor(random(0,colors.length))]
        ellipse(x+random(-r,r),cy+random(-r,r),r*random(.16,.61),r*random(.14,.52),color,random(-1,1))
      }
    }
  }
  function leaf(x,y,angle,length) {
    local(x,y,angle,length,length,() => {
      const boundary = new Path2D('M0 0C.01 -.16 .53 -.42 1 .01C.72 .18 .3 .43 0 0Z')
      const shade = g.createLinearGradient(.34,-.23,.48,.27)
      g.fillStyle=ramp(shade,'#e6ef6e','#a9c136','#668b26','#425b22')
      g.fill(boundary)
      g.save()
      g.clip(boundary)
      for(let j=1; j<8; j++) {
        const t=j/9
        line(`M${t} .015 q.09 -.05 .17 -.29 M${t} .015q.08 .05 .15 .26`,.007,'#d8e76695')
      }
      line('M0 0Q.49 .056 1 .01',.019,'#fbec9fb3')
      g.restore()
      line('M.04 -.046Q.45 -.432 1 .01',.017,'#fff3a5af')
    })
  }
  function daisy(x,y,s,pink) {
    local(x,y,random(-.44,.44),s,s*.76,() => {
      for(let j=0; j<8; j++) {
        g.rotate(tau/8)
        const petals = g.createLinearGradient(0,-1,0,-.13)
        ellipse(0,-.57,.255,.5,ramp(petals,...(pink ?
          ['#fff8de','#ffcad9','#fa7598'] : ['#fffef5','#fff6ed','#d4bfcf'])))
        line('M-.05 -.88Q-.13 -.59 0 -.18',.045,'#fffbee85')
      }
      ellipse(0,0,.32,.31,ramp(g.createRadialGradient(.08,-.1,.01,0,0,.35),
        '#fff9a3','#ffb516','#ce5d16'))
      for(let i=0;i<17;i++){
        const a=tau*i/17
        ellipse(.29*Math.cos(a),.27*Math.sin(a),.04,.05,'#ffe680')
      }
    })
  }
  function grass() {
    for(let i=0;i<183;i++) {
      const x=random(0,512), y=random(428,543), h=random(12,42)
      if(x>132 && x<374) continue
      local(x,y,random(-.77,.77),h,h,() => {
        g.fillStyle=ramp(g.createLinearGradient(0,0,0,-1),
          '#344d26c0','#7a9629','#d2dc68','#f3ed9f')
        g.fill(new Path2D('M-.083 0Q-.17 -.56 .22 -1Q.01 -.58 .09 0Z'))
        line('M-.03 0Q-.11 -.56 .22 -1',.018,'#fff6b6a7')
      })
    }
  }
  if(park) {
    foliage(213,35,['#304a3d7e','#42604a97','#d4df699d','#a4c25792','#fdf8b554'])
    for(const p of [[57,31,.86,53],[97,17,1.23,57],[141,8,.72,56],[40,52,1.54,42],
                     [152,-6,1.31,54],[190,-5,.72,54],[37,37,2.07,44]]) leaf(...p)
    for(let j=0; j<38; j++) {
      const dy=random(-13,16)
      line(`M-12 ${116+dy} Q26 ${62+dy} ${44+random(-12,15)} ${49+dy}`,
        random(.4,2), j%3 ? '#f3ba624d' : '#562f2091')
    }
    grass()
    for(const p of [[457,432,21],[481,408,14],[436,451,12],[508,389,14],[77,448,12],[19,417,10]]) {
      line(`M${p[0]} ${p[1]}q-4 32 5 67`,3,'#6d872b')
      daisy(...p,false)
    }
  } else if(orchard) {
    g.save()
    // Protect the foreground peach and the cottage from the tree behind it.
    const canopyCutout = new Path2D()
    canopyCutout.rect(0,0,512,512)
    canopyCutout.moveTo(92,52)
    canopyCutout.arc(56,52,36,0,tau)
    canopyCutout.closePath()
    canopyCutout.rect(425,139,88,115)
    g.clip(canopyCutout,'evenodd')
    foliage(117,47,['#ffccceac','#ffdda097','#f36d929a','#ff96b9ab','#ffe8ec9c'])
    foliage(212,26,['#514b377c','#6284495c','#c3d67479','#ffe9a157'])
    g.restore()
    // The cottage and its windows are further away than the picnic.
    patch(478,209,31,'#ffd1807a')
    patch(453,210,17,'#ffea9979')
    for(let i=0;i<88;i++) {
      const x=random(0,512), y=random(285,368)
      ellipse(x,y,random(1,9),random(.2,1.3),'#fffae7cf')
    }
    for(const p of [[17,38,1.9,59],[79,14,.58,46],[138,21,.72,47],[448,5,2.48,42],
                     [421,3,1.94,48],[504,43,1.7,54]]) leaf(...p)
    for(const p of [[483,452,20],[427,423,11],[505,419,15],[148,19,16]]) daisy(...p,true)
    for(const [x,y,r] of [[34,463,15],[58,460,19],[79,475,16],[109,469,11]]) {
      ellipse(x,y+10,r*1.14,r*.65,'#803d455e')
      ellipse(x,y,r,r,ramp(g.createRadialGradient(x+r*.32,y-r*.67,1,x,y,r*1.1),
        '#ffe0b4','#ff5c58','#c32238','#a52f39'))
      for (let i=0;i<17;i++) {
        const a=tau*i/17, h=random(.24,.86)*r
        ellipse(x+Math.cos(a)*h,y+Math.sin(a)*h,.74,1.45,'#ffd97cbc')
      }
      leaf(x-1,y-r*.8,-.38,r*.85)
    }
  } else if(race) {
    // Steel guardrails follow the distant bend, their lower faces in shade.
    const rail='M-6 214C-12 135 60 135 204 139'
    line(rail,14,'#6d4b44')
    line(rail,10,'#e7d1b2')
    line(rail,2,'#fff4d5')
    for(const [x,y] of [[10,160],[29,146],[55,140],[93,137],[126,137],[155,137]]) {
      line(`M${x} ${y}v14`,3,'#86745f')
    }
    line('M59 476Q13 447 16 321M75 505Q22 443 21 310',5,'#40355028')
    line('M514 431Q482 376 501 289',8,'#4936411a')
    wash('#1e65c11c','#6e48490d','#38254126')
  } else {
    // Cloud banks lit from within. Let the moon and windows cast a soft bloom.
    for(const [cx,cy,w] of [[24,134,64],[435,110,85],[43,473,108],[465,486,121]]) {
      for(let i=0; i<42; i++) {
        const x=cx+random(-w,w), y=cy+random(-.08,.22)*w
        patch(x,y,random(10,w*.46), i%3===0 ? '#9757c452' : '#fff3fe33')
      }
    }
    patch(62,53,87,'#ffe4b96e')
    patch(435,82,55,'#ffce9361')
    patch(41,431,38,'#fff6daac')
    patch(465,423,46,'#fff0c497')
    patch(181,32,38,'#ffcd9464')
  }
  // Give blur samples outside the stage a real edge colour. Otherwise filtered
  // transparency makes a visible dark seam on the texture of the 3D stage.
  const padded = surface(size+2*pad)
  for (const [x,w,dx,dw] of [[0,1,0,pad],[0,size,pad,size],[size-1,1,size+pad,pad]]) {
    for (const [y,h,dy,dh] of [[0,1,0,pad],[0,size,pad,size],[size-1,1,size+pad,pad]]) {
      padded.drawImage(source.canvas,x,y,w,h,dx,dy,dw,dh)
    }
  }
  function focusPlane(radius) {
    const out = surface()
    if ('filter' in out) {
      out.filter = `blur(${radius}px) saturate(112%) contrast(106%)`
      out.drawImage(padded.canvas,-pad,-pad)
      out.filter = 'none'
    } else {
      // Some mobile browsers lack Canvas filters. Resampling keeps the same
      // focus hierarchy without requiring per-pixel processing on the CPU.
      const edge=Math.ceil((size+2*pad)/(1+radius))
      const small=surface(edge)
      small.imageSmoothingQuality='high'
      small.drawImage(padded.canvas,0,0,edge,edge)
      out.drawImage(small.canvas,-pad,-pad,size+2*pad,size+2*pad)
    }
    return out
  }
  const back = focusPlane(night ? 4.1 : race ? 3.85 : 4.65)
  const near = focusPlane(night ? 1.03 : .96)
  const focus = park ? [[62,28,190,.94],[466,444,139,1],[38,398,113,.81],[467,88,97,.5]] :
    orchard ? [[76,36,159,1],[481,24,111,1],[49,432,116,.98],[458,448,137,1],[465,211,106,.58]] :
    race ? [[43,58,92,.9],[149,91,139,.78],[458,120,99,.56],[250,524,335,.9]] :
      [[71,49,93,.98],[180,36,58,.77],[438,56,133,.83],[31,422,72,.7],[468,417,65,.82]]
  // The alpha is the near-plane weight at each point of the photograph.
  const mask=surface()
  for (const [x,y,r,a] of focus) {
    const falloff=mask.createRadialGradient(x,y,r*.27,x,y,r)
    falloff.addColorStop(0,`rgba(255,255,255,${a})`)
    falloff.addColorStop(1,'#ffffff00')
    mask.fillStyle=falloff
    mask.fillRect(x-r,y-r,r*2,r*2)
  }
  near.globalCompositeOperation='destination-in'
  near.drawImage(mask.canvas,0,0)
  back.drawImage(near.canvas,0,0)
  g=back
  // A warm rim light with cool shadows. Keep the racing surface less luminous
  // than the sky, and retain violet in the night scene's shadows.
  g.globalCompositeOperation='soft-light'
  if (night) wash('#5449b3bc','#ffc4e091','#7c5392a0')
  else if (orchard) wash('#ffad7e74','#e1997444','#be556964')
  else wash('#3b72b177','#fbb5766b',race?'#4d416772':'#9384606d')
  g.globalCompositeOperation='source-over'
  if (park) wash('#ffeabd00','#acc8d632','#eec4740a')
  else if (orchard) wash('#fff8d800','#ffdcbd22','#ffddd800')
  else if (night) wash('#37288924','#fff0ff00','#c998f628')
  g.globalCompositeOperation='screen'
  const light=night ? [67,49] : orchard ? [354,12] : race ? [508,165] : [362,11]
  patch(...light,night ? 100 : 229,night ? '#ffbf5d77' : '#ffeabc54')
  if (!night) {
    const [x,y]=light
    for(let j=0;j<9;j++) {
      local(x,y,random(-.14,1.37),random(.04,.16),1,() => {
        patch(0,53,random(232,485),'#ffe5a40a')
      })
    }
  }
  // Aperture discs are strongest at glancing angles on water, grass and stars.
  // Vary their rim width and flatten them a little towards the frame edges.
  function disc(x,y,r,alpha,color) {
    local(x,y,Math.atan2(y-256,x-256),.83,1,() => {
      const f=g.createRadialGradient(0,0,0,0,0,r)
      f.addColorStop(0,color+'ce')
      f.addColorStop(.69,color+'92')
      f.addColorStop(.82,color+'eb')
      f.addColorStop(1,color+'00')
      g.globalAlpha=alpha
      ellipse(0,0,r,r,f)
    })
  }
  const clusters = park ? [[66,72,97],[24,301,115],[471,346,110],[490,456,78]] :
    orchard ? [[116,106,81],[457,119,106],[446,320,64],[65,332,83]] :
    race ? [[38,156,69],[441,177,107],[496,319,101]] :
      [[125,106,120],[427,110,137],[26,342,113],[455,415,109]]
  for(const [cx,cy,r] of clusters) {
    for(let i=0;i<(race ? 10 : 25);i++) {
      const x=cx+random(-r,r), y=cy+random(-r,r)
      const d=random(0,1)**2
      const color=i%4===0 ? '#ffe2bd' : i%3===0 ? '#dbecff' : '#fff0d9'
      disc(x,y,1.8+d*9,random(.09,.39)*(1-.41*d),color)
      if(i%6===0) patch(x,y,random(5,24),'#ffe5a42b')
    }
  }
  if (night) {
    for(const [x,y,r] of [[31,242,7],[181,35,8],[490,183,5],[413,86,5],[62,410,9],[323,26,4]]) {
      local(x,y,.08,1,1,() => {
        patch(0,0,2*r,'#ffcd735d')
        g.scale(.098,1)
        patch(0,0,r*1.61,'#fff5d8ee')
        g.scale(10,.078)
        patch(0,0,r*1.48,'#fff3cdec')
      })
    }
  } else if(orchard) {
    for(let i=0;i<23;i++) {
      const x=random(360,528),y=random(317,369)
      local(x,y,0,1,.23,() => patch(0,0,random(4,18),'#fff3cf99'))
    }
  }
  g.globalCompositeOperation='multiply'
  g.fillStyle=ramp(g.createRadialGradient(277,195,115,266,221,390),
    '#fff9f400','#ead7f00c','#9c77ab53')
  g.fillRect(0,0,512,512)
  // A small, low-amplitude monochrome grain tile unifies the soft gradients.
  const grain=surface(128)
  const values=grain.createImageData(128,128)
  for(let i=0;i<values.data.length;i+=4) {
    const n=random(0,127)+random(0,128)
    values.data[i]=values.data[i+1]=values.data[i+2]=n
    values.data[i+3]=255
  }
  grain.putImageData(values,0,0)
  g.globalCompositeOperation='soft-light'
  g.globalAlpha=race ? .19 : .114
  g.fillStyle=g.createPattern(grain.canvas,'repeat')
  g.fillRect(0,0,512,512)
  ctx.drawImage(back.canvas,0,0,512,512)
}

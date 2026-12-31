// Local coordinates are centred between the eyes. Draw the paws last so that
// they can cross the ears and chin without moving the face or its lip rig.
function drawPlush(ctx, id, p, face) {
  const dog = id === 'rocky', tau = Math.PI * 2
  const {t, breath, nod, turn, wave, talk, listen, think, happy} = p
  const {cheer=0,curious=0,bounce:hop=0,shy=0,flourish=0}=p
  const a=p.act||{}, clamp=x=>Math.min(1,Math.max(0,x))
  const {ear:perk=0,earBias=0,flap=0,ribbon=0,dip=0,sink=0,sway=0,recoil=0,
    nose:boop=0,chest=0,sniff=0,badge:medal=0,spin=0,tail:lift=0,wag=0}=a
  const swing = Math.sin(11*t) * wave, bounce = Math.sin(6*t) * wave
  const sides = [-1, 1]
  const at = (x,y,a=0,sx=1,sy=1) => {
    ctx.save()
    ctx.translate(x,y)
    ctx.rotate(a)
    ctx.scale(sx,sy)
  }
  const end = () => ctx.restore()
  function color(g, colors) {
    colors.forEach((c,i) => g.addColorStop(i/(colors.length-1),c))
    return g
  }
  const light = (x,y,r,...cs) => color(ctx.createRadialGradient(x,y,0,x,y,r),cs)
  const ramp = (x,y,u,v,...cs) => color(ctx.createLinearGradient(x,y,u,v),cs)
  function line(d,c,w=2) {
    ctx.lineWidth = w
    ctx.strokeStyle = c
    ctx.stroke(typeof d==='string'?new Path2D(d):d)
  }
  function fill(d,c,fiber=false) {
    const shape = typeof d==='string'?new Path2D(d):d
    ctx.fillStyle = c
    ctx.fill(shape)
    if (fiber && nap) {
      ctx.fillStyle = nap
      ctx.fill(shape)
    }
    return shape
  }
  function oval(x,y,w,h,c,fiber=false,angle=0) {
    const d = new Path2D()
    d.ellipse(x,y,w,h,angle,0,tau)
    return fill(d,c,fiber)
  }
  function glow(x,y,w,h,c) {
    at(x,y,0,w,h)
    oval(0,0,1,1,light(0,0,1,c,c.slice(0,7)+'00'))
    end()
  }
  function seams(d,c,w) {
    ctx.setLineDash([4,5])
    line(d,c,w)
    ctx.setLineDash([])
  }

  // A small deterministic two-tone thread pattern in each piece's local
  // coordinate system keeps the nap glued to that piece while it moves.
  function threadPattern() {
    const tile = typeof OffscreenCanvas==='function'
      ? new OffscreenCanvas(64,64) : ctx.canvas.ownerDocument?.createElement('canvas')
    if (!tile) return null
    tile.width=tile.height=64
    const g=tile.getContext('2d')
    if (!g) return null
    let seed=1423
    const rand=() => (seed=(seed*16807)%2147483647)/2147483647
    g.lineCap='round'
    for (const ink of ['rgba(99,34,8,.078)','rgba(255,255,237,.17)']) {
      g.beginPath()
      for(let i=0;i<380;i++) {
        const x=rand()*65, y=rand()*66
        g.moveTo(x,y)
        g.lineTo(x+rand()*2.7-1.8,y-.65-2*rand())
      }
      g.strokeStyle=ink
      g.lineWidth=.74
      g.stroke()
    }
    return ctx.createPattern(tile,'repeat')
  }
  const nap=threadPattern()
  const honey=['#ffdb9c','#e9984e','#bc6323','#904214']
  const cream=['#fffdf4','#fff0da','#f7c994','#cb8757']
  const denim=['#78aeef','#4384d6','#235cb3','#153877']
  const pink=['#ffbed7','#ff81aa','#e84278','#9e204d']
  ctx.save()
  const frame=1-.111*recoil-.042*Math.max(Math.abs(perk),Math.abs(earBias),5*Math.abs(sway))
  ctx.translate(256+100*sway,256-11*hop-4*cheer+100*sink+12*recoil)
  ctx.scale(frame,frame)
  ctx.translate(-256,-256)
  ctx.lineJoin=ctx.lineCap='round'

  function vest() {
    at(-135-34*lift-16*Math.abs(wag),93-37*lift-22*Math.abs(wag),-.28+.14*Math.sin(7*t)*(happy+wave)-.53*wag)
    oval(0,10,32,79,light(-15,-35,95,...honey),true)
    oval(0,-47,22,25,light(-13,-66,47,...cream),true)
    end()
    fill('M-114 185 Q-120 -48 -48 -73 L60 -77 Q115 -54 111 185Z',
      light(5,-53,145,...honey),true)
    const jacket='M-68 -55 Q-141 -52 -125 72 L-112 119 Q-23 157 99 122 Q140 14 99 -39 Q80 -53 58 -55 L1 -12 Z'
    fill(jacket,light(-79,-12,202,...denim),true)
    line('M-109 117 Q-18 153 98 120','#193c83',6)
    seams('M-109 108 Q-17 144 93 112 M7 46 L7 132','#abc8ef',1.6)
    line('M-3 42 L-3 132','#163872',5)
    for (const side of sides) {
      at(0,0,0,side,1)
      line('M8 -5 Q47 22 96 -37','#0e305f88',13)
      const flap='M2 -11 Q57 -58 89 -49 Q102 -44 91 -27 L59 5 Q45 18 2 -11'
      fill(flap,ramp(0,-48,8,8,'#11316f','#2365ba','#528ee1'),true)
      seams('M15 -11 Q46 9 55 -1 L87 -34','#91bafa',1.4)
      end()
    }
    at(0,37-7*medal,-.025*breath+.05*swing-spin,1+.2*medal,1+.2*medal)
    glow(3,8,53,50,'#062255cf')
    oval(0,0,37,37,ramp(-14,-39,14,38,'#ffea8d','#d67a09','#894115'))
    oval(0,-2,34,34,light(-9,-20,55,'#fff7bc','#ffd439','#f8900a'))
    oval(0,-2,29,29,ramp(0,-31,8,28,'#de8012','#ffbe25','#ffde63'))
    const badge='M0 -26 L7 -11 L24 -9 L12 3 L15 20 L0 12 L-15 20 L-12 3 L-24 -9 L-7 -11 Z'
    line(badge,'#ffe97b',2.5)
    fill(badge,ramp(-5,-21,0,23,'#7f3908','#b76413'))
    line('M-29 -13 Q-23 -29 -7 -33','#fff9de',3)
    end()
  }

  function dress() {
    const skirt=fill('M-76 -35 Q-108 -28 -104 34 Q-106 82 -165 177 L171 177 Q118 91 105 35 Q107 -26 74 -38Z',
      ramp(-125,0,125,0,'#dc527c','#ffafc1','#ffdfdd','#ffabc1','#d7577d'),true)
    ctx.save()
    ctx.clip(skirt)
    for(let n=-6;n<=6;n++) {
      line('M'+(n*18)+' -24 Q'+(n*19)+' 65 '+(n*32)+' 189','#e2376950',13)
    }
    for(let i=0;i<8;i++) {
      const y=2+24*i
      line('M-175 '+y+' Q0 '+(y+38)+' 175 '+y,'#f3417160',12)
    }
    line('M-125 35 Q0 71 125 35','#b7355c',13)
    line('M-125 33 Q0 69 125 33','#ff739b',9)
    glow(0,21,135,87,'#9d431cce')
    end()
  }

  function ear(side) {
    const up=perk+side*earBias
    const lag=.04*Math.sin(t*2.3+side)+.09*listen+.045*nod-.05*think+.10*curious+.05*cheer-.076*shy
    if (dog) {
      at(side*112,-89-up*17,-side*Math.min(.186,lag+.025*bounce+.132*up+.108*flap),
        side,1-.039*up+.08*flap)
      const earShape='M-8 7 C18 -30 96 49 109 121 C120 186 94 226 52 221 C-2 213 -5 152 -13 91 Q-22 36 -8 7Z'
      fill(earShape,ramp(1,90,115,55,'#783313','#af5420','#d9823b','#ffc583'),true)
      line('M15 3 Q86 38 106 123','#ffe3b27a',4)
      glow(26,170,60,67,'#7824056b')
      end()
    } else {
      at(133*side,-103-11*up,-side*(.37+lag+.05*bounce+.24*up),side,1)
      oval(0,0,75,83,light(13,-42,125,...cream),true)
      oval(0,5,48,54,ramp(0,-46,0,65,'#c57050','#f4b074','#fff3db'))
      oval(0,8,45,52,light(-3,31,72,'#ffbec0','#f699a5','#dc6977'),true)
      glow(-28,53,65,100,'#ac564085')
      end()
    }
  }

  function bow() {
    const spring=.045*Math.sin(3*t)+.075*swing
    at(-5+12*ribbon,-134+3*nod+1.8*Math.sin(t*3),-.07+spring-.217*ribbon)
    glow(0,17,86,36,'#a04431bf')
    for(const side of sides) {
      at(0,0,-side*(.02+.045*bounce+.035*talk),side,1)
      const loop='M6 -8 C69 -63 78 -42 76 6 C74 53 64 44 11 15 Z'
      fill(loop,ramp(16,-35,40,42,...pink),true)
      line('M21 -17 Q60 -50 70 -30','#ffe7e9ae',3)
      fill('M9 -6 Q37 -19 55 -9 Q36 -12 14 4Z','#af20533e')
      fill('M10 4 Q43 7 48 21 Q27 10 9 12Z','#ad1f5039')
      end()
    }
    oval(0,0,19,22,light(-5,-10,35,...pink),true)
    end()
  }

  function head() {
    const y=(dog?204:212)+3*breath+10*nod-4*listen-2*talk-3*happy+8*shy
    at(256+turn*7,y+100*dip+42*(p.pitch||0)-5*chest,p.tilt+(dog?-.035:.025)+.02*bounce-.09*curious+.073*shy,
      1+.042*boop,1+.042*boop)
    for (const side of sides) ear(side)
    const outline=dog
      ?'M-143 -8 C-147 -98 -93 -154 0 -154 C87 -154 148 -93 143 -5 C159 101 87 141 0 141 C-99 141 -163 92 -143 -8Z'
      :'M-178 4 C-174 -82 -100 -139 0 -139 C98 -139 175 -82 178 5 C193 101 106 143 0 143 C-102 143 -194 98 -178 4Z'
    line(outline,dog?'#ffdc9e':'#fff4de',3)
    fill(outline,dog
      ?light(-38,-88,264,'#ffdd9b','#efad62','#d58944','#ae5417','#82390e')
      :light(-32,-90,268,'#fff9ef','#ffe6d1','#ffdeb9','#f1bd88','#d08a4d'),true)
    at(turn*9,0,0,1-.035*Math.abs(turn),1)
    // The shared eye rig applies this extra offset to the eyes and mouth.
    at(turn*7,0)
    if (dog) {
      fill('M-62 -99 C-57 -126 -25 -156 0 -154 Q48 -144 65 -103 C67 -93 22 -107 -18 -98 Q-69 -84 -62 -99',
        ramp(0,-152,0,-94,'#fff7e3','#ffebcb','#f8d3ad'),true)
    }
    for (const side of sides) {
      glow(side*(dog?101:121),44,43,40,dog?'#f9745671':'#ff5279a8')
      glow(side*(dog?98:120),43,31,29,dog?'#ef784542':'#ff768177')
      if (!dog) {
        for (let i=0;i<3;i++) oval(side*(111+i*9),37+3*(i%2),2,3,'#ffe4d4c9')
      }
    }
    const mw=dog?98:82, mh=dog?66:62
    glow(0,88,mw+21,mh+14,'#8a381cb3')
    oval(0,69,mw,mh,light(-8,40,mw+15,'#fffdf0','#ffedd4','#fbd7b3','#e0a571'),true)
    line('M0 44 L0 74',dog?'#96593758':'#b6735044',2.3)
    glow(0,45,39,19,'#964a32b9')
    const noseScale=(dog?1:.83)*(1+.127*sniff+.19*boop)
    at(0,35-4*sniff,0,noseScale,noseScale)
    const nose='M-31 0 C-31 -27 31 -27 31 0 C31 12 11 21 0 21 C-13 21 -31 12 -31 0'
    fill(nose,dog?light(-9,-14,38,'#815445','#523327','#311c1a','#241315')
      :light(-6,-14,40,'#e49455','#b35b29','#8c381d','#6c2513'),true)
    oval(-7,-12,11,3,'#fff1d53e',false,-.12)
    end()
    end()
    face(ctx,p,{eyesY:0,gap:dog?65:71,eye:dog?27:28,lipY:dog?74:71,
                lip:dog?37:35,blush:false,lashes:!dog})
    end()
    if (!dog) bow()
    end()
  }

  function arm(side) {
    const right=side>0,hi=right?wave:0,out=right?flourish:0
    const chin=right?0:clamp(curious+shy+.38*think)
    const w=(right?a.rh:a.lh)||0,ordinary=1-clamp(w),q=w?clamp(w)/w:0
    const x0=256+side*94+turn*4,y0=398+3*breath
    const restX=dog?124+48*hi+35*cheer-59*chin+61*out:74-7*cheer+90*hi
    const restY=dog?489-194*hi-174*cheer-155*chin-97*out:
      412-126*hi-25*cheer-39*shy-15*flourish-15*chin
    const x=256+(side*restX+turn*4+18*swing*hi)*ordinary+100*q*((right?a.rx:a.lx)||0)
    const y=256+(restY-256+4*breath)*ordinary-100*q*((right?a.ry:a.ly)||0)
    const padAmount=(hi+(dog?cheer+.4*out:0))*ordinary+q*((right?a.rp:a.lp)||0)
    const roll=side*(dog?.22:.61)*ordinary+.32*swing*hi*ordinary-q*((right?a.rr:a.lr)||0)
    const distance=Math.hypot(x-x0,y-y0)
    at(x0,y0,Math.atan2(y-y0,x-x0))
    oval(distance*.5,0,distance*.5+17,36,light(distance*.73,-18,94,...(dog?honey:cream)),true)
    oval(1,0,49,44,light(16,-31,81,...(dog?denim:pink)),true)
    seams('M24 -31 Q48 0 24 31',dog?'#bdd5ed':'#ffc7d8',1.4)
    end()
    return {x,y,roll,padAmount}
  }

  function paw({x,y,roll,padAmount}) {
    at(x,y,roll,.796,.838)
    glow(-3,29,49,45,'#95421792')
    oval(0,0,53,60,light(4,-31,104,...cream),true)
    ctx.globalAlpha*=clamp(padAmount)
    const pad=dog?light(-7,-25,66,'#ce7b42','#a25629','#823713'):light(-7,-25,66,...pink)
    fill('M-26 10 Q-17 -12 0 -12 Q17 -12 26 10 C38 42 -38 42 -26 10',pad,true)
    for(const side of sides) {
      oval(12*side,-33,9,11,pad,true,.2*side)
      oval(33*side,-19,8,10,pad,true,.52*side)
    }
    end()
  }

  function strawberry() {
    const w=a.fruit||0,ordinary=1-clamp(w),q=w?clamp(w)/w:0
    const present=1+.106*flourish+.18*((a.fz||0)-1.4*w)
    const y=135+breath*4-6*wave+2*bounce-40*shy-23*cheer-15*flourish
    at(256+turn*8*ordinary+100*q*(a.fx||0),256+y*ordinary-100*q*(a.fy||0)+216*(a.tuck||0),
      (.04*swing+.04*turn+.069*curious)*ordinary-q*(a.fr||0),present,present)
    glow(0,22,86,58,'#98341bdd')
    const berry='M-35 -2 C-41 -44 37 -47 35 -2 C33 14 17 48 0 48 C-18 48 -33 14 -35 -2Z'
    fill(berry,light(-14,-18,71,'#ff9e7b','#ff4b35','#e31d24','#a40d24'))
    for(let j=0;j<4;j++) {
      for(let i=0;i<5-j;i++) {
        const x=(i-(4-j)/2)*12+5*Math.sin(3*(a.fs||0)), y=-9+j*14+Math.sin(i+j)*2
        oval(x,y,2.8,4,'#bf1a197a',false,x*.022)
        oval(x-.4,y+.8,1.6,2.7,'#ffe27e',false,x*.022)
      }
    }
    line('M0 -25 Q-5 -36 1 -47','#70912a',6)
    for(let i=-2;i<=2;i++) {
      at(0,-31,i*.73-.2)
      fill('M0 0 Q-15 6 0 20 Q15 8 0 0',ramp(-7,0,7,13,'#c2de42','#7fab22','#46761e'))
      end()
    }
    end()
  }

  function props(){
    if(a.ball>.001){
      const w=clamp(a.ball)
      at(256+100*a.bx/a.ball,256-100*a.by/a.ball+145*(1-w),-a.bs/a.ball,w,w)
      glow(3,17,62,53,'#80402499')
      const ball=oval(0,0,44,44,light(-17,-26,74,'#ffce70','#ff8336','#d14514','#873412'))
      ctx.clip(ball)
      line('M-38 -35 C-5 -17 -5 17 -38 35 M38 -35 C5 -17 5 17 38 35','#fff5c9',9)
      fill('M0 -16 L5 -5 16 -4 8 4 10 15 0 9 -10 15 -8 4 -16 -4 -5 -5Z','#fff3ba')
      oval(-15,-28,12,4,'#fff3ce99',false,-.46)
      end()
    }
    if(a.book>.001){
      const w=clamp(a.book),page=(a.page||0)/a.book
      at(256,407+135*(1-w),0,w,w)
      glow(0,33,146,62,'#762615a8')
      const cover=dog?'#2d579a':'#d53969'
      function sheet(side,color){
        at(0,0,0,side,1)
        const d='M0 -36 Q45 -45 86 -40 L86 38 Q47 34 0 42Z'
        line(d,color,7)
        fill(d,ramp(0,0,86,0,'#e2c89b','#fff6d6','#fffbee'))
        fill('M46 -31 L51 -21 63 -19 54 -12 56 0 46 -5 36 0 38 -12 29 -19 41 -21Z',cover)
        line('M22 10 H68 M22 19 H68 M22 28 H53',cover,3)
        end()
      }
      for(const side of sides)sheet(side,cover)
      sheet(Math.cos(Math.PI*page),'#efdcb1')
      end()
    }
    if(a.flower>.001){
      const w=clamp(a.flower)
      at(256+100*a.budX/a.flower,256-100*a.budY/a.flower+160*(1-w),-a.budTilt,w,w)
      line('M0 0 Q9 42 0 93','#528e42',7)
      oval(-10,42,9,18,'#80b637',false,-.84)
      for(let i=0;i<7;i++){
        at(0,0,tau*i/7)
        oval(0,-24,11,18,light(-1,-31,28,'#fff','#fff0e3','#f8bcce'))
        end()
      }
      oval(0,0,17,17,light(-5,-5,23,'#ffe978','#ffaf19','#e56718'))
      end()
    }
    if(a.umbrella>.001){
      const w=clamp(a.umbrella),side=a.canopy/a.umbrella
      at(256+147*side,341+94*(1-w),-.066*side-a.umbrellaTilt,w,w)
      line('M0 -197 V34 Q-1 55 -19 42','#96502e',6)
      fill('M-74 -168 C-69 -244 66 -244 74 -168 Q44 -181 24 -165 Q0 -178 -24 -165 Q-46 -181 -74 -168',
        ramp(0,-228,0,-159,...pink))
      for(const s of sides){
        at(0,0,0,s,1)
        fill('M0 -225 Q47 -222 61 -172 Q40 -178 24 -165 Q22 -210 0 -225','#fff4e4')
        end()
      }
      oval(0,-226,6,6,'#ffb742')
      end()
    }
  }
  at(256+turn*3,356+3*breath,0,1+.008*breath+.048*chest,1+.065*chest)
  if (dog) vest()
  else dress()
  end()
  head()
  const wrists=sides.map(arm)
  if(!dog)strawberry()
  props()
  for(const pose of wrists)paw(pose)
  end()
}

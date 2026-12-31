// Transparent, interactive layer. All landmarks use the original 1536 x 1024 book coordinates.
;(() => {
  'use strict'
  const W = 1536, H = 1024, TAU = 2 * Math.PI
  const {sin,cos,abs,pow} = Math
  const clamp = t => Math.max(0, Math.min(1, t))
  const ease = t => (t=clamp(t), t*t*(3-2*t))
  const mix = (a,b,v) => a + (b-a)*v
  const ramp = (t,a,b) => ease((t-a)/(b-a))
  // Asymmetric envelopes allow a fast reaction followed by a longer settle.
  const pulse = (t,a,b,d) => ramp(t,a,b)*(1-ramp(t,b,d))
  const hold = (t,a,b,d,e) => ramp(t,a,b)*(1-ramp(t,d,e))
  const seed = n => { const s = sin((n+13)*137.49)*45633; return s - Math.floor(s) }
  const path = d => new Path2D(d)
  const star = path('M0 -1 Q.08 -.08 .72 0 Q.08 .08 0 1 Q-.08 .08 -.72 0 Q-.08 -.08 0 -1')
  const petal = path('M0 10 C-15 3 -10 -14 -2 -9 L0 -7 Q8 -14 8 -4 Q10 3 0 10')
  const bead = path('M0 -14 C1 -6 6 -2 6 2 A6 6 0 0 1 -6 2 C-6 -2 -1 -6 0 -14')
  const heart = path('M0 9 C-22 -4 -6 -16 0 -6 C6 -16 22 -4 0 9')
  const palettes = [
    ['#fff5a3','#ffc849','#e48a35','#744431','#379694','#a5eace'],
    ['#ffe8d5','#ffa695','#dc7278','#713e54','#9761a8','#e0c2f1'],
    ['#d9fff8','#86dfce','#419bb1','#485174','#6874b5','#c1d6ff']
  ]
  const makeCanvas = (width,height=width) => Object.assign(document.createElement('canvas'),{width,height})
  const pipLines = new Set(['pip','splash','lost','way','open','garden','sky','signal','dim','shine','reunion','gift','promise'])
  const snapshots={two:1.1,signal:1,promise:1,petals:2.8}

  // No frame counters: Chrome recording, low frame rates and slow replays share a clock.
  function performanceAt(cue,now,fixed) {
    const key=cue?.key||''
    const track=window.storyActing?.[key]
    const levels=track?.levels
    const duration=Number(track?.duration)||levels?.length/30||3.4
    const sec=cue?Math.max(0,(now-cue.start)*cue.rate/1000):0
    const impact=Number(track?.beats?.impact)||3.15
    const blink=Number(track?.beats?.blink)||1.5
    const first=Number(track?.beats?.first)||(key==='promise'?1.82:.35)
    const second=Number(track?.beats?.second)||(key==='promise'?2.45:1.08)
    const i=Math.floor(sec*30)
    const level=n=>clamp(Number(levels?.[n])||0)
    const amplitude=sec<duration?mix(level(i),level(i+1),sec*30-i):0
    const u=fixed?(key==='splash'?impact+.36:snapshots[key]||duration*.45):sec
    const end=Math.max(duration+.55,key==='splash'?impact+1.9:key==='two'?blink+.65:key==='petals'?4.4:second+.5)
    const speaking=window.storyLines?.[key]?.[0]==='Pip'||pipLines.has(key)
    const jaw=!fixed && speaking && sec<duration?clamp(.18*level(i-1)+.62*amplitude+.20*level(i+1)):0
    return {key,sec,u,impact,blink,first,second,duration,amplitude,jaw,expired:sec>end}
  }

  window.createMagic = canvas => {
    // Paint each frame in full before presenting it. Some small GPU-backed
    // canvases drop subsequent shapes when switching from a gradient to a pattern.
    const surface = makeCanvas(canvas.width,canvas.height)
    const c = surface.getContext('2d',{willReadFrequently:true})
    const view = canvas.getContext('2d')
    view.globalCompositeOperation='copy'
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    let art='',mode='',route='',epoch=0,last=-1000,frame=0,disposed=false
    let effects=[],hint=null,visible=true,voice=0,charge=0,cue=null
    let act=performanceAt(null,0,false),sparkAtStart=0
    const fairy=window.createStoryFairy?.(canvas,()=>{draw(performance.now());run()})
    const still = () => reduced.matches
    // A little paper tooth on the painted character, sampled once rather than per frame.
    const paper = makeCanvas(128), pc=paper.getContext('2d'), grain=pc.createImageData(128,128)
    for(let n=0;n<grain.data.length;n+=4) {
      const dark = seed(n)<.5
      grain.data.set(dark ? [79,42,76,seed(n+1)*20] : [255,252,222,seed(n+1)*64],n)
    }
    pc.putImageData(grain,0,0)
    const texture = c.createPattern(paper,'repeat')
    function paint(shape,fill,line,width=1) {
      if(typeof shape==='string') shape=path(shape)
      if(fill) { c.fillStyle=fill; c.fill(shape) }
      if(line) { c.strokeStyle=line; c.lineWidth=width; c.stroke(shape) }
    }
    function oval(x,y,rx,ry,fill,a=0,line,width) {
      const shape = new Path2D()
      shape.ellipse(x,y,rx,ry,a,0,TAU)
      paint(shape,fill,line,width)
      return shape
    }
    function blend(x,y,u,v,...colors) {
      const g = c.createLinearGradient(x,y,u,v)
      colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color))
      return g
    }
    function stamp(color) {
      const a=makeCanvas(224), brush=a.getContext('2d')
      const g=brush.createRadialGradient(112,112,0,112,112,111)
      for(const [k,v] of [[0,'ff'],[.12,'ca'],[.35,'68'],[.72,'18'],[1,'00']]) g.addColorStop(k,color+v)
      brush.fillStyle=g; brush.fillRect(0,0,224,224)
      return a
    }
    const honey=stamp('#ffe178'),opal=stamp('#fffce5'),ice=stamp('#b7edff'),peach=stamp('#fc9383')
    function glow(x,y,r,a,light=honey) {
      if(r<=0 || a<=0) return
      const alpha=c.globalAlpha
      c.globalAlpha=alpha*clamp(a); c.drawImage(light,x-r,y-r,2*r,2*r)
      c.globalAlpha=alpha
    }
    function flicker(x,y,r,a,tilt=0,cool=false) {
      if(r<.1 || a<=0) return
      glow(x,y,2.5*r,.5*a,cool?ice:honey)
      c.save(); c.translate(x,y); c.rotate(tilt); c.scale(r,r)
      c.globalAlpha*=clamp(a); paint(star,cool?'#e2fbff':'#fff9c0'); c.restore()
    }
    function ring(x,y,rx,ry,a,width=2.5) {
      if(a<=0 || rx<=0) return
      c.save(); c.globalAlpha*=clamp(a)
      oval(x,y,rx,ry,null,0,'#fff2bd',width)
      c.restore()
    }

    // Fore and hind wings hinge at the thorax. Their projected width changes as they turn.
    const glass = path('M0 0 C-22 -38 -50 -130 -5 -133 C42 -135 31 -44 0 0Z')
    const veins = path('M0 0 Q-6 -57 -4 -118 M-4 -57 Q9 -64 17 -88 M-4 -79 Q-19 -87 -23 -102')
    function wings(t,side,fold,who,energy) {
      c.save(); c.translate(side*41,27); c.scale(side,1)
      // Unequal stroke lengths and a delayed hind wing keep the flight from strobing at 30 fps.
      const phase=t*(23+who*1.31)+side*.22+who*2.1+sin(4.8*t+who)*.75
      const stroke=(1-fold*.72)*(.78+.24*energy+.08*sin(t*3.6))
      for(let i=1;i>=0;i--) {
        c.save(); c.rotate(.93+i*.54+.21*stroke*sin(phase-i*.57)+fold*.61)
        c.scale((.95+.20*stroke*cos(phase))*(1-.38*fold),(.93-i*.22)*(.89+.11*stroke*sin(phase-.54))*(1-.55*fold))
        paint(glass,blend(-22,-100,22,-40,'#a7e9ff9f','#fcf9ffcd','#d4bcf6c8'),'#fff9e2dc',2.8)
        paint(glass,texture)
        paint(veins,null,'#feffff94',1.6)
        oval(-10,-115,5,10,'#fffeeccf',.56); oval(4,-102,3.1,3.1,'#fffde8da')
        c.restore()
      }
      c.restore()
    }
    // Eyes lead a turn, then the head and antennae catch up. Each gesture has a
    // release, so leaving a puzzle on screen never gets the character stuck.
    function gestures(t) {
      const {key,u,duration,impact,first,second,jaw}=act
      const f=u/duration
      let wide=0,look=0,up=0,closed=0,nod=0,wave=0,lift=0,hope=0,roll=0,brace=0
      if(mode==='reveal') {
        wide=hold(t,.12,.36,1.14,2.17)
        closed=pulse(t,1.29,1.42,1.62)+pulse(t,1.71,1.79,1.96)
        look=-ramp(t,1.04,1.42)*.6
        brace=pulse(t,.12,.46,1.39)
        if(key==='pip') {
          wave=hold(f,.03,.18,.26,.43)
          nod=pulse(f,.03,.15,.28)-.5*pulse(f,.23,.34,.5)
          hope=.49*pulse(f,0,.23,.68)
          look+=.74*pulse(f,.04,.24,.6)
        }
      }
      if(key==='splash') {
        const dt=u-impact
        wide=hold(dt,-.64,-.25,-.13,.05)+.72*pulse(dt,.18,.38,.91)
        closed=hold(dt,-.09,-.01,.115,.22)
        brace=hold(dt,-.51,-.28,-.10,.1)
        up=-.8*pulse(dt,-1.4,-.66,-.04)
        look=1.34*pulse(dt,.13,.51,1.18)
      }
      if(key==='mirror'||key==='lost'||key==='dim') {
        const fading=key!=='mirror'
        up=-.85*hold(f,.12,.33,.72,1.09)
        look=(fading ? .55 : -.3)*pulse(f,.18,.58,.96)
        nod=(fading ? 1.15 : .65)*pulse(f,.22,.81,1.13)
        closed=.65*pulse(f,.12,.22,.33)
        lift=(fading?-26:-6)*pulse(f,.12,.73,1.13)
      }
      if(key==='remember'||key==='way') {
        up=key==='remember'?pulse(f,.33,.63,1):-pulse(f,.06,.47,.99)
        const beat=[.16,.55,.85].reduce((v,p)=>v+pulse(f,p-.105,p,p+.13),0)
        nod=.73*beat; lift=10*beat
        wave=key==='way' ? .66*beat : 0
      }
      if(key==='open'||key==='choose') {
        wide=key==='open'?pulse(f,.03,.21,.63):0
        look=-pulse(f,0,.4,.71)+pulse(f,.51,.88,1.13)
        up=.79*pulse(f,.58,.92,1.14)
        hope=.88*pulse(f,.02,.6,1.08)
      }
      if(['sky','garden','bell','star'].includes(key)) {
        const sky=art==='sky', found=key===art
        look=hold(f,.02,.23,.68,1.06)
        up=look*(sky ? .94 : -.64)
        hope=found ? .86*pulse(f,0,.42,1.05) : 0
        wide=sky&&found ? .61*pulse(f,.02,.19,.58) : 0
        if(!sky&&found) closed=hold(f,.42,.56,.67,.79)
        lift=found?25*pulse(f,.22,.62,1.02):0
      }
      if(key==='signal') {
        const jump=pulse(u-first,.01,.19,.68)+.77*pulse(u-second,.06,.29,.84)
        wide=hold(u,first-.1,first+.17,second+.28,second+1.15)
        look=1.13*hold(f,.03,.14,.64,.93)
        up=.81*look
        hope=.95*pulse(f,.29,.65,1.07)
        brace=.92*jump; lift=38*jump-10*pulse(u-first,-.15,.01,.14)
        roll=-.10*jump
      }
      if(key==='order'||key==='brave'||key==='call') {
        look=-.85*pulse(f,.01,.31,.71)
        nod=.71*pulse(f,.53,.7,.97)
        hope=.42*pulse(f,.24,.72,1)
      }
      if(mode==='shine') {
        closed=hold(t,.04,.18,.28,.38)+.94*hold(t,5.48,5.85,6.41,6.89)
        lift=-17*pulse(t,0,.22,.41)+28*pulse(t,.24,.52,.95)
        if(key==='reunion') {
          wide=.74*pulse(f,.02,.29,.62)
          look=-pulse(f,.04,.22,.45)+pulse(f,.44,.68,.96)
          wave=pulse(f,.43,.7,1)
        }
        if(key==='promise'||key==='gift') {
          wave=key==='promise'?hold(f,.46,.58,.92,1.14):0
          lift=11*pulse(f,.03,.43,1)
          nod=pulse(f,.25,.4,.54)
          roll=.11*pulse(f,.34,.79,1.16)
        }
      }
      if(still()) return {wide:wide*.4,look,up,closed:0,nod:0,wave:0,lift:0,hope,roll:0,brace:0,jaw:0}
      return {wide,look,up,closed,nod,wave,lift,hope,roll,brace,jaw}
    }

    function mouth(joy,wide,jaw) {
      // The closed pose remains a smile or a frown. The same lip corners stretch
      // around a vowel or round into a small O, with a clipped tongue highlight.
      const speaking=pipLines.has(act.key) && !still()
      const open=clamp(Math.max(jaw*1.14,wide*(speaking ? .34 : .91)))
      const w=7+3.8*joy+3*open-5*wide
      const curve=mix(-5.2,10.3,joy)*(1-wide)
      const shape=new Path2D()
      shape.moveTo(-w,0)
      shape.quadraticCurveTo(0,curve*(1-open)-10*open,w,0)
      shape.bezierCurveTo(.97*w,curve*.64+16*open,-.97*w,curve*.64+16*open,-w,0)
      paint(shape,'#622c3a','#572531',2.9-open)
      if(open>.27) {
        c.save(); c.clip(shape)
        oval(0,curve*.55+11*open,w*.88,open*5.5,'#ff9991')
        c.restore()
      }
    }
    function pip(x,y,size,t,lean,joy,light,who=0,hug=0,look=0,fold=0,pose={}) {
      if(size<=.01) return
      const [high,mid,low,ink,collar,rim]=palettes[who]
      const {wide=0,closed=0,wave=0,nod=0,up=0,brace=0,jaw=0}=pose
      const breath=sin(3.37*t+who*2+.52*sin(t*1.2))
      const tilt=lean+breath*.032
      c.save(); c.translate(x,y); c.scale(size,size); c.rotate(tilt)
      glow(0,30,237,.12+.30*light)
      wings(t,-1,fold,who,light+brace); wings(t,1,fold,who,light+brace)
      // Lantern and the two bands around the abdomen.
      c.save(); c.translate(0,53+breath*2); c.rotate(-.11+.10*sin(4.25*t+who)-lean*.78)
      glow(3,42,100,.9*light)
      const bulb=oval(0,32,35,40,blend(0,13,0,69,low,'#da9f4d','#fff1a6'),0,ink+'68',2)
      c.save(); c.globalAlpha*=clamp(light); paint(bulb,'#ffce59'); c.restore()
      paint(bulb,texture)
      glow(0,45,36,light,opal)
      glow(0,44,105,light*.8)
      oval(-17,51,5,8,'#ffffd0bb',-.48)
      for(const j of [1,0]) {
        oval(0,8*j,40-2*j,20,blend(-36,0,38,0,ink,'#955121',ink))
        oval(0,8*j-6,40-2*j,21,blend(-36,0,38,0,low,mid,high))
      }
      c.restore()
      for(const s of [-1,1]) {
        const tx=s*(53+5*sin(t*4+s+who)+8*brace)-lean*20
        const ty=-102+4*cos(t*4+s)+12*(1-joy)-13*wide+6*closed+5*nod
        const stem=new Path2D()
        stem.moveTo(s*22,-60)
        stem.quadraticCurveTo(s*22,-108+6*sin(3*t+s),tx,ty)
        paint(stem,null,ink,5)
        glow(tx,ty,21,.4+light*.35)
        oval(tx,ty,8.7,8.7,blend(tx,ty-8,tx,ty+8,high,mid,low),0,ink+'88',1.8)
        oval(tx-2,ty-3,2.6,2.6,'#ffffd9')
        oval(s*18,45,32,14,collar,s*-.17)
        oval(s*16,42,25,10,rim,s*-.17)
        const reach=s<0?wave:0
        const handX=27+19*joy*(1-hug)+57*reach+57*brace
        const handY=53-12*joy+breath*2-reach*(52+12*sin(t*13))-46*brace
        c.save(); c.scale(s,1)
        const arm=new Path2D()
        arm.moveTo(28,39); arm.quadraticCurveTo(handX-3,53,handX,handY)
        paint(arm,null,low,14); paint(arm,null,mid,10)
        oval(handX,handY,9,13,high,.5+reach*sin(13*t),low,2)
        c.restore()
      }
      // Light on the hood is painted from above-left, like the watercolor scenes.
      c.translate(0,3*nod-2*breath-2*wide); c.rotate(-.44*tilt+look*.049)
      const hood=oval(0,-9,68,63,blend(-13,-71,3,49,high,mid,low),0,ink+'75',2.6)
      paint(hood,texture)
      oval(-34,-53,15,4.7,'#fffde6a6',-.53); oval(-51,-40,3,3,'#ffffecb3')
      c.save(); c.translate(look*6,3*nod-up*3)
      const face=oval(0,1,58,47,blend(0,-42,0,49,'#ffde99','#fff2c3','#ffdfa6'))
      paint(face,texture)
      const clock=(t+who*1.76)%14.2
      const blink=Math.max(...[2.68,6.57,6.92,11.43].map(b=>pulse(clock,b-.088,b,b+.143)))
      const close=still()?0:clamp(Math.max(blink*(1-wide)*(1-jaw*.55),closed,who?hug*hold(t,5.32,5.69,6.55,7.09):0))
      for(const s of [-1,1]) {
        const ex=s*24+look*3.3,ey=3+2*(1-joy)-up*2.25
        glow(s*37,19,19,.83,peach); oval(s*37,18,11,6,'#fc8b8580')
        if(close>.72) {
          c.save(); c.translate(ex,ey); c.scale(1,joy>.4?1:-1)
          paint('M-9 2 Q0 -7 9 2',null,'#452739',4.3); c.restore()
        } else {
          c.save(); c.translate(ex,ey); c.scale(1+.17*wide,(1-.88*close)*(1+.20*wide))
          oval(0,0,10.3,12.1,blend(0,-13,0,12,'#291826','#43253a','#814225'))
          oval(-2.5+look*2,-4,3.9,3.8,'#fffdf2'); oval(3.5,4,1.7,1.7,'#fff1a9')
          c.restore()
        }
        c.save(); c.translate(ex,-17-8*wide-2*jaw+3*closed); c.scale(s,1); c.rotate((1-joy)*.54*(1-wide))
        paint('M-6 0 Q0 -4 7 -1',null,ink,3.4); c.restore()
      }
      c.save(); c.translate(look*2,20-jaw*1.6)
      mouth(joy,wide,jaw)
      c.restore(); c.restore()
      c.restore()
    }

    function droplet(x,y,u,impactX,impactY) {
      if(u<0 || u>1) return
      if(u<.42) {
        const p=clamp((u-.12)/.30), wet=ramp(u,0,.12)
        c.save(); c.translate(mix(x,impactX,p),mix(y,impactY,p*p)); c.scale(.72*wet,wet*(.84+p*.62))
        paint(bead,blend(-5,0,4,0,'#ffeeb28a','#aecdf26b','#fffacaca'),'#fff6d9bd',1.6)
        oval(-2,3,1.6,2.4,'#fffde2'); c.restore()
      } else {
        const p=(u-.42)/.58
        ring(impactX,impactY,6+122*pow(p,.73),2+18*p,.58*(1-p)**2,2.4)
        if(p>.10) ring(impactX,impactY,88*pow(p-.10,.76),13*(p-.1),.46*(1-p)**2,1.8)
        if(p<.28) for(const s of [-1,1]) {
          const f=p/.28
          oval(impactX+s*35*f,impactY-108*f*(1-f),2.9,3.8,'#fff4c9b3',s*f)
        }
      }
    }
    function air(t) {
      const end=art==='sky'||art==='garden'
      if(art==='alley') {
        glow(316,271,129,.12+.03*sin(t*1.7))
        glow(900,834,160,.18+.08*cos(4*t))
        droplet(953,356,(t/2.43+.21)%1,900,840)
        droplet(422,118,(t/3.24+.59)%1,401,865)
        if(!fairy?.active)flicker(1061,397,16+sin(2.4*t)*11,.71,.14)
      } else if(art==='moon'||art==='memory') {
        if(art==='moon') {
          glow(1238,103,181,.19+.04*sin(1.83*t))
          if(!fairy?.active&&mode!=='cover')flicker(575,305,19+12*sin(t*2),.85,.09)
          droplet(234,157,(t/3.2+.27)%1,204,915)
          droplet(1379,248,(t/4.5+.61)%1,1346,821)
        }
        const [mx,my]=art==='memory'?[238,655]:[820,841]
        glow(mx,my,267,.16+.07*sin(2.4*t))
        for(let j=0;j<10;j++) {
          const x=mx-115+seed(j+7)*256, y=my-46+seed(j+3)*133
          c.save(); c.translate(x+9*sin(.75*t+j),y+3*cos(t+j)); c.scale(1,.1)
          glow(0,0,10+23*seed(j),.72*pow((1+cos(2*t+j*4))*.5,3),opal); c.restore()
        }
      } else if(art==='map') {
        if(!fairy?.active)flicker(716,52,23+15*sin(2*t),.78,.23)
        glow(1030,744,77,.26+.18*sin(2.4*t))
      }
      if(end) {
        // A faint, slowly breathing fan of light in the reunion spread.
        c.save(); c.translate(810,500); c.rotate(.13*sin(.29*t))
        const beam=blend(0,0,0,-740,'#fff0a607','#ffecb915','#ffdad700')
        for(let i=0;i<12;i++) {
          c.rotate(.52); paint('M0 0 L-68 -746 L34 -746 Z',beam)
        }
        c.restore()
      }
      for(let i=0;i<(end?54:28);i++) {
        const x=W*seed(i+94)+28*sin(t*.66+i), y=H*seed(i+71)+31*cos(t*.55+i*4)
        if((art==='moon'&&x<670&&y>322&&y<670) || (art==='map'&&x>510&&x<1003&&y<590)) continue
        if(end && (x<446 && y>282 && y<626 || art==='sky'&&y<261&&mode!=='shine')) continue
        const a=pow((1+sin(t*(.95+seed(i))+i*4))*.5,2)
        if(i%4===0) flicker(x,y,4+8*a,.79*a,.13*sin(t+i),i%3===0)
        else glow(x,y,4+7*seed(i),.56*a,i%3===0?ice:honey)
      }
    }

    // Hairline reflections break into little patches as ripples cross the lantern.
    function reflection(x,y,size,light,t) {
      const plane=art==='memory'?698:art==='garden'?706:755
      const near=clamp((y+112*size-plane+310)/310)
      const strength=near*(.18+.82*light)
      const center=plane+Math.max(0,plane-y-94*size)*.66
      if(strength<.02) return
      c.save(); c.translate(x,center); c.scale(1,.3)
      glow(0,0,204*size,.41*strength)
      c.restore()
      for(let i=0;i<17;i++) {
        const drift=t*.96+seed(i+96)*5
        const px=x+30*size*sin(drift)+5*cos(t*2+i)
        const py=center+size*(8*i-27+3*cos(drift))
        c.save(); c.translate(px,py)
        c.scale(1,.07+.03*sin(t*2.6+i))
        glow(0,0,size*(36+23*sin(drift*2)),strength*(1-i/18)*.8,i%3?honey:opal)
        c.restore()
      }
    }
    // A low water crown buckles and breaks up into ballistic droplets.
    // Give every drop the same acceleration, and use the impact time to seed its ripple.
    function splash(t,x=430,y=696,size=1) {
      if(t<=0 || t>1.98) return
      c.save(); c.translate(x,y); c.scale(size,size)
      for(const lag of [0,.18,.37]) {
        const v=clamp((t-lag)/1.62)
        ring(0,0,350*pow(v,.74),85*v,.88*pow(1-v,2),4-2*v)
      }
      glow(0,0,144,.54*(1-ease(t/.7)),ice)
      if(t<.42) {
        const rise=pulse(t,0,.15,.42)
        c.save(); c.scale(.66+.8*ease(t/.44),rise)
        paint('M-87 0 Q-94 -41 -117 -69 Q-65 -9 -59 -38 Q-46 6 -34 -21 Q-23 17 -2 -12 Q23 16 29 -17 Q44 2 53 -46 Q72 -3 118 -62 Q98 -37 88 1 Q7 33 -87 0',
          blend(0,-65,0,17,'#fdf4c9eb','#bfe9ffaa','#6a9ef015'),'#c3efffbb',2.3)
        c.restore()
      }
      for(let i=0;i<25;i++) {
        const age=t-.09*seed(i+3)
        if(age<0) continue
        const vx=(i%2?1:-1)*(80+245*seed(i+53))
        const vy=252+489*seed(i+48), flight=vy/725, depth=48*seed(i+73)-24
        const dx=vx*Math.min(age,flight),dy=age*(725*age-vy)+depth
        if(age>=flight) {
          const p=clamp((age-flight)/.65)
          ring(dx,depth,40*p,11*p,.6*(1-p)**2,2)
          continue
        }
        c.save(); c.translate(dx,dy)
        c.rotate(Math.atan2(vx,vy-1450*age))
        const r=.42+.8*seed(i+64)
        c.scale(r,r*(.64+.51*abs(1-2*age/flight)))
        paint(bead,blend(-6,0,6,0,'#b7e0ff94','#7295e29a','#ffedbd'),'#d8f9ff',1.2)
        oval(2,3,2.1,2.1,'#fffad7')
        c.restore()
      }
      c.restore()
    }
    function storyCue(name,u,t) {
      if(name==='two') {
        c.save(); c.translate(874,831); c.rotate(-.25)
        c.globalAlpha=still()?1:hold(u,act.blink*.17,act.blink*.40,act.blink+.25,act.blink+.61)
        const blink=still()?1:1-hold(u-act.blink,-.16,-.04,.045,.17)
        for(const s of [-1,1]) {
          const x=s*24-4*blink*ramp(u,act.blink*.51,act.blink*.6)
          oval(x,0,9,2+10*blink,'#4b3644')
          if(blink>.4) oval(x-2,-4*blink,3.6,3.6*blink,'#fffce8')
        }
        c.restore()
        const p=clamp((u-act.blink)/.69)
        ring(873,843,p*112,p*21,.78*(1-p)**2)
      }
      if(name==='signal'||name==='promise') {
        const reply=name==='promise'
        for(const i of [0,1]) {
          if(still() && reply && i) continue
          const v=still() ? .8 : pulse(u-(i?act.second:act.first),-.18,0,.42)
          const [x,y]=reply?position(t):[1033+i*122,355+i*57]
          const cy=reply?y+62-gestures(t).lift:y
          glow(x,cy,reply?90:135,v*.85,i?ice:honey)
          glow(x,cy,reply?43:65,v,opal)
          flicker(x,cy,(reply?43:64)*v,v,.08,i===1)
          ring(x,cy,98*(1-v),98*(1-v),v*.7)
        }
      }
      if(name==='petals' && art==='garden') {
        for(const [i,[x,y]] of [[1274,739],[302,844],[99,637],[521,88]].entries()) {
          const v=ease((u-i*.42)/.67)*(1-ease((u-3.1)/1.21))
          glow(x,y,180,.66*v)
          flicker(x,y,39*v,v)
        }
      }
    }
    function position(t) {
      const drift=sin(t*1.59+.31*sin(t*1.07)), bob=9*cos(t*2.47+.59*sin(t*1.16))+4*sin(t*1.23)
      if(mode==='cover') return [1055+73*sin(t*.83)+15*drift,671+27*cos(t*1.57)+bob]
      if(mode==='map') return [1320+13*drift,471+bob]
      if(art==='fork') {
        const p=ramp(t,0,1.05)
        return [765+111*(1-p)+11*drift,361+157*(1-p)-38*sin(p*Math.PI)+bob]
      }
      if(mode==='reveal') {
        const p=clamp((t-.10)/.94), settle=ramp(t,1.04,2.24)
        return [mix(852,983,ease(p))+52*sin(Math.PI*ease(p))+11*drift*settle,
          871-416*p*(2-p)+88*settle+13*pulse(t,1.65,2.12,2.67)+settle*bob]
      }
      if(mode==='lost') return [983+11*drift,543+bob]
      if(mode==='shine') {
        const v=ramp(t,.43,4.88)
        return [768-222*sin(TAU*v)+drift*6,512+39*v-230*sin(Math.PI*v)+29*sin(v*TAU*2)+bob]
      }
      return [768+6*drift,512+bob]
    }
    function trail(t,duration,at,opacity=1) {
      for(let i=1;i<27;i++) {
        const f=i/27, u=t-duration*f
        if(u<0) continue
        const [x,y]=at(u), a=(1-f)*opacity
        const xx=x+61*f*sin(i*5.3), yy=y+57*f*cos(i*4.62)+59*f*f
        glow(xx,yy,20*a,a)
        if(i%3===0) flicker(xx,yy,10*a,a,i+t*2)
      }
    }
    function family(t) {
      for(const s of [-1,1]) {
        const v=ramp(t,2.07+.18*s,5.62+.14*s),cosy=ramp(t,5.06,6.19)
        if(v<=0) continue
        const [bx,by]=position(t)
        const x=768+s*mix(927,102,v)+(bx-768)*cosy
        const y=mix(718,508,v)-(s===1?159:-102)*sin(v*Math.PI)+(by-551)*cosy
        const squeeze=pulse(t,5.3,5.81,6.56)
        pip(x-s*8*squeeze,y+6*squeeze,.64+v*.19+.03*s,t,-s*(.33-.08*v+.13*squeeze),1,.9,s<0?1:2,cosy,-s*.9)
      }
    }
    function celebration(t) {
      if(t<3.2) return
      if(route==='garden'||art==='garden') {
        for(let i=1;i<=34;i++) {
          const f=((t-3.2)*(.11+.09*seed(i))+seed(i+58))%1
          const x=W*seed(i+26)+81*cos(4*f+i),y=-42+f*(H+84)
          if(x>540&&x<995&&y>354&&y<685) continue
          c.save(); c.translate(x,y); c.rotate(t*1.2+i)
          c.scale(sin(3*t+i)*1.2,.5+seed(i))
          c.globalAlpha=.83*ease(t-3.2)
          paint(petal,['#f8c6dd','#fff8cf','#d2bbff'][i%3]); c.restore()
        }
      } else {
        // Twin lights draw a heart upward, from the point to the notch.
        const k=ease((t-3.2)/3)
        for(let i=0;i<64*k;i++) {
          const v=i/64, theta=Math.PI*(1-v)
          const x=331*pow(sin(theta),3), y=471-19*(13*cos(theta)-5*cos(2*theta)-2*cos(3*theta)-cos(4*theta))
          const a=(.58+.34*cos(3*t+i))*(.38+.62*(1-ease((k-v)*2)))
          for(const s of [-1,1]) {
            const xx=768+s*x+4*sin(i+t), yy=y+5*cos(t+i)
            glow(xx,yy,10+16*a,a)
            if(i%4===0) flicker(xx,yy,7+10*a,a,.13)
          }
        }
      }
      if(t>5.8) {
        c.save(); c.translate(768,337+7*sin(t*2.25)); c.scale(2.1,2.1)
        c.globalAlpha=ease((t-5.8)/.78)
        glow(0,0,37,.58,opal); paint(heart,'#ff9785','#ffeed1',1.3); c.restore()
      }
    }
    function character(t) {
      if(mode==='reveal' && act.key==='hello' && !still()) t=act.sec
      const a=gestures(t)
      const [x,atY]=position(t),y=atY-a.lift
      const drawPip=(px,py,scale,lean,joy,light,gaze=0,fold=0,hug=0)=>{
        const direction=Math.max(-1,Math.min(1,gaze+a.look))
        pip(px,py,scale,t,lean+a.roll+direction*.044,clamp(joy+a.hope),clamp(light),0,hug,direction,fold,a)
      }
      if(mode==='cover') {
        trail(t,1.5,position,.6)
        reflection(x,y,.58,1,t)
        drawPip(x,y,.58,.13*cos(t*.83),1,.78+.2*cos(3*t),-.88)
      } else if(mode==='reveal'||mode==='lost') {
        if(mode==='reveal') {
          const v=ramp(t,.05,.96), calm=ramp(t,1.71,2.81)
          const light=.96-.62*calm
          reflection(x,y,v,light,t)
          trail(t,.7,position,.51*v*(1-calm))
          glow(853,854,136,.32*(1-calm))
          drawPip(x,y,.99*Math.sqrt(v),.05-.32*sin(Math.PI*v)+.18*sin(11*t)*pulse(t,.49,1.14,1.94),
            .54-.28*calm,light,-.22)
          splash(t-.104,852,849,.64)
        } else if(act.key==='splash') {
          // Aim for the crescent, accelerate into the surface, then lift off wet.
          const dt=act.u-act.impact
          const fly=clamp((act.u-.13)/Math.max(.12,act.impact-.13))
          const out=clamp((dt-.12)/1.12)
          const p=ease(fly)-ease(out)
          const xx=mix(x,430,p)
          const yy=dt<0?mix(y,665,fly*fly)-592*fly*(1-fly):
            mix(665,y,ease(out))+49*pulse(dt,0,.117,.37)-502*out*(1-out)
          const size=.98-.39*p
          const energy=.23+.58*sin(fly*Math.PI)+.25*sin(out*Math.PI)
          reflection(xx,yy,size,energy,t)
          c.save()
          if(abs(dt)<.42) {
            c.beginPath(); c.rect(0,0,W,697); c.clip()
          }
          drawPip(xx,yy,size,.07-.40*sin(fly*Math.PI)+.28*sin(out*Math.PI),
            .19+.49*sin(fly*Math.PI),energy,-.79,.61*hold(dt,-.13,.01,.09,.31))
          c.restore()
          splash(dt)
        } else {
          const fade=act.key==='lost'?1-ramp(act.u/act.duration,.42,.87):act.key==='mirror'?1:0
          const light=.10+.24*fade+.07*fade*cos(7*t)
          reflection(x,y,.98,light,t)
          drawPip(x,y,.98,.085,.045,light,-.62)
        }
      } else if(mode==='map') {
        drawPip(x,y,.66,.11,.48,.24,-.92)
      } else if(art==='fork') {
        drawPip(x,y,.69*(.36+.64*ramp(t,0,.71)),.11*sin(3*t),.46,.44)
      } else if(mode==='waiting') {
        if(art==='garden') reflection(x,y,1,charge,t)
        glow(x,y+50,140+180*charge,.59*charge)
        drawPip(x,y,1.1,-.04,.05+.91*charge,.09+.04*sin(4*t)+charge*.85)
      } else if(mode==='shine') {
        const k=ramp(t,.67,4.97),hug=ramp(t,4.99,6.35),light=mix(.12+.78*sparkAtStart,1,ramp(t,.26,.81))
        glow(x,y,220+130*light,.60*light)
        celebration(t); family(t)
        trail(t,1.15,position,light*(1-k))
        const bank=(position(t+.048)[0]-position(t-.048)[0])*.006
        drawPip(x,y,1.1-.41*k+.07*sin(k*Math.PI),bank,.2+light*.8,light,2.8*bank,ramp(t,4.58,5.55),hug)
      }
    }
    function sparks(ev,t) {
      for(let i=0;i<25;i++) {
        const angle=i*2.4+ev.start, u=clamp(t/(.58+seed(i)*.68))
        const d=(96+175*seed(i+31))*(u-.33*u*u)
        const x=ev.x+d*cos(angle),y=ev.y+d*sin(angle)+171*u*u-104*u
        if(i%3===1) flicker(x,y,17*(1-u),1-u,angle+u*3)
        else glow(x,y,(6+11*seed(i))*(1-u),1-u,i%3?honey:ice)
      }
      ring(ev.x,ev.y,106*ease(t/.7),106*ease(t/.7),.85*(1-clamp(t/.7)))
    }
    function guiding(t) {
      const {x,y,from}=hint
      const at=u=>{
        const v=ease(u/.91)
        return [mix(from[0],x,v),mix(from[1],y,v)+(y>H*.5?-1:1)*152*sin(v*Math.PI)]
      }
      const [xx,yy]=at(t),a=1-ease((t-3.1)/.66)
      trail(t,.63,at,1-ease(t-.87))
      const p=still()?0:(t%1)
      if(t<.91) flicker(xx,yy,26,1,t*3)
      if(t>.76) {
        const r=56+7*sin(TAU*p)
        c.save(); c.globalAlpha*=a*.75; oval(x,y,r,r,null,0,'#714073',10); c.restore()
        ring(x,y,r,r,a,5); ring(x,y,r+35*p,r+35*p,a*(1-p),2)
        flicker(x+.72*r,y-.72*r,21,a,.16)
      }
    }
    function draw(now) {
      const fixed=still()
      const t=fixed?7.25:Math.max(0,(now-epoch)/1000)
      charge=fixed?voice:mix(charge,voice,1-Math.exp(-Math.max(0,now-last)/(voice>charge?62:220)))
      c.setTransform(canvas.width/W,0,0,canvas.height/H,0,0)
      c.lineJoin=c.lineCap='round'; c.clearRect(0,0,W,H)
      act=performanceAt(cue,now,fixed)
      // Keep the last pose while the player considers a puzzle or the next line.
      // Only one-shot particles and phonation expire at the end of a performance.
      const staged=fairy?.plate(c,art)
      air(t)
      c.save()
      if(staged)fairy.draw(c,art,mode,t,act,cue?.rate||1,fixed)
      else window.drawLuna?.(c,art,mode,t,act.sec,act.key,act.amplitude)
      c.restore()
      character(t)
      if(cue && !act.expired) storyCue(act.key,act.u,t)
      effects=effects.filter(ev=>now-ev.start<(fixed?670:1280))
      effects.forEach(ev=>sparks(ev,fixed ? .22 : Math.max(0,(now-ev.start)/1000)))
      if(hint && now-hint.start>3780) hint=null
      if(hint) guiding(fixed?1.5:Math.max(0,(now-hint.start)/1000))
      view.drawImage(surface,0,0)
      last=now
    }
    function run() {
      if(!disposed && visible && !document.hidden && !frame) frame=requestAnimationFrame(tick)
    }
    function tick(now) {
      frame=0
      if(disposed || !visible || document.hidden) return
      if(now-last>=1000/60-1 || still()) draw(now)
      if(!still() || effects.length || hint || (cue && !act.expired)) run()
    }
    function resize() {
      // Keep thin facial strokes readable even on a narrow, low-DPR classroom screen.
      const width=Math.max(660,Math.min(1920,Math.round((canvas.clientWidth || W)*Math.min(devicePixelRatio||1,2))))
      if(width!==canvas.width || canvas.height!==Math.round(width*H/W)) {
        canvas.width=surface.width=width; canvas.height=surface.height=Math.round(width*H/W)
        view.globalCompositeOperation='copy'
      }
      draw(performance.now()); run()
    }
    const observer = new ResizeObserver(resize)
    observer.observe(canvas)
    const viewport = new IntersectionObserver(entries=>{
      visible=entries[entries.length-1].isIntersecting
      if(visible) run()
    })
    viewport.observe(canvas)
    reduced.addEventListener('change',run)
    document.addEventListener('visibilitychange',run)
    resize()
    return {
      ready:fairy?.ready,
      scene(nextArt,nextMode,nextRoute='') {
        if(art===nextArt && mode===nextMode && route===nextRoute) return
        if(art!==nextArt) effects=[]
        sparkAtStart=mode==='waiting'?charge:0
        hint=cue=null; voice=charge=0; art=nextArt; mode=nextMode; route=nextRoute
        epoch=performance.now(); draw(epoch); run()
      },
      cue(key,rate=1,offset=0) {
        const start=performance.now()-1000*offset/rate
        // Seeking through the movie can skip several lines in one second.
        // The closing promise should still be made in the family's embrace.
        if(mode==='reveal' && key==='hello') epoch=start
        if(mode==='reveal' && key==='pip') epoch=Math.min(epoch,start-2690)
        if(mode==='shine') {
          if(key==='shine') epoch=start
          const earliest={reunion:2.25,lights:5.68,petals:5.68,gift:6.65,promise:6.65}[key]
          if(earliest) epoch=Math.min(epoch,start-earliest*1000)
        }
        cue=key?{key,start,rate:Number(rate)>0?Number(rate):1}:null
        last=start-18
        run()
      },
      power(level) {
        if(mode!=='waiting') return
        voice=clamp(Number(level)||0)
        if(still() && abs(voice-charge)>.08) run()
      },
      burst(x,y) {
        hint=null
        effects.push({x:x*W,y:y*H,start:performance.now()})
        if(effects.length>4) effects.shift()
        run()
      },
      guide(x,y) {
        const start=performance.now()
        hint={x:x*W,y:y*H,start,from:mode==='quiet'?[W*.5,H*.5]:position((start-epoch)/1000)}
        run()
      },
      destroy() {
        disposed=true; cancelAnimationFrame(frame)
        fairy?.dispose()
        observer.disconnect(); viewport.disconnect()
        reduced.removeEventListener('change',run)
        document.removeEventListener('visibilitychange',run)
      }
    }
  }
})();

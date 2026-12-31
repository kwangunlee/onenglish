// Luna's acting layer. Landmarks are in the book's 1536 × 1024 drawing space.
// Each pose has its own perspective, paper colour and natural resting smile.
;(() => {
  'use strict'
  const {PI,sin,cos,max,min,pow} = Math
  const poses = {
    alley: {
      angle:-.309, phase:.54, eyes:[[1049,537.8,14.9,15,'#fdc7a4'],[1114.1,517.2,15,15.2,'#fec5a2']],
      smile:[1094.6,558.2,21.6,8.1,5.7,'#fdc7a3'], ink:'#211915',
      wings:[[1004,569,939,493,936,553],[1196,538,1302,405,1277,499]],
    },
    moon: {
      angle:.339, phase:1.05, eyes:[[536.1,486,22.7,23.2,'#fdd0b3'],[622.4,516.8,18.4,20.6,'#fdd0b3']],
      smile:[564.4,548.1,24.6,10.8,7.7,'#fed1b3'], ink:'#302621',
      wings:[[379,539,215,403,271,473],[392,525,326,298,364,361]],
    },
    map: {
      angle:-.011, phase:.29, eyes:[[620.1,329.6,35.7,35.6,'#fcd4b6'],[784.6,328.1,35.1,35.2,'#fcd4b6']],
      smile:[704.9,410.3,55.2,19.5,14.8,'#fcd3b5'], ink:'#302c29',
      wings:[[424,444,258,232,274,370],[962,451,1108,214,1091,337]],
    },
    garden: {
      angle:-.104, phase:3.16, eyes:[[348.6,463.1,12.6,13,'#fdc8a8'],[399.1,458.4,9.3,11.7,'#fdcbab']],
      smile:[374.5,488.1,13.7,7.1,4.9,'#fec7a6'], ink:'#31221d',
      star:[352,358], wings:[[257,509,155,442,204,468]],
    },
    sky: {
      angle:-.143, phase:3.55, eyes:[[318.6,461.2,11.7,12.2,'#fdc9a6'],[370.6,453.1,9.6,11.2,'#fecba8']],
      smile:[345.5,483.4,13.7,5,4.1,'#fec9a6'], ink:'#3b2e29',
      star:[314,354], wings:[[217,491,128,412,156,462]],
    }
  }
  const clamp=x=>max(0,min(1,x))
  const lerp=(a,b,u)=>a+(b-a)*u
  const ramp=(x,a,b)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u)}
  const beat=(x,a,top,release,b)=>ramp(x,a,top)*(1-ramp(x,release,b))
  const still=matchMedia('(prefers-reduced-motion: reduce)')

  // Small, feathered underpaint masks the ink on each plate before we draw
  // the articulated features. Generate the paper grain once, not per frame.
  const patches=new Map()
  function paintPatch(c,shade,w,h){
    if(!patches.has(shade)){
      const paper=document.createElement('canvas')
      paper.width=paper.height=128
      const ctx=paper.getContext('2d')
      ctx.fillStyle=shade;ctx.fillRect(0,0,128,128)
      const dots=ctx.getImageData(0,0,128,128)
      for(let j=0;j<dots.data.length;j+=4){
        const grain=sin(j*1.55+cos(j*.617)*23)*2.8+sin(j*.08)*.9
        for(let k=0;k<3;k++)dots.data[j+k]+=grain
      }
      ctx.putImageData(dots,0,0)
      ctx.globalCompositeOperation='destination-in'
      const g=ctx.createRadialGradient(64,64,45,64,64,64)
      g.addColorStop(0,'#fff');g.addColorStop(.18,'#fffffff9');g.addColorStop(1,'#fff0')
      ctx.fillStyle=g;ctx.fillRect(0,0,128,128)
      patches.set(shade,paper)
    }
    c.drawImage(patches.get(shade),-w,-h,2*w,2*h)
  }
  function dot(c,x,y,rx,ry,fill){
    c.beginPath();c.ellipse(x,y,rx,ry,0,0,PI*2);c.fillStyle=fill;c.fill()
  }
  function stroke(c,x0,y0,x1,y1,x2,y2,width,colour){
    c.beginPath();c.moveTo(x0,y0);c.quadraticCurveTo(x1,y1,x2,y2)
    c.strokeStyle=colour;c.lineWidth=width;c.stroke()
  }
  function eye(c,pose,index,act){
    const [x,y,rx,ry,shade]=pose.eyes[index]
    const {dx,dy,surprise,concern,joy,curious,blink}=act
    const d=index===0?-1:1
    c.save();c.translate(x,y);c.rotate(pose.angle)
    paintPatch(c,shade,rx*1.62,ry*1.62)
    // The iris moves first. The lids follow its gaze by a smaller amount.
    const sx=rx*(1+.075*surprise)
    const sy=ry*(1+.145*surprise-.085*joy-.018*concern)
    c.translate(dx*rx*.235,dy*ry*.24-ry*.05*surprise)
    c.save()
    c.beginPath();c.ellipse(0,0,sx,sy,0,0,PI*2);c.clip()
    const lid=ry*(.18-.49*joy)
    const up=lerp(-sy*1.35,lid,blink),down=lerp(sy*1.3,lid,blink)
    const bend=ry*(.39-.99*joy)*blink, arch=ry*2.1*blink*(1-blink)
    c.beginPath();c.moveTo(-sx,up)
    c.quadraticCurveTo(0,up+bend-arch,sx,up)
    c.lineTo(sx,down);c.quadraticCurveTo(0,down+bend+arch,-sx,down)
    c.closePath();c.clip()
    const g=c.createLinearGradient(0,-sy,0,sy)
    g.addColorStop(0,'#281e1b');g.addColorStop(.43,pose.ink);g.addColorStop(1,'#48322a')
    dot(c,0,0,sx,sy,g)
    dot(c,sx*(.266+.056*dx),sy*(-.34+.11*dy),sx*.35,sy*.347,'#fffcf7')
    dot(c,-sx*.374,sy*.435,sx*(.08+.045*surprise),sy*(.08+.045*surprise),'#ffe4adad')
    c.restore()
    if(blink>.65){
      c.save()
      c.globalAlpha*=ramp(blink,.65,.94)
      stroke(c,-rx*.87,lid,0,lid+bend,rx*.87,lid,ry*.27,pose.ink)
      c.restore()
    }
    const strength=clamp(.22+.59*surprise+.51*concern+.42*curious+(d===-1?.11:0)*curious)
    const lift=1.32+surprise*.32+concern*.16+curious*(d===-1?.29:.02)
    const tilt=(concern*.35+curious*.07)*d
    c.globalAlpha*=strength
    // Rotate the inner ends upwards to turn alarm into empathy.
    stroke(c,-rx*.44,ry*(-lift-tilt),0,ry*(-lift-.36-.09*surprise),
      rx*.50,ry*(-lift+tilt),ry*.13,'#6b4439')
    c.restore()
  }

  function mouth(c,pose,act,t){
    const [x,y,rise,bow,weight,shade]=pose.smile
    const {voice,round,surprise,concern,joy,curious}=act
    c.save();c.translate(x,y);c.rotate(pose.angle)
    // Natural smile centres are slightly lower than the line joining the corners.
    c.save()
    c.translate(0,bow*.48)
    paintPatch(c,shade,rise*1.85,bow+weight*1.43)
    c.restore()
    const oval=clamp(round*min(1,voice*1.45)+surprise)
    const w=rise*(1-.20*voice-.41*oval-.12*concern+.04*joy)
    const lift=clamp(.95+.15*joy-.92*concern-.81*oval-.50*voice-.15*curious)
    const curve=bow*lift
    const opening=max(.96*voice+.1*joy,.75*surprise)
    const depth=rise*(.68*opening+.34*oval)
    const top=depth*min(.57,.1+.45*oval+.20*concern)
    const bottom=depth-top
    const baseline=(bow-curve)*.60+voice*rise*.04
    c.translate(sin(t*1.56)*rise*.018,baseline)
    // For rounded vowels the lip corners turn in and rise. The tongue and
    // top of the mouth are visible only once the jaw has opened.
    if(opening>.018){
      const side=w*(1+.26*oval)
      const upper=curve-top
      const lower=curve+bottom+weight*.24
      c.save()
      c.beginPath();c.moveTo(-w,0)
      c.bezierCurveTo(-side*.82,upper*1.36,side*.82,upper*1.36,w,0)
      c.bezierCurveTo(side*.78,lower*1.36,-side*.78,lower*1.36,-w,0)
      c.closePath()
      const g=c.createLinearGradient(0,upper,0,lower)
      g.addColorStop(0,'#371b27');g.addColorStop(1,'#903b3c')
      c.fillStyle=g;c.fill()
      c.lineWidth=weight*.55;c.strokeStyle=pose.ink;c.stroke()
      c.clip()
      if(opening>.28){
        c.globalAlpha*=ramp(opening,.28,.6)
        dot(c,w*.08,lower+.03*depth,w*.66,depth*.42,'#ef8982')
      }
      c.restore()
    }
    const fade=1-ramp(opening,.03,.36)
    if(fade>0){
      c.globalAlpha*=fade
      stroke(c,-w,0,0,curve*2,w,0,weight,pose.ink)
    }
    c.restore()
  }

  function gesture(art,mode,key,t,s,voice){
    const take=window.storyActing?.[key]
    const len=take?.duration||3.5
    const u=clamp(s/len),b=take?.beats||{}
    let dx=art==='alley'?-.67:art==='map'?0:.68,dy=art==='moon'?.74:0
    let surprise=0,concern=0,joy=0,curious=0,round=0,accent=0
    const follow=(x,y,w)=>{dx=lerp(dx,x,w);dy=lerp(dy,y,w)}
    const lift=beat(s,.015,.17,len*.83,len+.34)
    if(key==='rain'){
      curious=.87*lift
      follow(.30,-.72,beat(u,.01,.1,.27,.39))
      follow(-.16,.91,beat(u,.47,.54,.72,.77))
    }else if(key==='empty'){
      const turn=ramp(u,.36,.49)
      surprise=.6*beat(u,.36,.45,.57,.83)
      curious=.6*turn
      follow(-.18,.93,turn)
    }else if(key==='two'){
      const second=b.gasp??1.69
      surprise=max(beat(s,.04,.18,.34,.60),.91*beat(s,second-.06,second+.105,second+.29,second+.72))
      curious=.76*lift
      // The lips close on the m between the two long oo sounds.
      voice*=1-.98*beat(s,.747,.811,.854,.923)
      round=max(beat(s,.06,.15,.735,.815),beat(s,.848,.94,1.09,1.24))
      // Look skyward briefly, then return to the moving reflection.
      follow(.64,-.94,beat(s,.24,.37,.78,.94))
      accent=.94*beat(s,second+.42,second+.49,second+.52,second+.64)
    }else if(key==='hello'){
      surprise=max(beat(s,.09,.22,.47,.86),.48*beat(u,.29,.33,.39,.52))
      round=max(beat(s,.08,.15,.52,.77),.75*beat(u,.79,.82,.844,.88))
      concern=.94*ramp(u,.53,.67)
      follow(.94,-.23,ramp(s,.2,.85))
      accent=beat(u,.59,.61,.619,.66)
    }else if(key==='pip'){
      concern=.81*(1-.66*u);follow(.94,-.22,1)
    }else if(key==='moon'){
      round=.69*beat(u,.24,.32,.45,.54)
    }else if(key==='remember'){
      follow(.99,-.08,beat(u,.03,.13,.46,.59));curious=.65*lift
    }else if(key==='way'){
      follow(.89,-.04,1)
      follow(-.72,.79,beat(u,.13,.19,.39,.46))
      follow(-.35,.85,beat(u,.39,.46,.62,.69))
      follow(.77,.80,ramp(u,.62,.69))
    }else if(key==='back'||key==='next'||key==='last'){
      follow(({back:.83,next:-.5,last:-.85})[key],.86,ramp(s,.19,.39))
    }else if(key==='signal'){
      surprise=.71*beat(u,.1,.19,.41,.71);joy=.7*lift;follow(1,-.61,lift)
    }else if(key==='dim'){
      concern=.9*lift;follow(.83,.32,lift)
    }else if(key==='call'||key==='brave'){
      joy=.6*lift
      follow(0,0,beat(u,.0,.12,.47,.57))
    }else if(key==='petals'||key==='lights'||key==='reunion'||key==='shine'){
      joy=.91*lift
      surprise=.54*beat(s,.05,.21,.46,.82)
      if(key==='shine')follow(.52,-.72,beat(u,.28,.58,.81,1))
      if(key==='reunion')accent=beat(s,.34,.45,.68,.8)
    }else if(key==='star'||key==='above')follow(.95,-.77,lift)
    else if(key==='bell')follow(.98,.59,lift)
    else if(key==='promise')joy=.8*lift

    // Follow the firefly after the words finish, through the gap before
    // Pip replies. Other poses relax instead of snapping back to centre.
    const end=ramp(s,len-.08,len+.48)
    if(mode==='reveal'){
      const up=ramp(t,.18,.86)
      follow(.91,-.20,key?end*up:up)
      concern=lerp(concern,.78*up,key?end:1)
    }else{
      follow(art==='alley'?-.67:art==='map'?0:.68,art==='moon'?.74:0,end)
      concern*=1-end
      curious*=1-end
    }
    // The eyes fix on a point for a while, then dart away together. The small
    // offsets are independent of the speech envelope so the gaze feels steady.
    const cycle=(t+(poses[art]?.phase??.22))%8.38
    dx+=.11*beat(cycle,.48,.56,1.70,1.79)-.12*beat(cycle,4.55,4.62,6.47,6.55)
    dy+=.094*beat(cycle,3.39,3.48,4.46,4.54)
    const blink=max(beat(cycle,2.13,2.22,2.255,2.4),beat(cycle,6.15,6.235,6.26,6.39))
    // Keep her eyes on the reflection until the gasp, even during slow replay.
    const idle=key==='two'?ramp(s,2.8,3.2):key==='hello'?ramp(u,.82,.9):1
    const shut=max(accent,blink*idle*(1-ramp(surprise,.04,.44)))
    return {dx,dy,surprise,concern,joy,curious,voice,round,blink:shut}
  }

  function shimmer(c,pose,t,act){
    c.save()
    const glow=.5+.5*cos(t*2.6)
    if(pose.star){
      const [x,y]=pose.star,r=60+glow*16
      const g=c.createRadialGradient(x,y,2,x,y,r)
      g.addColorStop(0,'#fffec7a0');g.addColorStop(1,'#ffc04200')
      c.globalAlpha=.35+glow*.48
      dot(c,x,y,r,r,g)
    }
    // Veins catch moving light as they fan out from the wing joint.
    c.globalAlpha=.18
    for(const [i,[x,y,ex,ey,cx,cy]] of pose.wings.entries()){
      const f=(t*.51+.18*i)%1
      const g=c.createLinearGradient(x,y,ex,ey)
      g.addColorStop(0,'#ffeedd00')
      g.addColorStop(f,'#fff4dd')
      g.addColorStop(1,'#e1cbff00')
      c.globalAlpha=.11*pow(sin(f*PI),2)+.13*act.surprise
      stroke(c,x,y,cx,cy,ex,ey,3,g)
    }
    c.restore()
  }

  window.lunaExpression=(art,mode,t,elapsed,key,amplitude)=>{
    const levels=window.storyActing?.[key]?.levels
    const i=Math.round((elapsed||0)*30)
    const sound=levels ? .5*amplitude+.18*(levels[i-1]||0)+.22*(levels[i+1]||0)+.10*(levels[i+2]||0) : amplitude
    const voice=window.storyLines?.[key]?.[0]==='Luna'?clamp(sound||0):0
    return gesture(art,mode,key,t,elapsed||0,voice)
  }
  window.drawLuna=(c,art,mode,t,elapsed,key,amplitude)=>{
    const pose=poses[art]
    if(!pose||still.matches||mode==='cover')return
    const act=window.lunaExpression(art,mode,t,elapsed,key,amplitude)
    c.save();c.lineCap='round';c.lineJoin='round'
    shimmer(c,pose,t,act)
    eye(c,pose,0,act)
    eye(c,pose,1,act)
    mouth(c,pose,act,t)
    c.restore()
  }
})()

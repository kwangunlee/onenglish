// Facial rig, in the head's coordinates. Eye rotation is independent of the head.
function drawFace(c,p,o){
  const {eyesY:y=0,gap=58,eye:r=26,lipY=52,lip=29,lashes=false,blue=false}=o
  const ink=blue?'#122342':'#452537'
  const ellipse=(x,y,w,h,color)=>{
    c.fillStyle=color
    c.beginPath()
    c.ellipse(x,y,w,h,0,0,Math.PI*2)
    c.fill()
  }
  const stops=(g,...colors)=>{
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v))
    return g
  }
  function arc(x1,y1,x2,y2,x3,y3,color,size){
    c.beginPath()
    c.moveTo(x1,y1)
    c.quadraticCurveTo(x2,y2,x3,y3)
    c.lineWidth=size
    c.lineCap='round'
    c.strokeStyle=color
    c.stroke()
  }
  c.save()
  c.translate(p.turn*7,0)
  for(const side of [-1,1]){
    const x=gap*side
    if(o.blush){
      const rose=stops(c.createRadialGradient(x*1.34,y+31,0,x*1.34,y+31,r*1.47),'#ff537780','#ff758d5a','#ff6d8100')
      ellipse(x*1.34,y+31,r*1.5,r*1.3,rose)
    }
    c.save()
    c.translate(x,y)
    const lift=p.talk*.08+p.think*(side===1?.2:0)+p.listen*.11+.08*p.happy
    const opening=Math.min(1,1-Math.max(p.blink,side<0?p.wink:0))
    if(o.brows!==false){
      c.save()
      c.translate(0,-r*(1.48+lift))
      c.scale(side,1)
      c.rotate(.11+p.think*.13)
      const brow=o.purple?'#98627e':'#8c4a28'
      arc(-.55*r,0,-r*.03,-r*.4,.57*r,0,brow,5.8)
      arc(-.54*r,-1,-.03*r,-r*.42,.56*r,-1,'#fbb47150',1.7)
      c.restore()
    }
    if(opening<.14){
      arc(-r*.83,0,0,-.47*r,.83*r,0,ink,5)
    }else{
      c.save()
      c.translate(0,(1-opening)*r*.09)
      c.scale(1,opening*(1+.042*p.listen-.065*p.happy))
      const sclera=stops(c.createLinearGradient(0,-r,0,r),'#b797ab','#fff9fd','#ffece4')
      ellipse(0,0,r*1.06,r*1.11,blue?'#1e478474':'#91313535')
      ellipse(0,1,r,r*1.035,blue?'#182440':sclera)
      c.save()
      c.beginPath()
      c.ellipse(0,1,r,r*1.035,0,0,Math.PI*2)
      c.clip()
      const gx=(-side*.115+p.gazeX*.25)*r,gy=(.065+p.gazeY*.2)*r
      const size=(blue?.995:.86)*r
      c.translate(gx,gy)
      const iris=stops(c.createLinearGradient(0,-size,0,size),'#130f21',blue?'#1b253c':'#492635',o.purple?'#995986':'#a05c31')
      ellipse(0,0,size,size*1.08,iris)
      ellipse(0,-size*.1,size*.77,size*.84,'#1e1423')
      const reflection=stops(c.createLinearGradient(0,-size,0,size*.25),'#dae4ff7a','#cfcaff26','#97a9ff00')
      ellipse(0,-size*.33,size*.94,size*.72,reflection)
      arc(-.51*size,.78*size,0,size,.43*size,.82*size,'#ffdd8d85',1.5)
      ellipse(.32*size,-.46*size,.27*size,.27*size,'#fffdfc')
      ellipse(-.39*size,.38*size,.098*size,.098*size,'#ffe7dbd9')
      c.restore()
      if(!blue){
        c.beginPath()
        c.ellipse(0,0,r*1.01,r*1.03,0,Math.PI*1.035,Math.PI*1.966)
        c.strokeStyle=ink
        c.lineWidth=4.6
        c.stroke()
        if(lashes){
          c.scale(side,1)
          arc(r*.77,-r*.65,r*.96,-r*.63,r*1.07,-.89*r,ink,3.55)
          arc(r*.94,-r*.35,r*1.09,-r*.34,r*1.24,-.53*r,ink,3.45)
        }
      }
      c.restore()
    }
    c.restore()
  }

  // The energy drives jaw opening; the frequency balance changes the lip width.
  c.translate(0,lipY)
  const a=Math.min(1,p.talk)
  const round=p.round*a
  const w=lip*(.87+.11*p.happy+.12*a-.42*round)
  const rise=lip*(.35-.24*a+.065*p.happy)
  const h=lip*(.085+.9*a+.13*p.happy)
  c.beginPath()
  c.moveTo(-w,0)
  c.bezierCurveTo(-w*.89,-1,0,rise*1.38,w,0)
  c.bezierCurveTo(w*.87,rise+h*1.2,-w*.77,rise+h*1.23,-w,0)
  c.closePath()
  c.fillStyle=stops(c.createLinearGradient(0,0,0,h+rise),blue?'#1a1137':'#631528','#ac3141')
  c.fill()
  c.lineJoin='round'
  c.strokeStyle=blue?'#125bc2':'#862639'
  c.lineWidth=blue?5.4:2.9
  c.stroke()
  c.clip()
  if(a>.08){
    ellipse(0,h*.95+rise*.81,w*.74,h*.42,stops(c.createLinearGradient(0,h*.45,0,h),'#d94262','#ff8091'))
    if(a>.28 && round<.4){
      arc(-w*.79,1,w*.03,rise*1.7,w*.79,1,'#fff7e9',Math.min(a*10,7))
    }
  }
  c.restore()
}

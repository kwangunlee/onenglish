// Viewer-space coordinates, 100 pixels per unit. The same targets drive the
// articulated WebGL figure and the painted Canvas fallback.
function lunaActs() {
  const tau = Math.PI * 2
  const sin = u => Math.sin(u * tau), cos = u => Math.cos(u * tau)
  const smooth = t => t <= 0 ? 0 : t >= 1 ? 1 : t*t*(3-2*t)
  const step = (u, a, b) => smooth((u-a)/(b-a))
  const beat = (u, at, width) => smooth(1-Math.abs(u-at)/width)
  const act = (id,label,detail,tags,duration,pose) => ({id:'luna'+id,label,detail,tags,duration,pose})
  // Positive X is away from the body. Positive wrist rotation turns the
  // fingertips towards the nose. 'free' uncurls individual fingers.
  function hand(s,x,y,roll=0,curl=.16,z=.96,free=0,size=1) {
    const k = s<0?'lh':'rh'
    return {[k]:1,[k+'X']:s*x,[k+'Y']:y,[k+'Z']:z,[k+'R']:s*roll,
            [k+'C']:curl,[k+'F']:free,[k+'S']:size}
  }
  const pair = (...args) => ({...hand(-1,...args),...hand(1,...args)})
  const prop = (name,x,y,r=1,spin=0) => ({[name]:r,[name+'X']:r*x,[name+'Y']:r*y,[name+'R']:r*spin})
  return [
    act('Curtsey','드레스 인사','치맛자락을 양손으로 살짝 들어 올리고 고개를 숙여 인사해요.',
      'start normal repeat',2.45,(u,s)=>{
        const dip=beat(u,.51,.34)
        return {...pair(.88+.13*dip,-1.87+.15*dip,.78,.81,.66),
          rise:-.22*dip,skirt:.28+.57*dip,nod:.96*dip,tilt:s*.096*dip,
          pitch:.15*dip,blink:beat(u,.54,.13),happy:.55,wing:.32*dip}
      }),
    act('Hello','살랑살랑 손인사','한 손을 귀 옆까지 올리고 손목과 손가락을 차례로 흔들어요.',
      'start tap normal',2.18,(u,s)=>({
        ...hand(s,1.55+.084*sin(u*3),-.59+.08*sin(u*2),.04+.53*sin(3*u),.08,.96),
        fingerRipple:sin(u*4),tilt:.105*s,lean:-.06*s,happy:.74,wing:.17*sin(u*2)
      })),
    act('Takeoff','반짝 이륙','몸을 낮췄다가 양팔을 펴고 날갯짓으로 두둥실 떠올라요.',
      'start travel magic surprise success',2.78,(u,s)=>{
        const lift=step(u,.22,.48)-step(u,.69,.91)
        return {...pair(1.16+.54*lift,-1.78+.59*lift,-1.98+.43*lift,.13,.54),
          rise:.27*lift-.14*beat(u,.19,.12),wing:.55*sin(u*6),spread:.36*lift,
          skirt:.6*lift,lean:.08*s*sin(u),pitch:-.15*lift,gazeY:-.62*lift,happy:.81}
      }),
    act('Cast','별빛 마법봉','빛나는 별 마법봉으로 공중에 작은 8자를 그려요.',
      'start tap magic play',2.76,(u,s)=>{
        const x=1.51+.2*sin(u*2), y=-.95+.32*sin(u*4), angle=.43*cos(u*2)
        return {...hand(s,x,y,angle,.9,1.1),...prop('wand',s*x,y+.05,1,s*angle),
          tilt:-s*.12*sin(2*u),gazeX:s*.67,gazeY:-.32*sin(u*4),wing:.28*sin(u*3),happy:.56}
      }),
    act('Promise','마음에 손을 톡','두 손을 가슴에 포개고 별 펜던트가 뛸 때마다 고개를 끄덕여요.',
      'comfort love normal listen',2.47,(u,s)=>{
        const pulse=beat(u,.36,.115)+.8*beat(u,.63,.115)
        return {...hand(s,.24,-1.43+.07*pulse,1.14,.25,.99),...hand(-s,.24,-1.52+.07*pulse,1.4,.28,.76),
          gem:pulse,nod:.62*pulse,tilt:s*.11,blink:beat(u,.48,.18),happy:.24,fold:.25}
      }),
    act('Kiss','하트 손키스','손끝을 입술 가까이 가져갔다가 손바닥을 펴며 하트를 날려요.',
      'love tap',2.5,(u,s)=>{
        const blow=step(u,.31,.63), drift=step(u,.42,.9)
        return {...hand(s,.29+1.08*blow,-.7-.28*blow,.66-1.86*blow,.11,1.42),
          ...prop('heart',s*(.32+1.48*blow+.12*drift),-.42+.81*drift,step(u,.34,.57),s*.19*sin(u*2)),
          wink:beat(u,.37,.19),tilt:s*.14, happy:.67,gazeX:s*.44*drift,wing:.23*blow}
      }),
    act('Hug','따뜻한 포옹','두 팔을 벌렸다가 반대편 어깨를 감싸고 가만히 토닥여요.',
      'comfort love',2.96,(u,s)=>{
        const hug=step(u,.2,.49)
        return {...hand(1,1.42-1.94*hug,-1.28+.085*beat(u,.7,.1),-1.13-.61*hug,.3,.86),
          ...hand(-1,1.42-1.94*hug,-1.28-.21*hug,-1.13-.33*hug,.3,.6),
          tilt:s*.18*hug,lean:.045*s*sin(u),blink:beat(u,.59,.24),fold:.64*hug,happy:.38}
      }),
    act('Bunny','토끼를 꼬옥','작은 토끼 인형을 안고 양옆으로 부드럽게 흔들어 달래요.',
      'pets love comfort',3.15,(u,s)=>{
        const x=.24*s*sin(u*1.6),y=-1.47+.08*cos(u*3.2)
        return {...hand(1,.4+x,y-.28,1,.3,1.44),...hand(-1,.4-x,y-.28,1,.3,1.44),
          ...prop('bunny',x,y,1,-x*.63),tilt:-x*.72,gazeY:.64,pitch:.11,
          gazeX:x*1.32,blink:beat(u,.52,.15),fold:.34,happy:.44}
      }),
    act('Ear','귀를 쫑긋','한쪽 귀를 손으로 감싸고 고개를 기울여 소리를 기다려요.',
      'listen ask repeat',2.25,(u,s)=>({
        ...hand(s,1.43,-.34+.045*sin(u*2),-.19,.47,.69),tilt:s*.18,yaw:-s*.17,
        lean:.1*s,nod:.23*beat(u,.65,.2),gazeX:-s*.34,fold:.34,ear:s*.26
      })),
    act('Count','하나 둘 셋','쥔 손에서 손가락을 하나씩 펴며 세 번 박자를 짚어요.',
      'study repeat ask',2.83,(u,s)=>{
        const n=step(u,.15,.25)+step(u,.39,.49)+step(u,.63,.73)
        const beat3=sin((u-.1)/.24)
        return {...hand(s,1.38,-.78+.084*beat3,.08,1,1.12,n,1.32),
          nod:.18+.18*beat3,gazeX:.68*s,gazeY:.49,tilt:.08*s,happy:.5}
      }),
    act('Idea','번쩍 떠오른 생각','턱에 댔던 검지를 치켜세우면 손끝에서 별이 톡 튀어 올라요.',
      'think study ask magic',2.31,(u,s)=>{
        const lift=step(u,.29,.55)
        return {...hand(s,.37+1.01*lift,-.92+.42*lift,.59-.65*lift,.96,1.31,1),
          ...prop('spark',1.4*s,.17+.24*beat(u,.64,.22),.77*step(u,.48,.61),u*3),
          gazeX:s*(lift-.32),gazeY:.58-.77*lift,tilt:s*.17*(1-lift),happy:.7*lift}
      }),
    act('Peek','까꿍','두 손으로 눈을 잠깐 가리고 양옆으로 활짝 열어 까꿍 인사를 해요.',
      'tap play surprise',2.47,(u,s)=>{
        const open=step(u,.42,.61)
        return {...pair(.54+1.08*open,.13-.78*open,.04-.49*open,.04,1.46,0,1.28-.23*open),
          blink:1-open,tilt:s*.14*open,wing:.42*open,bounce:.73*beat(u,.64,.2),happy:.94*open}
      }),
    act('Applause','짝짝짝','가슴 앞에서 두 손뼉을 세 번 치며 신나게 몸을 들썩여요.',
      'success music sport',2.43,u=>{
        const clap=beat(u,.26,.145)+beat(u,.5,.145)+beat(u,.74,.145)
        return {...pair(.87-.71*clap,-1.44+.13*clap,.5-.34*clap,.11,1.03),
          palms:.86,wing:.25*clap,nod:.36*clap,bounce:.48*(1-clap),happy:.94}
      }),
    act('Conductor','작은 지휘자','별 지휘봉으로 세 박자를 그리고 다른 손으로 다음 박자를 받아요.',
      'music play',3.1,(u,s)=>{
        const t=u*2.8, x=1.24+.31*sin(t), y=-1.17+.24*cos(t*2)
        return {...hand(s,x,y,-.27+.38*sin(t),.88,1),
          ...hand(-s,1.22,-1.32+.38*cos(t-.18),-.85,.11,.87),
          ...prop('wand',s*x,y+.07,.84,s*(-.18+.54*sin(t))),nod:.38*(1-cos(t)),tilt:.12*sin(t),happy:.52}
      }),
    act('Catch','별 주고받기','한 손에서 반대 손으로 별을 던지고 눈으로 궤적을 따라가요.',
      'sport play success magic',2.87,(u,s)=>{
        const toss=step(u,.24,.76), x=1.31*(1-2*toss)
        return {...hand(s,1.14,-1.4+.32*beat(u,.27,.17),-1.27,.2,1.16),
          ...hand(-s,1.14,-1.4+.34*beat(u,.69,.17),-1.27,.2,1.16),
          ...prop('spark',x*s,-1.03+.48*sin(toss/2),1,toss*5),
          gazeX:x*s*.59,gazeY:.4+.25*cos(toss),yaw:x*s*.18,tilt:x*s*.07,happy:.74}
      }),
    act('Read','별빛 그림책','펼친 그림책을 눈으로 따라 읽다가 한 장을 넘겨요.',
      'study think repeat',3.25,u=>{
        const page=step(u,.41,.64),y=-1.54+.12*sin(u*.5)
        return {...pair(.66,y-.17,.44,.48,1.33),...prop('book',0,y),
          page,pitch:.16,gazeY:.83,gazeX:.52*(step(u,.18,.41)+step(u,.64,.84)-page-.5),nod:.29*beat(u,.49,.14)}
      }),
    act('Scout','멀리 내다보기','햇빛을 손으로 가리고 양옆을 번갈아 살펴봐요.',
      'sun travel ask',2.75,(u,s)=>{
        const look=s*cos(u*1.36)
        return {...hand(s,.92+.11*look*s,.74+.065*sin(u),1.34,.08,1.32,0,1.13),
          yaw:.32*look,gazeX:.87*look,gazeY:-.28,lean:.079*look,tilt:.085*look,wing:.23*cos(u*2)}
      }),
    act('Snow','손바닥 위의 눈','빙글빙글 내려오는 눈송이를 손에 받아 사라질 때까지 지켜봐요.',
      'snow magic surprise',3.14,(u,s)=>{
        const drop=step(u,.13,.66),x=1.52+.23*sin(drop*1.5)
        return {...hand(s,1.25,-1.01-.12*beat(u,.67,.11),-1.25,.12,1.06),
          ...prop('snow',x*s,1.54-2.21*drop-.09*beat(u,.67,.11),1-step(u,.73,.92),drop*4),
          pitch:.28*drop-.16,gazeY:1.22*drop-.65,gazeX:.71*s,tilt:s*.093,happy:.48*drop}
      }),
    act('Rain','우산 나눠 쓰기','한 손에 쥔 우산을 옆으로 기울이고 다른 손으로 빗방울을 받아요.',
      'rain travel',2.91,(u,s)=>{
        const turn=step(u,.26,.6),x=1.36+.13*turn
        return {...hand(s,x,-.68,-.17,.98,1.12),...prop('umbrella',s*x,-.65,1,s*(.14-.32*turn)),
          ...hand(-s,1.24,-1.47+.37*turn+.11*sin(u*2.4),-1.25,.23,.96),
          gazeX:s*(.55-1.24*turn),gazeY:turn-.42,tilt:-.12*s*turn,fold:.35,happy:.5}
      }),
    act('Flower','꽃향기 맡기','손에 쥔 꽃봉오리가 피어나면 코 가까이 가져가 눈을 감고 향기를 맡아요.',
      'flowers love normal',3.03,(u,s)=>{
        const near=step(u,.29,.56)-step(u,.69,.87), x=1.34-1.04*near,y=-1.39+.59*near
        return {...hand(s,x,y,.34,.9,1.37),...prop('bloom',s*x,y,1,s*.12),
          bloomOpen:step(u,.14,.36),gazeX:s*.72*(1-near),gazeY:.42,blink:near,tilt:s*.1,
          rise:.081*near,spread:.34*near,happy:.55*near}
      }),
    act('Berry','딸기 한입','딸기를 입까지 가져가 한입 베어 먹고 볼 옆에 손을 대요.',
      'food play',2.55,(u,s)=>{
        const taste=step(u,.2,.46),bite=step(u,.45,.56),cheek=step(u,.54,.75)
        return {...hand(s,1.31-1.09*taste+.57*cheek,-1.15+.54*taste-.02*cheek,.61,.74-.57*cheek,1.4),
          ...prop('berry',s*(1.24-1.16*taste),-.86+.61*taste,1-bite,s*.31),
          gazeX:s*.64*(1-taste),gazeY:.43*(1-bite),blink:beat(u,.51,.17),happy:cheek,
          nod:.34*cheek*(1+sin(u*5)),tilt:-s*.16*cheek}
      }),
    act('Ballet','달빛 왈츠','양팔을 대각선으로 길게 뻗고 치마를 살랑이며 왈츠를 춰요.',
      'music play',3.24,(u,s)=>{
        const line=s*sin(u*1.75), arc=s*cos(u*1.75)
        return {...hand(1,1.45+.12*arc,-.94+.82*line,-1.31+.94*line,.08,.8),
          ...hand(-1,1.45-.12*arc,-.94-.82*line,-1.31-.94*line,.08,.8),
          lean:.11*line,tilt:-.21*line,yaw:.37*arc,skirt:.95*Math.abs(arc),
          sway:.25*arc,rise:.19*line*line,wing:.39*line,blink:beat(u,.44,.16),happy:.66}
      }),
    act('Sprint','요정 달리기','날개를 뒤로 접고 양팔을 힘껏 번갈아 휘저으며 달려요.',
      'race sport travel',2.53,(u,s)=>{
        const run=sin(u*3.5)*s
        return {...hand(1,.8+.19*run,-1.23+.57*run,.35+.55*run,.92,.74+.37*run),
          ...hand(-1,.8-.19*run,-1.23-.57*run,.35-.55*run,.92,.74-.37*run),
          pitch:.16,lean:.098*run,yaw:.18*run,tilt:-.11*run,fold:.88,wing:.14*sin(u*7),
          skirt:.36,rise:.136*run*run-.048,happy:.78}
      }),
    act('Victory','만세 두 번','한쪽 주먹을 치켜들고 곧이어 두 손을 활짝 펴서 만세를 불러요.',
      'success sport race',2.4,(u,s)=>{
        const first=beat(u,.28,.22),both=step(u,.46,.64)
        return {...hand(s,1.02+.37*first+.54*both,-1.38+.95*(first+both),-.27,.95-.88*both,1),
          ...hand(-s,1.02+.54*both,-1.38+.95*both,-.27,.95-.88*both,1),
          wing:.38*both,spread:.34*both,tilt:-.13*s*first,lean:.084*s*first,
          bounce:.81*first+beat(u,.65,.17),happy:1}
      }),
    act('Nap','꿈나라로','두 손을 모아 한쪽 뺨을 기대고 눈을 감아 잠시 쉬어요.',
      'idle comfort',3.22,(u,s)=>({
        ...hand(s,.95,-.69,.62,.13,1.16),...hand(-s,-.79,-.75,-.68,.11,1.36),
        tilt:s*.29,lean:s*.069,nod:.36+.18*sin(u*1.5),blink:step(u,.17,.32)-step(u,.73,.86),
        fold:.77,wing:.08*sin(u),happy:.16
      })),
    act('Wonder','곰곰이 생각','턱에 검지를 댄 채 눈동자를 위로 굴리고 고개를 갸웃해요.',
      'think ask listen study',2.53,(u,s)=>({
        ...hand(s,.25,-.97+.044*cos(u*2),.33,.9,1.11,1),
        gazeX:s*.62*cos(u),gazeY:-.62,tilt:.18*s*sin(u),yaw:.13*s*cos(u),fold:.18
      })),
    act('Breathe','날개로 심호흡','두 손을 배 앞에 모았다 천천히 펼치며 날개로 깊게 숨을 쉬어요.',
      'idle comfort listen',3.3,u=>{
        const inhale=step(u,.11,.44)-step(u,.49,.88)
        return {...pair(.43+.67*inhale,-1.74+.43*inhale,1.55+.97*inhale,.15,1),
          fold:.78*(1-inhale),spread:.49*inhale,rise:.12*inhale,pitch:-.12*inhale,
          blink:beat(u,.55,.18),happy:.26}
      }),
    act('Ribbon','머리끈 고치기','한쪽 머리끈을 살짝 당겼다가 놓으면 갈래머리가 통통 튀어요.',
      'idle normal tap',2.52,(u,s)=>{
        const pull=beat(u,.43,.27),spring=beat(u,.66,.14)-.51*beat(u,.79,.11)
        return {...hand(s,1.48+.28*pull,.01-.27*pull,.31,.52+.4*pull,.72),
          ear:s*(.49*pull-.43*spring),tilt:-s*.128*pull,gazeX:s*.54,gazeY:-.2,
          blink:beat(u,.62,.112),happy:.35+.32*spring}
      }),
    act('Choice','어느 쪽일까','손바닥을 저울처럼 번갈아 들어 올리며 이쪽과 저쪽을 비교해요.',
      'ask surprise repeat',2.85,(u,s)=>{
        const weigh=sin((u-.085)*1.55)*s
        return {...hand(1,1.21,-1.17+.33*weigh,-1.34,.11,1.03),
          ...hand(-1,1.21,-1.17-.33*weigh,-1.34,.11,1.03),
          tilt:.17*weigh,gazeX:.83*weigh,yaw:.192*weigh,gazeY:.48,wing:-.21*weigh}
      }),
    act('HighFive','하이파이브','손을 뒤로 당겼다가 앞으로 크게 내밀고 손바닥이 닿는 순간 윙크해요.',
      'success tap play sport',2.07,(u,s)=>{
        const hit=step(u,.28,.48)-step(u,.61,.81),recoil=beat(u,.55,.084)
        return {...hand(s,1.52-.41*hit,-1.11+.54*hit,-.33+.22*hit,.09,.59+1.06*hit,0,1+.62*hit),
          lean:s*(.11*hit-.086*recoil),tilt:-.135*s*hit,wink:beat(u,.5,.16),
          wing:.54*recoil,spread:.24*hit,happy:.88,bounce:.34*hit}
      })
  ]
}

// Per-frame targets are gain-weighted by performanceMixer. Interpolate the
// wrist from its existing conversational animation. Solve a bent elbow in
// the plane of the shoulder and wrist, with an outward/downward pole.
function lunaLimb(p,s){
  const a=p.act||{},k=s<0?'lh':'rh',weight=a[k]||0,w=Math.min(1,weight)
  const greet=s<0?p.wave:0,cast=s>0?p.flourish:0
  const lift=Math.min(1,greet+cast+p.cheer*.93),tuck=p.shy+(s<0?0:.83*p.curious+.47*p.think)
  const read=(suffix,rest=0)=>rest*(1-w)+(weight?w*a[k+suffix]/weight:0)
  const x=read('X',s*(.852+.84*lift-.584*tuck+.056*p.breath))
  const y=read('Y',-2.072+1.13*lift+1.01*tuck+Math.sin(p.t*8)*.047*lift)
  const z=read('Z',.38+.35*lift+.53*tuck)
  const rest=s*(2.91*(1-lift-Math.min(1,tuck))+(s<0?.29:-.14)*lift+.34*tuck)+greet*.47*Math.sin(11*p.t)
  // Bend outward during the lift so the hands clear the sides of the face.
  const roll=read('R',rest)
  let ex=s*(.815+.35*lift+.08*tuck),ey=-1.73+.32*lift+.087*tuck,ez=.19+.11*lift+.25*tuck
  if(w){
    const dx=x-.54*s,dy=y+1.235,dz=z-.04
    const d2=Math.max(.001,dx*dx+dy*dy+dz*dz),dot=(s*.78*dx-dy)/d2
    const bx=s*.78-dot*dx,by=-1-dot*dy,bz=-dot*dz
    const bend=Math.sqrt(Math.max(.034,.72*.72-d2*.25))/Math.max(.1,Math.hypot(bx,by,bz))
    ex+=w*(.54*s+.5*dx+bend*bx-ex)
    ey+=w*(-1.235+.5*dy+bend*by-ey)
    ez+=w*(.04+.5*dz+bend*bz-ez)
  }
  const curl=read('C'),free=read('F')
  const fingers=[0,1,2,3].map(j=>{
    const index=s>0?j:3-j
    const bend=curl*Math.max(0,Math.min(1,1+index-free))
    return {
      angle:(1.5-j)*((1-w)*(.06+.3*lift)+w*(.21-.15*bend)),
      bend:(1-w)*(.44*(1-lift)+tuck*.15)-1.46*bend+.28*(a.fingerRipple||0)*w*Math.sin(.9+j)
    }
  })
  return {x,y,z,ex,ey,ez,roll,fingers,size:read('S',1),
    yaw:s*((1-w)*(.68*(1-lift)-.18*tuck)+(a.palms||0))}
}

function lunaObject(p,name){
  const a=p.act||{},r=a[name]
  if(!r||r<.005)return null
  let x=a[name+'X']/r,y=a[name+'Y']/r
  // A held prop enters and exits with the hand, even if interrupted.
  if(['wand','umbrella','berry','bloom'].includes(name)){
    const side=x<0?-1:1,k=side<0?'lh':'rh'
    if(a[k]&&a[k]<1){
      const hand=lunaLimb(p,side)
      x=hand.x+(x-a[k+'X']/a[k])*a[k]
      y=hand.y+(y-a[k+'Y']/a[k])*a[k]
    }
  }else if(name==='book'||name==='bunny'){
    y-=(1-r)*.52
  }
  return {x,y,roll:a[name+'R']/r,r}
}

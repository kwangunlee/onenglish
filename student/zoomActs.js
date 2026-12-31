// Each routine drives physical joints. The director blends its envelope with speech.
function zoomActs(){
  const {sin,cos,PI,max}=Math
  const clip=v=>Math.max(0,Math.min(1,v))
  const ease=v=>clip(v)**2*(3-2*clip(v))
  const slide=(u,a,b)=>ease((u-a)/(b-a))
  const bump=(u,c,w)=>cos(PI*.5*clip(Math.abs(u-c)/w))**2
  const beat=(u,n)=>sin(PI*u*n)
  const action=(id,label,detail,tags,duration,pose)=>({id,label,detail,tags,duration,pose})
  return [
    action('zoomPitFlag','체크 깃발 인사','한쪽 깃대를 세워 체크 깃발을 흔들며 윙크해요.','start tap race',2.45,
      (u,s)=>({flag:s,flutter:beat(u,7),tilt:s*.07*beat(u,3),wink:bump(u,.58,.15),happy:.7})),
    action('zoomPickup','마중 나가기','옆길에서 달려와 바퀴를 바로잡고 살짝 브레이크를 밟아요.','start travel normal',2.75,
      (u,s)=>{
        const d=1-slide(u,.18,.72)
        return {back:.27*d,lane:s*.5*d,yaw:-s*.38*d,steer:-s*.33*d,roll:-5*d,
          pitch:.14*bump(u,.72,.13),spring:-.12*bump(u,.72,.12),nod:.56*bump(u,.78,.11),happy:.52}
      }),
    action('zoomSignal','불빛 암호','양쪽 전조등을 차례로 켜고 마지막에 두 등을 함께 밝혀요.','start tap normal surprise',2,
      (u,s)=>({flashL:bump(u,.23,.14)+bump(u,.76,.14),flashR:bump(u,.48,.14)+bump(u,.76,.14),
        gazeX:-.64*cos(4*PI*(u-.23)),tilt:s*.08*beat(u,4),happy:.64})),
    action('zoomHighFive','바퀴 하이파이브','한쪽 앞바퀴를 바깥으로 들어 올려 두 번 흔들어요.','start tap success play',2.15,
      (u,s)=>({paw:s*(.72+.25*beat(u,7)),steer:-s*(.34+.25*beat(u,7)),bank:s*.074,yaw:-s*.22,happy:.85})),
    action('zoomWipers','비 오는 날','유리 양쪽에 맺힌 빗방울을 와이퍼 두 개로 닦아요.','rain tap',2.65,
      u=>({wipe:1,sweep:beat(u,3)**2,rain:1-slide(u,.26,.83),gazeX:.5*beat(u,6),blink:.78*bump(u,.53,.085)})),
    action('zoomMirrors','좌우 살피기','사이드미러를 펼치고 시선과 차체를 차례로 돌려 길을 확인해요.','ask think travel idle',2.9,
      (u,s)=>{
        const glance=s*(1-2*slide(u,.32,.67))
        return {mirrors:1,ear:.12,mirrorTurn:glance,gazeX:.83*glance,yaw:.27*glance,pitch:.035}
      }),
    action('zoomCocoon','포근한 품','사이드미러를 안쪽으로 오므리고 앞바퀴 끝을 모아 몸을 낮춰요.','comfort love listen',2.75,
      (u,s)=>({mirrors:1,ear:.47*slide(u,.18,.48),toe:-.46,spring:-.11,pitch:.042,tilt:.064*s,shy:.55,happy:.26})),
    action('zoomAerial','안테나 쫑긋','별 안테나를 뽑아 소리가 나는 쪽으로 기울이고 귀 기울여요.','listen ask think repeat',2.55,
      (u,s)=>({aerial:s,rod:.14*beat(u,3),yaw:.2*s,tilt:-.084*s,gazeX:.39*s,curious:.35,nod:.36*bump(u,.73,.14)})),
    action('zoomPages','한 장 더','보닛 앞에 책을 펼치고 눈으로 따라 읽으며 한 장을 넘겨요.','study',3.25,
      u=>({book:1,page:slide(u,.38,.69),pitch:.09,gazeY:.82,gazeX:.67*beat(u,4),nod:.48*bump(u,.78,.15)})),
    action('zoomParking','후진 주차','뒤를 보고 사선으로 후진한 뒤 반대로 핸들을 꺾어 주차해요.','travel race play',3.05,
      (u,s)=>{
        const d=slide(u,.12,.76)
        return {back:.27*d,lane:.51*s*d,yaw:-.44*s*beat(u,1),steer:s*.45*beat(u,2),
          roll:-5.7*d,gazeX:-s*.8,flashL:bump(u,.32,.1)+bump(u,.59,.1)}
      }),
    action('zoomRev','부릉부릉','앞바퀴를 멈춘 채 두 번 시동을 걸어 보닛이 가늘게 떨려요.','race tap start',1.95,
      u=>{
        const motor=bump(u,.29,.17)+bump(u,.68,.19)
        return {spring:.062*motor*beat(u,32),pitch:-.11*motor,rumble:motor*beat(u,25),
          flashL:.43*motor,flashR:.43*motor,happy:.44}
      }),
    action('zoomLaunch','출발 신호','빨강, 노랑, 초록 신호를 기다렸다가 차체를 들고 달려 나와요.','race sport start',3.25,
      u=>{
        const d=1-slide(u,.60,.83)
        return {signal:1-slide(u,.58,.73),green:slide(u,.18,.59),back:.26*d,roll:-6.4*d,
          spring:-.08*d+.092*bump(u,.72,.105),pitch:-.14*bump(u,.71,.12),happy:1-d}
      }),
    action('zoomSlalom','지그재그 주행','연달아 두 코너를 지나며 바퀴와 차체가 반대로 기울어요.','play sport race',3.2,
      (u,s)=>({back:.19,lane:.39*s*beat(u,4),steer:.38*s*cos(4*PI*u),yaw:.47*s*cos(4*PI*u),
        bank:-.075*s*beat(u,4),roll:2.4*beat(u,2),gazeX:.6*s*cos(4*PI*u)})),
    action('zoomHydraulics','정비소 점검','차체만 들어 올려 양쪽 스프링을 펼친 뒤 두 앞바퀴를 돌려 봐요.','race tap',2.85,
      u=>({spring:.32*slide(u,.11,.41),toe:.42*slide(u,.34,.66),roll:1.75*bump(u,.59,.25),
        pitch:-.08,gazeY:.72,happy:.4})),
    action('zoomDance','좌우 스텝','음악 박자에 맞춰 한 바퀴씩 들고 차체를 반대쪽으로 흔들어요.','music play success',3.1,
      (u,s)=>({paw:s*beat(u,6),bank:-s*.13*beat(u,6),steer:.21*s*cos(6*PI*u),spring:.085*beat(u,12),
        flashL:max(0,beat(u,6)),flashR:max(0,-beat(u,6)),happy:.77})),
    action('zoomWheelie','앞바퀴 번쩍','차체를 낮춰 힘을 모으고 앞바퀴 두 개를 들어 올린 뒤 착지해요.','success sport race',2.5,
      (u,s)=>({back:.10,yaw:.4*s,wheelie:bump(u,.54,.30),spring:-.12*(bump(u,.22,.12)+bump(u,.84,.09)),
        roll:2*bump(u,.56,.24),gazeY:-.36,happy:.96})),
    action('zoomPodium','우승 시상식','체크 깃발 두 개를 올리고 금메달을 달고 가슴을 펴요.','success sport race',3,
      u=>({twin:1,flutter:.72*beat(u,9),medal:slide(u,.2,.53),spring:.1,tilt:.046*beat(u,4),
        happy:.94,launch:.17*bump(u,.54,.19)})),
    action('zoomOrbit','별빛 비행','네 바퀴를 눕히고 공중에 떠서 별이 도는 방향을 따라봐요.','magic play',3.2,
      (u,s)=>({stars:1,orbit:s*2*PI*u,launch:.31+.058*beat(u,4),fold:.86,back:.12,
        gazeX:s*.65*cos(2*PI*u),tilt:s*.07*beat(u,2),happy:.65})),
    action('zoomBreathing','함께 숨 쉬기','느리게 위아래로 숨을 고르며 전조등 불빛을 낮췄다가 올려요.','comfort listen idle',3.25,
      u=>({spring:.101*beat(u,2),dim:.67*(1-cos(2*PI*u)),blink:.86*bump(u,.62,.22),pitch:.049*beat(u,2)})),
    action('zoomCompass','생각 나침반','나침반 바늘이 방향을 찾을 때까지 고개와 시선을 함께 옮겨요.','think ask idle travel',3,
      (u,s)=>{
        const needle=s*beat(u,4)*(1-.54*u)
        return {compass:1,needle:1.46*needle,gazeY:.6,gazeX:.85*needle,pitch:.05,yaw:.18*needle}
      }),
    action('zoomHeart','마음 전하기','보닛 앞에 하트를 띄워 두근두근 크게 만들고 수줍게 인사해요.','love comfort',2.9,
      (u,s)=>({heart:.77+.23*(bump(u,.37,.10)+bump(u,.59,.10)),shy:.47,tilt:s*.079,
        happy:.61,nod:.62*bump(u,.73,.16)})),
    action('zoomSkid','눈길 미끄럼','차가 눈길에서 옆으로 미끄러지면 반대로 핸들을 꺾어 균형을 잡아요.','snow play',2.85,
      (u,s)=>{
        const slideOut=slide(u,.15,.43)-slide(u,.66,.89)
        return {lane:.44*s*slideOut,back:.16,yaw:-s*.55*slideOut,steer:s*.52*slideOut,
          bank:s*.085*beat(u,3),roll:-1.9*beat(u,1),blink:bump(u,.45,.09)}
      }),
    action('zoomShades','햇살 드라이브','선글라스를 내려 쓰고 햇빛을 향해 얼굴을 살짝 들어요.','sun travel tap',2.7,
      (u,s)=>({shades:1,tilt:-s*.055,yaw:s*.24,pitch:-.098,gazeY:-.55,happy:.52})),
    action('zoomPuppy','강아지 귀','두 거울을 강아지 귀처럼 번갈아 까딱이고 앞바퀴로 재롱을 부려요.','pets play',2.55,
      (u,s)=>({mirrors:1,ear:.22,mirrorTurn:s*beat(u,9),toe:.26*beat(u,6),tilt:s*.11*beat(u,3),happy:.8})),
    action('zoomBloom','꽃향기 맡기','작은 꽃이 피면 그쪽으로 몸을 기울여 향기를 맡고 눈을 감아요.','flowers comfort',3.05,
      (u,s)=>({flower:s,rod:.1*beat(u,3),gazeX:s*.74,yaw:.32*s,tilt:.12*s,
        blink:bump(u,.64,.17),nod:.69*bump(u,.64,.18),happy:.53})),
    action('zoomSundae','아이스크림 한입','아이스크림을 들어 올리고 한입 맛본 뒤 고개를 두 번 끄덕여요.','food sun',2.85,
      u=>({cone:1,taste:slide(u,.42,.57),spring:.04*beat(u,4),pitch:.06,
        nod:.7*(bump(u,.52,.10)+bump(u,.72,.10)),gazeY:.75,happy:slide(u,.41,.69)})),
    action('zoomDribble','축구공 통통','축구공을 양쪽 앞바퀴 사이로 튕기며 눈으로 좇아요.','sport play',3,
      (u,s)=>({ball:1,ballX:s*cos(PI*4*u),ballY:Math.abs(beat(u,4)),gazeY:.6,
        gazeX:.83*s*cos(PI*4*u),steer:.24*s*beat(u,4),happy:.78})),
    action('zoomSurprise','깜짝 점프','깜짝 놀라 네 바퀴가 동시에 뜨고 뒤로 물러나며 두 번 출렁여요.','surprise tap',2.25,
      u=>({launch:.38*bump(u,.34,.19),spring:-.13*bump(u,.54,.10)+.08*bump(u,.68,.09),
        back:.13*slide(u,.24,.49),toe:.4*bump(u,.34,.20),blink:bump(u,.57,.095),pitch:-.077})),
    action('zoomNap','잠깐의 쉼','눈을 감고 한쪽으로 고개를 기대며 천천히 차체를 내려놓아요.','comfort idle',3.1,
      (u,s)=>({blink:slide(u,.18,.42),tilt:s*.115,pitch:.112,spring:-.12,dim:.93,toe:-.14})),
    action('zoomEcho','한 번 더','한쪽 거울을 들어 듣고 같은 쪽 바퀴로 두 번 톡톡 박자를 짚어요.','repeat listen ask normal study',2.8,
      (u,s)=>({mirror:s,ear:.33,nod:.61*(bump(u,.4,.135)+bump(u,.68,.135)),
        paw:s*.45*(bump(u,.34,.115)+bump(u,.62,.115)),tilt:-s*.078,gazeX:.39*s}))
  ]
}

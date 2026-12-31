// Phase is local to the action. The motion controller supplies the outer
// envelope, so the curves below describe beats inside each performance.
function plushActs(id) {
  const act=(id,label,detail,tags,duration,pose)=>({id,label,detail,tags,duration,pose})
  const clamp=x=>Math.min(1,Math.max(0,x))
  const ease=x=>{x=clamp(x);return x*x*(3-2*x)}
  const pi=Math.PI
  const sin=(u,n=1)=>Math.sin(2*pi*u*n)
  const cos=(u,n=1)=>Math.cos(2*pi*u*n)
  const beat=(u,n=1)=>.5-.5*cos(u,n)
  const bump=(u,center,radius)=>ease(1-Math.abs(u-center)/radius)
  // Targets are in the body's neutral frame. A pad of 1 turns the palm
  // towards the learner. Keep roll independent of the elbow's bend.
  const paw=(side,x,y,z=1.5,pad=0,roll=0)=>side<0
    ?{lh:1,lx:x,ly:y,lz:z,lp:pad,lr:roll}
    :{rh:1,rx:x,ry:y,rz:z,rp:pad,rr:roll}
  const both=(x,y,z=1.5,pad=0,roll=0)=>({
    ...paw(-1,-x,y,z,pad,-roll),...paw(1,x,y,z,pad,roll)
  })
  const ball=(x,y,spin,z=1.58)=>({ball:1,bx:x,by:y,bz:z,bs:spin})
  const berry=(x,y,z=1.48,roll=0,spin=0)=>({fruit:1,fx:x,fy:y,fz:z,fr:roll,fs:spin})
  const hold=(x,y,z=1.48,roll=0)=>({
    ...berry(x,y,z,roll),...paw(-1,x-.652,y-.078,z,0,-.46),
    ...paw(1,x+.652,y-.078,z,0,.46)
  })
  if(id==='rocky')return [
    act('rockyHello','꼬리 인사','꼬리를 먼저 흔들고 한쪽 앞발로 크게 인사해요.','start tap normal pets',2.15,(u,s)=>({
      wag:sin(u,4),wave:.25,happy:.77,tilt:.067*s,
      ...paw(s,s*(1.65+.155*sin(u,2.4)),-.72+.071*cos(u,2.4),1.38,1,s*.48*sin(u,2.4))
    })),
    act('rockySalute','출동 준비','등을 펴고 앞발을 눈가에 붙였다가 대각선으로 뻗어요.','start travel success',2.1,(u,s)=>{
      const away=ease((u-.585)*6)
      return {pitch:.07,yaw:-.16*s,badge:.32,ear:.8,tilt:.046*s,bounce:away*.5,
        ...paw(s,s*(1.085+.787*away),.42-.917*away,1.47,.32,-s*(1.06-.7*away))}
    }),
    act('rockyPlayBow','같이 놀자','앞발을 넓게 짚고 몸을 낮춘 채 꼬리와 귀를 흔들어요.','start pets play tap',2.45,u=>({
      sink:.13+.08*beat(u,2),dip:.19,nod:.56,pitch:.103,ear:-.58,flap:sin(u,3),
      wag:sin(u,5),happy:.82,...both(1.46,-1.91,1.14,.1,.19)
    })),
    act('rockyHandshake','반가운 악수','앞발을 손바닥이 위로 오도록 내밀고 가볍게 악수해요.','start tap normal',2.2,(u,s)=>({
      yaw:.19*s,nod:.49*beat(u,2.5),wag:.67*sin(u,3),happy:.47,
      ...paw(s,s*.741,-1.25+.17*sin(u,2.5),1.71,.59,-s*1.33)
    })),
    act('rockyHighFive','짝짝 하이파이브','두 발바닥을 번갈아 앞으로 내밀어 하이파이브해요.','success tap sport',2.33,u=>{
      const a=bump(u,.32,.21),b=bump(u,.69,.21)
      return {cheer:.7,bounce:a+b,happy:.94,tilt:.083*(a-b),
        ...paw(-1,-1.46+.274*a,-1.17+.95*a,1.38+.412*a,1,-.29),
        ...paw(1,1.46-.274*b,-1.17+.95*b,1.38+.412*b,1,.29)}
    }),
    act('rockyTrail','킁킁 탐정','코를 바닥 쪽으로 내리고 냄새가 나는 방향을 좇아요.','food flowers ask pets',2.87,(u,s)=>({
      pitch:.139,dip:.271,nod:.45+.25*beat(u,5),sniff:beat(u,5),yaw:s*.351*cos(u),
      gazeX:s*.53*cos(u),gazeY:.71,ear:-.45,flap:.41*sin(u,5),tail:.48
    })),
    act('rockyRadar','쫑긋 레이더','양쪽 귀를 차례로 세우며 소리가 들리는 쪽을 봐요.','listen repeat idle ask',2.36,(u,s)=>({
      ear:.39,earBias:s*sin(u,1.4),gazeX:s*.49*sin(u,1.4),yaw:s*.135*sin(u,1.4),tilt:s*.095*sin(u,1.4)
    })),
    act('rockyLendEar','더 들려줘','한쪽 귀에 앞발을 받치고 몸을 살짝 기울여요.','listen repeat ask',2.41,(u,s)=>({
      tilt:s*.105,yaw:-s*.276,earBias:s*.53,ear:.24,gazeX:-s*.19,
      ...paw(s,1.708*s,-.276+.049*sin(u),1.075,.48,-s*.43)
    })),
    act('rockySurprise','깜짝 뒷걸음','깜짝 놀라 뒤로 물러나며 두 발을 세웠다가 눈을 깜박여요.','surprise tap',1.85,u=>{
      const j=bump(u,.27,.24)
      return {recoil:.56+.44*j,pitch:-.122*j,ear:.97,flap:sin(u,3),blink:bump(u,.65,.09),
        bounce:.36*j,...both(1.07+.277*j,-1.35+.48*j,1.43,1,.34)}
    }),
    act('rockyFetch','공 가져왔어','줄무늬 공을 두 앞발로 안아 올려 눈앞에 보여 줘요.','sport play pets',2.6,u=>{
      const y=-1.78+.644*ease((u-.15)*3.7)
      return {...ball(0,y,.33*sin(u)),...both(.738,y-.072,1.49,0,.24),wag:sin(u,4),gazeY:.59,happy:.81}
    }),
    act('rockyDribble','통통 드리블','한쪽 앞발로 공을 아래로 튀기며 눈으로 따라가요.','sport play tap',2.8,(u,s)=>{
      const h=1-(2*((3*u)%1)-1)**2
      return {...ball(s*1.562,-2.06+.75*h,s*6*u),...paw(s,s*1.562,-1.353+.735*h,1.49,0,s*.31),
        gazeX:s*.743,gazeY:.72-.337*h,yaw:.209*s,nod:.58*(1-h)}
    }),
    act('rockyJuggle','공 넘겨받기','이쪽 발에서 저쪽 발로 둥글게 공을 던져 받아요.','sport magic success play',2.72,(u,s)=>{
      const v=ease((u-.204)*1.68),x=2*v-1
      return {...ball(s*x*1.32,-1.49+.511*(1-x*x),s*v*5.52,1.81),gazeX:s*x*.78,yaw:s*x*.281,
        ...paw(-1,-1.34,-1.71-.254*x*s,1.64,.46,-1.16),...paw(1,1.34,-1.71+.254*x*s,1.64,.46,1.16),
        happy:.69,ear:.43}
    }),
    act('rockySpin','빙글빙글 공','한 발에 공을 받치고 다른 발로 옆면을 밀어 돌려요.','sport play',2.64,(u,s)=>{
      const swipe=beat(u,2)
      return {...ball(s*.727,-1.228,8*u*s),...paw(s,s*.814,-1.893,1.59,.529,-s*1.2),
        ...paw(-s,-.128*s,-1.46+.496*swipe,1.77,0,-s*.42),yaw:.16*s,gazeX:.56*s,gazeY:.58}
    }),
    act('rockyPeek','발바닥 까꿍','두 눈을 가리고 한 발을 먼저 내려 살짝 엿봐요.','tap play surprise',2.53,(u,s)=>{
      const a=ease((u-.415)*6),b=ease((u-.661)*7)
      return {...paw(s,.651*s,.165-1.35*a,1.786,0,.2),...paw(-s,-.651*s,.165-1.35*b,1.786,0,-.2),
        blink:1-a,happy:a,tilt:.109*s*(a-b),dip:.141}
    }),
    act('rockyBadge','별 메달 자랑','앞발로 가슴의 메달을 톡 치고 반짝이는 별을 내밀어요.','success study magic',2.39,u=>{
      const tap=bump(u,.328,.129)
      return {badge:ease((u-.245)*5),spin:sin(u,1.8)*.47,ear:.608,happy:.77,
        ...paw(1,.754-.281*tap,-1.408,1.22,0,.71),gazeY:bump(u,.276,.203)}
    }),
    act('rockyTail','꼬리 돌아보기','왼쪽 뒤에서 올라오는 꼬리를 돌아보고 고개를 돌려요.','idle pets normal',2.63,u=>({
      yaw:-.389*beat(u),tilt:-.076,tail:1,wag:.64*sin(u,3),gazeX:-.79*beat(u),gazeY:.46*beat(u)
    })),
    act('rockyChampion','우승 세리머니','양발을 번갈아 높이 들고 몸을 좌우로 흔들며 뛰어요.','success race sport',2.72,u=>({
      cheer:.86,bounce:beat(u,3),sway:.13*sin(u,1.5),wag:sin(u,4),spin:.35*sin(u,3),happy:1,
      ...paw(-1,-1.576,-.838+.53*sin(u,1.5),1.264,.19),...paw(1,1.576,-.838-.53*sin(u,1.5),1.264,.19)
    })),
    act('rockyHeart','마음에 담기','가슴에 앞발을 얹고 상대를 향해 천천히 고개를 끄덕여요.','comfort love normal',2.56,(u,s)=>({
      ...paw(s,.326*s,-1.524,1.361,0,-s*.71),nod:.661*beat(u),tilt:-s*.079,ear:-.36,blink:.71*bump(u,.42,.16)
    })),
    act('rockyRest','앞발 베개','두 앞발을 포개고 그 위에 턱을 내려놓아요.','comfort idle snow',2.94,(u,s)=>({
      ...paw(-1,-.25,-1.567,1.343,0,-1.2),...paw(1,.218,-1.439,1.68,0,1.15),
      dip:.16,nod:.41,tilt:s*.065,blink:.942*bump(u,.528,.225),ear:-.79
    })),
    act('rockyBoop','코 인사','코끝으로 살짝 다가왔다가 눈을 찡긋하고 물러서요.','tap love pets',1.74,(u,s)=>{
      const n=bump(u,.478,.286)
      return {nose:n,sniff:n,nod:.64*n,yaw:s*.148*(1-n),wink:bump(u,.681,.149),wag:sin(u,2.5)}
    }),
    act('rockyBreath','함께 숨 쉬기','눈을 감고 가슴을 천천히 부풀렸다가 귀를 편안하게 내려요.','comfort idle listen',3.12,u=>({
      chest:beat(u),blink:.953*beat(u),ear:-.6*ease(u*2),pitch:-.113*beat(u),nod:.38*ease((u-.51)*4)
    })),
    act('rockyStretch','기지개 쭉','몸을 위로 늘리며 팔을 양옆으로 벌리고 귀를 뒤로 젖혀요.','idle snow normal',2.86,u=>({
      ...both(1.45+.414*beat(u),-1.67+.439*beat(u),.946,.157,.81),
      blink:.8*beat(u),pitch:-.114*beat(u),chest:.78*beat(u),ear:-.63,flap:-.84*beat(u)
    })),
    act('rockyQuestion','물음표 그리기','앞발 끝으로 공중에 물음표를 그리고 아래에 점을 찍어요.','ask study magic',2.6,(u,s)=>{
      const q=ease((u-.136)*2.17),a=q*1.39*pi
      return {...paw(s,s*(1.454-.349*Math.cos(a)),-.537+.407*Math.sin(a)-.522*bump(u,.758,.105),1.464,.277,s*a*.18),
        tilt:-s*.071,gazeX:.66*s,gazeY:-.23*Math.sin(a),earBias:s*.41}
    }),
    act('rockyChin','턱 톡톡','시선을 위로 보낸 채 앞발로 턱을 두 번 가볍게 두드려요.','think study ask',2.26,(u,s)=>({
      ...paw(s,s*.449,-1.281+.195*beat(u,2),1.61,0,.69*s),gazeY:-.55,gazeX:-s*.32,tilt:-s*.091,nod:.193*beat(u,2)
    })),
    act('rockyMaestro','지휘자 로키','한 발로 박자를 내리치고 반대 발로 큰 원을 그려요.','music play',2.95,u=>({
      ...paw(-1,-1.18+.358*sin(u,1.75),-1.29+.419*cos(u,1.75),1.376,.418,-.49),
      ...paw(1,1.239+.254*sin(u,3),-1.026+.644*cos(u,3),1.321,0,.57),
      tilt:.079*sin(u,1.75),nod:.43*beat(u,3),wag:.813*sin(u,3)
    })),
    act('rockyScout','멀리 살피기','눈 위에 앞발로 그늘을 만들고 먼 곳을 좌우로 살펴봐요.','sun travel ask',2.73,(u,s)=>({
      ...paw(s,s*.738,.737,1.481,0,-s*1.214),yaw:.219*s*sin(u),gazeX:.704*s*sin(u),dip:.13,pitch:.061,ear:.218
    })),
    act('rockyShake','빗방울 털기','눈을 꼭 감고 머리를 털면 양쪽 귀가 뒤늦게 펄럭여요.','rain pets play',1.96,u=>({
      yaw:.347*sin(u,3),tilt:.096*cos(u,3),blink:.985*ease(u*5)*ease((1-u)*5),
      flap:.87*sin(u-.08,3),earBias:.63*cos(u,3),wag:.89*cos(u,2)
    })),
    act('rockySnow','코끝 눈송이','떨어지는 눈송이를 올려다보다가 코끝을 씰룩이며 재채기해요.','snow magic surprise',2.43,(u,s)=>{
      const sneeze=bump(u,.712,.13)
      return {gazeY:-.78+1.11*ease((u-.27)*3),yaw:.154*s*sin(u),pitch:-.13+.27*sneeze,
        sniff:beat(u,4),blink:sneeze,nod:sneeze,dip:.207*sneeze,flap:-.81*sneeze,ear:.44}
    }),
    act('rockySprint','달리기 시합','몸을 앞으로 기울이고 두 앞발을 빠르게 교대로 내밀어요.','race sport play',2.54,u=>({
      ...paw(-1,-.91,-1.535+.363*sin(u,4),1.26+.605*sin(u,4),.31),...paw(1,.91,-1.535-.363*sin(u,4),1.26-.605*sin(u,4),.31),
      bounce:.803*beat(u,8),sway:.085*sin(u,4),pitch:.08,flap:-.96,ear:.44,tail:.56
    })),
    act('rockyRead','책 속 단서','책을 활짝 열고 앞발로 글을 짚으며 시선을 옮겨요.','study',3.14,u=>{
      const scan=ease((u-.23)*2.19)
      return {book:1,page:scan,sniff:.284*beat(u,3),pitch:.082,gazeY:.82,gazeX:-.46+.92*scan,
        ...paw(-1,-1.04,-1.655,1.641,0,-.41),...paw(1,-.453+1.05*scan,-1.628,2.051,0,.66)}
    })
  ]
  if(id!=='mochi')return []
  return [
    act('mochiBow','리본 인사','딸기를 배에 가지런히 모으고 허리를 숙여 인사해요.','start normal love',2.36,u=>({
      ...hold(0,-1.736,1.311),nod:beat(u),pitch:.124*beat(u),dip:.117*beat(u),ribbon:.511*sin(u,2),blink:.84*beat(u)
    })),
    act('mochiWelcome','두 손 안녕','딸기를 내려놓은 뒤 양손으로 번갈아 환영 인사를 해요.','start tap play',2.58,u=>({
      tuck:1,wave:.41,happy:.888,
      ...paw(-1,-1.458+.227*cos(u,2),-.571+.23*sin(u,2),1.19,1,-.38*cos(u,2)),
      ...paw(1,1.458+.227*cos(u,2),-.571-.23*sin(u,2),1.19,1,-.38*cos(u,2))
    })),
    act('mochiShare','첫 딸기 선물','몸을 살짝 돌렸다가 딸기를 두 손으로 쭉 내밀어요.','start food flowers normal',2.57,(u,s)=>{
      const h=ease((u-.237)*3)
      return {...hold(.54*s*(1-h),-1.681+.463*h,1.348+.462*h,.35*s*(1-h)),yaw:.245*s*(1-h),nod:.43*h,happy:.67}
    }),
    act('mochiBlush','딸기 볼','딸기를 한쪽 볼에 살짝 대고 반대쪽 눈을 찡긋해요.','tap love play',2.11,(u,s)=>({
      ...berry(s*1.286,-.385,1.327,s*.421),...paw(s,s*1.542,-.884,1.41,0,.38*s),
      ...paw(-s,-1.19,-.302,1.188,0,-s*.589),tilt:.115*s,wink:bump(u,.58,.167),shy:.54
    })),
    act('mochiSmell','딸기 향기','딸기를 코에 가까이 대고 두 번 향을 맡아요.','food flowers normal',2.28,u=>({
      ...hold(0,-.746+.095*beat(u,2),1.868),sniff:beat(u,2),blink:.86*beat(u,2),nod:.391,gazeY:.811,pitch:.061
    })),
    act('mochiNibble','한 입 냠냠','딸기를 기울여 입에 대고 오물오물 고개를 움직여요.','food tap',2.86,(u,s)=>{
      const n=bump(u,.345,.231)
      return {...hold(s*.291,-1.41+.606*n,1.851,.641*s+.694*s*n),nod:.33*beat(u,4),blink:.885*n,happy:.76,tilt:s*.064}
    }),
    act('mochiPolish','반질반질','한 손으로 딸기를 돌리고 다른 손으로 살살 닦아요.','idle food think',2.99,u=>({
      ...berry(-.247,-1.523,1.54,.102*sin(u,2),u*2.74),...paw(-1,-.867,-1.684,1.44,0,-.56),
      ...paw(1,.169+.247*cos(u,3),-1.423+.135*sin(u,3),1.843,0,.53),
      pitch:.074,gazeY:.73,gazeX:-.248,ribbon:.198*sin(u,3)
    })),
    act('mochiCount','딸기 씨 세기','딸기 옆면을 위에서 아래로 세 번 짚으며 씨를 세어요.','study',2.95,u=>({
      ...berry(-.329,-1.37,1.55,-.201),...paw(-1,-.888,-1.666,1.45,0,-.41),
      ...paw(1,.388-.182*beat(u,3),-1.093-.773*u,1.61,0,.61),
      gazeY:.351+.46*u,gazeX:-.368,nod:.193*beat(u,3)
    })),
    act('mochiHeart','딸기 하트','딸기를 잡은 손으로 하트 모양을 따라 움직여요.','love success magic',3.05,u=>{
      const a=2*pi*ease((u-.096)/.808)
      return {...hold(.694*Math.sin(a)**3,-1.519+.31*Math.cos(a)-.14*Math.cos(2*a)-.054*Math.cos(3*a)),
        tilt:.089*Math.sin(a),happy:.872,gazeX:.59*Math.sin(a)}
    }),
    act('mochiFloat','둥실 마법','양손을 활짝 벌리면서 딸기를 띄웠다가 받아요.','magic surprise play',2.66,u=>{
      const f=beat(u)
      return {...berry(0,-1.592+.832*f,1.691,0,6.283*f),...both(.671+.935*f,-1.673+.321*f,1.455,.754*f,.745*f),
        gazeY:.752-.411*f,ribbon:sin(u,3),recoil:.385*f}
    }),
    act('mochiCuddle','꼭 안아 줄게','딸기를 가슴에 붙이고 두 팔로 포근하게 감싸요.','comfort love idle',2.94,(u,s)=>({
      ...berry(0,-1.344,1.236),...paw(-1,-.263,-1.543,1.702,0,-1.17),...paw(1,.317,-1.379,1.886,0,1.27),
      tilt:.099*s,nod:.49,shy:.302,blink:.89*beat(u),chest:.39*beat(u)
    })),
    act('mochiReveal','어디 숨었지','딸기를 옆구리 뒤에 감췄다가 반대쪽에서 꺼내요.','surprise play tap',2.81,(u,s)=>{
      const a=ease((u-.319)*3.09),x=s*1.246*(1-2*a),y=-1.253-1.47*Math.sin(pi*a)
      return {...berry(x,y,1.465,-.439*s*(1-2*a)),...paw(s,s*1.474,-1.75-.489*a,1.46,0,.55*s),
        ...paw(-s,-s*1.41,-2.23+.468*a,1.395,0,-.46*s),yaw:s*.198*(1-2*a),gazeX:x*.55,ear:a,happy:a}
    }),
    act('mochiPeek','손 사이로 빼꼼','두 손으로 얼굴을 가렸다가 틈을 벌려 얼굴을 내밀어요.','tap play surprise',2.45,u=>{
      const reveal=ease((u-.459)*5)
      return {tuck:1,...both(.561+.59*reveal,.112-.462*reveal,1.826,0,.699-.342*reveal),
        blink:1-reveal,ribbon:reveal,ear:reveal,dip:.155*(1-reveal),happy:reveal,bounce:.512*reveal}
    }),
    act('mochiCheeks','말랑 볼 꾸욱','두 손으로 양쪽 볼을 토닥이고 활짝 웃어요.','tap love normal',2.23,u=>({
      tuck:.93,...both(1.282-.161*beat(u,2),-.304+.093*beat(u,2),1.219,0,.481),
      shy:.92,happy:.78,blink:.79*beat(u,2),earBias:.46*sin(u,2)
    })),
    act('mochiRibbon','리본 매무새','머리를 숙여 한 손으로 리본을 톡 건드리고 모양을 잡아요.','flowers normal tap',2.64,(u,s)=>({
      ...berry(-s*.702,-1.636,1.419),...paw(-s,-s*1.083,-1.88,1.456,0,-.32*s),
      ...paw(s,s*(1.067-.178*beat(u,2)),.815+.102*beat(u,2),1.256,0,-.436*s),
      dip:.361,tilt:.157*s,pitch:.121,ribbon:s*sin(u,2),gazeY:-.69
    })),
    act('mochiBloom','꽃 한 송이','작은 꽃을 옆에서 들어 올려 향기를 맡고 보여 줘요.','flowers sun start',3.01,(u,s)=>{
      const smell=bump(u,.396,.289),x=s*(1.443-.951*smell),y=-.319+.212*smell
      return {tuck:1,flower:1,budX:x,budY:y,budTilt:s*.22*(1-smell),...paw(s,x,y-.668,1.65,0,.36*s),
        ...paw(-s,-s*.873,-1.931,1.19),blink:smell,sniff:smell,yaw:.226*s,tilt:.06*s}
    }),
    act('mochiUmbrella','꽃우산 나들이','작은 우산을 펴서 빗방울을 피하고 옆으로 기울여요.','rain travel sun',3.15,(u,s)=>({
      umbrella:1,canopy:s,umbrellaTilt:.119*sin(u,1.471),...paw(s,s*1.476,-.849,1.631,0,.236*s),
      ...berry(-s*.652,-1.516,1.383),...paw(-s,-s*.967,-1.841,1.414),yaw:-s*.163,gazeY:-.596,gazeX:.42*s
    })),
    act('mochiWarm','호호 손 녹이기','두 손을 입가에 모아 호호 불고 살살 비벼요.','comfort snow rain',2.91,u=>({
      tuck:1,...paw(-1,-.376,-.963+.079*sin(u,4),1.665,0,-.31),...paw(1,.376,-.963-.079*sin(u,4),1.678,0,.31),
      pitch:.071,nod:.367*beat(u,2),chest:.476*beat(u,2),blink:.559*beat(u,2),gazeY:.54
    })),
    act('mochiDoze','잠깐 눈 붙이기','한쪽 손을 베개 삼아 뺨에 기대고 리본도 살짝 내려앉아요.','comfort idle listen',3.21,(u,s)=>({
      ...paw(s,s*1.067,-.666,1.182,0,s*.814),...berry(-s*.648,-1.632,1.369),...paw(-s,-s*.956,-1.923,1.37),
      tilt:s*.173,blink:.989*ease(u*3.7)*ease((1-u)*4),dip:.195,ribbon:-.711*s,ear:-.61
    })),
    act('mochiStory','그림책 넘기기','그림책을 펼치고 손으로 한 장을 넘겨 다음 그림을 봐요.','study',3.17,u=>{
      const page=ease((u-.239)*2.27)
      return {tuck:1,book:1,page,...paw(-1,-1.106,-1.677,1.647,0,-.61),
        ...paw(1,.816-.995*page,-1.796+.39*Math.sin(pi*page),1.941,0,.627),gazeY:.723,gazeX:.734-1.313*page,nod:.26}
    }),
    act('mochiListen','동그란 귀 기울이기','손을 귀 밑으로 올리고 소리를 따라 귀를 쫑긋거려요.','listen repeat ask',2.23,(u,s)=>({
      ...paw(s,s*1.57,.293,1.044,.41,-.21*s),...berry(-s*.619,-1.543,1.38),...paw(-s,-s*.953,-1.873,1.397),
      tilt:.127*s,yaw:-.188*s,earBias:s*beat(u,2),ribbon:.343*s
    })),
    act('mochiMeasure','얼마나 클까','조금만 벌린 손을 양옆으로 활짝 펼쳐 크기를 재요.','ask study normal',2.4,u=>{
      const big=ease((u-.342)*4.11)
      return {tuck:1,...both(.415+1.396*big,-1.52+.392*big,1.496,.45,.3),gazeX:.673*sin(u),ear:big,happy:.503*big}
    }),
    act('mochiAgree','응, 듣고 있어','딸기를 작게 두 번 들어 올리며 고개를 맞춰 끄덕여요.','listen repeat comfort',2.64,u=>({
      ...hold(0,-1.619+.114*beat(u,2)),nod:.581*beat(u,2),ribbon:.429*sin(u,2),ear:.382*beat(u,2)
    })),
    act('mochiPonder','리본이 갸웃','한쪽 귀를 움직이고 리본을 반대로 기울이며 생각해요.','idle think listen',2.63,(u,s)=>({
      earBias:s*.985*beat(u,2),ribbon:-.852*s*beat(u),tilt:s*.103*beat(u),gazeX:s*.574*beat(u),gazeY:-.671*beat(u)
    })),
    act('mochiWaltz','딸기 왈츠','딸기를 두 손으로 든 채 박자에 맞춰 좌우로 흔들어요.','music love play',3.11,u=>({
      ...hold(.453*sin(u,2),-1.547+.149*cos(u,4),1.479,.464*sin(u,2)),
      sway:.105*sin(u,2),tilt:-.123*sin(u,2),ribbon:sin(u,4),happy:.77
    })),
    act('mochiClap','손뼉 짝짝','머리 리본을 들썩이며 가슴 앞에서 손뼉을 세 번 쳐요.','music success play',2.42,u=>({
      tuck:1,...both(.397+.796*beat(u,3),-1.179+.143*cos(u,3),1.644,.472,1.22),
      bounce:.681*beat(u,3),ribbon:sin(u,3),ear:.563*beat(u,3),happy:.954
    })),
    act('mochiStarter','준비, 출발','딸기를 아래로 내렸다가 한 손을 번쩍 들어 출발 신호를 보내요.','race sport success',2.55,(u,s)=>{
      const go=ease((u-.475)*8)
      return {...berry(-s*.81,-1.768,1.33),...paw(-s,-s*1.097,-1.973,1.44),...paw(s,s*1.513,-1.436+1.81*go,1.16,go,s*.393),
        nod:.789*(1-go),bounce:.798*go,ear:go,sway:-s*.047*go,happy:.677*go}
    }),
    act('mochiCatch','딸기 공중제비','손바닥 위로 딸기를 던져 한 바퀴 돌린 뒤 다시 받아요.','sport play magic tap',2.59,(u,s)=>{
      const a=clamp((u-.247)*2.09),h=4*a*(1-a)
      return {...berry(s*1.342,-1.217+1.612*h,1.589,s*2*pi*a),...paw(s,s*1.349,-1.796+.268*beat(u,2),1.482,.484,s*1.059),
        ...paw(-s,-s*.724,-1.833,1.189),yaw:.223*s,gazeY:.589-1.21*h,gazeX:.709*s,ear:h}
    }),
    act('mochiHooray','해냈다 만세','두 손을 바깥쪽으로 번쩍 뻗고 리본을 튕기며 폴짝 뛰어요.','success sun tap',2.17,u=>({
      tuck:1,...both(1.65,-1.19+1.18*beat(u),1.218,1,.38),cheer:.578,bounce:beat(u),ribbon:sin(u,3),happy:1,ear:.63
    })),
    act('mochiPat','토닥토닥','한 손에 안은 딸기를 작은 친구처럼 쓰다듬어요.','pets comfort normal',2.77,(u,s)=>({
      ...berry(-s*.459,-1.467,1.381,.082*sin(u,2)),...paw(-s,-s*.892,-1.748,1.48,0,-s*.51),
      ...paw(s,s*(-.312+.27*sin(u,2)),-.763+.087*cos(u,4),1.704,0,s*1.1),
      tilt:-.091*s,gazeY:.51,nod:.219*beat(u,2)
    }))
  ]
}

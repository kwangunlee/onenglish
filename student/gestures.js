// Match the learner's most recent sentence first. The teacher's question
// fills in the subject for brief responses such as "Yes" and "It's brown".
const reactionTopics=[
  ['music','music',/\b(songs?|music|sang|sing|singing|dance|dancing|drums?|piano|guitar)\b|노래|춤|음악/],
  ['snow','snow',/\b(snow\w*|winter|freezing|snowball)\b|눈사람|겨울|눈이 와/],
  ['rain','rain',/\b(rain|raining|rainy|puddles?|umbrella|drizzle|thunder)\b|비가|우산|빗물/],
  ['magic','magic',/\b(moon|stars?|rockets?|sky|rainbow|space|earth|fly|magic|planets?)\b|우주|별빛|달나라|로켓/],
  ['pets','paws',/\b(dogs?|pupp(y|ies)|kittens?|cats?|animals?|pets?|zoo|tigers?|lions?|rabbits?|bunn(y|ies)|bears?)\b|강아지|고양이|동물|토끼/],
  ['race','race',/\b(fast|cars?|race|racing|wheels?|truck|racer|speed)\b|자동차|경주|속도/],
  ['flowers','petals',/\b(flowers?|strawberr\w+|spring|garden|pink|butterfl(y|ies))\b|딸기|꽃|나비/],
  ['food','food',/\b(ice cream|cake|hungry|snacks?|cook(ie|ies|ing)|cand(y|ies)|pizza|apples?|milk|juice|rice|eat|lunch|breakfast|dinner|food|drink)\b|배고|먹|간식|쿠키|요리/],
  ['sport','sport',/\b(run|running|jump\w*|hop|throw|catch|kick|balls?|soccer|football|baseball|basketball|tennis|swim\w*|sports?)\b|축구|야구|달리|운동|농구|뛰어/],
  ['study','study',/\b(read|reads|reading|books?|stud(y|ying)|write|writing|school|class|homework|stor(y|ies)|learn\w*|draw\w*|paint\w*)\b|책|학교|독서|공부|그림/],
  ['sun','sun',/\b(sun|sunny|warm|summer|beach|sunshine)\b|햇빛|여름|해변/],
  ['travel','travel',/\b(trip|journey|travel\w*|plane|train|vacation|airport|weekend|map|go to the park|where should we go)\b|여행|주말|기차|비행기|공원/],
  ['love','love',/\b(love|lovely|hug|cute|heart|best friend|thank you|thanks)\b|좋아해|사랑|고마워/],
  ['surprise','surprise',/\b(wow|surpris\w*|amazing|guess what|really|incredible)\b|깜짝|놀랐|대박/]
]

// Concrete cues take priority over broad subject tags. The IDs refer to
// authored poses, never to strings supplied by the learner.
function suggestedMoves(id,phrases){
  const cues=[
    [/\b(throw|catch|dribble|kick|ball|balls|basketball|fetch)\b|공을|공놀이|농구|던져/,'lunaCatch rockyFetch rockyDribble rockyJuggle rockySpin mochiCatch zoomDribble'],
    [/\b(run|running|sprint|jog|jogging)\b|달리|뛰어/,'lunaSprint rockySprint mochiStarter zoomLaunch zoomSlalom'],
    [/\b(read|reading|book|books|story|stories)\b|책|독서|동화/,'lunaRead rockyRead mochiStory zoomPages'],
    [/\b(dance|dancing|ballet)\b|춤|발레/,'lunaBallet rockyMaestro mochiWaltz zoomDance'],
    [/\b(umbrella|raining|rainy|rain|puddle|puddles)\b|비가|우산/,'lunaRain rockyShake mochiUmbrella zoomWipers'],
    [/\b(flower|flowers|garden|butterfly)\b|꽃|나비/,'lunaFlower rockyTrail mochiBloom mochiSmell zoomBloom'],
    [/\b(hug|hugs|cuddle)\b|안아/,'lunaHug rockyHeart mochiCuddle zoomCocoon'],
    [/\b(high five|high-five)\b|하이파이브/,'lunaHighFive rockyHighFive mochiClap zoomHighFive'],
    [/\b(strawberry|strawberries|hungry|eat|snack|cookie|cookies)\b|딸기|배고|간식/,'lunaBerry rockyTrail mochiShare mochiNibble zoomSundae'],
    [/\b(count|how many|one two three)\b|몇 개|숫자/,'lunaCount mochiCount'],
    [/\b(snow\w*|snowman)\b|눈사람|눈이 와/,'lunaSnow rockySnow mochiWarm zoomSkid'],
    [/\b(stars?|moon|magic)\b|별빛|마법/,'lunaCast lunaCatch rockyBadge mochiFloat zoomOrbit'],
    [/\b(smell|sniff|nose)\b|냄새|킁킁/,'lunaFlower rockyTrail mochiSmell'],
    [/\b(sleepy|sleep|bedtime|yawn)\b|졸려|잠이/,'lunaNap rockyRest mochiDoze zoomNap'],
    [/\b(peekaboo|peek-a-boo|hide and seek)\b|까꿍|숨바꼭질/,'lunaPeek rockyPeek mochiPeek zoomSurprise']
  ]
  for(const phrase of phrases){
    const match=cues.find(([re])=>re.test(phrase))
    if(match)return match[1].split(' ').filter(name=>name.startsWith(id))
    // Never attach a prop from a different topic in the follow-up question.
    if(reactionTopics.some(row=>row[2].test(phrase)))return []
  }
  return []
}

function lessonContext(options){
  const clean=value=>String(value||'').toLowerCase().replaceAll('’',"'")
  const own=clean(options.previous),line=clean(options.line)
  const soft=['comforting','gentle'].includes(options.mood)||
    /\b(sad|hurt|sick|scared|crying|lonely|upset|angry|sorry|worried|afraid|tired|lost|bad|don't know|do not know|too hard|too difficult|don't like|do not like|can't do|can't speak|not feeling well|not happy|not ok|not okay|miss my|difficult|nervous|confused|need help)\b|슬프|아파|무서|속상|힘들|외로|걱정|싫어|모르겠|어려워|몰라|긴장|도와줘/.test(own+' '+line)
  const find=text=>reactionTopics.find(row=>row[2].test(text))
  const prompt=clean(options.prompt)
  const shortReply=/^(?:(?:yes|no|yeah|yep|sure|it is|i do|i can|okay)\b|네|응|맞아|아니)/.test(own)
  const phrases=shortReply?[own,prompt,line]:[own,line,prompt]
  const subject=phrases.find(find)||''
  const topic=find(subject)
  return {soft,line,phrases,topic:topic?.[0],effect:topic?.[1]}
}

// Select from appropriate responses first, then vary the gesture within that set.
// The only cross-turn data is the last few motion/effect names. No conversation is stored here.
function reactions(id,options,host){
  const clamp=v=>Math.min(1,Math.max(0,v))
  const smooth=v=>clamp(v)**2*(3-2*clamp(v))
  const pick=list=>list[Math.floor(Math.random()*list.length)]
  const style={
    luna:['magic','flourish','shy'],rocky:['paws','bounce','cheer'],
    mochi:['petals','shy','flourish'],zoom:['race','flourish','bounce'],
    luna_adult:['hello','bow','tilt']
  }[id]
  const [signature,favorite,second]=style
  const {soft:gentle,line,topic,effect,phrases}=lessonContext(options)
  const suggested=suggestedMoves(id,phrases)
  const library=performancesFor(id)
  const mixer=performanceMixer()
  const choicesFor=tag=>library.filter(row=>row.tags.split(' ').includes(tag))
  const key='oe-reactions-'+id
  let history=[]
  try{
    const data=JSON.parse(sessionStorage.getItem(key))
    if(Array.isArray(data))history=data.filter(e=>e&&typeof e.move==='string'&&typeof e.fx==='string').slice(0,3)
  }catch{}
  const recent=[]
  function different(items,field){
    const current=field==='move'?move:fx
    const others=items.filter(x=>x!==current)
    const pool=others.length?others:items
    const used=history.map(row=>row[field])
    if(field==='move')used.unshift(...recent)
    for(let n=used.length;n>=0;n--){
      const allowed=pool.filter(x=>!used.slice(0,n).includes(x))
      if(allowed.length)return pick(allowed)
    }
  }
  let since=-10,duration=1,direction=1,seed=0,move='',fx='',mode='',nextIdle=0
  let yaw=0,pitch=0
  const base={}
  const extras=['wave','cheer','bounce','curious','flourish','shy','wink']
  function trigger(event,t,preview=null){
    if(event==='tap'&&t-since<.38)return
    mode=event
    let tag,choices,effects=[]
    const celebrate=options.success||['excited','proud'].includes(options.mood)
    if(event==='listening'){
      tag='listen';choices=['agree','tilt','bow']
    }else if(event==='thinking'){
      tag='think';choices=['ponder','tilt','glance']
    }else if(event==='repeat'){
      tag='repeat';choices=['agree','tilt','glance']
    }else if(gentle){
      tag='comfort';choices=['agree','bow','tilt']
    }else if(event==='idle'){
      tag='idle';choices=['glance','tilt','look','breathe']
    }else if(event==='tap'){
      tag='tap';choices=['wave',favorite,second,'wink','cheer','bounce']
      effects=[signature,'hello','love']
    }else if(event==='start'){
      tag='start'
      choices={
        luna:['flourish','wink','wave','flourish'],
        rocky:['wave','cheer','bounce','bounce'],
        mochi:['shy','bow','tilt','shy'],
        zoom:['curious','wave','bounce','flourish'],
        luna_adult:['bow','tilt','agree']
      }[id]
      effects=effect?[effect,signature,'hello']:[signature,'hello']
    }else if(options.success){
      tag='success';choices=['cheer','bounce',favorite,'flourish']
      effects=['joy',signature,'hello']
    }else if(topic){
      tag=topic
      choices=({music:['bounce','flourish','tilt'],sport:['bounce','cheer','flourish'],
        love:['shy','bow','wink'],race:['bounce','flourish','cheer'],
        flowers:['shy','tilt','flourish'],study:['ponder','agree','tilt'],
        food:['curious','agree','shy']})[topic]||['curious','flourish','tilt']
      // Avoid unrelated motifs (such as a racing flag in a conversation about snow).
      effects=history[0]?.fx===effect?['', 'hello']:[effect]
    }else if(celebrate){
      tag='success';choices=['cheer','bounce',favorite,'flourish']
      effects=['joy',signature,'hello']
    }else if(['playful','silly'].includes(options.mood)){
      tag='play';choices=['bounce','wink',favorite,'shy']
      effects=[signature,'hello']
    }else if(options.mood==='curious'||line.includes('?')){
      tag='ask';choices=['curious','tilt','ponder','agree']
      effects=Math.random()<.46?['wonder']:[]
    }else{
      tag='normal';choices=['bow',favorite,'agree','wink','tilt']
      effects=Math.random()<.4?['hello',signature]:[]
    }
    if(id==='luna_adult'){
      if(!['listen','think','idle','repeat','comfort'].includes(tag))choices=['bow','agree','tilt','curious']
      effects=[]
    }
    let candidates=choicesFor(tag)
    // On a topic-specific opening, greet and act on the topic in turn.
    if(tag==='start'&&topic&&Math.random()<.44){
      const topical=choicesFor(topic)
      if(topical.length){candidates=topical;effects=history[0]?.fx===effect?['hello']:[effect]}
    }
    let ids=candidates.map(row=>row.id)
    const cue=(event==='answer'||event==='start')&&!gentle&&!options.success
      ?suggested.filter(name=>library.some(row=>row.id===name)&&
        !history.some(h=>h.move===name)&&!recent.includes(name)):[]
    if(cue.length){
      ids=cue
      if(ids.some(name=>['lunaSprint','rockySprint','mochiStarter','zoomLaunch'].includes(name)))effects=[]
      else if(effect)effects=history[0]?.fx===effect?['']:[effect]
      else effects=[]
    }
    const fresh=ids.filter(name=>name!==move&&!recent.includes(name)&&!history.some(h=>h.move===name))
    // Prefer unused gestures. If a topic has only one
    // performance, use an appropriate common gesture on consecutive turns.
    const special=fresh.length?fresh:ids.filter(name=>name!==move&&name!==history[0]?.move)
    const useSpecial=special.length&&(cue.length||tag==='start'||tag==='success'||Math.random()<.85)
    move=preview?preview.move:different(useSpecial?special:choices,'move')
    const selected=library.find(item=>item.id===move)
    fx=preview?preview.fx:effects.length?different(effects,'fx'):''
    if(!preview&&tag==='success'&&options.success&&!history.slice(0,2).some(row=>row.fx==='joy'))fx='joy'
    if(!preview&&fx==='wonder'&&!selected&&!['ponder','curious','tilt'].includes(move))fx=''
    if(!preview&&!['idle','listening','thinking'].includes(event)){
      history=[{move,fx},...history].slice(0,3)
      try{sessionStorage.setItem(key,JSON.stringify(history))}catch{}
    }
    if(!preview){
      recent.unshift(move)
      recent.length=Math.min(recent.length,2)
    }
    since=t
    duration=selected?.duration??((move==='wave'?1.9:move==='wink'?1.12:1.35)+Math.random()*.47)
    direction=pick([-1,1])
    seed=Math.floor(Math.random()*2147483646)+1
    nextIdle=t+duration+3.5+Math.random()*4.5
    host.dataset.gesture=move
    host.dataset.effect=fx
    host.dataset.context=tag
    mixer.select(selected,t)
    return duration
  }
  function reset(p){
    mixer.reset()
    yaw=pitch=0
    p.act={}
    for(const name of extras)base[name]=p[name]=0
    p.yaw=p.pitch=p.soft=0
    p.fx=''
    p.fxTime=2
    p.seed=0
    move=fx=mode=''
    host.dataset.gesture='rest'
    host.dataset.effect=''
    since=-10
  }
  function update(p,t,dt,focus){
    if(t>nextIdle&&['idle','listening','thinking'].includes(host.dataset.state))trigger(host.dataset.state,t)
    const age=t-since
    const f=age/duration
    const intensity=smooth(f*4.5)*smooth((1-f)*3.4)
    const single=Math.sin(Math.PI*clamp(f))**2
    const weight=1-Math.exp(-dt/.076)
    for(const name of extras){
      let value=move===name?intensity:0
      if(name==='wink')value*=smooth((.72-f)*11)*smooth((f-.29)*12)
      if(name==='bounce')value*=.43+.57*Math.sin(f*Math.PI*2.6)**2
      base[name]+=(value-base[name])*weight
      p[name]=base[name]
    }
    p.soft=gentle?.88:0
    if(f>=1&&host.dataset.gesture!=='rest')host.dataset.gesture='rest'
    if(age>=2&&host.dataset.effect)host.dataset.effect=''
    p.seed=seed
    p.fx=fx
    p.fxTime=age/2
    const subtle=['idle','listening','thinking','repeat','preview'].includes(mode)
    const turn=(move==='look'?.38:move==='glance'?.22:move==='flourish'?.31:move==='curious'?.24:move==='wave'?.16:move==='shy'?.34:.07)*direction*single
    if(move==='agree')p.nod+=.67*single*(.72+.28*Math.cos(f*Math.PI*4))
    if(move==='bow')p.nod+=.73*single
    p.nod=clamp(p.nod)
    const lean=move==='tilt'?.145:move==='wink'?.14:move==='ponder'?.095:0
    p.tilt+=direction*lean*single
    p.gazeX+=(move==='glance'||move==='ponder'?.67*direction:0)*intensity
    p.gazeY+=((move==='ponder'?-.81:move==='shy'?.58:0)*single)
    p.happy=clamp((gentle?.15:.35)*p.nod+.79*p.cheer+.66*p.wave+.57*p.bounce+.67*p.wink+.36*p.shy+(subtle||gentle?0:.22*single))
    const targetYaw=turn+.088*Math.sin(t*.86)+.1*p.think+.49*focus*p.gazeX
    const targetPitch=.018*Math.sin(t*1.37)+.042*p.nod-.076*p.think+.056*p.listen-.064*p.bounce+.10*focus*p.gazeY
    yaw+=(Math.min(.59,Math.max(-.59,targetYaw))-yaw)*(1-Math.exp(-dt/.13))
    pitch+=(targetPitch-pitch)*(1-Math.exp(-dt/.16))
    p.yaw=yaw
    p.pitch=pitch
    mixer.update(p,t,direction)
    p.turn=Math.min(1,Math.max(-1,p.yaw*1.8))
    p.breath+=move==='breathe'?single:0
  }
  return {trigger,update,reset}
}

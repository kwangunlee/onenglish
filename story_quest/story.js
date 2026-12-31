;(() => {
'use strict'
const $=s=>document.querySelector(s)
const lines=window.storyLines
const asset=window.storyAsset || (p=>p)
const magic=window.createMagic($('#magic'))
const sound=window.createStorySound(asset,level=>{
  magic.power(level)
  $('#book').style.setProperty('--voice',level)
})
const paths={
 left:'M20 12H4m7-7-7 7 7 7', right:'M4 12h16m-7-7 7 7-7 7',
 audio:'M3 9H7L12 5V19L7 15H3ZM16 9Q19 12 16 15M19 6Q25 12 19 18',
 mute:'M3 9H7L12 5V19L7 15H3ZM16 10L21 15M21 10L16 15',
 tune:'M3 7H9M13 7H21M3 17H13M17 17H21M9 5H13V9H9ZM13 15H17V19H13Z',
 play:'M7 4L20 12L7 20Z', cross:'M6 6L18 18M18 6L6 18', check:'M4 12L10 18L20 6',
 replay:'M4 11A8 8 0 1 1 5 17M4 5V11H10', slow:'M3 14Q4 6 10 6T17 14H3ZM17 14Q22 14 22 10T17 11M7 14L5 18M14 14L16 18',
 translate:'M2 5H14M8 2V5M12 5Q10 14 3 16M5 9Q7 13 11 14M12 21L17 9L22 21M14 17H20',
 clue:'M9 17C9 14 5 14 5 9A7 7 0 1 1 19 9C19 14 15 14 15 17ZM10 21H14',
 mic:'M9 6A3 3 0 0 1 15 6V12A3 3 0 0 1 9 12ZM5 11V12A7 7 0 0 0 19 12V11M12 19V22',
 touch:'M9 14V5A2 2 0 0 1 13 5V11L18 12Q21 13 20 16L18 21H9L4 15Q3 12 6 12L9 14M5 7Q3 3 7 1M17 7Q19 3 15 1',
 moon:'M19 16A9 9 0 0 1 8 4A9 9 0 1 0 19 16ZM17 3V9M14 6H20',
 flower:'M9 9C4 1 20 1 15 9C23 4 23 20 15 15C20 23 4 23 9 15C1 20 1 4 9 9ZM10 12A2 2 0 1 1 14 12A2 2 0 1 1 10 12',
 star:'M12 2L15 8L22 10L17 15L18 22L12 18L6 22L7 15L2 10L9 8Z',
 book:'M12 6Q6 3 2 5V19Q6 17 12 20Q18 17 22 19V5Q18 3 12 6V20',
 pause:'M7 5H9V19H7ZM15 5H17V19H15Z', lock:'M6 10H18V20H6ZM8 10V7A4 4 0 0 1 16 7V10',
 door:'M11 4H4V20H11M10 12H21M17 8L21 12L17 16'
}
const icon=(name,n=20)=>`<svg aria-hidden="true" viewBox="0 0 24 24" width="${n}" height="${n}" fill="${name==='play'?'currentColor':'none'}" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`
const btn=(act,txt,cls='plain',attr='')=>`<button class="${cls}" data-do="${act}" ${attr}>${txt}</button>`
const text=(s,t)=>$(s).textContent=t
const html=(s,t)=>$(s).innerHTML=t
const routeName={garden:'꽃빛 정원',sky:'달빛 하늘'}
const routeIcon={garden:'flower',sky:'moon'}
const alt={
 moon:'루나와 하늘의 달, 웅덩이에 비친 달',alley:'비 갠 골목에 초록 대문과 보라색 꽃, 루나가 보여요',
 memory:'거울처럼 하늘을 비추는 물웅덩이',map:'루나의 지도에 꽃과 대문, 웅덩이가 그려져 있어요',
 fork:'왼쪽에 꽃밭, 오른쪽에 구름 계단이 있어요',
 garden:'정원 한쪽에 하얀 꽃이 종처럼 매달려 있어요',sky:'마을 위로 펼쳐진 하늘에 초승달과 별들이 떠 있어요'
}
const images={}
for(const id of [...Object.keys(alt),'title-3d','ending-garden','ending-sky']){
  images[id]=new Image()
  images[id].src=asset('art/'+id+'.webp')
}
let session, origin, signed=false
const embedded=window!==parent, offline=typeof window.storyAsset==='function'
const endings=new Set()
const send=(type,fields={})=>parent.postMessage({isStreamlitMessage:true,type:'streamlit:'+type,...fields},origin||'*')
function report(kind,ending){
  if(session)send('setComponentValue',{dataType:'json',value:{session,kind,ending}})
  else if(embedded && offline)parent.postMessage({type:kind==='complete'?'story-complete':'story-home',ending},'*')
}
function unlock(ending){
  if(!endings.has(ending)){
    endings.add(ending)
    report('complete',ending)
  }
}
function receive(e){
  if(e.source!==parent || e.data?.type!=='streamlit:render' || (origin && e.origin!==origin))return
  origin=e.origin
  const args=e.data.args
  if(session && args.session!==session){ endings.clear();cover() }
  session=args.session;signed=args.signed
  for(const key of args.endings||[]) if(routeName[key]) endings.add(key)
  if(page==='cover') collection()
}
if(embedded && !offline){
  addEventListener('message', receive)
  send('componentReady',{apiVersion:1})
  send('setFrameHeight',{height:740})
}else if(embedded && offline){
  for(const key of parent.storyEndings?.()||[])endings.add(key)
}

// Each page has a short voiced sequence. At every puzzle, time stops for the child.
const pages={
 gate:    [0,'alley','quiet',['rain','gate']],
 moon:    [1,'moon','quiet',['empty','two','moon']],
 reveal:  [1,'moon','reveal',['hello','pip','splash','mirror','lost']],
 map:     [2,'map','map',['remember','way','back']],
 fork:    [3,'fork','quiet',['open','choose']],
 search:  [3,'','waiting',[]],
 words:   [4,'','waiting',['signal','dim','order']],
 voice:   [4,'','waiting',['brave','call']],
 ending:  [5,'','shine',[]],
 finish:  [5,'','shine',[]]
}
const titles=['빗소리의 비밀','두 개의 달','거꾸로 지도','두 갈래 길','핍을 부르는 빛','반짝이는 약속']
const history=[]
let page='cover',route='',picture='', sequence=[],line='',idx=0, timer,serial=0,showKo=false,hideEn=false,peek=false,mean=false
let step=0,misses=0,paused=false,busy=false,wasReading=false,quiz=0
const book=$('#book'),reader=$('#reader'),front=$('#front'),dialog=$('#dialog')
const words=['Here','I','am!']
const mapSteps=['puddle','door','plant']
const spots={
 gate:{door:[.225,.51,.25,.41,'초록 대문'],plant:[.09,.62,.15,.22,'꽃'],water:[.46,.85,.61,.15,'물웅덩이'],luna:[.734,.56,.25,.37,'루나']},
 moon:{water:[.527,.825,.29,.22,'물에 비친 달'],high:[.807,.103,.145,.195,'하늘의 달'],door:[.838,.476,.185,.315,'대문'],luna:[.314,.51,.31,.435,'루나']},
 map:{plant:[.212,.758,.115,.169,'지도 속 꽃'],door:[.301,.659,.146,.22,'지도 속 대문'],puddle:[.649,.703,.223,.216,'지도 속 웅덩이']},
 fork:{garden:[.25,.50,.47,.98,'정원 길'],sky:[.75,.5,.47,.98,'하늘 길']},
 garden:{bell:[.883,.76,.207,.255,'하얀 꽃'],violet:[.093,.797,.185,.385,'보라색 꽃'],door:[.87,.407,.187,.422,'대문']},
 sky:{star:[.708,.055,.094,.11,'달 왼쪽의 높은 별'],star2:[.95,.079,.088,.125,'달 오른쪽의 높은 별'],moon:[.85,.146,.145,.236,'초승달'],low:[.291,.177,.104,.126,'왼쪽 아래 작은 별']}
}
function stopLine(){
  clearTimeout(timer)
  serial++
  sound.stop()
  magic.cue('')
  book.classList.remove('speaking')
}
function cancel(){
  stopLine()
  sound.cancelMic()
  paused=busy=false
}
function wait(ms,fn){const id=serial;clearTimeout(timer);timer=setTimeout(()=>{if(id===serial)fn()},ms)}
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)')
const layer=$('#picture')
layer.style.transformOrigin='0 0'
let transition, move
function frameShot(key,rate=1){
  const from=getComputedStyle(layer).transform
  move?.cancel()
  const [z,dx,dy]=window.storyCamera(key)
  const to='translate('+(100*dx)+'%,'+(100*dy)+'%) scale('+z+')'
  layer.style.transform=to
  if(key && !reducedMotion.matches)
    move=layer.animate([{transform:from},{transform:to}],{
      duration:1000*window.storyMoveTime(key)/rate,easing:'cubic-bezier(.33333,0,.66667,1)'})
}
function dissolve(){
  // Preserve the actors and their framing during the page turn.
  const art=$('#art'), drawing=$('#magic')
  transition?.remove()
  if(reducedMotion.matches || page==='cover' || !art.naturalWidth || !drawing.width)return
  const old=document.createElement('canvas')
  old.width=drawing.width;old.height=drawing.height
  const ctx=old.getContext('2d')
  const raw=getComputedStyle(layer).transform
  const transform=raw==='none'?new DOMMatrix():new DOMMatrix(raw)
  ctx.setTransform(transform.a,0,0,transform.d,transform.e*old.width/(layer.clientWidth||1),transform.f*old.height/(layer.clientHeight||1))
  ctx.drawImage(art,0,0,old.width,old.height)
  ctx.drawImage(drawing,0,0,old.width,old.height)
  old.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none'
  old.setAttribute('aria-hidden','true')
  layer.after(old)
  transition=old
  old.animate([{opacity:1},{opacity:0}],{duration:290,easing:'ease-in-out',fill:'forwards'}).onfinish=()=>old.remove()
}
function showArt(art,mode){
  const image=mode==='cover'?'title-3d':art
  if(picture!==image){
    dissolve()
    frameShot('')
    picture=image
    const el=$('#art')
    el.src=images[image].src
    el.alt=alt[art]
  }
  magic.scene(art,mode,route)
}
function note(s){text('#note',s)}
function collection(){
  html('#collection',btn('shelf',icon('book')+' 내 책장 <b>'+endings.size+' / 2</b>'))
}
function soundButton(){
  const b=$('#sound')
  b.innerHTML=icon(sound.muted?'mute':'audio',21)
  b.title=sound.muted?'소리 켜기':'소리 끄기'
  b.setAttribute('aria-label',b.title)
}
function cover(){
  cancel();sound.pause()
  page='cover';route='';history.length=0
  book.className='cover'
  book.dataset.page=page
  reader.hidden=true;front.hidden=false
  for(const el of ['#landmarks','#task','#speech','#playback','#journey','#note'])html(el,'')
  transition?.remove()
  frameShot('')
  showArt('moon','cover')
  collection()
  html('#home',embedded?icon('left')+'<span>활동 선택</span>':icon('book')+'<span>OnEnglish</span>')
  $('#home').disabled=!embedded
  $('#home').setAttribute('aria-label',embedded?'활동 선택':'OnEnglish')
  html('#previous','');html('#next','')
  html('#tag','영어 듣기 <i></i> 그림 탐험 <i></i> 말하기')
  window.scrollTo(0,0)
}
function go(key,push=true){
  if(push && page!=='cover' && page!==key)history.push({page,route})
  cancel()
  page=key
  step=misses=0
  mean=showKo
  const [chapter,art,mode,keys]=pages[key]
  sequence=key==='search'?[route,route==='sky'?'star':'bell']:
    key==='ending'?['shine','reunion',route==='sky'?'lights':'petals','gift','promise']:keys
  book.className='reading'
  book.dataset.page=page
  reader.hidden=false;front.hidden=true
  $('#home').disabled=false
  $('#home').setAttribute('aria-label','표지로')
  html('#home',icon('book')+'<span>표지로</span>')
  showArt(key==='moon'?'alley':art||route,mode)
  if(page==='finish')frameShot('')
  html('#journey',`<span>${chapter+1} / 6</span> ${titles[chapter]}<div class="track" aria-hidden="true">${titles.map((_,i)=>'<i class="'+(i<=chapter?'lit':'')+'"></i>').join('')}</div>`)
  html('#previous',btn('prev',icon('left',18)+'이전 장면'))
  text('#tag','루나와 두 개의 달')
  html('#next',btn('shelf',icon('book',18)+'내 책장'))
  for(const el of ['#task','#speech','#landmarks','#playback','#note'])html(el,'')
  if(page==='finish') {finish();return}
  window.scrollTo(0,0)
  speak(0)
}
function back(){
  const last=history.pop()
  if(!last)return cover()
  route=last.route;go(last.page,false)
}
function movie(id){
  close(false);cancel()
  route=id
  page='movie'
  history.length=0
  sound.start()
  book.className='theater'
  book.dataset.page=page
  reader.hidden=false;front.hidden=true
  $('#home').disabled=false
  $('#home').setAttribute('aria-label','표지로')
  html('#home',icon('book')+'<span>표지로</span>')
  for(const el of ['#task','#landmarks','#playback','#note','#journey'])html(el,'')
  html('#previous',btn('cover',icon('left',18)+'표지로'))
  text('#tag',routeName[id]+' · 연속 재생')
  html('#next',btn('shelf',icon('book',18)+'내 책장'))
  sequence=window.storyReel(route).map(shot=>shot[0])
  mean=showKo
  window.scrollTo(0,0)
  speak(0)
}
function reelControls(){
  html('#playback',btn('rewind',icon('left',19),'round','aria-label="이전 대사" '+(idx===0?'disabled':''))+
    btn('hold',icon(paused?'play':'pause',17),'round',paused?'aria-label="계속 듣기"':'aria-label="잠시 멈추기"')+
    btn('forward',icon('right',19),'round','aria-label="다음 대사"')+
    '<span class="counter">'+(idx+1)+' / '+sequence.length+'</span>'+
    btn('meaning',icon('translate',18)+'뜻 보기','plain','aria-pressed="'+mean+'"'))
}
function reelScene(){
  const [key,art,mode,x,y]=window.storyReel(route)[idx]
  showArt(art,mode)
  if(x)magic.guide(x,y)
  magic.power(key==='call'?1:0)
}
function speak(i,rate=1,custom=''){
  stopLine()
  idx=i
  peek=false
  line=custom||sequence[idx]
  if(page==='movie')reelScene()
  if(page==='moon')showArt(line==='empty'?'alley':'moon','quiet')
  if(page==='reveal')showArt(idx<2?'moon':'memory',idx<2?'reveal':'lost')
  if(page==='ending' && idx>=1)unlock(route)
  frameShot(line,rate)
  displayLine()
  controls()
  task()
  const current=serial
  const end=ok=>{
    if(current!==serial)return
    book.classList.remove('speaking')
    if(!ok && !sound.muted)note('소리가 안 들리면 다시 듣기를 눌러 봐요.')
    const timing=window.storyActing[line]
    const ms=1000*(timing.gap+(ok?0:timing.duration/rate))
    if(page==='movie' && i===sequence.length-1)wait(Math.max(ms,2000),()=>go('finish',false))
    else if(i<sequence.length-1 && !custom) wait(ms,()=>speak(i+1))
    else if(page==='ending' && ok)unlock(route)
  }
  if(!sound.say(line,rate,end,offset=>magic.cue(line,rate,offset),page==='movie'))end(false)
  else book.classList.add('speaking')
}
function displayLine(){
  const [who,en,ko]=lines[line], pip=who==='Pip'
  const hidden=hideEn && !peek && !sound.muted && page!=='voice'
  html('#speech',`<div class="who ${pip?'pip':''}">${icon(pip?'star':'moon',17)} ${who}<span class="eq" aria-hidden="true"><i></i><i></i><i></i><i></i></span></div>
    <h2 lang="en">${hidden?btn('peek','영어 자막 보기','showtext'):en}</h2>
    <div class="meaning">${mean?ko:''}</div>`)
}
function controls(){
  if(page==='movie')return reelControls()
  html('#playback',btn('again',icon('replay',18)+'다시 듣기')+btn('slow',icon('slow',19)+'천천히')+
      btn('meaning',icon('translate',18)+'뜻 보기','plain','aria-pressed="'+mean+'"'))
}
function interactive(){return idx===sequence.length-1 && !['reveal','ending'].includes(page)}
function target(){
  return {gate:'door',moon:'water',map:mapSteps[step],search:route==='sky'?'star':'bell'}[page]
}
function markers(){
  const which=page==='search'?route:page
  if(!spots[which])return
  html('#landmarks',Object.entries(spots[which]).map(([key,[x,y,w,h,label]])=>{
    const taken=page==='map' && mapSteps.indexOf(key)<step
    const title=page==='fork'?`<span>${icon(routeIcon[key])} ${routeName[key]}</span>`:taken?`<b>${mapSteps.indexOf(key)+1}</b>`:''
    return btn('tap-'+key,title,'hot '+key,`aria-label="${label}" style="left:${x*100}%;top:${y*100}%;width:${w*100}%;height:${h*100}%" ${taken?'disabled':''}`)
  }).join(''))
}
function task(){
  if(page==='movie')return reelControls()
  html('#landmarks','')
  note('')
  if(!interactive()){
    const last=idx===sequence.length-1
    const label=last?(page==='ending'?'내 결말 보기':'지도 펼치기'):'다음 대사'
    html('#task',`<div class="cinema">${btn('hold',icon(paused?'play':'pause',15),'round',`aria-label="${paused?'계속 듣기':'잠시 멈추기'}"`)}${btn('forward',label+icon('right',18),last?'gold':'plain')}</div>`)
    return
  }
  if(target()){
    markers()
    const num=page==='map'?' <b>'+(step+1)+' / 3</b>':''
    html('#task','<div class="prompt">'+icon('touch',23)+'<span>그림에서 찾아 눌러 봐요.'+num+'</span></div>'+btn('hint',icon('clue',18)+'힌트','hint'))
  }else if(page==='fork'){
    markers()
    html('#task','<div class="prompt">'+icon('touch',23)+'가고 싶은 길을 골라요.</div><div class="paths">'+btn('tap-garden',icon('flower')+'Garden','choice')+btn('tap-sky',icon('moon')+'Sky','choice')+'</div>')
  }else if(page==='words'){
    blocks()
  }else if(page==='voice'){
    html('#task',`<div class="call">${btn('mic',icon('mic')+'눌러서 말하기','gold')}${btn('together',icon('touch',18)+'마이크 없이 함께 말하기')}</div>`)
    note('목소리의 크기만 감지해요. 녹음은 남지 않아요.')
  }
}
function blocks(){
  const order=['am!','Here','I']
  html('#task','<div class="puzzle"><div>“나 여기 있어!”를 영어로 만들어요.</div><div class="slots">'+words.map((w,i)=>'<span>'+(i<step?w:'')+'</span>').join('')+
    '</div><div class="words">'+order.map(w=>btn('word-'+words.indexOf(w),w,'choice',words.indexOf(w)<step?'disabled':'')).join('')+'</div></div>')
}
function solve(key){
  if(busy)return
  const which=page==='search'?route:page
  if(!spots[which]?.[key])return
  const [x,y]=spots[which][key]
  if(page==='fork'){
    route=key
    go('search')
    return
  }
  if(key===target() || (page==='search' && key==='star2')){
    stopLine()
    busy=true
    magic.burst(x,y)
    if(page==='gate')sound.fx('knock',.86)
    else if(page==='moon')sound.fx('drop')
    else if(page==='map')sound.fx(key==='puddle'?'drop':key==='door'?'knock':'paper',.35)
    else sound.fx('bell',.65)
    if(page==='map') {step++; markers()}
    const feedback={gate:'톡톡! 안에 누구 있어요?',moon:'앗, 달 옆에 누가 있어요!',map:['','물웅덩이에서 출발!','대문을 지나서…','길을 찾았어요!'][step],search:'저 멀리서 빛이 보여요!'}
    note(feedback[page])
    wait(850,()=>{
      busy=false;misses=0
      if(page==='map' && step<3)speak(idx,1,step===1?'next':'last')
      else go({gate:'moon',moon:'reveal',map:'fork',search:'words'}[page])
    })
  }else wrong(key)
}
function wrong(key){
  if(!interactive() || busy || !target())return
  misses++
  if(page==='moon' && key==='high'){
    stopLine()
    sound.say('above',1,()=>{},()=>magic.cue('above'))
    note('하늘에 있는 달이네요. 물속도 볼까요?')
  }else note({gate:'톡톡 두드릴 수 있는 초록색 문을 찾아봐요.',moon:'루나의 손끝을 따라가 볼까요?',map:'지도 위에서 거꾸로 따라가 봐요.',search:route==='garden'?'종처럼 생긴 하얀 꽃이 어디 있죠?':'달보다 높은 곳의 별을 찾아봐요.'}[page])
  if(misses>=2)guide()
}
function guide(){
  const spot=spots[page==='search'?route:page]?.[target()]
  if(!spot || busy)return
  magic.guide(spot[0],spot[1])
  note('반짝이는 동그라미를 눌러 봐요.')
}

function word(i){
  if(busy || i<step)return
  if(i!==step){
    note(['‘여기’라는 뜻의 Here부터 시작해요.','‘나’를 뜻하는 I를 찾아봐요.','마지막은 am! 이에요.'][step])
    return
  }
  step++
  blocks()
  note('')
  magic.burst(.5,.47)
  sound.fx(step===3?'bell':'drop',step===3?.44:.23)
  if(step===3){
    busy=true
    stopLine()
    note('문장이 완성됐어요!')
    wait(950,()=>go('voice'))
  }
}
function mic(){
  stopLine()
  if(sound.listening){sound.cancelMic();task();return}
  html('#task',btn('mic',icon('mic')+'취소','choice')+btn('together','마이크 없이 말하기'))
  note('마이크 사용을 허용해 주세요.')
  sound.listen(()=>{
    html('#task',`<div class="listening"><div class="meter"><i></i></div>${btn('mic','듣고 있어요 · 취소','plain')}</div>`)
    note('Here I am! 핍의 빛을 밝혀 줘요.')
  },status=>{
    if(status==='ok')go('ending')
    else{
      task()
      note(status==='quiet'?'잘 들리지 않았어요. 다시 해 보거나 마이크 없이 함께 말해요.':'마이크를 켤 수 없어요. 마이크 없이 함께 말해요.')
    }
  })
}
function finish(){
  unlock(route)
  const other=route==='garden'?'sky':'garden'
  html('#speech',`<div class="who">${icon(routeIcon[route])} ${routeName[route]} 결말</div><h2>핍이 가족을 찾았어요!</h2>
    <p>${endings.size===2?'두 길을 모두 밝혔어요.':'내 책장에 첫 번째 결말을 담았어요.'}</p>`)
  html('#task',`<div class="column">${btn('review',icon('replay')+'영어로 떠올리기','gold')}${btn('relive-'+route,icon('play',17)+'영화처럼 다시 보기','choice')}${btn('fork',icon(routeIcon[other])+routeName[other]+' 길도 가 보기')}</div>`)
  html('#previous','')
}
function modal(title,content){
  wasReading=page!=='cover' && page!=='finish' && !paused && !busy
  if(sound.listening){sound.cancelMic();task()}
  if(!busy){stopLine();sound.hush()}
  html('#sheet',`<div class="dialogTitle"><h2>${title}</h2>${btn('close',icon('cross'),'round','aria-label="닫기"')}</div>${content}`)
  dialog.setAttribute('aria-label',title)
  dialog.showModal()
}
function close(resume=true){
  if(!dialog.open)return
  dialog.close()
  if(!busy) sound.stop()
  if(resume && wasReading && !busy)speak(idx,1,line===sequence[idx]?'':line)
  wasReading=false
}
function shelf(){
  modal('내 책장',`<p>루나와 두 개의 달 · 결말 ${endings.size} / 2</p>
    <div class="shelf">${['garden','sky'].map(id=>btn('relive-'+id,`<img src="${images['ending-'+id].src}" alt=""><span>${icon(endings.has(id)?'play':'lock',15)} ${routeName[id]}</span>`,'stamp',endings.has(id)?'':'disabled')).join('')}</div>
    <p>${endings.size?'그림을 누르면 고른 이야기가 처음부터 영화처럼 이어져요.':'이야기 속에서 길을 골라 결말을 모아요.'}</p>${endings.size?btn('fork','두 갈래 길에서 시작하기 '+icon('right',18),'gold'):''}`)
}
function settings(){
  modal('이야기 설정',`<div id="preferences"></div>
    <p>그림을 눌러 이야기를 이어 가요. 말하기는 마이크 없이도 할 수 있어요.</p>
    <div class="bottom">${btn('cover',icon('book')+'표지로') + (embedded?btn('home',icon('door')+'활동 선택'):'')+(signed?btn('logout','로그아웃'):'')}</div>`)
  preferences()
}
function preferences(){
  html('#preferences',[['music','배경음악',sound.music],['kor','한국어 뜻 항상 보기',showKo],['en','영어 자막 가리고 듣기',hideEn]].map(([key,title,on])=>
    btn(key,title+'<i></i>','pref',`role="switch" aria-checked="${on}"`)).join(''))
}
function review(){
  quiz=0
  modal('영어로 떠올리기','<div id="practice"></div>')
  question()
}
function question(){
  const id=['quiz','recall'][quiz]
  if(!id){
    html('#practice',`<h3>두 문장을 모두 찾았어요!</h3>${['water','call'].map(k=>btn('hear-'+k,icon('audio')+lines[k][1],'choice')).join('')}${btn('close','이야기로 돌아가기','gold')}`)
    return
  }
  const options=quiz?['call','water']:['cloud','water']
  html('#practice',`<p>${quiz+1} / 2</p><h3 lang="en">${lines[id][1]}</h3>${btn('hear-'+id,icon('audio',18)+'다시 듣기') + options.map(k=>btn('answer-'+k,lines[k][1],'choice')).join('')}<p role="status" id="help">${showKo?lines[id][2]:''}</p>`)
  sound.say(id,1,()=>{})
}
function answer(k){
  if(quiz>=2)return
  if(k!==['water','call'][quiz]){
    text('#help',[ '물웅덩이에서 핍을 만났어요.','핍은 “나 여기 있어!”라고 외쳤어요.'][quiz])
    return
  }
  const current=quiz
  text('#help','맞았어요! '+lines[k][2])
  const advance=()=>{if(dialog.open && $('#practice') && quiz===current){quiz++;question()}}
  $('#practice').querySelectorAll('button').forEach(b=>b.disabled=true)
  if(!sound.say(k,1,advance))advance()
}
function exit(kind){
  close(false);cancel();sound.pause()
  if(!embedded) cover()
  else report(kind)
}
function action(act){
  if(!act)return
  if(['prev','forward','rewind','again','slow','fork','cover'].includes(act))sound.hush()
  if(act==='close')return close()
  if(act==='home'||act==='logout')return exit(act)
  if(act==='cover'){close(false);cover();return}
  if(act==='fork'||act.startsWith('relive-')){
    close(false)
    if(act!=='fork')return movie(act.slice(7))
    route=''
    sound.start();history.length=0
    return go('fork',false)
  }
  if(act==='prev')return back()
  if(act==='review')return review()
  if(act.startsWith('answer-'))return answer(act.slice(7))
  if(act.startsWith('hear-'))return sound.say(act.slice(5),1,()=>{})
  if(['music','kor','en'].includes(act)){
    if(act==='music')sound.setMusic(!sound.music)
    if(act==='kor')showKo=mean=!showKo
    if(act==='en')hideEn=!hideEn
    preferences()
    $('[data-do="'+act+'"]').focus()
    if(page!=='cover' && page!=='finish'){displayLine();controls()}
    return
  }
  if(busy)return
  if(act==='shelf')return shelf()
  if(act==='hint')return guide()
  if(act.startsWith('tap-'))return solve(act.slice(4))
  if(act.startsWith('word-'))return word(Number(act.slice(5)))
  if(act==='mic')return mic()
  if(act==='together'){
    cancel();busy=true
    note('함께 말해요. Here I am!')
    magic.power(1)
    sound.say('call',.86,()=>{},()=>magic.cue('call',.86))
    wait(1000*window.storyActing.call.duration/.86+300,()=>go('ending'))
    return
  }
  if(act==='peek'){peek=true;displayLine();return}
  if(act==='meaning'){mean=!mean;displayLine();controls();return}
  if(act==='hold'){
    paused=!paused
    if(paused){stopLine();sound.hush();move?.pause();task()}
    else speak(idx)
    return
  }
  if(act==='rewind' && idx>0){
    paused=false
    return speak(idx-1)
  }
  if(act==='forward'){
    paused=false
    if(idx<sequence.length-1)speak(idx+1)
    else go(page==='movie'||page==='ending'?'finish':'map')
    return
  }
  if(act==='again'||act==='slow'){
    sound.cancelMic()
    if(sound.muted){sound.setMute(false);soundButton()}
    paused=false
    speak(idx,act==='slow'?.74:1,line===sequence[idx]?'':line)
  }
}
function init(){
  for(let i=0;i<65;i++){
    const dot=document.createElement('i')
    dot.style.cssText=`left:${(i*67.13)%100}%;top:${(i*i*73.94+23)%100}%;opacity:${.15+i%5*.09};transform:scale(${.46+(i%7)*.16})`
    if(i%8===1)dot.className='diamond'
    $('#dust').append(dot)
  }
  html('#start',icon('play',20)+'이야기 시작')
  html('#settings',icon('tune',21))
  soundButton()
  $('#start').onclick=()=>{history.length=0;sound.start();go('gate')}
  $('#home').onclick=()=>{if(page==='cover')exit('home');else cover()}
  $('#settings').onclick=()=>{if(!busy)settings()}
  $('#sound').onclick=()=>{
    sound.setMute(!sound.muted);soundButton()
    if(!busy && page!=='cover' && page!=='finish' && !sound.listening){
      if(paused)displayLine()
      else speak(idx,1,line===sequence[idx]?'':line)
    }
  }
  document.addEventListener('click',e=>{
    const b=e.target.closest('button[data-do]')
    if(b){if(!b.disabled)action(b.dataset.do);return}
    if(e.target===$('#landmarks') && interactive() && !busy)wrong('')
    if(e.target===dialog)close()
  })
  dialog.addEventListener('cancel',e=>{e.preventDefault();close()})
  window.addEventListener('pagehide',()=>{cancel();sound.pause()})
  document.addEventListener('visibilitychange',()=>{
    if(page==='cover')return
    if(document.hidden){
      if(sound.listening){sound.cancelMic();task()}
      sound.pause()
      if(!busy && page!=='finish' && !dialog.open){stopLine();paused=true;task()}
    }else sound.start()
  })
  cover()
}
init()
})();

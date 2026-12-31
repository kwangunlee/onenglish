// Only transitions go to Python. Demo, help and playback stay in this browser.
export default function({parentElement,data:d,setTriggerValue}){
  const root=parentElement.querySelector('#oe')
  root.releaseLesson?.()
  root.dataset.localVoice=String(Boolean(d.local_voice))
  const $=s=>root.querySelector(s), all=s=>[...root.querySelectorAll(s)]
  const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c])
  const paths={
    arrow:'M4 12h16m-6-6 6 6-6 6',back:'M20 12H4m6-6-6 6 6 6',
    mic:'M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0ZM5 11v1a7 7 0 0 0 14 0v-1M12 19v3m-3 0h6',
    stop:'M6 6h12v12H6z',audio:'M3 9h4l5-4v14l-5-4H3zM16 9q3 3 0 6m3-9q6 6 0 12',
    chat:'M4 18a9 9 0 1 1 5 3l-6 1zM8 10h8m-8 4h5',
    star:'M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z',
    lesson:'M2 9l10-5 10 5-10 5z M6 11v6q6 5 12 0v-6M22 9v8',
    key:'M3 5h18v14H3ZM7 10h.1m3.9 0h.1m3.9 0h.1M8 14h8',
    lock:'M5 10h14v11H5ZM8 10V7a4 4 0 0 1 8 0v3m-4 4v3',
    user:'M8 7a4 4 0 1 0 8 0 4 4 0 1 0-8 0zM4 21a8 7 0 0 1 16 0',
    light:'M9 17c0-3-4-4-4-8a7 7 0 0 1 14 0c0 4-4 5-4 8zM10 21h4',
    forest:'M9 2 3 11h3L2 17h14l-4-6h3zM9 17v5m7-14 5 7h-2l3 4h-5m1 0v3',
    moon:'M16 21A9 9 0 1 1 10 4a10 10 0 0 0 9 14zM17 2v7m-3.5-3.5h7M21 11v3m-1.5-1.5h3',
    exit:'M10 4H4v16h6m0-8h12m-4-4 4 4-4 4',check:'M4 12l5 5L20 6',
    send:'M3 4l18 8-18 8 3-8zM6 12h14',play:'M7 4v16l13-8z',
    flag:'M5 22V4q4-3 8 0t7 0v10q-4 3-7 0t-8 0',
    clock:'M12 3a9 9 0 1 0 .01 0M12 7v5l3 2',
  }
  const icon=(id,n=20)=>`<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[id]}"/></svg>`
  const brand=`<div class="brand"><span class="bulb" aria-hidden="true"></span><span>On<span>English</span></span></div>`
  const btn=(kind,label,cls='quiet')=>`<button type="button" class="${cls}" data-action="${kind}">${label}</button>`
  const portrait=f=>`<div class="portrait ${esc(f.id)}" role="img" aria-label="${esc(f.name)}"></div>`
  const note=text=>`<div class="notice" role="status" ${text?'':'hidden'}>${esc(text)}</div>`
  function notice(text){
    if($('.notice')){ $('.notice').textContent=text; $('.notice').hidden=!text }
  }
  const nav=actions=>`<nav>${brand}<div class="row">${actions}</div></nav>`
  const logout=btn('logout',icon('exit')+(d.signed?'로그아웃':'체험 종료'))
  function header(){
    if(d.screen==='profiles')return nav(btn('teacher',icon('lesson')+'선생님'))
    if(d.screen==='chat')return nav(btn('end',icon('flag')+(d.demo?'체험 나가기':'대화 끝내기'),'outline'))
    return nav((d.demo&&d.signed?btn('leave_demo',icon('back')+'내 활동'):'')+
      (d.records&&!d.demo?btn('records',icon('lock',17)+'보호자'):'')+logout)
  }
  let busy=false, disposed=false, player, media, timer, recorder, url, request=0, idle
  let playback=0, openingMic=false, actor
  const exampleRate=.94
  const fallback=typeof d.clip_fallback==='string'?d.clip_fallback.trim():''
  const mp3=value=>typeof value==='string'&&value?`data:audio/${value.startsWith('UklG')?'wav':'mpeg'};base64,${value}`:'' // UklG = RIFF
  const lockPlayback=locked=>all('[data-action=play],[data-action=slow],[data-hint]').forEach(b=>b.disabled=locked)
  function cleanupMic(){
    clearInterval(timer)
    if(media)actor?.listen(null)
    media?.getTracks().forEach(t=>t.stop())
    if(openingMic||media)lockPlayback(false)
    openingMic=false
    media=null
  }
  function quiet(){
    // A canceled play() promise or utterance may settle after its replacement starts.
    playback++
    actor?.quiet()
    if(player){
      player.onended=null
      player.pause()
      player=null
    }
    window.speechSynthesis?.cancel()
    root.classList.remove('playing')
  }
  function stop(){
    request++
    quiet()
    if(recorder)recorder.onstop=null
    cleanupMic()
    if(url)URL.revokeObjectURL(url)
    url=null
  }
  function send(kind,params={},message='잠시만 기다려 주세요'){
    if(busy||disposed)return
    busy=true
    stop()
    root.setAttribute('aria-busy','true')
    if(actor&&['voice','text','listen'].includes(kind)){
      actor.think()
      const waiting=$('.reply-wait')
      waiting.textContent=message
      waiting.hidden=false
      all('button,input').forEach(el=>el.disabled=true)
    }else root.insertAdjacentHTML('beforeend',`<div class="busy${kind==='start'?' entering':''}" role="status"><div><span></span>${esc(message)}</div></div>`)
    setTriggerValue('action',{page:d.page,kind,...params})
  }
  function welcome(signup=false,name=d.entry,error=d.error){
    root.innerHTML=header()+`<section class="welcome">
      <div class="cover" role="img" aria-label="인사하는 루나, 로키, 모찌, 줌"></div>
      <div class="login">
        <div class="eyebrow">${icon('chat',17)} 온잉글리시 영어회화</div>
        <h1>${signup?'첫 만남을 준비해요':'반가워요!'}</h1>
        <p>${signup?'친구들이 부를 별명을 정해 주세요.':'오늘은 어떤 이야기를 나눌까요?'}</p>
        <form autocomplete="off">
          <label for="name">별명</label>
          <div class="field">${icon('user')}<input id="name" required maxlength="${signup?16:80}" value="${esc(name)}" placeholder="${signup?'실명 대신 별명을 써 주세요':'공부방에서 쓰는 이름'}" autocomplete="off"></div>
          <label for="pass">비밀번호</label>
          <div class="field">${icon('lock')}<input id="pass" type="password" required maxlength="256" minlength="${signup?4:1}" placeholder="${signup?'네 글자 이상':'비밀번호를 입력해 주세요'}" autocomplete="new-password"></div>
          ${note(error)}
          <button class="primary full" type="submit">${signup?'등록하고 시작하기':'공부방 입장'} ${icon('arrow')}</button>
        </form>
        ${signup?'':btn('demo',icon('play',17)+'로그인 없이 체험하기','outline full')}
        ${d.allow_signup?btn('switch',signup?'이미 별명이 있어요':'처음이에요 · 별명 만들기','link full'):''}
      </div></section><footer>${icon('lock',15)} 수업이 끝나면 로그아웃해 주세요.${d.version?' · v'+esc(d.version):''}</footer>`
    $('form').onsubmit=e=>{
      e.preventDefault()
      const password=$('#pass').value
      $('#pass').value=''
      send(signup?'signup':'login',{name:$('#name').value,password},'공부방에 들어가고 있어요')
    }
    const toggle=$('[data-action=switch]')
    if(toggle)toggle.onclick=()=>welcome(!signup,'','')
  }

  function goalLine(m){
    const words=m.words.map(w=>`<span class="word ${m.used.includes(w)?'used':''}">${m.used.includes(w)?icon('check',14):''}${esc(w)}</span>`).join('')
    return `<div class="mission"><b>${icon('flag')} ${m.achieved?'목표 달성':'오늘의 미션'} · ${esc(m.topic)}</b>${words?`<div class="row">${words} <small>${m.used.length} / ${m.need}개</small></div>`:''}</div>`
  }
  function home(){
    const demo=d.demo
    let topic='day'
    const pick=demo?'':d.mission?goalLine(d.mission):`<div class="topics" role="group" aria-label="대화 주제">${Object.entries(d.topics).map(([id,title])=>`<button data-topic="${id}" aria-pressed="${id==='day'}">${esc(title)}</button>`).join('')}</div>`
    const canStart=demo||d.has_chat
    root.innerHTML=header()+`<section class="home">
      <div class="eyebrow">${icon(demo?'play':'chat',17)} ${demo?'온잉글리시 체험':esc(d.name)+'의 영어 시간'}</div>
      <h1>${demo?'무엇부터 해 볼까요?':'오늘은 누구와 이야기할까요?'}</h1>
      ${demo?'<p>친구와 영어로 세 문장을 연습해 봐요.</p>':canStart?pick:'<p>AI 연결을 준비 중이에요. 지금은 체험 대화와 영어 동화, 단어 탐험을 할 수 있어요.</p>'}
      ${note(d.error)}
      <div class="friends ${d.friends.length===1?'single':''}">${d.friends.map(f=>`
        <button class="friend" data-friend="${esc(f.id)}">${portrait(f)}
          <div class="label"><div><strong>${esc(f.name)}</strong><small>${esc(demo?d.scenes[f.id]:f.tagline_ko)}</small></div>${icon('arrow',22)}</div>
        </button>`).join('')}</div>
      <div class="adventures">
        <button class="trail story" data-action="story"><span class="badge">${icon('moon',33)}</span><div><b>영어 동화 <span lang="en">Story Quest</span></b><small>루나와 두 개의 달 · 결말을 골라 봐요.</small></div>${icon('arrow',24)}</button>
        <button class="trail" data-action="trails"><span class="badge">${icon('forest',34)}</span><div><b>단어 탐험 <span lang="en">Word Trails</span></b><small>숨은 단어를 찾고 문장으로 들어 봐요.</small></div>${icon('arrow',24)}</button>
      </div>
      ${d.practice?`<div class="review"><div><small>지난 대화에서 한 번 더</small><b lang="en">${esc(d.practice)}</b></div>${btn('listen-review',icon('audio')+' 듣기','outline')}</div>`:''}
      <div class="footnote">${demo?'체험에서는 대화와 게임 점수가 저장되지 않아요.':'AI 친구와 나눈 대화 글은 선생님이 볼 수 있어요. 전화번호와 주소는 말하지 않기로 해요.'}</div>
    </section>`
    all('[data-topic]').forEach(el=>el.onclick=()=>{
      topic=el.dataset.topic
      all('[data-topic]').forEach(t=>t.setAttribute('aria-pressed',t===el))
    })
    all('[data-friend]').forEach(el=>el.onclick=()=>{
      if(!canStart)return send('practice',{friend:el.dataset.friend})
      send('start',{friend:el.dataset.friend,topic},el.querySelector('strong').textContent+' 만나러 가는 중…')
    })
  }
  function speak(text,speed=1,src='',index=null){
    if(disposed||busy||openingMic||media)return
    quiet()
    // Signed examples use the character voice. A fallback response has no index,
    // so a missing device voice cannot send another request to the server.
    if(!src && index!==null && d.signed && !d.demo){
      return send('listen',{index,draft:$('#message')?.value||''},'소리를 준비하고 있어요…')
    }
    const id=playback
    const current=()=>!disposed&&id===playback
    const done=()=>{if(current()){root.classList.remove('playing');actor?.quiet()}}
    const failed=()=>{if(current()){done();notice('기기에서 영어 음성을 찾지 못했어요. 글을 보며 연습해 주세요.')}}
    root.classList.add('playing')
    if(src){
      player=new Audio(src)
      player.preservesPitch=true
      player.playbackRate=speed
      player.onplaying=()=>{if(current())actor?.say(player,src,src===url)}
      player.onended=done
      player.play().catch(error=>{
        if(!current())return
        done()
        if(error.name!=='AbortError')notice('듣기 버튼을 한 번 눌러 주세요.')
      })
      return
    }
    const voices=window.speechSynthesis?.getVoices()||[]
    const voice=voices.find(v=>v.localService&&v.lang.startsWith('en-US'))||voices.find(v=>v.localService&&v.lang.startsWith('en'))
    if(!voice)return failed()
    const line=new SpeechSynthesisUtterance(text)
    line.voice=voice
    line.lang=voice.lang
    line.rate=speed
    line.onstart=()=>{if(current())actor?.say(null)}
    line.onend=done
    line.onerror=e=>['interrupted','canceled'].includes(e.error)?done():failed()
    window.speechSynthesis.speak(line)
  }
  window.speechSynthesis?.getVoices()
  const practice=[]
  const clip=(n,k)=>{
    const key=d.friend.id+'-'+n+'-'+k
    return d.practice_clips?.[key]||'./app/static/practice/'+key+'.mp3'
  }
  const last=arr=>arr[arr.length-1]
  const actorMarkup=()=>`<div class="actor">
            <button type="button" class="portrait ${esc(d.friend.id)}" aria-label="${esc(d.friend.name)}에게 인사하기">
              <canvas hidden aria-hidden="true"></canvas>
            </button>
            <button type="button" hidden class="dimension" aria-label="2D로 보기">2D</button>
            <button type="button" hidden class="motion" aria-label="캐릭터 움직임 멈추기"><span></span></button>
            <strong>${esc(d.friend.name)}<span class="turn-label"></span></strong>
          </div>`
  function mountActor(options){
    try{
      actor=companion($('.actor canvas'),d.friend.id,options)
    }catch{
      // Preserve the portrait and the controls for the lesson if rendering fails.
      for(const el of all('.actor canvas, .actor .motion, .actor .dimension'))el.hidden=true
      $('.actor .portrait').disabled=true
    }
  }
  function chat(){
    actor?.close()
    actor=null
    const demo=d.demo
    const count=demo?practice.length:d.count
    const [line,meaning,...hints]=demo?d.rows[count]:[last(d.messages).content,d.meaning,...d.hints]
    const history=demo?[]:d.messages.slice(0,-1)
    const previous=demo?last(practice):last(history)?.content
    const goal=d.mission
    const remaining=goal?.words.filter(w=>!goal.used.includes(w))||[]
    root.innerHTML=header()+`
      <section class="chat">
        <div class="row status"><b>${icon('chat')} ${demo?'체험 · ':''}${esc(d.title)}</b>
          <div class="progress" aria-label="답한 횟수 ${count}번">${[1,2,3].map(i=>`<i class="${count>=i?'gold':''}">${icon('star',22)}</i>`).join('')}${count>=3?`${count}번 대답했어요`:`${count} / 3`}</div></div>
        ${goal&&(remaining.length||goal.achieved)?`<div class="goal-tip">${goal.achieved?'오늘의 미션을 해냈어요!':'써 볼 단어 · '+esc(remaining.slice(0,4).join('  ·  '))}</div>`:''}
        <section class="stage">
          ${actorMarkup()}
          <div class="speech">
            ${previous?`<div class="said">나 <span lang="en">${esc(previous)}</span></div>`:''}
            <div class="line" lang="en" aria-live="polite">${esc(line)}</div>
            <div class="reply-wait" role="status" hidden></div>
            <div class="translation" hidden>${esc(meaning)}</div>
            <div class="tools">
              ${btn('play',icon('audio',18)+'듣기','tool')}
              ${btn('slow',icon('clock',18)+'천천히','tool')}
              ${meaning?btn('meaning','<span class="hangul" aria-hidden="true">가</span>뜻 보기','tool'):''}
              ${!demo&&hints.length?btn('help',icon('light',18)+'힌트','tool help'):''}
            </div>
            ${d.voice_missing?'<small>친구의 목소리 대신 기기 음성으로 들을 수 있어요.</small>':''}
            <div class="hints" hidden><small>이렇게 대답해 볼까요? 눌러서 들어 보세요.</small>${hints.map((hint,i)=>`<button lang="en" data-hint="${i}">${icon('audio',17)} ${esc(hint)}</button>`).join('')}</div>
          </div>
        </section>
        ${note(d.error)}
        <div class="controls">
          ${demo?`<p>따라 말하고, 답을 골라 보세요.</p><div class="choices">${hints.map((answer,i)=>`<button class="outline" data-choice="${i}" lang="en">${esc(answer)} ${icon('arrow',17)}</button>`).join('')}</div>`:''}
          <div class="row microphone">${btn('mic',icon('mic',28)+(demo?'내 목소리 연습':'눌러서 말하기'),'primary record')}
            <button data-action="cancel" class="quiet" hidden>녹음 취소</button></div>
          <small class="guide">${demo?'녹음은 기기에서만 재생돼요.':'다 말하면 한 번 더 눌러 보내세요. 최대 30초예요.'}</small>
          ${demo?'':`<form class="type"><label for="message">${icon('key')}</label><input id="message" aria-label="글로 대답하기" autocomplete="off" required maxlength="500" placeholder="글로 대답해도 좋아요"><button aria-label="보내기">${icon('send',21)}</button></form>`}
        </div>
        ${!demo&&history.length?`<details><summary>최근 대화</summary>${history.map(m=>`<p><b>${m.role==='user'?'나':esc(d.friend.name)}</b> ${esc(m.content)}</p>`).join('')}</details>`:''}
      </section>`
    const fresh=!d.clip&&!fallback&&!d.error
    mountActor({
      greet:fresh&&!count,answered:fresh&&count>0,line,previous:previous||'',
      prompt:demo?d.rows[count-1]?.[0]:history.at(-2)?.content,
      mood:d.mood||'',success:fresh&&(count===3||d.new_achievement)
    })
    const play=speed=>speak(line,speed,demo?clip(count,0):mp3(d.audio))
    $('[data-action=play]').onclick=()=>play(1)
    $('[data-action=slow]').onclick=()=>play(.85)
    function toggle(key,target){
      const b=$('[data-action='+key+']')
      if(!b)return
      b.setAttribute('aria-expanded','false')
      b.onclick=()=>{const t=$(target);t.hidden=!t.hidden;b.setAttribute('aria-expanded',!t.hidden)}
    }
    toggle('help','.hints')
    toggle('meaning','.translation')
    all('[data-hint]').forEach(b=>b.onclick=()=>{
      const i=Number(b.dataset.hint)
      const src=d.signed&&!demo?mp3(d.hint_audio?.[i]):''
      speak(hints[i],exampleRate,src,i)
    })
    all('[data-choice]').forEach(b=>b.onclick=()=>{
      stop()
      practice.push(hints[b.dataset.choice])
      if(practice.length===d.rows.length){summary();root.scrollIntoView({block:'start'})}
      else chat()
    })
    if(!demo && d.draft)$('#message').value=d.draft
    if(!demo)$('.type').onsubmit=e=>{
      e.preventDefault()
      const text=$('#message').value.trim()
      if(text&&!media)send('text',{text},'답을 생각하고 있어요…')
    }
    $('[data-action=mic]').onclick=mic
    $('[data-action=cancel]').onclick=()=>{stop();ready()}
    if(d.clip||fallback)$('[data-action=help]')?.click()
    else if(!d.error&&(d.audio||demo))play(1)
  }

  function ready(){
    const button=$('.record')
    if(!button)return
    button.disabled=false
    button.innerHTML=icon('mic',28)+(d.demo?'내 목소리 연습':'눌러서 말하기')
    button.classList.remove('recording')
    $('[data-action=cancel]').hidden=true
    $('.guide').textContent=d.demo?'녹음은 기기에서만 재생돼요.':'다 말하면 한 번 더 눌러 보내세요. 최대 30초예요.'
  }
  // The server's silence filter expects little-endian mono 16-bit PCM.
  function wav64(audio){
    const samples=audio.getChannelData(0)
    const size=samples.length*2
    const out=new DataView(new ArrayBuffer(44+size))
    const tag=(offset,value)=>[...value].forEach((c,i)=>out.setUint8(offset+i,c.charCodeAt(0)))
    tag(0,'RIFF'); tag(8,'WAVEfmt '); tag(36,'data')
    for(const [i,n] of [[4,size+36],[16,16],[24,16000],[28,32000],[40,size]])out.setUint32(i,n,true)
    for(const [i,n] of [[20,1],[22,1],[32,2],[34,16]])out.setUint16(i,n,true)
    samples.forEach((x,i)=>out.setInt16(44+i*2,Math.max(-1,Math.min(1,x))*32767,true))
    const bytes=new Uint8Array(out.buffer)
    let s=''
    for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192))
    return btoa(s)
  }
  async function mic(){
    if(disposed||busy||openingMic)return
    const button=$('.record')
    if(recorder?.state==='recording'){
      button.disabled=true
      recorder.stop()
      return
    }
    stop()
    const id=request
    openingMic=true
    lockPlayback(true)
    const failed=()=>{
      if(id!==request)return
      stop()
      ready()
      notice('녹음할 수 없어요. 마이크 권한과 연결 상태를 확인해 주세요.')
    }
    notice('')
    button.disabled=true
    button.textContent='마이크 준비 중…'
    $('[data-action=cancel]').hidden=false
    try{
      const stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:false})
      if(id!==request){stream.getTracks().forEach(t=>t.stop());return}
      quiet()
      media=stream
      openingMic=false
      const chunks=[]
      recorder=new MediaRecorder(stream)
      recorder.ondataavailable=e=>chunks.push(e.data)
      recorder.onerror=failed
      recorder.onstop=async()=>{
        cleanupMic()
        try{
          const blob=new Blob(chunks,{type:recorder.mimeType})
          if(d.demo){
            ready()
            url=URL.createObjectURL(blob)
            speak('',1,url)
            return
          }
          button.textContent='듣고 있어요…'
          const offline=new OfflineAudioContext(1,1,16000)
          const audio=await offline.decodeAudioData(await blob.arrayBuffer())
          if(id!==request)return
          send('voice',{wav:wav64(audio)},'듣고 있어요…')
        }catch{failed()}
      }
      recorder.start()
      actor?.listen(stream)
      const start=Date.now()
      button.disabled=false
      button.classList.add('recording')
      button.innerHTML=icon('stop',24)+(d.demo?'멈추고 듣기':'멈추고 보내기')
      const tick=()=>{
        const left=Math.ceil(30-(Date.now()-start)/1000)
        $('.guide').textContent='녹음 중 · '+left+'초 남았어요'
        if(left<=0&&recorder.state==='recording')recorder.stop()
      }
      tick()
      timer=setInterval(tick,250)
    }catch{failed()}
  }
  function summary(){
    actor?.close()
    actor=null
    const lines=d.demo?practice:d.lines
    root.innerHTML=nav(logout)+`<section class="summary">
      ${actorMarkup()}
      <div class="eyebrow">${icon('star')} ${esc(d.title)} · ${d.demo?'체험 완료':'오늘의 대화'}</div>
      <h1>${d.demo?'세 문장을 연습했어요!':`${d.count}번 대답했어요!`}</h1>
      <p>${d.demo?'체험 대화는 저장되지 않아요.':`목소리로 ${d.voice}번 · 글로 ${d.count-d.voice}번`}</p>
      ${d.mission?goalLine(d.mission):''}
      ${note(d.error||(d.goal_warning?'대화는 저장했지만 목표 결과를 저장하지 못했어요. 선생님께 알려 주세요.':d.warning?'대화는 저장했어요. 오늘의 복습 표현은 만들지 못했어요.':''))}
      <div class="recap">
        <small>${d.demo?'내가 고른 표현':'내가 한 말'} · 눌러서 듣고 따라 해 봐요</small>
        ${lines.map((line,i)=>`<button data-replay="${i}" lang="en">${icon('audio')} ${esc(line)}</button>`).join('')}
        ${d.review?`<div class="recast"><small>한 번 더 연습하기</small><button data-replay="${lines.length}" lang="en">${icon('audio')} ${esc(d.review.en)}</button><p>${esc(d.review.ko)}</p></div>`:''}
      </div>
      ${btn(d.demo?'end':'home','활동 선택으로 '+icon('arrow'),'primary full')}
    </section>`
    // Celebrate on the result card itself. The child can replay an example
    // or leave right away without waiting for a separate applause screen.
    const completed=d.demo||d.count>=3||d.mission?.achieved
    mountActor({review:true,answered:!d.clip&&!fallback&&!d.error,success:completed,line:'',
      previous:last(lines)||'',mood:completed?'happy':'gentle'})
    all('[data-replay]').forEach(b=>b.onclick=()=>{
      const i=Number(b.dataset.replay)
      const src=d.demo?clip(i,d.rows[i].indexOf(lines[i])):''
      speak(lines[i]||d.review?.en,exampleRate,src,i)
    })
  }
  root.onclick=e=>{
    const kind=e.target.closest('button')?.dataset.action
    if(kind==='listen-review')speak(d.practice,exampleRate,'',0)
    if(kind==='end')send(kind,{},d.demo?'친구들에게 돌아갈게요':'대화를 정리하고 있어요…')
    if(['home','demo','story','trails','records','logout','teacher','leave_demo'].includes(kind))send(kind)
  }
  root.removeAttribute('aria-busy')
  if(d.screen==='profiles')welcome(d.signup)
  if(d.screen==='characters')home()
  if(d.screen==='chat')chat()
  if(d.screen==='summary')summary()
  if(d.clip)speak('',exampleRate,mp3(d.clip))
  else if(fallback)speak(fallback,exampleRate)
  if(!d.error)root.scrollIntoView({block:'start'})
  const activity=()=>{
    clearTimeout(idle)
    if(d.signed)idle=setTimeout(()=>send('logout'),15*60000)
  }
  const hide=()=>{if(document.hidden){stop();ready()}}
  activity()
  root.addEventListener('pointerdown',activity)
  root.addEventListener('keydown',activity)
  document.addEventListener('visibilitychange',hide)
  return root.releaseLesson=()=>{
    if(disposed)return
    disposed=true
    actor?.close()
    actor=null
    clearTimeout(idle)
    root.removeEventListener('pointerdown',activity)
    root.removeEventListener('keydown',activity)
    document.removeEventListener('visibilitychange',hide)
    stop()
  }
}

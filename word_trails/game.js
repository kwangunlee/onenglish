"use strict";

const tints = ["#ffce50","#ffafc6","#ffd8a1","#f1cdee","#fff09a","#ffbb96"];
const posterSky = (course,index) => index===0 ? "#ffe3a0" : course.sky;
const $ = id => document.getElementById(id);
const rounds = new Map();
let selectedTrail = 0, activePointer = null;
let anchor = null, cursor = null, keyboardCell = 0, hintWord = null, showEnds = false;
let player = null, sound = true;
try {
  sound = localStorage.getItem("onenglish.wordtrails.sound") !== "off";
} catch {}
const trail = () => trails[selectedTrail];
const round = () => rounds.get(selectedTrail);

function shuffle(values) {
  const list = [...values];
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

function buildPuzzle(course, targets) {
  const n = course.size, letters = Array(n*n).fill(""), paths = {};
  const entries = shuffle(targets).sort((a,b) => b[0].length - a[0].length);
  for (const [word] of entries) {
    const options = [];
    for (let r=0; r<n; r++) for (let c=0; c<n; c++) {
      for (const [dy,dx] of course.directions) {
        const endR = r+dy*(word.length-1), endC = c+dx*(word.length-1);
        if (endR<0 || endC<0 || endR>=n || endC>=n) continue;
        const path = Array.from(word, (_,i) => (r+dy*i)*n+c+dx*i);
        if (path.every((p,i) => !letters[p] || letters[p]===word[i])) options.push(path);
      }
    }
    if (!options.length) {
      // Separate rows always fit every word in these courses.
      letters.fill("");
      const rows = shuffle(Array.from({length:n},(_,i)=>i));
      entries.forEach(([w],i) => {
        const start = rows[i]*n + Math.floor(Math.random()*(n-w.length+1));
        paths[w] = Array.from(w, (ch,j) => { letters[start+j]=ch; return start+j });
      });
      break;
    }
    const path = options[Math.floor(Math.random()*options.length)];
    path.forEach((p,i) => letters[p]=word[i]);
    paths[word] = path;
  }
  return {letters:letters.map(ch => ch || String.fromCharCode(65+Math.floor(Math.random()*26))), paths};
}

function newRound(index) {
  const course = trails[index], plan = plans[index];
  const entries = Object.keys(plan.options).map(word => course.entries.find(e => e[0]===word));
  return { ...buildPuzzle(course, entries), entries, id:plan.id, options:plan.options,
    attempts:{}, found:new Map(), phase:"search", note:null, queue:shuffle(entries),
    question:0, firstTry:0, missed:new Set(), answered:false,
    review:new Set(review.filter(word=>word in plan.options)) };
}

function make(tag, text, style="") {
  const el = document.createElement(tag);
  el.className=style;
  el.textContent=text;
  return el;
}
function makeButton(label, handler, style="quiet") {
  const b=make("button",label,style);
  b.type="button"; b.onclick=handler;
  return b;
}
function stopAudio() {
  if (player) { player.pause(); player = null }
}
function playAudio(path, rate=1) {
  stopAudio();
  if (!sound) return;
  const audio = new Audio(path);
  player = audio;
  audio.playbackRate=rate;
  audio.play().catch(() => {
    if (player===audio) $("feedback").textContent="발음을 재생할 수 없어요. 글을 보고 소리 내어 읽어 봐요.";
  });
}
function sentence(entry) {
  return entry[2].replace("___", entry[0]==="EARTH" ? "Earth" : entry[0].toLowerCase());
}
function playSentence(entry, rate=1) {
  playAudio("voice/sentences/"+entry[0].toLowerCase()+".mp3", rate);
}
function listenWord(entry) {
  playAudio("voice/words/"+entry[0].toLowerCase()+".mp3");
  round().note=entry;
  renderNote();
}
function renderNote() {
  const entry=round().note;
  $("note-title").textContent=entry ? entry[0]+" · "+entry[1] : "오늘의 문장";
  $("note-listen").hidden=!entry;
  $("note-listen").disabled=!sound;
  if (entry) {
    $("note").replaceChildren(make("b",sentence(entry)),make("span",entry[3]));
    $("note-listen").onclick=()=>playSentence(entry);
  } else {
    $("note").textContent="단어를 누르면 여기에 예문이 나와요. 크게 따라 읽어 봐요.";
  }
}

function updateStamps() {
  $("stamps").textContent=stamps.length+" / "+trails.length;
  $("map").setAttribute("aria-label","코스 지도 · 도장 "+stamps.length+"개");
}
function renderNavigation() {
  $("trails").replaceChildren(...trails.map((item,i) => {
    const b=makeButton("", () => {
      $("atlas").close();
      if(i!==selectedTrail || round().phase==="done") openTrail(i);
    },"route");
    const thumb=make("canvas","");
    thumb.width=640; thumb.height=164;
    thumb.setAttribute("aria-hidden","true");
    drawLandscape(thumb,i,posterSky(item,i));
    const info=make("span","","route-info");
    const level = item.directions.length<=2 ? "기초" : item.size===9 ? "도전" : "보통";
    const started=rounds.has(i) && rounds.get(i).phase!=="done";
    const status=started ? "이어 하기" : review.some(w=>w in plans[i].options) ? "복습" : level;
    info.append(make("b",item.ko),make("small",status));
    b.append(thumb,info);
    if(stamps.includes(i)) b.append(make("span","✓","stamp"));
    b.setAttribute("aria-current",String(i===selectedTrail));
    b.setAttribute("aria-label",item.ko+" "+status+(stamps.includes(i) ? " 완주 도장" : ""));
    return b;
  }));
}

function renderProgress() {
  const s=round(), searching=s.phase==="search";
  const count=searching ? s.found.size : s.question + Number(s.answered);
  $("dimension").textContent=count+" / "+s.entries.length;
  $("fill").style.width=(count/s.entries.length*100)+"%";
}

function renderNotebook() {
  const s=round();
  $("targets").replaceChildren(...s.entries.map((entry,i) => {
    const [word,ko]=entry;
    const chip=makeButton("",()=>{
      listenWord(entry);
      $("feedback").textContent=word+" · "+ko;
    },"chip");
    chip.append(make("b",word),make("span",ko));
    if (s.found.has(word)) {
      chip.classList.add("collected");
      chip.style.setProperty("--tint",tints[i]);
      chip.setAttribute("aria-label",word+" "+ko+" 찾음");
    }
    return chip;
  }));
  $("words").replaceChildren(...s.entries.map((entry,i) => {
    const [word,ko]=entry, found=s.found.has(word);
    const row=makeButton("",()=>listenWord(entry),"word-row"+(found ? " logged" : ""));
    row.style.setProperty("--tint",tints[i]);
    row.append(make("span",found ? "✓" : "","swatch"),make("b",word,"word-name"));
    if(s.review.has(word)) row.append(make("small","복습","review-tag"));
    row.append(make("span",ko,"meaning"));
    row.setAttribute("aria-label",word+" "+ko+(found ? " 찾음" : "")+" 예문 보기"+(sound ? " 및 발음 듣기" : ""));
    return row;
  }));
  $("notebook-tip").textContent=sound ? "단어를 눌러 들어 봐요" : "단어를 눌러 예문을 봐요";
  renderNote();
  renderProgress();
}
function line(a,b) {
  if (a===null || b===null) return [];
  const n=trail().size, dr=Math.floor(b/n)-Math.floor(a/n), dc=b%n-a%n;
  if (dr && dc && Math.abs(dr)!==Math.abs(dc)) return [];
  return Array.from({length:Math.max(Math.abs(dr),Math.abs(dc))+1},(_,i) => a+i*(Math.sign(dr)*n+Math.sign(dc)));
}
function paintBoard() {
  const selected=new Set(line(anchor,cursor));
  if(anchor!==null) selected.add(anchor);
  const foundColors=new Map();
  round().entries.forEach(([w],i) => round().found.get(w)?.forEach(p=>foundColors.set(p,tints[i])));
  const hint=round().paths[hintWord];
  Array.from($("board").children).forEach((b,i) => {
    b.className="cell";
    if (foundColors.has(i)) { b.classList.add("found"); b.style.setProperty("--tint",foundColors.get(i)) }
    b.classList.toggle("picked",selected.has(i)); b.classList.toggle("hinted",i===hint?.[0] || (showEnds && i===hint?.at(-1)));
    b.tabIndex=i===keyboardCell ? 0 : -1;
  });
}
function renderBoard() {
  const board=$("board"), n=trail().size;
  board.style.setProperty("--size",n);
  board.replaceChildren(...round().letters.map((ch,i) => {
    const cell=document.createElement("button");
    cell.textContent=ch; cell.dataset.index=i; cell.type="button";
    cell.setAttribute("aria-label",(Math.floor(i/n)+1)+"행 "+(i%n+1)+"열 "+ch);
    return cell;
  }));
  paintBoard();
}
function resetSelection() { anchor=null; cursor=null; activePointer=null }
function resetHint() {
  hintWord=null; showEnds=false;
  $("hint").textContent="힌트 보기";
}
function submit(end) {
  const path=line(anchor,end), s=round();
  const word=path.map(i=>s.letters[i]).join("");
  const backwards=Array.from(word).reverse().join("");
  const entry=s.entries.find(([w])=>w===word || w===backwards);
  resetSelection();
  if (entry && !s.found.has(entry[0])) {
    s.found.set(entry[0],path);
    resetHint();
    $("feedback").textContent=entry[0]+" · "+entry[1]+" 발견!";
    listenWord(entry);
    renderNotebook();
    if (s.found.size===s.entries.length) {
      s.phase="ready";
      renderPhase();
      $("study").querySelector("button").focus();
      return;
    }
  } else {
    $("feedback").textContent=entry ? "이미 찾은 단어예요." : "첫 글자와 끝 글자를 일직선으로 이어 봐요.";
  }
  paintBoard();
}
// Include the tiny gaps between cells so a touch doesn't miss a word by one pixel.
function pointerCell(event) {
  const first=board.firstElementChild.getBoundingClientRect();
  const last=board.lastElementChild.getBoundingClientRect();
  const x=event.clientX-first.left, y=event.clientY-first.top;
  const w=last.right-first.left, h=last.bottom-first.top, n=trail().size;
  if(x<0 || x>=w || y<0 || y>=h) return null;
  return Math.floor(y/h*n)*n+Math.floor(x/w*n);
}
const board=$("board");
board.onpointerdown=event => {
  const i=pointerCell(event);
  if(i===null || activePointer || event.button!==0) return;
  activePointer={id:event.pointerId,second:anchor!==null};
  anchor=anchor??i; cursor=i; keyboardCell=i;
  board.setPointerCapture(event.pointerId); paintBoard();
};
board.onpointermove=event => {
  if(activePointer?.id!==event.pointerId) return;
  const i=pointerCell(event);
  if(i!==cursor) { cursor=i; paintBoard() }
};
board.onpointerup=event => {
  if(activePointer?.id!==event.pointerId) return;
  const i=pointerCell(event), second=activePointer.second;
  activePointer=null;
  if(i===null || (second && i===anchor)) { resetSelection(); paintBoard() }
  else if(i!==anchor) submit(i);
};
board.onpointercancel=() => { resetSelection(); paintBoard() };
board.onkeydown=event => {
  if(!event.target.matches(".cell")) return;
  const n=trail().size, i=Number(event.target.dataset.index);
  const directions={ArrowLeft:[0,-1],ArrowRight:[0,1],ArrowUp:[-1,0],ArrowDown:[1,0]};
  if(directions[event.key]) {
    const [dr,dc]=directions[event.key], r=Math.floor(i/n)+dr,c=i%n+dc;
    event.preventDefault();
    if(r<0 || c<0 || r>=n || c>=n) return;
    keyboardCell=r*n+c;
    if(anchor!==null) cursor=keyboardCell;
    paintBoard(); board.children[keyboardCell].focus();
  } else if(["Enter"," ","Escape"].includes(event.key)) {
    event.preventDefault();
    if(event.key==="Escape" || i===anchor) resetSelection();
    else if(anchor===null) { anchor=i; cursor=i }
    else { submit(i); return }
    paintBoard();
  }
};
$("hint").onclick=() => {
  resetSelection();
  if(showEnds) {
    resetHint();
    $("feedback").textContent="";
  } else {
    showEnds=hintWord!==null;
    hintWord=round().entries.find(([w])=>!round().found.has(w))[0];
    $("feedback").textContent=hintWord+(showEnds ? "의 양 끝을 이어요." : "의 첫 글자를 찾았어요.");
    $("hint").textContent=showEnds ? "힌트 닫기" : "끝 글자도 보기";
  }
  paintBoard();
};

function nextQuestion() {
  const s=round();
  s.missed.clear(); s.answered=false; s.phase="quiz";
  renderPhase();
  $("study").querySelector(".option")?.focus();
  playSentence(s.queue[s.question]);
}
function answer(choice) {
  const s=round(), entry=s.queue[s.question];
  if(s.answered || s.missed.has(choice[0])) return;
  (s.attempts[entry[0]] ??= []).push(choice[0]);
  if(choice!==entry) {
    s.missed.add(choice[0]);
    renderPhase();
    $("feedback").textContent=choice[0]+"의 뜻은 ‘"+choice[1]+"’예요. 다시 골라 봐요.";
    $("study").querySelector(".option:not(:disabled)")?.focus();
    return;
  }
  if(!s.missed.size) s.firstTry++;
  s.answered=true;
  s.note=entry;
  // The last correct answer completes the round, even if the child never opens results.
  if(s.question+1===s.queue.length) sendResult(s,selectedTrail);
  renderNote();
  renderPhase();
  $("study").querySelector(".primary").focus();
  playSentence(entry);
}

function renderQuiz(box) {
  const s=round(), entry=s.queue[s.question], last=s.question+1===s.queue.length;
  $("board-title").textContent="2. 듣고 말하기";
  $("instruction").textContent=s.answered ? "잘했어요! 이제 한 번 소리 내어 말해 봐요." : "뜻을 보고 빈칸에 들어갈 단어를 골라요.";
  const heading=make("h3",s.answered ? sentence(entry) : entry[2]);
  heading.lang="en";
  box.append(heading,make("p",entry[3]));
  if (sound) {
    const controls=make("div","","actions replay");
    controls.append(makeButton("문장 다시 듣기",()=>playSentence(entry)),
      makeButton("천천히 듣기",()=>playSentence(entry,0.75)));
    box.append(controls);
  }
  if(s.answered) {
    box.append(makeButton(last ? "내 탐험 결과 보기" : "다음 문장",() => {
      if (last) {
        s.phase="done"; renderPhase(); $("board-title").focus();
      } else {
        s.question++; nextQuestion();
      }
    },"primary"));
    if(last) showSaveState();
  } else {
    const options=make("div","","options");
    for(const word of s.options[entry[0]]) {
      const choice=s.entries.find(e=>e[0]===word);
      const b=makeButton(word,()=>answer(choice),"option");
      b.lang="en";
      b.disabled=s.missed.has(word);
      options.append(b);
    }
    box.append(options);
  }
}

function showSaveState() {
  const waiting=Boolean(pendingResult);
  $("map").disabled=waiting;
  $("feedback").textContent=waiting ? "점수를 확인하고 있어요. 잠시 기다려 주세요." :
    demo ? "체험 점수는 이 화면에서만 볼 수 있어요." : "도장과 점수를 저장했어요.";
  $("study").querySelectorAll(".next-trail").forEach(b=>b.disabled=waiting);
}

// A pair can swap roles after the puzzle. These are prompts, not recorded answers.
function partnerPractice() {
  const prompts={
    "숲길": ["Which animal do you like?", "어떤 동물을 좋아해?", "I like rabbits.", "난 토끼를 좋아해."],
    "바닷길": ["What can you do at the beach?", "해변에서 뭘 할 수 있어?", "I can swim.", "난 수영할 수 있어."],
    "별빛길": ["What can you see at night?", "밤에는 뭐가 보여?", "I can see the moon.", "달이 보여."],
    "농장길": ["What does a cow give us?", "소는 우리에게 뭘 줄까?", "It gives us milk.", "우유를 줘."],
    "정원길": ["What color is your flower?", "네 꽃은 무슨 색이야?", "It’s pink.", "분홍색이야."],
    "시장길": ["What fruit would you like?", "어떤 과일을 드릴까요?", "An apple, please.", "사과 한 개 주세요."],
    "학교길": ["What’s in your bag?", "가방 안에 뭐가 있어?", "I have a book and a pencil.", "책이랑 연필이 있어."],
    "도시길": ["How do you get to school?", "학교에 어떻게 가?", "I take the subway.", "지하철을 타."],
    "눈꽃길": ["What do you wear on a cold day?", "추운 날에는 뭘 써?", "I wear a warm hat.", "따뜻한 모자를 써."],
    "성곽길": ["Who lives in the castle?", "성에는 누가 살아?", "A queen lives there.", "여왕이 살아."]
  };
  const card=make("div","","pair");
  const prompt=prompts[trail().ko];
  if(!prompt) return card;
  const [question,questionKo,example,exampleKo]=prompt;
  const answer=make("details","");
  answer.append(make("summary","대답 예시 보기"),make("b",example),make("span",exampleKo));
  card.append(make("small","친구와 묻고 답해요"),make("b",question),make("span",questionKo),answer);
  return card;
}

function renderResult(box) {
  const s=round(), again=s.entries.filter(([w])=>s.attempts[w].length>1);
  $("board-title").textContent=trail().ko+" 탐험 완료!";
  $("instruction").textContent="단어 6개 발견 · 한 번에 맞힌 문장 "+s.firstTry+"개";
  $("dimension").textContent=(6+s.firstTry)+" / 12점";
  const practice=again.length ? again : s.entries.slice(0,2);
  box.append(make("b",again.length ? "다시 말해 볼 단어" : "오늘의 한마디","review-caption"));
  const choices=make("div","","actions");
  const example=make("h3",""), ko=make("p","");
  example.lang="en";
  function practiceWord(entry) {
    example.textContent=sentence(entry);
    ko.textContent=entry[3];
    for(const b of choices.children) b.setAttribute("aria-pressed",String(b.textContent===entry[0]));
  }
  for(const entry of practice) choices.append(makeButton(entry[0],()=>{
    practiceWord(entry);
    playSentence(entry);
  }));
  practiceWord(practice[0]);
  const actions=make("div","","actions");
  const following=trails.map((_,i)=>(selectedTrail+i+1)%trails.length);
  const next=following.find(i=>i!==selectedTrail && !stamps.includes(i)) ?? following[0];
  actions.append(makeButton("한 번 더",()=>openTrail(selectedTrail),"quiet next-trail"),
    makeButton("다음 코스",()=>openTrail(next),"primary next-trail"));
  box.append(choices,example,ko,partnerPractice(),actions);
  showSaveState();
}

function renderPhase() {
  const s=round(), searching=s.phase==="search";
  board.hidden=!searching; $("study").hidden=searching; $("hint").hidden=!searching;
  $("targets").hidden=!searching;
  $("meter").hidden=!searching && s.phase!=="quiz";
  $("feedback").textContent="";
  $("study").replaceChildren();
  renderProgress();
  if(searching) {
    $("board-title").textContent="1. 단어 찾기";
    $("instruction").textContent="첫 글자와 끝 글자를 눌러요. "+trail().guide;
    renderBoard();
    return;
  }
  const box=make("div","","study-box");
  $("study").append(box);
  if(s.phase==="ready") {
    $("board-title").textContent="단어를 모두 찾았어요!";
    $("instruction").textContent="이제 문장 6개를 완성하면 도장을 받아요.";
    $("dimension").textContent="6 / 6";
    box.append(make("div","✓","medal"),make("h3","다음은 문장 퀴즈!"),
      make("p","방금 찾은 단어로 빈칸을 채우고 따라 말해 봐요."),
      makeButton("문장 퀴즈 시작",nextQuestion,"primary"));
  } else if(s.phase==="quiz") renderQuiz(box);
  else renderResult(box);
}

function openTrail(index) {
  if (pendingResult) return;
  stopAudio();
  selectedTrail=index;
  if(!round() || round().phase==="done") rounds.set(index,newRound(index));
  const c=trail();
  resetSelection(); resetHint(); keyboardCell=0;
  document.body.style.setProperty("--sky",posterSky(c,index));
  document.body.style.setProperty("--hero-ink",index===2 ? c.ink : "var(--ink)");
  $("title").textContent=c.title;
  $("subtitle").textContent=c.mood;
  $("edition").textContent=(demo ? "체험 · " : "")+"TRAIL "+String(index+1).padStart(2,"0")+" · "+c.ko;
  drawLandscape($("scenery"),index,posterSky(c,index));
  updateStamps();
  renderNotebook();
  renderPhase();
}

function renderSound() {
  $("sound").querySelector("span").textContent=sound ? "소리 켜짐" : "소리 꺼짐";
  $("sound").querySelector("use").setAttribute("href",sound ? "#volume" : "#mute");
  $("sound").setAttribute("aria-pressed",String(sound));
}
$("sound").onclick=() => {
  sound=!sound;
  if(!sound) stopAudio();
  try { localStorage.setItem("onenglish.wordtrails.sound",sound ? "on" : "off") } catch {}
  renderSound();
  if(!round()) return;
  renderNotebook();
  if(round().phase==="quiz") renderPhase();
};
$("help").onclick=()=> $("guide").showModal();
$("map").onclick=()=> {
  if(!trails || pendingResult) return;
  renderNavigation();
  $("atlas").showModal();
};
renderSound();
connectGame();

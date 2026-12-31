"use strict";

let trails, plans, gameSession, parentOrigin, pendingResult = null;
let stamps = [], review = [], demo = false;

function send(type, fields = {}) {
  window.parent.postMessage({isStreamlitMessage:true, type:"streamlit:"+type, ...fields}, parentOrigin || "*");
}

function sendResult(game, course) {
  pendingResult = {session:gameSession, round:game.id, course, attempts:game.attempts};
  send("setComponentValue", {dataType:"json", value:pendingResult});
}

function connectGame() {
  window.addEventListener("message", event => {
    if (event.source !== window.parent || event.data?.type !== "streamlit:render") return;
    if (parentOrigin && parentOrigin !== event.origin) return;
    parentOrigin = event.origin;
    const args = event.data.args;
    stamps = args.stamps;
    review = args.review;
    demo = Boolean(args.demo);
    plans = args.plans;
    if (args.session !== gameSession) {
      trails = args.courses;
      gameSession = args.session;
      pendingResult = null;
      rounds.clear();
      const next = trails.findIndex((_, i) => !stamps.includes(i));
      openTrail(next < 0 ? 0 : next);
    } else if (pendingResult && args.saved === pendingResult.round) {
      pendingResult = null;
      updateStamps();
      showSaveState();
    }
  });
  send("componentReady", {apiVersion:1});
  new ResizeObserver(() => send("setFrameHeight", {height:Math.ceil(document.body.getBoundingClientRect().height)+2}))
    .observe(document.body);
}

// Node-only checks of every authored action, its entry points and blending.
'use strict'
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const vm=require('node:vm')
let seed=475
const math=Object.create(Math)
math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
const memory=new Map()
const sim=vm.createContext({
  Math:math,sessionStorage:{getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v)}
})
for(const file of ['lunaActs','plushActs','zoomActs','acting','gestures']){
  const js=fs.readFileSync(path.join(__dirname,'../student',file+'.js'),'utf8')
  vm.runInContext(js,sim,{filename:file+'.js'})
}
const themes={music:'music',snow:'snow',sun:'beach',magic:'moon',pets:'puppies',race:'cars',
  love:'love',flowers:'flowers',food:'pizza',sport:'soccer',travel:'vacation',study:'school',
  rain:'rain',surprise:'wow'}
const tags={start:['start'],tap:['tap'],listen:['listening'],think:['thinking'],idle:['idle'],
  repeat:['repeat'],comfort:['answer',{previous:'I am scared.',success:true,mood:'excited'}],
  ask:['answer',{line:'How about you?'}],success:['answer',{success:true}],
  normal:['answer'],play:['answer',{mood:'playful'}]}
for(const [tag,previous] of Object.entries(themes))tags[tag]=['answer',{previous}]
const base=t=>({t,breath:0,gazeX:0,gazeY:0,nod:0,tilt:0,blink:0,think:0,listen:0,talk:.38})
const seen=new Set(),samples=new Set()
const host={dataset:{state:'speaking'}}
function request(id,event,options={}){
  const control=sim.reactions(id,{previous:'',line:'',...options},host)
  control.trigger(event,1)
  return host.dataset.gesture
}
for(const id of ['luna','rocky','mochi','zoom']){
  const acts=sim.performancesFor(id)
  assert.equal(acts.length,30)
  assert.equal(new Set(acts.map(v=>v.label)).size,30)
  const reached=new Set()
  for(const a of acts){
    assert.ok(a.id.startsWith(id)&&!seen.has(a.id)&&a.label&&a.detail,a.id)
    assert.ok(a.duration>=1.4&&a.duration<=3.4,a.id)
    seen.add(a.id)
    const trace=[]
    for(const side of [-1,1]){
      const mix=sim.performanceMixer()
      mix.select(a,0)
      for(let i=0;i<=60;i++){
        const p={...base(0),yaw:0,pitch:0,wave:0,cheer:0,bounce:0,curious:0,flourish:0,shy:0,wink:0,happy:0}
        mix.update(p,a.duration*(i/60),side)
        const {act,...body}=p
        const values=Object.values({...body,...act})
        assert.ok(values.every(Number.isFinite),a.id+' frame '+i)
        if(i===60||i===0){
          assert.equal(Object.keys(act).length,0)
          for(const key in body)if(key!=='talk')assert.equal(body[key],0)
        }
        if(i%6===3)trace.push(JSON.stringify(p))
      }
    }
    const signature=trace.join('|')
    assert.ok(!samples.has(signature),a.id+' has a duplicate pose trajectory')
    samples.add(signature)
    assert.ok(new Set(trace).size>2,a.id+' is static')
  }
  for(const [tag,[event,options]] of Object.entries(tags)){
    const candidates=acts.filter(a=>a.tags.split(' ').includes(tag))
    assert.ok(candidates.length,id+' missing '+tag)
    for(let i=0;i<55;i++){
      const move=request(id,event,options)
      const fx=host.dataset.effect
      if(tag==='comfort'){
        assert.ok(candidates.some(a=>a.id===move)||['agree','bow','tilt'].includes(move),move)
        assert.equal(fx,'')
      }
      if(['idle','listen','repeat','think'].includes(tag))assert.equal(fx,'')
      reached.add(move)
    }
  }
  const missing=acts.filter(a=>!reached.has(a.id)).map(a=>a.id)
  assert.deepEqual(Array.from(missing),[],id+' unreachable moves '+missing)
  const recent=[]
  for(let i=0;i<12;i++){
    const next=request(id,'tap')
    assert.ok(!recent.slice(-2).includes(next),next+' repeated on taps')
    recent.push(next)
  }
  const controller=sim.reactions(id,{line:'',previous:''},host)
  const p=base(0)
  controller.reset(p)
  controller.trigger('preview',0,{move:acts[0].id,fx:''})
  controller.update(p,.7,.033,0)
  controller.trigger('listening',.7)
  for(let frame=0;frame<=120;frame++){
    Object.assign(p,base(.7+frame/30))
    controller.update(p,p.t,1/30,0)
    assert.ok(Object.values(p.act).every(Number.isFinite))
  }
  assert.equal(host.dataset.gesture,'rest')
  assert.equal(Object.keys(p.act).length,0)
  assert.equal(host.dataset.effect,'')
}
for(const [id,previous,expected] of [
  ['rocky','I like running.','rockySprint'],
  ['mochi','It is raining.','mochiUmbrella'],
  ['luna','I read a story.','lunaRead'],
  ['zoom','It is raining.','zoomWipers']
]){
  memory.clear()
  assert.equal(request(id,'answer',{previous}),expected)
}
assert.equal(sim.lessonContext({previous:'Yes!',prompt:'Do you like puppies?'}).topic,'pets')
assert.equal(sim.lessonContext({previous:'I love music.',line:'What food do you like?'}).topic,'music')
assert.equal(sim.lessonContext({line:'Ready to start?'}).topic,undefined)
console.log(seen.size+' distinct, reachable performances; 25 contexts and both directions passed')


// Each authored performance uses a clock normalized to [0,1]. Keep the
// performance library independent of WebGL so both renderers share the poses.
function performancesFor(id){
  if(id==='luna')return lunaActs()
  if(id==='rocky'||id==='mochi')return plushActs(id)
  if(id==='zoom')return zoomActs()
  return []
}

function performanceMixer(){
  const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
  const bounded=(v,max)=>Math.max(-max,Math.min(v,max))
  const channels=['wave','cheer','bounce','curious','flourish','shy','wink','nod','happy','blink']
  const motion=new Set([...channels,'yaw','pitch','gazeX','gazeY','tilt'])
  let active=null,pose={},outgoing={},start=-10

  function select(entry,t){
    outgoing=pose
    active=entry
    start=t
  }
  function reset(){
    active=null
    pose={}
    outgoing={}
    start=-10
  }
  function update(p,t,direction){
    const age=Math.max(0,t-start)
    const u=active?Math.min(1,age/active.duration):1
    const gain=smooth(u/.18)*smooth((1-u)/.18)
    const body={}
    // A click, microphone start or replay can interrupt a gesture mid-flight.
    // Ease the outgoing pose back rather than snapping the joints to zero.
    if(age<.2){
      const release=1-smooth(age/.2)
      for(const key in outgoing)body[key]=outgoing[key]*release
    }else outgoing={}
    if(gain>0){
      const sample=active.pose(u,direction)
      for(const key in sample)body[key]=(body[key]||0)+gain*sample[key]
    }
    pose=body
    p.act={}
    for(const key in body){
      if(motion.has(key))p[key]+=body[key]
      else p.act[key]=body[key]
    }
    for(const key of channels)p[key]=Math.max(0,Math.min(1,p[key]))
    p.yaw=bounded(p.yaw,.59)
    p.pitch=bounded(p.pitch,.35)
    p.tilt=bounded(p.tilt,.42)
    p.gazeX=bounded(p.gazeX,1)
    p.gazeY=bounded(p.gazeY,1)
  }
  return {select,reset,update}
}


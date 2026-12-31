// Run with node tests/gesture_test.js. No browser, renderer, or npm packages required.
'use strict'
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { join } = require('node:path')
const vm = require('node:vm')

// Exercise the shared fallback vocabulary separately from each character's repertoire.
const read = name => readFileSync(join(__dirname, '../student/' + name + '.js'), 'utf8')
const script = new vm.Script(read('acting') + '\n' + read('gestures'),
  { filename: 'student/gestures.js' })
const friends = ['luna', 'rocky', 'mochi', 'zoom']
const transient = ['wave', 'cheer', 'bounce', 'curious', 'flourish', 'shy', 'wink']
const moves = new Set([...transient, 'agree', 'bow', 'tilt', 'ponder', 'glance', 'look', 'breathe'])
const effects = new Set(['', 'hello', 'joy', 'love', 'magic', 'paws', 'petals',
  'race', 'wonder', 'music', 'sun', 'snow', 'food','travel','study','rain','sport','surprise'])
const privateText = 'private-student-73842'
let checks = 0

function sandbox(random) {
  const storage = new Map()
  const sessionStorage = {
    getItem(key) { return storage.get(key) ?? null },
    setItem(key, value) {
      // Inspect every write, including records that a later response could overwrite.
      assert.ok(friends.some(id => key === 'oe-reactions-' + id), 'unexpected storage key')
      assert.equal(typeof value, 'string')
      assert.ok(!value.includes(privateText), 'student text persisted')
      const items = JSON.parse(value)
      assert.ok(Array.isArray(items) && items.length <= 3)
      for (const entry of items) {
        assert.deepEqual(Object.keys(entry).sort(), ['fx', 'move'])
        assert.ok(moves.has(entry.move) && effects.has(entry.fx), 'only motion IDs may be saved')
      }
      storage.set(key, value)
    },
  }
  const math = Object.create(Math)
  math.random = random
  const noActs = () => []
  const context = vm.createContext({ Math: math, sessionStorage, lunaActs:noActs, zoomActs:noActs, plushActs:noActs })
  script.runInContext(context)
  return { reactions: context.reactions, storage }
}

function play(env, id, event, options = {}) {
  // Each new response creates a fresh controller. Only sessionStorage carries over.
  const host = { dataset: { state: event === 'idle' ? 'idle' : 'speaking' } }
  const controller = env.reactions(id, {
    previous: 'My name is ' + privateText, line: 'Hi, ' + privateText, mood: 'neutral', ...options,
  }, host)
  const p = { think: 0, listen: 0, talk: 0 }
  controller.reset(p)
  controller.trigger(event, 10)
  const { gesture, effect } = host.dataset
  const label = [id, event, gesture, effect].join('/')
  assert.ok(moves.has(gesture) && effects.has(effect), label)
  let peak = 0
  for (let frame = 0; frame <= 114; frame++) {
    // companion.js supplies a fresh base pose before each incremental update.
    Object.assign(p, { t: 10 + frame/30, nod: 0, tilt: 0, breath: 0, blink: 0, gazeX: 0, gazeY: 0 })
    controller.update(p, p.t, 1/30, 0)
    for (const field of transient) {
      assert.ok(Number.isFinite(p[field]), label + ' non-finite ' + field)
    }
    if (transient.includes(gesture)) peak = Math.max(peak, p[gesture])
    if (frame === 12) {
      assert.equal(p.fx, effect, label)
      if (effect) assert.ok(p.fxTime > 0 && p.fxTime < 1, label)
    }
  }
  if (transient.includes(gesture)) assert.ok(peak > .25, label + ' never moved')
  // Check the smoothed pose itself before calling reset, not just the gesture label.
  assert.equal(host.dataset.gesture, 'rest', label)
  for (const name of transient) {
    assert.ok(Math.abs(p[name]) < .0001, label + ' stuck in ' + name)
  }
  assert.ok(!p.fx || p.fxTime >= 1, label + ' lingering effect')
  checks++
  return { gesture, effect }
}

let seed = 2417
const next = () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return seed / 4294967296
}
const env = sandbox(next)
const signatures = { luna: 'magic', rocky: 'paws', mochi: 'petals', zoom: 'race' }
const greetings = friends.map(id => play(sandbox(() => 0), id, 'start').gesture)
assert.equal(new Set(greetings).size, friends.length, 'same greeting for every character')
const themes = [
  ['I sing a song.', 'music'], ['눈사람을 만들었어.', 'snow'], ['A sunny beach!', 'sun'],
  ['I see the moon.', 'magic'], ['강아지랑 놀았어.', 'paws'], ['A racing car!', 'race'],
  ['Thank you!', 'love'], ['A pink flower.', 'petals'],
  ['I like cookies.', 'food'], ['My book.', 'study'], ['My trip.', 'travel'],
  ['It is raining!', 'rain'], ['Lets play soccer!', 'sport'], ['Wow!', 'surprise'],
]
for (const id of friends) {
  assert.equal(play(sandbox(() => 0), id, 'start').effect, signatures[id])
  assert.equal(play(sandbox(() => 0), id, 'answer', { line: 'What is this?' }).effect, 'wonder')
  assert.equal(play(sandbox(() => 0), id, 'answer', { success: true }).effect, 'joy')
  const history = []
  for (const event of ['start', ...Array(11).fill('tap'), ...Array(9).fill('answer')]) {
    const result = play(env, id, event, { success: event === 'answer' })
    for (const recent of history.slice(-2)) {
      assert.notEqual(result.gesture, recent.gesture, id + ' repeated a recent gesture')
      assert.notEqual(result.effect, recent.effect, id + ' repeated a recent effect')
    }
    history.push(result)
  }
  const before = env.storage.get('oe-reactions-' + id)
  for (const event of ['idle', 'listening', 'thinking']) {
    assert.equal(play(env, id, event).effect, '')
    assert.equal(env.storage.get('oe-reactions-' + id), before, 'passive events displaced history')
  }
  assert.equal(play(env, id, 'repeat').effect, '')

  // Select the topic-specific first choice without history or random signature substitutions.
  for (const [previous, expected] of themes) {
    const { effect } = play(sandbox(() => 0), id, 'answer', { previous })
    assert.equal(effect, expected, id + ' missed ' + previous)
  }
  for (const situation of [
    { mood: 'comforting', line: 'Look at the stars!' },
    { mood: 'gentle', line: 'I love dancing!' },
    { previous: 'I am sad today.', mood: 'excited' },
    { previous: '오늘 너무 속상해.', mood: 'proud' },
    { previous: "I don't know.", mood: 'playful' },
  ]) {
    for (const event of ['start', 'tap', 'answer']) {
      const { gesture, effect } = play(env, id, event, { ...situation, success: true })
      assert.ok(['agree', 'bow', 'tilt'].includes(gesture), id + ' celebrated during comfort')
      assert.equal(effect, '', id + ' showed an effect during comfort')
    }
  }
}
assert.equal(env.storage.size, friends.length, 'each friend needs independent gesture history')
console.log('Gesture checks passed for ' + friends.length + ' friends, ' + themes.length +
  ' themes and ' + checks + ' animated reactions.')

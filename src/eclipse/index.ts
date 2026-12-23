import './style.css'
import { bindPointers } from './pointers'
import * as T from 'three'
import { Battle, type Command } from './battle'
import {
  advance,
  vows,
  chapters,
  decode,
  difficulties,
  ending,
  heroes,
  newRun,
  nextCycle,
  slot,
  stats,
  toggle,
  traits,
  type Difficulty,
  type Hero,
  type Save,
  type Skill,
} from './campaign'
import { View } from './view'
import { setTheme, silence, silent, sound, unlock } from './music'

const shell = document.getElementById('root')!
shell.innerHTML = `<main id="stage"><div id="labels"></div>
<section id="hud" hidden>
<div class="player"><div class="crest"><span id="level"></span></div><div class="vitals">
<div><strong id="name"></strong><span id="hp"></span></div>
<div class="meter"><i id="health"></i></div><div class="meter blue"><i id="focus"></i></div>
<div class="meter xp"><i id="xp"></i></div><small id="points"></small></div></div>
<div class="mission"><button data-do="traits" aria-label="Abilities and relics" class="ap">AP</button><button data-do="pause" aria-label="Pause"><i></i><i></i></button><span id="area"></span><b id="task"></b></div>
<div id="chain"></div><div id="notice" role="status"></div>
<div class="bottom"><div id="moves"></div><div id="powers"></div></div>
<button id="action" data-key="use"></button>
<div class="touch"><div id="stick" role="group" aria-label="Drag to move"><i></i></div>
<div class="pad" role="group" aria-label="Combat controls"><button data-key="jump">Jump</button><button id="lock" data-key="lock" aria-pressed="false">Lock</button><button data-key="dodge">Dodge</button><button data-key="heavy">Heavy</button><button data-key="strike">Strike</button></div></div>
</section></main><div id="overlay"></div><span id="warning"></span>`
const el = (id: string) => document.getElementById(id)!
const overlay = el('overlay')
const coarse = matchMedia('(any-pointer: coarse)')
let touchMode = coarse.matches || navigator.maxTouchPoints > 0
document.documentElement.classList.toggle('touch-screen', touchMode)
let renderer: T.WebGLRenderer | undefined
let view: View | undefined
let game: Battle | undefined
let checkpoint: Save | null = null
let hero: Hero = 'hunter'
let difficulty: Difficulty = 'standard'
let page = 'title',
  line = 0,
  menuBefore = 'title',
  quality = !touchMode
const standalone = location.protocol === 'file:'
const keys = new Set<string>()
function activateTouch() {
  if (touchMode) return
  touchMode = true
  document.documentElement.classList.add('touch-screen')
}
coarse.addEventListener('change', (e) => {
  if (e.matches) activateTouch()
})
const pointers = bindPointers(el('stage'), el('stick'), {
  playing: () => page === 'battle',
  command: input,
  menu: doAction,
  rotate,
  activateTouch,
})
const touch = pointers.axis
let last = performance.now()
let toast = ''
const button = (id: string, label: string, active = false) =>
  `<button data-do="${id}" class="${active ? 'chosen' : ''}">${label}</button>`
const paragraph = (text: string) => `<p>${text}</p>`
const title = (text: string, small: string) => `<div class="kicker">${small}</div><h2>${text}</h2>`
function read() {
  try {
    checkpoint = decode(localStorage.getItem(slot))
    const detail = localStorage.getItem('eclipse.detail')
    if (detail) quality = detail === 'high'
  } catch {
    el('warning').textContent = 'Storage unavailable • progress lasts for this session'
  }
}
function save(s: Save) {
  checkpoint = structuredClone(s)
  try {
    localStorage.setItem(slot, JSON.stringify(checkpoint))
  } catch {
    el('warning').textContent = 'Storage unavailable • progress lasts for this session'
  }
}
function clearInput() {
  keys.clear()
  pointers.reset()
  if (game) {
    game.buffered = null
    game.bufferTime = 0
  }
}
function screen(next: string, markup = '', cls = 'panel') {
  const offset = next === page ? overlay.scrollTop : 0
  page = next
  clearInput()
  if (page !== 'battle' && document.pointerLockElement) document.exitPointerLock()
  el('hud').hidden = next !== 'battle'
  el('labels').hidden = next !== 'battle'
  overlay.hidden = next === 'battle'
  overlay.className = next + ' ' + cls
  overlay.innerHTML = markup
  overlay.scrollTop = offset
  last = performance.now()
}
function closeView() {
  view?.dispose()
  view = undefined
  game = undefined
  if (renderer) renderer.domElement.hidden = true
}
function main() {
  closeView()
  setTheme('menu')
  const resume = checkpoint
    ? button(
        'continue',
        checkpoint.completed
          ? 'View ending'
          : 'Continue <small>Ch. 0' +
              (checkpoint.stage + 1) +
              '  ·  Lv. ' +
              stats(checkpoint).level +
              '</small>',
      )
    : ''
  screen(
    'title',
    `<div class="titlecontent"><div class="wordmark">
    <div class="initials">M V S</div><h1>Blood<br><em>Eclipse</em></h1><div class="rule"><i></i></div></div>
    <nav>${resume}${checkpoint?.completed ? button('plus', 'New Game +') : ''}${button('new', 'New game')}${!standalone ? button('legacy', 'Academy story') : ''}${button('help', 'How to play')}${button('settings', 'Settings')}</nav></div>
    <div class="edition">S N I P E S &nbsp; S Y S T E M S &nbsp; <span>✦</span> &nbsp; 01</div>
    <div class="embers">${Array.from({ length: 24 }, (_, i) => `<i style="--i:${i}"></i>`).join('')}</div>`,
    'art',
  )
}
function startOptions() {
  screen(
    'setup',
    `<article>${title('Choose your hunter', 'New game')}
  <div class="choices">${button('hunter', 'Caius', hero === 'hunter')}${button('duelist', 'Vesper', hero === 'duelist')}</div>
  ${paragraph(hero === 'hunter' ? 'Heavy blows and stronger finishers.' : 'Faster strikes and footwork.')}
  <p>${touchMode ? 'Tap Switch' : 'Press Q'} to swap hunters. Both share health and experience.</p>
  <div class="kicker">Difficulty</div><div class="choices">${Object.keys(difficulties)
    .map((k) => button(k, k, k === difficulty))
    .join('')}</div>
  ${paragraph(difficulty === 'story' ? 'Forgiving fights. Enemies have less health.' : difficulty === 'nightmare' ? 'Punishing damage. Time each dodge carefully.' : 'Balanced combat and full enemy health.')}
  <div class="actions">${button('title', 'Back')}${button('start', checkpoint ? 'Replace save & start' : 'Begin journey', true)}</div>
  </article>`,
  )
}
function settings() {
  screen(
    'settings',
    `<article>${title('Settings', 'Blood Eclipse')}
  <div class="rows">${button('mute', 'Sound & music <b>' + (silent() ? 'Off' : 'On') + '</b>')}${button('detail', 'Graphics <b>' + (quality ? 'High' : 'Performance') + '</b>')}${document.fullscreenEnabled ? button('fullscreen', 'Toggle fullscreen') : ''}</div>
  <p>${touchMode ? 'Performance targets 30 FPS without shadows. High targets 60 FPS with shadows.' : 'Performance mode lowers rendering resolution and turns off dynamic shadows.'}</p>
  ${button('back', 'Return', true)}</article>`,
  )
}
function help() {
  const rows = touchMode
    ? [
        ['Left stick', 'Move relative to the camera'],
        ['Swipe / tap scene', 'Turn camera / light strike'],
        ['Strike / Heavy', 'Chain three hits. Finish with Heavy.'],
        ['Jump / Dodge', 'Leap or evade as red circles fill'],
        ['Lock / Switch', 'Track a foe / swap hunter'],
        ['Nova / Mend / Eclipse', 'Cast spells with focus'],
        ['Claim / Enter', 'Tap the prompt at a chest or gate'],
        ['AP / Pause', 'Equip abilities / pause the game'],
      ]
    : [
        ['WASD / Arrows', 'Move relative to camera'],
        ['Mouse drag / C', 'Orbit / capture mouse'],
        ['Left click / J', 'Light strike • chain three'],
        ['Right click / K', 'Heavy strike • finish combos'],
        ['Space / Shift', 'Jump / dodge the red circles'],
        ['F / Q', 'Lock nearest enemy / swap hunter'],
        ['1 / 2 / 3', 'Blood Nova / Mend / Eclipse'],
        ['E', 'Open a chest or enter a gate'],
        ['Tab / Esc', 'Abilities and pause menu'],
      ]
  screen(
    'help',
    `<article>${title('Field guide', 'Controls')}<dl>${rows.map(([key, value]) => '<dt>' + key + '</dt><dd>' + value + '</dd>').join('')}</dl>
  <p>${touchMode ? 'Hold the stick while tapping attacks with your other thumb.' : 'Hold a direction to steer your dodge.'} Dodging just before impact restores focus.</p>
  ${button('back', 'Return', true)}</article>`,
  )
}
function resume() {
  screen('battle')
  if (game && game.save.stage === 0 && game.clock === 0) game.notice('Dodge when the red ring fills', 3.2)
  setTheme('fight')
}
function pause() {
  if (!game || !game.player.hp) return
  screen(
    'pause',
    `<article>${title('Paused', game.chapter.place)}
  <div class="rows">${button('resume', 'Resume', true)}${button('abilities', 'Abilities & relics')}${button('help', 'Field guide')}${button('settings', 'Settings')}${button('retry', 'Restart chapter')}${button('title', 'Title screen')}</div>
  <p>Progress saves at each chapter gate. Restarting or leaving resets this chapter’s encounters and rewards.</p></article>`,
  )
}
function abilities() {
  if (!game) return
  const s = game.save,
    st = stats(s)
  screen(
    'abilities',
    `<article class="wide">${title('Abilities', 'Level ' + st.level + '   /   ' + (st.level === 30 ? 'MAX' : st.next - s.xp + ' XP to next') + '   /   ' + (st.ap - st.used) + ' of ' + st.ap + ' AP free')}
  <div class="skillgrid">${traits
    .map((t) =>
      button(
        'skill-' + t.id,
        '<b>' +
          (t.level > st.level ? 'Lv. ' + t.level : t.cost + ' AP') +
          '</b>' +
          (st.equipped(t.id) ? '✦ ' : '') +
          t.name +
          '<small>' +
          t.detail +
          '</small>',
        st.equipped(t.id),
      ),
    )
    .join('')}</div>
  <p>${toast || 'Equip passives with ability points. Every two relics grant another point.'}</p>
  <p>Power ×${st.power.toFixed(2)} / ${st.hp} max HP / ${st.courage} courage / ${st.shelter} shelter</p>
  <div class="kicker">Relics • ${s.relics.length} / 5</div>
  <p>${s.relics.map((index) => chapters[index].relic).join(' · ') || 'Look for a gold chest in each area.'}</p>
  ${button('resume', 'Resume', true)} ${button('pause', 'Pause menu')}</article>`,
  )
}
function resize() {
  if (!renderer) return
  const { clientWidth: w, clientHeight: h } = el('stage')
  if (!w || !h) return
  const budget = quality ? 1_500_000 : 620_000
  const maxDpr = touchMode
    ? Math.min(quality ? 1.75 : 1.15, Math.sqrt(budget / (w * h)))
    : quality
      ? 1.5
      : 0.85
  renderer.shadowMap.enabled = quality
  renderer.setDrawingBufferSize(w, h, Math.min(devicePixelRatio, maxDpr))
  if (view && !['battle', 'intro'].includes(page)) view.draw(0)
}
function enter(s: Save, skip = false) {
  closeView()
  try {
    if (!renderer) {
      renderer = new T.WebGLRenderer({ antialias: !touchMode, powerPreference: 'high-performance' })
      renderer.shadowMap.type = T.PCFShadowMap
      el('stage').prepend(renderer.domElement)
      cameraControls(renderer.domElement)
    }
    renderer.domElement.hidden = false
    resize()
    game = new Battle(structuredClone(s))
    view = new View(renderer, game, el('labels'))
    line = 0
    if (skip) resume()
    else dialogue(false)
  } catch (error) {
    console.error(error)
    screen(
      'error',
      '<article><h2>Graphics unavailable</h2><p>Enable WebGL 2 and hardware acceleration, then reopen the game.</p>' +
        button('title', 'Return') +
        '</article>',
    )
  }
}
function dialogue(final: boolean) {
  const epilogue = ending.map((row) => row.slice())
  if (final && checkpoint) {
    const { courage, shelter } = stats(checkpoint)
    if (courage > shelter)
      epilogue[1][1] =
        'The hammer broke the face of the clock. By noon, every family on our street was turning a piece of it into a new brass nameplate.'
    if (shelter > courage)
      epilogue[1][1] =
        'We stood in the doorway to shelter the children. One by one they ran out into the light. Mira was the last to let go of my hand.'
  }
  const plot = final ? epilogue : game!.chapter.plot
  const s = game?.save ?? checkpoint!
  if (line >= plot.length) {
    if (final) credits()
    else resume()
    return
  }
  const [who, text] = plot[line]
  const chapter = chapters[s.stage]
  const art = final ? 'dawn' : s.stage === 4 ? 'climax' : ''
  if (view && !final) view.speaker = who
  if (final) setTheme('dawn')
  screen(
    final ? 'ending' : 'intro',
    `<div class="heading">${title(final ? 'The seventh bell' : chapter.name, final ? 'Epilogue' : 'Chapter 0' + (s.stage + 1) + '   /   ' + chapter.place)}</div>
  <div class="dialogue"><div class="kicker">${who}</div>
  <p>${text}</p><footer><span>${line + 1} / ${plot.length}</span>
  ${button('skip', 'Skip')}${button('next', line === plot.length - 1 ? (final ? 'Credits' : 'Fight') : 'Next  ›', true)}</footer></div>`,
    art,
  )
}
function credits() {
  const s = checkpoint!
  screen(
    'credits',
    `<article>${title('Dawn restored', 'Campaign complete')}
  <p>Level ${stats(s).level} &nbsp; · &nbsp; ${s.relics.length} of 5 relics &nbsp; · &nbsp; Run ${s.cycle + 1}</p>
  <p>${s.relics.length === 5 ? 'With all five keepsakes, Mira opens a clock shop. Above its door hangs the king’s signet, hammered into a little brass bell.' : 'Some keepsakes still lie in the ruins. Find all five for Mira’s final memory.'}</p>
  <p>Created for Jared Snipes · Snipes Systems<br>Treasure chest by Kay Lousberg · KayKit<br>Type by the Cinzel and Barlow projects</p>
  <p>New Game + keeps abilities, levels and relics. Blessings reset and enemies return stronger.</p>
  <div class="actions">${button('title', 'Title')}${button('plus', 'New Game +', true)}</div></article>`,
  )
}
function atGate() {
  if (!game) return
  const stage = game.save.stage
  if (stage === chapters.length - 1) {
    finish()
    return
  }
  const [name, detail, attack, defense] = vows[stage]
  setTheme('menu')
  screen(
    'reward',
    `<article>${title(name, 'Chapter clear   /   Choose a blessing')}
    <p>${detail}</p>
    <div class="rows">${button('courage', attack + '<small>Courage • +10% base power</small>')}
      ${button('shelter', defense + '<small>Shelter • +18 max health</small>')}</div>
    <p>Each blessing lasts until dawn.</p></article>`,
  )
}
function finish() {
  if (!game) return
  const s = game.save,
    chapter = game.chapter
  advance(s)
  save(s)
  setTheme('menu')
  if (s.completed) {
    line = 0
    closeView()
    dialogue(true)
    return
  }
  screen(
    'results',
    `<article>${title(chapter.place, 'Chapter clear')}
  <div class="summary">+${game.xp} XP &nbsp; • &nbsp; Level ${stats(s).level}</div>
  <p>${s.relics.includes(s.stage - 1) ? chapter.relic + ' recovered' : 'Relic left behind.'}</p>
  <p>Progress saved at ${chapters[s.stage].place}.</p>
  ${button('title', 'Title')} ${button('continue', 'Next chapter', true)}</article>`,
  )
}
function doAction(id: string) {
  unlock()
  sound('chime')
  toast = ''
  switch (id) {
    case 'title':
      main()
      break
    case 'shelter':
    case 'courage':
      if (page === 'reward' && game) {
        game.save.vows.push(id)
        finish()
      }
      break
    case 'new':
      startOptions()
      break
    case 'start':
      save(newRun(hero, difficulty))
      enter(checkpoint!)
      break
    case 'plus':
      save(nextCycle(checkpoint!))
      enter(checkpoint!)
      break
    case 'legacy':
      location.assign('?academy')
      break
    case 'continue':
      if (checkpoint?.completed) {
        line = 0
        dialogue(true)
      } else if (checkpoint) enter(checkpoint)
      break
    case 'hunter':
    case 'duelist':
      hero = id
      startOptions()
      break
    case 'story':
    case 'standard':
    case 'nightmare':
      difficulty = id
      startOptions()
      break
    case 'settings':
      menuBefore = page
      settings()
      break
    case 'help':
      menuBefore = page
      help()
      break
    case 'mute':
      silence()
      settings()
      break
    case 'detail':
      quality = !quality
      try {
        localStorage.setItem('eclipse.detail', quality ? 'high' : 'low')
      } catch {
        /* ephemeral */
      }
      resize()
      settings()
      break
    case 'fullscreen':
      if (document.fullscreenElement) void document.exitFullscreen()
      else void document.documentElement.requestFullscreen?.().catch(() => {})
      break
    case 'back':
      if (menuBefore === 'pause') pause()
      else main()
      break
    case 'pause':
      pause()
      break
    case 'traits':
    case 'abilities':
      abilities()
      break
    case 'retry':
      if (checkpoint) enter(checkpoint, true)
      break
    case 'resume':
      resume()
      break
    case 'skip':
    case 'next':
      line = id === 'skip' ? 99 : line + 1
      dialogue(page === 'ending')
      break
    default:
      if (id.startsWith('skill-') && game) {
        if (!toggle(game.save, id.slice(6) as Skill)) toast = 'Check the required level and available AP.'
        game.syncStats()
        // Persist build choices already earned at the checkpoint, without saving unbanked XP.
        if (checkpoint) {
          const updated = decode(JSON.stringify({ ...checkpoint, equipped: game.save.equipped }))
          if (updated) save(updated)
        }
        abilities()
      }
  }
}
const bindings: Record<string, Command> = {
  KeyJ: 'strike',
  KeyK: 'heavy',
  KeyE: 'use',
  KeyF: 'lock',
  KeyQ: 'swap',
  Digit1: 'burst',
  Digit2: 'heal',
  Digit3: 'ultimate',
  ShiftLeft: 'dodge',
  ShiftRight: 'dodge',
  Space: 'jump',
}
function movement() {
  const pressed = (a: string, b: string) => Number(keys.has(a) || keys.has(b))
  return view!.movement(
    pressed('KeyD', 'ArrowRight') - pressed('KeyA', 'ArrowLeft') + touch.x,
    pressed('KeyS', 'ArrowDown') - pressed('KeyW', 'ArrowUp') + touch.y,
  )
}
function input(command: Command) {
  if (page === 'battle' && game && view) game.command(command, movement())
}
document.addEventListener('click', (event) => {
  const node = (event.target as HTMLElement).closest('button')
  // Touch and mouse gameplay already fired on the owning pointer. Retain
  // keyboard and assistive-technology clicks, whose detail is zero.
  if (node?.closest('#hud') && event.detail !== 0) return
  if (node?.dataset.do) doAction(node.dataset.do)
  else if (node?.dataset.key) input(node.dataset.key as Command)
})
window.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return
  if (e.code === 'Tab' && ['battle', 'abilities', 'pause'].includes(page)) e.preventDefault()
  if (e.repeat) return
  if (e.code === 'Escape') {
    if (page === 'battle') pause()
    else if (page === 'pause' || page === 'abilities') resume()
    else if (page === 'settings' || page === 'help') doAction('back')
    else if (page === 'setup') main()
    return
  }
  if (
    (page === 'intro' || page === 'ending') &&
    ['Enter', 'Space', 'KeyE'].includes(e.code) &&
    !(e.target instanceof HTMLButtonElement)
  ) {
    e.preventDefault()
    doAction('next')
    return
  }
  if (page === 'title' && e.code === 'Enter' && !(e.target instanceof HTMLButtonElement)) {
    doAction(checkpoint ? 'continue' : 'new')
    return
  }
  if (e.code === 'Tab' && game?.player.hp && ['battle', 'abilities', 'pause'].includes(page)) {
    if (page === 'abilities') resume()
    else {
      toast = ''
      abilities()
    }
    return
  }
  if (page !== 'battle') return
  if (e.code === 'KeyC' && renderer) {
    if (document.pointerLockElement) document.exitPointerLock()
    else void renderer.domElement.requestPointerLock?.()?.catch(() => {})
  }
  keys.add(e.code)
  if (bindings[e.code]) {
    e.preventDefault()
    input(bindings[e.code])
  }
})
window.addEventListener('keyup', (e) => keys.delete(e.code))
function interrupt() {
  clearInput()
  if (page === 'battle') pause()
}
window.addEventListener('blur', interrupt)
window.addEventListener('pagehide', interrupt)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) interrupt()
  else last = performance.now()
})
let pendingResize = 0
function layoutChanged() {
  clearInput()
  if (pendingResize) return
  pendingResize = requestAnimationFrame(() => {
    pendingResize = 0
    resize()
  })
}
window.addEventListener('resize', layoutChanged)
window.screen.orientation?.addEventListener('change', layoutChanged)
new ResizeObserver(layoutChanged).observe(el('stage'))
function rotate(x: number, y: number) {
  if (!view || page !== 'battle') return
  view.yaw -= x * 0.005
  view.pitch = T.MathUtils.clamp(view.pitch + y * 0.003, -0.025, 0.34)
}
function cameraControls(canvas: HTMLCanvasElement) {
  let justLocked = false
  document.addEventListener('pointerlockchange', () => {
    justLocked = document.pointerLockElement === canvas
  })
  document.addEventListener('mousemove', (e) => {
    if (document.pointerLockElement !== canvas) return
    if (justLocked) {
      justLocked = false
      if (Math.abs(e.movementX) + Math.abs(e.movementY) > 160) return
    }
    rotate(e.movementX, e.movementY)
  })
}
function text(id: string, value: string) {
  if (el(id).textContent !== value) el(id).textContent = value
}
function bar(id: string, f: number) {
  el(id).style.transform = 'scaleX(' + f + ')'
}
const spells = [
  ['1', 'burst', 'Nova', 2, 32],
  ['2', 'heal', 'Mend', 3, 48],
  ['3', 'ultimate', 'Eclipse', 4, 100],
  ['Q', 'swap', 'Switch', 1, 0],
] as const
el('powers').innerHTML = spells
  .map(
    ([key, id, label]) =>
      `<button data-key="${id}"><kbd>${key}</kbd>${label}<small id="${id}"></small></button>`,
  )
  .join('')
el('moves').innerHTML =
  '<kbd>J</kbd> Strike <kbd>K</kbd> Heavy <kbd>Shift</kbd> Dodge <kbd>F</kbd> Lock <kbd>Tab</kbd> Abilities'
function hud(g: Battle) {
  const p = g.player,
    s = stats(g.save)
  text('name', heroes[g.save.hero])
  text('level', 'Lv. ' + s.level)
  text('hp', p.hp + ' / ' + p.max)
  bar('health', p.hp / p.max)
  bar('focus', g.focus / 100)
  bar('xp', s.level === 30 ? 1 : (g.save.xp - s.floor) / (s.next - s.floor))
  text(
    'points',
    touchMode
      ? g.focus +
          ' FP · ' +
          (s.level === 30 ? 'MAX' : s.next - g.save.xp + ' XP') +
          ' · ' +
          (s.ap - s.used) +
          ' AP'
      : g.focus +
          ' FP   •   ' +
          (s.level === 30 ? 'Max level' : s.next - g.save.xp + ' XP to next') +
          '   •   ' +
          (s.ap - s.used) +
          ' AP free',
  )
  text('area', '0' + (g.save.stage + 1) + '    /    ' + g.chapter.place)
  text(
    'task',
    g.clear
      ? g.save.stage === 4
        ? 'Ring the bell'
        : 'Cross the gate'
      : 'Wave ' + (g.wave + 1) + ' / ' + g.chapter.waves.length + '   ·   Defeat all foes',
  )
  text('notice', g.noticeTime > 0 ? g.message : '')
  text('action', g.prompt ? (touchMode ? '' : 'E   •   ') + g.prompt : '')
  const lock = el('lock')
  const pressed = String(!!g.locked?.hp)
  if (lock.getAttribute('aria-pressed') !== pressed) lock.setAttribute('aria-pressed', pressed)
  text('chain', g.chain >= 2 ? g.chain + ' hits' : '')
  for (const [, id, , level, cost] of spells) {
    text(
      id,
      s.level < level
        ? 'Lv. ' + level
        : id === 'swap'
          ? g.swapCd > 0
            ? g.swapCd.toFixed(1)
            : g.duel
              ? 'Caius'
              : 'Vesper'
          : cost + ' FP',
    )
    el(id).parentElement!.classList.toggle(
      'dim',
      s.level < level || g.focus < cost || (id === 'swap' && g.swapCd > 0),
    )
  }
}
function frame(now: number) {
  requestAnimationFrame(frame)
  if (document.hidden || (page !== 'battle' && page !== 'intro')) return
  const step = touchMode ? 1000 / (quality ? 60 : 30) : 0
  if (now - last < step - 0.8) return
  const dt = Math.min(0.1, Math.max(0, (now - last) * 0.001))
  last = now
  if (page === 'battle' && game && view) {
    const m = movement()
    for (let time = dt; time > 0; time -= 1 / 60) game.step(Math.min(time, 1 / 60), m)
    view.draw(dt)
    hud(game)
    if (!game.player.hp && game.player.phase === 1) {
      screen(
        'defeat',
        '<article>' +
          title('Fallen', game.chapter.place) +
          paragraph(
            'Try a dodge as the red ring fills. ' +
              (touchMode ? 'Tap Switch' : 'Press Q') +
              ' to swap and avoid a hit.',
          ) +
          button('retry', 'Retry chapter', true) +
          ' ' +
          button('title', 'Title') +
          '</article>',
      )
    } else if (game.finished) atGate()
  } else if (page === 'intro' && view) view.draw(dt, true)
}
read()
main()
requestAnimationFrame(frame)

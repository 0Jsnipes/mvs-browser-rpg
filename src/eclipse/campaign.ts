export type Hero = 'hunter' | 'duelist'
export type Foe = 'guard' | 'wraith' | 'knight'
export type Difficulty = 'story' | 'standard' | 'nightmare'
export const heroes = { hunter: 'Caius', duelist: 'Vesper' }
export const difficulties = { story: 0.55, standard: 1, nightmare: 1.55 }

type Chapter = {
  place: string
  name: string
  plot: [string, string][]
  waves: Foe[][]
  relic: string
  boss?: string
}

export const chapters: Chapter[] = [
  {
    name: 'The missing hour',
    place: 'Vigil Bridge',
    relic: 'Brass minute hand',
    plot: [
      ['Vesper', 'That bell should have struck six. How many mornings have you watched it fail?'],
      ['Caius', 'Nine. Every night they take another name off the doors. This morning my sister’s was gone.'],
      ['Vesper', 'Then follow me. I used to steal those names. The Crown keeps them inside the clock.'],
    ],
    waves: [['guard'], ['guard', 'guard']],
  },
  {
    name: 'A garden of debts',
    place: 'Ember Court',
    relic: 'Sealed confession',
    plot: [
      ['Caius', 'You carved these trees?'],
      ['Vesper', 'One mark for each person I handed over. He promised me a cure for the thirst.'],
      ['Caius', 'Give me the knife. When we bring someone home, we’ll cross their mark out together.'],
    ],
    waves: [
      ['wraith', 'guard'],
      ['guard', 'wraith', 'guard'],
    ],
  },
  {
    name: 'The girl in the ice',
    place: 'Pale Sanctuary',
    relic: 'A silver hairpin',
    boss: 'Keeper of Frost',
    plot: [
      ['Mira', 'Cai? It’s cold in here. I can hear the king counting in his sleep.'],
      ['Caius', 'Mira! Stay with me. I’ll break the glass.'],
      ['Mira', 'Wait. When he raises both hands, look under your feet. Run before the circle closes.'],
    ],
    waves: [['wraith', 'wraith'], ['knight']],
  },
  {
    name: 'The red water',
    place: 'Drowned Citadel',
    relic: 'Keeper’s signet',
    boss: 'The Last Bailiff',
    plot: [
      ['Vesper', 'This is where I drank from his cup. The people below the water are still breathing.'],
      ['Caius', 'I can see the chains. Hold off the bailiff while I cut them.'],
      ['Vesper', 'Make it quick, handsome. I was hoping to be dancing with you by sunrise.'],
    ],
    waves: [
      ['guard', 'wraith', 'guard'],
      ['wraith', 'knight'],
    ],
  },
  {
    name: 'Give back the dawn',
    place: 'Throne of Hours',
    relic: 'The first match',
    boss: 'Aster, the Hollow King',
    plot: [
      ['Aster', 'One soul buys this city one more night. Let the sun rise and you will both turn to ash.'],
      ['Vesper', 'You said a lot of things to me the night I took that cup.'],
      ['Caius', 'Mira, when the bell starts to move, hit it as hard as you can.'],
    ],
    waves: [['guard', 'guard', 'wraith'], ['knight']],
  },
]
export const ending = [
  ['Mira', 'It took both hands to lift the hammer. I rang it six times. I might have rung it seven.'],
  ['Caius', 'When I opened my eyes, every door on our street had a name again.'],
  ['Vesper', 'You still owe me a dance. And I know a garden where we have a lot of work to do.'],
]
export const traits = [
  { id: 'heart', name: 'Iron heart', level: 1, cost: 1, detail: '+30 maximum health' },
  { id: 'haste', name: 'Quickstep', level: 2, cost: 1, detail: 'Shorter dodge recovery' },
  { id: 'claw', name: 'Razor edge', level: 3, cost: 2, detail: '+22% strike damage' },
  { id: 'soul', name: 'Deep well', level: 4, cost: 2, detail: '+50% focus from attacks' },
  { id: 'fang', name: 'Night feast', level: 5, cost: 2, detail: 'Heal 14 HP on each kill' },
  { id: 'ward', name: 'Star mantle', level: 6, cost: 2, detail: 'Take 20% less damage' },
  { id: 'echo', name: 'Afterimage', level: 7, cost: 3, detail: 'Finishers hit twice' },
  { id: 'nova', name: 'Supernova', level: 9, cost: 3, detail: '+70% eclipse damage' },
] as const
export type Skill = (typeof traits)[number]['id']
export const vows = [
  [
    'A bell without hands',
    'The clockmaker recognizes the cut of the key in your hand. He can wind one spring before the city notices.',
    'Wind the hammer',
    'Wind the shield',
  ],
  [
    'A name among the leaves',
    'A voice answers from the first tree. The woman who planted it offers you the last fruit of the garden.',
    'Taste the fire',
    'Save the seeds',
  ],
  [
    'A crack in the glass',
    'Mira pushes a tiny shard through the ice. Even here, she remembers how you used to play knights.',
    'Sharpen it',
    'Wear it close',
  ],
  [
    'A cup in the water',
    'With the chains broken, a hundred families rise to the surface. The old ferryman offers one blessing for the last crossing.',
    'Ask for courage',
    'Ask for shelter',
  ],
]
export type Vow = 'courage' | 'shelter'
export type Save = {
  version: 1
  xp: number
  stage: number
  cycle: number
  hero: Hero
  difficulty: Difficulty
  equipped: Skill[]
  relics: number[]
  completed: boolean
  vows: Vow[]
}
export const newRun = (hero: Hero, difficulty: Difficulty): Save => ({
  version: 1,
  xp: 0,
  stage: 0,
  cycle: 0,
  hero,
  difficulty,
  equipped: ['heart'],
  relics: [],
  completed: false,
  vows: [],
})
export const threshold = (level: number) => (level - 1) * (42 + 6 * level)
export const maxLevel = 30
export function stats(save: Save) {
  let level = 1
  while (level < maxLevel && save.xp >= threshold(level + 1)) level++
  const equipped = (id: Skill) => save.equipped.includes(id)
  const ap = 2 + Math.floor(level / 2) + Math.floor(save.relics.length / 2)
  const used = traits.filter((t) => equipped(t.id)).reduce((v, t) => v + t.cost, 0)
  const courage = save.vows.filter((v) => v === 'courage').length,
    shelter = save.vows.length - courage
  const hp = 100 + shelter * 18 + 8 * (level - 1) + (equipped('heart') ? 30 : 0) + save.relics.length * 4
  return {
    level,
    hp,
    ap,
    used,
    equipped,
    courage,
    shelter,
    power: 1 + 0.087 * (level - 1) + courage * 0.1,
    next: threshold(level + 1),
    floor: threshold(level),
  }
}
export function toggle(save: Save, id: Skill): boolean {
  const trait = traits.find((t) => t.id === id)
  if (!trait) return false
  const s = stats(save)
  if (s.equipped(id)) save.equipped = save.equipped.filter((i) => i !== id)
  else if (s.level >= trait.level && s.ap - s.used >= trait.cost) save.equipped.push(id)
  else return false
  return true
}
export const slot = 'mvs.eclipse.v1'
const between = (v: unknown, max: number) =>
  typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= max
export function decode(data: string | null): Save | null {
  if (!data) return null
  try {
    const s = JSON.parse(data)
    if (
      s.version !== 1 ||
      !between(s.xp, 1e8) ||
      !between(s.stage, chapters.length - 1) ||
      typeof s.hero !== 'string' ||
      typeof s.difficulty !== 'string' ||
      !between(s.cycle, 9999) ||
      !Object.hasOwn(heroes, s.hero) ||
      !Object.hasOwn(difficulties, s.difficulty) ||
      typeof s.completed !== 'boolean' ||
      !Array.isArray(s.relics) ||
      !Array.isArray(s.equipped)
    )
      return null
    const result = newRun(s.hero, s.difficulty)
    result.stage = s.stage
    result.completed = s.completed && s.stage === chapters.length - 1
    result.cycle = s.cycle
    result.xp = s.xp
    if (Array.isArray(s.vows))
      result.vows = s.vows
        .filter((v: unknown) => v === 'courage' || v === 'shelter')
        .slice(0, Math.min(vows.length, result.stage))
    result.equipped = []
    result.relics = [...new Set<number>(s.relics.filter((n: number) => between(n, chapters.length - 1)))]
    for (const skill of new Set<Skill>(s.equipped)) {
      if (!result.equipped.includes(skill)) toggle(result, skill)
    }
    return result
  } catch {
    return null
  }
}
export function nextCycle(save: Save): Save {
  return {
    ...structuredClone(save),
    cycle: Math.min(9999, save.cycle + 1),
    vows: [],
    stage: 0,
    completed: false,
  }
}

export function advance(save: Save) {
  save.completed = save.stage === chapters.length - 1
  if (!save.completed) save.stage++
}

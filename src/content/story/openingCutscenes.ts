export interface StoryCutsceneDefinition {
  id: string
  title: string
  beats: string[]
}

export const openingCutscenes: StoryCutsceneDefinition[] = [
  {
    id: 'hallway-confrontation',
    title: 'The Last Day of School',
    beats: [
      'On Quinn’s last day at school, a hallway confrontation turns into a powered attack. A crowd gathers, but Quinn leaves school alone.',
    ],
  },
  {
    id: 'book-awakening',
    title: 'The Inherited Book',
    beats: [
      'At home, a shard from Quinn’s damaged glasses cuts his thumb. A drop of blood touches the book his parents left him.',
      'The book glows, opens, and disappears. Quinn loses consciousness as a message begins.',
    ],
  },
  {
    id: 'system-awakening',
    title: 'The Vampire System',
    beats: [
      'Quinn wakes with his vision restored and discovers a status screen. It identifies him at Level 1 and shows locked skills.',
      'A daily quest asks him to drink two litres of water. Completing it grants 5 EXP.',
    ],
  },
  {
    id: 'sunlight-effect',
    title: 'A New Weakness',
    beats: [
      'Direct sunlight halves Quinn’s stats and HP. The system adds a daily quest to avoid direct sunlight for eight hours, with a 5 EXP reward.',
    ],
  },
  {
    id: 'bus-transit',
    title: 'The Journey',
    beats: [
      'Quinn boards the bus bound for military school. During the journey, a substance in the air makes the students sleepy.',
      'Sergeant Griff covers Quinn with a black bag after he resists the substance. Quinn loses consciousness.',
    ],
  },
  {
    id: 'academy-arrival',
    title: 'Military Academy',
    beats: [
      'Quinn wakes with the students at the military academy. Sergeant Griff explains that their wrist devices identify them and provide access around the base.',
      'Griff announces that the students’ levels will be tested. The chapter stops before Quinn’s result.',
    ],
  },
]

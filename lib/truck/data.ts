export type Phase = 'morning' | 'afternoon' | 'sunset' | 'night'
export type Season = 'summer' | 'monsoon' | 'winter'
export type PageId = 'home' | 'about' | 'projects' | 'journey'
export type PovMode = 'cabin' | 'hood' | 'chase'
export type Gear = 'R' | 'N' | '1' | '2' | '3' | '4' | '5'

export const GEARS: Gear[] = ['R', 'N', '1', '2', '3', '4', '5']
export const POV_MODES: PovMode[] = ['cabin', 'hood', 'chase']
export const POV_LABEL: Record<PovMode, string> = {
  cabin: 'Cabin POV',
  hood: 'Hood Cam',
  chase: '3rd Person',
}

export const PHASES: Phase[] = ['morning', 'afternoon', 'sunset', 'night']
export const SEASONS: Season[] = ['summer', 'monsoon', 'winter']

export const PHASE_LABEL: Record<Phase, string> = {
  morning: 'Morning',
  afternoon: 'Afternoon',
  sunset: 'Golden Sunset',
  night: 'Night',
}

export const SEASON_LABEL: Record<Season, string> = {
  summer: 'Summer',
  monsoon: 'Monsoon',
  winter: 'Winter',
}

export type NpcOutfit =
  | 'black-hoodie-white-pants'
  | 'white-hoodie-black-jeans'
  | 'traditional-saree'
  | 'chai-wala-modi'
  | 'ayush-saree'

export type Npc = {
  id: string
  name: string
  title: string
  stall: string
  dialogue: string
  action: { label: string; href?: string }
  outfit: NpcOutfit
  topColor: string
  bottomColor: string
  kurta: string
  hair: string
  skin: string
  accent: string
  audioSrc?: string
  voiceLine?: string
  clapping?: boolean
}

export const NPCS: Npc[] = [
  {
    id: 'mahi',
    name: 'Mahi',
    title: 'Developer • Dev Space',
    stall: "MAHI'S DEV DHABA",
    dialogue: 'Welcome to my dev space! Check out my work.',
    action: { label: 'Visit Website', href: 'https://coder-mahi.github.io' },
    outfit: 'black-hoodie-white-pants',
    topColor: '#141418',
    bottomColor: '#f4f4f6',
    kurta: '#141418',
    hair: '#1a0f0a',
    skin: '#c98b5e',
    accent: '#ffc93c',
  },
  {
    id: 'rishi',
    name: 'Rishi',
    title: 'Builder • Code Stop',
    stall: 'RISHI CODE POINT',
    dialogue: "Hey! I'm Rishi—let's build something awesome.",
    action: { label: 'Visit Website', href: 'https://code-rishii.github.io' },
    outfit: 'white-hoodie-black-jeans',
    topColor: '#f5f6fa',
    bottomColor: '#15171e',
    kurta: '#f5f6fa',
    hair: '#2a1a10',
    skin: '#b97a4f',
    accent: '#7fe3d8',
  },
  {
    id: 'sam',
    name: 'Sam',
    title: 'Vibe Curator • Juice Corner',
    stall: "SAM'S JUICE CORNER",
    dialogue: 'Good vibes only on this highway!',
    action: {
      label: 'Visit Instagram',
      href: 'https://www.instagram.com/samantharuthprabhuoffl/?hl=en',
    },
    outfit: 'traditional-saree',
    topColor: '#c8102e',
    bottomColor: '#9b0c23',
    kurta: '#c8102e',
    hair: '#24140d',
    skin: '#d9a27a',
    accent: '#ffd166',
  },
  {
    id: 'chaiwala',
    name: 'Chai Wala',
    title: 'Highway Tapri • Koyal Special',
    stall: 'MITRON CHAI TAPRI',
    dialogue: 'Ek baar sendha namak laga ke chai piyo—awaaz bilkul koyal ki tarah niklegi!',
    action: { label: 'Replay Koyal Audio' },
    outfit: 'chai-wala-modi',
    topColor: '#f8fafc',
    bottomColor: '#e2e8f0',
    kurta: '#ff9933',
    hair: '#e5e7eb',
    skin: '#d6a481',
    accent: '#ff9933',
    audioSrc: './audio/koyal.mp3',
  },
  {
    id: 'ayush',
    name: 'Ayush',
    title: 'Highway Stop • Hijara Stand',
    stall: 'HIJARA STAND',
    dialogue: 'Ae hero! Gaadi roko, dua lete jao—safar mangalmay hoga!',
    action: { label: 'Replay Ayush Audio' },
    outfit: 'ayush-saree',
    topColor: '#e11d48',
    bottomColor: '#be123c',
    kurta: '#e11d48',
    hair: '#1c1917',
    skin: '#c6865c',
    accent: '#f472b6',
    voiceLine: 'Ae hero! Gaadi roko, dua lete jao, safar mangalmay hoga!',
    clapping: true,
  },
]

export type Track = {
  id: string
  title: string
  artist: string
  side: string
  label: string
  shell: string
}

const SHELL_COLORS = ['#c8102e', '#1d3b8f', '#5b2a86', '#0f7a6f', '#8a3b12', '#1f4e5f', '#7c1d4c']
const LABEL_COLORS = ['#ffc93c', '#ff9933', '#b8f2e6', '#ffb3d1', '#e9d5ff', '#fde68a', '#fed7aa']

const RAW_SONGS = [
  { id: 'rqEjOLu105I', title: 'Bahut Pyar Karte Hai', artist: 'S.P. Balasubramaniam' },
  { id: '5MIGQBpVeqs', title: 'Mujhse Mohabbat Ka', artist: 'Kumar Sanu' },
  { id: 'Q97LLDLxE98', title: 'Tumse Milne Ko Dil', artist: 'Alka Yagnik' },
  { id: 'O5qahfzGtc8', title: 'Jeeta Tha Jiske Liye', artist: 'Kumar Sanu' },
  { id: 'Mj3KyjuKbqI', title: 'Aaye Ho Meri Zindagi Mein', artist: 'Udit Narayan' },
  { id: 'XOj4ldIWbK8', title: 'Tum Dil Ki Dhadkan Mein', artist: 'Abhijeet' },
  { id: 'fE4WaKDHBFo', title: 'Agar Tum Na Hote', artist: 'R.D. Burman' },
  { id: 'xxG3XA4fCww', title: 'Mere Rang Mein Rangne Wali', artist: 'S.P. Balasubrahmanyam' },
  { id: '5EZagydXjNU', title: 'Ek Sanam Chahiye Aashiqui Ke Liye', artist: 'Kumar Sanu' },
  { id: 'd7MDzmchS50', title: 'Yeh Dil Deewana', artist: 'Sonu Nigam' },
  { id: 'xKb6lP3JxrA', title: 'Pardesi Pardesi', artist: 'Udit Narayan' },
  { id: 'fZozVRg1gyE', title: 'Chand Se Parda', artist: 'Kumar Sanu' },
  { id: 'ER7RoDTT2_4', title: 'Barsaat Ke Mausam Mein', artist: 'Kumar Sanu' },
  { id: 'eLzEykVMZn0', title: 'Ae Kash Ke Hum', artist: 'Jatin-Lalit' },
  { id: '2LFNbp2_NNY', title: 'Dil Ke Badle Sanam', artist: 'Udit Narayan' },
  { id: 'qDIQ6HXu5Rg', title: 'Aksar Is Duniya Mein', artist: 'Alka Yagnik' },
  { id: 'IJNR_UVLDhs', title: 'Main Nikla Gaddi Leke', artist: 'Udit Narayan' },
]

export const TRACKS: Track[] = RAW_SONGS.map((s, i) => ({
  ...s,
  side: s.artist,
  shell: SHELL_COLORS[i % SHELL_COLORS.length],
  label: LABEL_COLORS[i % LABEL_COLORS.length],
}))

export type GhostLore = {
  id: 'chudail' | 'daayan' | 'pret' | 'stree'
  name: string
  hindi: string
  whisper: string
  lore: string
  accent: string
}

export const GHOSTS: GhostLore[] = [
  {
    id: 'chudail',
    name: 'Chudail',
    hindi: 'चुड़ैल',
    whisper: 'Ghungroo ki awaaz suni... peeche mat mudna!',
    lore: 'Spotted in a white saree with reversed feet along deserted midnight highways.',
    accent: '#e2e8f0',
  },
  {
    id: 'daayan',
    name: 'Daayan',
    hindi: 'डायन',
    whisper: 'Aaj ki raat tu aage nahi ja sakta...',
    lore: 'An ancient highway witch whose echoing laugh travels faster than your headlights.',
    accent: '#ef4444',
  },
  {
    id: 'pret',
    name: 'Pret Aatma',
    hindi: 'प्रेत आत्मा',
    whisper: 'Kohre mein koi saath baitha hai...',
    lore: 'A restless spirit that materializes inside winter highway fog at 3 AM.',
    accent: '#38bdf8',
  },
  {
    id: 'stree',
    name: 'Stree (Nale Ba)',
    hindi: 'स्त्री • ओ स्त्री कल आना',
    whisper: 'Darwaza kholo... main akeli hoon...',
    lore: 'Three knocks on the truck window—never look back if she calls your name.',
    accent: '#f43f5e',
  },
]

export const ROUTE_KM = 30
export const CITIES = [
  { name: 'Patna', hindi: 'पटना', km: 0 },
  { name: 'Gaya', hindi: 'गया', km: 12 },
  { name: 'Varanasi', hindi: 'वाराणसी', km: 30 },
]

export type Project = {
  title: string
  tagline: string
  description: string
  tech: string[]
  demo: string
  github: string
  color: string
  accent: string
}

export const PROJECTS: Project[] = [
  {
    title: 'Chai Tracker',
    tagline: 'Har ghoont ka hisaab',
    description: 'A playful habit tracker that logs your daily cutting chai with streaks and charts.',
    tech: ['Next.js', 'TypeScript', 'Tailwind'],
    demo: 'https://coder-mahi.github.io',
    github: 'https://github.com/coder-mahi',
    color: '#ff9933',
    accent: '#c8102e',
  },
  {
    title: 'Dhaba Finder',
    tagline: 'Best parathas on NH-19',
    description: 'Map-based finder for highway dhabas with ratings, menus and open hours.',
    tech: ['React', 'Leaflet', 'Node.js'],
    demo: 'https://coder-mahi.github.io',
    github: 'https://github.com/coder-mahi',
    color: '#10a39a',
    accent: '#ffc93c',
  },
  {
    title: 'Bollywood Beat Lab',
    tagline: 'Tabla meets 808',
    description: 'A browser drum machine built with the Web Audio API featuring tabla and dholak kits.',
    tech: ['Web Audio', 'Canvas', 'JavaScript'],
    demo: 'https://code-rishii.github.io',
    github: 'https://github.com/code-rishii',
    color: '#e83f8a',
    accent: '#ffc93c',
  },
  {
    title: 'DSA Yatra',
    tagline: 'Algorithms, visualised',
    description: 'Step-by-step visualiser for sorting, graphs and DP with Hinglish explanations.',
    tech: ['C++', 'Python', 'React'],
    demo: 'https://code-rishii.github.io',
    github: 'https://github.com/code-rishii',
    color: '#ffc93c',
    accent: '#1d3b8f',
  },
  {
    title: 'Rangoli Generator',
    tagline: 'Symmetry in SVG',
    description: 'Generative rangoli patterns you can tweak, animate and download as SVG.',
    tech: ['SVG', 'TypeScript', 'Vite'],
    demo: 'https://coder-mahi.github.io',
    github: 'https://github.com/coder-mahi',
    color: '#5b2a86',
    accent: '#ff9933',
  },
  {
    title: 'Desi Truck Driver',
    tagline: 'This very highway',
    description: 'The portfolio you are driving right now — multi-POV highway, gearbox, NPCs & ghost lore.',
    tech: ['Next.js', 'Canvas', 'Web Audio'],
    demo: 'https://code-rishii.github.io',
    github: 'https://github.com/code-rishii',
    color: '#c8102e',
    accent: '#ffc93c',
  },
]

export const JOURNEY = [
  {
    year: '1st Year',
    km: 'KM 0',
    title: 'Learning C, C++, Python',
    body: 'Started the engine. Pointers, loops, and the first "Hello, World!" — every bug a pothole, every fix a smooth stretch.',
    tags: ['C', 'C++', 'Python'],
  },
  {
    year: '2nd Year',
    km: 'KM 100',
    title: 'Learning DSA & Web Development',
    body: 'Shifted gears into arrays, trees and graphs, while building the first websites with HTML, CSS and JavaScript.',
    tags: ['DSA', 'HTML', 'CSS', 'JavaScript'],
  },
  {
    year: '3rd Year',
    km: 'KM 200',
    title: 'Exploring Advanced Programming',
    body: 'Highway speeds: React, Next.js, APIs, databases and system design. Shipping real projects with real users.',
    tags: ['React', 'Next.js', 'APIs', 'System Design'],
  },
  {
    year: '4th Year',
    km: 'KM 300',
    title: 'Getting Ready !!!',
    body: 'Polishing the truck for the long haul — internships, open source and interview prep. Destination: industry.',
    tags: ['Internships', 'Open Source', 'Interviews'],
  },
]

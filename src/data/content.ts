export interface QuiltItem {
  id: string;
  name: string;
  origin: string;
  description: string;
  palette: [string, string, string, string]; // bg, primary, secondary, accent
}

export interface PersonItem {
  id: string;
  region: string;
  skin: string;
  hair: string;
  top: string;
  bottom: string;
  accent: string;
  hat?: 'none' | 'beret' | 'chullo' | 'headscarf' | 'crown' | 'sombrero' | 'beanie' | 'bun';
}

export interface OrnamentItem {
  id: string;
  name: string;
  culture: string;
  greeting: string;
  lang: string;
  description: string;
  x: number; // % on tree canvas (0-100)
  y: number; // % on tree canvas (0-100)
  colors: [string, string, string];
}

export interface CardCopy {
  badge: string;
  greeting: string;
  moment1: string;
  moment2: string;
  finaleHeading: string;
  signoff: string;
  sender: string;
}

export const DEFAULT_COPY: CardCopy = {
  badge: 'To my friends and family',
  greeting: 'Dear friends,',
  moment1:
    'Another year has woven itself into memory — full of quiet mornings, loud laughter, and small kindnesses that stayed long after the day ended. As winter lights come on across the map, I wanted to stitch a small note just for you.',
  moment2:
    'Thank you for the laughs, the kindness and every memory we share. Distance is only a longer piece of thread. Wherever today finds you, I’m holding the other end.',
  finaleHeading: 'May your lights stay on all year long',
  signoff: 'With love,',
  sender: 'AshfaQ',
};

export function readCopyFromUrl(search = window.location.search): CardCopy {
  const params = new URLSearchParams(search);
  return {
    badge: params.get('tag')?.trim() || DEFAULT_COPY.badge,
    greeting: params.get('to')?.trim()
      ? `Dear ${params.get('to')!.trim()},`
      : DEFAULT_COPY.greeting,
    moment1: params.get('m1')?.trim() || DEFAULT_COPY.moment1,
    moment2: params.get('m2')?.trim() || DEFAULT_COPY.moment2,
    finaleHeading: params.get('wish')?.trim() || DEFAULT_COPY.finaleHeading,
    signoff: DEFAULT_COPY.signoff,
    sender: params.get('from')?.trim() || DEFAULT_COPY.sender,
  };
}

export const QUILT_ITEMS: QuiltItem[] = [
  {
    id: 'kantha',
    name: 'Nakshi kantha',
    origin: 'Bengal',
    description:
      'Running-stitch quilts crafted from layered saris, rippling with lotus blossoms, rivers, and folk stories.',
    palette: ['#9e1c22', '#e9b43a', '#fdf3e7', '#1e5078'],
  },
  {
    id: 'sashiko',
    name: 'Sashiko',
    origin: 'Japan',
    description:
      'Deep indigo cloth reinforced with crisp white geometric stitches — hemp leaves and overlapping ocean waves.',
    palette: ['#1a4066', '#fdf3e7', '#6c9ec4', '#12304d'],
  },
  {
    id: 'tenango',
    name: 'Tenango',
    origin: 'Mexico',
    description:
      'Vibrant satin-stitch flora and woodland birds blooming across hand-drawn cotton from the sierra of Hidalgo.',
    palette: ['#fdf3e7', '#b41d24', '#2b7a4b', '#e9b43a'],
  },
  {
    id: 'adire',
    name: 'Adire',
    origin: 'Nigeria',
    description:
      'Yoruba indigo-dyed textiles patterned with cassava-paste resist motifs celebrating proverbs and nature.',
    palette: ['#132f4c', '#fdf3e7', '#4a83b0', '#e9b43a'],
  },
  {
    id: 'vyshyvka',
    name: 'Vyshyvka',
    origin: 'Ukraine',
    description:
      'Cross-stitched geometric stars and red viburnum berries worn as embroidered talismans of warmth and protection.',
    palette: ['#fdf3e7', '#b41d24', '#182433', '#d98a2b'],
  },
  {
    id: 'boteh',
    name: 'Boteh',
    origin: 'Kashmir',
    description:
      'Intricate paisley teardrops woven in fine highland wool, symbolizing renewal and swaying cypress trees.',
    palette: ['#7e1920', '#e9b43a', '#2c6b54', '#fdf3e7'],
  },
  {
    id: 'awayo',
    name: 'Awayo',
    origin: 'The Andes',
    description:
      'Hand-loomed striped carrying cloths from Bolivia and Peru rich with mountain diamond geometry.',
    palette: ['#b41d24', '#e9b43a', '#1e5078', '#2a7b4f'],
  },
  {
    id: 'selburose',
    name: 'Selburose',
    origin: 'Norway',
    description:
      'The eight-petaled knitted winter rose of Selbu, worked in crisp two-color Nordic stranded wool.',
    palette: ['#1e5078', '#fdf3e7', '#b41d24', '#12304d'],
  },
  {
    id: 'tatreez',
    name: 'Tatreez',
    origin: 'Palestine',
    description:
      'Rich cross-stitched cypresses, eight-pointed stars, and rose motifs passed down across generations.',
    palette: ['#1b2130', '#b41d24', '#e9b43a', '#2e7d52'],
  },
  {
    id: 'kawung',
    name: 'Kawung batik',
    origin: 'Java',
    description:
      'Four-lobed palm-fruit symmetry drawn in warm beeswax and dyed soga brown, symbolizing harmony and balance.',
    palette: ['#3d2517', '#e9b43a', '#fdf3e7', '#8c5a32'],
  },
  {
    id: 'bojagi',
    name: 'Bojagi',
    origin: 'Korea',
    description:
      'Geometric patchwork wrapping cloths pieced from vibrant silk remnants — wrapping good fortune in every fold.',
    palette: ['#1e5078', '#b41d24', '#e9b43a', '#fdf3e7'],
  },
  {
    id: 'aran',
    name: 'Aran cables',
    origin: 'Ireland',
    description:
      'Sculpted wool cables, diamonds, and honeycomb stitches knitted for warmth against Atlantic winter winds.',
    palette: ['#f5e6d3', '#d4bfa6', '#a89076', '#1e5078'],
  },
];

export const PEOPLE_ITEMS: PersonItem[] = [
  { id: 'bengal', region: 'Bengal', skin: '#c68652', hair: '#1d1c24', top: '#b41d24', bottom: '#e9b43a', accent: '#fdf3e7', hat: 'bun' },
  { id: 'japan', region: 'Japan', skin: '#f1c7a6', hair: '#1c1d26', top: '#1e5078', bottom: '#2b6a96', accent: '#b41d24', hat: 'bun' },
  { id: 'mexico', region: 'Mexico', skin: '#cf9363', hair: '#211c1a', top: '#fdf3e7', bottom: '#2b7a4b', accent: '#b41d24', hat: 'sombrero' },
  { id: 'ghana', region: 'Ghana', skin: '#7c4829', hair: '#181414', top: '#e9b43a', bottom: '#b41d24', accent: '#2b7a4b', hat: 'headscarf' },
  { id: 'ukraine', region: 'Ukraine', skin: '#f3ccb0', hair: '#c98e3a', top: '#fdf3e7', bottom: '#1e5078', accent: '#b41d24', hat: 'crown' },
  { id: 'philippines', region: 'Philippines', skin: '#d1986a', hair: '#1d1b1e', top: '#fdf3e7', bottom: '#1e5078', accent: '#e9b43a', hat: 'none' },
  { id: 'ethiopia', region: 'Ethiopia', skin: '#8c5332', hair: '#1b1615', top: '#fdf3e7', bottom: '#fdf3e7', accent: '#2b7a4b', hat: 'headscarf' },
  { id: 'norway', region: 'Norway', skin: '#f5d2b8', hair: '#d9b15f', top: '#1e5078', bottom: '#12304d', accent: '#b41d24', hat: 'beanie' },
  { id: 'korea', region: 'Korea', skin: '#f2c8a7', hair: '#1c1c24', top: '#e9b43a', bottom: '#b41d24', accent: '#1e5078', hat: 'bun' },
  { id: 'peru', region: 'Peru', skin: '#c88d5c', hair: '#1e1918', top: '#b41d24', bottom: '#12304d', accent: '#e9b43a', hat: 'chullo' },
  { id: 'scotland', region: 'Scotland', skin: '#f4cdb3', hair: '#b84c27', top: '#12304d', bottom: '#b41d24', accent: '#2b7a4b', hat: 'beret' },
  { id: 'california', region: 'California', skin: '#d99e70', hair: '#4a3222', top: '#2b7a4b', bottom: '#1e5078', accent: '#e9b43a', hat: 'beanie' },
];

export const ORNAMENT_ITEMS: OrnamentItem[] = [
  {
    id: 'parol',
    name: 'Parol',
    culture: 'Philippines',
    greeting: 'Maligayang Pasko!',
    lang: 'tl',
    description: 'A glowing five-pointed star lantern with flowing tails, hung in windows to welcome the season.',
    x: 50,
    y: 15.5,
    colors: ['#e9b43a', '#b41d24', '#fdf3e7'],
  },
  {
    id: 'pinata',
    name: 'Star piñata',
    culture: 'Mexico',
    greeting: '¡Feliz Navidad!',
    lang: 'es',
    description: 'Seven colorful points bursting with sweets and laughter during Las Posadas gatherings.',
    x: 33,
    y: 28,
    colors: ['#b41d24', '#e9b43a', '#2b9c78'],
  },
  {
    id: 'alpona',
    name: 'Alpona',
    culture: 'Bengal',
    greeting: 'শুভ বড়দিন!',
    lang: 'bn',
    description: 'Delicate hand-painted rice-paste lotus motifs drawn on doorsteps to welcome warmth and joy.',
    x: 67,
    y: 28,
    colors: ['#fdf3e7', '#b41d24', '#e9b43a'],
  },
  {
    id: 'crane',
    name: 'Origami crane',
    culture: 'Japan',
    greeting: 'メリークリスマス!',
    lang: 'ja',
    description: 'A folded paper crane symbolizing peace, longevity, and quiet wishes carried on winter air.',
    x: 31,
    y: 41,
    colors: ['#fdf3e7', '#d94848', '#e9b43a'],
  },
  {
    id: 'cross',
    name: 'Ethiopian cross',
    culture: 'Ethiopia',
    greeting: 'መልካም ገና!',
    lang: 'am',
    description: 'Intricate latticework celebrated during Genna, shining with golden interwoven geometry.',
    x: 50,
    y: 41,
    colors: ['#e9b43a', '#b87d1e', '#fdf3e7'],
  },
  {
    id: 'hibiscus',
    name: 'Hibiscus',
    culture: 'Hawaii',
    greeting: 'Mele Kalikimaka!',
    lang: 'haw',
    description: 'A bright coastal blossom reminding us that Christmas also arrives with ocean breezes and palms.',
    x: 69,
    y: 41,
    colors: ['#e24352', '#e9b43a', '#2b7a4b'],
  },
  {
    id: 'diya',
    name: 'Diya',
    culture: 'India',
    greeting: 'शुभ क्रिसमस!',
    lang: 'hi',
    description: 'A warm earthen oil lamp whose gentle flame celebrates light overcoming the longest winter nights.',
    x: 24,
    y: 53,
    colors: ['#c96428', '#e9b43a', '#fdf3e7'],
  },
  {
    id: 'karavaki',
    name: 'Karavaki',
    culture: 'Greece',
    greeting: 'Καλά Χριστούγεννα!',
    lang: 'el',
    description: 'A decorated wooden holiday boat strung with fairy lights, honoring sailors returning safely home.',
    x: 41,
    y: 53,
    colors: ['#fdf3e7', '#2c76b3', '#e9b43a'],
  },
  {
    id: 'lantern',
    name: 'Red lantern',
    culture: 'China',
    greeting: '圣诞快乐!',
    lang: 'zh',
    description: 'A glowing crimson silk lantern with gold tassels wishing good fortune and bright days ahead.',
    x: 59,
    y: 53,
    colors: ['#c41e26', '#e9b43a', '#7d1218'],
  },
  {
    id: 'julbock',
    name: 'Julbock',
    culture: 'Sweden',
    greeting: 'God Jul!',
    lang: 'sv',
    description: 'A traditional golden straw Yule goat bound in crimson ribbon guarding Nordic winter festivities.',
    x: 76,
    y: 53,
    colors: ['#e9b43a', '#b41d24', '#a8741e'],
  },
  {
    id: 'kente',
    name: 'Kente cloth',
    culture: 'Ghana',
    greeting: 'Afishapa!',
    lang: 'ak',
    description: 'Hand-woven strips of gold, crimson, and green celebrating community, dignity, and joyful celebration.',
    x: 21,
    y: 65.5,
    colors: ['#e9b43a', '#2b7a4b', '#b41d24'],
  },
  {
    id: 'spiderweb',
    name: 'Lucky spider web',
    culture: 'Ukraine',
    greeting: 'Веселого Різдва!',
    lang: 'uk',
    description: 'A shimmering silver cobweb ornament inspired by the folk tale of a tree spun into sparkling silver.',
    x: 40,
    y: 65.5,
    colors: ['#dcecf8', '#8fb9d9', '#fdf3e7'],
  },
  {
    id: 'dreidel',
    name: 'Dreidel',
    culture: 'Hanukkah',
    greeting: 'חג שמח!',
    lang: 'he',
    description: 'A four-sided spinning top of blue and gold bringing family together around glowing menorah candles.',
    x: 60,
    y: 65.5,
    colors: ['#2b6da8', '#e9b43a', '#fdf3e7'],
  },
  {
    id: 'kinara',
    name: 'Kinara',
    culture: 'Kwanzaa',
    greeting: 'Habari Gani!',
    lang: 'sw',
    description: 'Seven glowing candles in red, black, and green honoring unity, creativity, and shared heritage.',
    x: 79,
    y: 65.5,
    colors: ['#b41d24', '#2b7a4b', '#e9b43a'],
  },
  {
    id: 'pomegranate',
    name: 'Pomegranate',
    culture: 'Iran',
    greeting: 'شب یلدا مبارک!',
    lang: 'fa',
    description: 'Ruby seeds shared on Yalda Night — the winter solstice — to welcome the return of the sun.',
    x: 20,
    y: 78,
    colors: ['#b41d24', '#e9b43a', '#7d1218'],
  },
  {
    id: 'lebkuchen',
    name: 'Lebkuchen heart',
    culture: 'Germany',
    greeting: 'Frohe Weihnachten!',
    lang: 'de',
    description: 'Spiced gingerbread heart piped with festive icing straight from a snowy winter market stall.',
    x: 40,
    y: 78,
    colors: ['#9e5b2c', '#fdf3e7', '#b41d24'],
  },
  {
    id: 'fanous',
    name: 'Fanous lantern',
    culture: 'Egypt',
    greeting: 'عيد ميلاد مجيد!',
    lang: 'ar',
    description: 'A jewel-colored brass and glass lantern casting warm geometric light across winter evenings.',
    x: 60,
    y: 78,
    colors: ['#e9b43a', '#2b8a88', '#b41d24'],
  },
  {
    id: 'bokjumeoni',
    name: 'Bokjumeoni',
    culture: 'Korea',
    greeting: '메리 크리스마스!',
    lang: 'ko',
    description: 'An embroidered silk fortune pouch drawn tight with golden cords to hold blessings for the new year.',
    x: 80,
    y: 78,
    colors: ['#d63a47', '#e9b43a', '#2b6da8'],
  },
];

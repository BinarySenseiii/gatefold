import { fixedChance } from '@/lib/chance';

export type Tones = readonly [string, string, string];
export type World = {
  deep: string;
  back: string;
  page: string;
  night: string;
  mark: string;
  onDeep: Tones;
  onPage: Tones;
};

export const WORLDS = {
  silk: {
    deep: '#4A0A1C',
    back: '#22030B',
    page: '#CFE3EE',
    night: '#5E1228',
    mark: '#9E1F08',
    onDeep: ['#FFE0B5', '#FF6F52', '#93E2FF'],
    onPage: ['#4A0A1C', '#D9361A', '#1D5FA8'],
  },
  fern: {
    deep: '#06443B',
    back: '#02211C',
    page: '#F8C6D8',
    night: '#0A4D43',
    mark: '#97103A',
    onDeep: ['#FFFFFF', '#FFD56E', '#FF93C9'],
    onPage: ['#06443B', '#C21E4A', '#7A3FA8'],
  },
  cobalt: {
    deep: '#1B2BC9',
    back: '#0B1361',
    page: '#FFD2B0',
    night: '#2131D0',
    mark: '#9C1A41',
    onDeep: ['#FFFFFF', '#FF93B5', '#FFC48F'],
    onPage: ['#1B2BC9', '#D12F55', '#7A2BC2'],
  },
  plum: {
    deep: '#3A1452',
    back: '#1B0629',
    page: '#DDF27A',
    night: '#4C1E6A',
    mark: '#8A2A08',
    onDeep: ['#F6FFC0', '#D8F06A', '#FF8F63'],
    onPage: ['#3A1452', '#1F7A4D', '#C4401C'],
  },
  rust: {
    deep: '#8A2505',
    back: '#451100',
    page: '#C3ECDF',
    night: '#962B09',
    mark: '#0A5A51',
    onDeep: ['#FFF4D6', '#FFC65C', '#A9F2DF'],
    onPage: ['#8A2505', '#0B6E63', '#C9480F'],
  },
  petrol: {
    deep: '#073B52',
    back: '#021C29',
    page: '#F7E36B',
    night: '#0B4862',
    mark: '#9C2A0B',
    onDeep: ['#FFFFFF', '#8FF0E0', '#F7E36B'],
    onPage: ['#073B52', '#0A7C74', '#C23B1A'],
  },
  moss: {
    deep: '#2B3A0A',
    back: '#141C03',
    page: '#E9CDF5',
    night: '#384B10',
    mark: '#6D1C8C',
    onDeep: ['#FFFFFF', '#E3B7F7', '#C9E86B'],
    onPage: ['#2B3A0A', '#8A2FB0', '#B8480F'],
  },
  ink: {
    deep: '#12204F',
    back: '#070E28',
    page: '#F4B9A0',
    night: '#1B2D6B',
    mark: '#7E0F2E',
    onDeep: ['#FFFFFF', '#FFA487', '#8FB4FF'],
    onPage: ['#12204F', '#B3243F', '#3A3FB8'],
  },
  wine: {
    deep: '#6B0B4A',
    back: '#33031F',
    page: '#CDEBB4',
    night: '#7F1159',
    mark: '#1F5A1C',
    onDeep: ['#FFFFFF', '#C8F09A', '#FF9AD0'],
    onPage: ['#6B0B4A', '#2C7A28', '#C22C63'],
  },
  umber: {
    deep: '#4B2408',
    back: '#231002',
    page: '#B9DDF7',
    night: '#5F300E',
    mark: '#0F3FA0',
    onDeep: ['#FFFFFF', '#FFB866', '#9AD4FF'],
    onPage: ['#4B2408', '#1E56B8', '#B84A12'],
  },
} as const satisfies Record<string, World>;

export type WorldName = keyof typeof WORLDS;
export const HOUSE: WorldName = 'silk';

const NAMES = Object.keys(WORLDS) as WorldName[];

export const worldOf = (seed: string | null | undefined): WorldName =>
  seed ? NAMES[Math.floor(fixedChance(`world ${seed}`) * NAMES.length)]! : HOUSE;

export function worldsFrom(seed: string, count: number): World[] {
  const first = NAMES.indexOf(worldOf(seed));
  return Array.from({ length: count }, (_, at) => WORLDS[NAMES[(first + at * 3) % NAMES.length]!]);
}

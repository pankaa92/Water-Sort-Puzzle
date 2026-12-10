import { ColorId } from './types';

export interface LiquidColorDef {
  id: ColorId;
  name: string;
  hex: string;
  topHex: string;
  emissiveHex: string;
  symbol: string;
  symbolName: string;
}

export const LIQUID_COLORS: LiquidColorDef[] = [
  {
    id: 0,
    name: 'Ruby Red',
    hex: '#CC080E',
    topHex: '#F22929',
    emissiveHex: '#5A0205',
    symbol: '●',
    symbolName: 'Circle',
  },
  {
    id: 1,
    name: 'Cobalt Blue',
    hex: '#0735C9',
    topHex: '#1D63FF',
    emissiveHex: '#021459',
    symbol: '▲',
    symbolName: 'Triangle',
  },
  {
    id: 2,
    name: 'Solar Gold',
    hex: '#E6A800',
    topHex: '#FFD21F',
    emissiveHex: '#6E4800',
    symbol: '★',
    symbolName: 'Star',
  },
  {
    id: 3,
    name: 'Emerald Green',
    hex: '#139618',
    topHex: '#2ED12E',
    emissiveHex: '#054408',
    symbol: '■',
    symbolName: 'Square',
  },
  {
    id: 4,
    name: 'Imperial Violet',
    hex: '#7C2AE8',
    topHex: '#A855F7',
    emissiveHex: '#350B73',
    symbol: '◆',
    symbolName: 'Diamond',
  },
  {
    id: 5,
    name: 'Burnt Tangerine',
    hex: '#D95300',
    topHex: '#FF7E1A',
    emissiveHex: '#662100',
    symbol: '✚',
    symbolName: 'Cross',
  },
  {
    id: 6,
    name: 'Crimson Berry',
    hex: '#C4146B',
    topHex: '#F03892',
    emissiveHex: '#590530',
    symbol: '⬟',
    symbolName: 'Pentagon',
  },
  {
    id: 7,
    name: 'Deep Cyan',
    hex: '#0094B8',
    topHex: '#14C9E8',
    emissiveHex: '#004257',
    symbol: '▼',
    symbolName: 'Chevron',
  },
  {
    id: 8,
    name: 'Olive Lime',
    hex: '#599E09',
    topHex: '#84CC16',
    emissiveHex: '#264702',
    symbol: '⬢',
    symbolName: 'Hexagon',
  },
  {
    id: 9,
    name: 'Abyssal Teal',
    hex: '#0A8577',
    topHex: '#17BA9E',
    emissiveHex: '#033D36',
    symbol: '◐',
    symbolName: 'Crescent',
  },
  {
    id: 10,
    name: 'Plum Magenta',
    hex: '#A81BBF',
    topHex: '#D946EF',
    emissiveHex: '#4B0859',
    symbol: '✖',
    symbolName: 'X-Mark',
  },
  {
    id: 11,
    name: 'Cerulean Sapphire',
    hex: '#0F72C7',
    topHex: '#2BA3F7',
    emissiveHex: '#05325E',
    symbol: '◈',
    symbolName: 'Gem',
  },
  {
    id: 12,
    name: 'Silver Pearl',
    hex: '#94A3B8',
    topHex: '#CBD5E1',
    emissiveHex: '#334155',
    symbol: '◎',
    symbolName: 'Ring',
  },
  {
    id: 13,
    name: 'Midnight Indigo',
    hex: '#3128B8',
    topHex: '#544CE8',
    emissiveHex: '#140F59',
    symbol: '✦',
    symbolName: 'Spark',
  },
];

export function getLiquidColor(id: ColorId): LiquidColorDef {
  return LIQUID_COLORS[id % LIQUID_COLORS.length];
}

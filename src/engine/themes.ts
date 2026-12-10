import { ThemeId } from './types';

export interface ThemePalette {
  id: ThemeId;
  name: string;
  bgPrimary: string;
  bgSecondary: string;
  accentPrimary: string;
  accentSecondary: string;
  textPrimary: string;
  sceneBg: string;
  fogColor: string;
  floorColor: string;
  rimLightColor: string;
  glassEdgeColor: string;
  glassRimHighlight: string;
  glassInteriorTint: string;
  auraCenterColor: string;
  auraMidColor: string;
}

export const THEMES: Record<ThemeId, ThemePalette> = {
  midnight: {
    id: 'midnight',
    name: 'Royal Violet',
    bgPrimary: '#190544',
    bgSecondary: '#3C108F',
    accentPrimary: '#A855F7',
    accentSecondary: '#45D6E8',
    textPrimary: '#F6F3FF',
    sceneBg: '#190544',
    fogColor: '#1E0752',
    floorColor: '#2A0A6D',
    rimLightColor: '#C084FC',
    glassEdgeColor: '#D6C4FF',
    glassRimHighlight: '#FFFFFF',
    glassInteriorTint: '#7C52C9',
    auraCenterColor: '#8B3DFF',
    auraMidColor: '#431296',
  },
  aurora: {
    id: 'aurora',
    name: 'Midnight Aurora',
    bgPrimary: '#10152B',
    bgSecondary: '#1B2342',
    accentPrimary: '#A78BFA',
    accentSecondary: '#45D6E8',
    textPrimary: '#F4F7FF',
    sceneBg: '#10152B',
    fogColor: '#10152B',
    floorColor: '#141C38',
    rimLightColor: '#45D6E8',
    glassEdgeColor: '#9BB8D8',
    glassRimHighlight: '#D9F0FF',
    glassInteriorTint: '#6A86AA',
    auraCenterColor: '#3B2C7A',
    auraMidColor: '#1C2248',
  },
  ocean: {
    id: 'ocean',
    name: 'Abyssal Lagoon',
    bgPrimary: '#091524',
    bgSecondary: '#10253D',
    accentPrimary: '#45D6E8',
    accentSecondary: '#2DD4BF',
    textPrimary: '#F4F7FF',
    sceneBg: '#091524',
    fogColor: '#091524',
    floorColor: '#0D1E33',
    rimLightColor: '#45D6E8',
    glassEdgeColor: '#9BB8D8',
    glassRimHighlight: '#D9F0FF',
    glassInteriorTint: '#6082A8',
    auraCenterColor: '#124970',
    auraMidColor: '#0D2744',
  },
  obsidian: {
    id: 'obsidian',
    name: 'Obsidian Studio',
    bgPrimary: '#11131C',
    bgSecondary: '#1D2030',
    accentPrimary: '#F59E0B',
    accentSecondary: '#A78BFA',
    textPrimary: '#F4F7FF',
    sceneBg: '#11131C',
    fogColor: '#11131C',
    floorColor: '#171A26',
    rimLightColor: '#9BB8D8',
    glassEdgeColor: '#9BB8D8',
    glassRimHighlight: '#D9F0FF',
    glassInteriorTint: '#6A86AA',
    auraCenterColor: '#2D2747',
    auraMidColor: '#1A1D2C',
  },
};

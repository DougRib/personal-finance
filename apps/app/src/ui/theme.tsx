import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import { storage } from '../lib/storage';

/**
 * Todas as cores do app. O fundo é um gradiente com manchas de cor, nunca branco chapado,
 * e as superfícies são vidro translúcido por cima dele. Cada tema muda só o acento.
 */
// Texto e brilho sobre o cartão de destaque, que é escuro nos dois temas.
const onHero = { onHero: '#FFFFFF', heroGlow: 'rgba(255,255,255,0.14)' };

const neutrals = {
  light: {
    ...onHero,
    bg: '#E5E2F1',
    backdrop: ['#E3DFF2', '#DAE7F1', '#EFE0E9'],
    blobs: ['#A993F5', '#7FD3E6', '#F6A8C8'],
    glass: 'rgba(255,255,255,0.50)',
    glassEdge: 'rgba(255,255,255,0.78)',
    raised: 'rgba(243,241,251,0.88)',
    field: 'rgba(255,255,255,0.62)',
    ink: '#1D1B2E',
    muted: '#54516A',
    line: 'rgba(45,35,90,0.11)',
    shadow: 'rgba(62,45,120,0.14)',
    paid: '#1C7553',
    // Alertas: vermelho para atrasada, amarelo para o que pede atenção.
    late: '#C4001D',
    warn: '#8A5A00',
    dangerBg: '#D70022',
    dangerInk: '#FFFFFF',
    dangerSoft: 'rgba(215,0,34,0.10)',
    warningBg: '#FFCC00',
    warningInk: '#2B1F00',
    warningMark: '#C98F00',
    successBg: 'rgba(28,117,83,0.16)',
    successInk: '#125C3D',
    // Entradas e saídas: par fixo, distinguível com daltonismo.
    chartIn: '#008A63',
    chartOut: '#B35C00',
    // Categorias, na ordem validada para daltonismo; o que passar de cinco vira "Outras".
    series: ['#5B4BD6', '#0E8F7E', '#C4740E', '#2F7FB8', '#B83D7A'],
    rest: '#8E8BA3',
  },
  dark: {
    ...onHero,
    bg: '#15121F',
    backdrop: ['#15121F', '#101B2B', '#1F1426'],
    blobs: ['#5A3FC0', '#0E6F8F', '#94306C'],
    glass: 'rgba(255,255,255,0.07)',
    glassEdge: 'rgba(255,255,255,0.13)',
    raised: 'rgba(34,30,52,0.92)',
    field: 'rgba(255,255,255,0.08)',
    ink: '#EEEBF8',
    muted: '#B0ACC8',
    line: 'rgba(255,255,255,0.11)',
    shadow: 'rgba(0,0,0,0.35)',
    paid: '#72D3A8',
    late: '#FF6B66',
    warn: '#FFD60A',
    dangerBg: '#DC1F2E',
    dangerInk: '#FFFFFF',
    dangerSoft: 'rgba(255,107,102,0.16)',
    warningBg: '#FFD60A',
    warningInk: '#2B1F00',
    warningMark: '#FFD60A',
    successBg: 'rgba(114,211,168,0.18)',
    successInk: '#8BE3BC',
    chartIn: '#1A9E74',
    chartOut: '#C9741F',
    series: ['#8E7CF0', '#1FA38F', '#C4801A', '#3F93CF', '#D45C9C'],
    rest: '#76728E',
  },
};

export const accents = {
  ametista: {
    label: 'Ametista',
    light: { accent: '#5A43C4', gradient: ['#5A43C4', '#8C47B5'], hero: ['#5A43C4', '#8C47B5'], wash: 'rgba(90,67,196,0.13)', onAccent: '#FFFFFF' },
    dark: { accent: '#BCAAFF', gradient: ['#B3A0FF', '#EDA2DA'], hero: ['#4B37A8', '#7A3478'], wash: 'rgba(188,170,255,0.18)', onAccent: '#1A1430' },
  },
  oceano: {
    label: 'Oceano',
    light: { accent: '#15608F', gradient: ['#15608F', '#0F766E'], hero: ['#15608F', '#0F766E'], wash: 'rgba(21,96,143,0.13)', onAccent: '#FFFFFF' },
    dark: { accent: '#8ACBF5', gradient: ['#83C6F4', '#73E0CC'], hero: ['#155783', '#0F6B62'], wash: 'rgba(138,203,245,0.17)', onAccent: '#0B1C28' },
  },
  aurora: {
    label: 'Aurora',
    light: { accent: '#9C2F63', gradient: ['#9C2F63', '#B4502A'], hero: ['#9C2F63', '#B4502A'], wash: 'rgba(156,47,99,0.12)', onAccent: '#FFFFFF' },
    dark: { accent: '#FFA3C6', gradient: ['#FF9EC3', '#FFBE8F'], hero: ['#87285A', '#94452A'], wash: 'rgba(255,163,198,0.17)', onAccent: '#2A0E1C' },
  },
};

export type AccentName = keyof typeof accents;
export type Mode = 'system' | 'light' | 'dark';
export type Colors = typeof neutrals.light & (typeof accents)['ametista']['light'];

interface Theme {
  colors: Colors;
  scheme: 'light' | 'dark';
  accentName: AccentName;
  mode: Mode;
  setAccent(name: AccentName): void;
  setMode(mode: Mode): void;
}

const ThemeContext = createContext<Theme | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme() === 'dark' ? 'dark' : 'light';
  const [accentName, setAccentName] = useState<AccentName>('ametista');
  const [mode, setModeState] = useState<Mode>('system');

  useEffect(() => {
    void storage.get('mw_accent').then((v) => v && v in accents && setAccentName(v as AccentName));
    void storage.get('mw_mode').then((v) => v && setModeState(v as Mode));
  }, []);

  const value = useMemo<Theme>(() => {
    const scheme = mode === 'system' ? system : mode;
    return {
      scheme,
      mode,
      accentName,
      colors: { ...neutrals[scheme], ...accents[accentName][scheme] },
      setAccent(name) {
        setAccentName(name);
        void storage.set('mw_accent', name);
      },
      setMode(next) {
        setModeState(next);
        void storage.set('mw_mode', next);
      },
    };
  }, [accentName, mode, system]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  const theme = useContext(ThemeContext);
  if (!theme) throw new Error('useTheme fora do ThemeProvider');
  return theme;
}

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };
export const radius = { sm: 12, md: 18, lg: 26, pill: 999 };
/** A partir daqui a navegação vai para a lateral. */
export const WIDE = 860;

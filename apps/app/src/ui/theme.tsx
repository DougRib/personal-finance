import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import { storage } from '../lib/storage';

/** Todas as cores do app. Cada tema muda só o acento. */
const neutrals = {
  light: {
    bg: '#ECEDEA', surface: '#F8F8F5', raised: '#FFFFFF', ink: '#222228', muted: '#5A5C66', line: '#DCDDD8',
    paid: '#2E6F52', late: '#A63A2A', onAccent: '#FFFFFF',
    // Gráfico de entradas e saídas: par fixo, distinguível com daltonismo.
    chartIn: '#008A63', chartOut: '#B35C00',
  },
  dark: {
    bg: '#17161A', surface: '#201F24', raised: '#29272E', ink: '#E6E4E9', muted: '#A5A3AD', line: '#33313A',
    paid: '#7FC4A0', late: '#EC9783', onAccent: '#1B1A1F',
    chartIn: '#1A9E74', chartOut: '#C9741F',
  },
};

export const accents = {
  jabuticaba: {
    label: 'Jabuticaba',
    light: { accent: '#6B3463', soft: '#B883AE', wash: '#EFE5ED' },
    dark: { accent: '#C48EBB', soft: '#8A547F', wash: '#342632' },
  },
  mare: {
    label: 'Maré',
    light: { accent: '#1F567A', soft: '#5E9CC4', wash: '#E2ECF2' },
    dark: { accent: '#7FB6DB', soft: '#3F7597', wash: '#1F2F3A' },
  },
  grafite: {
    label: 'Grafite',
    light: { accent: '#454B5C', soft: '#8D95AA', wash: '#E6E8ED' },
    dark: { accent: '#AFB7CC', soft: '#646C84', wash: '#2B2D37' },
  },
};

export type AccentName = keyof typeof accents;
export type Mode = 'system' | 'light' | 'dark';
export type Colors = typeof neutrals.light & (typeof accents)['jabuticaba']['light'];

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
  const [accentName, setAccentName] = useState<AccentName>('jabuticaba');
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
export const radius = { sm: 10, md: 14, lg: 20, pill: 999 };
/** A partir daqui a navegação vai para a lateral. */
export const WIDE = 860;

import { Platform, type ViewStyle } from 'react-native';

export const isWeb = Platform.OS === 'web';

/** Estilos que só existem no navegador (transição, desfoque, cursor). No celular são ignorados. */
export const web = (style: object): ViewStyle | null => (isWeb ? (style as ViewStyle) : null);

export const smooth = web({
  transitionProperty: 'transform, box-shadow, background-color, border-color, opacity, filter',
  transitionDuration: '200ms',
  transitionTimingFunction: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
});

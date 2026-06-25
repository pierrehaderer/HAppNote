import type {ImageStyle} from 'react-native';

/** Taille à l'écran (les PNG sources peuvent être plus grands pour la netteté). */
export const HEADER_MENU_ICON_DISPLAY_SIZE = 40;
export const HEADER_BACK_ICON_DISPLAY_SIZE = 40;
export const HEADER_TOOLBAR_ICON_DISPLAY_SIZE = 36;

export function headerIconStyle(size: number): ImageStyle {
  return {
    width: size,
    height: size,
    resizeMode: 'contain',
  };
}

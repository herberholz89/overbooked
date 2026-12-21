import { Image } from 'expo-image';

const ICONS = {
  shelf: require('../../assets/footer/shelf.svg'),
  add: require('../../assets/footer/add.svg'),
  decor: require('../../assets/footer/decor.svg'),
  profile: require('../../assets/footer/profile.svg'),
};

export type FooterIconName = keyof typeof ICONS;

const SIZE = 24;

/** A small line icon for the footer; dimmed unless its screen is showing. */
export function FooterIcon({ name, focused }: { name: FooterIconName; focused: boolean }) {
  return (
    <Image
      testID={`footer-icon-${name}`}
      source={ICONS[name]}
      style={{ width: SIZE, height: SIZE, opacity: focused ? 1 : 0.6 }}
      contentFit="contain"
    />
  );
}

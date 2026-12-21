import type { ComponentProps } from 'react';
import { Platform } from 'react-native';
import type { Stack } from 'expo-router';

import { SERIF } from './fonts';
import { roomFor } from './rooms';

type StackOptions = ComponentProps<typeof Stack>['screenOptions'];

// On the installed iPhone web app iOS softly blurs content just below the status bar; extra space above the header keeps its title clear of the blur.
// headerStatusBarHeight is passed through to the header on web but missing from the Stack's
// types, hence the cast. Native builds keep the real status bar inset.
const WEB_STATUS_BAR_GAP = 12;
export const webHeaderGap = (Platform.OS === 'web' ? { headerStatusBarHeight: WEB_STATUS_BAR_GAP } : {}) as StackOptions;

const { tokens } = roomFor();
export const wallHeader = {
  headerStyle: { backgroundColor: tokens.wall },
  headerTintColor: tokens.text,
  headerTitleStyle: { fontFamily: SERIF },
  headerShadowVisible: false,
};

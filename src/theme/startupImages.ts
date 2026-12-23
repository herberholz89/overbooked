/**
 * The portrait iPhone screens that get a startup image (CSS width × height at a pixel ratio).
 * iOS shows the matching one while the installed app starts, instead of a white screen.
 * scripts/renderIcons.sh renders public/startup/{width·ratio}x{height·ratio}.png for each.
 */
export const STARTUP_SCREENS = [
  { width: 440, height: 956, ratio: 3 },
  { width: 402, height: 874, ratio: 3 },
  { width: 420, height: 912, ratio: 3 },
  { width: 430, height: 932, ratio: 3 },
  { width: 393, height: 852, ratio: 3 },
  { width: 428, height: 926, ratio: 3 },
  { width: 390, height: 844, ratio: 3 },
  { width: 375, height: 812, ratio: 3 },
  { width: 414, height: 896, ratio: 3 },
  { width: 414, height: 896, ratio: 2 },
  { width: 375, height: 667, ratio: 2 },
] as const;

export type StartupScreen = (typeof STARTUP_SCREENS)[number];

export function startupImagePath({ width, height, ratio }: StartupScreen): string {
  return `/startup/${width * ratio}x${height * ratio}.png`;
}

export function startupMedia({ width, height, ratio }: StartupScreen): string {
  return `screen and (device-width: ${width}px) and (device-height: ${height}px) and (-webkit-device-pixel-ratio: ${ratio}) and (orientation: portrait)`;
}

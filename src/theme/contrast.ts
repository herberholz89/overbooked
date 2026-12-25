/** How bright a #rrggbb color looks, 0 to 1 (WCAG relative luminance). */
function luminance(color: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const part = parseInt(color.slice(i, i + 2), 16) / 255;
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** The WCAG contrast ratio between two #rrggbb colors: 1 (the same) to 21 (black on white). */
export function contrast(a: string, b: string): number {
  const [dark, light] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (light + 0.05) / (dark + 0.05);
}

/** The option that contrasts most with the background; the first one wins a tie. */
export function mostReadable(background: string, options: string[]): string {
  return options.reduce((best, option) => (contrast(background, option) > contrast(background, best) ? option : best));
}

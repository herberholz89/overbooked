/**
 * The mark on the web: a plain picture from public/, so the page exported for the first load already
 * shows it. iOS's startup image shows the mark too, and expo-image draws nothing until scripts run,
 * so the mark blinked between the two. (public/brand/mark.svg is assets/brand/mark.svg, copied by
 * scripts/renderIcons.sh; a test checks they match.)
 */
export function BrandMark({ width }: { width: number }) {
  return <img data-testid="brand-mark" src="/brand/mark.svg" alt="Overbooked" width={width} height={width} />;
}

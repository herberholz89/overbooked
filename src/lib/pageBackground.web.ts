/** The color iOS shows past the edges of the app, such as the strip below it. */
export function setPageBackground(color: string): void {
  document.documentElement.style.backgroundColor = color;
  document.body.style.backgroundColor = color;
}

export type ColorPickerButtonProps = {
  label: string;
  /** #rrggbb: where the picker starts. */
  value: string;
  /** Whether `value` was picked here, so the button shows it. */
  selected: boolean;
  onPick: (color: string) => void;
};

/** Native has no color picker without another package, so no button. The web version uses the browser's. */
export function ColorPickerButton(_props: ColorPickerButtonProps) {
  return null;
}

import { Field } from '@/features/auth/formParts';

/** `tone="wall"`: drawn on the room's wall. */
export type DateFieldProps = { label: string; value: string; onChange: (value: string) => void; max: string; tone?: 'wall'; onBlur?: () => void };

/** Native and tests: a text field for YYYY-MM-DD. The web version uses the browser's date picker. */
export function DateField({ label, value, onChange, tone, onBlur }: DateFieldProps) {
  return <Field label={label} value={value} onChangeText={onChange} onBlur={onBlur} placeholder="2026-12-17" tone={tone} />;
}

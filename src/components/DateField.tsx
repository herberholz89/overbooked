import { Field } from '@/features/auth/formParts';

export type DateFieldProps = { label: string; value: string; onChange: (value: string) => void; max: string; onBlur?: () => void };

/** Native and tests: a text field for YYYY-MM-DD. The web version uses the browser's date picker. */
export function DateField({ label, value, onChange, onBlur }: DateFieldProps) {
  return <Field label={label} value={value} onChangeText={onChange} onBlur={onBlur} placeholder="2026-12-17" />;
}

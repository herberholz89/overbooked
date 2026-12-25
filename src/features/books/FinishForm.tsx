import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { DateField } from '@/components/DateField';
import { formStyles, PrimaryButton, TextButton } from '@/features/auth/formParts';

import { checkFinishDate, localToday } from './bookRules';

/** When the book was finished: today unless changed, never in the future. */
export function FinishForm({ onSave, onCancel }: { onSave: (date: string) => void; onCancel: () => void }) {
  const today = localToday(new Date());
  const [date, setDate] = useState(today);
  const [error, setError] = useState<string | null>(null);
  function submit() {
    const problem = checkFinishDate(date, today);
    if (problem) setError(problem);
    else onSave(date);
  }
  return (
    <View style={styles.form}>
      <DateField label="Finished on" value={date} onChange={setDate} max={today} />
      <PrimaryButton title="Save" onPress={submit} />
      {error && <Text style={formStyles.error}>{error}</Text>}
      <TextButton title="Cancel" onPress={onCancel} />
    </View>
  );
}

const styles = StyleSheet.create({ form: { gap: 8 } });

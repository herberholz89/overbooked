import { useState } from 'react';
import { Text, View } from 'react-native';

import { DateField } from '@/components/DateField';
import { formStyles, PrimaryButton, TextButton, wallButton, wallStyles } from '@/features/auth/formParts';
import { roomFor } from '@/theme/rooms';

import { checkFinishDate, localToday } from './bookRules';

const { tokens } = roomFor();

/** When the book was finished: today unless changed, never in the future. `tone="wall"`: on the room's wall. */
export function FinishForm({ onSave, onCancel, tone }: { onSave: (date: string) => void; onCancel: () => void; tone?: 'wall' }) {
  const onWall = tone === 'wall';
  const today = localToday(new Date());
  const [date, setDate] = useState(today);
  const [error, setError] = useState<string | null>(null);
  function submit() {
    const problem = checkFinishDate(date, today);
    if (problem) setError(problem);
    else onSave(date);
  }
  return (
    <View>
      <DateField label="Finished on" value={date} onChange={setDate} max={today} tone={tone} />
      <PrimaryButton title="Save" onPress={submit} {...(onWall ? wallButton : {})} />
      {error && <Text style={[formStyles.error, onWall && wallStyles.error]}>{error}</Text>}
      <TextButton title="Cancel" onPress={onCancel} color={onWall ? tokens.text : undefined} />
    </View>
  );
}

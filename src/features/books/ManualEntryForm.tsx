import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Field, formStyles, PrimaryButton } from '@/features/auth/formParts';

import { parsePages } from './bookRules';
import type { BookCandidate } from './types';

/** Title, author and pages typed by hand, for books search can't find. */
export function ManualEntryForm({ onSubmit }: { onSubmit: (candidate: BookCandidate) => void }) {
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [pages, setPages] = useState('');
  const [error, setError] = useState<string | null>(null);

  function submit() {
    setError(null);
    if (!title.trim()) {
      setError('Add a title.');
      return;
    }
    const parsed = parsePages(pages);
    if (!parsed.ok) {
      setError(parsed.error);
      return;
    }
    const candidate: BookCandidate = {
      title: title.trim(),
      authors: author
        .split(',')
        .map((a) => a.trim())
        .filter(Boolean),
      source: 'manual',
    };
    if (parsed.pageCount) candidate.pageCount = parsed.pageCount;
    onSubmit(candidate);
  }

  return (
    <View style={styles.form}>
      <Field label="Title" value={title} onChangeText={setTitle} autoCapitalize="words" />
      <Field label="Author" value={author} onChangeText={setAuthor} autoCapitalize="words" />
      <Field label="Pages" value={pages} onChangeText={setPages} keyboardType="number-pad" />
      <PrimaryButton title="Continue" onPress={submit} />
      {error && <Text style={formStyles.error}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({ form: { gap: 8 } });

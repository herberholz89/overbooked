import { useState } from 'react';
import { Text, View } from 'react-native';

import { Field, formStyles, PrimaryButton } from '@/features/auth/formParts';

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
    const pagesText = pages.trim();
    if (pagesText && !/^[1-9]\d*$/.test(pagesText)) {
      setError('Pages should be a whole number, like 320.');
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
    if (pagesText) candidate.pageCount = Number(pagesText);
    onSubmit(candidate);
  }

  return (
    <View>
      <Field label="Title" value={title} onChangeText={setTitle} autoCapitalize="words" />
      <Field label="Author" value={author} onChangeText={setAuthor} autoCapitalize="words" />
      <Field label="Pages" value={pages} onChangeText={setPages} keyboardType="number-pad" />
      <PrimaryButton title="Continue" onPress={submit} />
      {error && <Text style={formStyles.error}>{error}</Text>}
    </View>
  );
}

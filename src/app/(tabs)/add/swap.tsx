import { Redirect, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';

import { useAuth } from '@/features/auth/useAuth';
import { useAddBookDraft, useFinishAdding } from '@/features/books/AddBookDraft';
import { addReadingBook } from '@/features/books/bookStore';
import { save } from '@/features/books/save';
import { SwapPrompt } from '@/features/books/SwapPrompt';
import type { Swap } from '@/features/books/types';
import { useBooks } from '@/features/books/useBooks';
import { db } from '@/lib/firebase';

/** "What about [current book]?", asked before the picked book becomes the one being read. */
export default function SwapScreen() {
  const router = useRouter();
  const uid = useAuth().user?.uid;
  const { reading } = useAddBookDraft();
  const { readingBook } = useBooks();
  const finishAdding = useFinishAdding();
  // Decided once, as on the confirmation page.
  const [nothingPicked] = useState(reading === null);
  // A second tap can land before the page closes; start the book only once.
  const saved = useRef(false);

  if (nothingPicked) return <Redirect href="/add" />;
  if (!reading || !readingBook) return null;

  function start(swap: Swap) {
    if (!uid || !reading || saved.current) return;
    saved.current = true;
    const { candidate, format, pageCount } = reading;
    save(addReadingBook(db, uid, candidate, { format, ...(pageCount && { pageCount }) }, swap));
    finishAdding();
  }

  const current = readingBook;
  return (
    <ScrollView contentContainerStyle={styles.container}>
      <SwapPrompt
        current={current}
        onFinish={(finishedAt) => start({ bookId: current.id, action: 'finish', finishedAt })}
        onSetAside={() => start({ bookId: current.id, action: 'setAside' })}
        onCancel={() => router.back()}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 24, maxWidth: 560, width: '100%', alignSelf: 'center' },
});

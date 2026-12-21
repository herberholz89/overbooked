import { Redirect, useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView } from 'react-native';

import { useAddBookDraft, useFinishAdding } from '@/features/books/AddBookDraft';
import { AddToShelf } from '@/features/books/AddToShelf';
import { useBooks } from '@/features/books/useBooks';

/** "Adding …": how the picked book goes on the shelf. Back returns to the search as it was. */
export default function ConfirmScreen() {
  const router = useRouter();
  const { picked, askAboutSwap } = useAddBookDraft();
  const { readingBook, loading } = useBooks();
  const finishAdding = useFinishAdding();
  // Decided once: after a save the draft clears while this page is being closed, and redirecting
  // then would fight that navigation.
  const [nothingPicked] = useState(picked === null);

  if (nothingPicked) return <Redirect href="/add" />;
  if (!picked) return null;
  return (
    <ScrollView>
      <AddToShelf
        candidate={picked}
        readingBook={readingBook}
        booksLoading={loading}
        onDone={finishAdding}
        onAskSwap={(choice) => {
          askAboutSwap(choice);
          router.push('/add/swap');
        }}
      />
    </ScrollView>
  );
}

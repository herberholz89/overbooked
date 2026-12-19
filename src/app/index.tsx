import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { signOutUser } from '@/features/auth/authService';
import { PrimaryButton, TextButton } from '@/features/auth/formParts';
import { useAuth } from '@/features/auth/useAuth';
import { localToday, yearOf } from '@/features/books/bookRules';
import { save } from '@/features/books/save';
import { useBooks } from '@/features/books/useBooks';
import { BookcaseView } from '@/features/shelf/BookcaseView';
import { addShelfRow } from '@/features/shelf/shelfStore';
import { useShelf } from '@/features/shelf/useShelf';
import { YearSwitcher } from '@/features/shelf/YearSwitcher';
import { shelfYears } from '@/features/shelf/years';
import { db } from '@/lib/firebase';

const PADDING = 12;
const MAX_WIDTH = 560;

export default function HomeScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { width: windowWidth } = useWindowDimensions();
  const booksState = useBooks();
  const { books } = booksState;

  const currentYear = yearOf(localToday(new Date()));
  const years = shelfYears(books, currentYear);
  // null follows this year, so an app left open over New Year moves to the new shelf.
  const [pickedYear, setPickedYear] = useState<number | null>(null);
  const year = pickedYear !== null && years.includes(pickedYear) ? pickedYear : currentYear;

  const { loading, items, overflow, rows, room, booksById } = useShelf(year, booksState);
  const { tokens } = room;
  const muted = [styles.small, { color: tokens.textMuted }];
  const onWall = { background: tokens.text, color: tokens.wall };
  const buildTime = process.env.EXPO_PUBLIC_BUILD_TIME ?? 'dev';

  return (
    <ScrollView style={{ backgroundColor: tokens.wall }} contentContainerStyle={styles.container}>
      <YearSwitcher years={years} year={year} onChange={(y) => setPickedYear(y === currentYear ? null : y)} tokens={tokens} />
      <BookcaseView
        rows={rows}
        items={items}
        booksById={booksById}
        tokens={tokens}
        width={Math.min(windowWidth - 2 * PADDING, MAX_WIDTH)}
      />

      {loading && <Text style={[styles.message, { color: tokens.textMuted }]}>Loading your shelf…</Text>}

      {!loading && books.length === 0 && (
        <Text style={[styles.message, { color: tokens.text }]}>
          Your shelf is empty. Add a book you&apos;ve finished, or the one you&apos;re reading now.
        </Text>
      )}

      {overflow.length > 0 && (
        <View>
          <Text style={[styles.message, { color: tokens.text }]}>
            {`No room for ${overflow.length} more ${overflow.length === 1 ? 'book' : 'books'} on this shelf.`}
          </Text>
          <PrimaryButton
            title="Add a shelf row"
            onPress={() => user && save(addShelfRow(db, user.uid, year))}
            {...onWall}
          />
        </View>
      )}

      <PrimaryButton title="Add a book" onPress={() => router.push('/add')} {...onWall} />

      <View style={styles.footer}>
        <Text style={muted}>Signed in as {user?.displayName ?? user?.email ?? 'unknown'}</Text>
        <Text style={muted}>Build {buildTime}</Text>
        <TextButton title="Sign out" onPress={() => void signOutUser()} color={tokens.textMuted} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    padding: PADDING,
    paddingBottom: 40,
    gap: 8,
    maxWidth: MAX_WIDTH + 2 * PADDING,
    width: '100%',
    alignSelf: 'center',
  },
  message: { marginTop: 12, fontSize: 16, textAlign: 'center' },
  footer: { marginTop: 24, gap: 4 },
  small: { fontSize: 12 },
});

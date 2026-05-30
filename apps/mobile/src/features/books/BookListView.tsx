import { Feather } from '@expo/vector-icons';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '../../shared/components/AppText';
import { useAppTheme } from '../../shared/theme/useAppTheme';
import { BookCover } from './BookCover';
import { BOOK_COVER_LIST_HEIGHT, BOOK_COVER_LIST_WIDTH } from './coverSizes';
import { BookSection, formatBookDate } from './groupBooks';
import { Book } from './types';

type Props = {
  sections: BookSection[];
  variant: 'plan' | 'completed';
  onComplete?: (book: Book) => void;
  onRemove?: (book: Book) => void;
};

export function BookListView({ sections, variant, onComplete, onRemove }: Props) {
  const { colors, radii, spacing } = useAppTheme();

  return (
    <ScrollView contentContainerStyle={{ gap: spacing.xl, paddingBottom: spacing.xxxl }} showsVerticalScrollIndicator={false}>
      {sections.map((section) => (
        <View key={section.key} style={{ gap: spacing.md }}>
          <AppText variant="kicker">{section.label}</AppText>
          {section.books.map((book) => (
            <View key={book.id} style={styles.row}>
              {variant === 'completed' ? (
                <View style={styles.timeline}>
                  <View style={[styles.dot, { backgroundColor: colors.accent }]} />
                  <View style={[styles.rail, { backgroundColor: colors.border }]} />
                </View>
              ) : null}
              <View
                style={[
                  styles.card,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    borderRadius: radii.lg,
                    padding: spacing.lg,
                    gap: spacing.md,
                  },
                ]}
              >
                <BookCover title={book.title} imageUrl={book.imageUrl} width={BOOK_COVER_LIST_WIDTH} height={BOOK_COVER_LIST_HEIGHT} />
                <View style={styles.content}>
                  <AppText variant="bodyBold" numberOfLines={2}>
                    {book.title}
                  </AppText>
                  <AppText variant="caption">
                    {variant === 'plan' ? formatBookDate(book.plannedDate ?? book.createdAt) : book.author}
                  </AppText>
                  {variant === 'completed' ? <AppText variant="caption">{formatBookDate(book.completedAt)}</AppText> : null}
                </View>
                <View style={styles.actions}>
                  {variant === 'plan' && onComplete ? (
                    <Pressable
                      accessibilityLabel="Mark as read"
                      onPress={() => onComplete(book)}
                      style={[styles.iconButton, { backgroundColor: colors.successSoft }]}
                    >
                      <Feather name="check" size={16} color={colors.success} />
                    </Pressable>
                  ) : null}
                  {onRemove ? (
                    <Pressable
                      accessibilityLabel={variant === 'plan' ? 'Remove from plan' : 'Remove from archive'}
                      onPress={() => onRemove(book)}
                      style={styles.iconButton}
                    >
                      <Feather name="trash-2" size={16} color={colors.error} />
                    </Pressable>
                  ) : null}
                </View>
              </View>
            </View>
          ))}
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 10 },
  timeline: { width: 14, alignItems: 'center', paddingTop: 24 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  rail: { flex: 1, width: 2, marginTop: 4 },
  card: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
  },
  content: { flex: 1, gap: 2 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

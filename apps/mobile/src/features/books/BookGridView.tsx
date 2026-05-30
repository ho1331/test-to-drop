import { Feather } from '@expo/vector-icons';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import { AppText } from '../../shared/components/AppText';
import { useAppTheme } from '../../shared/theme/useAppTheme';
import { BookCover } from './BookCover';
import { Book } from './types';

type Props = {
  books: Book[];
  variant: 'plan' | 'completed';
  onComplete?: (book: Book) => void;
  onRemove?: (book: Book) => void;
};

export function BookGridView({ books, variant, onComplete, onRemove }: Props) {
  const { colors, radii, spacing } = useAppTheme();
  const { width } = useWindowDimensions();
  const coverWidth = (width - spacing.xl * 2 - spacing.md) / 2 - spacing.md * 2;

  return (
    <ScrollView contentContainerStyle={styles.grid} showsVerticalScrollIndicator={false}>
      {books.map((book) => (
        <View
          key={book.id}
          style={[
            styles.gridItem,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderRadius: radii.lg,
              padding: spacing.md,
            },
          ]}
        >
          <BookCover title={book.title} imageUrl={book.imageUrl} width={coverWidth} height={coverWidth * 1.45} />
          <AppText variant="bodyBold" numberOfLines={2} style={{ marginTop: spacing.sm }}>
            {book.title}
          </AppText>
          <AppText variant="caption" numberOfLines={1}>
            {book.author}
          </AppText>
          <View style={styles.gridActions}>
            {variant === 'plan' && onComplete ? (
              <Pressable
                onPress={() => onComplete(book)}
                style={[styles.actionChip, { backgroundColor: colors.successSoft }]}
              >
                <Feather name="check" size={14} color={colors.success} />
                <AppText variant="caption" style={{ color: colors.success }}>
                  Mark as read
                </AppText>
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
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    paddingBottom: 32,
  },
  gridItem: {
    width: '47%',
    borderWidth: 1,
    gap: 4,
  },
  gridActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  actionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 999,
  },
  iconButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

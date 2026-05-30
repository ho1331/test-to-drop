import { Feather } from '@expo/vector-icons';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AddBookModal } from '../../features/books/AddBookModal';
import { BookCollection } from '../../features/books/BookCollection';
import { useOfflineBooks } from '../../features/books/useOfflineBooks';
import { useViewModeStore } from '../../shared/preferences/viewModeStore';
import { Button } from '../../shared/components/Button';
import { Screen } from '../../shared/components/Screen';
import { ScreenHeader } from '../../shared/components/ScreenHeader';
import { ViewModeToggle } from '../../shared/components/ViewModeToggle';
import { useAppTheme } from '../../shared/theme/useAppTheme';

export default function PlanScreen() {
  const { colors } = useAppTheme();
  const { books, addBook, markCompleted, removeBook } = useOfflineBooks('planned');
  const viewMode = useViewModeStore((state) => state.modes.plan);
  const setMode = useViewModeStore((state) => state.setMode);
  const [addModalVisible, setAddModalVisible] = useState(false);

  return (
    <Screen>
      <ScreenHeader
        kicker="BookHunter"
        title="Plan to read"
        subtitle="Queue books you want to finish next."
        trailing={<ViewModeToggle value={viewMode} onChange={(mode) => void setMode('plan', mode)} />}
      />
      <View style={styles.toolbar}>
        <Button
          label="Add book"
          variant="secondary"
          icon={<Feather name="plus" size={16} color={colors.accent} />}
          onPress={() => setAddModalVisible(true)}
        />
      </View>
      <BookCollection
        books={books}
        variant="plan"
        viewMode={viewMode}
        onComplete={markCompleted}
        onRemove={removeBook}
        onAdd={() => setAddModalVisible(true)}
      />
      <AddBookModal visible={addModalVisible} onClose={() => setAddModalVisible(false)} onSubmit={addBook} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  toolbar: {
    marginBottom: 16,
    alignSelf: 'flex-start',
  },
});

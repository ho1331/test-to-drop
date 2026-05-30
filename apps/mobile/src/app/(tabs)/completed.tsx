import { BookCollection } from '../../features/books/BookCollection';
import { useOfflineBooks } from '../../features/books/useOfflineBooks';
import { useViewModeStore } from '../../shared/preferences/viewModeStore';
import { Screen } from '../../shared/components/Screen';
import { ScreenHeader } from '../../shared/components/ScreenHeader';
import { ViewModeToggle } from '../../shared/components/ViewModeToggle';

export default function CompletedScreen() {
  const { books, removeBook } = useOfflineBooks('completed');
  const viewMode = useViewModeStore((state) => state.modes.completed);
  const setMode = useViewModeStore((state) => state.setMode);

  return (
    <Screen>
      <ScreenHeader
        title="Completed"
        subtitle={books.length ? `${books.length} books in your archive` : 'Your finished books will appear here.'}
        trailing={<ViewModeToggle value={viewMode} onChange={(mode) => void setMode('completed', mode)} />}
      />
      <BookCollection books={books} variant="completed" viewMode={viewMode} onRemove={removeBook} />
    </Screen>
  );
}

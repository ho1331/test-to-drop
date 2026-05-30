import { BookViewMode } from '../../shared/preferences/viewModeStore';
import { EmptyState } from '../../shared/components/EmptyState';
import { BookGridView } from './BookGridView';
import { groupCompletedBooks, groupPlannedBooks } from './groupBooks';
import { BookListView } from './BookListView';
import { Book } from './types';

type Props = {
  books: Book[];
  variant: 'plan' | 'completed';
  viewMode: BookViewMode;
  onComplete?: (book: Book) => void;
  onRemove?: (book: Book) => void;
  onAdd?: () => void;
};

export function BookCollection({ books, variant, viewMode, onComplete, onRemove, onAdd }: Props) {
  if (books.length === 0) {
    return (
      <EmptyState
        icon={variant === 'plan' ? 'book-open' : 'check-circle'}
        title={variant === 'plan' ? 'Your reading list is empty' : 'No finished books yet'}
        message={
          variant === 'plan'
            ? 'Add books you want to read and track them here.'
            : 'Mark books as read from your plan list to build your archive.'
        }
        actionLabel={variant === 'plan' && onAdd ? 'Add book' : undefined}
        onAction={onAdd}
      />
    );
  }

  if (viewMode === 'grid') {
    return <BookGridView books={books} variant={variant} onComplete={onComplete} onRemove={onRemove} />;
  }
  const sections = variant === 'plan' ? groupPlannedBooks(books) : groupCompletedBooks(books);
  return <BookListView sections={sections} variant={variant} onComplete={onComplete} onRemove={onRemove} />;
}

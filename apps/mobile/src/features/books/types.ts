export type BookStatus = 'planned' | 'completed';

export type Book = {
  id: string;
  title: string;
  author: string;
  imageUrl?: string | null;
  description?: string | null;
  sourceLink?: string | null;
  plannedDate?: string | null;
  createdAt: string;
  updatedAt: string;
  completedAt?: string | null;
  status: BookStatus;
};

export type BookInput = Pick<Book, 'title' | 'author'> & Partial<Pick<Book, 'imageUrl' | 'description' | 'sourceLink' | 'plannedDate'>>;

export type OfflineMutation = {
  id: string;
  operation: 'create' | 'complete' | 'delete';
  bookId?: string;
  book?: BookInput;
  completedAt?: string;
  createdAt: string;
};

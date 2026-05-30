import { validateAddBookForm, validateBookUrl } from '../addBookValidation';

test('validates book URLs', () => {
  expect(validateBookUrl('')).toEqual({ valid: false, error: 'Paste a book link' });
  expect(validateBookUrl('not-a-url')).toEqual({ valid: false, error: 'Enter a valid URL' });
  expect(validateBookUrl('https://example.com/book')).toEqual({ valid: true, value: 'https://example.com/book' });
});

test('validates add book form fields', () => {
  expect(validateAddBookForm({ title: '', author: 'Author' }).valid).toBe(false);
  expect(validateAddBookForm({ title: 'Title', author: '' }).valid).toBe(false);
  expect(validateAddBookForm({ title: ' Title ', author: ' Author ' })).toEqual({
    valid: true,
    values: { title: 'Title', author: 'Author' },
  });
});

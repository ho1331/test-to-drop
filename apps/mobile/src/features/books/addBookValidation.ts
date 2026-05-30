export function validateBookUrl(url: string) {
  const trimmed = url.trim();
  if (!trimmed) return { valid: false as const, error: 'Paste a book link' };
  try {
    const parsed = new URL(trimmed);
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      return { valid: false as const, error: 'Link must start with http:// or https://' };
    }
    return { valid: true as const, value: trimmed };
  } catch {
    return { valid: false as const, error: 'Enter a valid URL' };
  }
}

export function validateAddBookForm(values: { title: string; author: string }) {
  const title = values.title.trim();
  const author = values.author.trim();
  const errors: Record<string, string> = {};
  if (!title) errors.title = 'Title is required';
  if (!author) errors.author = 'Author is required';
  if (Object.keys(errors).length) return { valid: false as const, errors };
  return { valid: true as const, values: { title, author } };
}

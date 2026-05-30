type AuthInput = { email: string; password: string };
type ValidationResult =
  | { valid: true; values: AuthInput; errors: Record<string, never> }
  | { valid: false; errors: Partial<Record<keyof AuthInput, string>> };

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

function validateEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function validateLogin(input: AuthInput): ValidationResult {
  const email = normalizeEmail(input.email);
  const errors: Partial<Record<keyof AuthInput, string>> = {};
  if (!validateEmail(email)) errors.email = 'Enter a valid email address';
  if (!input.password) errors.password = 'Password is required';
  if (Object.keys(errors).length) return { valid: false, errors };
  return { valid: true, values: { email, password: input.password }, errors: {} };
}

export function validateRegistration(input: AuthInput): ValidationResult {
  const email = normalizeEmail(input.email);
  const errors: Partial<Record<keyof AuthInput, string>> = {};
  if (!validateEmail(email)) errors.email = 'Enter a valid email address';
  if (input.password.length < 8) errors.password = 'Password must be at least 8 characters';
  if (Object.keys(errors).length) return { valid: false, errors };
  return { valid: true, values: { email, password: input.password }, errors: {} };
}

import { validateLogin, validateRegistration } from '../validation';

test('registration validation rejects invalid email and weak password', () => {
  const result = validateRegistration({ email: 'bad', password: 'short' });

  expect(result.valid).toBe(false);
  expect(result.errors.email).toBe('Enter a valid email address');
  expect(result.errors.password).toBe('Password must be at least 8 characters');
});

test('login validation accepts normalized email and password', () => {
  const result = validateLogin({ email: ' Reader@Example.com ', password: 'StrongerPass123' });

  expect(result).toEqual({ valid: true, values: { email: 'reader@example.com', password: 'StrongerPass123' }, errors: {} });
});

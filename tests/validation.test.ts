import { describe, it, expect } from 'vitest';
import { loginSchema, signupSchema, contactSchema, paymentSchema } from '@/utils/validationSchema';
import { getApiErrorMessage } from '@/services/api/utils/utils.types';

describe('loginSchema', () => {
  it('accepts a valid login', async () => {
    await expect(loginSchema.validate({ email: 'a@b.com', password: 'secret' })).resolves.toBeTruthy();
  });
  it('rejects an invalid email', async () => {
    await expect(loginSchema.validate({ email: 'nope', password: 'secret' })).rejects.toThrow();
  });
  it('requires a password', async () => {
    await expect(loginSchema.validate({ email: 'a@b.com', password: '' })).rejects.toThrow();
  });
});

describe('signupSchema', () => {
  it('requires first and last name', async () => {
    await expect(
      signupSchema.validate({ firstName: 'John', lastName: '', email: 'a@b.com', track: 'uiux' })
    ).rejects.toThrow();
  });
  it('accepts valid signup input', async () => {
    await expect(
      signupSchema.validate({ firstName: 'John', lastName: 'Doe', email: 'a@b.com', track: 'uiux', age: 18 })
    ).resolves.toBeTruthy();
  });
  it('rejects an invalid track', async () => {
    await expect(
      signupSchema.validate({ firstName: 'John', lastName: 'Doe', email: 'a@b.com', track: 'invalid' })
    ).rejects.toThrow();
  });
  it('age is optional', async () => {
    await expect(
      signupSchema.validate({ firstName: 'John', lastName: 'Doe', email: 'a@b.com', track: 'webeng' })
    ).resolves.toBeTruthy();
  });
  it('rejects age below 13', async () => {
    await expect(
      signupSchema.validate({ firstName: 'John', lastName: 'Doe', email: 'a@b.com', track: 'webeng', age: 10 })
    ).rejects.toThrow();
  });
});

describe('contactSchema', () => {
  it('accepts valid input', async () => {
    await expect(
      contactSchema.validate({ name: 'Jo', email: 'a@b.com', program: 'UI/UX Design' })
    ).resolves.toBeTruthy();
  });
  it('rejects a too-short program', async () => {
    await expect(
      contactSchema.validate({ name: 'Jo', email: 'a@b.com', program: 'U' })
    ).rejects.toThrow();
  });
});

describe('paymentSchema', () => {
  it('requires all fields', async () => {
    await expect(
      paymentSchema.validate({ firstName: '', lastName: 'Doe', email: 'a@b.com', course: 'ui-ux-design' })
    ).rejects.toThrow();
  });
});

describe('getApiErrorMessage', () => {
  it('reads an axios error response', () => {
    expect(getApiErrorMessage({ response: { data: { error: 'Boom' } } })).toBe('Boom');
  });
  it('falls back to the provided default', () => {
    expect(getApiErrorMessage({}, 'fallback')).toBe('fallback');
  });
});

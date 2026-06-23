import { describe, expect } from 'vitest';
import { test } from '@fast-check/vitest';
import fc from 'fast-check';
import { registerSchema } from '../../src/models/schemas/auth.schema';

/**
 * Property 1: Validação de senha classifica corretamente
 *
 * Para qualquer string, o schema de validação de senha SHALL aceitar se e somente se
 * a string tiver pelo menos 8 caracteres, contiver pelo menos uma letra maiúscula,
 * uma letra minúscula e um dígito. Para strings inválidas, os erros retornados SHALL
 * indicar especificamente quais regras não foram satisfeitas.
 *
 * **Validates: Requirements 1.2, 1.7**
 */
describe('Property 1: Validação de senha classifica corretamente', () => {
  // Reference implementation: password is valid iff >= 8 chars, has lowercase, uppercase, digit
  const isValidPassword = (password: string): boolean => {
    return (
      password.length >= 8 &&
      /[a-z]/.test(password) &&
      /[A-Z]/.test(password) &&
      /\d/.test(password)
    );
  };

  // Helper to validate the password field using registerSchema
  const parsePassword = (password: string) => {
    return registerSchema.safeParse({
      email: 'test@example.com',
      password,
      confirmPassword: password,
    });
  };

  const LC = 'abcdefghijklmnopqrstuvwxyz';
  const UC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const DG = '0123456789';
  const ALL = LC + UC + DG;

  // Generator for valid passwords: guaranteed lowercase + uppercase + digit + filler >= 8 total
  const validPasswordArb = fc
    .tuple(
      fc.string({ unit: fc.constantFrom(...LC.split('')), minLength: 1, maxLength: 5 }),
      fc.string({ unit: fc.constantFrom(...UC.split('')), minLength: 1, maxLength: 5 }),
      fc.string({ unit: fc.constantFrom(...DG.split('')), minLength: 1, maxLength: 5 }),
      fc.string({ unit: fc.constantFrom(...ALL.split('')), minLength: 5, maxLength: 40 }),
    )
    .map(([l, u, d, r]) => l + u + d + r);

  // Generator for passwords that are too short (< 8 chars)
  const tooShortArb = fc.string({
    unit: fc.constantFrom(...ALL.split('')),
    minLength: 1,
    maxLength: 7,
  });

  // Generator for passwords missing lowercase (only uppercase + digits, >= 8 chars)
  const noLowerArb = fc
    .tuple(
      fc.string({ unit: fc.constantFrom(...UC.split('')), minLength: 1, maxLength: 10 }),
      fc.string({ unit: fc.constantFrom(...DG.split('')), minLength: 1, maxLength: 10 }),
      fc.string({ unit: fc.constantFrom(...(UC + DG).split('')), minLength: 6, maxLength: 30 }),
    )
    .map(([u, d, r]) => u + d + r);

  // Generator for passwords missing uppercase (only lowercase + digits, >= 8 chars)
  const noUpperArb = fc
    .tuple(
      fc.string({ unit: fc.constantFrom(...LC.split('')), minLength: 1, maxLength: 10 }),
      fc.string({ unit: fc.constantFrom(...DG.split('')), minLength: 1, maxLength: 10 }),
      fc.string({ unit: fc.constantFrom(...(LC + DG).split('')), minLength: 6, maxLength: 30 }),
    )
    .map(([l, d, r]) => l + d + r);

  // Generator for passwords missing digits (only letters, >= 8 chars)
  const noDigitArb = fc
    .tuple(
      fc.string({ unit: fc.constantFrom(...LC.split('')), minLength: 1, maxLength: 10 }),
      fc.string({ unit: fc.constantFrom(...UC.split('')), minLength: 1, maxLength: 10 }),
      fc.string({ unit: fc.constantFrom(...(LC + UC).split('')), minLength: 6, maxLength: 30 }),
    )
    .map(([l, u, r]) => l + u + r);

  test.prop([validPasswordArb])(
    'SHALL aceitar qualquer senha com >= 8 caracteres, pelo menos uma maiúscula, uma minúscula e um dígito',
    (password) => {
      const result = parsePassword(password);
      expect(result.success).toBe(true);
    }
  );

  test.prop([tooShortArb])(
    'SHALL rejeitar qualquer senha com menos de 8 caracteres',
    (password) => {
      const result = parsePassword(password);
      expect(result.success).toBe(false);
      if (!result.success) {
        const hasPasswordError = result.error.issues.some(
          (issue) => issue.path?.includes('password')
        );
        expect(hasPasswordError).toBe(true);
      }
    }
  );

  test.prop([noLowerArb])(
    'SHALL rejeitar qualquer senha sem letra minúscula e indicar erro no campo password',
    (password) => {
      const result = parsePassword(password);
      expect(result.success).toBe(false);
      if (!result.success) {
        const hasPasswordError = result.error.issues.some(
          (issue) => issue.path?.includes('password')
        );
        expect(hasPasswordError).toBe(true);
      }
    }
  );

  test.prop([noUpperArb])(
    'SHALL rejeitar qualquer senha sem letra maiúscula e indicar erro no campo password',
    (password) => {
      const result = parsePassword(password);
      expect(result.success).toBe(false);
      if (!result.success) {
        const hasPasswordError = result.error.issues.some(
          (issue) => issue.path?.includes('password')
        );
        expect(hasPasswordError).toBe(true);
      }
    }
  );

  test.prop([noDigitArb])(
    'SHALL rejeitar qualquer senha sem dígito e indicar erro no campo password',
    (password) => {
      const result = parsePassword(password);
      expect(result.success).toBe(false);
      if (!result.success) {
        const hasPasswordError = result.error.issues.some(
          (issue) => issue.path?.includes('password')
        );
        expect(hasPasswordError).toBe(true);
      }
    }
  );

  test.prop([fc.string({ unit: fc.constantFrom(...ALL.split('')), minLength: 0, maxLength: 60 })])(
    'SHALL aceitar se e somente se a senha satisfaz todas as regras (bicondicional)',
    (password) => {
      const result = parsePassword(password);
      const shouldBeValid = isValidPassword(password);
      if (shouldBeValid) {
        expect(result.success).toBe(true);
      } else {
        expect(result.success).toBe(false);
      }
    }
  );
});

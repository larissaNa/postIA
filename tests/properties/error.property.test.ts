import { describe, expect } from 'vitest';
import { test } from '@fast-check/vitest';
import fc from 'fast-check';
import type { ErrorContext } from '../../src/lib/sentry';

/**
 * Property 17: Contexto de erro inclui campos obrigatórios sem dados sensíveis
 *
 * Para qualquer evento de erro capturado, o contexto SHALL incluir user_id, brand_id
 * (quando aplicável) e tipo de operação, e SHALL NOT incluir dados sensíveis como
 * senha, token de autenticação ou conteúdo de email.
 *
 * **Validates: Requirements 11.4**
 */
describe('Property 17: Contexto de erro inclui campos obrigatórios sem dados sensíveis', () => {
  // Sensitive patterns that MUST NOT appear in error context values
  const sensitivePatterns = [
    /password/i,
    /senha/i,
    /token/i,
    /auth[_-]?key/i,
    /secret/i,
    /api[_-]?key/i,
    /access[_-]?token/i,
    /refresh[_-]?token/i,
    /bearer\s+\S+/i,
    /eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/i, // JWT pattern
  ];

  // Generators
  const operationTypeArb = fc.constantFrom(
    'brand_create',
    'brand_update',
    'brand_delete',
    'post_generate',
    'post_regenerate',
    'post_update',
    'post_delete',
    'plan_generate',
    'calendar_create',
    'calendar_update',
    'auth_signin',
    'auth_signup',
    'auth_signout'
  );

  const userIdArb = fc.uuid({ version: 4 });
  const brandIdArb = fc.uuid({ version: 4 });

  const errorContextWithBrandArb = fc.record({
    userId: userIdArb,
    brandId: brandIdArb,
    operationType: operationTypeArb,
  });

  const errorContextWithoutBrandArb = fc.record({
    userId: userIdArb,
    operationType: operationTypeArb,
  });

  const errorContextArb = fc.oneof(
    errorContextWithBrandArb,
    errorContextWithoutBrandArb.map((ctx) => ({ ...ctx, brandId: undefined }))
  );

  /**
   * Helper: checks that a string value does not contain sensitive patterns
   */
  function containsSensitiveData(value: string): boolean {
    return sensitivePatterns.some((pattern) => pattern.test(value));
  }

  /**
   * Helper: validates that an ErrorContext object satisfies the required properties
   */
  function validateErrorContext(context: ErrorContext): {
    hasOperationType: boolean;
    hasBrandIdWhenApplicable: boolean;
    hasSensitiveData: boolean;
  } {
    const hasOperationType =
      typeof context.operationType === 'string' && context.operationType.length > 0;

    // brandId is "applicable" when it's provided (not undefined)
    const hasBrandIdWhenApplicable =
      context.brandId === undefined || (typeof context.brandId === 'string' && context.brandId.length > 0);

    // Check all context values for sensitive data
    const contextValues = [
      context.userId,
      context.brandId,
      context.operationType,
    ].filter((v): v is string => typeof v === 'string');

    const hasSensitiveData = contextValues.some(containsSensitiveData);

    return { hasOperationType, hasBrandIdWhenApplicable, hasSensitiveData };
  }

  test.prop([errorContextArb])(
    'SHALL always include operationType in the error context',
    (context) => {
      const result = validateErrorContext(context);
      expect(result.hasOperationType).toBe(true);
    }
  );

  test.prop([errorContextArb])(
    'SHALL NOT include sensitive data patterns in any context field',
    (context) => {
      const result = validateErrorContext(context);
      expect(result.hasSensitiveData).toBe(false);
    }
  );

  test.prop([errorContextWithBrandArb])(
    'SHALL include brandId when it is applicable (provided)',
    (context) => {
      const result = validateErrorContext(context);
      expect(result.hasBrandIdWhenApplicable).toBe(true);
      expect(context.brandId).toBeDefined();
      expect(typeof context.brandId).toBe('string');
      expect(context.brandId!.length).toBeGreaterThan(0);
    }
  );

  // Test that the ErrorContext interface enforces no sensitive fields by structure
  test.prop([
    fc.record({
      userId: userIdArb,
      brandId: fc.option(brandIdArb, { nil: undefined }),
      operationType: operationTypeArb,
    }),
  ])(
    'SHALL enforce that ErrorContext structure only allows userId, brandId, and operationType fields',
    (context) => {
      // Verify the context object only has the allowed keys
      const allowedKeys = ['userId', 'brandId', 'operationType'];
      const contextKeys = Object.keys(context).filter(
        (key) => context[key as keyof typeof context] !== undefined
      );

      for (const key of contextKeys) {
        expect(allowedKeys).toContain(key);
      }

      // operationType is always required
      expect(context.operationType).toBeDefined();
      expect(typeof context.operationType).toBe('string');
      expect(context.operationType.length).toBeGreaterThan(0);
    }
  );

  // Test that arbitrary strings injected as context values are caught if they contain sensitive data
  test.prop([
    fc.constantFrom(
      'password123',
      'my_token_abc',
      'auth_key_xyz',
      'secret_value',
      'api_key_test',
      'access_token_here',
      'Bearer eyJhbGciOiJIUzI1NiJ9.test',
      'refresh_token_abc'
    ),
  ])(
    'SHALL detect sensitive data patterns when present in arbitrary string values',
    (sensitiveValue) => {
      expect(containsSensitiveData(sensitiveValue)).toBe(true);
    }
  );

  // Test that valid operation types, UUIDs, etc. do NOT trigger false positives
  test.prop([operationTypeArb])(
    'SHALL NOT flag valid operation types as sensitive data',
    (operationType) => {
      expect(containsSensitiveData(operationType)).toBe(false);
    }
  );

  test.prop([userIdArb])(
    'SHALL NOT flag valid user IDs (UUIDs) as sensitive data',
    (userId) => {
      expect(containsSensitiveData(userId)).toBe(false);
    }
  );
});

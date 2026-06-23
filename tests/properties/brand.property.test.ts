import { describe, expect, vi, beforeEach } from 'vitest';
import { test } from '@fast-check/vitest';
import fc from 'fast-check';
import { brandSchema } from '../../src/models/schemas/brand.schema';

// Mock the supabase module before importing the repository
const mockNeq = vi.fn();
const mockIlike = vi.fn();
const mockSelect = vi.fn();
const mockFrom = vi.fn();

vi.mock('../../src/lib/supabase', () => {
  return {
    supabase: {
      from: (...args: unknown[]) => mockFrom(...args),
    },
  };
});

/**
 * Property 4: Validação de marca aplica restrições de campos corretamente
 *
 * Para qualquer formulário de marca, o schema de validação SHALL rejeitar se qualquer
 * campo obrigatório estiver ausente ou se os comprimentos dos campos estiverem fora dos
 * limites (nome: 2-100, nicho: 2-150, público-alvo: 10-500, tom de voz: 2-300,
 * objetivos: 10-1000), e SHALL identificar pelo nome cada campo inválido.
 *
 * **Validates: Requirements 3.5, 3.7**
 */
describe('Property 4: Validação de marca aplica restrições de campos corretamente', () => {
  // Field constraints as defined in the requirements
  const fieldConstraints = {
    name: { min: 2, max: 100, fieldPath: 'name' },
    niche: { min: 2, max: 150, fieldPath: 'niche' },
    targetAudience: { min: 10, max: 500, fieldPath: 'targetAudience' },
    toneOfVoice: { min: 2, max: 300, fieldPath: 'toneOfVoice' },
    marketingGoals: { min: 10, max: 1000, fieldPath: 'marketingGoals' },
  } as const;

  // Generator for a valid brand field value given its length constraints
  // Uses 'grapheme-ascii' to ensure each generated character is exactly 1 char in length
  function validFieldArb(min: number, max: number): fc.Arbitrary<string> {
    return fc.string({ minLength: min, maxLength: max, unit: 'grapheme-ascii' });
  }

  // Generator for a complete valid brand object
  const validBrandArb = fc.record({
    name: validFieldArb(fieldConstraints.name.min, fieldConstraints.name.max),
    niche: validFieldArb(fieldConstraints.niche.min, fieldConstraints.niche.max),
    targetAudience: validFieldArb(fieldConstraints.targetAudience.min, fieldConstraints.targetAudience.max),
    toneOfVoice: validFieldArb(fieldConstraints.toneOfVoice.min, fieldConstraints.toneOfVoice.max),
    marketingGoals: validFieldArb(fieldConstraints.marketingGoals.min, fieldConstraints.marketingGoals.max),
  });

  // Generator for a string that is too short for a given minimum
  function tooShortArb(min: number): fc.Arbitrary<string> {
    if (min <= 1) return fc.constant('');
    return fc.string({ minLength: 0, maxLength: min - 1, unit: 'grapheme-ascii' });
  }

  // Generator for a string that is too long for a given maximum
  function tooLongArb(max: number): fc.Arbitrary<string> {
    return fc.string({ minLength: max + 1, maxLength: max + 50, unit: 'grapheme-ascii' });
  }

  test.prop([validBrandArb])(
    'SHALL accept valid brand data when all fields are within bounds',
    (brand) => {
      const result = brandSchema.safeParse(brand);
      expect(result.success).toBe(true);
    }
  );

  // Test each field individually for "too short" rejection
  for (const [fieldName, constraints] of Object.entries(fieldConstraints)) {
    test.prop([validBrandArb, tooShortArb(constraints.min)])(
      `SHALL reject when ${fieldName} is too short (below ${constraints.min} chars) and identify the field`,
      (validBrand, shortValue) => {
        const invalidBrand = { ...validBrand, [fieldName]: shortValue };
        const result = brandSchema.safeParse(invalidBrand);

        expect(result.success).toBe(false);
        if (!result.success) {
          const fieldPaths = result.error.issues.map((issue) => issue.path.join('.'));
          expect(fieldPaths).toContain(constraints.fieldPath);
        }
      }
    );
  }

  // Test each field individually for "too long" rejection
  for (const [fieldName, constraints] of Object.entries(fieldConstraints)) {
    test.prop([validBrandArb, tooLongArb(constraints.max)])(
      `SHALL reject when ${fieldName} is too long (above ${constraints.max} chars) and identify the field`,
      (validBrand, longValue) => {
        const invalidBrand = { ...validBrand, [fieldName]: longValue };
        const result = brandSchema.safeParse(invalidBrand);

        expect(result.success).toBe(false);
        if (!result.success) {
          const fieldPaths = result.error.issues.map((issue) => issue.path.join('.'));
          expect(fieldPaths).toContain(constraints.fieldPath);
        }
      }
    );
  }

  // Test missing fields (undefined)
  for (const [fieldName, constraints] of Object.entries(fieldConstraints)) {
    test.prop([validBrandArb])(
      `SHALL reject when ${fieldName} is missing and identify the field`,
      (validBrand) => {
        const incompleteBrand = { ...validBrand };
        delete (incompleteBrand as Record<string, unknown>)[fieldName];
        const result = brandSchema.safeParse(incompleteBrand);

        expect(result.success).toBe(false);
        if (!result.success) {
          const fieldPaths = result.error.issues.map((issue) => issue.path.join('.'));
          expect(fieldPaths).toContain(constraints.fieldPath);
        }
      }
    );
  }

  // Test that multiple invalid fields are all identified
  test.prop([
    fc.subarray(
      Object.keys(fieldConstraints) as (keyof typeof fieldConstraints)[],
      { minLength: 2 }
    ),
  ])(
    'SHALL identify all invalid fields when multiple fields are missing simultaneously',
    (fieldsToRemove) => {
      // Start with valid brand data using known good values
      const validBrand: Record<string, string> = {
        name: 'Valid Brand Name',
        niche: 'Technology Niche',
        targetAudience: 'Developers and software engineers who want to learn new technologies',
        toneOfVoice: 'Professional and friendly',
        marketingGoals: 'Increase brand awareness and drive conversions through content marketing',
      };

      for (const field of fieldsToRemove) {
        delete validBrand[field];
      }

      const result = brandSchema.safeParse(validBrand);

      expect(result.success).toBe(false);
      if (!result.success) {
        const fieldPaths = result.error.issues.map((issue) => issue.path.join('.'));
        for (const field of fieldsToRemove) {
          expect(fieldPaths).toContain(fieldConstraints[field].fieldPath);
        }
      }
    }
  );
});


/**
 * Property 5: Unicidade de nome de marca é case-insensitive
 *
 * Para qualquer nome de marca existente e qualquer variação de case desse nome,
 * a verificação de unicidade SHALL detectar duplicata (e.g., "Minha Marca",
 * "MINHA MARCA" e "minha marca" são considerados o mesmo nome).
 *
 * **Validates: Requirements 3.6**
 */
describe('Property 5: Unicidade de nome de marca é case-insensitive', () => {
  // Import after mocks are set up
  let BrandRepository: typeof import('../../src/repositories/brand.repository').BrandRepository;

  beforeEach(async () => {
    vi.clearAllMocks();
    const mod = await import('../../src/repositories/brand.repository');
    BrandRepository = mod.BrandRepository;
  });

  // Generator for brand names that contain at least one alphabetic character
  // so case variations are meaningful
  const brandNameWithLettersArb = fc
    .string({ minLength: 2, maxLength: 100, unit: 'grapheme-ascii' })
    .filter((s) => /[a-zA-Z]/.test(s));

  // Generator for case transformation functions
  const caseTransformArb = fc.constantFrom(
    (s: string) => s.toUpperCase(),
    (s: string) => s.toLowerCase(),
    (s: string) =>
      s
        .split('')
        .map((c, i) => (i % 2 === 0 ? c.toUpperCase() : c.toLowerCase()))
        .join(''),
    (s: string) =>
      s
        .split('')
        .map((c, i) => (i % 2 === 0 ? c.toLowerCase() : c.toUpperCase()))
        .join('')
  );

  /**
   * Helper to set up Supabase mock that simulates ilike matching behavior.
   * When ilike is called with a name, it checks against the "existing" brand name
   * using case-insensitive comparison, matching Supabase's ilike behavior.
   */
  function setupMockForExistingBrand(existingName: string) {
    mockIlike.mockImplementation((_field: string, queriedName: string) => {
      // Supabase ilike does case-insensitive comparison
      const matches =
        existingName.toLowerCase() === queriedName.toLowerCase();
      const result = {
        data: matches ? [{ id: 'existing-brand-id' }] : [],
        error: null,
      };
      // Return a thenable with neq support
      return {
        neq: (_col: string, _val: string) => Promise.resolve(result),
        then: (resolve: (v: unknown) => void) => resolve(result),
      };
    });

    mockSelect.mockReturnValue({ ilike: mockIlike });
    mockFrom.mockReturnValue({ select: mockSelect });
  }

  test.prop([brandNameWithLettersArb, caseTransformArb])(
    'SHALL detect duplicate when checking any case variation of an existing brand name',
    async (originalName, transformCase) => {
      const repository = new BrandRepository();
      const caseVariation = transformCase(originalName);

      setupMockForExistingBrand(originalName);

      const exists = await repository.existsByName(caseVariation);

      expect(exists).toBe(true);
      // Verify ilike was called (case-insensitive search)
      expect(mockFrom).toHaveBeenCalledWith('brands');
      expect(mockSelect).toHaveBeenCalledWith('id');
      expect(mockIlike).toHaveBeenCalledWith('name', caseVariation);
    }
  );

  test.prop([brandNameWithLettersArb, caseTransformArb])(
    'SHALL detect duplicate when excludeId is provided but the name matches',
    async (originalName, transformCase) => {
      const repository = new BrandRepository();
      const caseVariation = transformCase(originalName);
      const excludeId = 'some-other-brand-id';

      // Mock where neq still returns the existing brand (different id)
      mockIlike.mockImplementation((_field: string, queriedName: string) => {
        const matches =
          existingName.toLowerCase() === queriedName.toLowerCase();
        return {
          neq: (_col: string, _val: string) =>
            Promise.resolve({
              data: matches ? [{ id: 'existing-brand-id' }] : [],
              error: null,
            }),
        };
      });

      const existingName = originalName;
      mockSelect.mockReturnValue({ ilike: mockIlike });
      mockFrom.mockReturnValue({ select: mockSelect });

      const exists = await repository.existsByName(caseVariation, excludeId);

      expect(exists).toBe(true);
    }
  );

  test.prop([brandNameWithLettersArb, brandNameWithLettersArb])(
    'SHALL NOT detect duplicate when names are completely different',
    async (existingName, queryName) => {
      // Ensure names are actually different (case-insensitively)
      fc.pre(existingName.toLowerCase() !== queryName.toLowerCase());

      const repository = new BrandRepository();

      mockIlike.mockImplementation((_field: string, queriedName: string) => {
        const matches =
          existingName.toLowerCase() === queriedName.toLowerCase();
        const result = {
          data: matches ? [{ id: 'existing-brand-id' }] : [],
          error: null,
        };
        return {
          neq: (_col: string, _val: string) => Promise.resolve(result),
          then: (resolve: (v: unknown) => void) => resolve(result),
        };
      });

      mockSelect.mockReturnValue({ ilike: mockIlike });
      mockFrom.mockReturnValue({ select: mockSelect });

      const exists = await repository.existsByName(queryName);

      expect(exists).toBe(false);
    }
  );

  test.prop([brandNameWithLettersArb])(
    'SHALL treat uppercase, lowercase and original as the same name',
    async (originalName) => {
      const repository = new BrandRepository();

      setupMockForExistingBrand(originalName);

      const upperResult = await repository.existsByName(originalName.toUpperCase());
      const lowerResult = await repository.existsByName(originalName.toLowerCase());
      const originalResult = await repository.existsByName(originalName);

      expect(upperResult).toBe(true);
      expect(lowerResult).toBe(true);
      expect(originalResult).toBe(true);
    }
  );
});

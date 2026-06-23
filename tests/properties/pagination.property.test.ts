import { describe, expect, vi, beforeEach } from 'vitest';
import { test } from '@fast-check/vitest';
import fc from 'fast-check';

// Mock the supabase module before importing the repository
const mockRange = vi.fn();
const mockOrder = vi.fn();
const mockSelect = vi.fn();
const mockFrom = vi.fn();
const mockEq = vi.fn();

vi.mock('../../src/lib/supabase', () => {
  return {
    supabase: {
      from: (...args: unknown[]) => mockFrom(...args),
    },
  };
});

vi.mock('../../src/lib/sentry', () => {
  return {
    captureError: vi.fn(),
  };
});

/**
 * Property 11: Paginação retorna resultados corretos
 *
 * Para qualquer conjunto de posts e número de página, a paginação SHALL retornar
 * no máximo 12 itens por página, os itens SHALL estar ordenados por data de criação
 * decrescente, e totalPages SHALL ser igual a ceil(total / 12).
 *
 * **Validates: Requirements 6.1**
 */
describe('Property 11: Paginação retorna resultados corretos', () => {
  let PostRepository: typeof import('../../src/repositories/post.repository').PostRepository;

  beforeEach(async () => {
    vi.clearAllMocks();
    const mod = await import('../../src/repositories/post.repository');
    PostRepository = mod.PostRepository;
  });

  const PAGE_SIZE = 12;

  // Generator for a valid Post row (snake_case as returned by Supabase)
  function postRowArb(createdAt: string) {
    return fc.record({
      id: fc.uuid(),
      brand_id: fc.uuid(),
      user_id: fc.uuid(),
      title: fc.string({ minLength: 1, maxLength: 100 }),
      caption: fc.string({ minLength: 1, maxLength: 200 }),
      cta: fc.string({ minLength: 1, maxLength: 150 }),
      hashtags: fc.array(fc.string({ minLength: 1, maxLength: 30 }), { minLength: 1, maxLength: 5 }),
      visual_suggestion: fc.string({ minLength: 1, maxLength: 100 }),
      platform: fc.constantFrom('instagram', 'tiktok', 'linkedin', 'facebook', 'twitter'),
      content_type: fc.constantFrom('educativo', 'venda', 'storytelling', 'autoridade', 'engajamento'),
      topic: fc.string({ minLength: 1, maxLength: 100 }),
      status: fc.constantFrom('draft', 'ready', 'archived'),
      current_version: fc.nat({ max: 10 }),
      created_at: fc.constant(createdAt),
      updated_at: fc.constant(createdAt),
    });
  }

  // Generator for a list of post rows with unique descending created_at dates
  function postRowsArb(count: number) {
    return fc.array(fc.date({
      min: new Date('2023-01-01'),
      max: new Date('2025-12-31'),
    }), { minLength: count, maxLength: count }).chain((dates) => {
      // Sort dates descending to simulate DB ordering
      const sortedDates = [...dates].sort((a, b) => b.getTime() - a.getTime());
      return fc.tuple(
        ...sortedDates.map((d) => postRowArb(d.toISOString()))
      ) as fc.Arbitrary<Record<string, unknown>[]>;
    });
  }

  // Generator for total number of posts (1 to 100)
  const totalPostsArb = fc.integer({ min: 0, max: 100 });

  // Generator for page number
  const pageArb = fc.integer({ min: 1, max: 10 });

  /**
   * Helper to set up the Supabase mock chain for findAll.
   * Simulates the query chain: from('posts').select('*', { count: 'exact' }).order(...).range(...)
   * `pageRows` should already be the rows for the requested page (simulating what the DB returns).
   */
  function setupMockForPagination(pageRows: Record<string, unknown>[], total: number) {
    mockRange.mockResolvedValue({
      data: pageRows,
      error: null,
      count: total,
    });

    mockOrder.mockReturnValue({ range: mockRange });

    // Build filter chain that always returns the next chainable method
    const filterChain = {
      eq: vi.fn().mockReturnThis(),
      gte: vi.fn().mockReturnThis(),
      lte: vi.fn().mockReturnThis(),
      order: mockOrder,
    };

    mockSelect.mockReturnValue(filterChain);
    mockFrom.mockReturnValue({ select: mockSelect });
  }

  test.prop([totalPostsArb, pageArb])(
    'SHALL return at most 12 items per page',
    async (total, page) => {
      // Generate the correct number of items for this page
      const itemsOnPage = Math.min(PAGE_SIZE, Math.max(0, total - (page - 1) * PAGE_SIZE));
      const mockRows: Record<string, unknown>[] = [];

      // Create mock rows for the current page
      for (let i = 0; i < itemsOnPage; i++) {
        const date = new Date(2025, 0, 1, 0, 0, 0, 0);
        date.setMinutes(date.getMinutes() - ((page - 1) * PAGE_SIZE + i));
        mockRows.push({
          id: `post-${(page - 1) * PAGE_SIZE + i}`,
          brand_id: 'brand-1',
          user_id: 'user-1',
          title: `Post ${i}`,
          caption: `Caption ${i}`,
          cta: `CTA ${i}`,
          hashtags: ['tag1'],
          visual_suggestion: 'suggestion',
          platform: 'instagram',
          content_type: 'educativo',
          topic: 'topic',
          status: 'draft',
          current_version: 1,
          created_at: date.toISOString(),
          updated_at: date.toISOString(),
        });
      }

      setupMockForPagination(mockRows, total);

      const repository = new PostRepository();
      const result = await repository.findAll({}, { page, pageSize: PAGE_SIZE });

      // Property: Each page returns at most 12 items
      expect(result.data.length).toBeLessThanOrEqual(PAGE_SIZE);
      expect(result.data.length).toBe(itemsOnPage);
    }
  );

  test.prop([fc.integer({ min: 1, max: 50 }), pageArb])(
    'SHALL order items by created_at descending',
    async (total, page) => {
      const itemsOnPage = Math.min(PAGE_SIZE, Math.max(0, total - (page - 1) * PAGE_SIZE));

      // Skip if no items on this page
      fc.pre(itemsOnPage > 1);

      const mockRows: Record<string, unknown>[] = [];

      // Create mock rows already sorted by created_at descending (as DB would return)
      for (let i = 0; i < itemsOnPage; i++) {
        const date = new Date(2025, 0, 1, 0, 0, 0, 0);
        date.setMinutes(date.getMinutes() - ((page - 1) * PAGE_SIZE + i));
        mockRows.push({
          id: `post-${(page - 1) * PAGE_SIZE + i}`,
          brand_id: 'brand-1',
          user_id: 'user-1',
          title: `Post ${i}`,
          caption: `Caption ${i}`,
          cta: `CTA ${i}`,
          hashtags: ['tag1'],
          visual_suggestion: 'suggestion',
          platform: 'instagram',
          content_type: 'educativo',
          topic: 'topic',
          status: 'draft',
          current_version: 1,
          created_at: date.toISOString(),
          updated_at: date.toISOString(),
        });
      }

      setupMockForPagination(mockRows, total);

      const repository = new PostRepository();
      const result = await repository.findAll({}, { page, pageSize: PAGE_SIZE });

      // Property: Items are ordered by created_at descending
      for (let i = 0; i < result.data.length - 1; i++) {
        const currentDate = new Date(result.data[i].createdAt).getTime();
        const nextDate = new Date(result.data[i + 1].createdAt).getTime();
        expect(currentDate).toBeGreaterThanOrEqual(nextDate);
      }

      // Verify the repository requested descending order from Supabase
      expect(mockOrder).toHaveBeenCalledWith('created_at', { ascending: false });
    }
  );

  test.prop([totalPostsArb])(
    'SHALL compute totalPages as ceil(total / 12)',
    async (total) => {
      const page = 1;
      const itemsOnPage = Math.min(PAGE_SIZE, total);
      const mockRows: Record<string, unknown>[] = [];

      for (let i = 0; i < itemsOnPage; i++) {
        const date = new Date(2025, 0, 1, 0, 0, 0, 0);
        date.setMinutes(date.getMinutes() - i);
        mockRows.push({
          id: `post-${i}`,
          brand_id: 'brand-1',
          user_id: 'user-1',
          title: `Post ${i}`,
          caption: `Caption ${i}`,
          cta: `CTA ${i}`,
          hashtags: ['tag1'],
          visual_suggestion: 'suggestion',
          platform: 'instagram',
          content_type: 'educativo',
          topic: 'topic',
          status: 'draft',
          current_version: 1,
          created_at: date.toISOString(),
          updated_at: date.toISOString(),
        });
      }

      setupMockForPagination(mockRows, total);

      const repository = new PostRepository();
      const result = await repository.findAll({}, { page, pageSize: PAGE_SIZE });

      // Property: totalPages = ceil(total / 12)
      const expectedTotalPages = Math.ceil(total / PAGE_SIZE);
      expect(result.totalPages).toBe(expectedTotalPages);
    }
  );

  test.prop([fc.integer({ min: 1, max: 60 })])(
    'SHALL return all items when all pages are combined (total equals sum of page items)',
    async (total) => {
      const expectedTotalPages = Math.ceil(total / PAGE_SIZE);

      // Verify that the sum of items across all pages equals total
      let sumOfItems = 0;
      for (let page = 1; page <= expectedTotalPages; page++) {
        const itemsOnPage = Math.min(PAGE_SIZE, Math.max(0, total - (page - 1) * PAGE_SIZE));
        const mockRows: Record<string, unknown>[] = [];

        for (let i = 0; i < itemsOnPage; i++) {
          const date = new Date(2025, 0, 1, 0, 0, 0, 0);
          date.setMinutes(date.getMinutes() - ((page - 1) * PAGE_SIZE + i));
          mockRows.push({
            id: `post-${(page - 1) * PAGE_SIZE + i}`,
            brand_id: 'brand-1',
            user_id: 'user-1',
            title: `Post ${(page - 1) * PAGE_SIZE + i}`,
            caption: `Caption ${i}`,
            cta: `CTA ${i}`,
            hashtags: ['tag1'],
            visual_suggestion: 'suggestion',
            platform: 'instagram',
            content_type: 'educativo',
            topic: 'topic',
            status: 'draft',
            current_version: 1,
            created_at: date.toISOString(),
            updated_at: date.toISOString(),
          });
        }

        setupMockForPagination(mockRows, total);

        const repository = new PostRepository();
        const result = await repository.findAll({}, { page, pageSize: PAGE_SIZE });

        sumOfItems += result.data.length;

        // Each page should report the same total
        expect(result.total).toBe(total);
      }

      // Property: All pages combined equal the total number of items
      expect(sumOfItems).toBe(total);
    }
  );
});

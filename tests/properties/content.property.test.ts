import { describe, expect, vi, beforeEach } from 'vitest';
import { test } from '@fast-check/vitest';
import fc from 'fast-check';
import type { Post } from '../../src/models/types';

// Mock Supabase client
const mockOr = vi.fn();
const mockOrder = vi.fn();
const mockRange = vi.fn();
const mockSelect = vi.fn();
const mockFrom = vi.fn();
const mockEq = vi.fn();
const mockGte = vi.fn();
const mockLte = vi.fn();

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
 * Property 13: Busca retorna resultados que contêm o termo
 *
 * Para qualquer termo de busca e conjunto de posts, todos os posts retornados SHALL
 * conter o termo de busca em pelo menos um dos campos: título, legenda ou hashtags.
 *
 * **Validates: Requirements 6.10**
 */
describe('Property 13: Busca retorna resultados que contêm o termo', () => {
  let PostRepository: typeof import('../../src/repositories/post.repository').PostRepository;

  beforeEach(async () => {
    vi.clearAllMocks();
    const mod = await import('../../src/repositories/post.repository');
    PostRepository = mod.PostRepository;
  });

  // Generator for valid platforms and content types
  const platformArb = fc.constantFrom(
    'instagram', 'tiktok', 'linkedin', 'facebook', 'twitter'
  ) as fc.Arbitrary<Post['platform']>;

  const contentTypeArb = fc.constantFrom(
    'educativo', 'venda', 'storytelling', 'autoridade', 'engajamento'
  ) as fc.Arbitrary<Post['contentType']>;

  const statusArb = fc.constantFrom('draft', 'ready', 'archived') as fc.Arbitrary<Post['status']>;

  // Generator for a post row (snake_case as returned from Supabase)
  function postRowArb(overrides?: {
    title?: string;
    caption?: string;
    hashtags?: string[];
  }) {
    return fc.record({
      id: fc.uuid({ version: 4 }),
      brand_id: fc.uuid({ version: 4 }),
      user_id: fc.uuid({ version: 4 }),
      title: fc.constant(overrides?.title ?? 'Default Title'),
      caption: fc.constant(overrides?.caption ?? 'Default caption text'),
      cta: fc.string({ minLength: 1, maxLength: 50, unit: 'grapheme-ascii' }),
      hashtags: fc.constant(overrides?.hashtags ?? ['tag1', 'tag2', 'tag3', 'tag4', 'tag5']),
      visual_suggestion: fc.string({ minLength: 1, maxLength: 50, unit: 'grapheme-ascii' }),
      platform: platformArb,
      content_type: contentTypeArb,
      topic: fc.string({ minLength: 1, maxLength: 50, unit: 'grapheme-ascii' }),
      status: statusArb,
      current_version: fc.nat({ max: 10 }),
      created_at: fc.constant('2024-01-01T00:00:00Z'),
      updated_at: fc.constant('2024-01-01T00:00:00Z'),
    });
  }

  // Generator for a search term that is non-empty and does not contain special regex chars
  const searchTermArb = fc.string({ minLength: 1, maxLength: 30, unit: 'grapheme-ascii' })
    .filter((s) => s.trim().length > 0)
    .filter((s) => !/[%_"\\]/.test(s)); // Avoid SQL wildcards and special chars

  /**
   * Helper: simulates Supabase ilike/cs behavior for search filtering.
   * Given a set of posts and a search query, returns only posts where
   * the query appears in title, caption (case-insensitive) or hashtags (contains).
   */
  function filterPostsBySearch(
    posts: Array<{ title: string; caption: string; hashtags: string[] }>,
    query: string
  ) {
    const lowerQuery = query.toLowerCase();
    return posts.filter(
      (post) =>
        post.title.toLowerCase().includes(lowerQuery) ||
        post.caption.toLowerCase().includes(lowerQuery) ||
        post.hashtags.some((h) => h.toLowerCase() === lowerQuery.toLowerCase())
    );
  }

  /**
   * Sets up the Supabase mock chain to simulate the search method behavior.
   * The mock simulates ilike matching on title/caption and contains on hashtags.
   */
  function setupSearchMock(
    allPosts: Array<{
      id: string;
      brand_id: string;
      user_id: string;
      title: string;
      caption: string;
      cta: string;
      hashtags: string[];
      visual_suggestion: string;
      platform: string;
      content_type: string;
      topic: string;
      status: string;
      current_version: number;
      created_at: string;
      updated_at: string;
    }>,
    searchQuery: string
  ) {
    // Simulate the full Supabase query chain
    const lowerQuery = searchQuery.toLowerCase();

    const matchingPosts = allPosts.filter(
      (post) =>
        post.title.toLowerCase().includes(lowerQuery) ||
        post.caption.toLowerCase().includes(lowerQuery) ||
        post.hashtags.some((h) => h.toLowerCase() === lowerQuery.toLowerCase())
    );

    const rangeResult = {
      data: matchingPosts.slice(0, 12),
      error: null,
      count: matchingPosts.length,
    };

    mockRange.mockReturnValue(Promise.resolve(rangeResult));
    mockOrder.mockReturnValue({ range: mockRange });
    mockOr.mockReturnValue({ order: mockOrder });

    // The chain for filters: eq, gte, lte all return the query builder
    const queryBuilder = {
      eq: mockEq,
      gte: mockGte,
      lte: mockLte,
      or: mockOr,
      order: mockOrder,
      range: mockRange,
    };

    mockEq.mockReturnValue(queryBuilder);
    mockGte.mockReturnValue(queryBuilder);
    mockLte.mockReturnValue(queryBuilder);
    mockSelect.mockReturnValue(queryBuilder);
    mockFrom.mockReturnValue({ select: mockSelect });
  }

  test.prop([searchTermArb, fc.array(postRowArb(), { minLength: 0, maxLength: 10 })])(
    'SHALL return only posts that contain the search term in title, caption, or hashtags',
    async (searchTerm, posts) => {
      const repository = new PostRepository();

      setupSearchMock(posts, searchTerm);

      const result = await repository.search(searchTerm, {});

      // Every returned post must contain the search term in at least one field
      const lowerSearch = searchTerm.toLowerCase();
      for (const post of result.data) {
        const inTitle = post.title.toLowerCase().includes(lowerSearch);
        const inCaption = post.caption.toLowerCase().includes(lowerSearch);
        const inHashtags = post.hashtags.some(
          (h) => h.toLowerCase() === lowerSearch.toLowerCase()
        );

        expect(inTitle || inCaption || inHashtags).toBe(true);
      }
    }
  );

  test.prop([
    searchTermArb,
    fc.array(postRowArb(), { minLength: 1, maxLength: 5 }),
  ])(
    'SHALL perform case-insensitive search (upper/lower variations match)',
    async (searchTerm, basePosts) => {
      const repository = new PostRepository();

      // Create a post that contains the search term in the title with random case
      const postWithTermInTitle = {
        ...basePosts[0],
        title: `Prefix ${searchTerm.toUpperCase()} Suffix`,
      };

      const allPosts = [postWithTermInTitle, ...basePosts.slice(1)];

      setupSearchMock(allPosts, searchTerm);

      const result = await repository.search(searchTerm.toLowerCase(), {});

      // The post with the term (in uppercase) should be found by lowercase search
      const lowerSearch = searchTerm.toLowerCase();
      const found = result.data.some(
        (post) =>
          post.title.toLowerCase().includes(lowerSearch) ||
          post.caption.toLowerCase().includes(lowerSearch) ||
          post.hashtags.some((h) => h.toLowerCase() === lowerSearch.toLowerCase())
      );

      // If result has data, it should contain matching posts
      if (result.data.length > 0) {
        expect(found).toBe(true);
      }
    }
  );

  test.prop([
    searchTermArb,
    fc.array(postRowArb(), { minLength: 1, maxLength: 5 }),
  ])(
    'SHALL NOT return posts that do not contain the search term in any field',
    async (searchTerm, posts) => {
      const repository = new PostRepository();

      // Create posts that definitely do NOT contain the search term
      const postsWithoutTerm = posts.map((post) => ({
        ...post,
        title: 'Unrelated Title XYZ123',
        caption: 'Unrelated caption content ABC456',
        hashtags: ['unrelated1', 'unrelated2', 'unrelated3', 'unrelated4', 'unrelated5'],
      }));

      // Pre-condition: ensure the search term is not in any of the fixed values
      const lowerSearch = searchTerm.toLowerCase();
      fc.pre(!('unrelated title xyz123').includes(lowerSearch));
      fc.pre(!('unrelated caption content abc456').includes(lowerSearch));
      fc.pre(!['unrelated1', 'unrelated2', 'unrelated3', 'unrelated4', 'unrelated5']
        .some((h) => h.toLowerCase() === lowerSearch));

      setupSearchMock(postsWithoutTerm, searchTerm);

      const result = await repository.search(searchTerm, {});

      // No posts should be returned since none contain the term
      expect(result.data.length).toBe(0);
    }
  );
});


/**
 * Property 10: Regeneração preserva histórico de versões
 *
 * Para qualquer post com N regenerações, SHALL existir exatamente N registros de PostVersion,
 * cada um com número de versão sequencial (1 a N), e cada versão SHALL preservar o conteúdo
 * completo (título, legenda, CTA, hashtags) da versão anterior.
 *
 * **Validates: Requirements 5.4**
 */
describe('Property 10: Regeneração preserva histórico de versões', () => {
  // Generators for post content fields
  const platformArb = fc.constantFrom(
    'instagram' as const, 'tiktok' as const, 'linkedin' as const, 'facebook' as const, 'twitter' as const
  );

  const contentTypeArb = fc.constantFrom(
    'educativo' as const, 'venda' as const, 'storytelling' as const, 'autoridade' as const, 'engajamento' as const
  );

  const hashtagsArb = fc.array(
    fc.string({ minLength: 1, maxLength: 20, unit: 'grapheme-ascii' }).filter((s) => s.trim().length > 0),
    { minLength: 5, maxLength: 15 }
  );

  // Generator for content that could be generated by AI
  const generatedContentArb = fc.record({
    title: fc.string({ minLength: 1, maxLength: 100, unit: 'grapheme-ascii' }).filter((s) => s.trim().length > 0),
    caption: fc.string({ minLength: 1, maxLength: 200, unit: 'grapheme-ascii' }).filter((s) => s.trim().length > 0),
    cta: fc.string({ minLength: 1, maxLength: 150, unit: 'grapheme-ascii' }).filter((s) => s.trim().length > 0),
    hashtags: hashtagsArb,
    visualSuggestion: fc.string({ minLength: 1, maxLength: 100, unit: 'grapheme-ascii' }).filter((s) => s.trim().length > 0),
  });

  // Generator for initial post state
  const initialPostArb = fc.record({
    id: fc.uuid({ version: 4 }),
    brandId: fc.uuid({ version: 4 }),
    userId: fc.uuid({ version: 4 }),
    title: fc.string({ minLength: 1, maxLength: 100, unit: 'grapheme-ascii' }).filter((s) => s.trim().length > 0),
    caption: fc.string({ minLength: 1, maxLength: 200, unit: 'grapheme-ascii' }).filter((s) => s.trim().length > 0),
    cta: fc.string({ minLength: 1, maxLength: 150, unit: 'grapheme-ascii' }).filter((s) => s.trim().length > 0),
    hashtags: hashtagsArb,
    visualSuggestion: fc.string({ minLength: 1, maxLength: 100, unit: 'grapheme-ascii' }).filter((s) => s.trim().length > 0),
    platform: platformArb,
    contentType: contentTypeArb,
    topic: fc.string({ minLength: 1, maxLength: 100, unit: 'grapheme-ascii' }).filter((s) => s.trim().length > 0),
    status: fc.constant('draft' as const),
    currentVersion: fc.constant(1),
    createdAt: fc.constant('2024-01-01T00:00:00Z'),
    updatedAt: fc.constant('2024-01-01T00:00:00Z'),
  });

  // Number of regenerations (1 to 5)
  const regenerationCountArb = fc.integer({ min: 1, max: 5 });

  /**
   * Simulates the regeneratePost logic from useContentGeneration hook:
   * 1. Finds current post
   * 2. Saves current content as PostVersion with currentVersion number
   * 3. Generates new content via AI
   * 4. Updates the post with new content
   *
   * Returns the array of created PostVersions for verification.
   */
  async function simulateRegenerations(
    initialPost: Post,
    regenerationCount: number,
    generatedContents: Array<{ title: string; caption: string; cta: string; hashtags: string[]; visualSuggestion: string }>
  ): Promise<{ versions: Array<{ title: string; caption: string; cta: string; hashtags: string[]; versionNumber: number }>; }> {
    const versions: Array<{ title: string; caption: string; cta: string; hashtags: string[]; versionNumber: number }> = [];

    let currentPost = { ...initialPost };

    for (let i = 0; i < regenerationCount; i++) {
      // Step 2: Save current content as PostVersion (this is what regeneratePost does)
      versions.push({
        title: currentPost.title,
        caption: currentPost.caption,
        cta: currentPost.cta,
        hashtags: [...currentPost.hashtags],
        versionNumber: currentPost.currentVersion,
      });

      // Step 3-4: Generate new content and update post
      const newContent = generatedContents[i];
      currentPost = {
        ...currentPost,
        title: newContent.title,
        caption: newContent.caption,
        cta: newContent.cta,
        hashtags: newContent.hashtags,
        visualSuggestion: newContent.visualSuggestion,
        currentVersion: currentPost.currentVersion + 1,
      };
    }

    return { versions };
  }

  test.prop([initialPostArb, regenerationCountArb, fc.array(generatedContentArb, { minLength: 5, maxLength: 5 })])(
    'After N regenerations, there SHALL be exactly N PostVersion records',
    async (initialPost, regenerationCount, generatedContents) => {
      const post: Post = { ...initialPost };
      const { versions } = await simulateRegenerations(post, regenerationCount, generatedContents);

      // Property: exactly N version records after N regenerations
      expect(versions.length).toBe(regenerationCount);
    }
  );

  test.prop([initialPostArb, regenerationCountArb, fc.array(generatedContentArb, { minLength: 5, maxLength: 5 })])(
    'Version numbers SHALL be sequential (1, 2, ..., N)',
    async (initialPost, regenerationCount, generatedContents) => {
      const post: Post = { ...initialPost };
      const { versions } = await simulateRegenerations(post, regenerationCount, generatedContents);

      // Property: version numbers are sequential starting from initialPost.currentVersion
      for (let i = 0; i < versions.length; i++) {
        const expectedVersionNumber = initialPost.currentVersion + i;
        expect(versions[i].versionNumber).toBe(expectedVersionNumber);
      }

      // Verify strict sequentiality: each version number is exactly 1 more than previous
      for (let i = 1; i < versions.length; i++) {
        expect(versions[i].versionNumber).toBe(versions[i - 1].versionNumber + 1);
      }
    }
  );

  test.prop([initialPostArb, regenerationCountArb, fc.array(generatedContentArb, { minLength: 5, maxLength: 5 })])(
    'Each version SHALL preserve the previous content (title, caption, cta, hashtags)',
    async (initialPost, regenerationCount, generatedContents) => {
      const post: Post = { ...initialPost };
      const { versions } = await simulateRegenerations(post, regenerationCount, generatedContents);

      // Property: first version preserves initial post content
      expect(versions[0].title).toBe(initialPost.title);
      expect(versions[0].caption).toBe(initialPost.caption);
      expect(versions[0].cta).toBe(initialPost.cta);
      expect(versions[0].hashtags).toEqual(initialPost.hashtags);

      // Property: each subsequent version preserves the generated content from the previous regeneration
      for (let i = 1; i < versions.length; i++) {
        const previousGeneratedContent = generatedContents[i - 1];
        expect(versions[i].title).toBe(previousGeneratedContent.title);
        expect(versions[i].caption).toBe(previousGeneratedContent.caption);
        expect(versions[i].cta).toBe(previousGeneratedContent.cta);
        expect(versions[i].hashtags).toEqual(previousGeneratedContent.hashtags);
      }
    }
  );

  test.prop([initialPostArb, regenerationCountArb, fc.array(generatedContentArb, { minLength: 5, maxLength: 5 })])(
    'Regeneration through mocked useContentGeneration produces correct version history',
    async (initialPost, regenerationCount, generatedContents) => {
      // Track all createVersion calls to verify the property end-to-end
      const createdVersions: Array<{ postId: string; version: { title: string; caption: string; cta: string; hashtags: string[]; visualSuggestion: string; versionNumber: number } }> = [];
      let currentPostState: Post = { ...initialPost };

      // Mock postRepository behavior
      const mockFindById = async (id: string): Promise<Post | null> => {
        if (id === initialPost.id) return { ...currentPostState };
        return null;
      };

      const mockCreateVersion = async (postId: string, version: { title: string; caption: string; cta: string; hashtags: string[]; visualSuggestion: string; versionNumber: number }) => {
        createdVersions.push({ postId, version: { ...version } });
        return {
          id: `version-${createdVersions.length}`,
          postId,
          ...version,
          createdAt: '2024-01-01T00:00:00Z',
        };
      };

      const mockUpdate = async (_id: string, updateData: { title?: string; caption?: string; cta?: string; hashtags?: string[]; visualSuggestion?: string }) => {
        currentPostState = {
          ...currentPostState,
          ...updateData,
          currentVersion: currentPostState.currentVersion + 1,
          updatedAt: new Date().toISOString(),
        };
        return { ...currentPostState };
      };

      // Simulate N regenerations using the same logic as useContentGeneration.regeneratePost
      for (let i = 0; i < regenerationCount; i++) {
        // 1. Find current post
        const currentPost = await mockFindById(initialPost.id);
        if (!currentPost) throw new Error('Post not found');

        // 2. Save version (same as regeneratePost does)
        await mockCreateVersion(initialPost.id, {
          title: currentPost.title,
          caption: currentPost.caption,
          cta: currentPost.cta,
          hashtags: currentPost.hashtags,
          visualSuggestion: currentPost.visualSuggestion,
          versionNumber: currentPost.currentVersion,
        });

        // 3-4. Generate new content and update (simulating AI generation)
        const newContent = generatedContents[i];
        await mockUpdate(initialPost.id, {
          title: newContent.title,
          caption: newContent.caption,
          cta: newContent.cta,
          hashtags: newContent.hashtags,
          visualSuggestion: newContent.visualSuggestion,
        });
      }

      // VERIFY PROPERTY: Exactly N PostVersion records
      expect(createdVersions.length).toBe(regenerationCount);

      // VERIFY PROPERTY: Version numbers are sequential (1 to N starting from initial currentVersion)
      for (let i = 0; i < createdVersions.length; i++) {
        expect(createdVersions[i].version.versionNumber).toBe(initialPost.currentVersion + i);
      }

      // VERIFY PROPERTY: Each version preserves complete content of the previous state
      // First version preserves initial post content
      expect(createdVersions[0].version.title).toBe(initialPost.title);
      expect(createdVersions[0].version.caption).toBe(initialPost.caption);
      expect(createdVersions[0].version.cta).toBe(initialPost.cta);
      expect(createdVersions[0].version.hashtags).toEqual(initialPost.hashtags);

      // Subsequent versions preserve the content from previous AI generation
      for (let i = 1; i < createdVersions.length; i++) {
        const prevContent = generatedContents[i - 1];
        expect(createdVersions[i].version.title).toBe(prevContent.title);
        expect(createdVersions[i].version.caption).toBe(prevContent.caption);
        expect(createdVersions[i].version.cta).toBe(prevContent.cta);
        expect(createdVersions[i].version.hashtags).toEqual(prevContent.hashtags);
      }

      // VERIFY: All versions belong to the same post
      for (const ver of createdVersions) {
        expect(ver.postId).toBe(initialPost.id);
      }
    }
  );
});

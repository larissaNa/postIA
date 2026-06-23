import { describe, expect } from 'vitest';
import { test } from '@fast-check/vitest';
import fc from 'fast-check';
import { editPostSchema, generatePostSchema } from '../../src/models/schemas/post.schema';

/**
 * Property 9: Validacao de geracao de post identifica campos obrigatorios ausentes
 *
 * Para qualquer solicitacao de geracao com qualquer combinacao de campos obrigatorios
 * (brand, plataforma, tipo de conteudo, topico) ausentes, a validacao SHALL identificar
 * cada campo ausente individualmente.
 *
 * **Validates: Requirements 5.8**
 */
describe('Property 9: Validacao de geracao de post identifica campos obrigatorios ausentes', () => {
  const validPlatforms = [
    'instagram',
    'tiktok',
    'linkedin',
    'facebook',
    'twitter',
  ] as const;
  const validContentTypes = [
    'educativo',
    'venda',
    'storytelling',
    'autoridade',
    'engajamento',
  ] as const;

  const requiredFields = ['brandId', 'platform', 'contentType', 'topic'] as const;

  const validUuid = fc.uuid({ version: 4 });
  const validPlatform = fc.constantFrom(...validPlatforms);
  const validContentType = fc.constantFrom(...validContentTypes);
  const validTopic = fc.string({ minLength: 1, maxLength: 500, unit: 'grapheme-ascii' });
  const fieldsToOmitArb = fc.subarray([...requiredFields], { minLength: 1 });

  test.prop([fieldsToOmitArb, validUuid, validPlatform, validContentType, validTopic])(
    'SHALL rejeitar e identificar cada campo ausente individualmente',
    (omittedFields, uuid, platform, contentType, topic) => {
      const input: Record<string, unknown> = {};
      if (!omittedFields.includes('brandId')) input.brandId = uuid;
      if (!omittedFields.includes('platform')) input.platform = platform;
      if (!omittedFields.includes('contentType')) input.contentType = contentType;
      if (!omittedFields.includes('topic')) input.topic = topic;

      const result = generatePostSchema.safeParse(input);
      expect(result.success).toBe(false);

      if (!result.success) {
        const errorPaths = result.error.issues.map((issue) => issue.path.join('.'));
        for (const field of omittedFields) {
          expect(errorPaths).toContain(field);
        }
      }
    }
  );

  test.prop([validUuid, validPlatform, validContentType, validTopic])(
    'SHALL aceitar solicitacao valida com todos os campos obrigatorios preenchidos',
    (uuid, platform, contentType, topic) => {
      const result = generatePostSchema.safeParse({
        brandId: uuid,
        platform,
        contentType,
        topic,
      });
      expect(result.success).toBe(true);
    }
  );

  test.prop([fieldsToOmitArb, validUuid, validPlatform, validContentType, validTopic])(
    'SHALL NOT reportar erros para campos que estao presentes e validos',
    (omittedFields, uuid, platform, contentType, topic) => {
      const input: Record<string, unknown> = {};
      if (!omittedFields.includes('brandId')) input.brandId = uuid;
      if (!omittedFields.includes('platform')) input.platform = platform;
      if (!omittedFields.includes('contentType')) input.contentType = contentType;
      if (!omittedFields.includes('topic')) input.topic = topic;

      const result = generatePostSchema.safeParse(input);
      expect(result.success).toBe(false);

      if (!result.success) {
        const errorPaths = result.error.issues.map((issue) => issue.path.join('.'));
        const presentFields = (['brandId', 'platform', 'contentType', 'topic'] as const).filter(
          (f) => !omittedFields.includes(f)
        );
        for (const field of presentFields) {
          expect(errorPaths).not.toContain(field);
        }
      }
    }
  );
});

/**
 * Property 8: Validacao de conteudo de post aplica constraints de campos
 *
 * Para qualquer conteudo de post gerado, a validacao SHALL aceitar se e somente se
 * titulo <= 100 caracteres, legenda <= 2200 caracteres, CTA <= 150 caracteres,
 * hashtags entre 5 e 30 itens, e sugestao visual <= 500 caracteres.
 *
 * **Validates: Requirements 5.1**
 */
describe('Property 8: Validacao de conteudo de post aplica constraints de campos', () => {
  const validTitle = fc.string({ minLength: 1, maxLength: 100, unit: 'grapheme-ascii' });
  const validCaption = fc.string({ minLength: 1, maxLength: 2200, unit: 'grapheme-ascii' });
  const validCta = fc.string({ minLength: 0, maxLength: 150, unit: 'grapheme-ascii' });
  const validHashtags = fc.array(fc.string({ minLength: 1, unit: 'grapheme-ascii' }), { minLength: 5, maxLength: 30 });
  const validVisualSuggestion = fc.string({ minLength: 0, maxLength: 500, unit: 'grapheme-ascii' });

  test.prop([validTitle, validCaption])(
    'SHALL aceitar quando titulo e legenda sao validos com campos opcionais ausentes',
    (title, caption) => {
      const result = editPostSchema.safeParse({ title, caption });
      expect(result.success).toBe(true);
    }
  );

  test.prop([validTitle, validCaption, validCta, validHashtags, validVisualSuggestion])(
    'SHALL aceitar quando todos os campos respeitam os constraints',
    (title, caption, cta, hashtags, visualSuggestion) => {
      const result = editPostSchema.safeParse({ title, caption, cta, hashtags, visualSuggestion });
      expect(result.success).toBe(true);
    }
  );

  test.prop([fc.string({ minLength: 101, maxLength: 300, unit: 'grapheme-ascii' }), validCaption])(
    'SHALL rejeitar quando titulo excede 100 caracteres',
    (title, caption) => {
      const result = editPostSchema.safeParse({ title, caption });
      expect(result.success).toBe(false);
    }
  );

  test.prop([validTitle, fc.string({ minLength: 2201, maxLength: 3000, unit: 'grapheme-ascii' })])(
    'SHALL rejeitar quando legenda excede 2200 caracteres',
    (title, caption) => {
      const result = editPostSchema.safeParse({ title, caption });
      expect(result.success).toBe(false);
    }
  );

  test.prop([validTitle, validCaption, fc.string({ minLength: 151, maxLength: 300, unit: 'grapheme-ascii' })])(
    'SHALL rejeitar quando CTA excede 150 caracteres',
    (title, caption, cta) => {
      const result = editPostSchema.safeParse({ title, caption, cta });
      expect(result.success).toBe(false);
    }
  );

  test.prop([validTitle, validCaption, fc.array(fc.string({ minLength: 1, unit: 'grapheme-ascii' }), { minLength: 1, maxLength: 4 })])(
    'SHALL rejeitar quando hashtags tem menos de 5 itens',
    (title, caption, hashtags) => {
      const result = editPostSchema.safeParse({ title, caption, hashtags });
      expect(result.success).toBe(false);
    }
  );

  test.prop([validTitle, validCaption, fc.array(fc.string({ minLength: 1, unit: 'grapheme-ascii' }), { minLength: 31, maxLength: 40 })])(
    'SHALL rejeitar quando hashtags tem mais de 30 itens',
    (title, caption, hashtags) => {
      const result = editPostSchema.safeParse({ title, caption, hashtags });
      expect(result.success).toBe(false);
    }
  );

  test.prop([validTitle, validCaption, fc.string({ minLength: 501, maxLength: 800, unit: 'grapheme-ascii' })])(
    'SHALL rejeitar quando sugestao visual excede 500 caracteres',
    (title, caption, visualSuggestion) => {
      const result = editPostSchema.safeParse({ title, caption, visualSuggestion });
      expect(result.success).toBe(false);
    }
  );

  test.prop([validCaption])(
    'SHALL rejeitar quando titulo esta vazio (string vazia)',
    (caption) => {
      const result = editPostSchema.safeParse({ title: '', caption });
      expect(result.success).toBe(false);
    }
  );

  test.prop([validTitle])(
    'SHALL rejeitar quando legenda esta vazia (string vazia)',
    (title) => {
      const result = editPostSchema.safeParse({ title, caption: '' });
      expect(result.success).toBe(false);
    }
  );
});

import { describe, it, expect } from 'vitest';
import { parseCommaSeparatedTerms, validateForbiddenTerms } from './forbidden-terms-validator';

describe('parseCommaSeparatedTerms', () => {
  it('should split comma-separated terms and trim whitespace', () => {
    const result = parseCommaSeparatedTerms('grátis, barato, promoção');
    expect(result).toEqual(['grátis', 'barato', 'promoção']);
  });

  it('should filter out empty strings after trimming', () => {
    const result = parseCommaSeparatedTerms('grátis, , , barato');
    expect(result).toEqual(['grátis', 'barato']);
  });

  it('should filter out terms shorter than 2 characters', () => {
    const result = parseCommaSeparatedTerms('a, ok, bom, x');
    expect(result).toEqual(['ok', 'bom']);
  });

  it('should filter out terms longer than 100 characters', () => {
    const longTerm = 'a'.repeat(101);
    const result = parseCommaSeparatedTerms(`válido, ${longTerm}, ok`);
    expect(result).toEqual(['válido', 'ok']);
  });

  it('should accept terms with exactly 2 characters', () => {
    const result = parseCommaSeparatedTerms('ab, cd');
    expect(result).toEqual(['ab', 'cd']);
  });

  it('should accept terms with exactly 100 characters', () => {
    const term100 = 'a'.repeat(100);
    const result = parseCommaSeparatedTerms(term100);
    expect(result).toEqual([term100]);
  });

  it('should return empty array for empty string', () => {
    const result = parseCommaSeparatedTerms('');
    expect(result).toEqual([]);
  });

  it('should return empty array for string with only commas and whitespace', () => {
    const result = parseCommaSeparatedTerms(', , , ');
    expect(result).toEqual([]);
  });

  it('should handle single term without commas', () => {
    const result = parseCommaSeparatedTerms('promoção');
    expect(result).toEqual(['promoção']);
  });

  it('should handle extra whitespace around terms', () => {
    const result = parseCommaSeparatedTerms('  grátis  ,  barato  ');
    expect(result).toEqual(['grátis', 'barato']);
  });
});

describe('validateForbiddenTerms', () => {
  it('should return isValid true when no forbidden terms are found', () => {
    const result = validateForbiddenTerms(
      'Este é um conteúdo premium para sua marca',
      'grátis, barato, promoção'
    );
    expect(result.isValid).toBe(true);
    expect(result.foundTerms).toEqual([]);
  });

  it('should return isValid false when forbidden terms are found', () => {
    const result = validateForbiddenTerms(
      'Aproveite nossa promoção exclusiva!',
      'grátis, barato, promoção'
    );
    expect(result.isValid).toBe(false);
    expect(result.foundTerms).toEqual(['promoção']);
  });

  it('should detect multiple forbidden terms', () => {
    const result = validateForbiddenTerms(
      'Conteúdo grátis e barato para todos',
      'grátis, barato, promoção'
    );
    expect(result.isValid).toBe(false);
    expect(result.foundTerms).toContain('grátis');
    expect(result.foundTerms).toContain('barato');
    expect(result.foundTerms).toHaveLength(2);
  });

  it('should perform case-insensitive matching', () => {
    const result = validateForbiddenTerms(
      'Aproveite a PROMOÇÃO exclusiva!',
      'promoção'
    );
    expect(result.isValid).toBe(false);
    expect(result.foundTerms).toEqual(['promoção']);
  });

  it('should match terms as substrings', () => {
    const result = validateForbiddenTerms(
      'Desconto promocional disponível',
      'promocional'
    );
    expect(result.isValid).toBe(false);
    expect(result.foundTerms).toEqual(['promocional']);
  });

  it('should return isValid true for empty forbidden terms string', () => {
    const result = validateForbiddenTerms('Qualquer conteúdo aqui', '');
    expect(result.isValid).toBe(true);
    expect(result.foundTerms).toEqual([]);
  });

  it('should return isValid true for empty content', () => {
    const result = validateForbiddenTerms('', 'grátis, barato');
    expect(result.isValid).toBe(true);
    expect(result.foundTerms).toEqual([]);
  });

  it('should ignore terms that are too short (less than 2 chars) in the forbidden list', () => {
    const result = validateForbiddenTerms('Texto com a letra a', 'a, grátis');
    // 'a' is filtered out (< 2 chars), only 'grátis' is checked
    expect(result.isValid).toBe(true);
    expect(result.foundTerms).toEqual([]);
  });

  it('should handle forbidden terms with only invalid entries', () => {
    const result = validateForbiddenTerms('Qualquer conteúdo', 'a, b, , ');
    expect(result.isValid).toBe(true);
    expect(result.foundTerms).toEqual([]);
  });
});

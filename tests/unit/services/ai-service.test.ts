import { describe, it, expect, vi } from 'vitest';
import { withRetry, DEFAULT_RETRY_CONFIG } from '../../../src/services/ai/retry-strategy';
import { buildPostPrompt, buildContentPlanPrompt } from '../../../src/services/ai/prompt-builder';
import type { Brand, Platform, ContentType } from '../../../src/models/types';

// ============================================================
// Testes: retry-strategy.ts
// ============================================================
describe('withRetry', () => {
  it('deve retornar resultado na primeira tentativa quando operação sucede', async () => {
    const operation = vi.fn().mockResolvedValue('success');

    const result = await withRetry(operation, DEFAULT_RETRY_CONFIG);

    expect(result).toBe('success');
    expect(operation).toHaveBeenCalledTimes(1);
  });

  it('deve fazer retry após falha e retornar resultado na segunda tentativa', async () => {
    const operation = vi.fn()
      .mockRejectedValueOnce(new Error('fail 1'))
      .mockResolvedValueOnce('success');

    const config = { maxAttempts: 3, timeoutMs: 60000, backoffMs: [0, 0, 0] };
    const result = await withRetry(operation, config);

    expect(result).toBe('success');
    expect(operation).toHaveBeenCalledTimes(2);
  });

  it('deve lançar erro após esgotar todas as tentativas', async () => {
    vi.useRealTimers();

    const operation = vi.fn()
      .mockRejectedValue(new Error('persistent failure'));

    const config = { maxAttempts: 3, timeoutMs: 60000, backoffMs: [0, 0, 0] };

    await expect(withRetry(operation, config)).rejects.toThrow('persistent failure');
    expect(operation).toHaveBeenCalledTimes(3);
  });

  it('deve respeitar o timeout por tentativa', async () => {
    vi.useRealTimers();

    const neverResolves = () => new Promise<string>(() => {});
    const operation = vi.fn().mockImplementation(neverResolves);

    const config = { maxAttempts: 1, timeoutMs: 50, backoffMs: [0] };

    await expect(withRetry(operation, config)).rejects.toThrow(/Timeout/);
  });

  it('deve chamar onAttempt callback com o número da tentativa', async () => {
    vi.useRealTimers();

    const operation = vi.fn()
      .mockRejectedValueOnce(new Error('fail'))
      .mockResolvedValueOnce('ok');

    const onAttempt = vi.fn();
    const config = { maxAttempts: 3, timeoutMs: 60000, backoffMs: [0, 0, 0] };

    await withRetry(operation, config, onAttempt);

    expect(onAttempt).toHaveBeenCalledWith(1);
    expect(onAttempt).toHaveBeenCalledWith(2);
  });

  it('deve usar backoff exponencial correto: 1s, 2s, 4s', () => {
    // Verifica que a configuração default usa os valores corretos de backoff
    expect(DEFAULT_RETRY_CONFIG.backoffMs).toEqual([1000, 2000, 4000]);
    expect(DEFAULT_RETRY_CONFIG.maxAttempts).toBe(3);
    expect(DEFAULT_RETRY_CONFIG.timeoutMs).toBe(60000);
  });
});

// ============================================================
// Testes: prompt-builder.ts
// ============================================================
describe('buildPostPrompt', () => {
  const mockBrand: Brand = {
    id: 'brand-1',
    userId: 'user-1',
    name: 'TechBrand',
    niche: 'Tecnologia',
    targetAudience: 'Desenvolvedores e entusiastas de tecnologia',
    toneOfVoice: 'Informal e técnico',
    marketingGoals: 'Aumentar engajamento e atrair novos seguidores',
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
  };

  it('deve incluir todos os campos da marca no prompt', () => {
    const result = buildPostPrompt({
      brand: mockBrand,
      platform: 'instagram' as Platform,
      contentType: 'educativo' as ContentType,
      topic: 'React hooks',
      template: 'Template de educativo',
    });

    expect(result).toContain('TechBrand');
    expect(result).toContain('Tecnologia');
    expect(result).toContain('Desenvolvedores e entusiastas de tecnologia');
    expect(result).toContain('Informal e técnico');
    expect(result).toContain('Aumentar engajamento e atrair novos seguidores');
  });

  it('deve incluir parâmetros de geração no prompt', () => {
    const result = buildPostPrompt({
      brand: mockBrand,
      platform: 'linkedin' as Platform,
      contentType: 'autoridade' as ContentType,
      topic: 'Liderança técnica',
      template: 'Template autoridade',
    });

    expect(result).toContain('linkedin');
    expect(result).toContain('autoridade');
    expect(result).toContain('Liderança técnica');
  });

  it('deve incluir o template fornecido no prompt', () => {
    const template = 'Meu template customizado para venda';
    const result = buildPostPrompt({
      brand: mockBrand,
      platform: 'instagram' as Platform,
      contentType: 'venda' as ContentType,
      topic: 'Promoção',
      template,
    });

    expect(result).toContain(template);
  });

  it('deve incluir instruções de formato JSON no prompt', () => {
    const result = buildPostPrompt({
      brand: mockBrand,
      platform: 'instagram' as Platform,
      contentType: 'educativo' as ContentType,
      topic: 'Teste',
      template: 'Template',
    });

    expect(result).toContain('"title"');
    expect(result).toContain('"caption"');
    expect(result).toContain('"cta"');
    expect(result).toContain('"hashtags"');
    expect(result).toContain('"visualSuggestion"');
  });
});

describe('buildContentPlanPrompt', () => {
  const mockBrand: Brand = {
    id: 'brand-2',
    userId: 'user-2',
    name: 'FoodBrand',
    niche: 'Alimentação Saudável',
    targetAudience: 'Pessoas que buscam uma vida mais saudável',
    toneOfVoice: 'Inspirador e educativo',
    marketingGoals: 'Aumentar vendas e construir comunidade',
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
  };

  it('deve incluir todos os campos da marca no prompt de planejamento', () => {
    const result = buildContentPlanPrompt({
      brand: mockBrand,
      objective: 'Lançar produto novo',
      periodDays: 30,
    });

    expect(result).toContain('FoodBrand');
    expect(result).toContain('Alimentação Saudável');
    expect(result).toContain('Pessoas que buscam uma vida mais saudável');
    expect(result).toContain('Inspirador e educativo');
    expect(result).toContain('Aumentar vendas e construir comunidade');
  });

  it('deve definir "7 ideias" para período de 7 dias', () => {
    const result = buildContentPlanPrompt({
      brand: mockBrand,
      objective: 'Engajamento',
      periodDays: 7,
    });

    expect(result).toContain('7 ideias');
  });

  it('deve definir "10 a 15 ideias" para período de 15 dias', () => {
    const result = buildContentPlanPrompt({
      brand: mockBrand,
      objective: 'Engajamento',
      periodDays: 15,
    });

    expect(result).toContain('10 a 15 ideias');
  });

  it('deve definir "15 a 30 ideias" para período de 30 dias', () => {
    const result = buildContentPlanPrompt({
      brand: mockBrand,
      objective: 'Engajamento',
      periodDays: 30,
    });

    expect(result).toContain('15 a 30 ideias');
  });

  it('deve incluir objetivo e período no prompt', () => {
    const result = buildContentPlanPrompt({
      brand: mockBrand,
      objective: 'Lançar nova coleção',
      periodDays: 15,
    });

    expect(result).toContain('Lançar nova coleção');
    expect(result).toContain('15 dias');
  });

  it('deve incluir instruções de formato JSON para plano', () => {
    const result = buildContentPlanPrompt({
      brand: mockBrand,
      objective: 'Teste',
      periodDays: 7,
    });

    expect(result).toContain('"ideas"');
    expect(result).toContain('"suggestedFrequency"');
    expect(result).toContain('"category"');
    expect(result).toContain('"suggestedDay"');
  });
});

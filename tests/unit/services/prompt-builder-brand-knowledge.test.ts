import { describe, it, expect } from 'vitest';
import { buildPostPrompt, buildContentPlanPrompt, buildFullBrandContext } from '../../../src/services/ai/prompt-builder';
import type { Brand, BrandKnowledge } from '../../../src/models/types';

const mockBrand: Brand = {
  id: 'brand-1',
  userId: 'user-1',
  name: 'TechStore',
  niche: 'Tecnologia',
  targetAudience: 'Desenvolvedores 25-40',
  toneOfVoice: 'Técnico e acessível',
  marketingGoals: 'Gerar leads qualificados',
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-01T00:00:00Z',
};

const mockBrandKnowledge: BrandKnowledge = {
  id: 'bk-1',
  brandId: 'brand-1',
  description: 'Loja de tecnologia focada em desenvolvedores e profissionais de TI',
  differentials: 'Atendimento técnico especializado, curadoria de produtos',
  products: 'Notebooks, periféricos, acessórios para programadores',
  services: 'Consultoria técnica, suporte pós-venda, treinamentos',
  faq: 'Qual prazo de entrega? 2 dias úteis. Tem garantia estendida? Sim, 3 anos.',
  competitors: 'TechMart, DevShop, CodeGear',
  brandPersonality: 'Nerdy, confiável, inovadora, community-driven',
  forbiddenTerms: 'barato, grátis, promoção imperdível, oferta relâmpago',
  preferredTerms: 'custo-benefício, investimento, solução profissional, performance',
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-01T00:00:00Z',
};

describe('buildFullBrandContext', () => {
  it('deve retornar apenas contexto básico quando brandKnowledge é undefined', () => {
    const result = buildFullBrandContext(mockBrand);

    expect(result).toContain('Nome da Marca: TechStore');
    expect(result).toContain('Nicho: Tecnologia');
    expect(result).toContain('Público-Alvo: Desenvolvedores 25-40');
    expect(result).toContain('Tom de Voz: Técnico e acessível');
    expect(result).toContain('Objetivos de Marketing: Gerar leads qualificados');
    expect(result).not.toContain('CONHECIMENTO PROFUNDO DA MARCA');
    expect(result).not.toContain('RESTRIÇÕES DE TERMINOLOGIA');
  });

  it('deve retornar apenas contexto básico quando brandKnowledge é null', () => {
    const result = buildFullBrandContext(mockBrand, null);

    expect(result).toContain('Nome da Marca: TechStore');
    expect(result).not.toContain('CONHECIMENTO PROFUNDO DA MARCA');
    expect(result).not.toContain('RESTRIÇÕES DE TERMINOLOGIA');
  });

  it('deve incluir todos os 9 campos de BrandKnowledge quando disponível', () => {
    const result = buildFullBrandContext(mockBrand, mockBrandKnowledge);

    // Contexto básico
    expect(result).toContain('Nome da Marca: TechStore');
    expect(result).toContain('Nicho: Tecnologia');
    expect(result).toContain('Público-Alvo: Desenvolvedores 25-40');
    expect(result).toContain('Tom de Voz: Técnico e acessível');
    expect(result).toContain('Objetivos de Marketing: Gerar leads qualificados');

    // Seção de conhecimento profundo
    expect(result).toContain('CONHECIMENTO PROFUNDO DA MARCA');
    expect(result).toContain('Descrição da Marca: Loja de tecnologia focada em desenvolvedores e profissionais de TI');
    expect(result).toContain('Diferenciais: Atendimento técnico especializado, curadoria de produtos');
    expect(result).toContain('Produtos: Notebooks, periféricos, acessórios para programadores');
    expect(result).toContain('Serviços: Consultoria técnica, suporte pós-venda, treinamentos');
    expect(result).toContain('FAQ: Qual prazo de entrega? 2 dias úteis. Tem garantia estendida? Sim, 3 anos.');
    expect(result).toContain('Concorrentes: TechMart, DevShop, CodeGear');
    expect(result).toContain('Personalidade da Marca: Nerdy, confiável, inovadora, community-driven');

    // Termos proibidos e preferidos
    expect(result).toContain('RESTRIÇÕES DE TERMINOLOGIA');
    expect(result).toContain('NUNCA use os seguintes termos: barato, grátis, promoção imperdível, oferta relâmpago');
    expect(result).toContain('Priorize o uso dos seguintes termos quando contextualmente aplicável: custo-benefício, investimento, solução profissional, performance');
  });

  it('deve tratar forbiddenTerms vazio corretamente', () => {
    const knowledge: BrandKnowledge = {
      ...mockBrandKnowledge,
      forbiddenTerms: '',
    };

    const result = buildFullBrandContext(mockBrand, knowledge);

    expect(result).not.toContain('NUNCA use os seguintes termos');
    expect(result).toContain('Priorize o uso dos seguintes termos');
  });

  it('deve tratar preferredTerms vazio corretamente', () => {
    const knowledge: BrandKnowledge = {
      ...mockBrandKnowledge,
      preferredTerms: '',
    };

    const result = buildFullBrandContext(mockBrand, knowledge);

    expect(result).toContain('NUNCA use os seguintes termos');
    expect(result).not.toContain('Priorize o uso dos seguintes termos');
  });

  it('deve omitir seção RESTRIÇÕES DE TERMINOLOGIA quando ambos os campos de termos são vazios', () => {
    const knowledge: BrandKnowledge = {
      ...mockBrandKnowledge,
      forbiddenTerms: '',
      preferredTerms: '',
    };

    const result = buildFullBrandContext(mockBrand, knowledge);

    expect(result).toContain('CONHECIMENTO PROFUNDO DA MARCA');
    expect(result).not.toContain('RESTRIÇÕES DE TERMINOLOGIA');
  });

  it('deve fazer trim de espaços nos termos separados por vírgula', () => {
    const knowledge: BrandKnowledge = {
      ...mockBrandKnowledge,
      forbiddenTerms: ' barato , grátis ,  promoção ',
      preferredTerms: ' qualidade ,  investimento , performance ',
    };

    const result = buildFullBrandContext(mockBrand, knowledge);

    expect(result).toContain('NUNCA use os seguintes termos: barato, grátis, promoção');
    expect(result).toContain('Priorize o uso dos seguintes termos quando contextualmente aplicável: qualidade, investimento, performance');
  });

  it('deve ignorar termos vazios após split por vírgula', () => {
    const knowledge: BrandKnowledge = {
      ...mockBrandKnowledge,
      forbiddenTerms: 'barato,,grátis, ,promoção',
      preferredTerms: ',investimento,,performance,',
    };

    const result = buildFullBrandContext(mockBrand, knowledge);

    expect(result).toContain('NUNCA use os seguintes termos: barato, grátis, promoção');
    expect(result).toContain('Priorize o uso dos seguintes termos quando contextualmente aplicável: investimento, performance');
  });
});

describe('buildPostPrompt com BrandKnowledge', () => {
  it('deve manter backward compatibility sem brandKnowledge', () => {
    const result = buildPostPrompt({
      brand: mockBrand,
      platform: 'instagram',
      contentType: 'educativo',
      topic: 'TypeScript avançado',
      template: 'Template de educação',
    });

    expect(result).toContain('Nome da Marca: TechStore');
    expect(result).toContain('Plataforma: instagram');
    expect(result).not.toContain('CONHECIMENTO PROFUNDO DA MARCA');
  });

  it('deve incluir BrandKnowledge no prompt quando fornecido', () => {
    const result = buildPostPrompt({
      brand: mockBrand,
      platform: 'instagram',
      contentType: 'educativo',
      topic: 'TypeScript avançado',
      template: 'Template de educação',
      brandKnowledge: mockBrandKnowledge,
    });

    expect(result).toContain('CONHECIMENTO PROFUNDO DA MARCA');
    expect(result).toContain('Descrição da Marca:');
    expect(result).toContain('Diferenciais:');
    expect(result).toContain('NUNCA use os seguintes termos');
    expect(result).toContain('Priorize o uso dos seguintes termos');
    expect(result).toContain('Plataforma: instagram');
    expect(result).toContain('Tópico: TypeScript avançado');
  });
});

describe('buildContentPlanPrompt com BrandKnowledge', () => {
  it('deve manter backward compatibility sem brandKnowledge', () => {
    const result = buildContentPlanPrompt({
      brand: mockBrand,
      objective: 'Lançar produto novo',
      periodDays: 30,
    });

    expect(result).toContain('Nome da Marca: TechStore');
    expect(result).toContain('Objetivo: Lançar produto novo');
    expect(result).not.toContain('CONHECIMENTO PROFUNDO DA MARCA');
  });

  it('deve incluir BrandKnowledge no prompt quando fornecido', () => {
    const result = buildContentPlanPrompt({
      brand: mockBrand,
      objective: 'Aumentar engajamento',
      periodDays: 15,
      brandKnowledge: mockBrandKnowledge,
    });

    expect(result).toContain('CONHECIMENTO PROFUNDO DA MARCA');
    expect(result).toContain('Descrição da Marca:');
    expect(result).toContain('RESTRIÇÕES DE TERMINOLOGIA');
    expect(result).toContain('Objetivo: Aumentar engajamento');
    expect(result).toContain('10 a 15 ideias');
  });
});

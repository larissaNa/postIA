import type { Brand, BrandKnowledge, ContentType, Platform, PlanPeriod } from '../../models/types';

export interface PostPromptParams {
  brand: Brand;
  platform: Platform;
  contentType: ContentType;
  topic: string;
  template: string;
  brandKnowledge?: BrandKnowledge | null;
}

export interface ContentPlanPromptParams {
  brand: Brand;
  objective: string;
  periodDays: PlanPeriod;
  brandKnowledge?: BrandKnowledge | null;
}

/**
 * Constrói o contexto da marca para inclusão em prompts de IA.
 * Inclui TODOS os campos obrigatórios: nome, nicho, público-alvo, tom de voz e objetivos.
 */
function buildBrandContext(brand: Brand): string {
  return [
    `Nome da Marca: ${brand.name}`,
    `Nicho: ${brand.niche}`,
    `Público-Alvo: ${brand.targetAudience}`,
    `Tom de Voz: ${brand.toneOfVoice}`,
    `Objetivos de Marketing: ${brand.marketingGoals}`,
  ].join('\n');
}

/**
 * Constrói o contexto expandido de Brand Knowledge para inclusão em prompts.
 * Incorpora os 9 campos: descrição, diferenciais, produtos, serviços, FAQ,
 * concorrentes, personalidade da marca, termos proibidos e termos preferidos.
 */
function buildBrandKnowledgeContext(knowledge: BrandKnowledge): string {
  const sections: string[] = [
    `Descrição da Marca: ${knowledge.description}`,
    `Diferenciais: ${knowledge.differentials}`,
    `Produtos: ${knowledge.products}`,
    `Serviços: ${knowledge.services}`,
    `FAQ: ${knowledge.faq}`,
    `Concorrentes: ${knowledge.competitors}`,
    `Personalidade da Marca: ${knowledge.brandPersonality}`,
  ];

  return sections.join('\n');
}

/**
 * Constrói as instruções de termos proibidos e preferidos.
 * Termos são separados por vírgula no campo original.
 */
function buildTermsInstructions(knowledge: BrandKnowledge): string {
  const instructions: string[] = [];

  if (knowledge.forbiddenTerms && knowledge.forbiddenTerms.trim().length > 0) {
    const forbidden = knowledge.forbiddenTerms
      .split(',')
      .map(term => term.trim())
      .filter(term => term.length > 0);

    if (forbidden.length > 0) {
      instructions.push(`NUNCA use os seguintes termos: ${forbidden.join(', ')}`);
    }
  }

  if (knowledge.preferredTerms && knowledge.preferredTerms.trim().length > 0) {
    const preferred = knowledge.preferredTerms
      .split(',')
      .map(term => term.trim())
      .filter(term => term.length > 0);

    if (preferred.length > 0) {
      instructions.push(`Priorize o uso dos seguintes termos quando contextualmente aplicável: ${preferred.join(', ')}`);
    }
  }

  return instructions.join('\n');
}

/**
 * Constrói o bloco completo de contexto da marca incluindo Brand Knowledge quando disponível.
 * Mantém backward compatibility: se brandKnowledge for null/undefined, retorna apenas o contexto básico.
 */
export function buildFullBrandContext(brand: Brand, brandKnowledge?: BrandKnowledge | null): string {
  const basicContext = buildBrandContext(brand);

  if (!brandKnowledge) {
    return basicContext;
  }

  const knowledgeContext = buildBrandKnowledgeContext(brandKnowledge);
  const termsInstructions = buildTermsInstructions(brandKnowledge);

  const parts = [basicContext, '', 'CONHECIMENTO PROFUNDO DA MARCA:', knowledgeContext];

  if (termsInstructions.length > 0) {
    parts.push('', 'RESTRIÇÕES DE TERMINOLOGIA:', termsInstructions);
  }

  return parts.join('\n');
}

/**
 * Constrói o prompt completo para geração de post individual.
 * Combina o template do tipo de conteúdo com o contexto da marca.
 */
export function buildPostPrompt(params: PostPromptParams): string {
  const { brand, platform, contentType, topic, template, brandKnowledge } = params;

  const brandContext = buildFullBrandContext(brand, brandKnowledge);

  return `${template}

---
CONTEXTO DA MARCA:
${brandContext}

PARÂMETROS DA GERAÇÃO:
Plataforma: ${platform}
Tipo de Conteúdo: ${contentType}
Tópico: ${topic}

INSTRUÇÕES DE FORMATO:
Responda APENAS com um JSON válido no seguinte formato (sem markdown, sem texto adicional):
{
  "title": "título do post (máximo 100 caracteres)",
  "caption": "legenda completa do post (máximo 2200 caracteres)",
  "cta": "call-to-action (máximo 150 caracteres)",
  "hashtags": ["hashtag1", "hashtag2", "..."],
  "visualSuggestion": "descrição da sugestão visual (máximo 500 caracteres)"
}

REGRAS:
- O título deve ter no máximo 100 caracteres
- A legenda deve ter no máximo 2200 caracteres
- O CTA deve ter no máximo 150 caracteres
- Gere entre 5 e 30 hashtags relevantes
- A sugestão visual deve ter no máximo 500 caracteres
- Adapte o conteúdo para a plataforma ${platform}
- Use o tom de voz da marca: ${brand.toneOfVoice}`;
}

/**
 * Constrói o prompt completo para geração de plano de conteúdo.
 * Combina contexto da marca com parâmetros de planejamento.
 */
export function buildContentPlanPrompt(params: ContentPlanPromptParams): string {
  const { brand, objective, periodDays, brandKnowledge } = params;

  const brandContext = buildFullBrandContext(brand, brandKnowledge);

  // Determinar range de ideias conforme o período
  let ideasRange: string;
  if (periodDays === 7) {
    ideasRange = '7 ideias';
  } else if (periodDays === 15) {
    ideasRange = '10 a 15 ideias';
  } else {
    ideasRange = '15 a 30 ideias';
  }

  return `Você é um especialista em marketing digital e estratégia de conteúdo para redes sociais.
Gere um plano de conteúdo para a marca descrita abaixo.

---
CONTEXTO DA MARCA:
${brandContext}

PARÂMETROS DO PLANEJAMENTO:
Objetivo: ${objective}
Período: ${periodDays} dias
Quantidade de ideias: ${ideasRange}

INSTRUÇÕES DE FORMATO:
Responda APENAS com um JSON válido no seguinte formato (sem markdown, sem texto adicional):
{
  "ideas": [
    {
      "title": "título da ideia",
      "category": "educativo|venda|storytelling|autoridade|engajamento",
      "description": "descrição breve da ideia de conteúdo",
      "suggestedDay": 1
    }
  ],
  "suggestedFrequency": 3
}

REGRAS:
- Gere ${ideasRange} distribuídas proporcionalmente ao período de ${periodDays} dias
- Cada ideia deve ter uma das categorias: educativo, venda, storytelling, autoridade, engajamento
- O campo suggestedDay indica o dia sugerido dentro do período (1 a ${periodDays})
- O campo suggestedFrequency indica o número de posts por semana recomendado
- Distribua as ideias equilibradamente entre as categorias
- Considere o tom de voz da marca: ${brand.toneOfVoice}
- Alinhe as ideias ao objetivo: ${objective}`;
}

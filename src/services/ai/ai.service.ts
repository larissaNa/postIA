import { captureError } from '../../lib/sentry';
import { supabase } from '../../lib/supabase';
import type { IAIService } from '../../models/interfaces/ai-service.interface';
import type {
  Brand,
  BrandKnowledge,
  GeneratePostParams,
  GeneratedPostContent,
  GenerateContentPlanParams,
  GeneratedContentPlan,
  GenerateCarouselParams,
  GeneratedCarouselContent,
  GenerateStoryParams,
  GeneratedStoryContent,
  GenerateIdeaBankParams,
  GeneratedIdeaBankContent,
  GenerateSmartPlanningParams,
  GeneratedPlanningContent,
  RewritePostParams,
  PlatformV2,
  Post,
} from '../../models/types';
import { withRetry, DEFAULT_RETRY_CONFIG, IDEA_BANK_RETRY_CONFIG, PLANNING_RETRY_CONFIG } from './retry-strategy';
import { buildPostPrompt, buildContentPlanPrompt, buildFullBrandContext } from './prompt-builder';

const GEMINI_API_URL =   'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent';

/**
 * Implementação do serviço de IA usando Google Gemini API.
 *
 * - Usa retry com exponential backoff (1s, 2s, 4s), máx 3 tentativas, timeout 60s
 * - Integra com Sentry para captura de erros
 * - Constrói prompts com contexto completo da marca
 */
export class AIService implements IAIService {
  private getApiKey(): string {
    const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error('VITE_GEMINI_API_KEY não configurada');
    }
    return apiKey;
  }

  /**
   * Busca os dados da marca no Supabase pelo ID.
   */
  private async fetchBrand(brandId: string): Promise<Brand> {
    const { data, error } = await supabase
      .from('brands')
      .select()
      .eq('id', brandId)
      .single();

    if (error || !data) {
      throw new Error(`Marca não encontrada: ${brandId}`);
    }

    return {
      id: data.id as string,
      userId: data.user_id as string,
      name: data.name as string,
      niche: data.niche as string,
      targetAudience: data.target_audience as string,
      toneOfVoice: data.tone_of_voice as string,
      marketingGoals: data.marketing_goals as string,
      createdAt: data.created_at as string,
      updatedAt: data.updated_at as string,
    };
  }

  /**
   * Busca o template de prompt pelo tipo de conteúdo.
   */
  private async fetchPromptTemplate(contentType: string): Promise<string> {
    const { data, error } = await supabase
      .from('prompt_templates')
      .select('template_text')
      .eq('content_type', contentType)
      .eq('is_active', true)
      .single();

    if (error || !data) {
      // Fallback: template genérico se não encontrar no banco
      return `Você é um especialista em marketing digital e criação de conteúdo para redes sociais. Gere um post do tipo "${contentType}" para a marca descrita abaixo.`;
    }

    return data.template_text as string;
  }

  /**
   * Busca o Brand Knowledge associado a uma marca no Supabase.
   * Retorna null se não existir registro para a marca.
   */
  private async fetchBrandKnowledge(brandId: string): Promise<BrandKnowledge | null> {
    const { data, error } = await supabase
      .from('brand_knowledge')
      .select()
      .eq('brand_id', brandId)
      .single();

    if (error || !data) {
      return null;
    }

    return {
      id: data.id as string,
      brandId: data.brand_id as string,
      description: data.description as string,
      differentials: data.differentials as string,
      products: data.products as string,
      services: data.services as string,
      faq: data.faq as string,
      competitors: data.competitors as string,
      brandPersonality: data.brand_personality as string,
      forbiddenTerms: data.forbidden_terms as string,
      preferredTerms: data.preferred_terms as string,
      createdAt: data.created_at as string,
      updatedAt: data.updated_at as string,
    };
  }

  /**
   * Faz a chamada à API do Google Gemini.
   */
  private async callGeminiAPI(prompt: string): Promise<string> {
    const apiKey = this.getApiKey();

    const response = await fetch(`${GEMINI_API_URL}?key=${apiKey}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [{ text: prompt }],
          },
        ],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 4096,
        },
      }),
    });

    if (!response.ok) {
      const errorBody = await response.text();
      throw new Error(`Gemini API error (${response.status}): ${errorBody}`);
    }

    const data = await response.json();

    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) {
      throw new Error('Resposta vazia da Gemini API');
    }

    return text;
  }

  /**
   * Extrai JSON de uma resposta que pode conter markdown code blocks.
   */
  private parseJSONResponse<T>(text: string): T {
    // Remove possíveis code blocks markdown (```json ... ```)
    let cleaned = text.trim();
    if (cleaned.startsWith('```')) {
      cleaned = cleaned.replace(/^```(?:json)?\s*\n?/, '').replace(/\n?```\s*$/, '');
    }

    try {
      return JSON.parse(cleaned) as T;
    } catch {
      throw new Error(`Falha ao parsear resposta da IA: ${cleaned.substring(0, 200)}`);
    }
  }

  async generatePost(params: GeneratePostParams): Promise<GeneratedPostContent> {
    const { brandId, platform, contentType, topic } = params;

    try {
      const [brand, template] = await Promise.all([
        this.fetchBrand(brandId),
        this.fetchPromptTemplate(contentType),
      ]);

      const prompt = buildPostPrompt({
        brand,
        platform,
        contentType,
        topic,
        template,
      });

      const responseText = await withRetry(
        () => this.callGeminiAPI(prompt),
        DEFAULT_RETRY_CONFIG
      );

      const content = this.parseJSONResponse<GeneratedPostContent>(responseText);

      return content;
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));

      captureError(error, {
        operationType: 'ai.generatePost',
        brandId,
      });

      throw error;
    }
  }

  async generateContentPlan(params: GenerateContentPlanParams): Promise<GeneratedContentPlan> {
    const { brandId, objective, periodDays } = params;

    try {
      const brand = await this.fetchBrand(brandId);

      const prompt = buildContentPlanPrompt({
        brand,
        objective,
        periodDays,
      });

      const responseText = await withRetry(
        () => this.callGeminiAPI(prompt),
        DEFAULT_RETRY_CONFIG
      );

      const plan = this.parseJSONResponse<GeneratedContentPlan>(responseText);

      return plan;
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));

      captureError(error, {
        operationType: 'ai.generateContentPlan',
        brandId,
      });

      throw error;
    }
  }

  /**
   * Busca um post existente no Supabase pelo ID.
   */
  private async fetchPost(postId: string): Promise<Post> {
    const { data, error } = await supabase
      .from('posts')
      .select()
      .eq('id', postId)
      .single();

    if (error || !data) {
      throw new Error(`Post não encontrado: ${postId}`);
    }

    return {
      id: data.id as string,
      brandId: data.brand_id as string,
      userId: data.user_id as string,
      title: data.title as string,
      caption: data.caption as string,
      cta: data.cta as string,
      hashtags: data.hashtags as string[],
      visualSuggestion: data.visual_suggestion as string,
      platform: data.platform as Post['platform'],
      contentType: data.content_type as Post['contentType'],
      topic: data.topic as string,
      status: data.status as Post['status'],
      currentVersion: data.current_version as number,
      createdAt: data.created_at as string,
      updatedAt: data.updated_at as string,
    };
  }

  /**
   * Retorna regras específicas de formato por plataforma para reescrita de conteúdo.
   */
  private getPlatformRules(platform: PlatformV2): string {
    const rules: Record<PlatformV2, string> = {
      instagram: `REGRAS PARA INSTAGRAM:
- Tom visual e casual
- Legenda de no máximo 2200 caracteres
- Adicione hashtags relevantes (5 a 30)
- Inclua sugestão visual detalhada para o post
- Use linguagem acessível e emojis quando apropriado
- Foco em engajamento visual`,
      tiktok: `REGRAS PARA TIKTOK:
- Formato de roteiro de vídeo curto
- Legenda de no máximo 2200 caracteres
- Tom informal e dinâmico
- Inclua ganchos de abertura nos primeiros segundos
- CTA de engajamento (curtir, comentar, seguir)
- Linguagem jovem e tendências atuais`,
      linkedin: `REGRAS PARA LINKEDIN:
- Tom profissional e informativo
- Legenda de no máximo 3000 caracteres
- Estruture em parágrafos bem definidos
- Expanda argumentos com dados e contexto
- Use linguagem corporativa mas acessível
- Foco em valor profissional e insights`,
      facebook: `REGRAS PARA FACEBOOK:
- Tom conversacional
- Legenda entre 100 e 1000 caracteres
- Inclua perguntas de engajamento
- Formato adequado ao feed
- Linguagem acolhedora e inclusiva
- Estimule comentários e compartilhamentos`,
      twitter: `REGRAS PARA TWITTER/X:
- Máximo 280 caracteres por tweet
- Tom direto e conciso
- Uso estratégico de hashtags (2-3 no máximo)
- Possibilidade de thread (máximo 10 tweets)
- Linguagem impactante e objetiva
- Se necessário, divida em thread indicando (1/N)`,
      threads: `REGRAS PARA THREADS:
- Tom conversacional e autêntico
- Legenda entre 100 e 500 caracteres
- Linguagem de comunidade
- Tom pessoal e genuíno
- Foco em conexão e autenticidade
- Evite linguagem excessivamente comercial`,
    };

    return rules[platform];
  }

  /**
   * Constrói o prompt de reescrita com regras específicas da plataforma alvo.
   */
  private buildRewritePrompt(
    post: Post,
    targetPlatform: PlatformV2,
    brandContext: string
  ): string {
    const platformRules = this.getPlatformRules(targetPlatform);

    return `Você é um especialista em marketing digital e adaptação de conteúdo entre plataformas de redes sociais.
Reescreva o conteúdo abaixo para a plataforma ${targetPlatform}, adaptando tom, formato e estrutura.

---
CONTEÚDO ORIGINAL:
Plataforma de origem: ${post.platform}
Título: ${post.title}
Legenda: ${post.caption}
CTA: ${post.cta}
Hashtags: ${post.hashtags.join(', ')}
Sugestão Visual: ${post.visualSuggestion}
Tipo de Conteúdo: ${post.contentType}
Tópico: ${post.topic}

---
CONTEXTO DA MARCA:
${brandContext}

---
${platformRules}

---
INSTRUÇÕES DE FORMATO:
Responda APENAS com um JSON válido no seguinte formato (sem markdown, sem texto adicional):
{
  "title": "título do post adaptado (máximo 100 caracteres)",
  "caption": "legenda adaptada para ${targetPlatform}",
  "cta": "call-to-action adaptado (máximo 150 caracteres)",
  "hashtags": ["hashtag1", "hashtag2", "..."],
  "visualSuggestion": "sugestão visual adaptada (máximo 500 caracteres)"
}

REGRAS GERAIS:
- O título deve ter no máximo 100 caracteres
- O CTA deve ter no máximo 150 caracteres
- Gere entre 5 e 30 hashtags relevantes para ${targetPlatform}
- A sugestão visual deve ter no máximo 500 caracteres
- Mantenha a essência e mensagem do conteúdo original
- Adapte completamente o formato e tom para ${targetPlatform}`;
  }

  /**
   * Reescreve um post existente para uma plataforma alvo diferente.
   * Busca o post original, a marca e brand knowledge, aplica regras específicas da plataforma.
   * Usa retry com timeout de 60s.
   */
  async rewritePost(params: RewritePostParams): Promise<GeneratedPostContent> {
    const { postId, targetPlatform } = params;

    try {
      // Buscar o post original
      const post = await this.fetchPost(postId);

      // Buscar brand e brand knowledge em paralelo
      const [brand, brandKnowledge] = await Promise.all([
        this.fetchBrand(post.brandId),
        this.fetchBrandKnowledge(post.brandId),
      ]);

      // Construir contexto completo da marca
      const brandContext = buildFullBrandContext(brand, brandKnowledge);

      // Construir prompt de reescrita com regras da plataforma alvo
      const prompt = this.buildRewritePrompt(post, targetPlatform, brandContext);

      // Chamar a API com retry e timeout de 60s
      const responseText = await withRetry(
        () => this.callGeminiAPI(prompt),
        DEFAULT_RETRY_CONFIG
      );

      const content = this.parseJSONResponse<GeneratedPostContent>(responseText);

      return content;
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));

      captureError(error, {
        operationType: 'ai.rewritePost',
      });

      throw error;
    }
  }

  async generateCarousel(params: GenerateCarouselParams): Promise<GeneratedCarouselContent> {
    const { brandId, theme } = params;

    try {
      const [brand, brandKnowledge] = await Promise.all([
        this.fetchBrand(brandId),
        this.fetchBrandKnowledge(brandId),
      ]);

      const brandContext = buildFullBrandContext(brand, brandKnowledge);

      const prompt = `Você é um especialista em marketing digital e criação de carrosséis educativos para redes sociais.
Gere um carrossel de 5 slides com estrutura narrativa para o tema informado.

---
CONTEXTO DA MARCA:
${brandContext}

PARÂMETROS DA GERAÇÃO:
Tema: ${theme}

ESTRUTURA NARRATIVA DOS SLIDES:
- Slide 1 (Gancho): Captura a atenção do público com uma afirmação impactante ou pergunta provocativa
- Slide 2 (Problema): Contextualiza o problema ou dor que o público enfrenta
- Slide 3 (Erro Comum): Apresenta um erro frequente que o público comete relacionado ao tema
- Slide 4 (Solução): Oferece a resolução ou caminho proposto pela marca
- Slide 5 (CTA): Chamada para ação clara e direta

INSTRUÇÕES DE FORMATO:
Responda APENAS com um JSON válido no seguinte formato (sem markdown, sem texto adicional):
{
  "slides": [
    {
      "position": 1,
      "title": "título do slide (máximo 80 caracteres)",
      "body": "texto do corpo do slide (máximo 300 caracteres)"
    }
  ]
}

REGRAS:
- Gere exatamente 5 slides com posições de 1 a 5
- Cada título deve ter no máximo 80 caracteres
- Cada corpo deve ter no máximo 300 caracteres
- Siga a estrutura narrativa: Gancho → Problema → Erro Comum → Solução → CTA
- Use o tom de voz da marca: ${brand.toneOfVoice}
- Adapte o conteúdo ao público-alvo: ${brand.targetAudience}`;

      const responseText = await withRetry(
        () => this.callGeminiAPI(prompt),
        DEFAULT_RETRY_CONFIG
      );

      const content = this.parseJSONResponse<GeneratedCarouselContent>(responseText);

      // Validar estrutura de retorno
      if (!content.slides || !Array.isArray(content.slides) || content.slides.length !== 5) {
        throw new Error('Estrutura inválida: carrossel deve conter exatamente 5 slides');
      }

      for (const slide of content.slides) {
        if (slide.position < 1 || slide.position > 5) {
          throw new Error(`Posição inválida no slide: ${slide.position}. Deve ser entre 1 e 5.`);
        }
        if (!slide.title || slide.title.length > 80) {
          throw new Error(`Título do slide ${slide.position} inválido: deve ter entre 1 e 80 caracteres.`);
        }
        if (!slide.body || slide.body.length > 300) {
          throw new Error(`Corpo do slide ${slide.position} inválido: deve ter entre 1 e 300 caracteres.`);
        }
      }

      return content;
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));

      captureError(error, {
        operationType: 'ai.generateCarousel',
        brandId,
      });

      throw error;
    }
  }

  async generateStorySequence(params: GenerateStoryParams): Promise<GeneratedStoryContent> {
    const { brandId, theme, storyCount } = params;

    try {
      const [brand, brandKnowledge] = await Promise.all([
        this.fetchBrand(brandId),
        this.fetchBrandKnowledge(brandId),
      ]);

      const brandContext = buildFullBrandContext(brand, brandKnowledge);

      const prompt = `Você é um especialista em marketing digital e criação de conteúdo para stories de redes sociais.
Gere uma sequência de ${storyCount} stories interativos para a marca descrita abaixo.

---
CONTEXTO DA MARCA:
${brandContext}

TEMA DOS STORIES:
${theme}

INSTRUÇÕES DE FORMATO:
Responda APENAS com um JSON válido no seguinte formato (sem markdown, sem texto adicional):
{
  "stories": [
    {
      "position": 1,
      "text": "texto do story (máximo 280 caracteres)",
      "interaction": {
        "type": "poll",
        "question": "pergunta da enquete (máximo 140 caracteres)",
        "options": ["opção 1 (máx 25 chars)", "opção 2 (máx 25 chars)"]
      }
    },
    {
      "position": 2,
      "text": "texto do story (máximo 280 caracteres)",
      "interaction": {
        "type": "question",
        "question": "pergunta aberta (máximo 140 caracteres)"
      }
    },
    {
      "position": 3,
      "text": "texto do story (máximo 280 caracteres)",
      "interaction": {
        "type": "cta",
        "text": "texto da chamada para ação (máximo 140 caracteres)",
        "buttonLabel": "rótulo do botão (máximo 30 caracteres)"
      }
    }
  ]
}

REGRAS:
- Gere exatamente ${storyCount} stories com posições sequenciais de 1 a ${storyCount}
- Cada story deve ter um texto de no máximo 280 caracteres
- Distribua os tipos de interação entre os stories:
  * Inclua pelo menos 1 enquete (poll) com pergunta de máximo 140 caracteres e exatamente 2 opções de máximo 25 caracteres cada
  * Inclua pelo menos 1 caixa de perguntas (question) com pergunta de máximo 140 caracteres
  * Inclua pelo menos 1 CTA (cta) com texto de máximo 140 caracteres e buttonLabel de máximo 30 caracteres
- Os tipos de interação válidos são: "poll", "question", "cta"
- Use o tom de voz da marca: ${brand.toneOfVoice}
- Adapte o conteúdo ao público-alvo: ${brand.targetAudience}
- Crie uma narrativa coesa que engaje o público ao longo da sequência`;

      const responseText = await withRetry(
        () => this.callGeminiAPI(prompt),
        DEFAULT_RETRY_CONFIG
      );

      const content = this.parseJSONResponse<GeneratedStoryContent>(responseText);

      // Validar estrutura de retorno
      if (!content.stories || !Array.isArray(content.stories)) {
        throw new Error('Resposta inválida: campo "stories" ausente ou não é um array');
      }

      if (content.stories.length !== storyCount) {
        throw new Error(`Resposta inválida: esperados ${storyCount} stories, recebidos ${content.stories.length}`);
      }

      // Validar distribuição de tipos de interação
      const interactionTypes = content.stories.map(s => s.interaction?.type);
      const hasPoll = interactionTypes.includes('poll');
      const hasQuestion = interactionTypes.includes('question');
      const hasCta = interactionTypes.includes('cta');

      if (!hasPoll || !hasQuestion || !hasCta) {
        throw new Error('Resposta inválida: a sequência deve conter pelo menos 1 enquete, 1 pergunta e 1 CTA');
      }

      // Validar constraints individuais de cada story
      for (const story of content.stories) {
        if (!story.text || story.text.length > 280) {
          throw new Error(`Story ${story.position}: texto ausente ou excede 280 caracteres`);
        }

        if (!story.interaction || !story.interaction.type) {
          throw new Error(`Story ${story.position}: interação ausente`);
        }

        const interaction = story.interaction;

        if (interaction.type === 'poll') {
          if (!interaction.question || interaction.question.length > 140) {
            throw new Error(`Story ${story.position}: pergunta da enquete ausente ou excede 140 caracteres`);
          }
          if (!interaction.options || interaction.options.length !== 2) {
            throw new Error(`Story ${story.position}: enquete deve ter exatamente 2 opções`);
          }
          for (const option of interaction.options) {
            if (!option || option.length > 25) {
              throw new Error(`Story ${story.position}: opção de enquete ausente ou excede 25 caracteres`);
            }
          }
        } else if (interaction.type === 'question') {
          if (!interaction.question || interaction.question.length > 140) {
            throw new Error(`Story ${story.position}: pergunta ausente ou excede 140 caracteres`);
          }
        } else if (interaction.type === 'cta') {
          if (!interaction.text || interaction.text.length > 140) {
            throw new Error(`Story ${story.position}: texto do CTA ausente ou excede 140 caracteres`);
          }
          if (!interaction.buttonLabel || interaction.buttonLabel.length > 30) {
            throw new Error(`Story ${story.position}: rótulo do botão ausente ou excede 30 caracteres`);
          }
        } else {
          throw new Error(`Story ${story.position}: tipo de interação inválido "${(interaction as { type: string }).type}"`);
        }
      }

      return content;
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));

      captureError(error, {
        operationType: 'ai.generateStorySequence',
        brandId,
      });

      throw error;
    }
  }

  /**
   * Gera um banco de ideias de conteúdo com N ideias únicas (10-50).
   * Usa timeout de 90s devido à quantidade de ideias geradas.
   * Garante unicidade de combinações tema+abordagem e distribuição em pelo menos 3 categorias.
   * Retorna GeneratedIdeaBankContent com array de IdeaItem.
   *
   * Nota: a geração pode demorar mais que o normal devido à quantidade de ideias.
   */
  async generateIdeaBank(params: GenerateIdeaBankParams): Promise<GeneratedIdeaBankContent> {
    const { brandId, periodDays, quantity } = params;

    try {
      const [brand, brandKnowledge] = await Promise.all([
        this.fetchBrand(brandId),
        this.fetchBrandKnowledge(brandId),
      ]);

      const brandContext = buildFullBrandContext(brand, brandKnowledge);

      const prompt = `Você é um especialista em marketing digital e estratégia de conteúdo para redes sociais.
Gere um banco de ideias de conteúdo único e diversificado para a marca descrita abaixo.

---
CONTEXTO DA MARCA:
${brandContext}

PARÂMETROS DA GERAÇÃO:
Período de planejamento: ${periodDays} dias
Quantidade de ideias: ${quantity} ideias únicas

INSTRUÇÕES DE FORMATO:
Responda APENAS com um JSON válido no seguinte formato (sem markdown, sem texto adicional):
{
  "ideas": [
    {
      "title": "título da ideia (máximo 100 caracteres)",
      "description": "descrição resumida da ideia (máximo 200 caracteres)",
      "category": "educativo|venda|storytelling|autoridade|engajamento"
    }
  ]
}

REGRAS:
- Gere exatamente ${quantity} ideias únicas
- Cada título deve ter no máximo 100 caracteres
- Cada descrição deve ter no máximo 200 caracteres
- Cada ideia deve ter uma das categorias: educativo, venda, storytelling, autoridade, engajamento
- OBRIGATÓRIO: distribua as ideias em pelo menos 3 das 5 categorias disponíveis
- OBRIGATÓRIO: cada ideia deve apresentar uma combinação ÚNICA de tema e abordagem
- NÃO repita títulos idênticos
- NÃO gere propostas de conteúdo que cubram o mesmo assunto com a mesma perspectiva
- Varie os formatos e ângulos de abordagem
- Considere o período de ${periodDays} dias para contextualizar as ideias
- Use o tom de voz da marca: ${brand.toneOfVoice}
- Alinhe as ideias ao público-alvo: ${brand.targetAudience}
- Considere os objetivos de marketing: ${brand.marketingGoals}`;

      const responseText = await withRetry(
        () => this.callGeminiAPI(prompt),
        IDEA_BANK_RETRY_CONFIG
      );

      const content = this.parseJSONResponse<GeneratedIdeaBankContent>(responseText);

      return content;
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));

      captureError(error, {
        operationType: 'ai.generateIdeaBank',
        brandId,
      });

      throw error;
    }
  }

  /**
   * Gera um calendário inteligente de 30 dias com distribuição de posts, carrosséis e stories.
   * Usa timeout de 180s devido à complexidade da geração (é a operação mais complexa do sistema).
   * Retorna GeneratedPlanningContent com array de PlanningCalendarItem.
   */
  async generateSmartPlanning(params: GenerateSmartPlanningParams): Promise<GeneratedPlanningContent> {
    const { brandId, objective, postsCount, carouselsCount, storiesCount } = params;

    try {
      const [brand, brandKnowledge] = await Promise.all([
        this.fetchBrand(brandId),
        this.fetchBrandKnowledge(brandId),
      ]);

      const brandContext = buildFullBrandContext(brand, brandKnowledge);

      const totalItems = postsCount + carouselsCount + storiesCount;

      const prompt = `Você é um especialista em marketing digital e planejamento estratégico de conteúdo para redes sociais.
Gere um calendário completo de 30 dias com conteúdos distribuídos conforme as quantidades solicitadas.

---
CONTEXTO DA MARCA:
${brandContext}

PARÂMETROS DO PLANEJAMENTO:
Objetivo de Marketing: ${objective}
Quantidade de Posts: ${postsCount}
Quantidade de Carrosséis: ${carouselsCount}
Quantidade de Stories: ${storiesCount}
Total de conteúdos: ${totalItems}

INSTRUÇÕES DE FORMATO:
Responda APENAS com um JSON válido no seguinte formato (sem markdown, sem texto adicional):
{
  "items": [
    {
      "day": 1,
      "contentType": "post",
      "title": "título do conteúdo",
      "content": {
        "title": "título do post",
        "caption": "legenda completa",
        "cta": "call-to-action",
        "hashtags": ["hashtag1", "hashtag2"],
        "visualSuggestion": "sugestão visual"
      }
    },
    {
      "day": 2,
      "contentType": "carousel",
      "title": "título do carrossel",
      "content": {
        "slides": [
          {"position": 1, "title": "título slide", "body": "corpo do slide"},
          {"position": 2, "title": "título slide", "body": "corpo do slide"},
          {"position": 3, "title": "título slide", "body": "corpo do slide"},
          {"position": 4, "title": "título slide", "body": "corpo do slide"},
          {"position": 5, "title": "título slide", "body": "corpo do slide"}
        ]
      }
    },
    {
      "day": 3,
      "contentType": "story",
      "title": "título da sequência de stories",
      "content": {
        "stories": [
          {
            "position": 1,
            "text": "texto do story (máx 280 chars)",
            "interaction": {"type": "poll", "question": "pergunta", "options": ["opção 1", "opção 2"]}
          },
          {
            "position": 2,
            "text": "texto do story",
            "interaction": {"type": "question", "question": "pergunta aberta"}
          },
          {
            "position": 3,
            "text": "texto do story",
            "interaction": {"type": "cta", "text": "texto CTA", "buttonLabel": "Saiba mais"}
          }
        ]
      }
    }
  ]
}

REGRAS DE DISTRIBUIÇÃO:
- Distribua exatamente ${postsCount} posts, ${carouselsCount} carrosséis e ${storiesCount} stories ao longo de 30 dias (dia 1 a 30)
- Não coloque mais que 3 conteúdos do mesmo tipo no mesmo dia
- Não deixe mais que 2 dias consecutivos sem nenhum conteúdo
- Distribua os conteúdos de forma equilibrada ao longo dos 30 dias

REGRAS DE CONTEÚDO PARA POSTS:
- title: máximo 100 caracteres
- caption: máximo 2200 caracteres
- cta: máximo 150 caracteres
- hashtags: entre 5 e 30 hashtags relevantes
- visualSuggestion: máximo 500 caracteres

REGRAS DE CONTEÚDO PARA CARROSSÉIS:
- Exatamente 5 slides com posições 1 a 5
- Cada título de slide: máximo 80 caracteres
- Cada corpo de slide: máximo 300 caracteres
- Estrutura: Gancho → Problema → Erro Comum → Solução → CTA

REGRAS DE CONTEÚDO PARA STORIES:
- Entre 3 e 5 stories por sequência
- Texto de cada story: máximo 280 caracteres
- Cada story deve ter uma interação (poll, question ou cta)
- Poll: question (máx 140 chars) + options (2 opções, cada máx 25 chars)
- Question: question (máx 140 chars)
- CTA: text (máx 140 chars) + buttonLabel (máx 30 chars)
- Distribua os tipos de interação variando entre poll, question e cta

REGRAS GERAIS:
- Cada conteúdo deve fazer referência ao objetivo: ${objective}
- Use o tom de voz da marca: ${brand.toneOfVoice}
- Adapte ao público-alvo: ${brand.targetAudience}
- Todos os conteúdos devem ser completos e prontos para uso`;

      const responseText = await withRetry(
        () => this.callGeminiAPI(prompt),
        PLANNING_RETRY_CONFIG
      );

      const planningContent = this.parseJSONResponse<GeneratedPlanningContent>(responseText);

      return planningContent;
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));

      captureError(error, {
        operationType: 'ai.generateSmartPlanning',
        brandId,
      });

      throw error;
    }
  }
}

// Instância singleton para uso na aplicação
export const aiService = new AIService();

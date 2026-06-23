import { captureError } from '../../lib/sentry';
import { supabase } from '../../lib/supabase';
import type { IAIService } from '../../models/interfaces/ai-service.interface';
import type {
  Brand,
  GeneratePostParams,
  GeneratedPostContent,
  GenerateContentPlanParams,
  GeneratedContentPlan,
} from '../../models/types';
import { withRetry, DEFAULT_RETRY_CONFIG } from './retry-strategy';
import { buildPostPrompt, buildContentPlanPrompt } from './prompt-builder';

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
}

// Instância singleton para uso na aplicação
export const aiService = new AIService();

import type {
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
  RewritePostParams,
  GenerateSmartPlanningParams,
  GeneratedPlanningContent,
} from '../types';

export interface IAIService {
  generatePost(params: GeneratePostParams): Promise<GeneratedPostContent>;
  generateContentPlan(params: GenerateContentPlanParams): Promise<GeneratedContentPlan>;
  generateCarousel(params: GenerateCarouselParams): Promise<GeneratedCarouselContent>;
  generateStorySequence(params: GenerateStoryParams): Promise<GeneratedStoryContent>;
  generateIdeaBank(params: GenerateIdeaBankParams): Promise<GeneratedIdeaBankContent>;
  rewritePost(params: RewritePostParams): Promise<GeneratedPostContent>;
  generateSmartPlanning(params: GenerateSmartPlanningParams): Promise<GeneratedPlanningContent>;
}

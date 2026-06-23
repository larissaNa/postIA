import type {
  GeneratePostParams,
  GeneratedPostContent,
  GenerateContentPlanParams,
  GeneratedContentPlan,
} from '../types';

export interface IAIService {
  generatePost(params: GeneratePostParams): Promise<GeneratedPostContent>;
  generateContentPlan(params: GenerateContentPlanParams): Promise<GeneratedContentPlan>;
}

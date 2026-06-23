// ============================================================
// Types e Enums
// ============================================================

export type PostStatus = 'draft' | 'ready' | 'archived';

export type ContentType = 'educativo' | 'venda' | 'storytelling' | 'autoridade' | 'engajamento';

export type Platform = 'instagram' | 'tiktok' | 'linkedin' | 'facebook' | 'twitter';

export type PlanPeriod = 7 | 15 | 30;

export type UserRole = 'user' | 'admin';

export type ActivityType =
  | 'brand_created'
  | 'content_plan_generated'
  | 'post_created'
  | 'post_status_changed'
  | 'calendar_event_created'
  | 'calendar_event_updated';

// ============================================================
// Interfaces - Entidades
// ============================================================

export interface Profile {
  id: string;
  userId: string;
  fullName: string;
  role: UserRole;
  createdAt: string;
  updatedAt: string;
}

export interface AdminUserListItem {
  id: string;
  fullName: string;
  email: string;
  createdAt: string;
}

export interface Brand {
  id: string;
  userId: string;
  name: string;
  niche: string;
  targetAudience: string;
  toneOfVoice: string;
  marketingGoals: string;
  createdAt: string;
  updatedAt: string;
}

export interface Post {
  id: string;
  brandId: string;
  userId: string;
  title: string;
  caption: string;
  cta: string;
  hashtags: string[];
  visualSuggestion: string;
  platform: Platform;
  contentType: ContentType;
  topic: string;
  status: PostStatus;
  currentVersion: number;
  createdAt: string;
  updatedAt: string;
}

export interface PostVersion {
  id: string;
  postId: string;
  title: string;
  caption: string;
  cta: string;
  hashtags: string[];
  visualSuggestion: string;
  versionNumber: number;
  createdAt: string;
}

export interface ContentPlanData {
  ideas: ContentIdea[];
}

export interface ContentIdea {
  title: string;
  category: ContentType;
  description: string;
  suggestedDay: number;
}

export interface ContentPlan {
  id: string;
  brandId: string;
  userId: string;
  objective: string;
  periodDays: PlanPeriod;
  planData: ContentPlanData;
  suggestedFrequency: number;
  createdAt: string;
}

export interface CalendarEvent {
  id: string;
  postId: string;
  userId: string;
  scheduledDate: string;
  post?: Post;
  createdAt: string;
  updatedAt: string;
}

export interface PromptTemplate {
  id: string;
  contentType: ContentType;
  templateText: string;
  description: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Activity {
  id: string;
  userId: string;
  activityType: ActivityType;
  entityName: string;
  entityId: string;
  createdAt: string;
}

// ============================================================
// DTOs
// ============================================================

export interface CreateBrandDTO {
  name: string;
  niche: string;
  targetAudience: string;
  toneOfVoice: string;
  marketingGoals: string;
}

export interface UpdateBrandDTO extends Partial<CreateBrandDTO> {}

export interface CreatePostDTO {
  brandId: string;
  title: string;
  caption: string;
  cta: string;
  hashtags: string[];
  visualSuggestion: string;
  platform: Platform;
  contentType: ContentType;
  topic: string;
  status: PostStatus;
  rewrittenFromId?: string;
}

export interface UpdatePostDTO {
  title?: string;
  caption?: string;
  cta?: string;
  hashtags?: string[];
  visualSuggestion?: string;
  status?: PostStatus;
}

export interface GeneratePostParams {
  brandId: string;
  platform: Platform;
  contentType: ContentType;
  topic: string;
}

export interface GenerateContentPlanParams {
  brandId: string;
  objective: string;
  periodDays: PlanPeriod;
}

export interface GeneratedPostContent {
  title: string;
  caption: string;
  cta: string;
  hashtags: string[];
  visualSuggestion: string;
}

export interface GeneratedContentPlan {
  ideas: ContentIdea[];
  suggestedFrequency: number;
}

export interface PostFilters {
  brandId?: string;
  platform?: Platform;
  contentType?: ContentType;
  status?: PostStatus;
  dateFrom?: string;
  dateTo?: string;
  search?: string;
}

export interface Pagination {
  page: number;
  pageSize: number;
}

export interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface DashboardStats {
  totalBrands: number;
  totalPlans: number;
  totalPosts: number;
  postsByStatus: Record<PostStatus, number>;
}

// ============================================================
// DTOs adicionais para interfaces de repositórios
// ============================================================

export interface CreatePostVersionDTO {
  title: string;
  caption: string;
  cta: string;
  hashtags: string[];
  visualSuggestion: string;
  versionNumber: number;
}

export interface CreateContentPlanDTO {
  brandId: string;
  objective: string;
  periodDays: PlanPeriod;
  planData: ContentPlanData;
  suggestedFrequency: number;
}

export interface CreateCalendarEventDTO {
  postId: string;
  scheduledDate: string;
}

export interface UpdateCalendarEventDTO {
  scheduledDate: string;
}

export interface UpdatePromptTemplateDTO {
  templateText?: string;
  description?: string;
  isActive?: boolean;
}

// ============================================================
// Tipos de Autenticação
// ============================================================

export interface User {
  id: string;
  email: string;
}

export interface AuthResult {
  user: User | null;
  error: string | null;
}

export interface Session {
  accessToken: string;
  refreshToken: string;
  user: {
    id: string;
    email: string;
    role?: UserRole;
  };
  expiresAt: number;
}

export type Unsubscribe = () => void;

// ============================================================
// Types e Enums — Fase 2
// ============================================================

// Plataforma expandida com Threads
export type PlatformV2 = 'instagram' | 'tiktok' | 'linkedin' | 'facebook' | 'twitter' | 'threads';

// Tipos de conteúdo para versionamento
export type ContentEntityType = 'post' | 'carousel' | 'story' | 'idea';

// Ação de versionamento
export type VersionAction = 'generated' | 'edited' | 'rewritten' | 'regenerated';

// Tipo de job na fila
export type GenerationJobType = 'carousel' | 'stories' | 'idea_bank' | 'rewrite' | 'planning';

// Status do job
export type GenerationJobStatus = 'pending' | 'processing' | 'completed' | 'failed';

// Tipo de interação nos stories
export type StoryInteractionType = 'poll' | 'question' | 'cta';

// ============================================================
// Entidades — Fase 2
// ============================================================

export interface CarouselSlide {
  position: number; // 1-5
  title: string;    // máx 80 chars
  body: string;     // máx 300 chars
}

export interface Carousel {
  id: string;
  brandId: string;
  userId: string;
  theme: string;
  slides: CarouselSlide[]; // exatamente 5 slides
  createdAt: string;
  updatedAt: string;
}

export interface StoryInteractionPoll {
  type: 'poll';
  question: string;    // máx 140 chars
  options: [string, string]; // exatamente 2, cada máx 25 chars
}

export interface StoryInteractionQuestion {
  type: 'question';
  question: string; // máx 140 chars
}

export interface StoryInteractionCTA {
  type: 'cta';
  text: string;        // máx 140 chars
  buttonLabel: string; // máx 30 chars
}

export type StoryInteraction = StoryInteractionPoll | StoryInteractionQuestion | StoryInteractionCTA;

export interface StoryItem {
  position: number;
  text: string;           // máx 280 chars
  interaction: StoryInteraction;
}

export interface StorySequence {
  id: string;
  brandId: string;
  userId: string;
  theme: string;
  storyCount: number; // 3-8
  stories: StoryItem[];
  createdAt: string;
  updatedAt: string;
}

export interface IdeaItem {
  title: string;       // máx 100 chars
  description: string; // máx 200 chars
  category: ContentType;
}

export interface IdeaBank {
  id: string;
  brandId: string;
  userId: string;
  periodDays: PlanPeriod;
  quantity: number; // 10-50
  ideas: IdeaItem[];
  createdAt: string;
  updatedAt: string;
}

export interface BrandKnowledge {
  id: string;
  brandId: string;
  description: string;
  differentials: string;
  products: string;
  services: string;
  faq: string;
  competitors: string;
  brandPersonality: string;
  forbiddenTerms: string;
  preferredTerms: string;
  createdAt: string;
  updatedAt: string;
}

export interface ContentVersion {
  id: string;
  contentType: ContentEntityType;
  contentId: string;
  versionNumber: number;
  data: Record<string, unknown>;
  action: VersionAction;
  userId: string;
  createdAt: string;
}

export interface GenerationJob {
  id: string;
  userId: string;
  jobType: GenerationJobType;
  status: GenerationJobStatus;
  payload: Record<string, unknown>;
  resultId: string | null;
  startedAt: string | null;
  completedAt: string | null;
  error: string | null;
}

// ============================================================
// DTOs — Fase 2
// ============================================================

export interface GenerateCarouselParams {
  brandId: string;
  theme: string; // 3-500 chars
}

export interface GenerateStoryParams {
  brandId: string;
  theme: string;     // máx 500 chars
  storyCount: number; // 3-8
}

export interface GenerateIdeaBankParams {
  brandId: string;
  periodDays: PlanPeriod;
  quantity: number; // 10-50
}

export interface RewritePostParams {
  postId: string;
  targetPlatform: PlatformV2;
}

export interface GenerateSmartPlanningParams {
  brandId: string;
  objective: string;   // 10-1000 chars
  postsCount: number;     // 5-30
  carouselsCount: number; // 2-15
  storiesCount: number;   // 2-15
}

export interface GeneratedCarouselContent {
  slides: CarouselSlide[];
}

export interface GeneratedStoryContent {
  stories: StoryItem[];
}

export interface GeneratedIdeaBankContent {
  ideas: IdeaItem[];
}

export interface PlanningCalendarItem {
  day: number; // 1-30
  contentType: 'post' | 'carousel' | 'story';
  title: string;
  content: GeneratedPostContent | GeneratedCarouselContent | GeneratedStoryContent;
}

export interface GeneratedPlanningContent {
  items: PlanningCalendarItem[];
}

export interface CreateCarouselDTO {
  brandId: string;
  theme: string;
  slides: CarouselSlide[];
}

export interface UpdateCarouselDTO {
  theme?: string;
  slides?: CarouselSlide[];
}

export interface CreateStorySequenceDTO {
  brandId: string;
  theme: string;
  storyCount: number;
  stories: StoryItem[];
}

export interface UpdateStorySequenceDTO {
  theme?: string;
  stories?: StoryItem[];
}

export interface CreateIdeaBankDTO {
  brandId: string;
  periodDays: PlanPeriod;
  quantity: number;
  ideas: IdeaItem[];
}

export interface CreateBrandKnowledgeDTO {
  brandId: string;
  description: string;
  differentials: string;
  products: string;
  services: string;
  faq: string;
  competitors: string;
  brandPersonality: string;
  forbiddenTerms: string;
  preferredTerms: string;
}

export interface UpdateBrandKnowledgeDTO extends Partial<Omit<CreateBrandKnowledgeDTO, 'brandId'>> {}

export interface CreateContentVersionDTO {
  contentType: ContentEntityType;
  contentId: string;
  versionNumber: number;
  data: Record<string, unknown>;
  action: VersionAction;
}

export interface CreateGenerationJobDTO {
  jobType: GenerationJobType;
  payload: Record<string, unknown>;
}

export interface UpdateGenerationJobDTO {
  status?: GenerationJobStatus;
  resultId?: string | null;
  startedAt?: string | null;
  completedAt?: string | null;
  error?: string | null;
}

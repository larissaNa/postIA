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

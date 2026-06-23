# Design Document - Social AI Manager MVP

## Overview

O Social AI Manager MVP é uma aplicação SaaS para planejamento e geração de conteúdo para redes sociais com IA. A arquitetura segue o padrão MVVM (Model-View-ViewModel) com React/TypeScript no frontend e Supabase como backend (Auth, PostgreSQL, RLS). A geração de conteúdo é feita via Google Gemini API. O deploy é feito no Vercel com monitoramento via Sentry.

### Decisões Arquiteturais

| Decisão | Escolha | Justificativa |
|---------|---------|---------------|
| Padrão Arquitetural | MVVM | Separação clara entre UI (View), lógica de estado (ViewModel/hooks) e dados (Model/repositories) |
| Backend | Supabase | BaaS completo com Auth, PostgreSQL, RLS e Realtime sem necessidade de servidor custom |
| IA | Google Gemini API | API generativa com bom custo-benefício para geração de texto |
| Estado Global | Zustand | Store leve e com API simples, sem boilerplate excessivo |
| Cache de Servidor | TanStack Query | Gerenciamento de cache, refetch, loading/error states para dados remotos |
| Validação | Zod + React Hook Form | Validação type-safe com inferência de tipos TypeScript |
| UI | Shadcn UI + TailwindCSS | Componentes acessíveis e customizáveis com utility-first CSS |
| Roteamento | React Router DOM v6 | Roteamento client-side com suporte a layouts aninhados e guards |
| Testes | Vitest + Testing Library | Testes rápidos com suporte nativo a TypeScript e ESM |

## Architecture

### Diagrama de Arquitetura de Alto Nível

```mermaid
graph TB
    subgraph "Frontend (Vercel)"
        V[Views - React Components]
        VM[ViewModels - Custom Hooks]
        M[Models - Repositories/Services]
    end

    subgraph "Backend (Supabase)"
        AUTH[Supabase Auth]
        DB[(PostgreSQL + RLS)]
        STORAGE[Supabase Storage]
    end

    subgraph "Serviços Externos"
        GEMINI[Google Gemini API]
        SENTRY_SVC[Sentry]
    end

    V --> VM
    VM --> M
    M --> AUTH
    M --> DB
    M --> GEMINI
    V --> SENTRY_SVC
    VM --> SENTRY_SVC
```

### Diagrama de Fluxo - Geração de Conteúdo

```mermaid
sequenceDiagram
    participant U as User
    participant V as View
    participant VM as ViewModel
    participant PS as PostService
    participant AI as AIService
    participant PR as PromptRepository
    participant DB as Supabase DB

    U->>V: Preenche formulário de geração
    V->>VM: submitGeneration(params)
    VM->>PS: generatePost(brand, platform, type, topic)
    PS->>PR: getTemplate(contentType)
    PR->>DB: SELECT prompt_template
    DB-->>PR: template
    PR-->>PS: template
    PS->>AI: generate(prompt + brandContext)
    AI-->>PS: generatedContent
    PS->>DB: INSERT post
    DB-->>PS: savedPost
    PS-->>VM: post
    VM-->>V: Atualiza UI com post gerado
    V-->>U: Exibe conteúdo gerado
```

### Camadas da Aplicação (MVVM)

```
src/
├── views/          → Componentes React (View Layer)
├── viewmodels/     → Custom Hooks com lógica de estado (ViewModel Layer)
├── models/         → Interfaces, tipos e entidades (Model Layer)
├── services/       → Implementações de serviços (AIService, AuthService)
├── repositories/   → Acesso a dados via Supabase (BrandRepository, PostRepository)
├── lib/            → Configurações (Supabase client, Sentry, etc.)
├── shared/         → Componentes, hooks e utilitários compartilhados
└── routes/         → Definições de rotas e guards
```


## Components and Interfaces

### Interfaces de Serviço (Abstrações)

```typescript
// src/models/interfaces/ai-service.interface.ts
interface IAIService {
  generatePost(params: GeneratePostParams): Promise<GeneratedPostContent>;
  generateContentPlan(params: GenerateContentPlanParams): Promise<GeneratedContentPlan>;
}

// src/models/interfaces/auth-service.interface.ts
interface IAuthService {
  signIn(email: string, password: string): Promise<AuthResult>;
  signUp(email: string, password: string): Promise<AuthResult>;
  signOut(): Promise<void>;
  resetPassword(email: string): Promise<void>;
  getSession(): Promise<Session | null>;
  onAuthStateChange(callback: (session: Session | null) => void): Unsubscribe;
}

// src/models/interfaces/brand-repository.interface.ts
interface IBrandRepository {
  create(brand: CreateBrandDTO): Promise<Brand>;
  update(id: string, brand: UpdateBrandDTO): Promise<Brand>;
  delete(id: string): Promise<void>;
  findById(id: string): Promise<Brand | null>;
  findAllByUser(): Promise<Brand[]>;
  existsByName(name: string, excludeId?: string): Promise<boolean>;
}

// src/models/interfaces/post-repository.interface.ts
interface IPostRepository {
  create(post: CreatePostDTO): Promise<Post>;
  update(id: string, post: UpdatePostDTO): Promise<Post>;
  delete(id: string): Promise<void>;
  findById(id: string): Promise<Post | null>;
  findAll(filters: PostFilters, pagination: Pagination): Promise<PaginatedResult<Post>>;
  updateStatus(id: string, status: PostStatus): Promise<Post>;
  search(query: string, filters: PostFilters): Promise<PaginatedResult<Post>>;
  getVersionHistory(postId: string): Promise<PostVersion[]>;
  createVersion(postId: string, version: CreatePostVersionDTO): Promise<PostVersion>;
}

// src/models/interfaces/planning-repository.interface.ts
interface IPlanningRepository {
  create(plan: CreateContentPlanDTO): Promise<ContentPlan>;
  findById(id: string): Promise<ContentPlan | null>;
  findAllByBrand(brandId: string): Promise<ContentPlan[]>;
  findAllByUser(): Promise<ContentPlan[]>;
  delete(id: string): Promise<void>;
}

// src/models/interfaces/calendar-repository.interface.ts
interface ICalendarRepository {
  createEvent(event: CreateCalendarEventDTO): Promise<CalendarEvent>;
  updateEvent(id: string, event: UpdateCalendarEventDTO): Promise<CalendarEvent>;
  deleteEvent(id: string): Promise<void>;
  findByMonth(year: number, month: number): Promise<CalendarEvent[]>;
  findByPostId(postId: string): Promise<CalendarEvent | null>;
}

// src/models/interfaces/prompt-repository.interface.ts
interface IPromptRepository {
  getTemplate(contentType: ContentType): Promise<PromptTemplate>;
  updateTemplate(id: string, template: UpdatePromptTemplateDTO): Promise<PromptTemplate>;
  findAll(): Promise<PromptTemplate[]>;
}

// src/models/interfaces/admin-repository.interface.ts
interface IAdminRepository {
  findAllUsers(pagination: Pagination): Promise<PaginatedResult<AdminUserListItem>>;
}
```

### ViewModels (Custom Hooks)

```typescript
// src/viewmodels/useAuth.ts
function useAuth(): {
  user: User | null;
  isLoading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  error: string | null;
};

// src/viewmodels/useDashboard.ts
function useDashboard(): {
  stats: DashboardStats | null;
  recentActivities: Activity[];
  upcomingEvents: CalendarEvent[];
  postsByStatus: Record<PostStatus, number>;
  isLoading: boolean;
  error: Error | null;
  refetch: () => void;
};

// src/viewmodels/useBrands.ts
function useBrands(): {
  brands: Brand[];
  isLoading: boolean;
  createBrand: (data: CreateBrandDTO) => Promise<Brand>;
  updateBrand: (id: string, data: UpdateBrandDTO) => Promise<Brand>;
  deleteBrand: (id: string) => Promise<void>;
  error: Error | null;
};

// src/viewmodels/useContentGeneration.ts
function useContentGeneration(): {
  isGenerating: boolean;
  generatePost: (params: GeneratePostParams) => Promise<Post>;
  regeneratePost: (postId: string) => Promise<Post>;
  error: Error | null;
};

// src/viewmodels/useContentPlan.ts
function useContentPlan(): {
  isGenerating: boolean;
  generatePlan: (params: GenerateContentPlanParams) => Promise<ContentPlan>;
  plans: ContentPlan[];
  isLoading: boolean;
  error: Error | null;
};

// src/viewmodels/useContentLibrary.ts
function useContentLibrary(): {
  posts: Post[];
  totalPages: number;
  currentPage: number;
  isLoading: boolean;
  filters: PostFilters;
  setFilters: (filters: PostFilters) => void;
  setPage: (page: number) => void;
  searchPosts: (query: string) => void;
  updatePostStatus: (id: string, status: PostStatus) => Promise<void>;
  deletePost: (id: string) => Promise<void>;
  error: Error | null;
};

// src/viewmodels/useCalendar.ts
function useCalendar(): {
  events: CalendarEvent[];
  currentMonth: Date;
  isLoading: boolean;
  navigateMonth: (direction: 'prev' | 'next') => void;
  createEvent: (postId: string, date: Date) => Promise<CalendarEvent>;
  moveEvent: (eventId: string, newDate: Date) => Promise<CalendarEvent>;
  error: Error | null;
};

// src/viewmodels/usePostVersions.ts
function usePostVersions(postId: string): {
  versions: PostVersion[];
  isLoading: boolean;
  error: Error | null;
};

// src/viewmodels/useAdminUsers.ts
function useAdminUsers(): {
  users: AdminUserListItem[];
  totalPages: number;
  currentPage: number;
  isLoading: boolean;
  setPage: (page: number) => void;
  error: Error | null;
};

// src/viewmodels/useUserRole.ts
function useUserRole(): {
  role: UserRole;
  isAdmin: boolean;
  isLoading: boolean;
};
```

### Views (Componentes Principais)

```
src/views/
├── auth/
│   ├── LoginPage.tsx
│   ├── RegisterPage.tsx
│   └── ResetPasswordPage.tsx
├── dashboard/
│   └── DashboardPage.tsx
├── brands/
│   ├── BrandsListPage.tsx
│   ├── BrandFormPage.tsx
│   └── BrandDetailPage.tsx
├── content/
│   ├── ContentGenerationPage.tsx
│   ├── ContentLibraryPage.tsx
│   └── PostDetailPage.tsx
├── planning/
│   ├── ContentPlanningPage.tsx
│   └── PlanDetailPage.tsx
├── calendar/
│   └── CalendarPage.tsx
├── admin/
│   └── AdminUsersPage.tsx
└── shared/
    ├── Layout.tsx
    ├── Sidebar.tsx
    ├── MobileNav.tsx
    └── ErrorBoundary.tsx
```


## Data Models

### Diagrama de Entidade-Relacionamento

```mermaid
erDiagram
    profiles ||--o{ brands : "possui"
    brands ||--o{ content_plans : "tem"
    brands ||--o{ posts : "tem"
    posts ||--o{ post_versions : "tem"
    posts ||--o| calendar_events : "agendado em"
    prompt_templates ||--o{ posts : "usado para"

    profiles {
        uuid id PK
        uuid user_id FK "auth.users.id"
        text full_name
        text role "user | admin (default: user)"
        timestamp created_at
        timestamp updated_at
    }

    brands {
        uuid id PK
        uuid user_id FK "profiles.user_id"
        text name
        text niche
        text target_audience
        text tone_of_voice
        text marketing_goals
        timestamp created_at
        timestamp updated_at
    }

    content_plans {
        uuid id PK
        uuid brand_id FK
        uuid user_id FK
        text objective
        int period_days
        jsonb plan_data
        int suggested_frequency
        timestamp created_at
    }

    posts {
        uuid id PK
        uuid brand_id FK
        uuid user_id FK
        text title
        text caption
        text cta
        text[] hashtags
        text visual_suggestion
        text platform
        text content_type
        text topic
        text status
        int current_version
        timestamp created_at
        timestamp updated_at
    }

    post_versions {
        uuid id PK
        uuid post_id FK
        text title
        text caption
        text cta
        text[] hashtags
        text visual_suggestion
        int version_number
        timestamp created_at
    }

    calendar_events {
        uuid id PK
        uuid post_id FK
        uuid user_id FK
        date scheduled_date
        timestamp created_at
        timestamp updated_at
    }

    prompt_templates {
        uuid id PK
        text content_type
        text template_text
        text description
        boolean is_active
        timestamp created_at
        timestamp updated_at
    }

    activity_log {
        uuid id PK
        uuid user_id FK
        text activity_type
        text entity_name
        uuid entity_id
        timestamp created_at
    }
```

### Tipos TypeScript (Models)

```typescript
// src/models/types/index.ts

type PostStatus = 'draft' | 'ready' | 'archived';
type ContentType = 'educativo' | 'venda' | 'storytelling' | 'autoridade' | 'engajamento';
type Platform = 'instagram' | 'tiktok' | 'linkedin' | 'facebook' | 'twitter';
type PlanPeriod = 7 | 15 | 30;
type UserRole = 'user' | 'admin';

interface Profile {
  id: string;
  userId: string;
  fullName: string;
  role: UserRole;
  createdAt: string;
  updatedAt: string;
}

interface AdminUserListItem {
  id: string;
  fullName: string;
  email: string;
  createdAt: string;
}

interface Brand {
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

interface Post {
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

interface PostVersion {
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

interface ContentPlan {
  id: string;
  brandId: string;
  userId: string;
  objective: string;
  periodDays: PlanPeriod;
  planData: ContentPlanData;
  suggestedFrequency: number;
  createdAt: string;
}

interface ContentPlanData {
  ideas: ContentIdea[];
}

interface ContentIdea {
  title: string;
  category: ContentType;
  description: string;
  suggestedDay: number;
}

interface CalendarEvent {
  id: string;
  postId: string;
  userId: string;
  scheduledDate: string;
  post?: Post;
  createdAt: string;
  updatedAt: string;
}

interface PromptTemplate {
  id: string;
  contentType: ContentType;
  templateText: string;
  description: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

interface Activity {
  id: string;
  userId: string;
  activityType: ActivityType;
  entityName: string;
  entityId: string;
  createdAt: string;
}

type ActivityType =
  | 'brand_created'
  | 'content_plan_generated'
  | 'post_created'
  | 'post_status_changed'
  | 'calendar_event_created'
  | 'calendar_event_updated';

// DTOs
interface CreateBrandDTO {
  name: string;
  niche: string;
  targetAudience: string;
  toneOfVoice: string;
  marketingGoals: string;
}

interface UpdateBrandDTO extends Partial<CreateBrandDTO> {}

interface CreatePostDTO {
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

interface UpdatePostDTO {
  title?: string;
  caption?: string;
  cta?: string;
  hashtags?: string[];
  visualSuggestion?: string;
  status?: PostStatus;
}

interface GeneratePostParams {
  brandId: string;
  platform: Platform;
  contentType: ContentType;
  topic: string;
}

interface GenerateContentPlanParams {
  brandId: string;
  objective: string;
  periodDays: PlanPeriod;
}

interface GeneratedPostContent {
  title: string;
  caption: string;
  cta: string;
  hashtags: string[];
  visualSuggestion: string;
}

interface GeneratedContentPlan {
  ideas: ContentIdea[];
  suggestedFrequency: number;
}

interface PostFilters {
  brandId?: string;
  platform?: Platform;
  contentType?: ContentType;
  status?: PostStatus;
  dateFrom?: string;
  dateTo?: string;
  search?: string;
}

interface Pagination {
  page: number;
  pageSize: number;
}

interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

interface DashboardStats {
  totalBrands: number;
  totalPlans: number;
  totalPosts: number;
  postsByStatus: Record<PostStatus, number>;
}
```

### Schemas de Validação (Zod)

```typescript
// src/models/schemas/brand.schema.ts
import { z } from 'zod';

export const brandSchema = z.object({
  name: z.string().min(2).max(100),
  niche: z.string().min(2).max(150),
  targetAudience: z.string().min(10).max(500),
  toneOfVoice: z.string().min(2).max(300),
  marketingGoals: z.string().min(10).max(1000),
});

// src/models/schemas/auth.schema.ts
const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).regex(passwordRegex, {
    message: 'Senha deve conter ao menos uma letra maiúscula, uma minúscula e um dígito',
  }),
  confirmPassword: z.string(),
}).refine(data => data.password === data.confirmPassword, {
  message: 'Senhas não conferem',
  path: ['confirmPassword'],
});

// src/models/schemas/post.schema.ts
export const generatePostSchema = z.object({
  brandId: z.string().uuid(),
  platform: z.enum(['instagram', 'tiktok', 'linkedin', 'facebook', 'twitter']),
  contentType: z.enum(['educativo', 'venda', 'storytelling', 'autoridade', 'engajamento']),
  topic: z.string().min(1).max(500),
});

export const editPostSchema = z.object({
  title: z.string().min(1).max(100),
  caption: z.string().min(1).max(2200),
  cta: z.string().max(150).optional(),
  hashtags: z.array(z.string()).min(5).max(30).optional(),
  visualSuggestion: z.string().max(500).optional(),
});

// src/models/schemas/planning.schema.ts
export const contentPlanSchema = z.object({
  brandId: z.string().uuid(),
  objective: z.string().min(1).max(500),
  periodDays: z.enum(['7', '15', '30']).transform(Number),
});
```

### Políticas RLS (SQL)

```sql
-- Profiles: usuário só acessa seu próprio perfil
CREATE POLICY "profiles_select_own" ON profiles
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "profiles_insert_own" ON profiles
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "profiles_update_own" ON profiles
  FOR UPDATE USING (auth.uid() = user_id);

-- Brands: usuário só acessa suas próprias marcas
CREATE POLICY "brands_all_own" ON brands
  FOR ALL USING (auth.uid() = user_id);

-- Content Plans: acesso via brand ownership
CREATE POLICY "content_plans_all_own" ON content_plans
  FOR ALL USING (auth.uid() = user_id);

-- Posts: acesso via user_id direto
CREATE POLICY "posts_all_own" ON posts
  FOR ALL USING (auth.uid() = user_id);

-- Post Versions: acesso via post ownership
CREATE POLICY "post_versions_all_own" ON post_versions
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM posts WHERE posts.id = post_versions.post_id AND posts.user_id = auth.uid()
    )
  );

-- Calendar Events: acesso via user_id direto
CREATE POLICY "calendar_events_all_own" ON calendar_events
  FOR ALL USING (auth.uid() = user_id);

-- Activity Log: acesso via user_id direto
CREATE POLICY "activity_log_select_own" ON activity_log
  FOR SELECT USING (auth.uid() = user_id);

-- Prompt Templates: leitura para todos os autenticados, escrita apenas admin
CREATE POLICY "prompt_templates_select_authenticated" ON prompt_templates
  FOR SELECT USING (auth.role() = 'authenticated');

-- Admin: acesso de leitura a todos os profiles para usuários com role 'admin'
CREATE POLICY "profiles_select_all_admin" ON profiles
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM profiles AS p WHERE p.user_id = auth.uid() AND p.role = 'admin'
    )
  );
```


## Correctness Properties

*Uma propriedade é uma característica ou comportamento que deve ser verdadeiro em todas as execuções válidas de um sistema — essencialmente, uma declaração formal sobre o que o sistema deve fazer. Propriedades servem como a ponte entre especificações legíveis por humanos e garantias de corretude verificáveis por máquina.*

### Property 1: Validação de senha classifica corretamente

*Para qualquer* string, o schema de validação de senha SHALL aceitar se e somente se a string tiver pelo menos 8 caracteres, contiver pelo menos uma letra maiúscula, uma letra minúscula e um dígito. Para strings inválidas, os erros retornados SHALL indicar especificamente quais regras não foram satisfeitas.

**Validates: Requirements 1.2, 1.7**

### Property 2: Atividades do dashboard são ordenadas e limitadas

*Para qualquer* lista de atividades de um usuário, o resultado retornado pelo dashboard SHALL conter no máximo 10 itens, ordenados por timestamp decrescente (a mais recente primeiro).

**Validates: Requirements 2.4**

### Property 3: Contagem de posts por status é consistente

*Para qualquer* conjunto de posts de um usuário, a soma das contagens por status (draft + ready + archived) SHALL ser igual ao total de posts, e cada contagem individual SHALL ser igual ao número de posts com aquele status específico.

**Validates: Requirements 2.9**

### Property 4: Validação de marca aplica restrições de campos corretamente

*Para qualquer* formulário de marca, o schema de validação SHALL rejeitar se qualquer campo obrigatório estiver ausente ou se os comprimentos dos campos estiverem fora dos limites (nome: 2-100, nicho: 2-150, público-alvo: 10-500, tom de voz: 2-300, objetivos: 10-1000), e SHALL identificar pelo nome cada campo inválido.

**Validates: Requirements 3.5, 3.7**

### Property 5: Unicidade de nome de marca é case-insensitive

*Para qualquer* nome de marca existente e qualquer variação de case desse nome, a verificação de unicidade SHALL detectar duplicata (e.g., "Minha Marca", "MINHA MARCA" e "minha marca" são considerados o mesmo nome).

**Validates: Requirements 3.6**

### Property 6: Período de planejamento aceita apenas valores válidos

*Para qualquer* valor numérico, a validação de período SHALL aceitar somente 7, 15 ou 30, rejeitando todos os demais valores.

**Validates: Requirements 4.6**

### Property 7: Validação de solicitação de planejamento identifica campos inválidos

*Para qualquer* solicitação de planejamento com brand ausente, objetivo ausente ou objetivo excedendo 500 caracteres, a validação SHALL exibir erros indicando especificamente quais campos são inválidos e SHALL impedir o envio ao AI_Service.

**Validates: Requirements 4.7**

### Property 8: Validação de conteúdo de post aplica constraints de campos

*Para qualquer* conteúdo de post gerado, a validação SHALL aceitar se e somente se título ≤ 100 caracteres, legenda ≤ 2200 caracteres, CTA ≤ 150 caracteres, hashtags entre 5 e 30 itens, e sugestão visual ≤ 500 caracteres.

**Validates: Requirements 5.1**

### Property 9: Validação de geração de post identifica campos obrigatórios ausentes

*Para qualquer* solicitação de geração com qualquer combinação de campos obrigatórios (brand, plataforma, tipo de conteúdo, tópico) ausentes, a validação SHALL identificar cada campo ausente individualmente.

**Validates: Requirements 5.8**

### Property 10: Regeneração preserva histórico de versões

*Para qualquer* post com N regenerações, SHALL existir exatamente N registros de PostVersion, cada um com número de versão sequencial (1 a N), e cada versão SHALL preservar o conteúdo completo (título, legenda, CTA, hashtags) da versão anterior.

**Validates: Requirements 5.4**

### Property 11: Paginação retorna resultados corretos

*Para qualquer* conjunto de posts e número de página, a paginação SHALL retornar no máximo 12 itens por página, os itens SHALL estar ordenados por data de criação decrescente, e totalPages SHALL ser igual a ceil(total / 12).

**Validates: Requirements 6.1**

### Property 12: Filtros combinam com lógica AND

*Para qualquer* conjunto de posts e qualquer combinação de filtros (brand, plataforma, tipo, status, datas), cada post retornado SHALL satisfazer TODOS os critérios de filtro aplicados simultaneamente.

**Validates: Requirements 6.2**

### Property 13: Busca retorna resultados que contêm o termo

*Para qualquer* termo de busca e conjunto de posts, todos os posts retornados SHALL conter o termo de busca em pelo menos um dos campos: título, legenda ou hashtags.

**Validates: Requirements 6.10**

### Property 14: Eventos de calendário associam posts a datas corretamente

*Para qualquer* post e data válida, criar ou mover um CalendarEvent SHALL resultar em um evento cuja data scheduled_date é igual à data especificada e cuja associação com o post permanece intacta.

**Validates: Requirements 7.2, 7.3**

### Property 15: Template de prompt é selecionado pelo tipo de conteúdo

*Para qualquer* tipo de conteúdo válido (educativo, venda, storytelling, autoridade, engajamento), o AI_Service SHALL buscar e utilizar o PromptTemplate cujo campo contentType corresponde ao tipo selecionado.

**Validates: Requirements 10.2**

### Property 16: Contexto da marca é incluído integralmente nos prompts

*Para qualquer* marca com valores aleatórios nos campos nome, nicho, público-alvo, tom de voz e objetivos, o prompt construído para geração SHALL conter todos os 5 campos da marca como contexto.

**Validates: Requirements 12.1, 12.3**

### Property 17: Contexto de erro inclui campos obrigatórios sem dados sensíveis

*Para qualquer* evento de erro capturado, o contexto SHALL incluir user_id, brand_id (quando aplicável) e tipo de operação, e SHALL NOT incluir dados sensíveis como senha, token de autenticação ou conteúdo de email.

**Validates: Requirements 11.4**

### Property 18: Controle de acesso baseado em papel restringe rotas administrativas

*Para qualquer* User com papel "user", a tentativa de acesso a rotas do Admin_Panel SHALL resultar em redirecionamento para o Dashboard com mensagem de erro. *Para qualquer* User com papel "admin", o acesso ao Admin_Panel SHALL ser permitido e SHALL retornar a lista completa de usuários cadastrados com nome, email e data de cadastro.

**Validates: Requirements 13.1, 13.2, 13.4, 13.5**


## Error Handling

### Estratégia de Tratamento de Erros

A aplicação adota uma abordagem em camadas para tratamento de erros:

```mermaid
graph TD
    A[Erro Ocorre] --> B{Tipo de Erro}
    B -->|Validação| C[Exibir erros inline no formulário]
    B -->|Rede/API| D[Toast de erro + opção de retry]
    B -->|Auth| E[Redirecionar para login]
    B -->|AI Service| F[Mensagem contextual + retry com limite]
    B -->|Não Tratado| G[Error Boundary + Sentry]
```

### Categorias de Erros

| Categoria | Tratamento | Componente Responsável |
|-----------|-----------|----------------------|
| Validação de formulário | Mensagens inline por campo | React Hook Form + Zod |
| Erro de autenticação (401) | Limpar sessão, redirecionar para login | AuthService interceptor |
| Token expirado | Tentar refresh, se falhar redirecionar para login | Supabase client auto-refresh |
| Erro de rede | Toast com mensagem e botão de retry | TanStack Query onError |
| AI Service timeout (60s) | Mensagem de timeout + retry (máx 3 tentativas) | useContentGeneration / useContentPlan |
| AI Service erro genérico | Mensagem contextual + botão de retry | useContentGeneration / useContentPlan |
| RLS violation | Retornar resultado vazio (leitura) ou erro 403 (escrita) | Supabase RLS |
| Erro não tratado | Error Boundary captura, Sentry reporta | ErrorBoundary component |

### Padrão de Retry para AI Service

```typescript
// src/services/ai/retry-strategy.ts
interface RetryConfig {
  maxAttempts: 3;
  timeoutMs: 60000;
  backoffMs: [1000, 2000, 4000]; // exponential backoff
}

async function withRetry<T>(
  operation: () => Promise<T>,
  config: RetryConfig,
  onAttempt?: (attempt: number) => void
): Promise<T>;
```

### Padrão de Error Boundary

```typescript
// src/views/shared/ErrorBoundary.tsx
// Captura erros não tratados em subárvores React
// Reporta ao Sentry com contexto (rota, user_id)
// Exibe UI de fallback com opção de retry
```

### Integração com Sentry

```typescript
// src/lib/sentry.ts
// Configuração contextual de erros
interface ErrorContext {
  userId?: string;
  brandId?: string;
  operationType: string;
  // NUNCA incluir: password, token, emailContent
}

function captureError(error: Error, context: ErrorContext): void;
```

## Testing Strategy

### Visão Geral

A estratégia de testes combina testes unitários (exemplos específicos e edge cases), testes baseados em propriedades (validação universal) e testes de integração para cobertura completa com meta de 80% de coverage.

### Framework e Ferramentas

- **Unit/Property Tests**: Vitest + @fast-check/vitest (fast-check para property-based testing)
- **Component Tests**: Vitest + @testing-library/react
- **Cobertura**: Vitest coverage com threshold de 80%

### Estrutura de Testes

```
tests/
├── unit/
│   ├── schemas/           → Testes de schemas Zod
│   ├── services/          → Testes de serviços (mock de deps)
│   ├── repositories/      → Testes de repositories (mock Supabase)
│   └── viewmodels/        → Testes de custom hooks
├── properties/
│   ├── validation.property.test.ts    → Properties 1, 4, 6, 7, 8, 9
│   ├── brand.property.test.ts         → Property 5
│   ├── content.property.test.ts       → Properties 10, 12, 13
│   ├── pagination.property.test.ts    → Property 11
│   ├── calendar.property.test.ts      → Property 14
│   ├── ai-prompt.property.test.ts     → Properties 15, 16
│   ├── dashboard.property.test.ts     → Properties 2, 3
│   ├── observability.property.test.ts → Property 17
│   └── admin.property.test.ts         → Property 18
├── components/
│   ├── auth/              → Testes de componentes de auth
│   ├── dashboard/         → Testes de componentes do dashboard
│   ├── brands/            → Testes de componentes de marcas
│   ├── content/           → Testes de componentes de conteúdo
│   └── calendar/          → Testes de componentes do calendário
└── integration/
    ├── auth.integration.test.ts
    ├── rls.integration.test.ts
    └── ai-service.integration.test.ts
```

### Configuração Property-Based Testing

- **Biblioteca**: fast-check (via @fast-check/vitest)
- **Mínimo de iterações**: 100 por propriedade
- **Tag format**: `Feature: social-ai-manager-mvp, Property {N}: {description}`

```typescript
// Exemplo de configuração
import { test } from '@fast-check/vitest';
import * as fc from 'fast-check';

test.prop([fc.string()], { numRuns: 100 })(
  'Feature: social-ai-manager-mvp, Property 1: Validação de senha classifica corretamente',
  (password) => {
    // ... property assertion
  }
);
```

### Mapeamento Property → Teste

| Property | Arquivo de Teste | O que Gera |
|----------|-----------------|------------|
| 1 (Senha) | validation.property.test.ts | Strings aleatórias, verifica classificação |
| 2 (Atividades) | dashboard.property.test.ts | Listas de Activity[], verifica ordem e limite |
| 3 (Status count) | dashboard.property.test.ts | Conjuntos de Post[], verifica contagens |
| 4 (Brand schema) | validation.property.test.ts | Dados de marca com campos variados |
| 5 (Nome unique) | brand.property.test.ts | Pares de strings com variações de case |
| 6 (Período) | validation.property.test.ts | Números inteiros, verifica aceitação |
| 7 (Plan request) | validation.property.test.ts | Requests com campos ausentes/excedentes |
| 8 (Post content) | validation.property.test.ts | Conteúdo com comprimentos variados |
| 9 (Gen request) | validation.property.test.ts | Requests com campos ausentes |
| 10 (Versões) | content.property.test.ts | Sequências de regeneração |
| 11 (Paginação) | pagination.property.test.ts | Arrays de Post[] + números de página |
| 12 (Filtros AND) | content.property.test.ts | Posts[] + combinações de filtros |
| 13 (Busca) | content.property.test.ts | Posts[] + termos de busca |
| 14 (Calendário) | calendar.property.test.ts | Posts + datas |
| 15 (Template) | ai-prompt.property.test.ts | ContentType aleatório |
| 16 (Brand context) | ai-prompt.property.test.ts | Brand com dados aleatórios |
| 17 (Error context) | observability.property.test.ts | Eventos de erro |
| 18 (Role access) | admin.property.test.ts | Users com roles variados + tentativas de acesso |

### Testes Unitários (Exemplos e Edge Cases)

Áreas cobertas por testes de exemplo:
- Fluxo de login com credenciais válidas (integração com mock Supabase)
- Redirecionamento de rotas protegidas para usuários não autenticados
- Mensagem de erro genérica para credenciais inválidas
- Renderização de componentes do dashboard com estados loading/empty/error
- Renderização do calendário mensal
- Drag-and-drop fallback em caso de erro de rede
- Visualização de estado vazio (sem posts, sem eventos)

### Testes de Integração

- **Auth**: Fluxo completo de registro → confirmação → login → logout
- **RLS**: Verificar que usuário A não acessa dados de usuário B
- **AI Service**: Chamada real ao Gemini com validação de resposta (ambiente de staging)

### Meta de Cobertura

```typescript
// vitest.config.ts
export default defineConfig({
  test: {
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html', 'lcov'],
      thresholds: {
        branches: 80,
        functions: 80,
        lines: 80,
        statements: 80,
      },
      exclude: [
        'src/lib/supabase.ts',  // configuração
        'src/lib/sentry.ts',    // configuração
        '**/*.d.ts',
        '**/types/**',
      ],
    },
  },
});
```


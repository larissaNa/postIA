# Design Document - Fase 2: Produção de Conteúdo Completa

## Overview

A Fase 2 transforma o Postia de um gerador de posts simples em uma central de produção de conteúdo. O sistema passa a suportar carrosséis multi-slide, sequências de stories interativos, banco de ideias em massa, reescrita entre plataformas, aprendizado profundo da marca (Brand Knowledge), versionamento universal de conteúdo, fila de geração assíncrona e planejamento inteligente de calendário de 30 dias.

A arquitetura mantém o padrão MVVM existente (Views → ViewModels/hooks → Models/repositories) e estende os serviços atuais (AIService, PromptBuilder) com novos métodos de geração. Novas tabelas no Supabase (carousels, story_sequences, idea_banks, brand_knowledge, content_versions, generation_jobs) armazenam os novos tipos de conteúdo com RLS por user_id.

### Decisões Arquiteturais da Fase 2

| Decisão | Escolha | Justificativa |
|---------|---------|---------------|
| Fila de Geração | Client-side queue com Zustand | Sem backend custom, controle de concorrência no frontend por user |
| Versionamento | Tabela content_versions genérica | Suporta todos os tipos de conteúdo (post, carousel, story, idea) com schema JSONB flexível |
| Brand Knowledge | Tabela separada 1:1 com brands | Permite evolução independente sem alterar estrutura existente de brands |
| Nova plataforma Threads | Extensão do type Platform | Adição incremental ao enum existente |
| Prompt com contexto expandido | Extensão do PromptBuilder | Incorpora brand_knowledge quando disponível, mantendo backward compatibility |
| Timeout diferenciado | 60s padrão, 90s ideias, 180s planejamento | Operações mais complexas precisam de mais tempo de geração |


## Architecture

### Diagrama de Arquitetura - Fase 2

```mermaid
graph TB
    subgraph "Frontend (Vercel)"
        V[Views - React Components]
        VM[ViewModels - Custom Hooks]
        M[Models - Repositories/Services]
        Q[Generation Queue - Zustand Store]
    end

    subgraph "Backend (Supabase)"
        AUTH[Supabase Auth]
        DB[(PostgreSQL + RLS)]
    end

    subgraph "Serviços Externos"
        GEMINI[Google Gemini API]
        SENTRY_SVC[Sentry]
    end

    V --> VM
    VM --> M
    VM --> Q
    Q --> M
    M --> AUTH
    M --> DB
    M --> GEMINI
    V --> SENTRY_SVC
```

### Fluxo de Geração com Fila

```mermaid
sequenceDiagram
    participant U as User
    participant V as View
    participant VM as ViewModel
    participant QS as QueueStore (Zustand)
    participant AI as AIService
    participant DB as Supabase DB

    U->>V: Solicita geração (carousel/stories/ideias/rewrite/planning)
    V->>VM: submitGeneration(params)
    VM->>DB: INSERT generation_job (status: pending)
    VM->>QS: enqueue(job)
    QS->>QS: Verifica slots (máx 3 processing)
    
    alt Slot disponível
        QS->>DB: UPDATE job (status: processing)
        QS->>AI: generate(prompt + brandContext + brandKnowledge)
        AI-->>QS: generatedContent
        QS->>DB: INSERT conteúdo + content_version
        QS->>DB: UPDATE job (status: completed, result_id)
        QS-->>VM: Job concluído
        VM-->>V: Atualiza UI
    else Sem slot
        QS-->>VM: Job enfileirado (posição N)
        VM-->>V: Exibe posição na fila
    end
```

### Fluxo de Versionamento

```mermaid
sequenceDiagram
    participant U as User
    participant V as View
    participant VM as ViewModel
    participant VR as VersionRepository
    participant DB as Supabase DB

    U->>V: Edita conteúdo / Solicita regeneração
    V->>VM: saveChanges(contentId, newData)
    VM->>VR: createVersion(contentType, contentId, data, action)
    VR->>DB: SELECT MAX(version_number) WHERE content_id
    DB-->>VR: currentVersion
    VR->>DB: INSERT content_version (version_number + 1)
    DB-->>VR: savedVersion
    VM->>DB: UPDATE conteúdo original com novos dados
    VM-->>V: Atualiza UI

    U->>V: Restaurar versão anterior
    V->>VM: restoreVersion(versionId)
    VM->>VR: getVersion(versionId)
    VR->>DB: SELECT data FROM content_versions
    DB-->>VR: versionData
    VM->>DB: UPDATE conteúdo original com dados da versão
    VM->>VR: createVersion(contentType, contentId, restoredData, "edited")
    VM-->>V: Conteúdo restaurado
```

### Camadas da Aplicação (MVVM) - Fase 2

```
src/
├── views/
│   ├── content/
│   │   ├── CarouselGenerationPage.tsx
│   │   ├── StoryGenerationPage.tsx
│   │   ├── IdeaBankPage.tsx
│   │   ├── RewriteContentPage.tsx
│   │   └── ContentVersionHistoryPage.tsx
│   ├── brands/
│   │   └── BrandKnowledgePage.tsx
│   ├── planning/
│   │   └── SmartPlanningPage.tsx
│   └── queue/
│       └── GenerationQueuePage.tsx
├── viewmodels/
│   ├── useCarouselGeneration.ts
│   ├── useStoryGeneration.ts
│   ├── useIdeaBank.ts
│   ├── useContentRewrite.ts
│   ├── useBrandKnowledge.ts
│   ├── useContentVersions.ts
│   ├── useGenerationQueue.ts
│   └── useSmartPlanning.ts
├── models/
│   ├── interfaces/
│   │   ├── carousel-repository.interface.ts
│   │   ├── story-repository.interface.ts
│   │   ├── idea-bank-repository.interface.ts
│   │   ├── brand-knowledge-repository.interface.ts
│   │   ├── content-version-repository.interface.ts
│   │   └── generation-job-repository.interface.ts
│   ├── schemas/
│   │   ├── carousel.schema.ts
│   │   ├── story.schema.ts
│   │   ├── idea-bank.schema.ts
│   │   ├── brand-knowledge.schema.ts
│   │   ├── rewrite.schema.ts
│   │   └── smart-planning.schema.ts
│   └── types/
│       └── index.ts  (extensão com novos tipos)
├── repositories/
│   ├── carousel.repository.ts
│   ├── story.repository.ts
│   ├── idea-bank.repository.ts
│   ├── brand-knowledge.repository.ts
│   ├── content-version.repository.ts
│   └── generation-job.repository.ts
├── services/
│   └── ai/
│       ├── ai.service.ts (extensão com novos métodos)
│       └── prompt-builder.ts (extensão com novos prompts)
└── stores/
    └── generation-queue.store.ts
```


## Components and Interfaces

### Novas Interfaces de Repositório

```typescript
// src/models/interfaces/carousel-repository.interface.ts
interface ICarouselRepository {
  create(carousel: CreateCarouselDTO): Promise<Carousel>;
  findById(id: string): Promise<Carousel | null>;
  findAllByBrand(brandId: string): Promise<Carousel[]>;
  findAllByUser(): Promise<Carousel[]>;
  update(id: string, carousel: UpdateCarouselDTO): Promise<Carousel>;
  delete(id: string): Promise<void>;
}

// src/models/interfaces/story-repository.interface.ts
interface IStoryRepository {
  create(storySequence: CreateStorySequenceDTO): Promise<StorySequence>;
  findById(id: string): Promise<StorySequence | null>;
  findAllByBrand(brandId: string): Promise<StorySequence[]>;
  findAllByUser(): Promise<StorySequence[]>;
  update(id: string, storySequence: UpdateStorySequenceDTO): Promise<StorySequence>;
  delete(id: string): Promise<void>;
}

// src/models/interfaces/idea-bank-repository.interface.ts
interface IIdeaBankRepository {
  create(ideaBank: CreateIdeaBankDTO): Promise<IdeaBank>;
  findById(id: string): Promise<IdeaBank | null>;
  findAllByBrand(brandId: string): Promise<IdeaBank[]>;
  findAllByUser(): Promise<IdeaBank[]>;
  delete(id: string): Promise<void>;
}

// src/models/interfaces/brand-knowledge-repository.interface.ts
interface IBrandKnowledgeRepository {
  create(knowledge: CreateBrandKnowledgeDTO): Promise<BrandKnowledge>;
  update(id: string, knowledge: UpdateBrandKnowledgeDTO): Promise<BrandKnowledge>;
  findByBrandId(brandId: string): Promise<BrandKnowledge | null>;
  delete(id: string): Promise<void>;
}

// src/models/interfaces/content-version-repository.interface.ts
interface IContentVersionRepository {
  create(version: CreateContentVersionDTO): Promise<ContentVersion>;
  findByContent(contentType: ContentEntityType, contentId: string): Promise<ContentVersion[]>;
  findById(id: string): Promise<ContentVersion | null>;
  getLatestVersion(contentType: ContentEntityType, contentId: string): Promise<number>;
}

// src/models/interfaces/generation-job-repository.interface.ts
interface IGenerationJobRepository {
  create(job: CreateGenerationJobDTO): Promise<GenerationJob>;
  update(id: string, job: UpdateGenerationJobDTO): Promise<GenerationJob>;
  findById(id: string): Promise<GenerationJob | null>;
  findAllByUser(): Promise<GenerationJob[]>;
  findPendingByUser(): Promise<GenerationJob[]>;
  countProcessingByUser(): Promise<number>;
}
```

### Extensão da Interface IAIService

```typescript
// src/models/interfaces/ai-service.interface.ts (estendido)
interface IAIService {
  // Métodos existentes
  generatePost(params: GeneratePostParams): Promise<GeneratedPostContent>;
  generateContentPlan(params: GenerateContentPlanParams): Promise<GeneratedContentPlan>;
  
  // Novos métodos - Fase 2
  generateCarousel(params: GenerateCarouselParams): Promise<GeneratedCarouselContent>;
  generateStorySequence(params: GenerateStoryParams): Promise<GeneratedStoryContent>;
  generateIdeaBank(params: GenerateIdeaBankParams): Promise<GeneratedIdeaBankContent>;
  rewritePost(params: RewritePostParams): Promise<GeneratedPostContent>;
  generateSmartPlanning(params: GenerateSmartPlanningParams): Promise<GeneratedPlanningContent>;
}
```

### Novos ViewModels (Custom Hooks)

```typescript
// src/viewmodels/useCarouselGeneration.ts
function useCarouselGeneration(): {
  isGenerating: boolean;
  generateCarousel: (params: GenerateCarouselParams) => Promise<void>;
  error: Error | null;
};

// src/viewmodels/useStoryGeneration.ts
function useStoryGeneration(): {
  isGenerating: boolean;
  generateStories: (params: GenerateStoryParams) => Promise<void>;
  error: Error | null;
};

// src/viewmodels/useIdeaBank.ts
function useIdeaBank(brandId?: string): {
  ideaBanks: IdeaBank[];
  isLoading: boolean;
  isGenerating: boolean;
  generateIdeaBank: (params: GenerateIdeaBankParams) => Promise<void>;
  filterByCategory: (category: ContentType | null) => IdeaItem[];
  error: Error | null;
};

// src/viewmodels/useContentRewrite.ts
function useContentRewrite(): {
  isRewriting: boolean;
  rewritePost: (postId: string, targetPlatform: PlatformV2) => Promise<void>;
  error: Error | null;
};

// src/viewmodels/useBrandKnowledge.ts
function useBrandKnowledge(brandId: string): {
  knowledge: BrandKnowledge | null;
  isLoading: boolean;
  createKnowledge: (data: CreateBrandKnowledgeDTO) => Promise<BrandKnowledge>;
  updateKnowledge: (data: UpdateBrandKnowledgeDTO) => Promise<BrandKnowledge>;
  error: Error | null;
};

// src/viewmodels/useContentVersions.ts
function useContentVersions(contentType: ContentEntityType, contentId: string): {
  versions: ContentVersion[];
  isLoading: boolean;
  restoreVersion: (versionId: string) => Promise<void>;
  error: Error | null;
};

// src/viewmodels/useGenerationQueue.ts
function useGenerationQueue(): {
  jobs: GenerationJob[];
  pendingCount: number;
  processingCount: number;
  isLoading: boolean;
  getQueuePosition: (jobId: string) => number;
  error: Error | null;
};

// src/viewmodels/useSmartPlanning.ts
function useSmartPlanning(): {
  isGenerating: boolean;
  generatePlanning: (params: GenerateSmartPlanningParams) => Promise<void>;
  estimatedTime: number;
  error: Error | null;
};
```

### Generation Queue Store (Zustand)

```typescript
// src/stores/generation-queue.store.ts
interface GenerationQueueState {
  jobs: GenerationJob[];
  processingCount: number;
  maxConcurrent: 3;
  
  enqueue: (job: GenerationJob) => void;
  processNext: () => Promise<void>;
  completeJob: (jobId: string, resultId: string) => void;
  failJob: (jobId: string, error: string) => void;
  checkTimeout: () => void;
}
```


## Data Models

### Diagrama de Entidade-Relacionamento — Fase 2

```mermaid
erDiagram
    brands ||--o| brand_knowledge : "possui"
    brands ||--o{ carousels : "tem"
    brands ||--o{ story_sequences : "tem"
    brands ||--o{ idea_banks : "tem"
    posts ||--o{ content_versions : "versionado por"
    carousels ||--o{ content_versions : "versionado por"
    story_sequences ||--o{ content_versions : "versionado por"
    profiles ||--o{ generation_jobs : "possui"
    posts }o--o| posts : "reescrito de"

    brand_knowledge {
        uuid id PK
        uuid brand_id FK "UNIQUE"
        text description
        text differentials
        text products
        text services
        text faq
        text competitors
        text brand_personality
        text forbidden_terms
        text preferred_terms
        timestamptz created_at
        timestamptz updated_at
    }

    carousels {
        uuid id PK
        uuid brand_id FK
        uuid user_id FK
        text theme
        jsonb slides "array de 5 slides"
        timestamptz created_at
        timestamptz updated_at
    }

    story_sequences {
        uuid id PK
        uuid brand_id FK
        uuid user_id FK
        text theme
        int story_count "CHECK 3-8"
        jsonb stories "array de story_items"
        timestamptz created_at
        timestamptz updated_at
    }

    idea_banks {
        uuid id PK
        uuid brand_id FK
        uuid user_id FK
        int period_days "CHECK 7,15,30"
        int quantity "CHECK 10-50"
        jsonb ideas "array de idea_items"
        timestamptz created_at
        timestamptz updated_at
    }

    content_versions {
        uuid id PK
        text content_type "CHECK post,carousel,story,idea"
        uuid content_id
        int version_number
        jsonb data
        text action "CHECK generated,edited,rewritten,regenerated"
        uuid user_id FK
        timestamptz created_at
    }

    generation_jobs {
        uuid id PK
        uuid user_id FK
        text job_type "CHECK carousel,stories,idea_bank,rewrite,planning"
        text status "CHECK pending,processing,completed,failed"
        jsonb payload
        uuid result_id "nullable"
        timestamptz started_at "nullable"
        timestamptz completed_at "nullable"
        text error "nullable, máx 2000"
    }
```

### Novos Tipos TypeScript

```typescript
// Extensão de src/models/types/index.ts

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
// Entidades - Fase 2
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
// DTOs - Fase 2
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

export interface GeneratedPlanningContent {
  items: PlanningCalendarItem[];
}

export interface PlanningCalendarItem {
  day: number; // 1-30
  contentType: 'post' | 'carousel' | 'story';
  title: string;
  content: GeneratedPostContent | GeneratedCarouselContent | GeneratedStoryContent;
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
```

### Schemas de Validação (Zod) — Fase 2

```typescript
// src/models/schemas/carousel.schema.ts
export const generateCarouselSchema = z.object({
  brandId: z.string().uuid(),
  theme: z.string().min(3).max(500),
});

// src/models/schemas/story.schema.ts
export const generateStorySchema = z.object({
  brandId: z.string().uuid(),
  theme: z.string().min(1).max(500),
  storyCount: z.number().int().min(3).max(8),
});

// src/models/schemas/idea-bank.schema.ts
export const generateIdeaBankSchema = z.object({
  brandId: z.string().uuid(),
  periodDays: z.union([z.literal(7), z.literal(15), z.literal(30)]),
  quantity: z.number().int().min(10).max(50),
});

// src/models/schemas/rewrite.schema.ts
export const rewritePostSchema = z.object({
  postId: z.string().uuid(),
  targetPlatform: z.enum(['instagram', 'tiktok', 'linkedin', 'facebook', 'twitter', 'threads']),
});

// src/models/schemas/brand-knowledge.schema.ts
export const brandKnowledgeSchema = z.object({
  brandId: z.string().uuid(),
  description: z.string().min(10).max(2000),
  differentials: z.string().min(10).max(1000),
  products: z.string().min(10).max(1000),
  services: z.string().min(10).max(1000),
  faq: z.string().min(10).max(2000),
  competitors: z.string().min(10).max(1000),
  brandPersonality: z.string().min(10).max(1000),
  forbiddenTerms: z.string().min(3).max(1000),
  preferredTerms: z.string().min(3).max(1000),
});

// src/models/schemas/smart-planning.schema.ts
export const smartPlanningSchema = z.object({
  brandId: z.string().uuid(),
  objective: z.string().min(10).max(1000),
  postsCount: z.number().int().min(5).max(30),
  carouselsCount: z.number().int().min(2).max(15),
  storiesCount: z.number().int().min(2).max(15),
});
```

### SQL Migration — Fase 2

```sql
-- ============================================================
-- PHASE 2 MIGRATION
-- ============================================================

-- Adicionar 'threads' à constraint de platform dos posts
ALTER TABLE posts DROP CONSTRAINT IF EXISTS posts_platform_check;
ALTER TABLE posts ADD CONSTRAINT posts_platform_check 
  CHECK (platform IN ('instagram', 'tiktok', 'linkedin', 'facebook', 'twitter', 'threads'));

-- Adicionar campo rewritten_from_id à tabela posts
ALTER TABLE posts ADD COLUMN IF NOT EXISTS rewritten_from_id UUID REFERENCES posts(id) ON DELETE SET NULL;

-- Brand Knowledge (1:1 com brands)
CREATE TABLE IF NOT EXISTS brand_knowledge (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_id UUID REFERENCES brands(id) ON DELETE CASCADE NOT NULL UNIQUE,
  description TEXT NOT NULL,
  differentials TEXT NOT NULL,
  products TEXT NOT NULL,
  services TEXT NOT NULL,
  faq TEXT NOT NULL,
  competitors TEXT NOT NULL,
  brand_personality TEXT NOT NULL,
  forbidden_terms TEXT NOT NULL,
  preferred_terms TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Carousels
CREATE TABLE IF NOT EXISTS carousels (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_id UUID REFERENCES brands(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  theme TEXT NOT NULL,
  slides JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Story Sequences
CREATE TABLE IF NOT EXISTS story_sequences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_id UUID REFERENCES brands(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  theme TEXT NOT NULL,
  story_count INTEGER NOT NULL CHECK (story_count BETWEEN 3 AND 8),
  stories JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Idea Banks
CREATE TABLE IF NOT EXISTS idea_banks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_id UUID REFERENCES brands(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  period_days INTEGER NOT NULL CHECK (period_days IN (7, 15, 30)),
  quantity INTEGER NOT NULL CHECK (quantity BETWEEN 10 AND 50),
  ideas JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Content Versions (genérico para todos os tipos)
CREATE TABLE IF NOT EXISTS content_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  content_type TEXT NOT NULL CHECK (content_type IN ('post', 'carousel', 'story', 'idea')),
  content_id UUID NOT NULL,
  version_number INTEGER NOT NULL,
  data JSONB NOT NULL,
  action TEXT NOT NULL CHECK (action IN ('generated', 'edited', 'rewritten', 'regenerated')),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (content_type, content_id, version_number)
);

-- Generation Jobs (fila de geração)
CREATE TABLE IF NOT EXISTS generation_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  job_type TEXT NOT NULL CHECK (job_type IN ('carousel', 'stories', 'idea_bank', 'rewrite', 'planning')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
  payload JSONB NOT NULL DEFAULT '{}',
  result_id UUID,
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  error TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================
-- RLS
-- ============================================================

ALTER TABLE brand_knowledge ENABLE ROW LEVEL SECURITY;
ALTER TABLE carousels ENABLE ROW LEVEL SECURITY;
ALTER TABLE story_sequences ENABLE ROW LEVEL SECURITY;
ALTER TABLE idea_banks ENABLE ROW LEVEL SECURITY;
ALTER TABLE content_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE generation_jobs ENABLE ROW LEVEL SECURITY;

-- brand_knowledge: acesso via ownership do brand
CREATE POLICY "brand_knowledge_all_own" ON brand_knowledge
  FOR ALL USING (
    EXISTS (SELECT 1 FROM brands WHERE brands.id = brand_knowledge.brand_id AND brands.user_id = auth.uid())
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM brands WHERE brands.id = brand_knowledge.brand_id AND brands.user_id = auth.uid())
  );

CREATE POLICY "carousels_all_own" ON carousels
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "story_sequences_all_own" ON story_sequences
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "idea_banks_all_own" ON idea_banks
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "content_versions_all_own" ON content_versions
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "generation_jobs_all_own" ON generation_jobs
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- ============================================================
-- ÍNDICES
-- ============================================================

CREATE INDEX IF NOT EXISTS idx_carousels_brand_id ON carousels(brand_id);
CREATE INDEX IF NOT EXISTS idx_carousels_user_id ON carousels(user_id);
CREATE INDEX IF NOT EXISTS idx_story_sequences_brand_id ON story_sequences(brand_id);
CREATE INDEX IF NOT EXISTS idx_story_sequences_user_id ON story_sequences(user_id);
CREATE INDEX IF NOT EXISTS idx_idea_banks_brand_id ON idea_banks(brand_id);
CREATE INDEX IF NOT EXISTS idx_idea_banks_user_id ON idea_banks(user_id);
CREATE INDEX IF NOT EXISTS idx_brand_knowledge_brand_id ON brand_knowledge(brand_id);
CREATE INDEX IF NOT EXISTS idx_content_versions_content ON content_versions(content_type, content_id);
CREATE INDEX IF NOT EXISTS idx_generation_jobs_user_status ON generation_jobs(user_id, status);
```


## Correctness Properties

*Uma propriedade é uma característica ou comportamento que deve ser verdadeiro em todas as execuções válidas de um sistema — essencialmente, uma declaração formal sobre o que o sistema deve fazer. Propriedades servem como a ponte entre especificações legíveis por humanos e garantias de corretude verificáveis por máquina.*

### Property 1: Validação do schema de geração de carrossel

*Para qualquer* input de geração de carrossel, o schema SHALL aceitar se e somente se brandId é um UUID válido e theme tem entre 3 e 500 caracteres. Para inputs com brandId ausente/inválido ou tema fora dos limites, o schema SHALL rejeitar e identificar os campos inválidos.

**Validates: Requirements 1.7, 1.8**

### Property 2: Estrutura do carrossel gerado é válida

*Para qualquer* array de CarouselSlide[], a validação de estrutura SHALL aceitar se e somente se contiver exatamente 5 slides com posições sequenciais 1-5, cada título com no máximo 80 caracteres e cada corpo com no máximo 300 caracteres.

**Validates: Requirements 1.1**

### Property 3: Validação do schema de geração de stories

*Para qualquer* input de geração de stories, o schema SHALL aceitar se e somente se brandId é um UUID válido, theme tem no máximo 500 caracteres e storyCount é um inteiro entre 3 e 8 (inclusive). Para inputs fora desses limites, SHALL rejeitar indicando os campos inválidos.

**Validates: Requirements 2.2, 2.11, 2.12**

### Property 4: Estrutura da story sequence gerada é válida

*Para qualquer* StorySequence gerada, SHALL conter exatamente storyCount itens, cada item com texto de no máximo 280 caracteres e tipo de interação válido (poll, question ou cta). Adicionalmente, a sequência SHALL incluir pelo menos uma interação de cada tipo (poll com pergunta ≤140 chars e 2 opções ≤25 chars cada, question com texto ≤140 chars, cta com texto ≤140 chars e botão ≤30 chars).

**Validates: Requirements 2.1, 2.3, 2.4, 2.5, 2.6**

### Property 5: Validação do schema de banco de ideias

*Para qualquer* input de geração de banco de ideias, o schema SHALL aceitar se e somente se brandId é um UUID válido, periodDays é exatamente 7, 15 ou 30, e quantity é um inteiro entre 10 e 50 (inclusive). Para valores fora desses ranges, SHALL rejeitar indicando os campos inválidos.

**Validates: Requirements 3.6, 3.7, 3.10**

### Property 6: Estrutura do banco de ideias gerado é válida

*Para qualquer* array de IdeaItem[] gerado, SHALL conter a quantidade solicitada de itens, cada um com título ≤100 caracteres, descrição ≤200 caracteres e categoria válida (uma das 5: educativo, venda, storytelling, autoridade, engajamento). Todos os títulos SHALL ser únicos dentro do mesmo banco. As ideias SHALL estar distribuídas entre pelo menos 3 das 5 categorias.

**Validates: Requirements 3.1, 3.2, 3.12**

### Property 7: Filtro de ideias por categoria retorna apenas ideias correspondentes

*Para qualquer* IdeaBank e qualquer filtro de categoria selecionado, a função de filtro SHALL retornar apenas IdeaItems cuja categoria corresponde exatamente ao filtro. O conjunto filtrado SHALL ser um subconjunto do banco original, e a união de todos os filtros SHALL reconstruir o banco completo.

**Validates: Requirements 3.8**

### Property 8: Validação de plataforma para reescrita

*Para qualquer* string, o schema de reescrita SHALL aceitar como targetPlatform se e somente se for uma das 6 plataformas: instagram, tiktok, linkedin, facebook, twitter, threads. Adicionalmente, *para qualquer* par (source_platform, target_platform), a validação SHALL rejeitar se source_platform === target_platform.

**Validates: Requirements 4.2, 4.3, 4.14**

### Property 9: Validação de output de reescrita por plataforma

*Para qualquer* conteúdo reescrito, SHALL ter título ≤100 caracteres, CTA ≤150 caracteres, hashtags entre 5 e 30 itens e sugestão visual ≤500 caracteres. O limite de legenda SHALL variar conforme a target_platform: Instagram ≤2200, TikTok ≤2200, LinkedIn ≤3000, Facebook entre 100-1000, Twitter/X ≤280 por tweet (máximo 10 tweets), Threads entre 100-500 caracteres.

**Validates: Requirements 4.1, 4.4, 4.5, 4.6, 4.7, 4.8, 4.9**

### Property 10: Validação do schema de Brand Knowledge

*Para qualquer* input de Brand Knowledge, o schema SHALL aceitar se e somente se todos os 9 campos estão presentes e dentro dos limites: description 10-2000, differentials 10-1000, products 10-1000, services 10-1000, faq 10-2000, competitors 10-1000, brandPersonality 10-1000, forbiddenTerms 3-1000, preferredTerms 3-1000 caracteres. Para campos ausentes ou fora dos limites, SHALL rejeitar identificando cada campo inválido.

**Validates: Requirements 5.1, 5.9, 5.10**

### Property 11: Parsing de termos separados por vírgula

*Para qualquer* string de termos separados por vírgula, a função de parsing SHALL produzir um array onde cada termo individual (após trim) tem entre 2 e 100 caracteres. Strings onde qualquer termo individual está fora desses limites SHALL ser rejeitadas pela validação.

**Validates: Requirements 5.13**

### Property 12: Prompt building inclui contexto completo da marca

*Para qualquer* Brand com campos aleatórios e *para qualquer* BrandKnowledge opcional associado, a função de construção de prompt SHALL incluir todos os 5 campos básicos da Brand (nome, nicho, público-alvo, tom de voz, objetivos). Quando BrandKnowledge está presente, SHALL adicionalmente incluir todos os 9 campos do knowledge (description, differentials, products, services, faq, competitors, brand_personality, forbidden_terms, preferred_terms). Quando BrandKnowledge está ausente, SHALL conter apenas os campos básicos.

**Validates: Requirements 1.4, 2.9, 3.5, 4.12, 5.5, 5.8, 9.9**

### Property 13: Validação pós-geração de termos proibidos

*Para qualquer* conteúdo gerado (título, legenda, cta) e *para qualquer* lista de termos proibidos da Brand, a função de validação pós-geração SHALL detectar se algum dos termos proibidos aparece no conteúdo. Nenhum termo proibido SHALL estar presente no conteúdo validado como aprovado.

**Validates: Requirements 5.6**

### Property 14: Versionamento sequencial e consistente

*Para qualquer* conteúdo (post, carousel, story), a sequência de versões SHALL ter números estritamente crescentes começando em 1. Ao criar (action=generated), version_number SHALL ser 1. Para cada edição (action=edited) ou regeneração (action=regenerated), version_number SHALL ser exatamente max_version_existente + 1. Ao restaurar uma versão, SHALL criar nova version com número incrementado e os dados da versão restaurada.

**Validates: Requirements 7.1, 7.2, 7.4, 7.5, 7.6**

### Property 15: Fila de geração respeita FIFO e limite de concorrência

*Para qualquer* conjunto de GenerationJobs de um user, no máximo 3 SHALL ter status "processing" simultaneamente. Os jobs SHALL ser processados na ordem de criação (FIFO): entre os jobs pending, o com created_at mais antigo SHALL ser o próximo a transicionar para processing quando um slot fica disponível.

**Validates: Requirements 8.2, 8.7, 8.8**

### Property 16: Ciclo de vida do GenerationJob

*Para qualquer* GenerationJob, o ciclo de vida SHALL seguir: criação com status=pending e payload contendo os parâmetros. Ao iniciar processamento, status=processing e started_at preenchido. Ao concluir com sucesso, status=completed, completed_at preenchido e result_id associado. Ao falhar, status=failed, completed_at preenchido e error com mensagem ≤2000 caracteres.

**Validates: Requirements 8.1, 8.3, 8.4**

### Property 17: Cálculo de posição na fila

*Para qualquer* GenerationJob com status pending, sua posição na fila SHALL ser igual ao número de jobs pending do mesmo user com created_at anterior ao job + 1. O primeiro job pending SHALL ter posição 1.

**Validates: Requirements 8.10**

### Property 18: Timeout de job marca como failed

*Para qualquer* GenerationJob com status "processing" cujo started_at é anterior a 120 segundos atrás (em relação ao momento atual), a verificação de timeout SHALL atualizar o status para "failed" com error indicando timeout e completed_at preenchido.

**Validates: Requirements 8.11**

### Property 19: Distribuição do Planning Calendar

*Para qualquer* Planning_Calendar com quantidades customizadas (posts, carousels, stories), o calendário gerado SHALL ter exatamente 30 dias, conter o total correto de conteúdos (posts + carousels + stories = soma das quantidades), não ter mais que 3 conteúdos do mesmo tipo no mesmo dia, e não ter 2 dias consecutivos sem nenhum conteúdo agendado.

**Validates: Requirements 9.1, 9.4**

### Property 20: Validação do schema de planejamento inteligente

*Para qualquer* input de planejamento, o schema SHALL aceitar se e somente se brandId é um UUID válido, objective tem entre 10 e 1000 caracteres, postsCount é inteiro entre 5 e 30, carouselsCount é inteiro entre 2 e 15 e storiesCount é inteiro entre 2 e 15. Para campos inválidos, SHALL rejeitar indicando os campos.

**Validates: Requirements 9.3, 9.11, 9.12**

### Property 21: Estimativa de tempo do planejamento

*Para quaisquer* quantidades de posts, carousels e stories no planejamento, a estimativa de tempo SHALL ser calculada como 15 segundos × (postsCount + carouselsCount + storiesCount).

**Validates: Requirements 9.13**


## Error Handling

### Estratégia de Tratamento de Erros — Fase 2

A Fase 2 estende a estratégia existente com tratamento específico para operações de fila e timeouts diferenciados.

```mermaid
graph TD
    A[Erro na Fase 2] --> B{Tipo de Erro}
    B -->|Validação Schema| C[Erros inline no formulário via Zod]
    B -->|AI Timeout| D{Tipo de Geração}
    D -->|Carousel/Rewrite/Post| E[Timeout 60s + retry]
    D -->|Idea Bank| F[Timeout 90s + retry]
    D -->|Smart Planning| G[Timeout 180s + retry]
    B -->|AI Genérico| H[Job marcado failed + mensagem ao user]
    B -->|Fila Cheia| I[Job fica pending + exibir posição]
    B -->|Versionamento| J[Erro de version + manter dados originais]
    B -->|RLS/Auth| K[Erro 403 ou resultado vazio]
    B -->|Não Tratado| L[Sentry + Error Boundary]
```

### Categorias de Erros — Fase 2

| Categoria | Timeout | Tratamento | Componente |
|-----------|---------|-----------|------------|
| Validação de schema (Zod) | — | Mensagens inline por campo | React Hook Form + Zod |
| AI timeout (carousel, rewrite) | 60s | Job failed + mensagem + retry | GenerationQueueStore |
| AI timeout (idea bank) | 90s | Job failed + mensagem + retry | GenerationQueueStore |
| AI timeout (smart planning) | 180s | Job failed + mensagem + retry | GenerationQueueStore |
| Job stuck (processing > 120s) | 120s | checkTimeout() marca como failed | GenerationQueueStore |
| Concorrência (3 jobs) | — | Manter pending + exibir posição | GenerationQueueStore |
| Falha de versionamento | — | Mensagem de erro + manter dados inalterados | useContentVersions |
| BrandKnowledge duplicado | — | Redirecionar para edição | useBrandKnowledge |
| Reescrita mesma plataforma | — | Validação client-side + mensagem | useContentRewrite |
| Resposta IA mal-formada | — | parseJSONResponse lança erro + job failed | AIService |
| RLS violation | — | Resultado vazio (read) ou 403 (write) | Supabase RLS |

### Padrão de Retry na Fila

```typescript
// O retry é gerenciado pela fila, não pelo AI Service diretamente
// O user pode re-submeter manualmente criando um novo job

// Para o AI Service interno (dentro de um job):
// - Usa withRetry existente (3 tentativas, backoff exponencial)
// - Se esgota retries, job é marcado como failed
// - User pode criar novo job (sem limite de tentativas consecutivas)
```

### Validação Pós-Geração

```typescript
// Após receber resposta da IA, validar:
// 1. Estrutura JSON válida (parseJSONResponse)
// 2. Campos dentro dos limites (carousel slides, story items)
// 3. Termos proibidos ausentes (validateForbiddenTerms)
// Se validação falhar: job failed com mensagem descritiva
```

## Testing Strategy

### Visão Geral

A estratégia de testes da Fase 2 combina:
- **Property-based tests** (fast-check): validação universal de schemas, estruturas e lógica de fila
- **Unit tests** (Vitest): cenários específicos, edge cases e mocks de serviços
- **Component tests** (Testing Library): views e interações de UI

### Framework e Ferramentas

- **Property Tests**: Vitest + @fast-check/vitest (fast-check) — mínimo 100 iterações por property
- **Unit Tests**: Vitest com mocks do Supabase e AIService
- **Component Tests**: Vitest + @testing-library/react
- **Cobertura**: Vitest coverage com threshold de 80%

### Estrutura de Testes — Fase 2

```
tests/
├── properties/
│   ├── carousel-schema.property.test.ts      → Properties 1, 2
│   ├── story-schema.property.test.ts         → Properties 3, 4
│   ├── idea-bank-schema.property.test.ts     → Properties 5, 6, 7
│   ├── rewrite-validation.property.test.ts   → Properties 8, 9
│   ├── brand-knowledge.property.test.ts      → Properties 10, 11, 13
│   ├── prompt-builder.property.test.ts       → Property 12
│   ├── versioning.property.test.ts           → Property 14
│   ├── generation-queue.property.test.ts     → Properties 15, 16, 17, 18
│   └── smart-planning.property.test.ts       → Properties 19, 20, 21
├── unit/
│   ├── services/
│   │   ├── ai-service-carousel.test.ts
│   │   ├── ai-service-stories.test.ts
│   │   ├── ai-service-ideabank.test.ts
│   │   ├── ai-service-rewrite.test.ts
│   │   └── ai-service-planning.test.ts
│   ├── repositories/
│   │   ├── carousel.repository.test.ts
│   │   ├── story.repository.test.ts
│   │   ├── idea-bank.repository.test.ts
│   │   ├── brand-knowledge.repository.test.ts
│   │   ├── content-version.repository.test.ts
│   │   └── generation-job.repository.test.ts
│   └── stores/
│       └── generation-queue.store.test.ts
└── components/
    ├── CarouselGenerationPage.test.tsx
    ├── StoryGenerationPage.test.tsx
    ├── IdeaBankPage.test.tsx
    ├── RewriteContentPage.test.tsx
    ├── BrandKnowledgePage.test.tsx
    ├── ContentVersionHistoryPage.test.tsx
    ├── GenerationQueuePage.test.tsx
    └── SmartPlanningPage.test.tsx
```

### Configuração de Property-Based Tests

Cada property test utiliza fast-check com:
- **Mínimo 100 iterações** por propriedade
- **Tag de referência** no formato: `Feature: content-production-phase2, Property {N}: {description}`
- **Generators customizados** para tipos do domínio (Brand, BrandKnowledge, CarouselSlide, StoryItem, etc.)

```typescript
// Exemplo de configuração
import { test } from '@fast-check/vitest';
import { fc } from '@fast-check/vitest';

// Generator para Brand
const brandArb = fc.record({
  id: fc.uuid(),
  userId: fc.uuid(),
  name: fc.string({ minLength: 2, maxLength: 100 }),
  niche: fc.string({ minLength: 2, maxLength: 150 }),
  targetAudience: fc.string({ minLength: 10, maxLength: 500 }),
  toneOfVoice: fc.string({ minLength: 2, maxLength: 300 }),
  marketingGoals: fc.string({ minLength: 10, maxLength: 1000 }),
  createdAt: fc.date().map(d => d.toISOString()),
  updatedAt: fc.date().map(d => d.toISOString()),
});

// Generator para BrandKnowledge
const brandKnowledgeArb = fc.record({
  id: fc.uuid(),
  brandId: fc.uuid(),
  description: fc.string({ minLength: 10, maxLength: 2000 }),
  differentials: fc.string({ minLength: 10, maxLength: 1000 }),
  products: fc.string({ minLength: 10, maxLength: 1000 }),
  services: fc.string({ minLength: 10, maxLength: 1000 }),
  faq: fc.string({ minLength: 10, maxLength: 2000 }),
  competitors: fc.string({ minLength: 10, maxLength: 1000 }),
  brandPersonality: fc.string({ minLength: 10, maxLength: 1000 }),
  forbiddenTerms: fc.string({ minLength: 3, maxLength: 1000 }),
  preferredTerms: fc.string({ minLength: 3, maxLength: 1000 }),
  createdAt: fc.date().map(d => d.toISOString()),
  updatedAt: fc.date().map(d => d.toISOString()),
});
```

### Testes Unitários (Exemplos e Edge Cases)

Os testes unitários cobrem:
- **Cenários de erro da AI**: timeout, resposta mal-formada, API key ausente
- **Mocks de repositórios**: verificar que dados são persistidos corretamente
- **Edge cases**: brandKnowledge nulo, arrays vazios, limites de caracteres exatos
- **Integração de componentes**: loading states, redirecionamentos, dialogs de confirmação

### Cobertura Esperada

| Módulo | Coverage Alvo |
|--------|--------------|
| Schemas (Zod) | 95% |
| Services (AIService) | 85% |
| Repositories | 80% |
| Stores (Queue) | 90% |
| ViewModels (hooks) | 75% |
| Views (componentes) | 70% |


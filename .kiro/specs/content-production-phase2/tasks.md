# Implementation Plan: Fase 2 — Produção de Conteúdo Completa

## Overview

Este plano implementa a Fase 2 do Postia transformando-o em uma central de produção de conteúdo. A implementação segue a arquitetura MVVM existente, adicionando novos módulos para carrosséis, stories, banco de ideias, reescrita, brand knowledge, versionamento, fila de geração e planejamento inteligente. O trabalho é organizado em camadas: database → types/schemas → repositories → services → stores → viewmodels → views.

## Tasks

- [x] 1. Database Migration e Estrutura de Dados
  - [x] 1.1 Criar migration SQL da Fase 2
    - Criar arquivo `src/database/migration-phase2.sql` com todas as tabelas (brand_knowledge, carousels, story_sequences, idea_banks, content_versions, generation_jobs), alterações na tabela posts (rewritten_from_id, constraint threads), RLS policies e índices conforme design
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.7, 6.8, 6.9, 6.10, 6.11, 6.12, 6.13, 6.14_

- [x] 2. Types, Interfaces e Schemas de Validação
  - [x] 2.1 Definir novos tipos TypeScript
    - Estender `src/models/types/index.ts` com PlatformV2, ContentEntityType, VersionAction, GenerationJobType, GenerationJobStatus, StoryInteractionType, e todas as entidades (Carousel, CarouselSlide, StorySequence, StoryItem, StoryInteraction*, IdeaItem, IdeaBank, BrandKnowledge, ContentVersion, GenerationJob) e DTOs (GenerateCarouselParams, GenerateStoryParams, GenerateIdeaBankParams, RewritePostParams, GenerateSmartPlanningParams, Generated*Content, Create*DTO, Update*DTO)
    - _Requirements: 1.1, 2.1, 3.1, 4.1, 5.12, 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 7.1, 8.1, 9.1_

  - [x] 2.2 Criar schemas Zod para Carousel e Stories
    - Criar `src/models/schemas/carousel.schema.ts` com generateCarouselSchema (brandId UUID, theme 3-500 chars)
    - Criar `src/models/schemas/story.schema.ts` com generateStorySchema (brandId UUID, theme max 500, storyCount 3-8)
    - _Requirements: 1.7, 1.8, 2.2, 2.11, 2.12_

  - [x] 2.3 Criar schemas Zod para Idea Bank e Rewrite
    - Criar `src/models/schemas/idea-bank.schema.ts` com generateIdeaBankSchema (brandId UUID, periodDays 7|15|30, quantity 10-50)
    - Criar `src/models/schemas/rewrite.schema.ts` com rewritePostSchema (postId UUID, targetPlatform enum 6 plataformas)
    - _Requirements: 3.6, 3.7, 3.10, 4.2, 4.14_

  - [x] 2.4 Criar schemas Zod para Brand Knowledge e Smart Planning
    - Criar `src/models/schemas/brand-knowledge.schema.ts` com brandKnowledgeSchema (todos 9 campos obrigatórios com limites)
    - Criar `src/models/schemas/smart-planning.schema.ts` com smartPlanningSchema (brandId, objective 10-1000, postsCount 5-30, carouselsCount 2-15, storiesCount 2-15)
    - _Requirements: 5.1, 5.9, 5.10, 9.3, 9.11, 9.12_

  - [ ]* 2.5 Write property tests para schemas de validação (Properties 1, 3, 5, 8, 10, 20)
    - **Property 1: Validação do schema de geração de carrossel**
    - **Property 3: Validação do schema de geração de stories**
    - **Property 5: Validação do schema de banco de ideias**
    - **Property 8: Validação de plataforma para reescrita**
    - **Property 10: Validação do schema de Brand Knowledge**
    - **Property 20: Validação do schema de planejamento inteligente**
    - Criar `tests/properties/carousel-schema.property.test.ts`, `tests/properties/story-schema.property.test.ts`, `tests/properties/idea-bank-schema.property.test.ts`, `tests/properties/rewrite-validation.property.test.ts`, `tests/properties/brand-knowledge.property.test.ts`, `tests/properties/smart-planning.property.test.ts`
    - **Validates: Requirements 1.7, 1.8, 2.2, 2.11, 2.12, 3.6, 3.7, 3.10, 4.2, 4.14, 5.1, 5.9, 5.10, 9.3, 9.11, 9.12**

  - [x] 2.6 Criar interfaces de repositório
    - Criar `src/models/interfaces/carousel-repository.interface.ts` (ICarouselRepository)
    - Criar `src/models/interfaces/story-repository.interface.ts` (IStoryRepository)
    - Criar `src/models/interfaces/idea-bank-repository.interface.ts` (IIdeaBankRepository)
    - Criar `src/models/interfaces/brand-knowledge-repository.interface.ts` (IBrandKnowledgeRepository)
    - Criar `src/models/interfaces/content-version-repository.interface.ts` (IContentVersionRepository)
    - Criar `src/models/interfaces/generation-job-repository.interface.ts` (IGenerationJobRepository)
    - Atualizar `src/models/interfaces/index.ts` com novos exports
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6_

- [x] 3. Checkpoint - Verificar types, schemas e interfaces
  - Ensure all tests pass, ask the user if questions arise.

- [x] 4. Repositórios Supabase
  - [x] 4.1 Implementar Brand Knowledge Repository
    - Criar `src/repositories/brand-knowledge.repository.ts` implementando IBrandKnowledgeRepository com operações CRUD via Supabase, constraint UNIQUE handling e redirecionamento para edição quando duplicado
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.11, 6.4_

  - [x] 4.2 Implementar Carousel Repository
    - Criar `src/repositories/carousel.repository.ts` implementando ICarouselRepository com operações CRUD via Supabase
    - _Requirements: 1.2, 1.3, 6.1_

  - [x] 4.3 Implementar Story Repository
    - Criar `src/repositories/story.repository.ts` implementando IStoryRepository com operações CRUD via Supabase
    - _Requirements: 2.7, 2.8, 6.2_

  - [x] 4.4 Implementar Idea Bank Repository
    - Criar `src/repositories/idea-bank.repository.ts` implementando IIdeaBankRepository com operações CRUD via Supabase
    - _Requirements: 3.3, 3.4, 6.3_

  - [x] 4.5 Implementar Content Version Repository
    - Criar `src/repositories/content-version.repository.ts` implementando IContentVersionRepository com getLatestVersion, criação sequencial e consulta por content_type+content_id
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.7, 6.5_

  - [x] 4.6 Implementar Generation Job Repository
    - Criar `src/repositories/generation-job.repository.ts` implementando IGenerationJobRepository com operações CRUD, contagem de processing, consulta de pending ordenado por created_at
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 8.9, 6.6_

  - [ ]* 4.7 Write unit tests para repositórios
    - Criar testes unitários com mocks do Supabase client para todos os repositórios
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6_

- [x] 5. Checkpoint - Verificar repositórios
  - Ensure all tests pass, ask the user if questions arise.

- [x] 6. AI Service e Prompt Builder — Extensão Fase 2
  - [x] 6.1 Estender Prompt Builder com contexto de Brand Knowledge
    - Modificar `src/services/ai/prompt-builder.ts` para incorporar os 9 campos de BrandKnowledge quando disponível, manter backward compatibility quando ausente, incluir termos proibidos e preferidos no prompt
    - _Requirements: 1.4, 2.9, 3.5, 4.12, 5.5, 5.6, 5.7, 5.8, 9.9_

  - [ ]* 6.2 Write property test para prompt builder (Property 12)
    - **Property 12: Prompt building inclui contexto completo da marca**
    - Criar `tests/properties/prompt-builder.property.test.ts`
    - **Validates: Requirements 1.4, 2.9, 3.5, 4.12, 5.5, 5.8, 9.9**

  - [x] 6.3 Implementar generateCarousel no AI Service
    - Estender `src/services/ai/ai.service.ts` com método generateCarousel que gera 5 slides com estrutura narrativa (gancho, problema, erro comum, solução, CTA), valida estrutura de retorno, aplica timeout 60s
    - _Requirements: 1.1, 1.4, 1.5, 1.6_

  - [x] 6.4 Implementar generateStorySequence no AI Service
    - Estender `src/services/ai/ai.service.ts` com método generateStorySequence que gera N stories (3-8) com interações distribuídas (poll, question, cta), valida retorno, aplica timeout 60s
    - _Requirements: 2.1, 2.3, 2.4, 2.5, 2.6, 2.9, 2.10, 2.13_

  - [x] 6.5 Implementar generateIdeaBank no AI Service
    - Estender `src/services/ai/ai.service.ts` com método generateIdeaBank que gera N ideias (10-50), garante unicidade, distribui em pelo menos 3 categorias, aplica timeout 90s
    - _Requirements: 3.1, 3.2, 3.5, 3.9, 3.11, 3.12_

  - [x] 6.6 Implementar rewritePost no AI Service
    - Estender `src/services/ai/ai.service.ts` com método rewritePost que adapta conteúdo para target platform com regras específicas de formato por plataforma (Instagram, TikTok, LinkedIn, Facebook, Twitter/X, Threads), aplica timeout 60s
    - _Requirements: 4.1, 4.4, 4.5, 4.6, 4.7, 4.8, 4.9, 4.12, 4.13, 4.15_

  - [x] 6.7 Implementar generateSmartPlanning no AI Service
    - Estender `src/services/ai/ai.service.ts` com método generateSmartPlanning que gera calendário de 30 dias com distribuição de conteúdos, aplica timeout 180s
    - _Requirements: 9.1, 9.4, 9.5, 9.6, 9.9, 9.10_

  - [x] 6.8 Implementar validação pós-geração de termos proibidos
    - Criar função validateForbiddenTerms e helper de parsing de termos separados por vírgula no AI Service para validar que conteúdo gerado não contém termos proibidos
    - _Requirements: 5.6, 5.13_

  - [ ]* 6.9 Write property tests para estruturas geradas e termos proibidos (Properties 2, 4, 6, 9, 11, 13)
    - **Property 2: Estrutura do carrossel gerado é válida**
    - **Property 4: Estrutura da story sequence gerada é válida**
    - **Property 6: Estrutura do banco de ideias gerado é válida**
    - **Property 9: Validação de output de reescrita por plataforma**
    - **Property 11: Parsing de termos separados por vírgula**
    - **Property 13: Validação pós-geração de termos proibidos**
    - Estender arquivos de property tests em `tests/properties/`
    - **Validates: Requirements 1.1, 2.1, 2.3, 2.4, 2.5, 2.6, 3.1, 3.2, 3.12, 4.1, 4.4-4.9, 5.6, 5.13**

- [x] 7. Checkpoint - Verificar AI Service
  - Ensure all tests pass, ask the user if questions arise.

- [x] 8. Generation Queue Store (Zustand)
  - [x] 8.1 Implementar Generation Queue Store
    - Criar `src/stores/generation-queue.store.ts` com Zustand implementando: enqueue, processNext (FIFO com max 3 concurrent), completeJob, failJob, checkTimeout (120s), cálculo de posição na fila
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.7, 8.8, 8.10, 8.11_

  - [ ]* 8.2 Write property tests para fila de geração (Properties 15, 16, 17, 18)
    - **Property 15: Fila de geração respeita FIFO e limite de concorrência**
    - **Property 16: Ciclo de vida do GenerationJob**
    - **Property 17: Cálculo de posição na fila**
    - **Property 18: Timeout de job marca como failed**
    - Criar `tests/properties/generation-queue.property.test.ts`
    - **Validates: Requirements 8.1, 8.2, 8.3, 8.4, 8.7, 8.8, 8.10, 8.11**

- [x] 9. ViewModels (Custom Hooks)
  - [x] 9.1 Implementar useBrandKnowledge hook
    - Criar `src/viewmodels/useBrandKnowledge.ts` com lógica de CRUD, redirecionamento para edição quando já existe, integração com brand-knowledge repository
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.10, 5.11_

  - [x] 9.2 Implementar useCarouselGeneration hook
    - Criar `src/viewmodels/useCarouselGeneration.ts` com validação via schema, submissão à fila de geração, criação de content_version ao gerar
    - _Requirements: 1.1, 1.2, 1.5, 1.6, 1.7, 1.8_

  - [x] 9.3 Implementar useStoryGeneration hook
    - Criar `src/viewmodels/useStoryGeneration.ts` com validação via schema, submissão à fila, criação de content_version ao gerar
    - _Requirements: 2.1, 2.7, 2.10, 2.11, 2.13_

  - [x] 9.4 Implementar useIdeaBank hook
    - Criar `src/viewmodels/useIdeaBank.ts` com validação, submissão à fila, filtro por categoria, listagem de bancos por brand
    - _Requirements: 3.1, 3.3, 3.4, 3.8, 3.9, 3.10, 3.11_

  - [x] 9.5 Implementar useContentRewrite hook
    - Criar `src/viewmodels/useContentRewrite.ts` com validação (impedir mesma plataforma), submissão à fila, salvamento como novo post com rewritten_from_id
    - _Requirements: 4.1, 4.10, 4.11, 4.13, 4.14, 4.15_

  - [x] 9.6 Implementar useContentVersions hook
    - Criar `src/viewmodels/useContentVersions.ts` com listagem de versões ordenada, restauração com confirmação, criação automática de versão ao editar/regenerar
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.6, 7.9, 7.10_

  - [ ]* 9.7 Write property test para versionamento (Property 14)
    - **Property 14: Versionamento sequencial e consistente**
    - Criar `tests/properties/versioning.property.test.ts`
    - **Validates: Requirements 7.1, 7.2, 7.4, 7.5, 7.6**

  - [x] 9.8 Implementar useGenerationQueue hook
    - Criar `src/viewmodels/useGenerationQueue.ts` com listagem de jobs, contagem de pending/processing, cálculo de posição na fila, polling de status
    - _Requirements: 8.5, 8.6, 8.9, 8.10_

  - [x] 9.9 Implementar useSmartPlanning hook
    - Criar `src/viewmodels/useSmartPlanning.ts` com validação, submissão à fila, cálculo de estimativa de tempo (15s × total itens), salvamento individual de cada conteúdo gerado
    - _Requirements: 9.1, 9.2, 9.3, 9.7, 9.10, 9.11, 9.13_

  - [ ]* 9.10 Write property test para planning (Properties 19, 21)
    - **Property 19: Distribuição do Planning Calendar**
    - **Property 21: Estimativa de tempo do planejamento**
    - Estender `tests/properties/smart-planning.property.test.ts`
    - **Validates: Requirements 9.1, 9.4, 9.13**

- [x] 10. Checkpoint - Verificar ViewModels e Store
  - Ensure all tests pass, ask the user if questions arise.

- [x] 11. Views (React Components)
  - [x] 11.1 Implementar BrandKnowledgePage
    - Criar `src/views/brands/BrandKnowledgePage.tsx` com formulário de 9 campos obrigatórios, validação inline via Zod, estados de loading/erro, redirecionamento para edição quando já existe
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.9, 5.10_

  - [x] 11.2 Implementar CarouselGenerationPage
    - Criar `src/views/content/CarouselGenerationPage.tsx` com formulário (brand selector + tema), indicador de loading, exibição dos 5 slides gerados, mensagens de erro e retry
    - _Requirements: 1.1, 1.2, 1.3, 1.5, 1.6, 1.7, 1.8_

  - [x] 11.3 Implementar StoryGenerationPage
    - Criar `src/views/content/StoryGenerationPage.tsx` com formulário (brand + tema + quantidade 3-8), indicador de loading, exibição dos stories com interações, validação e erros
    - _Requirements: 2.1, 2.2, 2.7, 2.8, 2.10, 2.11, 2.12, 2.13_

  - [x] 11.4 Implementar IdeaBankPage
    - Criar `src/views/content/IdeaBankPage.tsx` com formulário (brand + período + quantidade), indicador de loading com mensagem especial, listagem com filtro por categoria, validação e erros
    - _Requirements: 3.1, 3.3, 3.4, 3.6, 3.7, 3.8, 3.9, 3.10, 3.11_

  - [x] 11.5 Implementar RewriteContentPage
    - Criar `src/views/content/RewriteContentPage.tsx` com seleção de post + target platform (6 opções), bloqueio de mesma plataforma, indicador de loading, exibição do resultado com link para original
    - _Requirements: 4.1, 4.2, 4.3, 4.10, 4.11, 4.13, 4.14, 4.15_

  - [x] 11.6 Implementar ContentVersionHistoryPage
    - Criar `src/views/content/ContentVersionHistoryPage.tsx` com listagem de versões (número, ação, data), opção de restaurar com diálogo de confirmação, tratamento de erros de versionamento
    - _Requirements: 7.5, 7.6, 7.9, 7.10_

  - [x] 11.7 Implementar GenerationQueuePage
    - Criar `src/views/queue/GenerationQueuePage.tsx` com listagem de jobs (tipo, status, tempo), indicador de carregamento para jobs processing, exibição de posição na fila para pending
    - _Requirements: 8.5, 8.6, 8.10_

  - [x] 11.8 Implementar SmartPlanningPage
    - Criar `src/views/planning/SmartPlanningPage.tsx` com formulário (brand + objetivo + quantidades customizáveis), estimativa de tempo, indicador de progresso, visualização do calendário de 30 dias
    - _Requirements: 9.1, 9.2, 9.3, 9.8, 9.11, 9.12, 9.13_

  - [ ]* 11.9 Write property test para filtro de ideias (Property 7)
    - **Property 7: Filtro de ideias por categoria retorna apenas ideias correspondentes**
    - Estender `tests/properties/idea-bank-schema.property.test.ts`
    - **Validates: Requirements 3.8**

- [x] 12. Roteamento e Integração
  - [x] 12.1 Configurar rotas e navegação
    - Atualizar `src/routes/index.tsx` com novas rotas para CarouselGenerationPage, StoryGenerationPage, IdeaBankPage, RewriteContentPage, BrandKnowledgePage, ContentVersionHistoryPage, GenerationQueuePage e SmartPlanningPage
    - Atualizar navegação/sidebar com links para novas funcionalidades
    - _Requirements: 1.3, 2.8, 3.4, 4.11, 5.4, 7.5, 8.5, 9.8_

  - [x] 12.2 Integrar AI Service com Generation Queue Store
    - Conectar os hooks de geração (carousel, stories, idea bank, rewrite, planning) com a fila de geração, garantindo que toda geração passa pela queue store
    - Implementar atualização de posts.rewritten_from_id na reescrita
    - _Requirements: 4.10, 6.7, 8.1, 8.2, 8.3, 8.4, 8.7, 8.8_

- [x] 13. Final Checkpoint - Verificar integração completa
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation
- Property tests validate universal correctness properties from the design document
- Unit tests validate specific examples and edge cases
- The project uses TypeScript with React, Supabase, Zustand, Zod, and Google Gemini API
- All new code should follow the existing MVVM pattern (Views → ViewModels/hooks → Models/repositories)
- The Generation Queue Store (Zustand) handles concurrency control client-side (max 3 concurrent jobs per user)

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "2.1"] },
    { "id": 1, "tasks": ["2.2", "2.3", "2.4", "2.6"] },
    { "id": 2, "tasks": ["2.5", "4.1", "4.2", "4.3", "4.4", "4.5", "4.6"] },
    { "id": 3, "tasks": ["4.7", "6.1"] },
    { "id": 4, "tasks": ["6.2", "6.3", "6.4", "6.5", "6.6", "6.7", "6.8"] },
    { "id": 5, "tasks": ["6.9", "8.1"] },
    { "id": 6, "tasks": ["8.2", "9.1", "9.2", "9.3", "9.4", "9.5", "9.6", "9.8", "9.9"] },
    { "id": 7, "tasks": ["9.7", "9.10", "11.1"] },
    { "id": 8, "tasks": ["11.2", "11.3", "11.4", "11.5", "11.6", "11.7", "11.8"] },
    { "id": 9, "tasks": ["11.9", "12.1", "12.2"] }
  ]
}
```

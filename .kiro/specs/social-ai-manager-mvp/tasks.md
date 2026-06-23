# Implementation Plan: Social AI Manager MVP

## Overview

Implementação incremental do Social AI Manager MVP seguindo a arquitetura MVVM com React/TypeScript, Supabase como backend, Google Gemini API para IA e Sentry para monitoramento. As tarefas seguem uma ordem lógica: infraestrutura → modelos/tipos → serviços → repositórios → ViewModels → Views → integração.

## Tasks

- [x] 1. Configurar estrutura do projeto e dependências base
  - [x] 1.1 Inicializar projeto Vite com React/TypeScript e configurar dependências
    - Criar projeto com `npm create vite@latest` usando template react-ts
    - Instalar dependências: tailwindcss, @shadcn/ui, react-router-dom, react-hook-form, zod, @hookform/resolvers, @tanstack/react-query, zustand, @supabase/supabase-js, @sentry/react
    - Instalar dependências de dev: vitest, @testing-library/react, @testing-library/jest-dom, @fast-check/vitest, fast-check, @vitejs/plugin-react, jsdom
    - Configurar TailwindCSS e Shadcn UI
    - Configurar `vitest.config.ts` com coverage thresholds de 80%
    - _Requirements: 9.3, 11.1_

  - [x] 1.2 Criar estrutura de diretórios e configurações da aplicação
    - Criar estrutura MVVM: `src/views/`, `src/viewmodels/`, `src/models/`, `src/services/`, `src/repositories/`, `src/lib/`, `src/shared/`, `src/routes/`
    - Criar subdiretórios de views: `auth/`, `dashboard/`, `brands/`, `content/`, `planning/`, `calendar/`, `admin/`, `shared/`
    - Criar subdiretórios de models: `types/`, `interfaces/`, `schemas/`
    - Criar estrutura de testes: `tests/unit/`, `tests/properties/`, `tests/components/`, `tests/integration/`
    - Configurar aliases de path no `tsconfig.json`
    - _Requirements: 9.3_

  - [x] 1.3 Configurar Supabase client e Sentry
    - Criar `src/lib/supabase.ts` com client Supabase configurado via variáveis de ambiente
    - Criar `src/lib/sentry.ts` com inicialização do Sentry e função `captureError` com interface `ErrorContext`
    - Criar arquivo `.env.example` com variáveis necessárias (VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, VITE_SENTRY_DSN, VITE_GEMINI_API_KEY)
    - _Requirements: 11.1, 11.4_

- [x] 2. Implementar modelos, tipos e schemas de validação
  - [x] 2.1 Criar tipos e interfaces TypeScript
    - Implementar `src/models/types/index.ts` com todos os tipos: PostStatus, ContentType, Platform, PlanPeriod, UserRole, Profile, Brand, Post, PostVersion, ContentPlan, ContentPlanData, ContentIdea, CalendarEvent, PromptTemplate, Activity, ActivityType, AdminUserListItem
    - Implementar todos os DTOs: CreateBrandDTO, UpdateBrandDTO, CreatePostDTO, UpdatePostDTO, GeneratePostParams, GenerateContentPlanParams, GeneratedPostContent, GeneratedContentPlan, PostFilters, Pagination, PaginatedResult, DashboardStats
    - _Requirements: 3.7, 5.1, 6.3, 13.1_

  - [x] 2.2 Criar interfaces de serviço (abstrações)
    - Implementar `src/models/interfaces/ai-service.interface.ts` (IAIService)
    - Implementar `src/models/interfaces/auth-service.interface.ts` (IAuthService)
    - Implementar `src/models/interfaces/brand-repository.interface.ts` (IBrandRepository)
    - Implementar `src/models/interfaces/post-repository.interface.ts` (IPostRepository)
    - Implementar `src/models/interfaces/planning-repository.interface.ts` (IPlanningRepository)
    - Implementar `src/models/interfaces/calendar-repository.interface.ts` (ICalendarRepository)
    - Implementar `src/models/interfaces/prompt-repository.interface.ts` (IPromptRepository)
    - Implementar `src/models/interfaces/admin-repository.interface.ts` (IAdminRepository)
    - _Requirements: 4.1, 5.1, 7.2, 10.2, 13.3_

  - [x] 2.3 Criar schemas de validação com Zod
    - Implementar `src/models/schemas/auth.schema.ts` com loginSchema e registerSchema (senha: min 8, maiúscula, minúscula, dígito)
    - Implementar `src/models/schemas/brand.schema.ts` com brandSchema (nome: 2-100, nicho: 2-150, público-alvo: 10-500, tom: 2-300, objetivos: 10-1000)
    - Implementar `src/models/schemas/post.schema.ts` com generatePostSchema e editPostSchema
    - Implementar `src/models/schemas/planning.schema.ts` com contentPlanSchema (período: 7, 15, 30)
    - _Requirements: 1.2, 1.7, 3.5, 3.7, 4.6, 4.7, 5.1, 5.8_

  - [x] 2.4 Escrever testes de propriedade para validação de senha
    - **Property 1: Validação de senha classifica corretamente**
    - **Validates: Requirements 1.2, 1.7**

  - [x] 2.5 Escrever testes de propriedade para validação de marca
    - **Property 4: Validação de marca aplica restrições de campos corretamente**
    - **Validates: Requirements 3.5, 3.7**

  - [x] 2.6 Escrever testes de propriedade para validação de período
    - **Property 6: Período de planejamento aceita apenas valores válidos**
    - **Validates: Requirements 4.6**

  - [x] 2.7 Escrever testes de propriedade para validação de solicitação de planejamento
    - **Property 7: Validação de solicitação de planejamento identifica campos inválidos**
    - **Validates: Requirements 4.7**

  - [x] 2.8 Escrever testes de propriedade para validação de conteúdo de post
    - **Property 8: Validação de conteúdo de post aplica constraints de campos**
    - **Validates: Requirements 5.1**

  - [x] 2.9 Escrever testes de propriedade para validação de geração de post
    - **Property 9: Validação de geração de post identifica campos obrigatórios ausentes**
    - **Validates: Requirements 5.8**

- [x] 3. Checkpoint - Verificar infraestrutura e validações
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 4. Implementar serviço de autenticação e repositórios de dados
  - [x] 4.1 Implementar AuthService com Supabase Auth
    - Criar `src/services/auth/auth.service.ts` implementando IAuthService
    - Implementar signIn, signUp, signOut, resetPassword, getSession, onAuthStateChange
    - Integrar com Sentry para captura de erros de auth
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.6, 1.8_

  - [x] 4.2 Implementar BrandRepository com Supabase
    - Criar `src/repositories/brand.repository.ts` implementando IBrandRepository
    - Implementar create, update, delete, findById, findAllByUser, existsByName (comparação case-insensitive)
    - RLS garante isolamento de dados automaticamente
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.6, 3.8, 8.1, 8.2_

  - [x] 4.3 Escrever teste de propriedade para unicidade case-insensitive de marca
    - **Property 5: Unicidade de nome de marca é case-insensitive**
    - **Validates: Requirements 3.6**

  - [x] 4.4 Implementar PostRepository com Supabase
    - Criar `src/repositories/post.repository.ts` implementando IPostRepository
    - Implementar create, update, delete, findById, findAll (com filtros e paginação), updateStatus, search, getVersionHistory, createVersion
    - Implementar paginação com 12 itens por página, ordenação por data decrescente
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.8, 6.10, 5.4, 5.5, 5.6, 5.7_

  - [x] 4.5 Escrever testes de propriedade para paginação
    - **Property 11: Paginação retorna resultados corretos**
    - **Validates: Requirements 6.1**

  - [x] 4.6 Escrever testes de propriedade para filtros AND
    - **Property 12: Filtros combinam com lógica AND**
    - **Validates: Requirements 6.2**

  - [x] 4.7 Escrever testes de propriedade para busca
    - **Property 13: Busca retorna resultados que contêm o termo**
    - **Validates: Requirements 6.10**

  - [x] 4.8 Implementar PlanningRepository com Supabase
    - Criar `src/repositories/planning.repository.ts` implementando IPlanningRepository
    - Implementar create, findById, findAllByBrand, findAllByUser, delete
    - _Requirements: 4.2, 4.3_

  - [x] 4.9 Implementar CalendarRepository com Supabase
    - Criar `src/repositories/calendar.repository.ts` implementando ICalendarRepository
    - Implementar createEvent, updateEvent, deleteEvent, findByMonth, findByPostId
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.6_

  - [x] 4.10 Escrever teste de propriedade para eventos de calendário
    - **Property 14: Eventos de calendário associam posts a datas corretamente**
    - **Validates: Requirements 7.2, 7.3**

  - [x] 4.11 Implementar PromptRepository com Supabase
    - Criar `src/repositories/prompt.repository.ts` implementando IPromptRepository
    - Implementar getTemplate, updateTemplate, findAll
    - _Requirements: 10.1, 10.2, 10.3_

  - [x] 4.12 Implementar AdminRepository com Supabase
    - Criar `src/repositories/admin.repository.ts` implementando IAdminRepository
    - Implementar findAllUsers com paginação (nome, email, data de cadastro)
    - _Requirements: 13.3_

- [ ] 5. Implementar serviço de IA e lógica de geração
  - [x] 5.1 Implementar AIService com Google Gemini API
    - Criar `src/services/ai/ai.service.ts` implementando IAIService
    - Implementar generatePost e generateContentPlan
    - Implementar retry strategy com exponential backoff (max 3 tentativas, timeout 60s)
    - Criar `src/services/ai/retry-strategy.ts` com função withRetry
    - Criar `src/services/ai/prompt-builder.ts` para construir prompts com contexto de marca e template
    - Integrar com Sentry para captura de erros do AI_Service
    - _Requirements: 4.1, 4.4, 5.1, 5.9, 5.10, 10.2, 11.2, 12.1, 12.2, 12.3_

  - [x] 5.2 Escrever teste de propriedade para seleção de template por tipo
    - **Property 15: Template de prompt é selecionado pelo tipo de conteúdo**
    - **Validates: Requirements 10.2**

  - [x] 5.3 Escrever teste de propriedade para contexto de marca nos prompts
    - **Property 16: Contexto da marca é incluído integralmente nos prompts**
    - **Validates: Requirements 12.1, 12.3**

  - [x] 5.4 Escrever teste de propriedade para contexto de erro
    - **Property 17: Contexto de erro inclui campos obrigatórios sem dados sensíveis**
    - **Validates: Requirements 11.4**

- [x] 6. Checkpoint - Verificar serviços e repositórios
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 7. Implementar ViewModels (Custom Hooks)
  - [x] 7.1 Implementar useAuth hook
    - Criar `src/viewmodels/useAuth.ts` com lógica de autenticação
    - Gerenciar estados de user, isLoading, error
    - Implementar signIn, signUp, signOut, resetPassword
    - Usar Zustand para estado global de auth
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6_

  - [x] 7.2 Implementar useDashboard hook
    - Criar `src/viewmodels/useDashboard.ts` com TanStack Query
    - Buscar stats (totalBrands, totalPlans, totalPosts), postsByStatus, recentActivities (max 10, ordenadas por timestamp desc), upcomingEvents (próximos 5)
    - Gerenciar estados de loading, error, refetch
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 2.9, 2.10_

  - [x] 7.3 Escrever testes de propriedade para atividades do dashboard
    - **Property 2: Atividades do dashboard são ordenadas e limitadas**
    - **Validates: Requirements 2.4**

  - [x] 7.4 Escrever testes de propriedade para contagem de posts por status
    - **Property 3: Contagem de posts por status é consistente**
    - **Validates: Requirements 2.9**

  - [x] 7.5 Implementar useBrands hook
    - Criar `src/viewmodels/useBrands.ts` com TanStack Query
    - Implementar CRUD de marcas com invalidação de cache
    - Validação de unicidade de nome antes de salvar
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.6_

  - [x] 7.6 Implementar useContentGeneration e useContentPlan hooks
    - Criar `src/viewmodels/useContentGeneration.ts` com estado de geração (isGenerating, generatePost, regeneratePost)
    - Criar `src/viewmodels/useContentPlan.ts` com estado de planejamento (isGenerating, generatePlan, plans)
    - Implementar lógica de regeneração com salvamento de versão anterior
    - _Requirements: 4.1, 4.4, 4.5, 5.1, 5.4, 5.9, 5.10_

  - [x] 7.7 Escrever teste de propriedade para regeneração e histórico de versões
    - **Property 10: Regeneração preserva histórico de versões**
    - **Validates: Requirements 5.4**

  - [x] 7.8 Implementar useContentLibrary hook
    - Criar `src/viewmodels/useContentLibrary.ts` com TanStack Query
    - Implementar paginação, filtros (AND logic), busca, updateStatus, deletePost
    - _Requirements: 6.1, 6.2, 6.4, 6.8, 6.10_

  - [x] 7.9 Implementar useCalendar hook
    - Criar `src/viewmodels/useCalendar.ts` com TanStack Query
    - Implementar navigateMonth, createEvent, moveEvent com rollback otimista em caso de erro
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.6, 7.8_

  - [x] 7.10 Implementar usePostVersions hook
    - Criar `src/viewmodels/usePostVersions.ts` com TanStack Query
    - Buscar lista de versões ordenada por número decrescente
    - _Requirements: 5.5_

  - [x] 7.11 Implementar useAdminUsers e useUserRole hooks
    - Criar `src/viewmodels/useAdminUsers.ts` com paginação de usuários
    - Criar `src/viewmodels/useUserRole.ts` com verificação de papel do usuário
    - _Requirements: 13.1, 13.2, 13.3, 13.4_

  - [x] 7.12 Escrever teste de propriedade para controle de acesso baseado em papel
    - **Property 18: Controle de acesso baseado em papel restringe rotas administrativas**
    - **Validates: Requirements 13.1, 13.2, 13.4, 13.5**

- [x] 8. Checkpoint - Verificar ViewModels
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 9. Implementar roteamento e guards de navegação
  - [x] 9.1 Configurar React Router com rotas protegidas e layout
    - Criar `src/routes/index.tsx` com definição de todas as rotas
    - Criar `src/routes/ProtectedRoute.tsx` que redireciona para login se não autenticado
    - Criar `src/routes/AdminRoute.tsx` que redireciona para dashboard se não admin
    - Criar `src/views/shared/Layout.tsx` com sidebar/mobile nav + outlet
    - _Requirements: 1.5, 13.4, 13.5_

- [ ] 10. Implementar Views de autenticação
  - [x] 10.1 Criar páginas de Login, Registro e Recuperação de Senha
    - Implementar `src/views/auth/LoginPage.tsx` com formulário email/senha usando React Hook Form + Zod
    - Implementar `src/views/auth/RegisterPage.tsx` com validação de senha e confirmação
    - Implementar `src/views/auth/ResetPasswordPage.tsx` com resposta genérica de sucesso
    - Mensagens de erro genéricas (não revelar existência de email)
    - _Requirements: 1.1, 1.2, 1.3, 1.6, 1.7, 1.8_

- [ ] 11. Implementar Views de dashboard e marcas
  - [x] 11.1 Criar DashboardPage com indicadores e atividades
    - Implementar `src/views/dashboard/DashboardPage.tsx`
    - Exibir cards de stats (total marcas, planos, posts), posts por status, últimas 10 atividades, próximos 5 eventos
    - Implementar estados de loading (skeleton), empty e error com retry
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 2.8, 2.9, 2.10_

  - [x] 11.2 Criar páginas de gerenciamento de marcas
    - Implementar `src/views/brands/BrandsListPage.tsx` com lista ordenada por data decrescente
    - Implementar `src/views/brands/BrandFormPage.tsx` para criação e edição com validação Zod
    - Implementar diálogo de confirmação de exclusão (cascade: planos, posts, eventos)
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7_

- [ ] 12. Implementar Views de geração de conteúdo e planejamento
  - [x] 12.1 Criar ContentGenerationPage com formulário e resultado
    - Implementar `src/views/content/ContentGenerationPage.tsx`
    - Formulário com seleção de brand, plataforma, tipo de conteúdo e tópico
    - Exibir resultado gerado com título, legenda, CTA, hashtags, sugestão visual
    - Implementar botões de salvar, regenerar e editar
    - Exibir loading durante geração e mensagem de erro com retry
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.6, 5.7, 5.8, 5.9, 5.10_

  - [x] 12.2 Criar ContentPlanningPage com formulário e resultado
    - Implementar `src/views/planning/ContentPlanningPage.tsx`
    - Formulário com seleção de brand, objetivo (max 500 chars) e período (7/15/30 dias)
    - Exibir plano gerado com ideias agrupadas por categoria e frequência sugerida
    - Implementar loading e erro com retry (max 3 tentativas)
    - Implementar `src/views/planning/PlanDetailPage.tsx` para visualização de plano salvo
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7_

- [ ] 13. Implementar Views de biblioteca e calendário
  - [x] 13.1 Criar ContentLibraryPage com filtros e busca
    - Implementar `src/views/content/ContentLibraryPage.tsx`
    - Lista paginada (12/página) com cards de posts mostrando título, plataforma, status
    - Filtros por brand, plataforma, tipo, status e intervalo de datas
    - Campo de busca por título, legenda ou hashtags
    - Implementar alteração de status e exclusão com confirmação
    - Implementar `src/views/content/PostDetailPage.tsx` com detalhes e histórico de versões
    - Estado vazio quando sem resultados com sugestão de ajustar filtros
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.7, 6.8, 6.9, 6.10_

  - [x] 13.2 Criar CalendarPage com grade mensal e drag-and-drop
    - Implementar `src/views/calendar/CalendarPage.tsx`
    - Grade mensal mostrando eventos com título do post e plataforma
    - Implementar drag-and-drop para mover eventos entre datas (criar e mover)
    - Navegação entre meses (prev/next) com carregamento < 2s
    - Implementar rollback visual em caso de erro de rede no drag-and-drop
    - Exibir detalhes do post ao clicar em evento
    - Estado vazio quando mês sem eventos
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.6, 7.7, 7.8, 7.9_

- [ ] 14. Implementar navegação responsiva e painel admin
  - [x] 14.1 Criar Sidebar, MobileNav e layout responsivo
    - Implementar `src/views/shared/Sidebar.tsx` para viewport ≥ 768px
    - Implementar `src/views/shared/MobileNav.tsx` com menu colapsável para viewport < 768px
    - Garantir área mínima de toque 44×44px em mobile para todos os elementos interativos
    - Layout coluna única em mobile, múltiplas colunas em desktop
    - Link para Admin_Panel visível apenas para role "admin"
    - _Requirements: 9.1, 9.2, 9.4, 9.5, 13.2_

  - [x] 14.2 Criar AdminUsersPage com lista paginada
    - Implementar `src/views/admin/AdminUsersPage.tsx`
    - Lista paginada de todos os usuários (nome, email, data de cadastro) ordenada por data decrescente
    - Acessível apenas para usuários com role "admin"
    - _Requirements: 13.3, 13.6_

- [x] 15. Implementar banco de dados e políticas RLS
  - [x] 15.1 Criar migration SQL com tabelas e políticas RLS
    - Criar script SQL com todas as tabelas: profiles, brands, content_plans, posts, post_versions, calendar_events, prompt_templates, activity_log
    - Implementar políticas RLS para cada tabela conforme design
    - Habilitar RLS em todas as tabelas
    - Criar trigger para criação automática de profile após signup
    - Inserir prompt_templates iniciais para cada tipo de conteúdo (educativo, venda, storytelling, autoridade, engajamento)
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 10.1, 13.6_

- [ ] 16. Integração final e ErrorBoundary
  - [x] 16.1 Implementar ErrorBoundary e integração Sentry
    - Criar `src/views/shared/ErrorBoundary.tsx` que captura erros não tratados
    - Configurar Sentry com contexto (userId, brandId, operationType) sem dados sensíveis
    - Capturar erros de AI_Service e operações Supabase para o Sentry
    - Exibir UI de fallback com opção de retry
    - _Requirements: 11.1, 11.2, 11.3, 11.4_

  - [x] 16.2 Conectar todas as camadas e configurar TanStack Query Provider
    - Configurar QueryClientProvider no App.tsx
    - Conectar Zustand store para estado de auth global
    - Verificar que todas as views utilizam os ViewModels corretos
    - Configurar Sentry.init no entry point
    - _Requirements: 11.1_

- [x] 17. Checkpoint final - Verificar aplicação completa
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tarefas marcadas com `*` são opcionais e podem ser puladas para MVP mais rápido
- Cada tarefa referencia requirements específicos para rastreabilidade
- Checkpoints garantem validação incremental
- Property tests validam propriedades universais de corretude definidas no design
- Unit tests validam exemplos específicos e edge cases
- A aplicação utiliza TypeScript em todo o stack frontend
- RLS do Supabase garante isolamento de dados sem lógica adicional no frontend
- Prompt templates são armazenados no banco para permitir atualização sem deploy

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2", "1.3"] },
    { "id": 2, "tasks": ["2.1", "2.2"] },
    { "id": 3, "tasks": ["2.3", "15.1"] },
    { "id": 4, "tasks": ["2.4", "2.5", "2.6", "2.7", "2.8", "2.9"] },
    { "id": 5, "tasks": ["4.1", "4.2", "4.8", "4.9", "4.11", "4.12"] },
    { "id": 6, "tasks": ["4.3", "4.4"] },
    { "id": 7, "tasks": ["4.5", "4.6", "4.7", "4.10", "5.1"] },
    { "id": 8, "tasks": ["5.2", "5.3", "5.4"] },
    { "id": 9, "tasks": ["7.1", "7.2", "7.5", "7.6", "7.8", "7.9", "7.10", "7.11"] },
    { "id": 10, "tasks": ["7.3", "7.4", "7.7", "7.12"] },
    { "id": 11, "tasks": ["9.1"] },
    { "id": 12, "tasks": ["10.1", "11.1", "11.2"] },
    { "id": 13, "tasks": ["12.1", "12.2", "13.1", "13.2"] },
    { "id": 14, "tasks": ["14.1", "14.2"] },
    { "id": 15, "tasks": ["16.1", "16.2"] }
  ]
}
```

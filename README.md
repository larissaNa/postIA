# POSTIA

Aplicação web SaaS para planejamento e geração de conteúdo para redes sociais com IA (Google Gemini). Arquitetura MVVM com React/TypeScript, Supabase (Auth + PostgreSQL + RLS) e monitoramento via Sentry.

## Pré-requisitos

- **Node.js** 18+ (recomendado 20+)
- **npm** 9+
- Conta no [Supabase](https://supabase.com) (plano gratuito funciona)
- Chave de API do [Google Gemini](https://aistudio.google.com/apikey)
- (Opcional) Projeto no [Sentry](https://sentry.io) para monitoramento

## Instalação

```bash
# 1. Instalar dependências
npm install

# 2. Copiar variáveis de ambiente
cp .env.example .env
```

## Configuração do .env

Edite o arquivo `.env` com suas credenciais:

```env
# Supabase - pegue no dashboard do seu projeto em Settings > API
VITE_SUPABASE_URL=https://seu-projeto.supabase.co
VITE_SUPABASE_ANON_KEY=sua-anon-key

# Sentry - (opcional) pegue no painel do Sentry em Settings > Client Keys
VITE_SENTRY_DSN=https://seu-dsn@sentry.io/project-id

# Google Gemini AI - pegue em https://aistudio.google.com/apikey
VITE_GEMINI_API_KEY=sua-chave-gemini
```

## Configuração do Banco de Dados (Supabase)

1. Crie um novo projeto no [Supabase](https://supabase.com)
2. No painel, vá em **SQL Editor**
3. Cole e execute o conteúdo do arquivo `src/database/migration.sql`
4. Isso criará todas as tabelas, políticas RLS e dados iniciais (prompt templates)

> O arquivo de migration cria: `profiles`, `brands`, `content_plans`, `posts`, `post_versions`, `calendar_events`, `prompt_templates`, `activity_log` — todas com RLS habilitado.

## Rodar em Desenvolvimento

```bash
npm run dev
```

A aplicação estará disponível em `http://localhost:5173`

## Scripts Disponíveis

| Comando | Descrição |
|---------|-----------|
| `npm run dev` | Servidor de desenvolvimento (Vite) |
| `npm run build` | Build de produção (TypeScript + Vite) |
| `npm run preview` | Preview do build de produção |
| `npm run test` | Rodar todos os testes (154 testes) |
| `npm run test:watch` | Testes em modo watch |
| `npm run test:coverage` | Testes com relatório de cobertura |
| `npm run lint` | Verificação de lint (ESLint) |

## Rodar Testes

```bash
# Executar todos os testes uma vez
npm run test

# Modo watch (re-executa ao salvar)
npm run test:watch

# Com cobertura de código
npm run test:coverage
```

## Estrutura do Projeto

```
src/
├── views/              → Componentes React (páginas)
│   ├── auth/           → Login, Registro, Recuperar Senha
│   ├── dashboard/      → Dashboard com indicadores
│   ├── brands/         → CRUD de marcas
│   ├── content/        → Geração de conteúdo e biblioteca
│   ├── planning/       → Planejamento de conteúdo com IA
│   ├── calendar/       → Calendário editorial (drag-and-drop)
│   ├── admin/          → Painel administrativo
│   └── shared/         → Layout, Sidebar, MobileNav, ErrorBoundary
├── viewmodels/         → Custom Hooks (lógica de estado)
├── models/             → Tipos, interfaces e schemas Zod
├── services/           → AIService (Gemini), AuthService
├── repositories/       → Acesso a dados via Supabase
├── routes/             → React Router, rotas protegidas
├── lib/                → Supabase client, Sentry config
├── shared/             → Componentes UI reutilizáveis
└── database/           → Migration SQL

tests/
├── properties/         → Testes baseados em propriedades (fast-check)
└── unit/               → Testes unitários de ViewModels e serviços
```

## Fluxo de Validação

Para validar a aplicação localmente:

1. **Rode os testes** — `npm run test` (todos devem passar)
2. **Faça o build** — `npm run build` (deve compilar sem erros)
3. **Rode o dev server** — `npm run dev`
4. **Teste o fluxo**:
   - Acesse `http://localhost:5173` → redireciona para `/login`
   - Crie uma conta em `/register`
   - Após login, explore: Dashboard, Marcas, Gerar Conteúdo, Biblioteca, Planejamento, Calendário
   - O painel Admin só aparece para usuários com `role = 'admin'` na tabela `profiles`

## Funcionalidades Implementadas

- ✅ Autenticação (login/registro/recuperação de senha via Supabase Auth)
- ✅ Dashboard com indicadores e atividades recentes
- ✅ CRUD de marcas com validação de unicidade
- ✅ Geração de posts com IA (Google Gemini) por marca/plataforma/tipo
- ✅ Regeneração com histórico de versões
- ✅ Planejamento de conteúdo com IA (7/15/30 dias)
- ✅ Biblioteca de conteúdos com filtros, busca e paginação
- ✅ Calendário editorial com drag-and-drop
- ✅ Layout responsivo (mobile + desktop)
- ✅ Painel administrativo (lista de usuários)
- ✅ Isolamento de dados via RLS (Row Level Security)
- ✅ Monitoramento de erros via Sentry
- ✅ 154 testes automatizados (unitários + property-based)

## Tecnologias

| Categoria | Tecnologia |
|-----------|-----------|
| Frontend | React 19, TypeScript, Vite |
| UI | TailwindCSS 4, Shadcn UI, Lucide Icons |
| Estado | Zustand (auth), TanStack Query (dados remotos) |
| Formulários | React Hook Form + Zod |
| Roteamento | React Router DOM v7 |
| Backend | Supabase (Auth, PostgreSQL, RLS) |
| IA | Google Gemini API |
| Testes | Vitest, Testing Library, fast-check |
| Monitoramento | Sentry |

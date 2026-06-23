-- ============================================================
-- POSTIA - Database Migration
-- ============================================================
-- Cria todas as tabelas, habilita RLS, define políticas de
-- segurança e insere dados iniciais de prompt_templates.
-- ============================================================

-- ============================================================
-- 1. TABELAS
-- ============================================================

-- Profiles: perfil do usuário (criado automaticamente após signup)
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  full_name TEXT,
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Brands: marcas cadastradas pelo usuário
CREATE TABLE IF NOT EXISTS brands (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  niche TEXT NOT NULL,
  target_audience TEXT NOT NULL,
  tone_of_voice TEXT NOT NULL,
  marketing_goals TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Content Plans: planos de conteúdo gerados pela IA
CREATE TABLE IF NOT EXISTS content_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_id UUID REFERENCES brands(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  objective TEXT NOT NULL,
  period_days INTEGER NOT NULL CHECK (period_days IN (7, 15, 30)),
  plan_data JSONB NOT NULL DEFAULT '{}',
  suggested_frequency INTEGER NOT NULL DEFAULT 3,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Posts: conteúdos individuais gerados pela IA
CREATE TABLE IF NOT EXISTS posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_id UUID REFERENCES brands(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  caption TEXT NOT NULL,
  cta TEXT,
  hashtags TEXT[] DEFAULT '{}',
  visual_suggestion TEXT,
  platform TEXT NOT NULL CHECK (platform IN ('instagram', 'tiktok', 'linkedin', 'facebook', 'twitter')),
  content_type TEXT NOT NULL CHECK (content_type IN ('educativo', 'venda', 'storytelling', 'autoridade', 'engajamento')),
  topic TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'ready', 'archived')),
  current_version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Post Versions: histórico de versões de posts regenerados
CREATE TABLE IF NOT EXISTS post_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID REFERENCES posts(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  caption TEXT NOT NULL,
  cta TEXT,
  hashtags TEXT[] DEFAULT '{}',
  visual_suggestion TEXT,
  version_number INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Calendar Events: agendamento de posts no calendário editorial
CREATE TABLE IF NOT EXISTS calendar_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID REFERENCES posts(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  scheduled_date DATE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Prompt Templates: templates de prompt por tipo de conteúdo
CREATE TABLE IF NOT EXISTS prompt_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  content_type TEXT NOT NULL CHECK (content_type IN ('educativo', 'venda', 'storytelling', 'autoridade', 'engajamento')),
  template_text TEXT NOT NULL,
  description TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Activity Log: log de atividades do usuário para dashboard
CREATE TABLE IF NOT EXISTS activity_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  activity_type TEXT NOT NULL,
  entity_name TEXT,
  entity_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);


-- ============================================================
-- 2. HABILITAR ROW LEVEL SECURITY (RLS) EM TODAS AS TABELAS
-- ============================================================

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE brands ENABLE ROW LEVEL SECURITY;
ALTER TABLE content_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE post_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE calendar_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE prompt_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_log ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- 3. POLÍTICAS RLS
-- ============================================================

-- -----------------------------------------------
-- Profiles: usuário acessa apenas seu próprio perfil
-- -----------------------------------------------
CREATE POLICY "profiles_select_own" ON profiles
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "profiles_insert_own" ON profiles
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "profiles_update_own" ON profiles
  FOR UPDATE USING (auth.uid() = user_id);

-- Admin pode visualizar todos os profiles
CREATE POLICY "profiles_select_all_admin" ON profiles
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM profiles AS p WHERE p.user_id = auth.uid() AND p.role = 'admin'
    )
  );

-- -----------------------------------------------
-- Brands: usuário acessa apenas suas próprias marcas
-- -----------------------------------------------
CREATE POLICY "brands_all_own" ON brands
  FOR ALL USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- -----------------------------------------------
-- Content Plans: usuário acessa apenas seus próprios planos
-- -----------------------------------------------
CREATE POLICY "content_plans_all_own" ON content_plans
  FOR ALL USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- -----------------------------------------------
-- Posts: usuário acessa apenas seus próprios posts
-- -----------------------------------------------
CREATE POLICY "posts_all_own" ON posts
  FOR ALL USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- -----------------------------------------------
-- Post Versions: acesso via relacionamento com post (ownership)
-- -----------------------------------------------
CREATE POLICY "post_versions_all_own" ON post_versions
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM posts WHERE posts.id = post_versions.post_id AND posts.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM posts WHERE posts.id = post_versions.post_id AND posts.user_id = auth.uid()
    )
  );

-- -----------------------------------------------
-- Calendar Events: usuário acessa apenas seus próprios eventos
-- -----------------------------------------------
CREATE POLICY "calendar_events_all_own" ON calendar_events
  FOR ALL USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- -----------------------------------------------
-- Activity Log: usuário pode apenas ler suas atividades
-- -----------------------------------------------
CREATE POLICY "activity_log_select_own" ON activity_log
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "activity_log_insert_own" ON activity_log
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- -----------------------------------------------
-- Prompt Templates: leitura para todos os autenticados,
-- escrita (insert/update/delete) apenas para admin
-- -----------------------------------------------
CREATE POLICY "prompt_templates_select_authenticated" ON prompt_templates
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "prompt_templates_write_admin" ON prompt_templates
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM profiles WHERE profiles.user_id = auth.uid() AND profiles.role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles WHERE profiles.user_id = auth.uid() AND profiles.role = 'admin'
    )
  );


-- ============================================================
-- 4. TRIGGER: Criação automática de profile após signup
-- ============================================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (user_id, full_name, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    'user'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Remove trigger anterior se existir
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Cria trigger que dispara após inserção em auth.users
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================================
-- 5. PROMPT TEMPLATES INICIAIS
-- ============================================================

INSERT INTO prompt_templates (content_type, template_text, description, is_active) VALUES
(
  'educativo',
  'Você é um especialista em marketing digital. Crie um post educativo para a marca {{brand_name}} no nicho de {{niche}}.

Público-alvo: {{target_audience}}
Tom de voz: {{tone_of_voice}}
Objetivos de marketing: {{marketing_goals}}
Plataforma: {{platform}}
Tópico: {{topic}}

O post deve:
- Ensinar algo valioso ao público-alvo
- Usar linguagem acessível e didática
- Incluir dados ou exemplos práticos quando possível
- Manter o tom de voz da marca

Gere no formato JSON com os campos: title (máx 100 chars), caption (máx 2200 chars), cta (máx 150 chars), hashtags (array de 5 a 30 strings), visualSuggestion (descrição da imagem, máx 500 chars).',
  'Template para geração de conteúdo educativo que ensina e informa o público',
  true
),
(
  'venda',
  'Você é um especialista em copywriting e vendas. Crie um post de venda para a marca {{brand_name}} no nicho de {{niche}}.

Público-alvo: {{target_audience}}
Tom de voz: {{tone_of_voice}}
Objetivos de marketing: {{marketing_goals}}
Plataforma: {{platform}}
Tópico: {{topic}}

O post deve:
- Despertar desejo no público-alvo
- Apresentar benefícios claros do produto/serviço
- Incluir um CTA forte e direto
- Usar técnicas de persuasão (urgência, escassez, prova social)
- Manter o tom de voz da marca

Gere no formato JSON com os campos: title (máx 100 chars), caption (máx 2200 chars), cta (máx 150 chars), hashtags (array de 5 a 30 strings), visualSuggestion (descrição da imagem, máx 500 chars).',
  'Template para geração de conteúdo de venda com foco em conversão',
  true
),
(
  'storytelling',
  'Você é um especialista em narrativas e storytelling para marcas. Crie um post de storytelling para a marca {{brand_name}} no nicho de {{niche}}.

Público-alvo: {{target_audience}}
Tom de voz: {{tone_of_voice}}
Objetivos de marketing: {{marketing_goals}}
Plataforma: {{platform}}
Tópico: {{topic}}

O post deve:
- Contar uma história envolvente e autêntica
- Criar conexão emocional com o público
- Usar uma estrutura narrativa clara (início, meio, fim)
- Relacionar a história com a marca de forma natural
- Manter o tom de voz da marca

Gere no formato JSON com os campos: title (máx 100 chars), caption (máx 2200 chars), cta (máx 150 chars), hashtags (array de 5 a 30 strings), visualSuggestion (descrição da imagem, máx 500 chars).',
  'Template para geração de conteúdo baseado em storytelling e narrativas',
  true
),
(
  'autoridade',
  'Você é um especialista em posicionamento de marca e autoridade digital. Crie um post de autoridade para a marca {{brand_name}} no nicho de {{niche}}.

Público-alvo: {{target_audience}}
Tom de voz: {{tone_of_voice}}
Objetivos de marketing: {{marketing_goals}}
Plataforma: {{platform}}
Tópico: {{topic}}

O post deve:
- Demonstrar expertise e conhecimento profundo no assunto
- Compartilhar insights exclusivos ou perspectivas únicas
- Posicionar a marca como referência no nicho
- Incluir dados, estatísticas ou cases quando possível
- Manter o tom de voz da marca

Gere no formato JSON com os campos: title (máx 100 chars), caption (máx 2200 chars), cta (máx 150 chars), hashtags (array de 5 a 30 strings), visualSuggestion (descrição da imagem, máx 500 chars).',
  'Template para geração de conteúdo de autoridade e posicionamento',
  true
),
(
  'engajamento',
  'Você é um especialista em engajamento e interação em redes sociais. Crie um post de engajamento para a marca {{brand_name}} no nicho de {{niche}}.

Público-alvo: {{target_audience}}
Tom de voz: {{tone_of_voice}}
Objetivos de marketing: {{marketing_goals}}
Plataforma: {{platform}}
Tópico: {{topic}}

O post deve:
- Estimular interação e participação do público
- Fazer perguntas ou propor desafios
- Ser leve, divertido e compartilhável
- Incentivar comentários, salvamentos e compartilhamentos
- Manter o tom de voz da marca

Gere no formato JSON com os campos: title (máx 100 chars), caption (máx 2200 chars), cta (máx 150 chars), hashtags (array de 5 a 30 strings), visualSuggestion (descrição da imagem, máx 500 chars).',
  'Template para geração de conteúdo focado em engajamento e interação',
  true
);

-- ============================================================
-- 6. ÍNDICES PARA PERFORMANCE
-- ============================================================

CREATE INDEX IF NOT EXISTS idx_brands_user_id ON brands(user_id);
CREATE INDEX IF NOT EXISTS idx_content_plans_brand_id ON content_plans(brand_id);
CREATE INDEX IF NOT EXISTS idx_content_plans_user_id ON content_plans(user_id);
CREATE INDEX IF NOT EXISTS idx_posts_brand_id ON posts(brand_id);
CREATE INDEX IF NOT EXISTS idx_posts_user_id ON posts(user_id);
CREATE INDEX IF NOT EXISTS idx_posts_status ON posts(status);
CREATE INDEX IF NOT EXISTS idx_posts_platform ON posts(platform);
CREATE INDEX IF NOT EXISTS idx_posts_content_type ON posts(content_type);
CREATE INDEX IF NOT EXISTS idx_post_versions_post_id ON post_versions(post_id);
CREATE INDEX IF NOT EXISTS idx_calendar_events_user_id ON calendar_events(user_id);
CREATE INDEX IF NOT EXISTS idx_calendar_events_scheduled_date ON calendar_events(scheduled_date);
CREATE INDEX IF NOT EXISTS idx_calendar_events_post_id ON calendar_events(post_id);
CREATE INDEX IF NOT EXISTS idx_activity_log_user_id ON activity_log(user_id);
CREATE INDEX IF NOT EXISTS idx_activity_log_created_at ON activity_log(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_prompt_templates_content_type ON prompt_templates(content_type);
CREATE INDEX IF NOT EXISTS idx_prompt_templates_is_active ON prompt_templates(is_active);

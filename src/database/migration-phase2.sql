-- ============================================================
-- POSTIA - PHASE 2 MIGRATION
-- Produção de Conteúdo Completa
-- ============================================================
-- Novas tabelas: brand_knowledge, carousels, story_sequences,
-- idea_banks, content_versions, generation_jobs
-- Alterações: posts (rewritten_from_id, constraint threads)
-- RLS policies e índices de performance
-- ============================================================

-- ============================================================
-- 1. ALTERAÇÕES NA TABELA POSTS
-- ============================================================

-- Adicionar 'threads' à constraint de platform dos posts
ALTER TABLE posts DROP CONSTRAINT IF EXISTS posts_platform_check;
ALTER TABLE posts ADD CONSTRAINT posts_platform_check 
  CHECK (platform IN ('instagram', 'tiktok', 'linkedin', 'facebook', 'twitter', 'threads'));

-- Adicionar campo rewritten_from_id à tabela posts
ALTER TABLE posts ADD COLUMN IF NOT EXISTS rewritten_from_id UUID REFERENCES posts(id) ON DELETE SET NULL;

-- ============================================================
-- 2. NOVAS TABELAS
-- ============================================================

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
-- 3. ROW LEVEL SECURITY (RLS)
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
-- 4. ÍNDICES PARA PERFORMANCE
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

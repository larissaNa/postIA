# Tutorial de Uso — POSTIA

Guia passo a passo para usar todas as funcionalidades do sistema.

---

## 1. Criando sua Conta

1. Acesse `http://localhost:5173` (após rodar `npm run dev`)
2. Você será redirecionada para a tela de **Login**
3. Clique em **"Cadastre-se"**
4. Preencha:
   - **Email**: seu email válido
   - **Senha**: mínimo 8 caracteres, com pelo menos 1 maiúscula, 1 minúscula e 1 dígito
   - **Confirmar senha**: repita a senha
5. Clique em **"Cadastrar"**
6. Verifique seu email para confirmar a conta (o Supabase envia um link de confirmação)
7. Após confirmar, faça login com suas credenciais

> A tela mostra em tempo real quais regras de senha você já satisfez (✓ verde).

---

## 2. Dashboard

Após o login, você cai no **Dashboard** que mostra:

- **Cards de totais**: quantas marcas, planos e posts você tem
- **Posts por status**: quantos estão em Rascunho, Pronto e Arquivado
- **Atividades recentes**: suas últimas 10 ações no sistema
- **Próximos eventos**: os 5 próximos conteúdos agendados no calendário

Se ainda não tem dados, tudo aparecerá zerado — é normal no início.

---

## 3. Cadastrando sua Primeira Marca

1. No menu lateral, clique em **"Marcas"**
2. Clique no botão **"Nova Marca"**
3. Preencha os campos:
   - **Nome**: nome da marca (ex: "Minha Loja Online")
   - **Nicho**: área de atuação (ex: "Moda feminina sustentável")
   - **Público-alvo**: descreva quem é seu público (mínimo 10 caracteres)
   - **Tom de voz**: como a marca se comunica (ex: "Descontraído e inspirador")
   - **Objetivos de marketing**: o que quer alcançar (mínimo 10 caracteres)
4. Clique em **"Criar Marca"**

> Esses dados são usados pela IA para gerar conteúdo personalizado para cada marca.

---

## 4. Gerando Conteúdo com IA

1. No menu lateral, clique em **"Gerar Conteúdo"**
2. Preencha o formulário:
   - **Marca**: selecione a marca cadastrada
   - **Plataforma**: escolha onde o post será publicado (Instagram, TikTok, LinkedIn, Facebook, Twitter/X)
   - **Tipo de conteúdo**: Educativo, Venda, Storytelling, Autoridade ou Engajamento
   - **Tópico**: sobre o que será o post (ex: "Dicas de combinações de roupas para o verão")
3. Clique em **"Gerar Conteúdo"**
4. Aguarde a IA processar (leva alguns segundos)
5. O resultado mostra:
   - **Título** do post
   - **Legenda** completa
   - **CTA** (call-to-action)
   - **Hashtags** sugeridas
   - **Sugestão visual** (descrição de imagem/vídeo)

### Ações após gerar:

- **"Salvar e ir para Biblioteca"** — salva como rascunho e vai para a lista de posts
- **"Regenerar"** — gera uma nova versão (a anterior fica salva no histórico)
- **"Editar"** — edita manualmente o conteúdo antes de salvar

---

## 5. Planejamento de Conteúdo

1. No menu lateral, clique em **"Planejamento"**
2. Preencha:
   - **Marca**: selecione qual marca
   - **Objetivo**: o que quer alcançar com esse plano (ex: "Lançar coleção de inverno")
   - **Período**: 7, 15 ou 30 dias
3. Clique em **"Gerar Plano"**
4. A IA retorna um plano com:
   - Ideias de conteúdo agrupadas por categoria (Educativo, Venda, etc.)
   - Dia sugerido para cada ideia
   - Frequência de postagem recomendada (posts/semana)
5. Clique em **"Ver detalhes completos"** para ver o plano salvo

---

## 6. Biblioteca de Conteúdos

1. No menu lateral, clique em **"Biblioteca"**
2. Aqui você vê todos os posts gerados, com:
   - **Filtros**: por marca, plataforma, tipo, status e datas
   - **Busca**: por título, legenda ou hashtags
   - **Paginação**: 12 posts por página

### Ações disponíveis em cada post:

- **Alterar status**: mude entre Rascunho → Pronto → Arquivado usando o dropdown
- **Excluir**: remove o post (com confirmação)
- **Clicar no título**: abre os detalhes completos + histórico de versões

---

## 7. Detalhes do Post

Ao clicar em um post na Biblioteca, você vê:

- Todos os campos (título, legenda, CTA, hashtags, sugestão visual)
- Metadados (plataforma, tipo, tópico, versão atual, datas)
- **Histórico de versões**: todas as versões anteriores (quando você usou "Regenerar")

---

## 8. Calendário Editorial

1. No menu lateral, clique em **"Calendário"**
2. Você vê uma grade mensal com os conteúdos agendados
3. Navegue entre meses com as setas **← →**

### Como agendar conteúdo:

- **Arrastar e soltar (drag-and-drop)**: arraste um evento para outra data para reagendar
- Se o arraste falhar (erro de rede), o evento volta automaticamente para a data original

### Ver detalhes de um evento:

- Clique em qualquer evento no calendário para ver os detalhes do post associado

---

## 9. Gerenciando Marcas

Na página **Marcas** você pode:

- **Editar**: clique no botão "Editar" de uma marca para alterar qualquer campo
- **Excluir**: clique em "Excluir" — um diálogo avisa que planos, posts e eventos associados serão removidos

> O nome da marca é único (não aceita duplicatas, nem com variação de maiúsculas/minúsculas).

---

## 10. Painel Administrativo

> Acessível apenas para usuários com `role = 'admin'` no banco de dados.

### Como se tornar admin (para testes):

1. No Supabase, vá em **Table Editor** → tabela `profiles`
2. Encontre seu registro (pela coluna `user_id`)
3. Altere o campo `role` de `"user"` para `"admin"`
4. Salve

Após isso, o link **"Admin"** aparece no menu lateral.

### O que o painel mostra:

- Lista paginada de todos os usuários da plataforma
- Nome, email e data de cadastro de cada um

---

## 11. Recuperação de Senha

1. Na tela de Login, clique em **"Esqueceu sua senha?"**
2. Digite seu email
3. Clique em **"Enviar link de recuperação"**
4. O sistema sempre mostra a mesma mensagem de sucesso (por segurança, não revela se o email existe)
5. Se o email existir, você receberá um link para redefinir a senha

---

## 12. Responsividade

A aplicação funciona em qualquer dispositivo:

- **Desktop** (≥768px): sidebar fixa à esquerda + conteúdo à direita
- **Mobile** (<768px): menu hamburger no topo, layout em coluna única, botões com área de toque de 44×44px

---

## 13. Brand Knowledge (Conhecimento da Marca)

O Brand Knowledge permite que a IA conheça profundamente sua marca, gerando conteúdo muito mais personalizado.

### Como configurar:

1. Vá em **"Marcas"** no menu lateral
2. Clique na marca desejada e acesse **"Brand Knowledge"** (ou navegue para `/brands/{id}/knowledge`)
3. Preencha os 9 campos obrigatórios:
   - **Descrição**: descrição detalhada da marca (10-2000 caracteres)
   - **Diferenciais**: o que torna a marca única (10-1000 caracteres)
   - **Produtos**: principais produtos oferecidos (10-1000 caracteres)
   - **Serviços**: serviços prestados pela marca (10-1000 caracteres)
   - **FAQ**: perguntas frequentes (10-2000 caracteres)
   - **Concorrentes**: principais concorrentes (10-1000 caracteres)
   - **Personalidade da Marca**: tom e personalidade (10-1000 caracteres)
   - **Termos Proibidos**: palavras que NUNCA devem aparecer no conteúdo, separadas por vírgula (3-1000 caracteres)
   - **Termos Preferidos**: palavras que devem ser priorizadas, separadas por vírgula (3-1000 caracteres)
4. Clique em **"Criar Brand Knowledge"**

### Para testar:

1. Crie um Brand Knowledge com termos proibidos (ex: "barato, grátis, promoção")
2. Gere um post ou carrossel para essa marca
3. Verifique que os termos proibidos NÃO aparecem no conteúdo gerado
4. Verifique que o tom e personalidade estão refletidos na geração

> Se a marca já possui Brand Knowledge, o formulário carrega no modo de edição automaticamente.

---

## 14. Gerando Carrosséis

1. No menu lateral, clique em **"Gerar Carrossel"**
2. Preencha:
   - **Marca**: selecione a marca
   - **Tema**: sobre o que será o carrossel (3-500 caracteres)
3. Clique em **"Gerar Carrossel"**
4. Aguarde a IA processar
5. O resultado mostra **5 slides** com estrutura narrativa:
   - **Slide 1 — Gancho**: hook para capturar atenção
   - **Slide 2 — Problema**: contextualização do problema
   - **Slide 3 — Erro Comum**: erro que o público comete
   - **Slide 4 — Solução**: resolução proposta
   - **Slide 5 — CTA**: chamada para ação

### Para testar:

1. Gere um carrossel com tema curto (ex: "Marketing digital")
2. Verifique que os 5 slides foram gerados com títulos e textos
3. Tente um tema com menos de 3 caracteres — deve mostrar erro de validação
4. Tente sem selecionar marca — deve mostrar erro de validação
5. Clique em **"Gerar Novo Carrossel"** para gerar outra versão

---

## 15. Gerando Stories

1. No menu lateral, clique em **"Gerar Stories"**
2. Preencha:
   - **Marca**: selecione a marca
   - **Tema**: sobre o que serão os stories (máx. 500 caracteres)
   - **Quantidade**: use o slider para escolher entre 3 e 8 stories
3. Clique em **"Gerar Stories"**
4. Cada story mostra:
   - **Texto** do story
   - **Interação** associada (pode ser um destes tipos):
     - **Enquete**: pergunta + 2 opções de resposta
     - **Caixa de Perguntas**: uma pergunta aberta
     - **CTA**: texto + botão com label

### Para testar:

1. Gere com 3 stories (mínimo) e depois com 8 (máximo)
2. Verifique que as interações são distribuídas (nem todos iguais)
3. Verifique que cada story tem uma posição numerada (1, 2, 3...)
4. Tente colocar quantidade fora do range (2 ou 9) — deve impedir

---

## 16. Banco de Ideias

1. No menu lateral, clique em **"Banco de Ideias"**
2. Preencha:
   - **Marca**: selecione a marca
   - **Período**: 7 dias, 15 dias ou 30 dias (botões de seleção)
   - **Quantidade**: número de ideias entre 10 e 50
3. Clique em **"Gerar Banco de Ideias"**
4. Aguarde (pode demorar mais que o normal, uma mensagem especial aparece)
5. As ideias aparecem em lista com:
   - **Título** de cada ideia
   - **Descrição** breve
   - **Categoria** (badge colorido)

### Filtro por categoria:

- Use os botões **"Todas"**, **"Educativo"**, **"Venda"**, **"Storytelling"**, **"Autoridade"**, **"Engajamento"** para filtrar
- O contador atualiza mostrando quantas ideias existem na categoria selecionada

### Para testar:

1. Gere 10 ideias para 7 dias
2. Verifique que aparecem no mínimo 3 categorias diferentes
3. Use o filtro de categoria e confirme que filtra corretamente
4. Gere 50 ideias para 30 dias e verifique que todas são únicas (sem repetição)
5. Tente quantidade abaixo de 10 ou acima de 50 — deve bloquear

---

## 17. Reescrita de Conteúdo

Permite adaptar um post existente para outra plataforma, mantendo a essência mas ajustando formato e tom.

1. No menu lateral, clique em **"Reescrever"**
2. Preencha:
   - **Post Original**: selecione um post existente da lista (mostra título + plataforma)
   - **Plataforma de Destino**: escolha entre Instagram, TikTok, LinkedIn, Facebook, Twitter/X, Threads
3. Clique em **"Reescrever Conteúdo"**
4. O resultado mostra o post adaptado com:
   - Link para o post original (com indicação da transformação: origem → destino)
   - Título, Legenda, CTA, Hashtags e Sugestão Visual adaptados

### Para testar:

1. Gere primeiro um post para Instagram (via "Gerar Conteúdo")
2. Na tela de Reescrita, selecione esse post
3. Escolha "LinkedIn" como destino — note que "Instagram" aparece desabilitada no dropdown
4. Verifique que o tom mudou (LinkedIn é mais formal, Instagram mais descontraído)
5. Tente selecionar a mesma plataforma de origem — deve estar bloqueada
6. Verifique na Biblioteca que um novo post foi criado com referência ao original

---

## 18. Histórico de Versões

Todo conteúdo gerado (posts, carrosséis, stories) mantém um histórico de versões.

### Como acessar:

- Na Biblioteca, clique num post → vá em detalhes → acesse **"Histórico de Versões"**
- URL: `/content/{tipo}/{id}/versions`

### O que você vê:

- Lista de versões ordenada da mais recente para a mais antiga
- Cada versão mostra: **número**, **tipo de ação** (Gerado, Editado, Reescrito, Regenerado) e **data**
- A versão mais recente é marcada como **"Atual"**

### Restaurar uma versão anterior:

1. Clique em **"Restaurar"** na versão desejada
2. Um diálogo de confirmação aparece explicando que o conteúdo atual será substituído
3. Confirme para restaurar — isso cria uma nova versão no histórico

### Para testar:

1. Gere um post, depois regenere-o (isso cria versão 1 e 2)
2. Acesse o histórico e verifique que ambas versões aparecem
3. Restaure a versão 1 — verifique que uma versão 3 foi criada com os dados da versão 1
4. A versão 3 agora aparece como "Atual"

---

## 19. Fila de Geração

Toda geração de conteúdo passa por uma fila que controla a concorrência (máximo 3 gerações simultâneas).

1. No menu lateral, clique em **"Fila de Geração"**
2. Você vê:
   - **Contadores**: quantos jobs estão Pendentes e Processando
   - **Lista de jobs**: cada um mostrando tipo, status, tempo e posição na fila

### Status possíveis:

| Status | Significado |
|--------|-------------|
| **Pendente** | Na fila, aguardando vez (mostra posição) |
| **Processando** | Em execução agora (mostra indicador animado) |
| **Concluído** | Finalizado com sucesso |
| **Falhou** | Erro ocorreu (mostra mensagem de erro) |

### Para testar:

1. Gere vários conteúdos em sequência rápida (carrossel + stories + banco de ideias)
2. Vá imediatamente para a Fila de Geração
3. Verifique que no máximo 3 aparecem como "Processando"
4. Os demais ficam como "Pendente" com posição na fila
5. Aguarde e verifique que conforme um termina, o próximo inicia (FIFO)
6. Se algum falhar, verifique que mostra a mensagem de erro

---

## 20. Planejamento Inteligente (IA)

Gera automaticamente um calendário completo de 30 dias com posts, carrosséis e stories.

1. No menu lateral, clique em **"Planejamento IA"**
2. Preencha:
   - **Marca**: selecione a marca
   - **Objetivo de Marketing**: descreva o objetivo (10-1000 caracteres)
   - **Posts**: quantidade de posts (5-30, padrão 10)
   - **Carrosséis**: quantidade de carrosséis (2-15, padrão 5)
   - **Stories**: quantidade de stories (2-15, padrão 5)
3. Observe o **tempo estimado** atualizando em tempo real conforme altera as quantidades (fórmula: 15 segundos × total de itens)
4. Clique em **"Gerar Planejamento"**
5. Aguarde — um indicador de progresso mostra o tempo estimado
6. Após concluir, os conteúdos são salvos individualmente na Biblioteca

### Para testar:

1. Gere com as quantidades mínimas (5 posts + 2 carrosséis + 2 stories = 9 itens)
2. O tempo estimado deve mostrar ~2min 15s (9 × 15s)
3. Verifique que o indicador de progresso aparece durante a geração
4. Após gerar, vá na Biblioteca e confirme que os conteúdos foram salvos
5. Tente um objetivo com menos de 10 caracteres — deve mostrar erro
6. Tente posts acima de 30 — deve bloquear

---

## Pré-requisitos para Testar a Fase 2

Antes de testar as novas funcionalidades, execute a migration no Supabase:

### 1. Executar Migration no Supabase

1. Acesse o painel do seu projeto Supabase
2. Vá em **SQL Editor**
3. Cole o conteúdo do arquivo `src/database/migration-phase2.sql`
4. Execute o SQL
5. Verifique que as novas tabelas foram criadas:
   - `brand_knowledge`
   - `carousels`
   - `story_sequences`
   - `idea_banks`
   - `content_versions`
   - `generation_jobs`

### 2. Verificar alterações na tabela posts

A migration adiciona a coluna `rewritten_from_id` à tabela `posts`. Verifique:
- Vá em **Table Editor** → tabela `posts`
- Confirme que a coluna `rewritten_from_id` existe (pode ser NULL)

### 3. Ordem recomendada para testar

```
1. Executar migration SQL
2. Cadastrar Brand Knowledge para uma marca existente
3. Gerar um Carrossel (verifica Brand Knowledge + carrossel)
4. Gerar Stories (verifica distribuição de interações)
5. Gerar Banco de Ideias (verifica categorias + filtro)
6. Reescrever um post (verifica adaptação cross-platform)
7. Verificar Histórico de Versões (nos conteúdos gerados)
8. Verificar Fila de Geração (gerar vários rapidamente)
9. Gerar Planejamento Inteligente (verificar calendário)
```

---

## Dicas

- Comece cadastrando pelo menos **1 marca** antes de gerar conteúdo
- Quanto mais detalhado o **público-alvo** e **tom de voz**, melhor a IA gera
- Configure o **Brand Knowledge** para resultados ainda melhores — inclua termos proibidos e preferidos
- Use o **Banco de Ideias** para ter inspiração antes de gerar posts individuais
- Use o **Planejamento Inteligente** para gerar um mês inteiro de conteúdo de uma vez
- A **Reescrita** permite reaproveitar conteúdo bom em outras plataformas sem esforço
- Acompanhe a **Fila de Geração** quando fizer múltiplas gerações simultaneamente
- O **Histórico de Versões** permite voltar atrás se uma regeneração não ficou boa
- Organize seus posts no **Calendário** para manter uma rotina de publicação
- Altere status para **"Pronto"** quando o conteúdo estiver aprovado para publicar

---

## Resumo do Fluxo Ideal (Completo)

```
Cadastrar Marca → Brand Knowledge → Gerar Plano IA → Gerar Posts/Carrosséis/Stories → Reescrever para outras plataformas → Organizar no Calendário → Publicar
```

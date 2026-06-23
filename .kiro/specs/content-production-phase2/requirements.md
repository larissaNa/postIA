# Requirements Document

## Introduction

A Fase 2 — Produção de Conteúdo Completa transforma o sistema Postia de um "gerador de posts" em uma central de criação de conteúdo. Esta fase adiciona oito funcionalidades principais: geração de carrosséis multi-slide, criação de sequências de stories interativos parametrizáveis, banco de ideias em massa com proteção contra duplicidade, reescrita de conteúdo entre plataformas (com suporte expandido), aprendizado profundo da marca com campos avançados, versionamento de conteúdo, fila de geração assíncrona e planejamento inteligente de calendário. Todas as funcionalidades utilizam a Google Gemini API para geração de conteúdo e integram com o contexto da marca (Brand) já existente no sistema, agora enriquecido com a nova tabela brand_knowledge expandida.

## Glossary

- **Application**: A aplicação web Postia (Social AI Manager)
- **User**: Pessoa autenticada que utiliza a Application
- **Brand**: Entidade que representa uma marca cadastrada pelo User, contendo nome, nicho, público-alvo, tom de voz e objetivos de marketing
- **Brand_Knowledge**: Registro de conhecimento profundo da marca contendo descrição, diferenciais, produtos, serviços, FAQ, concorrentes, personalidade da marca, termos proibidos e termos preferidos, vinculado a uma Brand
- **AI_Service**: Serviço de inteligência artificial (Google Gemini API) responsável por gerar conteúdos
- **Carousel**: Conteúdo composto por múltiplos slides (5 slides) gerado pela IA com estrutura narrativa (gancho, problema, erro comum, solução, CTA)
- **Carousel_Slide**: Slide individual dentro de um Carousel, contendo número de posição, título e texto do corpo
- **Story_Sequence**: Sequência de 3 a 8 stories gerados pela IA, com quantidade parametrizável pelo User, contendo elementos interativos (enquete, caixa de perguntas, CTA)
- **Story_Item**: Item individual dentro de uma Story_Sequence, contendo número de posição, texto, tipo de interação e opções de interação
- **Idea_Bank**: Conjunto de ideias de conteúdo geradas em massa pela IA para uma Brand e período específico, com proteção contra duplicidade
- **Idea_Item**: Ideia individual dentro de um Idea_Bank, contendo título, descrição e categoria de conteúdo
- **Rewrite_Service**: Funcionalidade do AI_Service que transforma conteúdo de uma plataforma para outra adaptando tom, formato e estrutura
- **Source_Platform**: Plataforma de origem do conteúdo a ser reescrito
- **Target_Platform**: Plataforma de destino para o conteúdo reescrito
- **Content_Version**: Registro histórico de uma versão específica de um conteúdo (post, carrossel, story ou ideia), contendo os dados completos e a ação que originou a versão
- **Generation_Job**: Registro de um trabalho de geração na fila de processamento, contendo tipo, status, payload e resultado
- **Smart_Planning**: Funcionalidade que gera automaticamente um calendário de conteúdo de 30 dias baseado em um objetivo do User, conectando todas as funcionalidades de geração da Fase 2
- **Planning_Calendar**: Calendário gerado pelo Smart_Planning contendo posts, carrosséis e stories distribuídos em 30 dias

## Requirements

### Requirement 1: Geração de Carrosséis

**User Story:** Como um User, eu quero gerar carrosséis completos informando apenas um tema, para que eu possa criar conteúdo educativo multi-slide de forma rápida e consistente.

#### Acceptance Criteria

1. WHEN o User envia uma solicitação de geração de carrossel com Brand e tema, THE AI_Service SHALL gerar um Carousel contendo exatamente 5 Carousel_Slides com a seguinte estrutura: Slide 1 — Gancho (hook para capturar atenção), Slide 2 — Problema (contextualização do problema), Slide 3 — Erro Comum (erro que o público comete), Slide 4 — Solução (resolução proposta), Slide 5 — CTA (chamada para ação); cada Carousel_Slide SHALL conter um título de no máximo 80 caracteres e um texto de corpo de no máximo 300 caracteres
2. WHEN o AI_Service conclui a geração de um Carousel, THE Application SHALL salvar o Carousel como um único registro de conteúdo associado à Brand e ao User, contendo todos os 5 slides em formato estruturado
3. WHEN o User visualiza um Carousel salvo, THE Application SHALL exibir todos os 5 slides em sequência, mostrando o número do slide, título e texto de cada Carousel_Slide
4. WHEN o User solicita geração de carrossel, THE AI_Service SHALL incorporar o contexto completo da Brand (nome, nicho, público-alvo, tom de voz, objetivos de marketing) e o Brand_Knowledge associado (quando disponível) no prompt de geração
5. IF o AI_Service falha ao gerar um Carousel ou não responde dentro de 60 segundos, THEN THE Application SHALL exibir uma mensagem de erro indicando a falha e permitir que o User tente novamente sem limite de tentativas consecutivas
6. WHILE o AI_Service está gerando um Carousel, THE Application SHALL exibir um indicador de carregamento ao User dentro de 1 segundo após o envio da solicitação
7. IF o User envia uma solicitação de carrossel com Brand ausente ou tema vazio, THEN THE Application SHALL exibir erros de validação indicando os campos ausentes e impedir o envio ao AI_Service
8. THE Application SHALL limitar o tema do carrossel a no mínimo 3 caracteres e no máximo 500 caracteres

### Requirement 2: Geração de Sequências de Stories

**User Story:** Como um User, eu quero gerar sequências de stories interativos com quantidade parametrizável, para que eu possa criar conteúdo engajador com enquetes, perguntas e CTAs adaptado à necessidade de cada campanha.

#### Acceptance Criteria

1. WHEN o User envia uma solicitação de geração de stories com Brand, tema e quantidade desejada (entre 3 e 8), THE AI_Service SHALL gerar uma Story_Sequence contendo a quantidade solicitada de Story_Items, onde cada Story_Item inclui texto do story (máximo 280 caracteres) e um tipo de interação (enquete, caixa de perguntas ou CTA)
2. THE Application SHALL permitir que o User informe a quantidade de stories desejada, restringindo o valor entre 3 e 8 (inclusive), com valor padrão de 4
3. WHEN o AI_Service gera uma Story_Sequence, THE AI_Service SHALL distribuir os tipos de interação entre os Story_Items, incluindo pelo menos uma enquete, pelo menos uma caixa de perguntas e pelo menos um CTA na sequência
4. WHEN uma enquete é gerada como parte de um Story_Item, THE AI_Service SHALL incluir a pergunta da enquete (máximo 140 caracteres) e exatamente 2 opções de resposta (cada opção com máximo 25 caracteres)
5. WHEN uma caixa de perguntas é gerada como parte de um Story_Item, THE AI_Service SHALL incluir o texto da pergunta aberta direcionada ao público (máximo 140 caracteres)
6. WHEN um CTA é gerado como parte de um Story_Item, THE AI_Service SHALL incluir o texto da chamada para ação (máximo 140 caracteres) e o rótulo do botão de ação (máximo 30 caracteres)
7. WHEN o AI_Service conclui a geração de uma Story_Sequence, THE Application SHALL salvar a Story_Sequence como um único registro de conteúdo associado à Brand e ao User, contendo todos os Story_Items em formato estruturado junto com a quantidade solicitada
8. WHEN o User visualiza uma Story_Sequence salva, THE Application SHALL exibir todos os stories em sequência, mostrando o número, texto e elemento de interação de cada Story_Item
9. WHEN o User solicita geração de stories, THE AI_Service SHALL incorporar o contexto completo da Brand (nome, nicho, público-alvo, tom de voz, objetivos de marketing) e o Brand_Knowledge associado (quando disponível) no prompt de geração
10. IF o AI_Service falha ao gerar uma Story_Sequence ou não responde dentro de 60 segundos, THEN THE Application SHALL exibir uma mensagem de erro indicando a falha e permitir que o User tente novamente
11. IF o User envia uma solicitação de stories com Brand ausente, tema vazio ou quantidade fora do intervalo permitido (3 a 8), THEN THE Application SHALL exibir erros de validação indicando os campos inválidos e impedir o envio ao AI_Service
12. THE Application SHALL limitar o tema dos stories a no máximo 500 caracteres
13. WHILE o AI_Service está gerando uma Story_Sequence, THE Application SHALL exibir um indicador de carregamento ao User

### Requirement 3: Banco de Ideias

**User Story:** Como um User, eu quero gerar um banco com até 50 ideias de conteúdo para uma marca sem duplicidade, para que eu possa ter um estoque de sugestões únicas disponíveis para planejamento futuro.

#### Acceptance Criteria

1. WHEN o User envia uma solicitação de banco de ideias com Brand, período (7, 15 ou 30 dias) e quantidade (entre 10 e 50), THE AI_Service SHALL gerar a quantidade solicitada de Idea_Items, cada uma contendo título (máximo 100 caracteres), descrição resumida (máximo 200 caracteres) e categoria de conteúdo (Educativo, Venda, Storytelling, Autoridade ou Engajamento)
2. WHEN o AI_Service gera Idea_Items para um Idea_Bank, THE AI_Service SHALL garantir que cada Idea_Item apresente uma combinação única de tema e abordagem, evitando repetição de títulos idênticos e de propostas de conteúdo que cubram o mesmo assunto com a mesma perspectiva dentro do mesmo Idea_Bank
3. WHEN o AI_Service conclui a geração do banco de ideias, THE Application SHALL salvar o Idea_Bank como um registro associado à Brand e ao User, contendo todas as Idea_Items geradas, o período selecionado e a quantidade solicitada
4. WHEN o User visualiza um Idea_Bank, THE Application SHALL exibir a lista de Idea_Items mostrando título, descrição e categoria de cada ideia
5. WHEN o User solicita geração de banco de ideias, THE AI_Service SHALL incorporar o contexto completo da Brand e o Brand_Knowledge associado (quando disponível) no prompt de geração
6. THE Application SHALL restringir a seleção de período a exatamente 7, 15 ou 30 dias
7. THE Application SHALL restringir a quantidade de ideias a um valor entre 10 e 50 (inclusive)
8. WHEN o User filtra ideias por categoria, THE Application SHALL exibir apenas as Idea_Items cuja categoria corresponde ao filtro selecionado
9. IF o AI_Service falha ao gerar o banco de ideias ou não responde dentro de 90 segundos, THEN THE Application SHALL exibir uma mensagem de erro indicando a falha e permitir que o User tente novamente
10. IF o User envia uma solicitação com Brand ausente, período inválido ou quantidade fora do intervalo permitido, THEN THE Application SHALL exibir erros de validação indicando os campos inválidos e impedir o envio ao AI_Service
11. WHILE o AI_Service está gerando o banco de ideias, THE Application SHALL exibir um indicador de carregamento ao User com uma mensagem indicando que a geração pode demorar mais que o normal devido à quantidade de ideias
12. WHEN o AI_Service gera Idea_Items para um Idea_Bank, THE AI_Service SHALL distribuir as ideias entre pelo menos 3 das 5 categorias disponíveis, evitando concentrar todas as ideias em uma única categoria

### Requirement 4: Reescrita de Conteúdo entre Plataformas

**User Story:** Como um User, eu quero transformar um conteúdo existente de uma plataforma para outra, para que eu possa adaptar meus posts para diferentes redes sociais sem criar do zero.

#### Acceptance Criteria

1. WHEN o User seleciona um Post existente e escolhe uma Target_Platform diferente da plataforma original, THE AI_Service SHALL reescrever o conteúdo adaptando tom, formato e estrutura para a Target_Platform selecionada, gerando título (máximo 100 caracteres), legenda (respeitando o limite da Target_Platform), CTA (máximo 150 caracteres), hashtags (array de 5 a 30 hashtags) e sugestão visual (máximo 500 caracteres)
2. THE Application SHALL suportar as seguintes plataformas para reescrita: LinkedIn, Instagram, TikTok, Facebook, Twitter/X e Threads
3. THE Application SHALL suportar transformações entre todas as combinações possíveis de Source_Platform e Target_Platform distintas entre as plataformas suportadas (LinkedIn, Instagram, TikTok, Facebook, Twitter/X, Threads)
4. WHEN o AI_Service reescreve um Post para Instagram, THE AI_Service SHALL adaptar o conteúdo para tom mais visual e casual, reduzir a legenda para no máximo 2200 caracteres, adicionar hashtags relevantes e incluir sugestão de visual
5. WHEN o AI_Service reescreve um Post para TikTok, THE AI_Service SHALL adaptar o conteúdo para formato de roteiro de vídeo curto com legenda de no máximo 2200 caracteres, tom informal e dinâmico, com ganchos de abertura e CTA de engajamento
6. WHEN o AI_Service reescreve um Post para LinkedIn, THE AI_Service SHALL adaptar o conteúdo para tom profissional e informativo com legenda de no máximo 3000 caracteres, expandir argumentos, adicionar dados de contexto e estruturar em parágrafos
7. WHEN o AI_Service reescreve um Post para Facebook, THE AI_Service SHALL adaptar o conteúdo para tom conversacional com legenda entre 100 e 1000 caracteres, com perguntas de engajamento e formato adequado ao feed
8. WHEN o AI_Service reescreve um Post para Twitter/X, THE AI_Service SHALL adaptar o conteúdo para formato conciso (até 280 caracteres por tweet), tom direto, com uso estratégico de hashtags e possibilidade de thread (máximo 10 tweets)
9. WHEN o AI_Service reescreve um Post para Threads, THE AI_Service SHALL adaptar o conteúdo para formato conversacional e autêntico, tom pessoal, com legenda entre 100 e 500 caracteres e linguagem de comunidade
10. WHEN o AI_Service conclui a reescrita, THE Application SHALL salvar o conteúdo reescrito como um novo Post associado à mesma Brand e ao User, com a Target_Platform como plataforma e referência ao Post original (rewritten_from_id)
11. WHEN o User visualiza um Post reescrito, THE Application SHALL indicar que o Post foi gerado por reescrita e exibir um link para o Post original
12. WHEN o User solicita reescrita, THE AI_Service SHALL incorporar o contexto completo da Brand e o Brand_Knowledge associado (quando disponível) no prompt de reescrita
13. IF o AI_Service falha ao reescrever o Post ou não responde dentro de 60 segundos, THEN THE Application SHALL exibir uma mensagem de erro indicando a falha e permitir que o User tente novamente
14. IF o User tenta reescrever um Post para a mesma plataforma de origem, THEN THE Application SHALL exibir uma mensagem de erro indicando que a plataforma de destino deve ser diferente da plataforma de origem
15. WHILE o AI_Service está reescrevendo um Post, THE Application SHALL exibir um indicador de carregamento ao User

### Requirement 5: Aprendizado da Marca (Brand Knowledge)

**User Story:** Como um User, eu quero cadastrar informações detalhadas sobre minha marca (descrição, diferenciais, produtos, serviços, FAQ, concorrentes, personalidade, termos proibidos e termos preferidos), para que toda geração de conteúdo utilize esse contexto e produza resultados mais precisos, alinhados com a identidade da marca e evitando termos inadequados.

#### Acceptance Criteria

1. WHEN o User envia um formulário de Brand_Knowledge com descrição, diferenciais, produtos, serviços, FAQ, concorrentes, personalidade da marca, termos proibidos e termos preferidos para uma Brand, THE Application SHALL criar um registro de Brand_Knowledge associado à Brand selecionada, onde todos os campos (descrição, diferenciais, produtos, serviços, FAQ, concorrentes, personalidade da marca, termos proibidos e termos preferidos) são obrigatórios
2. WHEN o User atualiza o formulário de Brand_Knowledge de uma Brand existente, THE Application SHALL atualizar o registro de Brand_Knowledge correspondente com os novos valores, mantendo os campos não alterados com seus valores anteriores
3. IF o User tenta criar um Brand_Knowledge para uma Brand que já possui um registro de Brand_Knowledge, THEN THE Application SHALL redirecionar o User para o formulário de edição do Brand_Knowledge existente ao invés de criar um registro duplicado
4. WHEN o User visualiza os detalhes de uma Brand, THE Application SHALL exibir os dados do Brand_Knowledge associado (descrição, diferenciais, produtos, serviços, FAQ, concorrentes, personalidade da marca, termos proibidos e termos preferidos), ou um estado vazio indicando que o conhecimento da marca ainda não foi preenchido
5. WHEN qualquer funcionalidade de geração de conteúdo (Post, Carousel, Story_Sequence, Idea_Bank, reescrita) é acionada para uma Brand que possui Brand_Knowledge, THE AI_Service SHALL incorporar descrição, diferenciais, produtos, serviços, FAQ, concorrentes, personalidade da marca, termos proibidos e termos preferidos no contexto do prompt de geração
6. WHEN o Brand_Knowledge contém termos proibidos (forbidden_terms), THE AI_Service SHALL garantir que nenhum dos termos proibidos apareça no conteúdo gerado para a Brand correspondente, onde cada termo proibido é separado por vírgula no campo forbidden_terms
7. WHEN o Brand_Knowledge contém termos preferidos (preferred_terms), THE AI_Service SHALL incluir pelo menos um dos termos preferidos no conteúdo gerado para a Brand correspondente quando contextualmente aplicável, onde cada termo preferido é separado por vírgula no campo preferred_terms
8. WHEN qualquer funcionalidade de geração de conteúdo é acionada para uma Brand que não possui Brand_Knowledge, THE AI_Service SHALL gerar o conteúdo utilizando apenas os campos básicos da Brand (nome, nicho, público-alvo, tom de voz, objetivos de marketing)
9. THE Application SHALL aplicar os seguintes limites de comprimento para campos de Brand_Knowledge: descrição entre 10 e 2000 caracteres, diferenciais entre 10 e 1000 caracteres, produtos entre 10 e 1000 caracteres, serviços entre 10 e 1000 caracteres, FAQ entre 10 e 2000 caracteres, concorrentes entre 10 e 1000 caracteres, personalidade da marca entre 10 e 1000 caracteres, termos proibidos entre 3 e 1000 caracteres, termos preferidos entre 3 e 1000 caracteres
10. IF o User envia um formulário de Brand_Knowledge com qualquer campo ausente ou fora dos limites de comprimento definidos no critério 9, THEN THE Application SHALL exibir erros de validação indicando cada campo inválido com o motivo (ausente ou fora dos limites) e impedir a criação ou atualização do registro
11. WHILE RLS está ativo, THE Application SHALL garantir que um User pode apenas visualizar e editar Brand_Knowledge de Brands associadas ao seu próprio perfil
12. THE Application SHALL armazenar Brand_Knowledge na tabela brand_knowledge com os campos: id (UUID), brand_id (referência à Brand), description (texto), differentials (texto), products (texto), services (texto), faq (texto), competitors (texto), brand_personality (texto), forbidden_terms (texto), preferred_terms (texto), created_at e updated_at
13. THE Application SHALL interpretar os campos forbidden_terms e preferred_terms como listas de termos separados por vírgula, onde cada termo individual possui entre 2 e 100 caracteres após remoção de espaços em branco nas extremidades

### Requirement 6: Armazenamento e Estrutura de Dados da Fase 2

**User Story:** Como um User, eu quero que todos os novos tipos de conteúdo (carrosséis, stories, banco de ideias, versões e jobs de geração) sejam armazenados de forma estruturada, para que eu possa acessá-los e gerenciá-los na biblioteca de conteúdos.

#### Acceptance Criteria

1. THE Application SHALL armazenar Carousels em uma tabela carousels com os campos: id (UUID, chave primária), brand_id (UUID, referência à Brand com ON DELETE CASCADE), user_id (UUID, referência ao User com ON DELETE CASCADE), theme (texto do tema, máximo 500 caracteres), slides (JSONB contendo array de 5 slides com posição inteiro 1-5, título texto e texto do corpo), created_at (TIMESTAMPTZ) e updated_at (TIMESTAMPTZ)
2. THE Application SHALL armazenar Story_Sequences em uma tabela story_sequences com os campos: id (UUID, chave primária), brand_id (UUID, referência à Brand com ON DELETE CASCADE), user_id (UUID, referência ao User com ON DELETE CASCADE), theme (texto do tema, máximo 500 caracteres), story_count (inteiro com CHECK entre 3 e 8), stories (JSONB contendo array de stories com posição inteiro, texto, tipo de interação e opções), created_at (TIMESTAMPTZ) e updated_at (TIMESTAMPTZ)
3. THE Application SHALL armazenar Idea_Banks em uma tabela idea_banks com os campos: id (UUID, chave primária), brand_id (UUID, referência à Brand com ON DELETE CASCADE), user_id (UUID, referência ao User com ON DELETE CASCADE), period_days (inteiro com CHECK em 7, 15 ou 30), quantity (inteiro com CHECK entre 10 e 50), ideas (JSONB contendo array de ideias com título, descrição e categoria), created_at (TIMESTAMPTZ) e updated_at (TIMESTAMPTZ)
4. THE Application SHALL armazenar Brand_Knowledge na tabela brand_knowledge com os campos: id (UUID, chave primária), brand_id (UUID, referência à Brand com ON DELETE CASCADE e constraint UNIQUE garantindo no máximo um registro por Brand), description (texto), differentials (texto), products (texto), services (texto), faq (texto), competitors (texto), brand_personality (texto), forbidden_terms (texto), preferred_terms (texto), created_at (TIMESTAMPTZ) e updated_at (TIMESTAMPTZ)
5. THE Application SHALL armazenar Content_Versions na tabela content_versions com os campos: id (UUID, chave primária), content_type (texto com CHECK em: post, carousel, story, idea), content_id (UUID referência ao conteúdo original), version_number (inteiro sequencial iniciando em 1), data (JSONB contendo os dados completos da versão), action (texto com CHECK em: generated, edited, rewritten, regenerated), user_id (UUID, referência ao User com ON DELETE CASCADE) e created_at (TIMESTAMPTZ)
6. THE Application SHALL armazenar Generation_Jobs na tabela generation_jobs com os campos: id (UUID, chave primária), user_id (UUID, referência ao User com ON DELETE CASCADE), job_type (texto com CHECK em: carousel, stories, idea_bank, rewrite, planning), status (texto com CHECK em: pending, processing, completed, failed), payload (JSONB contendo os parâmetros da solicitação), result_id (UUID nullable, referência ao conteúdo gerado), started_at (TIMESTAMPTZ nullable), completed_at (TIMESTAMPTZ nullable), error (texto nullable, máximo 2000 caracteres)
7. THE Application SHALL adicionar o campo rewritten_from_id (UUID, nullable, referência ao Post original com ON DELETE SET NULL) à tabela posts para rastrear a origem de posts reescritos
8. THE Application SHALL aplicar políticas de Row Level Security (RLS) nas tabelas carousels, story_sequences, idea_banks, brand_knowledge, content_versions e generation_jobs, utilizando política FOR ALL com USING (auth.uid() = user_id) e WITH CHECK (auth.uid() = user_id) para garantir que cada User pode apenas ler, criar, atualizar e excluir registros associados ao seu próprio user_id
9. THE Application SHALL criar índices nos campos brand_id e user_id das tabelas carousels, story_sequences, idea_banks e brand_knowledge para otimização de consultas
10. THE Application SHALL criar índice composto nos campos content_type e content_id da tabela content_versions para otimização de consultas de histórico
11. THE Application SHALL criar índice composto nos campos user_id e status da tabela generation_jobs para otimização de consultas de fila
12. WHEN o User exclui uma Brand, THE Application SHALL remover todos os registros de Carousel, Story_Sequence, Idea_Bank e Brand_Knowledge associados à Brand excluída via cascata (ON DELETE CASCADE configurado nas foreign keys de brand_id)
13. WHEN um conteúdo original (Post, Carousel, Story_Sequence) é excluído, THE Application SHALL manter os registros de Content_Version associados (content_id não possui cascata), permitindo consulta histórica de conteúdos removidos
14. THE Application SHALL aplicar uma constraint UNIQUE nos campos (content_type, content_id, version_number) da tabela content_versions para garantir que não existam números de versão duplicados para um mesmo conteúdo

### Requirement 7: Versionamento de Conteúdo

**User Story:** Como um User, eu quero ter um histórico de todas as versões dos meus conteúdos (posts, carrosséis, stories e ideias), para que eu possa rastrear mudanças e reverter para versões anteriores quando necessário.

#### Acceptance Criteria

1. WHEN o AI_Service gera um novo conteúdo (Post, Carousel, Story_Sequence ou Idea_Item), THE Application SHALL criar um registro de Content_Version com action "generated", version_number 1 e data contendo os dados completos do conteúdo
2. WHEN o User salva alterações em um conteúdo existente que diferem dos dados da versão atual, THE Application SHALL criar um novo registro de Content_Version com action "edited", version_number incrementado em 1 em relação à versão mais recente e data contendo os dados atualizados
3. WHEN o AI_Service reescreve um conteúdo para outra plataforma, THE Application SHALL criar um registro de Content_Version com action "rewritten", version_number 1 para o novo conteúdo e data contendo os dados completos
4. WHEN o User solicita regeneração de um conteúdo existente, THE Application SHALL criar um novo registro de Content_Version com action "regenerated", version_number incrementado em 1 em relação à versão mais recente e data contendo os novos dados gerados
5. WHEN o User visualiza o histórico de versões de um conteúdo, THE Application SHALL exibir a lista de Content_Versions ordenada por version_number decrescente, mostrando número da versão, ação realizada e data de criação
6. WHEN o User confirma a restauração de uma versão anterior de um conteúdo, THE Application SHALL atualizar o registro do conteúdo original (Post, Carousel, Story_Sequence ou Idea_Item) com os dados da versão selecionada e criar uma nova Content_Version com action "edited" e version_number incrementado em 1 em relação à versão mais recente
7. THE Application SHALL manter todas as versões anteriores de um conteúdo sem limite de quantidade na Fase 1 (versionamento simples)
8. WHERE a opção de versionamento robusto (Fase 2) estiver ativa, THE Application SHALL permitir configuração de política de retenção de versões por Brand com os seguintes parâmetros: número máximo de versões por conteúdo (entre 10 e 1000) e período máximo de retenção em dias (entre 30 e 365)
9. IF a criação de um registro de Content_Version falha durante uma operação de salvamento, edição ou regeneração, THEN THE Application SHALL exibir uma mensagem de erro indicando que o versionamento falhou, manter os dados do conteúdo inalterados e permitir que o User tente novamente
10. WHEN o User seleciona a opção de restaurar uma versão anterior, THE Application SHALL exibir uma confirmação ao User indicando que o conteúdo atual será substituído pelos dados da versão selecionada antes de executar a restauração

### Requirement 8: Fila de Geração

**User Story:** Como um User, eu quero que as solicitações de geração de conteúdo sejam gerenciadas em uma fila de processamento, para que o sistema suporte múltiplas gerações simultâneas sem sobrecarregar a API da Gemini.

#### Acceptance Criteria

1. WHEN o User solicita qualquer geração de conteúdo (Carousel, Story_Sequence, Idea_Bank, reescrita ou planejamento), THE Application SHALL criar um Generation_Job com status "pending", job_type correspondente ao tipo de geração e payload contendo os parâmetros da solicitação
2. WHEN um Generation_Job é criado com status "pending" e existem menos de 3 jobs com status "processing" para o mesmo User, THE Application SHALL processar os jobs na ordem de criação (FIFO), atualizando o status para "processing" e registrando started_at com o timestamp atual
3. WHEN um Generation_Job é concluído com sucesso, THE Application SHALL atualizar o status para "completed", registrar completed_at com o timestamp atual e associar o result_id ao conteúdo gerado
4. IF um Generation_Job falha durante o processamento, THEN THE Application SHALL atualizar o status para "failed", registrar completed_at com o timestamp atual e armazenar a mensagem de erro no campo error (até 2000 caracteres)
5. WHEN o User visualiza seus Generation_Jobs, THE Application SHALL exibir a lista de jobs ordenada por data de criação decrescente, mostrando tipo (job_type), status, data de criação e tempo de processamento calculado como a diferença entre started_at e completed_at (exibido apenas para jobs com status "completed" ou "failed")
6. WHILE um Generation_Job está com status "processing", THE Application SHALL exibir ao User um indicador de carregamento informando que a geração está em andamento
7. THE Application SHALL limitar o processamento simultâneo de Generation_Jobs por User a no máximo 3 jobs concorrentes
8. IF o User possui 3 Generation_Jobs com status "processing", THEN THE Application SHALL manter novos jobs com status "pending" até que um slot de processamento seja liberado
9. WHILE RLS está ativo, THE Application SHALL garantir que um User pode apenas visualizar Generation_Jobs associados ao seu próprio user_id
10. WHILE um Generation_Job está com status "pending", THE Application SHALL exibir ao User a posição do job na fila, calculada como o número de jobs "pending" do mesmo User criados antes dele mais 1
11. IF um Generation_Job permanece com status "processing" por mais de 120 segundos sem conclusão, THEN THE Application SHALL atualizar o status para "failed", registrar completed_at e armazenar uma mensagem de erro indicando timeout de processamento

### Requirement 9: Planejamento Inteligente de Calendário

**User Story:** Como um User, eu quero informar um objetivo de marketing e receber automaticamente um calendário completo de 30 dias com posts, carrosséis e stories, para que eu possa executar uma estratégia integrada de conteúdo sem planejar manualmente cada peça.

#### Acceptance Criteria

1. WHEN o User envia uma solicitação de planejamento inteligente com Brand, objetivo de marketing e quantidades desejadas, THE AI_Service SHALL gerar um Planning_Calendar de 30 dias (iniciando no dia seguinte à data da solicitação) contendo a distribuição de conteúdos especificada
2. THE Application SHALL definir as quantidades padrão do Planning_Calendar como: 10 posts, 5 carrosséis e 5 stories distribuídos ao longo de 30 dias
3. THE Application SHALL permitir que o User customize as quantidades de posts (entre 5 e 30), carrosséis (entre 2 e 15) e stories (entre 2 e 15) no Planning_Calendar
4. WHEN o AI_Service gera um Planning_Calendar, THE AI_Service SHALL distribuir os conteúdos ao longo dos 30 dias garantindo que não haja mais que 3 conteúdos do mesmo tipo agendados no mesmo dia e que não haja mais que 2 dias consecutivos sem nenhum conteúdo agendado
5. WHEN o AI_Service gera um Planning_Calendar, THE AI_Service SHALL gerar cada peça de conteúdo (Post, Carousel, Story_Sequence) de forma completa, utilizando as mesmas estruturas definidas nos Requirements 1, 2 e no fluxo de geração de posts existente
6. WHEN o AI_Service gera um Planning_Calendar, THE AI_Service SHALL incluir o objetivo informado pelo User como tema central de geração, de forma que cada conteúdo gerado faça referência direta ou complementar ao objetivo no seu título ou descrição
7. WHEN o AI_Service conclui a geração de um Planning_Calendar, THE Application SHALL salvar cada conteúdo gerado (Post, Carousel, Story_Sequence) como registro individual nas respectivas tabelas, com uma referência ao Planning_Calendar de origem
8. WHEN o User visualiza um Planning_Calendar, THE Application SHALL exibir uma visão de calendário de 30 dias com os conteúdos distribuídos por data, tipo (Post, Carousel ou Story_Sequence) e título do conteúdo
9. WHEN o User solicita planejamento inteligente, THE AI_Service SHALL incorporar o contexto completo da Brand e o Brand_Knowledge associado (quando disponível) no prompt de geração
10. IF o AI_Service falha ao gerar o Planning_Calendar ou não responde dentro de 180 segundos, THEN THE Application SHALL exibir uma mensagem de erro indicando a falha e permitir que o User tente novamente
11. IF o User envia uma solicitação de planejamento com Brand ausente, objetivo vazio, objetivo com menos de 10 caracteres, ou quantidades fora dos intervalos permitidos, THEN THE Application SHALL exibir erros de validação indicando os campos inválidos e impedir o envio ao AI_Service
12. THE Application SHALL limitar o objetivo do planejamento a entre 10 e 1000 caracteres
13. WHILE o AI_Service está gerando o Planning_Calendar, THE Application SHALL criar um Generation_Job do tipo "planning" e exibir ao User o progresso da geração com estimativa de tempo calculada como 15 segundos por conteúdo solicitado (total de posts + carrosséis + stories)

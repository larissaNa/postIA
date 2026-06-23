# Requirements Document

## Introduction

O Social AI Manager MVP é uma aplicação web SaaS que auxilia empresas, profissionais de marketing e criadores de conteúdo a planejar, organizar e gerar conteúdos para redes sociais utilizando Inteligência Artificial (Google Gemini). Nesta primeira fase, o foco é validar o fluxo de planejamento e geração de conteúdo através da IA, sem publicação automática nem integração direta com plataformas de redes sociais. A arquitetura segue o padrão MVVM com React/TypeScript no frontend e Supabase no backend.

## Glossary

- **Application**: A aplicação web Social AI Manager MVP
- **User**: Pessoa autenticada que utiliza a aplicação (empresas, profissionais de marketing, criadores de conteúdo)
- **Brand**: Entidade que representa uma marca cadastrada pelo usuário, contendo nome, nicho, público-alvo, tom de voz e objetivos de marketing
- **Content_Plan**: Planejamento de conteúdo gerado pela IA com base em uma marca, objetivo e período
- **Post**: Conteúdo individual gerado pela IA contendo título, legenda, CTA, hashtags e sugestão visual
- **Calendar_Event**: Evento que associa um Post a uma data específica no calendário editorial
- **AI_Service**: Serviço de inteligência artificial (Google Gemini API) responsável por gerar planejamentos e conteúdos
- **Auth_Service**: Serviço de autenticação baseado em Supabase Auth
- **Content_Library**: Módulo de listagem e gerenciamento de conteúdos salvos
- **Editorial_Calendar**: Visualização mensal dos conteúdos agendados
- **Dashboard**: Tela principal com indicadores e atividades recentes
- **RLS**: Row Level Security — política de segurança a nível de linha no banco de dados Supabase
- **Post_Version**: Registro histórico de uma versão anterior de um Post gerado, contendo título, legenda, CTA, hashtags e número da versão
- **Prompt_Template**: Template de prompt armazenado no banco de dados, associado a um tipo de conteúdo, utilizado pela IA para gerar posts de forma consistente
- **Admin**: Usuário com papel de administrador da plataforma, com acesso a funcionalidades de gestão de clientes
- **Admin_Panel**: Área exclusiva da aplicação acessível apenas por usuários com papel de administrador

## Requirements

### Requirement 1: Autenticação de Usuário

**User Story:** Como um User, eu quero me autenticar na Application utilizando email e senha via Supabase Auth, para que eu possa acessar meus dados de forma segura e gerenciar minhas marcas e conteúdos.

#### Acceptance Criteria

1. WHEN o User envia credenciais válidas de email e senha, THE Auth_Service SHALL autenticar o User via Supabase Auth e redirecionar para o Dashboard em até 5 segundos
2. WHEN o User envia um formulário de cadastro com um email válido e uma senha de pelo menos 8 caracteres contendo pelo menos uma letra maiúscula, uma letra minúscula e um dígito, THE Auth_Service SHALL criar uma nova conta via Supabase Auth, enviar um email de confirmação para o endereço fornecido e criar um registro de perfil correspondente após a confirmação do email
3. WHEN o User solicita recuperação de senha com um email que corresponde a uma conta existente, THE Auth_Service SHALL enviar um email de redefinição de senha via Supabase Auth contendo um link de uso único que expira após 60 minutos
4. WHEN o User seleciona logout, THE Auth_Service SHALL encerrar a sessão do Supabase Auth e redirecionar para a página de login
5. WHILE o User não está autenticado, THE Application SHALL restringir o acesso às rotas protegidas e redirecionar para a página de login
6. IF o User envia credenciais inválidas, THEN THE Auth_Service SHALL exibir uma mensagem de erro genérica informando que o email ou senha está incorreto, sem revelar se o email existe no sistema
7. IF o User envia um formulário de cadastro com uma senha que não atende aos requisitos mínimos, THEN THE Auth_Service SHALL exibir uma mensagem de erro indicando quais regras de senha não foram satisfeitas
8. IF o User solicita recuperação de senha com um email que não corresponde a nenhuma conta, THEN THE Auth_Service SHALL responder com a mesma indicação de sucesso de uma solicitação válida, sem revelar se o email existe

### Requirement 2: Visão Geral do Dashboard

**User Story:** Como um User, eu quero ver um Dashboard com indicadores-chave, para que eu possa entender rapidamente o status da minha estratégia de conteúdo.

#### Acceptance Criteria

1. WHEN o User navega para o Dashboard, THE Application SHALL exibir o total de Brands pertencentes ao User, mostrando "0" quando o User não possui Brands
2. WHEN o User navega para o Dashboard, THE Application SHALL exibir o total de Content_Plans criados pelo User, mostrando "0" quando o User não possui Content_Plans
3. WHEN o User navega para o Dashboard, THE Application SHALL exibir o total de Posts criados pelo User, mostrando "0" quando o User não possui Posts
4. WHEN o User navega para o Dashboard, THE Application SHALL exibir uma lista das 10 atividades mais recentes realizadas pelo User, ordenadas por timestamp decrescente, onde as atividades incluem: criação de Brand, geração de Content_Plan, criação de Post, alteração de status de Post e criação ou atualização de Calendar_Event; cada entrada SHALL mostrar o tipo de atividade, o nome da entidade associada e o timestamp relativo
5. IF o User possui menos de 10 atividades, THEN THE Application SHALL exibir apenas as atividades existentes; IF o User não possui atividades, THEN THE Application SHALL exibir uma mensagem de estado vazio indicando que não há atividade recente
6. WHILE os dados do Dashboard estão sendo carregados, THE Application SHALL exibir um indicador de carregamento para cada seção de dados
7. IF a recuperação dos dados do Dashboard falha, THEN THE Application SHALL exibir uma mensagem de erro indicando a falha e permitir que o User tente carregar novamente
8. WHILE RLS está ativo, THE Application SHALL exibir apenas dados pertencentes ao User autenticado
9. THE Application SHALL exibir a contagem de Posts agrupada por status (Rascunho, Pronto, Arquivado)
10. THE Application SHALL exibir os próximos 5 Calendar_Events futuros (conteúdos agendados no calendário), ordenados por data ascendente

### Requirement 3: Gerenciamento de Marcas

**User Story:** Como um User, eu quero criar e gerenciar minhas marcas, para que eu possa configurar público-alvo, tom de voz e objetivos de marketing para geração de conteúdo.

#### Acceptance Criteria

1. WHEN o User envia um formulário de criação de marca com nome, nicho, público-alvo, tom de voz e objetivos de marketing, THE Application SHALL criar um novo registro de Brand associado ao User e exibir a Brand recém-criada na lista de marcas
2. WHEN o User solicita a lista de marcas, THE Application SHALL exibir todas as Brands pertencentes ao User autenticado mostrando o nome, nicho e data de criação de cada Brand, ordenadas da mais recente para a mais antiga
3. WHEN o User envia um formulário de marca atualizado, THE Application SHALL atualizar o registro de Brand correspondente com os novos valores e exibir uma confirmação de sucesso ao User
4. WHEN o User confirma a exclusão de uma marca, THE Application SHALL remover o registro da Brand e todos os Content_Plans, Posts e Calendar_Events associados, e exibir uma confirmação de sucesso ao User
5. IF o User envia um formulário de marca com campos obrigatórios ausentes, THEN THE Application SHALL exibir erros de validação identificando cada campo ausente pelo nome e SHALL NOT criar ou atualizar o registro da Brand
6. IF o User envia um nome de marca que já existe entre suas próprias Brands (comparação case-insensitive), THEN THE Application SHALL exibir um erro de validação indicando que o nome já está em uso e SHALL NOT criar ou atualizar o registro da Brand
7. THE Application SHALL aplicar os seguintes limites de comprimento de campo para registros de Brand: nome entre 2 e 100 caracteres, nicho entre 2 e 150 caracteres, público-alvo entre 10 e 500 caracteres, tom de voz entre 2 e 300 caracteres e objetivos de marketing entre 10 e 1000 caracteres
8. WHILE RLS está ativo, THE Application SHALL garantir que um User pode apenas visualizar, editar e excluir Brands associadas ao seu próprio perfil

### Requirement 4: Planejamento de Conteúdo

**User Story:** Como um User, eu quero solicitar um plano de conteúdo gerado por IA para uma marca, para que eu possa organizar minha estratégia de redes sociais por um período definido.

#### Acceptance Criteria

1. WHEN o User envia uma solicitação de planejamento com uma Brand, objetivo e período (7, 15 ou 30 dias), THE AI_Service SHALL gerar um Content_Plan contendo entre 10 e 30 ideias de conteúdo distribuídas proporcionalmente ao período selecionado (7 dias → 7 ideias, 15 dias → 10 a 15 ideias, 30 dias → 15 a 30 ideias), cada ideia atribuída a uma das categorias (Educativo, Venda, Storytelling, Autoridade, Engajamento), e uma sugestão de frequência de postagem expressa em número de posts por semana
2. WHEN o AI_Service conclui a geração, THE Application SHALL salvar o Content_Plan como JSON associado à Brand selecionada e ao User
3. WHEN o User visualiza um Content_Plan, THE Application SHALL exibir a lista de ideias de conteúdo com suas categorias e frequência de postagem sugerida agrupadas pelo período do plano
4. IF o AI_Service falha ao gerar um Content_Plan ou não responde dentro de 60 segundos, THEN THE Application SHALL exibir uma mensagem de erro indicando o motivo da falha e permitir que o User tente novamente até 3 tentativas consecutivas
5. WHILE o AI_Service está gerando um Content_Plan, THE Application SHALL exibir um indicador de carregamento ao User dentro de 1 segundo após o envio da solicitação
6. THE Application SHALL restringir a seleção de período a exatamente 7, 15 ou 30 dias
7. IF o User envia uma solicitação de planejamento com Brand ausente, objetivo ausente ou objetivo excedendo 500 caracteres, THEN THE Application SHALL exibir um erro de validação indicando os campos inválidos e impedir o envio ao AI_Service

### Requirement 5: Geração de Conteúdo por IA

**User Story:** Como um User, eu quero gerar posts individuais usando IA, para que eu possa criar conteúdos prontos para uso em redes sociais de forma rápida.

#### Acceptance Criteria

1. WHEN o User envia uma solicitação de geração de conteúdo com Brand, plataforma, tipo de conteúdo e tópico, THE AI_Service SHALL gerar um Post contendo título (máximo 100 caracteres), legenda (máximo 2200 caracteres), CTA (máximo 150 caracteres), hashtags (array de 5 a 30 hashtags) e sugestão visual (descrição em texto, máximo 500 caracteres)
2. THE Application SHALL suportar os seguintes tipos de conteúdo: Educativo, Venda, Storytelling, Autoridade, Engajamento
3. THE Application SHALL suportar as seguintes plataformas: Instagram, TikTok, LinkedIn, Facebook, Twitter/X
4. WHEN o User seleciona "regenerar", THE AI_Service SHALL gerar uma nova versão do Post com os mesmos parâmetros de entrada, substituindo a versão atualmente exibida, e THE Application SHALL salvar a versão anterior como um registro de Post_Version contendo título, legenda, CTA, hashtags e número da versão
5. WHEN o User solicita visualizar o histórico de versões de um Post, THE Application SHALL exibir uma lista de todas as Post_Versions anteriores do Post, ordenadas por número da versão em ordem decrescente
6. WHEN o User edita um Post gerado e salva, THE Application SHALL persistir o conteúdo do Post modificado
7. WHEN o User salva um Post gerado, THE Application SHALL armazenar o Post com status "Rascunho" (Draft) por padrão, associado à Brand selecionada e ao User autenticado
8. IF o User envia uma solicitação de geração de conteúdo com qualquer campo obrigatório (Brand, plataforma, tipo de conteúdo ou tópico) ausente ou vazio, THEN THE Application SHALL exibir um erro de validação indicando os campos ausentes e impedir o envio ao AI_Service
9. IF o AI_Service falha ao gerar um Post ou não responde dentro de 60 segundos, THEN THE Application SHALL exibir uma mensagem de erro indicando o motivo da falha e apresentar uma opção de retry que reenvia a mesma solicitação
10. WHILE o AI_Service está gerando um Post, THE Application SHALL exibir um indicador de carregamento ao User

### Requirement 6: Biblioteca de Conteúdos

**User Story:** Como um User, eu quero navegar, filtrar e gerenciar meus conteúdos salvos, para que eu possa organizar e reutilizar meus posts gerados.

#### Acceptance Criteria

1. WHEN o User navega para a Content_Library, THE Application SHALL exibir uma lista paginada de todos os Posts pertencentes ao User, mostrando 12 Posts por página, ordenados por data de criação em ordem decrescente
2. WHEN o User aplica filtros por Brand, plataforma, tipo de conteúdo, status ou intervalo de datas, THE Application SHALL exibir apenas Posts que correspondam a todos os critérios de filtro selecionados combinados com lógica AND
3. THE Application SHALL suportar os seguintes status de Post: Rascunho (Draft), Pronto (Ready), Arquivado (Archived)
4. WHEN o User altera o status de um Post, THE Application SHALL atualizar o status do Post para o valor selecionado e persistir a alteração imediatamente
5. WHEN o User seleciona um Post para visualização, THE Application SHALL exibir os detalhes completos do Post incluindo título, legenda, CTA, hashtags e sugestão visual
6. WHEN o User edita um Post na Content_Library e envia as alterações, THE Application SHALL validar que título e legenda não estão vazios e persistir as alterações válidas
7. IF o User envia uma edição de Post com campos obrigatórios vazios (título ou legenda), THEN THE Application SHALL exibir erros de validação indicando os campos ausentes e manter a entrada do User sem salvar
8. WHEN o User confirma a exclusão de um Post, THE Application SHALL remover o registro do Post e quaisquer Calendar_Events associados
9. IF nenhum Post corresponde aos critérios de filtro atuais, THEN THE Application SHALL exibir uma mensagem de estado vazio indicando que nenhum resultado foi encontrado e sugerir ajustar os filtros
10. WHEN o User insere um termo de busca, THE Application SHALL filtrar Posts cujo título, legenda ou hashtags correspondam ao termo de busca informado

### Requirement 7: Calendário Editorial

**User Story:** Como um User, eu quero visualizar e organizar meu conteúdo em um calendário mensal, para que eu possa planejar minha agenda de publicações de forma visual.

#### Acceptance Criteria

1. WHEN o User navega para o Editorial_Calendar, THE Application SHALL exibir uma grade de calendário mensal para o mês atual mostrando cada Calendar_Event com o título do Post associado e a plataforma na data agendada
2. WHEN o User arrasta um Post que não possui Calendar_Event existente para uma data do calendário, THE Application SHALL criar um novo Calendar_Event associando o Post à data de destino
3. WHEN o User arrasta um Post que já possui um Calendar_Event existente para uma data diferente do calendário, THE Application SHALL atualizar a data do Calendar_Event existente para a nova data de destino
4. WHEN o User arrasta um Calendar_Event para uma data diferente, THE Application SHALL atualizar a data do evento para a nova data de destino e refletir a alteração imediatamente na grade do calendário
5. WHEN o User seleciona um Calendar_Event, THE Application SHALL exibir os detalhes do Post associado incluindo título, legenda, CTA, hashtags e sugestão visual
6. WHEN o User navega entre meses, THE Application SHALL exibir Calendar_Events para o mês selecionado dentro de 2 segundos
7. THE Application SHALL exibir Calendar_Events apenas para Posts pertencentes ao User autenticado
8. IF uma operação de drag-and-drop falha devido a um erro de rede ou servidor, THEN THE Application SHALL reverter o Calendar_Event para sua data original na grade do calendário e exibir uma mensagem de erro indicando que a operação não pôde ser concluída
9. WHEN o User visualiza um mês sem Calendar_Events, THE Application SHALL exibir a grade do calendário vazia com uma indicação de que nenhum conteúdo está agendado para o mês exibido

### Requirement 8: Isolamento de Dados e Segurança

**User Story:** Como um User, eu quero que meus dados sejam isolados de outros usuários, para que minhas marcas, planos e conteúdos permaneçam privados e seguros.

#### Acceptance Criteria

1. THE Application SHALL aplicar políticas de Row Level Security (RLS) em todas as tabelas do banco de dados (profiles, brands, content_plans, posts, calendar_events)
2. WHILE RLS está ativo, THE Application SHALL garantir que cada User pode apenas ler, criar, atualizar e excluir registros cuja propriedade é determinada por correspondência direta de user_id (profiles, brands) ou por relacionamento através de brands.user_id (content_plans, posts, calendar_events)
3. WHEN uma requisição não autenticada atinge um endpoint de API protegido, THE Application SHALL rejeitar a requisição com status HTTP 401 e uma mensagem de erro indicando que autenticação é necessária
4. IF um User autenticado tenta acessar, modificar ou excluir um registro pertencente a outro User, THEN THE Application SHALL negar a operação e retornar um conjunto de resultados vazio para operações de leitura ou um erro para operações de escrita
5. IF uma requisição contém um token de autenticação expirado ou inválido, THEN THE Application SHALL rejeitar a requisição com status HTTP 401 e uma mensagem de erro indicando que reautenticação é necessária

### Requirement 9: Design Responsivo

**User Story:** Como um User, eu quero acessar a Application a partir de qualquer dispositivo, para que eu possa gerenciar meu conteúdo no desktop e no celular.

#### Acceptance Criteria

1. THE Application SHALL renderizar todas as páginas sem overflow horizontal, sem sobreposição de elementos interativos e sem truncamento de texto em larguras de tela de 320px a 2560px
2. WHILE a largura do viewport é menor que 768px (breakpoint md), THE Application SHALL exibir conteúdo em layout de coluna única, e WHILE a largura do viewport é 768px ou maior, THE Application SHALL exibir conteúdo usando layouts de múltiplas colunas onde aplicável
3. THE Application SHALL utilizar componentes Shadcn UI com classes utilitárias TailwindCSS para todos os elementos interativos e de layout
4. WHILE a largura do viewport é menor que 768px (breakpoint md), THE Application SHALL exibir a navegação em um menu colapsável que o User pode alternar entre aberto e fechado, e WHILE a largura do viewport é 768px ou maior, THE Application SHALL exibir a navegação em uma sidebar persistente visível ou barra superior
5. WHILE a largura do viewport é menor que 768px (breakpoint md), THE Application SHALL renderizar todos os elementos interativos (botões, links, itens de menu) com um tamanho mínimo de área de toque de 44×44 pixels CSS

### Requirement 10: Templates de Prompt

**User Story:** Como um User, eu quero que o sistema utilize templates de prompt por tipo de conteúdo, para que a geração seja consistente e os prompts possam ser melhorados sem alterar código.

#### Acceptance Criteria

1. THE Application SHALL manter Prompt_Templates para cada tipo de conteúdo (Educativo, Venda, Storytelling, Autoridade, Engajamento)
2. WHEN o AI_Service gera um Post, THE AI_Service SHALL utilizar o Prompt_Template correspondente ao tipo de conteúdo selecionado
3. THE Application SHALL permitir que administradores atualizem Prompt_Templates sem alterações de código, armazenando os templates no banco de dados

### Requirement 11: Observabilidade e Monitoramento

**User Story:** Como um User, eu quero que erros da aplicação sejam monitorados automaticamente, para que problemas sejam identificados e corrigidos rapidamente.

#### Acceptance Criteria

1. THE Application SHALL integrar Sentry para monitoramento de erros no frontend
2. THE Application SHALL capturar e reportar erros de chamadas ao AI_Service (Gemini API) para o Sentry
3. THE Application SHALL capturar e reportar erros de operações do Supabase para o Sentry
4. THE Application SHALL incluir informações contextuais (user_id, brand_id, tipo de operação) nos relatórios de erro sem expor dados sensíveis

### Requirement 12: Perfil de Comunicação da Marca

**User Story:** Como um User, eu quero que a IA utilize o perfil completo da minha marca em toda geração de conteúdo, para que os posts reflitam a identidade e personalidade da marca.

#### Acceptance Criteria

1. WHEN um Post é gerado, THE AI_Service SHALL incorporar nome, nicho, público-alvo, tom de voz e objetivos de marketing da Brand no contexto do prompt antes de gerar o conteúdo
2. WHEN um Content_Plan é gerado, THE AI_Service SHALL incorporar nome, nicho, público-alvo, tom de voz e objetivos de marketing da Brand no contexto do prompt antes de gerar o plano
3. THE Application SHALL incluir todos os campos do perfil da Brand em toda requisição de geração por IA como contexto obrigatório

### Requirement 13: Painel Administrativo

**User Story:** Como um Admin, eu quero visualizar a lista de todos os clientes cadastrados na plataforma, para que eu possa acompanhar os usuários que utilizam o sistema.

#### Acceptance Criteria

1. THE Application SHALL suportar dois papéis de usuário: "user" (padrão) e "admin"
2. WHILE o User possui papel de "admin", THE Application SHALL exibir um link de acesso ao Admin_Panel na navegação
3. WHEN o Admin acessa o Admin_Panel, THE Application SHALL exibir uma lista paginada de todos os usuários cadastrados na plataforma, mostrando nome, email e data de cadastro de cada usuário, ordenados por data de cadastro decrescente
4. WHILE o User possui papel de "user", THE Application SHALL ocultar o link de acesso ao Admin_Panel e restringir o acesso às rotas administrativas
5. IF um User sem papel de "admin" tenta acessar uma rota do Admin_Panel, THEN THE Application SHALL redirecionar para o Dashboard com uma mensagem de erro indicando acesso não autorizado
6. THE Application SHALL definir o papel de admin via campo "role" na tabela profiles com valor "admin" (atribuição manual via banco de dados nesta fase do MVP)

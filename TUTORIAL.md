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

## Dicas

- Comece cadastrando pelo menos **1 marca** antes de gerar conteúdo
- Quanto mais detalhado o **público-alvo** e **tom de voz**, melhor a IA gera
- Use o **Planejamento** para ter uma visão macro antes de gerar posts individuais
- Organize seus posts no **Calendário** para manter uma rotina de publicação
- Altere status para **"Pronto"** quando o conteúdo estiver aprovado para publicar

---

## Resumo do Fluxo Ideal

```
Cadastrar Marca → Gerar Plano → Gerar Posts → Organizar no Calendário → Publicar
```

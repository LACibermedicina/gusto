# Changelog — Gusto

Formato: [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) · versionamento [SemVer](https://semver.org/lang/pt-BR/).
Fluxo: toda mudança entra pela branch `teste` (https://gusto.m3d.pro/teste/) e só vai para `main` (produção) depois de testada.

## [Não lançado]
Próxima iteração (sugestão, ver `docs/ARQUITETURA.md` §8): ligar a interface base à API (login único), testes de integração com PostGIS no CI, TURN em produção.

## [0.11.0-alpha] — 2026-12-06
### Adicionado
- **Perfil alimentar dentro do app (depois do login).** O perfil escolhido na entrada agora também vale na interface base:
  - as **dietas do cliente** são preenchidas sozinhas (vegano, vegetariano, sem glúten, sem lactose; diabético vira "low carb"; alergia a trigo ou leite vira sem glúten / sem lactose). As etiquetas marcadas à mão continuam, e só as que vieram do perfil são trocadas quando ele muda;
  - **Cartas:** cada carta de receita ganha um selo ✓ / ! / ✕ no canto, e o motivo entra no nome lido pelo leitor de tela;
  - **Receitas:** a lista mostra "Combina com seu perfil" ou "Contém: …", e o detalhe traz o quadro do perfil com os ingredientes envolvidos marcados.
- **Painel de entrada com contexto.** As opções ficam em três grupos com explicação curta: *Estilo de alimentação* (como de tudo, vegetariano, vegano), *Restrições e alergias* (sem lactose, sem glúten, alergias) e *Saúde e objetivos* (fitness, diabético, hipertenso, que não escondem receitas). Cada grupo é um `fieldset` com legenda e descrição associada.
- **Prévia ao vivo:** enquanto a pessoa marca as opções, o painel informa "Com essas escolhas, n de N receitas combinam", numa região `aria-live` discreta, antes de aplicar.
- **Ingredientes marcados na ficha:** na apresentação e na mise en place, os ingredientes que conflitam com o perfil aparecem com ✕ (contém) ou ! (atenção) e o motivo em texto para leitor de tela.

### Alterado
- "massa" sozinha (macarrão, lasanha) passa a contar como glúten; "massa de tomate" não.
- O título do painel recebe foco ao abrir (para o leitor de tela anunciar), mas sem o anel laranja, que parecia um campo de texto.

## [0.10.0-alpha] — 2026-11-29
### Adicionado
- **Perfil alimentar na entrada do site.** Na primeira visita, um painel acima das receitas pergunta "Como você come?". As opções são: como de tudo, vegetariano, vegano, sem lactose, sem glúten, fitness, diabético, hipertenso e alergias (lista de alergênicos da ANVISA, RDC 26/2015).
  - Não é modal: as receitas continuam visíveis e navegáveis logo abaixo, e "Ver todas as receitas" pula a escolha.
  - Acessível: checkboxes reais estilizados como chips, foco no título ao abrir e devolvido ao fechar, Esc fecha, foco visível, alto contraste e movimento reduzido respeitados.
  - Depois da escolha fica um chip discreto 🥗 na barra (antes e depois do login) para mudar a qualquer momento.
- **Receitas marcadas pelo perfil.** Cada ficha é classificada automaticamente pelos ingredientes (`public/os/dieta.js`, o mesmo módulo no servidor e no navegador). O que aparece:
  - selo ✓ combina, ! atenção ou ✕ contém em cada card;
  - ordenação com o que combina primeiro;
  - resumo "n de N combinam" e opção "mostrar só as que combinam" (desligada por padrão, para não perder navegação);
  - na ficha, um quadro com os ingredientes envolvidos e dicas de adaptação.
- **Nuances tratadas:**
  - manteiga clarificada e queijos curados aparecem como "lactose muito baixa";
  - queijos de tradição com coalho animal aparecem para vegetarianos;
  - caldo sem origem aparece como "talvez carne";
  - shoyu e aveia aparecem como "pode conter glúten";
  - leites vegetais e farinhas sem glúten são exceções;
  - os perfis de saúde (diabético, hipertenso, fitness) não excluem receitas: mostram atenção com os itens e dicas.
- **LGPD:** o perfil fica só no navegador. Guardar na conta exige consentimento específico (pode ser dado de saúde, art. 11). Entra na exportação e é apagado com a conta. Migração `010_perfil_alimentar.sql`.
- Aviso permanente: triagem automática, confira rótulos; não substitui nutricionista ou médico.

### Corrigido
- Cabeçalho público no celular: o acesso, o chip de perfil e as bandeiras não se sobrepõem mais.

## [0.9.1-alpha] — 2026-11-22
### Corrigido
- **Criar conta** devolvia "Muitas tentativas" logo na primeira tentativa: a checagem de usuário disponível (que roda enquanto se digita) e o cadastro dividiam o mesmo limite de 10 pedidos a cada 15 min por IP. Agora os limites são separados:
  - checagem: 120 a cada 5 min;
  - cadastro: 20 contas criadas por hora por IP, sem contar erros de preenchimento, e no máximo 30 tentativas a cada 15 min;
  - início do OAuth: 30 a cada 15 min.
- A checagem espera 0,5 s depois da última tecla.

## [0.9.0-alpha] — 2026-11-19
### Adicionado
- **Vídeos dos pratos**, ligados a cada receita pública:
  - **Reels** (até 90 s) numa faixa vertical na apresentação da receita;
  - **Stories** (24 h) em bolinhas no topo da página inicial, com avanço automático;
  - **Lives e tutoriais** como referências extras em "Detalhes avançados".
- Três formas de publicar (só logado, funcionalidade `os_videos` no RBAC):
  - **arquivo** MP4, MOV ou WebM, até 100 MB;
  - **gravar agora** pela câmera (traseira por padrão, até 90 s, com áudio);
  - **link externo**: YouTube e Vimeo tocam no próprio Gusto (player sem cookies de rastreio); Instagram, TikTok, X, Twitch e outros abrem no site de origem; Shorts e Reels viram reel, `/live` e Twitch viram live.
- **Regra de duração:** vídeo acima de 90 s vira automaticamente live/tutorial (mesmo que tenha sido pedido como reel/story). Acima de 10 min, só como link.
- **Segurança:**
  - formato decidido pelos bytes do arquivo, e a duração dos MP4 é lida do próprio arquivo;
  - envio em partes de 768 KB, que dispensa mudar o Nginx;
  - cabeçalho próprio contra CSRF;
  - cota de 600 MB por usuário e reserva mínima de disco;
  - limite de 30 envios por hora;
  - Range para tocar e avançar;
  - o autor ou o root apagam (moderação).
- Envios abandonados são apagados em 2 h, e stories vencidos em 24 h.
- LGPD: os vídeos entram na exportação e são apagados com a conta.
- Volume Docker `videos` (fora do backup diário do banco). Migração `009_videos.sql`. Variáveis `VIDEO_MAX_MB` e `VIDEO_COTA_MB`.

## [0.8.0-alpha] — 2026-11-19
### Adicionado
- **Cadastro aberto:** quem ainda não tem conta cria uma no menu de acesso (nome, usuário com checagem de disponibilidade, senha de 8+ caracteres, aceite LGPD). A conta nova recebe o papel cliente e já entra logada. `REGISTRO_ABERTO=0` fecha o cadastro.
- **Entrar com Google, Apple, Microsoft ou X** (OAuth 2.0 / OpenID Connect com PKCE, `state` de uso único no banco e `nonce`). Na primeira entrada a conta é criada com nome e usuário sugeridos; nas seguintes, entra direto. Sem vínculo automático por e-mail. Cada provedor só aparece quando configurado (na homologação os demais aparecem apagados). Guia em `docs/CONTAS-EXTERNAS.md`. Migração `008_contas.sql` (`os_identidades`, `os_oauth_estados`, `users.senha_local`).
- LGPD: as contas vinculadas entram na exportação e são apagadas com a conta; contas sem senha confirmam a exclusão digitando o nome de usuário.

### Alterado
- **Acesso discreto no centro da barra superior:** uma pílula "Entrar · Criar conta" abre um painel logo abaixo, com abas, botões dos provedores e o formulário. As bandeiras ficam à direita. No celular a pílula mostra só "Entrar".
- A interface base entra sozinha quando já existe sessão no servidor (cadastro novo, provedor externo, outro navegador).

## [0.7.1-alpha] — 2026-11-19
### Corrigido
- Depois de um deploy, o navegador podia continuar usando dicionários de idioma antigos do cache e mostrar chaves cruas (ex.: "pub.titulo"). Os arquivos da camada OS (`/os/*`) agora são sempre revalidados (`Cache-Control: no-cache` + ETag), e os dicionários são buscados com `cache: "no-cache"`.

## [0.7.0-alpha] — 2026-11-19
### Alterado
- **Antes do login:** removidos o fundo, o radar e a caixa central de login. Fica só uma barra superior discreta (logo, bandeiras de idioma, usuário, senha e "Entrar") e, abaixo, os cards de receitas públicas.
- **Idiomas antes do login:** as 5 bandeiras ficam na barra superior e traduzem barra, cards, ficha, quadrantes e legendas (dicionários estáticos). As fichas semeadas trazem título, categoria e resumo traduzidos; o restante do texto é traduzido pela IA do servidor quando ela está ativa, e um aviso indica isso.
- **Radar só depois do login, oculto por padrão:** um ícone discreto ◎ na barra superior liga e desliga o radar (a preferência fica salva por usuário). Com o radar ligado, os cards ficam esmaecidos.

### Corrigido
- No celular, o login da barra se recolhe num botão; os campos usam seletores próprios para não herdar a largura do CSS base.

## [0.6.0-alpha] — 2026-11-19
### Alterado
- **Fundo antes do login:** o mapa antigo foi removido (continua só no modo Mapa da Cozinha). No lugar, um **radar de receitas** discreto em volta da caixa de login: disco inclinado com anéis de distância em escala logarítmica (1 a 10.000 km) e varredura suave.

### Adicionado
- **Pontos do radar:** ◆ origem histórica de cada receita (com distância de você), ● onde está sendo feita, ○ onde está sendo consumida; o tamanho indica a popularidade (aberturas da ficha em 90 dias + pedidos). Passar o mouse mostra o detalhe; clicar numa origem abre a receita.
- **Legenda** com os três tipos de ponto, escala e centro (São Paulo por padrão; "usar minha localização" fica só no navegador, arredondada). Pode ser ocultada.
- **Privacidade:** locais de preparo e consumo saem agregados em grade de ≈ 5 km e só com 3 ou mais pedidos; popularidade é só uma contagem diária anônima de aberturas (`infografico_visitas`, sem IP nem usuário).
- Campo `origem {lugar, lat, lon}` nas fichas (5 semeadas com a cidade/região histórica); vínculo opcional ficha ↔ receita do app (`receita_id`, rota de admin) para contar pedidos. Migração `007_radar.sql`.

### Observação
- Enquanto não houver pedidos registrados na API, o radar mostra só as origens e avisa isso na legenda.

## [0.5.0-alpha] — 2026-11-19
### Adicionado
- **Apresentação ilustrada da receita:** ao abrir um card, a primeira tela mostra uma ilustração 3D estilizada (estilo animação, vetorial e original) do prato pronto com os ingredientes ao redor, a lista de ingredientes com quantidades, tempo, rendimento, nível, a descrição resumida e a **história do prato**.
- **Detalhes avançados** agora reúnem, como cards extras, o modo de preparo passo a passo com a lista de mise en place e a ficha técnica de 4 quadrantes.
- Biblioteca de cenas (`public/os/cena.js`): 6 pratos (risoto, molheira, magret, folhada, fundo, genérico) e 25 ingredientes desenhados; as fichas descrevem a cena com `{ prato, ingredientes }` e o agente de IA escolhe dessa lista.
- Cards do portal com a ilustração e o tempo em destaque; destaque com trecho da história.
- As 5 fichas semeadas ganharam história (com "segundo a tradição" para lendas) e cena; fichas já gravadas recebem só os blocos que faltam.

## [0.4.0-alpha] — 2026-11-19
### Adicionado
- **Painel simplificado de entrada nas receitas:** ao abrir um card, aparece primeiro a receita direta — cabeçalho com categoria, nome, resumo, tempo, rendimento e nível; **Ingredientes** com quantidades (lista de mise en place com marcação) e **Modo de preparo** em passos numerados, com o ponto de atenção crítico em destaque. O botão **Detalhes avançados** abre a ficha técnica de 4 quadrantes (e "Voltar ao modo simples" retorna). Vale no portal público e na janela Fichas.
- As 5 fichas semeadas ganharam ingredientes e modo de preparo; fichas já gravadas recebem só esse bloco no próximo início (edições preservadas).
- O agente de IA passa a gerar também o bloco `simples` (obrigatório para novos rascunhos). Os cards do portal indicam "Ingredientes e modo de preparo · Detalhes avançados".

## [0.3.1-alpha] — 2026-11-19
### Adicionado
- **Publicação automática no Mac** (`deploy/mac/`): agente do `launchd` que observa `~/m3d/entregas`; cada pacote `gusto-*.bundle` que chega é conferido, aplicado na branch `teste` (fast-forward, ou junção sem conflito quando o GitHub recebeu outra mudança, como um PR do Dependabot) e enviado com `git push`, com notificação do macOS e histórico em `~/Library/Logs/gusto-publicar.log`. Instalação única: `bash deploy/mac/instalar.sh` (cria a cópia de trabalho em `~/m3d/gusto`, fora das pastas protegidas do macOS).

## [0.3.0-alpha] — 2026-11-19
Reorganização da interface no padrão macOS.

### Alterado
- **Antes do login:** a barra superior mostra só as 5 bandeiras de idioma, pequenas e semitransparentes no canto; abaixo, apenas a tela de login e as fichas públicas.
- **Depois do login:** barra de menus no topo (Gusto · Cozinha · Estudo · Comunidade · Administração · Conta) com papel em uso, créditos, modo detalhado, acessibilidade, bandeiras, relógio e usuário; o cabeçalho antigo da base some.
- **Menu lateral → dock inferior:** a barra de ícones da base passou a ser a única dock, no estilo macOS (ampliação ao passar o mouse), agrupada com divisores: Cozinha (Início, Cartas, Pedidos, Agenda, Carteira, Mapa, Mais, Guardados, Avisos) | Estudo (Fichas, Notas) | Comunidade (Comunidade, Assistente) | Administração (Grafo, Usuários) | Conta (Conta, Privacidade, Sobre). Ponto embaixo do ícone indica janela aberta. A coluna de ícones à direita e o menu lateral foram removidos.
- **Mesa vazia:** logado, a área de trabalho mostra só as fichas públicas para consulta; o conteúdo da base abre na janela **Cozinha** ao escolher um item do grupo.
- **Quadros explicativos ao passar o mouse** em todos os itens da dock e dos menus (grupo, nome e o que faz), nas 5 línguas.
- **Grafo só para o administrador:** migração `006_grafo_admin.sql` desliga `os_graph` globalmente (o root continua com acesso); o grupo Administração só aparece para o root.

## [0.2.0-alpha] — 2026-11-18
Portal público e portão de login.

### Adicionado
- **Portão de login:** antes de entrar, nada do Gusto OS aparece (barra, ícones, menu, avatar, janelas, dock e controles do mapa da base ficam ocultos). Só a tela de login e, abaixo, o portal público. Ao recarregar a página com a sessão válida, a interface base é reaberta sem pedir senha; ao sair da base, a sessão da API também é encerrada e as janelas são fechadas.
- **Portal de fichas técnicas** em estilo portal de notícias (destaque + grade), sem login: cada card mostra a faixa escura com o nome em caixa alta e "| FICHA COGNITIVA DE EXECUÇÃO E TÉCNICA CLÁSSICA", os 4 quadrantes, categoria, resumo e metadados; abre a ficha completa.
- **Infográfico em 4 quadrantes** (padrão alta gastronomia): A cabeçalho escuro; B físico-química com linha do tempo de 4 etapas + alerta crítico; C apoio de praça (perfil sensorial, insumos/proporções, defeitos, ação corretiva); D fluxograma com bifurcação, testes confirmatórios e emplatamento; E segredos do chef, referências e glossário. 18 ícones 3D semânticos (termômetro, chama, balança, gota, faca, molécula, colher…).
- 5 fichas originais semeadas: Molho Béarnaise (destaque), Risotto alla Milanese, Magret de Pato Sous-Vide, Massa Folhada Clássica, Fundo Escuro de Vitela.
- **Agente gerador** (`app/os/prompt-infografico.js`): prompt de Chef Executivo/ciência dos alimentos com saída JSON validada (`infografico-esquema.js`); gera **rascunho** que o admin revisa, publica e destaca na janela **Fichas** (funcionalidade `infograficos`).
- Migração `005_infograficos.sql`; rotas públicas `/os-api/publico/infograficos` (só publicados, sem autoria); 3 testes novos (14 no total).

## [0.1.3-alpha] — 2026-11-18
### Corrigido
- **Login único (ponte):** a tela "Entrar no Gusto" da interface base agora aceita a conta do servidor. O root da base tinha uma senha embutida desconhecida; com a ponte, `root` + `GUSTO_ROOT_PASSWORD` entra na interface base e no Gusto OS ao mesmo tempo, e a janela **Conta** abre pedindo a troca da senha inicial.
- `/os-api/info` reconhece a sessão de quem ainda precisa trocar a senha (antes aparecia como deslogado).
- Formulários das janelas: campos com largura total e alinhamento correto sob o CSS da base.

## [0.1.2-alpha] — 2026-11-18
### Corrigido
- `setup-vps.sh` desativa o site Nginx da instalação antiga sem Docker (`gusto-<domínio>.conf`), que disputava o mesmo `server_name`, e avisa se o serviço `gusto` antigo ainda estiver rodando.
- Diagnóstico registrado: o registro A de `gusto.m3d.pro` apontava para `159.223.22.8` (faltava o último dígito); o correto é `159.223.22.82`.

## [0.1.1-alpha] — 2026-11-18
Automação das atualizações (GitHub → VPS e manutenção da própria VPS).

### Adicionado
- `deploy/automatizar-vps.sh` (rodar uma vez na VPS): chave SSH exclusiva de deploy e cadastro automático dos secrets (`VPS_HOST`, `VPS_USER`, `VPS_SSH_KEY`, `VPS_KNOWN_HOSTS`) quando o `gh` está logado; atualizações automáticas de segurança do Ubuntu **sem reinício automático** e sem atualizar o Docker sozinho; timer semanal `gusto-manutencao` (limpeza do Docker, alerta de disco ≥ 85%, renovação de certificados, conferência dos backups, aviso de reinício pendente).
- `.github/workflows/manutencao.yml`: todo domingo 04:17 (Brasília) reconstrói **teste** com as imagens base atualizadas e, só se ela passar na saúde, **produção**.
- `.github/dependabot.yml`: PRs semanais de dependências npm, imagem Docker e Actions, sempre contra a branch `teste`.
- `make automatizar-vps` e `make manutencao`.

### Alterado
- `deploy.yml` reutilizável (`workflow_call`) e com escolha manual do ambiente; não roda para mudanças só em `*.md`/`docs/`.
- `remote-deploy.sh` também atualiza as imagens do PostGIS (`db`, `migrate`, `backup`) a cada publicação.

## [0.1.0-alpha] — 2026-11-18
Primeira iteração sobre a app base **Gusto 1.0** (pacote `gusto-pacote-completo`), aplicando o padrão de prompt M3D (Regra de Arte).

### Adicionado
- **Infra/DevOps**
  - `docker-compose.yml`: app (web + API + WebSocket/WebRTC + IA), PostGIS 16, serviço `migrate` (roda antes da app), `backup` diário (14 dias) e `turn` (coturn, perfil opcional). Rede do banco interna; app só em `127.0.0.1`; contêineres sem privilégios, `read_only`, `cap_drop: ALL`.
  - `app/Dockerfile` multi-stage (Node 22, usuário `node`, healthcheck em `/health`).
  - `deploy/setup-vps.sh` idempotente: Docker, Nginx do host, Certbot (webroot), UFW sem resetar regras existentes, `/opt/gusto` e `/opt/gusto-teste`, segredos gerados na própria VPS.
  - `deploy/nginx/gusto.conf.tpl`: produção em `/`, homologação em `/teste/` (prefixo removido), WebSocket, HSTS, `noindex` no teste.
  - `deploy/remote-deploy.sh`: monta `.env`, guarda imagem `:previous`, build, migrações, checagem de saúde e **rollback automático**.
  - `deploy/migrate.sh`: migrações versionadas em `schema_migrations`, papel `gusto` de privilégio mínimo.
  - GitHub Actions: `deploy.yml` (testes → rsync/SSH; `teste`→homologação, `main`→produção) e `promover.yml` (digitar PROMOVER).
  - `Makefile`, `.env.example`, `VERSION`.
- **Camada OS** (injetada pelo servidor; `public/index.html` da base continua intacto)
  - Janelas estilo macOS: arrastar, redimensionar por 8 bordas, minimizar/maximizar, foco, posição lembrada, **fechar com duplo clique fora** ou Esc; folhas em tela cheia no celular.
  - Mesa com **ícones 3D estilo Pixar** (SVG volumétrico, respiração, quique com squash & stretch, inclinação 3D seguindo o ponteiro) e **menu lateral** dinâmico com cadeados conforme permissão.
  - **Seletor de idiomas com bandeiras** (中文, Español, English, हिन्दी, Português) — dicionário estático da camada OS + **tradução contextual por IA de toda a tela** (textos, placeholders, títulos), reaplicada quando a base redesenha; cache no servidor sem dado pessoal.
  - **Grafo de funcionalidades** (arrastar blocos, conectar por portas, zoom/pan, nós que abrem módulos), salvo por usuário.
  - **Notas da agenda**: calendário mensal, notas por dia e **ligações cruzadas** entre notas de dias diferentes.
  - **Comunidade**: salas de chat em tempo real (WebSocket) e **videochamada WebRTC** em malha (até ~4 pessoas), STUN + TURN com credenciais efêmeras.
  - **Avatar 3D** (Three.js) gamificado: chef de "massinha" que segue o cursor, pisca, pula; arrastável; silenciável (voz + sons); XP e nível; responde com os dados do próprio usuário (IA com consentimento, senão busca local).
  - **Conta do servidor**: login na API real e troca obrigatória da senha inicial.
- **Back-end** (`app/os/`): rotas `/os-api/*` (info, permissões, tradução, grafo, notas, chat, avatar, LGPD), WebSocket `/os-ws` com verificação de origem, sessão e permissão; IA com failsafe Gemini → Anthropic → OpenAI e quarentena de chaves.
- **RBAC**: novas funcionalidades autorizáveis por usuário (`os_graph`, `notes`, `chat`, `video`, `avatar`, `i18n_ai`) no mesmo modelo `features`/`can_use` da base.
- **LGPD**: consentimentos versionados por finalidade; exportação (portabilidade) em JSON; eliminação com anonimização do que a lei obriga a manter; mascaramento de e-mail/telefone/CPF/CNPJ/cartão/CEP antes de qualquer IA; retenção do chat (30 dias, configurável); preferências locais sem dado pessoal.
- Migração `004_os_layer.sql`; 11 testes unitários (`npm test`).

### Alterado
- `server.js`: suporte a `BASE_PATH` e `COOKIE_NAME` (homologação em `/teste/` com cookie próprio), CSP com WebSocket/mídia, `Permissions-Policy` com câmera/microfone, encerramento gracioso.
- Repositório reorganizado: `app/`, `db/migrations/`, `deploy/`, `docs/`. O instalador sem Docker foi mantido em `deploy/bare-metal/` (caminhos ajustados).

### Corrigido
- `001_gusto_schema.sql` não aplicava num PostgreSQL real: `EXCLUDE USING gist` com `uuid` exige a extensão `btree_gist` (adicionada).
- `/os/vendor/three.module.min.js` servido a partir do pacote `three`.

### Segurança
- Segredos de infraestrutura gerados e mantidos só na VPS (`.env.gerado`, 600); o GitHub carrega apenas chaves de aplicação (`SERVIDOR_ENV`).
- A app não recebe a senha de superusuário do banco (lista explícita de variáveis no compose).

### Não verificado nesta iteração
- Deploy real na VPS (scripts validados por sintaxe; stack validada com PostgreSQL 16 + PostGIS local, sem Docker Hub).
- Videochamada entre dois navegadores reais e TURN.
- Tradução e assistente com provedores de IA reais (validados com servidor simulado compatível com OpenAI).

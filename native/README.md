# Cinzas do Ermo — Estabilidade e fundação de mundo (2.0-native.13)
## O Legado dos Vigias · edição desktop (prévia de migração)

Portagem em Godot 4.8/GDScript, com renderização 2D nativa OpenGL Compatibility.
Não é um WebView, Electron, site empacotado ou navegador. O executável exportado
contém a engine e o PCK. O HTML/JavaScript em `docs/` continua sendo a edição web 2.0
e não é carregado pelo aplicativo nativo. Node é necessário somente se um desenvolvedor
quiser regenerar o catálogo a partir da edição web.

### Mudanças native.13
- Perfil com gravação verificada e cópia anterior válida, recuperação de primary/backup/temporário e aviso explícito de falha. Escolhas permanentes só se confirmam após persistência; resultado informa falha e permite tentar salvar sem duplicar recompensas.
- Configuração opcional de diagnóstico local: janela de até 180 frames ativos, tempo médio/p95, FPS aproximado e quantidade de inimigos. Menu/HUD atualizam rótulos de combate a 20 Hz; simulação e balanceamento não mudam. Não é telemetria remota.
- [Fundação do mundo](design/native13-world-foundation.md) e [inventário rastreável](design/world-inventory.json) preservam os dados canônicos existentes. Nenhuma expansão narrativa nova nesta versão.
- QA físico GPU/controle e desempenho no PC-alvo continuam necessários; a release pública precisa de CI Windows e render OpenGL bem-sucedidos.

### Jogar no Windows (64 bits)

Extraia o ZIP e abra `Cinzas_do_Ermo.exe` (não precisa instalar Godot).
O jogo funciona offline; não solicita Google ou acesso ao GPT. A primeira campanha
começa com o perfil local novo. O download ainda não possui assinatura digital.
Não desative proteções do sistema. A edição usa os recursos originais do projeto.

| Ação | Teclado | Controle (Xbox/compatível) |
| --- | --- | --- |
| Mover | WASD ou setas | Analógico esquerdo |
| Cortes automáticos | automáticos | automáticos |
| Golpe forte, contra-ataque, execução | automáticos | automáticos |
| Runa | automática | automática |
| Habilidade própria | automática | automática |
| Esquiva | Espaço | A |
| Aparo | automático a cada 4–5 s, ao receber dano | automático |
| Elixir | automático abaixo de 36% da vida | automático |
| Interação | G | LB |
| Mapa | M | View |
| Pausa | Esc ou P | Start |
| Navegar nos menus | WASD ou setas | Direcional ou analógico esquerdo |
| Confirmar no menu | Enter / Espaço | A |
| Trocar seção no acampamento | Q / E | LB / RB |
| Voltar nos menus / retomar pausa | Esc | B |
| Alternar tela cheia | F11 | — |

### Caderno dos Vigias — native.12
- Menu principal com arte original e seleção nítida; quatro seções do acampamento (Caçada, Vigia, Acampamento e Códice), todas as 16 páginas preservadas. Troca rápida Q/E e LB/RB.
- Seleção de mapas em lista e painel de bioma, guardião, nível, recompensa; contratos e descidas preservados. Capítulos de campanha concentrados em Crônicas.
- Seleção de vigias com retrato, prévia de personagens bloqueados, habilidade e confirmação separada. Árvore de talentos em dois ramos com custo de 1/2 pontos, pré-requisitos, especialização e redistribuição.
- Bestiário paginado e filtrado por criatura, guardião ou abatido; mantém segredos ocultos, fraquezas, padrões e dicas.
- Anel de foco visível, restauração após ações, rolagem guiada pelo foco, navegação direcional explícita, repetição do analógico com zona morta e dicas adaptadas ao dispositivo. As escolhas durante a partida e pausa usam o mesmo foco. Importação de arquivo e login do Google abrem superfícies do sistema que têm controles próprios.
- Referências de organização (não de reprodução visual): Halls of Torment (hub, Registro de Salões e LB/RB), Hades (clareza de progressão, custo e requisitos de melhorias). Arte original do projeto.
- Mudança exclusiva da versão desktop; perfil, combate e assets de native.11 preservados.

### Combate reativo — native.11
- Edrik: Talho e Ceifa marcam inimigos por 4 s, Estocada consome marca com +28% dano e +18 postura; Estocada da Guarda prioriza inimigos preparando ataques, consome marcas e ganha pressão adicional. Bastião de Sal revida uma vez por ativação e recupera Bravura; esquiva perfeita também dá Bravura. Juramento com 6 cargas lança eco após 0,65 s.
- Inimigos: 39 perfis de ataque, com garras, golpes circulares, saltos, esmagamentos, investidas, rajadas, poças tóxicas e ondas/erupções escalonadas; chefes rotacionam repertório conforme fase. Posições e direção são fixadas no início da preparação; indicadores de área e linha compartilham a geometria de combate. Investidas avançam em passos limitados pela colisão. Padrões secretos preservados.
- Bestiário exibe repertório de ataques. Combate continua automático; movimento e esquiva são manuais. Sprites, splash e IDs de save preservados.

### Refinamento visual de Edrik — native.10
- Personagem humano, capuz de lã verde-oliva, peitoral de aço gasto, couro marrom, manto dividido, fivela e espada de latão envelhecido.
- Os 36 quadros de Edrik redesenhados diretamente na grade de 96 × 96 com densidade e acabamento de pixel individual; paleta terrosa em diálogo com os biomas. Sem interpolação de sprites.
- Splash art original de 1024 × 1536 integrada à seleção de heróis, com roupa e arma correspondentes ao sprite.
- Regras, habilidades, perfil, colisão e sincronização de sombras da native.9 preservados.

### Rework Edrik · Juramento da Aurora
- Talho, Estocada e Ceifa formam um ciclo automático; acertos geram Bravura (máximo 6).
- Estocada da Guarda: perfura o arco frontal e quebra postura; contra-ataque após aparo/esquiva.
- Bastião de Sal: explosão de sal e proteção temporária.
- Juramento da Aurora: consome Bravura para ampliar alcance, dano e postura; quatro cargas liberam uma onda adicional. Contra chefes ou em vida crítica pode disparar antes.
- Duelista e Vanguarda preservam os identificadores de especialização e mudam o comportamento do kit, sem invalidar os talentos já aprendidos.
- 36 quadros exclusivos de Edrik (18 redesenhados + 18 novos), 96 × 96; 3 direções com espelhamento e contato de sombra calculado por silhueta.
- Combate automático para todos os seis vigias; apenas movimentação e esquiva são ações manuais de combate. Interação, menus e escolhas continuam explícitos.
- A edição de navegador continua no motor JavaScript legado; o rework se aplica ao desktop.

### Atualização 2.0-native.8 — 96px e sombras sincronizadas

- 313 quadros de atores e 23 objetos/familiares renderizados diretamente na
  grade 96 × 96, com contornos finos de um pixel, geometria sub-bloco e
  detalhes do traje. Não é ampliação de imagens prontas; o gerador mantém
  o sistema de coordenadas de desenho e rasteriza as primitivas em dobro.
  A área dos sprites em jogo não muda, nem as colisões ou o perfil.
- A sombra usa a faixa de apoio opaca e o mesmo retângulo, escala, espelho,
  deslocamento de pose e câmera do quadro renderizado. Familiares e
  cenário recebem sombra com contato real; sombras de atores em movimento
  são calculadas uma única vez antes da ordenação em profundidade.
- Atlas em `assets/v208/`, layout em `data/pixel-art.json`;
  `node native/tools/pixel-art.cjs` regenera os recursos. Os atlas antigos
  ficam no Git mas são excluídos dos exports. Texturas de terreno permanecem 80px.
- QA verifica todos os 313 quadros, espelhamento e transformação da câmera,
  os 23 objetos/familiares, e compara o framebuffer com e sem sombras em
  repouso, ataque para esquerda e esquiva/recuo; não depende de GPU física.

### Atualização 2.0-native.7 — pixel art original, sem recortes de IA

* Substituição integral dos quadros de vigias e monstros por arte construída
  em grade de 48 × 48 pixels, com contornos definidos, paletas de até 32
  cores por quadro e transparência de 0 ou 255. Sem redimensionar pinturas
  ou aproveitar pixels de imagens geradas anteriormente.
* 108 quadros de vigias: 18 por personagem (repouso, duas passadas, guarda,
  ataque e esquiva nas três direções). 205 quadros de criaturas: 38
  monstros + três estados do Usurpador, com repouso, duas passadas,
  preparação e ataque por aparência. 313 quadros distintos.
* 20 objetos e três familiares recriados em pixel art, oito terrenos
  de 80 × 80 pixels com textura discreta. Partículas quadradas, projéteis
  com núcleo pixelado e filtros nearest-neighbor, âncora estável e sem
  deformação/rotação subpixel de atores. As ilustrações dos menus e os
  ícones de equipamento permanecem.
* Código-fonte editável em `tools/pixel-art.cjs` (Node, sem dependências);
  quatro atlas PNG em `assets/v207` e registro em `data/pixel-art.json`.
  A arte anterior fica no histórico do projeto, não é carregada pelo
  jogo nativo nem incluída nos novos exports. Nenhuma mudança nas
  colisões, combate, salvamento ou edição web.
* Validação do conteúdo dos 313 quadros: margem transparente, ausência
  de pixels semitransparentes e componentes desconectados, paletas e
  hashes distintos. Teste gráfico do bestiário completo e habilidades
  em OpenGL por software.

### Atualização 2.0-native.6 — animação e combate visual

* Seis vigias têm 54 novas poses em três atlas (duas passadas em três
  direções, guarda/preparação, ataque e esquiva por personagem). Mantêm-se
  os dezoito quadros originais de repouso. Animação combina keyframes e
  transições procedurais, não rig esquelético completo.
* Onze criaturas que reutilizavam o Umbral agora têm arte dedicada
  (chefes raros, territoriais e lunares e inimigos noturnos). Doze
  criaturas-base ganharam poses de ataque; os demais usam animação
  procedural por estado. Todos os 39 registros têm arte própria.
* Peso e direção de movimento por deslocamento real, inclinação,
  sombras elípticas, ordenação dos atores por profundidade, poses de
  preparação/impacto/recuo, tremor de postura, morte com dissipação e
  rastro de esquiva. Projéteis elementais têm trilhas e pontas.
* Efeitos de habilidades: arcos e estocadas de arma, expansão de runa
  geométrica, sal, brasas, névoa venenosa, virotes, escudo, aparo,
  esquiva perfeita, poção e partículas de impacto. Limites de partículas
  e opção de efeitos reduzidos, salva separadamente do perfil.
* Cinco novos atlas WebP em `assets/v206`, arte original gerada a partir
  do catálogo visual do Ermo. A camada de efeitos não consome o RNG da
  partida nem altera alcance, dano, colisões ou progressão.
* QA automatizado: cobertura de atlas, poses, prioridade de efeitos,
  limites, interface, gameplay e execução Windows; teste de renderização
  OpenGL real com Mesa/Xvfb no CI Linux. Não é um teste físico de GPU Windows.

### Atualização 2.0-native.5 — arte e interface de combate

* Cinco atlas autorais da edição web, 81 células (73 ícones + 8 panoramas),
  compartilhados via AtlasTexture do Godot; recorte das regiões corrigido para 2 × 4.
* Menus, 16 abas, equipamentos, alquimia, talentos, poderes, evoluções,
  bestiário, facções, maldições, relíquias e familiares usam a arte correspondente.
* HUD com sete slots ilustrados, indicação de disponibilidade e teclas/controle;
  escolhas de evolução também ilustradas. Layout e navegação do native.4 preservados.
* 20 sprites ambientais originais, árvores, pedras, colunas, baús, altares,
  santuários e marcadores de exploração; sem mudanças na geometria de colisão.
* Todos os recursos são locais, reutilizados de `docs/assets/art/` e
  `docs/assets/ermo-{cenarios,objetos}.png`. Nenhuma imagem remota em runtime.
* Testes de correspondência de atlas, cards e HUD em quatro resoluções,
  além de testes das regras e simulações. Salvamento local inalterado.

### Correção 2.0-native.4 — navegação e layout

Relatos no Windows: textos quebravam letra por letra, o retorno das opções
ficava fora da janela e algumas abas (incluindo Talentos) fechavam o jogo.
A reprodução automatizada identificou rótulos com largura de 1 px e o erro
do Godot de liberar um objeto durante a emissão de seu próprio sinal.
O descarte das interfaces agora é diferido, com proteção contra cliques
enfileirados em telas antigas. Cabeçalhos e retornos são fixos, as áreas
longas têm rolagem, as cartas se reorganizam com a largura da janela,
e Esc/B voltam nos menus (a escolha obrigatória de nível deve ser concluída).
O perfil local mantém o mesmo caminho e formato, sem migração adicional.

A suíte de UI injeta eventos reais de mouse, Escape e controle no viewport
do Godot, abre todas as 16 abas, aprende talentos, redimensiona a janela e
testa pausa, mapa e resultados em 960×540, 1280×720, 1920×1080 e 2560×1080.
O teste é headless: não substitui a validação visual em um PC físico.

### O que está nesta prévia

* Catálogo original: seis vigias, 39 registros de monstros no bestiário, sete
  contratos/biomas. Os inimigos da seleção nativa usam os atlas originais quando
  há quadros correspondentes; registros de sistemas mais avançados ainda não são
  todos encontros jogáveis. Naira é desbloqueável ao vencer Catacumbas do
  Lamento; Varek ao derrotar um chefe lunar durante eclipse.
* Combate e movimento reimplementados: combos automáticos, postura/ruptura,
  guarda direcional, aparo e esquiva perfeita, contra-ataques, execução,
  habilidades e fraquezas elementais; escolhas de nível e cinco evoluções.
* Sete contratos, cinco arenas abertas com obstáculos e pontos de interesse,
  duas masmorras com andares procedurais e selos, descidas com três andares,
  chefes de três fases e arena final do Usurpador (desbloqueada pela crônica).
* Equipamento, raridades, alquimia, árvores de armas, maestria, três melhorias
  do acampamento, conquistas, títulos, desafios e progresso local; atlas,
  música e ambiências reaproveitados.
* Interface de jogo nativa, HUD, mapa, pausa, escolhas, menus, suporte a controle
  e tela cheia.

### Atualização 2.0-native.2 — validação e ampliação da migração

- IA de masmorra com navegação BFS, verificação de largura dos corredores e
  avanço real por todos os três pisos. Simulação com entradas de movimento,
  combatendo e escolhendo melhorias, sem teleporte, invulnerabilidade ou HP
  injetado nas partidas completas. Índice espacial de obstáculos e projéteis
  por ID, escolha pseudoaleatória com seed e física de passo fixo.
- 36 talentos individuais, 12 especializações, 15 efeitos lendários, quatro
  conjuntos, aprimoramentos de arma +0 a +5, afixos, encantamentos e três
  familiares. Equipamentos alteram atributos e habilidades na arena.
- Cinco edifícios com três níveis, três facções e reputação, crônica com três
  desfechos e prestígio; eventos e chefes mundiais opcionais, duas cadeias de
  quatro capítulos. O Usurpador passa a ser desbloqueável sem importar a web.
- Campanha lunar simplificada em quatro fases, criaturas noturnas, dois chefes,
  três rituais e três selos evolutivos. Varek pode ser desbloqueado localmente.
- Quatro dificuldades, quatro maldições, seis relíquias, três ancestrais e
  sobrevivência infinita. Variantes com regeneração, explosão, armadura e fúria,
  baús amaldiçoados, novas evoluções e efeitos de combate.
- Guerra territorial com cinco postos, pressão, reconstrução, cercos com
  duas posições de conquista e defesa da vila em três ondas. Mercado com
  preço/estoque/demanda por turno. Novos menus roláveis, sons de passos/rugidos
  reaproveitados, melhor proteção de perfil e recuperação de backup.

### Atualização 2.0-native.3 — rotas, provações e segredos

- Intendência: cinco escoltas com domínio e espera por turno, risco dinâmico,
  carga dependente do posto, duas emboscadas, inimigos focados na carroça,
  reparo ao repelir a onda e efeitos na economia e na ameaça.
- Provações das duas masmorras: dois de cinco modificadores determinísticos
  por tentativa, três selos, +50% multiplicador e prêmio épico adicional.
- Três juramentos com três graus, metas de uma única caçada e recompensas
  idempotentes. Corrente Rúnica, Estacas de Sal e Voto da Guarda, com suas
  três evoluções reimplementadas.
- Quatro encontros narrativos permanentes e três chefes secretos (Cervo,
  Pranteadora, Serpe), requisitos de exploração/selos, fases com projéteis,
  anéis e focos de perigo distintos, recompensas sem acabar o contrato.
- Fronteira: esconderijos, ruínas, bandos migrantes, pressão por região,
  infestação lunar acoplada à chance de criaturas noturnas.
- Animações procedurais novas sobre os atlas existentes: golpes em arco
  progressivos, rastro de esquiva, reação de impacto, preparação e recuo
  do inimigo, postura de guarda, números de dano e carroça com rodas e
  passada animadas. Encantamentos agora usam o formato web v7 e três níveis;
  a versão string do native.2 é migrada automaticamente.
- Conta Google e nuvem opcional, com OAuth desktop/PKCE e REST autenticada.
  A conexão real depende do cliente OAuth desktop configurado pelo proprietário.

Esta é uma **prévia jogável**, não equivalência funcional completa com a web.
Ainda faltam detalhes históricos (gruta separada, comerciante, sobrevivente,
caçador rival, alquimia de campo e ecologia predador/presa), padrões dedicados de
todos os chefes e sprites com animações quadro a quadro. A provação é de um
andar, separada da descida de três andares. A edição móvel segue fora desta
etapa; testes gráficos, de áudio e gamepad físicos ainda precisam ser feitos.

### Progresso

Perfil local: `%APPDATA%\Godot\app_userdata\Cinzas do Ermo\perfil-nativo.json`
(Windows) ou `user://perfil-nativo.json` (dentro do Godot). Mantenha backup.
Na edição web, exporte o perfil JSON pelo arquivo/caderno. No menu inicial
nativo clique em **Importar perfil web (.JSON)** e confirme a substituição
da cópia local. O jogo preserva campos ainda não portados. A importação manual não modifica
os dados web/Firebase.

### Ativação do Google/Firebase no desktop (opcional)

A edição desktop não usa as credenciais OAuth do aplicativo web. No projeto
**cinzas-do-ermo**, no [Google Cloud Console](https://console.cloud.google.com/auth/clients),
crie um cliente OAuth do tipo **Aplicativo para computador (Desktop app)**.
Configure a tela de consentimento e, se estiver em teste, inclua sua conta
entre os usuários de teste. Baixe o JSON do cliente instalado. Não use chave
de conta de serviço, não troque o cliente Web existente e não publique
credenciais no repositório.

No menu principal, entre em **Conta Google e nuvem → Abrir pasta do perfil**.
Copie o JSON para essa pasta com o nome `google-desktop-oauth.json`.
Volte à tela da nuvem (ou reabra o menu), clique em Entrar com Google e
autorize no navegador do sistema. O jogo continua executável nativo.
Se necessário, confira se o cliente desktop pertence ao mesmo projeto e se o
Firebase aceita o provedor Google para esse cliente. As regras existentes
para `players/{uid}` permanecem intactas.

O login abre apenas uma sessão em memória (sem gravar tokens em disco).
O retorno OAuth usa loopback 127.0.0.1, estado aleatório e PKCE SHA-256;
o Firebase recebe a credencial Google e fornece ID/refresh tokens do usuário.
A interface mostra os dados local e remoto. **Nada é enviado automaticamente.**
Escolha explicitamente carregar a nuvem (backup local adicional) ou enviar o
perfil atual. O envio usa pré-condição de versão/timestamp, revisão +1 e
timestamp de servidor, compatíveis com as regras vigentes. Em conflito,
atualize a prévia e decida novamente. Não há fusão automática de perfis.
A sessão expira com o fechamento do jogo. Na falta de configuração,
o jogo offline permanece inteiramente funcional.

A lógica está testada com respostas simuladas, inclusive renovação/revisão
e conflito. A autenticação real e a sincronização de duas instalações
ainda exigem o cliente OAuth e um teste controlado com uma conta real.

### Desenvolver e compilar

Use Godot **4.8.stable** com templates de exportação da mesma versão.
O projeto é `native/project.godot`. Na raiz do repositório:

```sh
# Reimportar os ativos uma vez:
godot --headless --path native --editor --import --quit
# Executar localmente no editor ou CLI:
godot --path native
# Testar isoladamente, sem gravar perfil do usuário:
godot --headless --path native res://tests/native_test.tscn -- --native-test
godot --headless --path native res://tests/gameplay_test.tscn -- --native-test
godot --headless --path native res://tests/ui_layout_test.tscn -- --native-test
# Exportar Windows 64 bits e Linux 64 bits:
mkdir -p dist
godot --headless --path native --export-release "Windows Desktop" ../dist/Cinzas_do_Ermo.exe
godot --headless --path native --export-release "Linux" ../dist/Cinzas_do_Ermo.x86_64
# Opcional: regenerar o snapshot do catálogo a partir da web 2.0:
node native/tools/snapshot-web.cjs
```

Validação: suíte de regressão, simulação de 13 partidas (setes contratos,
descida, sobrevivência, final, cerco, defesa e ancestral) e testes diretos de
mecânicas, perfil corrompido e recuperação. O workflow 
[Ermo - Windows x64 QA](../.github/workflows/native-windows.yml) executa
as suítes em Windows, exporta e inicia o binário por teste automatizado headless.
O teste de fumaça embarcado usa um perfil transitório, percorre os menus,
simula entrada e movimento, encerra a arena e sai:

```powershell
.\Cinzas_do_Ermo.exe --headless --log-file native-smoke.log -- --native-smoke
```

Teste gráfico presencial, áudio, gamepad físico e FPS comparativo ficam
pendentes. O binário não tem assinatura digital.

Godot Engine: licença MIT; a distribuição inclui avisos da engine e de componentes
de terceiros em GODOT-LICENSES.txt. O conteúdo autoral do Ermo permanece parte do
projeto original.

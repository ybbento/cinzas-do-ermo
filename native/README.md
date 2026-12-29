# Cinzas do Ermo — 2.0-native.2
## O Legado dos Vigias · edição desktop (prévia de migração)

Portagem em Godot 4.8/GDScript, com renderização 2D nativa OpenGL Compatibility.
Não é um WebView, Electron, site empacotado ou navegador. O executável exportado
contém a engine e o PCK. O HTML/JavaScript em `docs/` continua sendo a edição web 2.0
e não é carregado pelo aplicativo nativo. Node é necessário somente se um desenvolvedor
quiser regenerar o catálogo a partir da edição web.

### Jogar no Windows (64 bits)

Extraia o ZIP e abra `Cinzas_do_Ermo.exe` (não precisa instalar Godot).
O jogo funciona offline; não solicita Google ou acesso ao GPT. A primeira campanha
começa com o perfil local novo. O download ainda não possui assinatura digital.
Não desative proteções do sistema. A edição usa os recursos originais do projeto.

| Ação | Teclado | Controle (Xbox/compatível) |
| --- | --- | --- |
| Mover | WASD ou setas | Analógico esquerdo |
| Cortes automáticos | automáticos | automáticos |
| Golpe forte, contra-ataque, execução | F | X |
| Runa | Q | B |
| Habilidade própria | R | Y |
| Esquiva | Espaço | A |
| Guarda / aparo | segurar C | LT |
| Elixir | E | RB |
| Interação | G | LB |
| Mapa | M | View |
| Pausa | Esc ou P | Start |
| Alternar tela cheia | F11 | — |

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

Esta é uma **prévia jogável**, não equivalência funcional completa com a web.
As escoltas das caravanas, a campanha de fronteira detalhada, provações com
modificadores próprios, juramentos, segredos e eventos narrativos específicos,
padrões especiais de cada chefe e efeitos visuais mais complexos ainda
precisam de portagem. A campanha lunar não replica toda a infestação regional
da web. Contas Google/Firebase desktop e mobile permanecem fora desta etapa.
A nova versão mantém o arquivo local da anterior; recomenda-se guardar backup.

### Progresso

Perfil local: `%APPDATA%\Godot\app_userdata\Cinzas do Ermo\perfil-nativo.json`
(Windows) ou `user://perfil-nativo.json` (dentro do Godot). Mantenha backup.
Na edição web, exporte o perfil JSON pelo arquivo/caderno. No menu inicial
nativo clique em **Importar perfil web (.JSON)** e confirme a substituição
da cópia local. O jogo preserva campos ainda não portados, mas não sincroniza
nem modifica os dados web/Firebase.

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

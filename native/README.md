# Cinzas do Ermo — 2.0-native.1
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
  Lamento; Varek depende de importar o registro do chefe lunar da web.
* Combate e movimento reimplementados: combos automáticos, postura/ruptura,
  guarda direcional, aparo e esquiva perfeita, contra-ataques, execução,
  habilidades e fraquezas elementais; escolhas de nível e cinco evoluções.
* Sete contratos, cinco arenas abertas com obstáculos e pontos de interesse,
  duas masmorras com andares procedurais e selos, descidas com três andares,
  chefes de três fases e arena final do Usurpador (requer desbloqueio do perfil).
* Equipamento, raridades, alquimia, árvores de armas, maestria, três melhorias
  do acampamento, conquistas, títulos, desafios e progresso local; atlas,
  música e ambiências reaproveitados.
* Interface de jogo nativa, HUD, mapa, pausa, escolhas, menus, suporte a controle
  e tela cheia.

Esta é uma **prévia jogável**, não equivalência funcional com toda a edição web 2.0.
A migração de guerra territorial, facções, campanha narrativa e finais, eventos
mundiais, reconstrução avançada, comércio, rituais lunares, familiares, afixos,
encantamentos, endgame completo, talentos/especializações e animações detalhadas
ainda precisa ser concluída. A sincronização Firebase, contas Google e mobile
não estão presentes. O balanceamento e o desempenho também precisam de validação
em máquinas reais; não há afirmação de aumento de FPS comparado à web.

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
# Exportar Windows 64 bits e Linux 64 bits:
mkdir -p dist
godot --headless --path native --export-release "Windows Desktop" ../dist/Cinzas_do_Ermo.exe
godot --headless --path native --export-release "Linux" ../dist/Cinzas_do_Ermo.x86_64
# Opcional: regenerar o snapshot do catálogo a partir da web 2.0:
node native/tools/snapshot-web.cjs
```

Validação desta edição: 56/56 verificações automatizadas no Godot headless,
600 passos simulados de estresse de horda (140 inimigos iniciais), exportação
x64 Windows/Linux e inicialização do binário Linux em headless. Não foi possível
executar o binário Windows aqui nem validar gráficos, áudio e controle físico em
ambiente Windows. O binário é exportado sem assinatura.

Godot Engine: licença MIT; a distribuição inclui avisos da engine e de componentes
de terceiros em GODOT-LICENSES.txt. O conteúdo autoral do Ermo permanece parte do
projeto original.

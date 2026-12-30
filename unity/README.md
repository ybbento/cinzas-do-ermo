# Cinzas do Ermo · 2.1-unity.1

**Prévia interna de produção**, Unity 6.3 LTS (6000.3.30f1), C#.
Continuação da 2.1-unity.0 na branch `production/unity`, sem substituir native.13 ou modificar saves antigos.

## Gerar o executável Windows x64
1. Extraia o ZIP inteiro em uma pasta nova e local. Não copie por cima da versão anterior.
2. É necessário Unity Hub com o Editor **6000.3.30f1**, licença ativa e Windows Build Support (Mono). Não envie credenciais nem arquivos de licença.
3. Feche o Editor se estiver aberto neste projeto. Execute `Gerar_Executavel_Windows.cmd` com duplo clique. O script procura o Editor na pasta padrão do Hub; para instalação diferente, defina a variável de ambiente `UNITY_EDITOR` para o caminho do Unity.exe.
4. O Unity local gera uma nova pasta `output/Windows/build_.../`, com `CinzasDoErmo.exe`, `CinzasDoErmo_Data`, UnityPlayer.dll e demais dependências. Após a compilação, o script executa o player em modo smoke test e só informa sucesso se houver os marcadores de build e smoke. Não mova apenas o .exe.
5. Se falhar, consulte `logs/unity-build.log` ou `logs/unity-smoke.log` dentro da pasta da tentativa.
6. Alternativa manual: adicione a pasta do projeto no Hub, abra com 6000.3.30f1, use **Ermo → Prepare Playable Scene**, Play; para compilar, **Ermo → Build Windows Preview**.

O arquivo .cmd não é o executável do jogo: usa o Unity instalado/licenciado localmente para produzi-lo. Nenhum executável Unity foi incluído nesta prévia de fonte. O ambiente de desenvolvimento automatizado não possui Editor/licença Unity; o CI testa o domínio .NET, recursos e integridade do pacote, não a importação/compilação Unity.

## Controles
- WASD/setas ou analógico: movimento
- Espaço/A: esquiva (direção travada durante o dash)
- Esc/B: pausa; Enter/A: confirmar menus; combate totalmente automático.

## Mudanças 2.1-unity.1
- Vale das Brumas: trilhas, pinheiros, árvores mortas, arbustos, pedras, ruínas/colunas e pequenos pontos de referência com IDs/atlas existentes; layout semeado, colisão de contato, navegação tangencial local, spawns válidos, câmera confinada.
- Edrik: seis formas/poses originais, ataque em preparação, impacto e recuperação, cancelamento da preparação pela esquiva, Bravura, marcas, contra-ataque, efeitos direcionais e rastros reais do dash.
- Inimigos: avisos direcionais, corredores de saltos, projéteis com colisão, impactos circulares, anéis de perigo visíveis, cadência por fase do chefe.
- Visual: 78 frames de atlas (67 anteriores + trilha e 10 objetos), pivô de contato por frame e sombras coincidentes, caminhar ligado à distância percorrida, transparência da copa quando cobre o jogador, FX em pixel art procedurais, indicadores e recargas no HUD. Sprites originais preservados, não houve redesenho completo de todos os personagens.
- Edrik/Vale continuam sendo a única fatia jogável. Os outros cinco vigias, seis regiões e restante do catálogo ficam acessíveis como registros, sem falsa paridade. Progresso somente na sessão.

## Desenvolvimento e testes
No clone, `python -m pip install Pillow==11.3.0`, `python unity/tools/prepare.py`, `dotnet run --project unity/tests/Ermo.Domain.Tests.csproj -- unity/Assets/Resources/ErmoContent/slice.json`.
O preparo usa os dados/arte originais native.13 e hashes SHA-256. Resources gerados são distribuídos no ZIP e não duplicados no repositório. O núcleo simula em 60 Hz independentes do Unity e limita a horda a 160. Testes em Windows/Linux .NET, sem alegar FPS real. O modo smoke do player real valida carregamento dos recursos, cena, simulação e objetos visuais estruturais; não substitui inspeção dos gráficos, áudio, controle físico ou benchmarking.

## Próximos portões de qualidade
- Validar importação, zero erros no Editor, build Windows e smoke no computador autorizado; testar controles e inspeção visual manual (incluindo sobreposição de árvores, escala e sombras); medir frame times p95/p99 em build standalone.
- Refinar cenário, colisões, legibilidade, balanceamento e feedback; adicionar áudio autoral, variações de sprite e narrativa ambiental do catálogo. Estas alterações não concluem a paridade.
- Persistência Unity independente, migração opt-in com backup/validação, demais personagens, mapas e sistemas antes de publicar a substituição de native.13. Não há migração automática nem acesso ao Firebase.

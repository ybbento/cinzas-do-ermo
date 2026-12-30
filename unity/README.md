# Cinzas do Ermo · 2.1-unity.3

**Prévia interna de produção**, Unity 6.3 LTS (6000.3.30f1), C#.
Continuação de 2.1-unity.2 na branch `production/unity`, sem substituir native.13.

## Gerar o executável Windows x64
1. Extraia o ZIP inteiro para uma pasta nova e local. Não copie por cima da versão anterior.
2. É necessário Unity Hub com o Editor **6000.3.30f1**, licença ativa e Windows Build Support (Mono). Não envie credenciais nem arquivos de licença.
3. Feche o Editor se estiver aberto neste projeto. Execute `Gerar_Executavel_Windows.cmd` com duplo clique. O script procura o Editor na pasta padrão do Hub; para instalação diferente, defina `UNITY_EDITOR` com o caminho do Unity.exe.
4. O Unity local gera uma nova pasta `output/Windows/build_.../` com `CinzasDoErmo.exe`, `CinzasDoErmo_Data`, UnityPlayer.dll e dependências. O script roda o player em modo smoke e só informa êxito com os marcadores de build e smoke. Não mova só o .exe.
5. Se falhar, consulte `logs/unity-build.log` ou `logs/unity-smoke.log` dentro da tentativa. Alternativa manual: adicionar ao Hub, **Ermo → Prepare Playable Scene**, Play, **Ermo → Build Windows Preview**.
6. O ambiente de desenvolvimento não dispõe de Editor/licença Unity. Nenhum .exe Unity pré-compilado está neste ZIP. O teste do núcleo .NET e a análise sintática não comprovam compilação pelo motor.

## Gameplay
WASD/setas/analógico: movimento. Espaço/A: esquiva. Esc/B: pausa/voltar; Enter/A: confirmar. Habilidades automáticas. Aproxima-te dos marcos de exploração para interagir; o diálogo e a invocação pausam a simulação. Recusar não consome o encontro; afasta-te e volta.

## Mudanças em 2.1-unity.3 — arte do Vale das Brumas
- Arte original do projeto, executada por código raster com pontos, polígonos e paletas desenhados; fork dedicado dos primitives/poses do gerador native.13. Nenhum asset de franquias externas. 45 poses Edrik (15 × 3 vistas), 56 poses de sete inimigos (8 por criatura), 13 objetos redesenhados + três variantes, terreno contínuo de 1550 × 1000 pixels lógicos (3100 × 2000 unidades). Total 118 entradas, incluindo o piso. Retrato/splash anterior preservado nesta rodada; não houve redesenho integral de todos os vigias.
- Quatro passos por ciclo baseados na distância percorrida, idle alternado, preparação real (pendingAction), impacto no tick da aplicação de dano, recuperação e esquiva com prioridade. Fases dos inimigos seguem Wind/StrikeLeft, não cronômetro cosmético. A simulação e seus números permanecem os mesmos.
- Âncora de piso X/Y fixa por ator, pivôs inteiros, sombra oval com largura independente da pose e da inversão. Ordenação por profundidade; árvores/ruínas à frente do jogador ficam transparentes se o encobrirem. Culling de objetos fora da câmera e um único sprite de terreno substitui 135 tiles da versão antiga.
- Luz **simulada em 2D**, sem URP: brilho local do vigia/brasas/marcos, bruma baixa abaixo de atores e avisos, modulação de valor moderada. Ameaças têm contorno/textura e são renderizadas acima do cenário. Anéis de perigo usam faixa correspondente a ±22 unidades da colisão; projéteis e avisos continuam visíveis no modo leve. F / Y ou menu de pausa alternam Detalhado/Leve, opção local independente do save. Leve retira névoa, glow e rastros de esquiva, reduz opacidade dos VFX do jogador, sem mudar alcance, dano, timing ou RNG. Sem flashes de tela inteira.
- Arte gerada determinística em `tools/art-v3.cjs`, com manifesto de layout e validação de borda, alpha binário, componentes, unicidade e pivôs. Comparação offline do renderer de assets não substitui captura real no Unity. Performance ainda não medida na Unity.
- Critério do manual §§19–21 aplicado à fatia Edrik/Vale: material/silhueta, terreno de baixo contraste, trilha do mapa original, ameaças sempre legíveis, nenhuma nova história, nenhuma alteração de save, perfil ou dificuldade. Próximo: testar build e inspeção visual/controle em 960×540, 1280×720, 1920×1080 e ultrawide.

## Preservado de 2.1-unity.2
- Perfil Unity independente, checksum SHA-256, schema 1, substituição atômica, cópia de segurança, recuperação preservando a versão corrompida, bloqueio contra instância desatualizada e confirmação antes de aplicar decisões. Talentos, contadores, marcas, escolhas, descobertas, relatório e recibos de conclusão persistentes. Não importa/escreve Godot, web ou Firebase.
- História do peregrino com texto e duas escolhas do catálogo: amparar (+8 vitalidade) ou negociar (+3 dano), efeito apenas nas caçadas futuras. Escolha salva uma vez; se gravação falhar, encontro fica disponível.
- Dois baús determinísticos e Pedra do Eclipse após decisão. Quatro marcas por baú, guardião Cervo do Eclipse com ataques radiais e anel a partir da fase 2, cadência por fase, recompensa de 14 marcas ao derrotá-lo; contrato principal continua, guardião normal aguarda final do secreto. Recuperação de vida/elixir de acordo com a regra original. Relíquia `dusk` registrada no códice, **não equipamento utilizável ainda**; loot de equipamentos e inventário completos pendentes.
- Briefing, relato de vitória/derrota/abandono, códice, mini-mapa com marcos locais, indicadores e 86 referências do atlas original (mais 5 frames do Cervo e 3 objetos de exploração). Não há cânone novo, não redesenha personagens de outras regiões.
- Abandono registra relato e descobertas, sem conceder recompensas da caçada. Benefício da decisão narrativa já gravada é preservado. Edrik e Vale das Brumas seguem única fatia jogável; 6 vigias, 7 regiões, 39 fichas no catálogo.
- Persistência: `Application.persistentDataPath/UnityPreview21/profile-v1.ermo-profile`; use o mesmo product/company do builder. Backup `.bak`. Se inválido sem backup, jogo não sobrescreve perfil; progressão bloqueada, usuário pode jogar sem gravar ou corrigir manualmente com backup. Nunca copiar por cima de saves antigos.

## Desenvolvimento e testes
No clone (Node 22, Python 3.12, .NET SDK 8): `python -m pip install Pillow==11.3.0`; `python unity/tools/prepare.py`; entre em `unity` e rode `dotnet run --project tests/Ermo.Domain.Tests.csproj -- Assets/Resources/ErmoContent/slice.json`; volte à raiz e rode `python unity/tools/validate.py`.
O preparo usa dados e fonte da direção artística native.13 e gera os atlas Unity v3; manifesto contém hashes SHA-256 dos insumos. Recursos gerados estão no ZIP e não duplicados no Git. Testes .NET Windows/Linux, parser Roslyn para sintaxe C# runtime/editor (sem referências Unity), validação estática; simulação 60Hz com cap de 160. Smoke da build real não grava perfil do usuário e valida recursos, cena e simulação, não FPS ou qualidade visual.
Antes de publicar: importação/compilação real e teste visual/controle físico; inspeção do perfil Unity e fallback; FPS/p95/p99 no Windows standalone; aprimorar arte, animações, áudio, equilíbrio e sincronização de todos os outros sistemas; migração de saves opt-in com backup/verificação. Main/native.13 continua fallback.

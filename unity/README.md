# Cinzas do Ermo · 2.1-unity.0

**Prévia interna de produção**, Unity 6.3 LTS (6000.3.30f1).
A escolha da engine segue a decisão do Yan em 30/12/2026 após os testes manuais de gameplay do Engine Lab. O FPS de laboratório não é um benchmark de paridade do jogo completo. A branch de produção parte da native.13 (`e06025c0bbb74c6dfa50a67c122090844329ac8c`), sem substituir a publicação estável.

## Abrir no Windows
1. Extraia o ZIP para uma pasta nova. No Unity Hub, Projetos → Adicionar projeto do disco; selecione a pasta `Cinzas_do_Ermo_Unity` que contém Assets, Packages e ProjectSettings.
2. Abra com 6000.3.30f1. Não vincule projeto de nuvem para este teste; não é necessário.
3. Aguarde a importação. No menu **Ermo → Prepare Playable Scene** (gera a cena de entrada). Pressione Play e abra o contrato.
4. WASD/setas ou analógico; Espaço/A esquiva; Esc/B pausa. Enter/A confirma opções. O combate dispara automaticamente.
5. Para gerar um executável local: **Ermo → Build Windows Preview**; exige módulo Windows e licença local. Não é a release pública.

## Desenvolvimento e testes
No clone, executar `python -m pip install Pillow==11.3.0`, `python unity/tools/prepare.py`, `dotnet run --project unity/tests/Ermo.Domain.Tests.csproj -- unity/Assets/Resources/ErmoContent/slice.json`. O preparo deriva os recursos da native.13, mantém os IDs, as imagens e uma lista de hashes SHA-256; os Resources gerados não são duplicados no Git. O projeto distribuído inclui esses arquivos. O domínio C# não depende de UnityEngine; simulação 60Hz, seed, cap de 160 e renderer de sprites reutilizável. Não confundir teste de domínio .NET com compilação do Editor/validação do renderer Unity.

### Escopo desta fatia
- Pedra do Freixo (interface de entrada com arte original) → Edrik → Vale das Brumas (210 s até o guardião) → partida → melhorias/pausa → vitória/derrota → retorno.
- Edrik: Talho, Estocada, Ceifa, Estocada da Guarda, Bastião de Sal e Juramento da Aurora; marcas, Bravura, esquiva perfeita, sal, rupturas, eco; seis poses exclusivas; melhorias automáticas e talentos originais em dois ramos.
- Lodento, Rasga-mato, Umbral, Casca-oca, Sentinela Oca e Vigia do Breu, com ataques e avisos distintos. Chefe com três faixas de HP e padrões.
- 39 fichas do bestiário, 6 vigias e 7 contratos no índice de conteúdo; só Edrik/Vale jogáveis. Sprite de 96 px, filtro point, pivôs derivados do contato de cada frame e sombras no mesmo contato.
- Progresso **apenas na sessão**, por segurança: nenhum save Godot ou Firebase é lido ou escrito. Nenhuma senha, conta ou licença incluída.

### Antes de chamar de substituto da native.13
1. Importar no Editor, zero erros de compilação, testar resolução/aliases/controle real, câmera, sombras e feedback de golpes; validar no Windows e em hardware de referência. Fazer build de teste e repetir comparação em 1280×720 com FPS, p95/p99, profiler.
2. Refinar colisão/obstáculos, mapa e cenário, telegráficos (corredores/arcos), feedback audiovisual, paridade dos números e IA, transições completas de fase do chefe e limite de arena. Atualmente mapa plano com terreno repetido, FX básicos, combate parcial, sem áudio.
3. Implementar persistência versionada independente, migração de saves opt-in com backup e validação de ida/volta, peregrino e briefing/relato/códice da native.13; ampliar menus, demais personagens/mapas, especializações e sistemas.
4. Paridade por sistema e teste de regressão amplo antes de publicar; main/native.13 permanece como fallback. Não aplicar nova lore nem substituir fontes originais.

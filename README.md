# Cinzas do Ermo — v1.2: A Arte da Peleia

Roguelite original de ação, sobrevivência e exploração em fantasia sombria. Browser-first, 2D Canvas; modo visitante sem dependências externas. O modo de conta Google é opcional e depende de Firebase configurado pelo proprietário.

## Como jogar
Acesse https://ybbento.github.io/cinzas-do-ermo/ (GitHub Pages), ou sirva `docs/` localmente.
- WASD/setas ou joystick por toque: mover.
- Ataque automático com espada; F/clique: golpe forte.
- R: habilidade exclusiva; Q: runa; Espaço: esquiva; E: elixir.
- G ou botão de interação: abrir baús, desenterrar tesouros e iniciar eventos; M: ampliar/reduzir mapa.
- P/Escape: pausa.

## Novidades v1.2 — A Arte da Peleia
- Três ataques automáticos encadeados (corte, reverso e ruptura): multiplicadores 1,00 / 1,10 / 1,45, arco e pressão crescentes. Apenas golpes efetivamente conectados contam, a sequência reinicia ao sofrer dano ou após 2,1 s sem acerto. Espada, sabre, ferro serrilhado e machado têm trajetórias/tempos de animação e pressão diferentes; as recargas e atributos de equipamento existentes são preservados.
- Postura individual (barra dourada): golpes básicos, fortes e runas exercem pressão, com influência das fraquezas do alvo. Pesados e blindados em guarda mitigam 18% dos golpes de aço que exercem pressão. Postura se recupera após 1,5 s sem pressão; a quebra cancela a preparação de ataque e causa vulnerabilidade (+25% de dano por 2 s, ou 1,1 s nos chefes). Imunidade curta à nova quebra, fases e limites de vida dos chefes preservados; hazards já detonados permanecem ativos.
- Esquiva: direção travada no início (teclas, analógico físico ou virtual; na ausência de entrada usa a última direção). A invulnerabilidade básica continua, mas uma janela de 0,16 s recompensa o impacto evitado, inclusive ao sair do alcance no instante do ataque. Apenas uma esquiva perfeita por investida; pulsos de poças persistentes não contam.
- Contra-ataque: esquiva perfeita recarrega o golpe forte e abre uma janela de 1,4 s. Usa o mesmo comando F/clique, X/□ ou botão de toque para um golpe de +50% em relação ao forte normal, alcance maior e pressão superior. A janela é consumida no uso, expira ou é perdida se sofrer dano; sem alvo no alcance, o golpe é desperdiçado.
- Animação híbrida e efeitos originais: reversão da lâmina, arco ampliado da ruptura, investida visual do personagem, recuo e apoucamento de criaturas atordoadas, rastros, faíscas e anéis de esquiva. Avisos cancelados não ficam flutuando. Modo leve, movimento reduzido, HUD compacto, barras de postura do chefe e de combo, indicação no botão de golpe forte e estatísticas ao final. Sons de confirmação sintetizados pelo mixer existente, sem alterar a trilha.
- Estado de combate vive somente na caçada; perfil v7, regras Firestore, login Google e todos os controles permanecem intactos. Testes de regressão e de combate podem ser executados com `node test/logic.cjs` e `node test/account.cjs`.

## Novidades v1.1 — A Reconstrução do Ermo
- Atlas original com oito materiais de terreno (sete biomas e a trilha), texturas repetíveis espelhadas e transições suaves; pisos de masmorra e bordas de paredes preservam a geometria procedural. A arte anterior permanece como fallback.
- Doze recortes de vegetação e pequenos objetos, distribuídos deterministicamente por bioma e fora da trilha; balanço de folhagem e árvores, sem alterar colisões, exploração ou sorteios.
- Sombras no chão acompanhando o ciclo de luz, iluminação local do jogador, pontos de interesse, lava, tochas subterrâneas e habilidades; neblina em camadas e vinheta. Luzes com limite de quantidade e máscara de baixa resolução. Avisos de ataques, projéteis e números de dano acima da névoa.
- Profundidade por ordenação vertical de cenário, jogador e criaturas. Os quatro vigias recebem doze poses laterais originais (repouso e duas fases de corrida), espelhadas à esquerda/direita e adaptadas ao ritmo do movimento. Mantidas as poses frontais/traseiras e a animação de armas existente.
- Os três atlas são WebP e os recortes carregam uma vez, com fallback. Preferências de efeitos leves e movimento reduzido preservadas. Sem mudança de regras, balanceamento, perfil v7, acesso ou configuração Firebase. Testes de regressão cobrem a lógica e os novos componentes determinísticos, mais um smoke-test de renderização simulada dos sete biomas; desempenho em celulares e controles físicos ainda requer playtest.

## Novidades v1.0.1 — A Arte do Ermo
- Direção de arte original de fantasia sombria: objetos e habilidades com silhuetas reconhecíveis, pintura realista e iluminação contrastada, molduras de raridade; referências de linguagem visual consultadas: [Ravenswatch](https://store.steampowered.com/app/2071280/), [galeria da comunidade](https://steamcommunity.com/app/2071280/announcements/), [Death Must Die](https://store.steampowered.com/app/2334730/), [inventário ilustrado](https://steamcommunity.com/app/2334730), [Curse of the Dead Gods](https://store.steampowered.com/app/1123770/). Nenhuma arte ou interface desses jogos foi importada ou reproduzida.
- Cinco atlas originais: 16 objetos de equipamento/ícones de utilidade, 25 poderes/evoluções, 16 ingredientes/preparações/relíquias, 16 estruturas/brasões/familiares/eventos/relíquia, oito panoramas (sete regiões e uma cena dos juramentos). Total 81 recortes. O registro central `docs/art.js` mapeia por ID e reutiliza os recortes, sem downloads durante as partidas. Arte comprimida em WebP e ícone do navegador derivado da moeda do Vigia.
- Contratos e quadro de eventos ilustrados; inventário, equipamento equipado, forja, encantamento, conjuntos, alquimia, artefatos, fraquezas, facções, familiares, prestígio e navegação com ícones. Cartas de melhorias substituem sigilos por arte pintada, preservando requisitos, estatísticas e ações. No combate, ícones nos botões desktop/toque, build, loot e resultado; equipamentos, ingredientes e poções coletáveis têm recortes com molduras coloridas. XP e plantas continuam com o desenho anterior para manter a leitura das hordas.
- Prévia das cinco construções com pintura original e escala/brilho/pontos de nível conforme progresso (diagrama anterior permanece como fallback). Os sprites animados de personagens, inimigos e terrenos existentes são preservados. Não é uma reformulação das animações quadro a quadro nem da geometria dos mapas.
- Sem alteração em regras de combate, chances de loot, atributos, economia, perfil v7 ou acesso. Testes automatizados verificam cobertura dos IDs e integração da arte além de toda a regressão. Desempenho em dispositivos físicos ainda requer playtest.

## Novidades v1.0 — O Último Refúgio
- Pedra do Freixo: vilarejo gerenciado pelo novo grupo do acampamento. Cinco construções com três níveis cada e bônus cumulativos: forja (+3 dano/nível), paliçada (+2,5% defesa), capela (+6 poder rúnico), botica (+8 vitalidade, elixir adicional nos níveis 1 e 3), torre (+12 alcance de coleta). Custos em marcas e materiais, estágios visualizados nas construções, ilustração panorâmica original. Não é mapa livre de caminhada.
- Companhia do Ferro, Círculo do Freixo e Ordem da Vigília: uma aliança ativa, três patentes (10/30/60 reputação, máximo 100) com bônus diferentes; reputação acumulada em caçadas, eventos e chefes de mundo, com bônus em regiões favorecidas. Trocar de aliança não apaga a reputação anterior.
- Campanha central em três capítulos: reconstruir e jurar lealdade; atingir reputação 12 e vencer dois contratos comuns distintos; concluir evento mundial, chefe de mundo e masmorra. Salva os três desfechos possíveis (Aurora de Ferro, Sementes nas Cinzas, A Última Vigília) e concede uma bênção mecânica diferente por escolha.
- Em contratos comuns de superfície: eventos rotativos surgem a partir de 30 s (invasão, caravana e fragmentos); interações opcionais, com objetivo e tempo limite de 35 s. Vitória rende dez marcas, equipamento raro ou melhor e materiais. O quadro Eventos e o minimapa indicam oportunidades.
- Após a primeira vitória, portais de chefes de mundo surgem a partir de 70 s nas regiões de superfície. Cervo do Freixo Morto, Colosso da Fornalha e Arauto do Véu Branco, com sprites originais, três fases e perigos próprios. Abatê-los rende marcas, materiais e equipamento lendário na primeira vitória contra cada chefe, épico nas seguintes; a caçada principal continua.
- Prestígio: até 10 ascensões, após selar um final e vencer ancestral/provação de endgame. Reinicia somente o ciclo central da campanha e sua bênção, arquiva o final e mantém todo o equipamento, construções, reputação e demais progressos. Cada ascensão acrescenta +2 poder rúnico, +0,03 ao multiplicador de marcas e +12% vitalidade de chefes de mundo.
- Perfil v7 e chave de armazenamento anterior preservados: campos de vilarejo opcionais e migração de vitórias anteriores. Teclado, toque e navegação de controle preservados. Novos testes unitários de custos, efeitos, progresso, três eventos, fases/recompensas de chefes e prestígio; prévia navegada em desktop com HUD de toque. Balanceamento e partidas completas, celular e controle físicos ainda requerem playtest.

## Novidades v0.9 — Breu Encantado
- Quatro variantes de criaturas, com símbolo e círculo colorido: furiosa (+30% velocidade, +35% dano), blindada (+65% HP), regenerante (7% HP/s após 2,5 s sem dano), volátil (explosão marcada após 1,1 s). Variantes concedem 50% mais XP e contam no bestiário.
- Provações em Cripta e Forja, disponíveis após a primeira vitória (Veterano ou superior). Duas de cinco condições por expedição, sorteio sem repetição dentro da mesma run, previsto no acampamento e aplicado aos atributos. Geração procedural e três selos preservados. Vitória: +0,50 ao multiplicador de marcas, 12 marcas adicionais e equipamento extra épico/lendário; campanha e progressão de dificuldade comum permanecem independentes.
- Nove afixos definidos por tipo de equipamento; loot sorteado raro recebe um, épico e lendário dois; incomum pode receber um. Equipamento antigo preservado. Ferreiro permite três níveis de selo por espaço (arma, armadura, talismã) com ingredientes e marcas. Afixos/selos alteram atributos e permanecem na exportação/importação.
- Três familiares equipáveis em Vigias: corvo (arcano à distância), cão (aço, curto alcance), fagulha (escudo e cura). Desbloqueio em 0/1/3 vitórias; um por partida, automaticamente. Desenho procedural animado, sem novos assets de terceiros.
- Baú amaldiçoado em cada expedição: substitui um baú externo ou a tesouraria nas masmorras. Interação voluntária invoca três guardiões variantes; derrota-os em 28 s para receber item épico ou lendário, 9 marcas e 2 essências. Sem tesouro em caso de falha; progresso e recompensas obtidas são liquidados com a caçada normalmente.
- Novos rastros de investida, pulsos rúnicos, trilhas e marcadores, respeitando modo leve. Os atlas originais e a trilha já existente permanecem. Animações procedurais, não sprites quadro a quadro.
- Salva no mesmo perfil v7, com campos opcionais para afixos, selos, companheiro, abates de variantes, provas vencidas e baús. Mantém teclado, controle e toque. Testes automatizados incluem regressão e sistemas novos; balanceamento ainda sujeito a partidas reais.

## Novidades v0.8 — Sob o Céu Partido
- Relógio da expedição: 12 segundos de partida por hora do mundo, quatro horários iniciais rotativos, transição de iluminação contínua e quatro períodos do dia; subsolo não tem ciclo solar.
- Onze condições meteorológicas base, distribuídas por sete regiões. Transições a cada 52 s no exterior e 60 s no subsolo, previsões por número de caçadas concluídas e região, sem dependência de relógio real. Condição atual e efeitos exibidos no HUD. Climas severos afetam velocidade de caminhada (até -9%), cadência das hordas e famílias de inimigos; noite aumenta a pressão, sem reduzir invulnerabilidade da esquiva ou modificar HP/dano base.
- Previsão no caderno de contratos e no resumo do acampamento. Cinco serviços opcionais (abates, exploração e masmorra), com progresso no HUD e pagamento uma única vez ao encerrar, mais bônus de vitória por previsão adversa inicial. Exclusivos de contratos comuns; modos infinito e ancestral ainda têm clima, sem serviços/bônus de previsão.
- IA: feras flanqueiam, conjuradores mantêm distância e anunciam disparos com previsão limitada e alvo travado, pesados avançam frontalmente, hordas alternam ataques por função. Desvios locais externos com lado estável e cache curto; busca em grade das masmorras preservada. Chefes/ataques de fase preservados. Bestiário descreve a função tática.
- Iluminação quente/fria, neblina, chuva inclinada, neve, tempestade, cinzas e calor; mantém opção Leve e preferência de movimento reduzido. Mixer anterior reage às condições e utiliza passos úmidos nos climas molhados. Sem novos arquivos de áudio.
- Perfil v7, controles e sistema de progressão anteriores preservados. Testes automatizados verificam previsões, transições, pagamento e comportamento, além da regressão das versões anteriores. Balanceamento e sensação da IA necessitam playtests completos.

## Novidades v0.7.5 — Ecos do Ermo
- Dois atlas ambientais originais (20 objetos) com recortes em cache, árvores de diferentes biomas, rochas, pilares, gelo e obsidiana, baús abertos/fechados, altares e decoração de masmorras. Mantém os raios de colisão, os pontos de interação e o modo visual leve.
- Trilha instrumental original **Vigília das Cinzas**, loop de 76,4 s; intensidade e filtro variam com a proximidade dos inimigos e dos chefes. Desaceleração sonora nas telas pausadas e menus.
- Cinco gravações ambientais (sete perfis de bioma), com transição suave; seis amostras de passos ativadas pela distância efetivamente percorrida; três vocalizações de criaturas com variações de timbre, distância, posição estéreo e limites de frequência. Efeitos antigos de combate preservados.
- Volume independente de trilha, ambiente e efeitos, além de mute, memorizado separadamente do perfil de progresso. Compatível com navegação do controle e toque; requer gesto do usuário para desbloquear o áudio conforme política do navegador. Pausa de aba reduz a saída a zero. 15 arquivos MP3 (~2 MB).
- Arte e áudio autorais gerados para este projeto; nenhum recurso de jogos de terceiros. Decodificação e regressão automatizadas; a qualidade subjetiva e dispositivos físicos precisam de playtest.

## Novidades v0.7.4 — O Ermo Desperta
- Os 24 monstros existentes, incluindo sentinelas, chefes secretos e ancestrais, receberam ilustrações originais com transparência, integradas ao combate e ao bestiário. Cada família tem locomoção procedural distinta, preparação e recuperação associadas aos estados reais de ataque, reação a acertos, dissolução/queda e sinalização de fases.
- Quatro vigias com 12 novas poses originais (corrida frontal, corrida traseira, combate), além das poses anteriores. Passada proporcional ao deslocamento, respiração, esquiva inclinada, golpe em três estágios, trilha da lâmina e vestígios dos passos. Não são animações completas quadro a quadro.
- Estética dos sete biomas: luz local do vigia, névoa, partículas de floresta, chuva no charco, neve, cinza, brasas e poeira subterrânea; texturas adicionais em regiões abertas. Efeitos de combate e sombras aprimoradas.
- Controles → Efeitos visuais: Automático (detalhado no desktop, leve em toque), Detalhado ou Leve; respeita preferência de movimento reduzido. Decodificação e cache dos sprites, efeitos temporários limitados, sem alterar hitboxes, inimigos, ataques, salvamento ou balanceamento. O perfil v7 e controles existentes permanecem.
- Testes JS em `node test/logic.cjs` incluem todas as versões anteriores e novas asserções de pose, registro, efeitos e preferências.

## Novidades v0.7.2 — experiência de jogo e controles
- Abertura cinematográfica em tela inteira com a arte do Ermo, menu Jogar / Controles / Tela cheia e recordes; acampamento de RPG separado com categorias Caçada/Vigia/Arquivo, retratos originais dos quatro vigias, painel de preparação e ação de iniciar.
- Gamepad API: controles com mapeamento padrão (Xbox, PlayStation e compatíveis conforme navegador/aparelho). Analógico esquerdo com zona morta radial de 20%, movimento proporcional, direcional, confirmação A/×, retorno B/○, navegação espacial e repetição, alternância de seção LB/RB e Menu/Options para iniciar.
- Combate: A/× esquiva, X/□ golpe forte, B/○ runa, Y/△ habilidade exclusiva, RB/R1 elixir, LB/L1 interação, View/Share/Create mapa, Menu/Options pausa. Rótulos do HUD conforme último dispositivo; desconexão pausa a caçada e zera movimento.
- Celular: modo automático ou toque sempre visível nas configurações, joystick virtual com captura de ponteiro independente e seis ações multitouch, incluindo interação; recargas, elixires, mapa e pausa. CSS responsivo e margens seguras para retrato e paisagem; DPR de renderização limitado a 1,5 em dispositivos táteis para reduzir custo.
- Configurações de entrada salvas separadamente; perfil de progressão continua esquema v7, sem migração adicional. Teclado e mouse integralmente preservados. Tela cheia quando suportada pelo navegador.
- Verificação: regressões v0.3–v0.7.1, simulação de gamepad padrão (movimento, ações, escolhas, menu e desconexão), eventos simultâneos de toque, navegador desktop e viewports aninhados 390×844 / 844×390. Teste com aparelho/controle físico ainda depende do usuário.

## Novidades v0.7.1 — interface
- Arte original de fantasia sombria para o acampamento, integrada localmente, sem dependências externas.
- Painel persistente da próxima caçada, seleção de vigia/equipamento, marcas, recordes e controles recolhíveis; 14 seções organizadas por Expedição, Vigia e Arquivo. Em telas pequenas, seletor agrupado e botão fixo de início.
- Pesquisa instantânea sem distinção de acentos em contratos, bestiário e inventário, com contagem de resultados.
- HUD com vitalidade e bônus à esquerda, missão e chefe ao centro, minimapa à direita e barra de cinco ações clicáveis com recargas, XP e teclas. Em dispositivos táteis, os botões de toque existentes exibem recargas e contagem de elixires.
- Cartas de melhoria com atalhos 1/2/3, pausa contextual e ajustes de contraste, tipografia, navegação por teclado e responsividade.
- Regras de combate, conteúdo, chave e esquema do save v7 preservados. Testes de integração de interface e regressão mantidos.

## Novidades v0.7
- **Quatro dificuldades progressivas:** Vigia, Veterano, Pesadelo e Abismo. Vence um contrato comum para liberar o nível seguinte; vitórias pré-v7 liberam Veterano. Multiplicadores de vida, dano, velocidade, XP, frequência de hordas, marcas e distribuição do loot.
- **Quatro maldições:** Fúria da Noite (+25% dano inimigo), Vento Faminto (+18% velocidade inimiga), Sede de Sangue (elixir cura 55%) e Voto dos Ossos (−25% vida inicial). Até três simultâneas, bônus de marcas aditivo de +20 a +30 pontos percentuais cada; melhores chances de raridade nas rolagens de equipamento. Seleção mantida entre caçadas e removível no acampamento.
- **Seis relíquias míticas:** Coração da Vigília (vitória em Veterano ou superior com duas maldições), Ampulheta do Ocaso e Estrela sem Aurora (2/4 ondas em uma única sobrevivência), Coroa do Primeiro Cervo, Prisma do Silêncio e Marca do Fogo Eterno (contratos ancestrais). Um slot exclusivo independente de equipamento ou conjuntos. Cada relíquia tem atributos e/ou efeitos próprios; desbloqueio permanente ao encerrar a partida, sem duplicatas.
- **Sobrevivência infinita:** cinco biomas externos, ondas crescentes, chefe após 90 s de cada onda; vitória sobre ele não encerra a partida. Rodízio de cinco chefes, recompensas acumuladas e recordes pessoais de ondas, tempo e abates. Encerra pela pausa para recolher o que ganhou, ou joga até cair. Ascensão do Vigia (nível 25+) e elixires sem limite de melhorias.
- **Três contratos ancestrais:** Rei das Galhadas (Veterano), Matriarca de Cristal (Pesadelo), Devorador de Sóis (Abismo). Chefe desperta aos 165 s, três fases, reforços, padrões exclusivos e recompensas de lendário e relíquia. As variantes não progridem os capítulos ou desbloqueiam dificuldades; não instalam histórias e chefes secretos.
- **Três novas evoluções:** Tempestade de Prata (Dente de Osso V + Pulso de Aço III), Santuário Vivo (Círculo de Sal V + Botica Errante III), Selo do Vazio (Runa Incandescente IV + Chamado do Éter III). Total: oito evoluções, 7 regiões base, 24 tipos de criatura, 13 chefes.
- **Persistência:** perfil v7 migra v1–v6 sem trocar a chave localStorage; salva relíquias, dificuldades, maldições, seleção e recordes do endgame. Exportação/importação JSON preservada.

## Recursos adicionados na v0.6
- **Quatro conjuntos** de equipamentos existentes (Juramento do Ferro, Trilhas da Lua, Círculo de Sal e Véu do Crepúsculo), cada qual com efeitos cumulativos de 2 e 3 peças, independentes de raridade. A aba Conjuntos indica peças disponíveis, bônus e permite equipar as melhores peças possuídas; os lendários mantêm seus efeitos próprios.
- **Oito especializações** (duas por vigia): Edrik — Duelista da Aurora / Vanguarda; Maura — Mestra das Brasas / Botânica do Luar; Lys — Olho de Gelo / Passo de Lebre; Orun — Sentinela de Ferro / Guardião dos Selos. Desbloqueio com 3 pontos de maestria acumulada, incluindo pontos já gastos. Uma especialização ativa por vigia, com troca gratuita no acampamento, complementar aos talentos.
- **Quatro encontros narrativos**, nos contratos Vale das Brumas, Ruínas do Sino, Catacumbas do Lamento e Minas da Forja Profunda. Cada um oferece duas decisões mutuamente exclusivas; o jogador pode adiar, mas a decisão confirmada grava imediatamente no perfil. Os efeitos permanentes aplicam-se a futuras caçadas. A aba Crônicas registra escolha, consequência e pistas para a exploração.
- **Três chefes secretos opcionais**, Cervo do Eclipse, A Pranteadora e Serpe de Escória, com condições de exploração para descobrir seus locais, três fases, reforços e padrões de combate próprios. Não encerram a caçada principal. Primeira vitória concede recompensa lendária específica; repetições concedem épica, além de materiais e marcas. Se a mochila estiver cheia, o item é convertido em marcas. Bestiário oculta as fichas até a descoberta; resultados registrados ao encerrar a caçada. 7 contratos, 21 tipos de criatura (incluindo 10 chefes).
- **Migração de perfil v1–v5 para v6**, preservando equipamento, maestria, forja, campanhas e estatísticas; escolhas e rastros novos começam vazios. Mesmo armazenamento local e exportação JSON.

## Recursos adicionados na v0.5
- **Duas crônicas encadeadas**, O Eco sob as Neves e O Juramento das Brasas; 8 missões no total. Cada uma tem objetivos de exploração, abates específicos e vitórias. O progresso parcial é salvo ao encerrar a caçada, inclusive por derrota ou retirada. Um capítulo por linha a cada partida; recompensas automáticas de marcas e equipamentos (raro, épico e lendário; excesso convertido em marcas quando a mochila está lotada). Aba Missões com seleção direta do contrato.
- **Dois biomas a céu aberto:** Cordilheira do Inverno (4600 × 3680) e Ermos de Cinábrio (4800 × 3840), com terreno, paletas, rochas, gelo, árvores nevadas, escória e criaturas próprias. Lagos de lava são cenográficos.
- **Duas masmorras procedurais:** Catacumbas do Lamento (7 câmaras) e Minas da Forja Profunda (9). Cada partida cria uma árvore de salas conectadas, corredores, tesouraria, baú inicial e guardas; a mina também tem refúgio. Não há inimigos gerados por cronômetro nas masmorras. Três selos de guarda devem ser rompidos antes de despertar o chefe; os selos concedem cura, elixires, materiais e marcas. É permitido recuar para os corredores.
- **Combate subterrâneo:** colisões com paredes, bloqueio de ataques e projéteis por paredes, descoberta no minimapa, busca de caminhos em grade pelos inimigos quando não têm visão do jogador. Os quatro novos chefes têm três fases, reforços e perigos próprios. 7 contratos, 18 tipos de criatura, 7 chefes no total.
- **Migração de perfil:** importação e migração de v1 a v4 para v5 preservam inventário, forja, maestria, estatísticas e exploração, inicializando as novas linhas de missão. As sete regiões ficam disponíveis desde o começo; as missões progridem em ordem.

## Recursos adicionados na v0.4
- **Três regiões com limites e obstáculos sólidos:** Vale das Brumas (3520 × 2880 unidades), Ruínas do Sino (3880 × 3160), Charco das Raízes (4240 × 3440). Trilhas livres, colisão de jogador e inimigos, esquiva com subpassos e navegação local. Layout procedural por run, minimapa com descoberta e marcação de pontos de interesse.
- **Exploração:** até 12 locais por caçada: 6 baús, 3 tesouros ocultos e 3 eventos. Santuário Profanado (7 abates em 18 s); dois outros eventos sorteados entre Altar das Cinzas, Abrigo do Peregrino, Fonte da Aurora e Relicário Esquecido. Loot de equipamento, materiais, marcas e bônus temporários; interação única por local. A localização dos tesouros só aparece quando o jogador se aproxima.
- **Chefes:** três fases (100–70%, 70–35%, 35–0% de HP), breves transições protegidas e reforços. Vigia do Breu usa corredores de sombra, Sineiro Sem Rosto ondas anulares e Mãe das Raízes poças de veneno. Padrões telegrafados e mais pressão nas últimas fases.
- **Talentos:** 24 nós totais, 6 por personagem e duas trilhas de três talentos com pré-requisitos. Cada vigia inicia com 1 ponto de maestria. Uma caçada com 60s ou 35 abates concede um ponto, vitória concede dois adicionais. Redistribuição gratuita.
- **Lendários:** 12 afixos exclusivos por modelo de equipamento (efeitos em cura, esquiva, crítico, dano, recursos, escudo, cooldown e proteção contra morte). Efeitos funcionam somente com o item lendário equipado.
- **Ferreiro:** aprimora armas individualmente até +5 gastando marcas e ingredientes. Cada nível acrescenta 13% sobre os bônus base escalados pela raridade. Efeito lendário e raridade preservados.
- **Persistência:** migração de v1/v2/v3 ao v4; dados anteriores preservados, novos campos de maestria, forja e contadores de exploração. Importação/exportação JSON no Acampamento.

## Conteúdo preservado
- 4 vigias jogáveis com passivas e habilidades próprias; 12 equipamentos, 5 raridades, três slots e inventário de 120 itens.
- 5 evoluções de armas (Lâmina Solar, Coroa de Sal, Balestra Voraz, Caldeirão do Ermo, Fenda do Vigia).
- Três contratos originais, 10 espécies originais de criaturas, bestiário com fraquezas/resistências, 6 materiais e 5 preparações alquímicas.
- 15 upgrades na run, melhoria permanente do Acampamento, ataques animados, efeitos elementais, sprites originais e controles por toque.

## Testes
```sh
for f in docs/*.js; do node --check "$f"; done
node test/logic.cjs
```
Cobertura automatizada: regressão v0.3, migração, persistência, quatro classes, evolução, crafting, fraquezas, árvores de talentos e pré-requisitos, forja e custos, colisões, limites e exploração, recompensa única, desafio, fases/padrões dos três chefes e efeitos dos doze lendários. Testes v0.5: migração de v4, oito missões, recompensas não repetidas, quatro chefes novos, 60 layouts por sementes, caminhos, colisões, selos, reforços e persistência. QA da prévia no navegador: campanha, contratos, Cordilheira, entrada das Catacumbas, movimento, mapa ampliável, baú e saque no resultado.

Testes v0.6: migração v5, bônus dos quatro conjuntos, desbloqueio/efeitos das oito especializações, escolhas persistentes, descoberta, fases e recompensas dos três chefes opcionais. QA de interface na prévia: conjuntos, especializações, crônicas, exploração nas Catacumbas, confirmação de escolha e persistência após retirada.

Testes v0.7: preservação de perfil v6, desbloqueio de níveis, riscos das quatro maldições, melhoria de raridade, recompensas e efeitos das seis relíquias, fases dos três ancestrais, quatro ondas de sobrevivência e conclusão sem vitória de campanha, persistência e novas evoluções.

## Limitações
Arte 2D procedural. No exterior, a navegação das criaturas usa desvio local, e projéteis seguem o comportamento anterior de atravessar obstáculos; nas masmorras há busca em grade e bloqueio por paredes. Não há multiplayer, conta de progresso ou cloud save: exporte o perfil para trocar de navegador. As escolhas narrativas alteram atributos permanentes, registros e descobertas, não geram uma campanha inteiramente ramificada. O endgame usa recordes locais, não ranking online. As ondas são infinitas em lógica, mas a dificuldade de partidas extremamente longas ainda necessita balanceamento. O balanceamento completo necessita playtests humanos de caçadas inteiras e os controles de toque ainda não foram verificados em dispositivo físico.

## v0.7.3 — Forjados no Ermo (27/12/2026)

- Interface de evolução: três cartas por rodada, sigilos por família, nível atual e próximo, ganhos reais de atributos simulados em uma cópia do personagem, barra dos requisitos e destaque para evoluções. Os requisitos, sorteios e bônus são os mesmos.
- Decisões permanentes: selecionar e confirmar a opção marcada; a primeira seleção não finaliza nem grava nada. Teclado (1/2), toque, mouse e gamepad continuam funcionando; Esc/B permite adiar.
- Arte in-game original: oito imagens em atlas (quatro vigias, frente e costas), recorte de transparência em tempo de carregamento e espelhamento horizontal. Movimento e combate usam os sprites com passo, inclinação, arma animada separadamente, sombra e efeitos de classe. O renderizador procedural anterior permanece como fallback. As roupas são características de cada vigia, e a arma equipada conserva a silhueta e a cor da raridade.
- Perfil v7, chave de armazenamento, regras de combate, colisões e progressão inalterados.
- QA: testes v0.3–v0.7.3; desktop e dimensões móveis simuladas (390×844 / 844×390), as quatro imagens renderizadas na arena, escolha de evolução e confirmação de evento em duas etapas. Layouts com texto mais longo permitem rolagem vertical; sem testes em hardware móvel/gamepad físico.

## Publicação independente — GitHub Pages e Google
O diretório `docs/` contém a versão completa para publicação estática; não depende de ChatGPT. O modo visitante funciona sem backend e salva no navegador. O login Google usa Firebase Authentication e Cloud Firestore; a configuração pública já está conectada ao projeto Firebase do proprietário (`cinzas-do-ermo`). A autenticação e o armazenamento dependem dos serviços ativados no console. O jogo não inicializa Google Analytics.

1. No [Firebase Console](https://console.firebase.google.com/), cria um projeto no plano Spark, sem ativar cobrança, cadastra um app Web e copia o objeto público `firebaseConfig` para `docs/account-config.js` (na primeira configuração ou mudança de projeto). Não use segredo OAuth nem conta de serviço no código.
2. Em Authentication, habilita Google como provedor e define o e-mail de suporte. Em Settings / Authorized domains, adiciona `ybbento.github.io`. Verifica o público externo no consentimento Google se aplicável.
3. Cria Cloud Firestore no modo produção, plano gratuito, e publica as regras de `firestore.rules` ANTES de liberar o login. As regras limitam cada documento à UID autenticada, tamanho e revisão. Não use regras de teste públicas.
4. Publica o novo commit no repositório. Em Settings → Pages, seleciona `main` e `/docs` (Deploy from a branch).
5. Testa com duas contas Google distintas: primeiro acesso e cadastro, sincronização, retorno em outro navegador, logout, conflito e regras de acesso.

A conta sincroniza somente o perfil do jogo, sem copiar e-mail, senha ou tokens para a base de progresso. Visitantes e contas têm perfis distintos. Se o serviço não estiver disponível, o jogo continua como visitante. O perfil online só muda no menu principal; a sessão do Google não persiste ao recarregar. Conflitos não sobrescrevem sem confirmação. O progresso antigo da hospedagem privada pode ser exportado como JSON no Arquivo → Melhorias e importado na versão pública. As regras evitam acesso cruzado, mas não constituem anticheat. Sem ranking competitivo.

Teste local de regressão da integração (SDK simulado, sem rede): `node test/account.cjs`. O login real e o isolamento das regras devem ser conferidos com duas contas distintas no navegador.

# Fundação de mundo — 2.0-native.13
**29/12/2026 · inventário de produção, não expansão de cânone.** Base: main b5996c3 (native.12), catálogo e regras nativas. Diretrizes: manual de desenvolvimento do Notion §§18–21 e roadmap. A versão .13 conserva os IDs, a arte e o gameplay; todas as propostas 2.1 abaixo aguardam revisão/QA e não estão implementadas.

## Fontes e fronteiras
- `data/catalog.json`: fonte dos nomes, descrições, recompensas, paletas, condições e perfil v7. `scripts/arena.gd`: condições realmente executadas. `scripts/profile.gd`: normalização, decisões e progressão; `scripts/main.gd`: mapas, retorno, códice e escolha.
- `world-inventory.json`: extração rastreável dos sete contratos, quatro storylets, três segredos, duas crônicas, três facções, seis vigias, edifícios e finais. Gerar/verificar com `python native/tools/narrative-inventory.py [--check]` a partir da raiz do repo. Não é lido pelo jogo.
- Não temos escala continental, datas de eras, hidrografia, povos, fronteiras físicas ou causa definitiva da neblina registrados: não inferir. Facções têm afinidades, não propriedade eterna. Distinguir descrição estabelecida do estado mutável no save.

## Atlas lógico (relações mecânicas; não mapa geográfico)
| Região (ID) | Posto e dono inicial | Rota existente | Relação de crônica |
|---|---|---|---|
| Vale das Brumas (`forest`) | Aldeia do Lume · Círculo | Caminho do Freixo | Eco: Marcas na trilha |
| Ruínas do Sino (`ruins`) | Bastião do Sino · Companhia | Estrada dos Sinos | Brasas: O metal que canta |
| Charco das Raízes (`mire`) | Povoado das Juncas · selvagem | Passagem das Juncas | sem etapa direta |
| Cordilheira do Inverno (`frost`) | Torre da Geada · Ordem | Trilha da Geada | Eco: etapas 2 e 3 |
| Ermos de Cinábrio (`ash`) | Posto de Cinábrio · Companhia | Estrada Rubra | Brasas: etapas 2 e 3 |
| Catacumbas do Lamento (`crypt`) | — | — | fim do Eco |
| Minas da Forja Profunda (`forge`) | — | — | fim das Brasas |

Pedra do Freixo → seleção dos contratos/rotas; campanhas Eco (`lament`): forest → frost → frost → crypt; Brasas (`cinder`): ruins → ash → ash → forge. As setas representam progressão e acesso, **não** vizinhança física. Não desenhar distâncias ou fronteiras falsas.

## Ficha de região: Vale das Brumas
- Confirmado: trilhas, pinheiros, neblina, pedras antigas; Vigia do Breu (`boss`). Terreno de 4.200 × 3.300 unidades lógicas de arena (não km). Paleta do catálogo: chão #293c2b, neblina #bfd0ba, realce #d5bf8c; props `pine`, `rock`, `deadTree`. Arte original do projeto. Roster: husk, wolf, shade, brute, elites e guardião.
- Estado: Aldeia do Lume parte de corrupção 32 e owner ash; pressão, corrupção e domínio podem mudar. Caminho do Freixo existente permite escolta.
- Marcos existentes: peregrino no ponto (-125,0), Pedra do Eclipse condicionada à decisão (posição candidata 650,350 com fallback de área livre) e baús para percurso confiável. Não são cidades ou coordenadas continentais.
- Hipótese visual 2.1: diferenciar trilha praticável, massas vegetais e pedra ritual pela forma e contraste; hierarquia perigo > silhuetas > interação > decoração. Prototipar na mesma seed, mantendo contato, colisão e telegraphs; nenhuma arte definitiva produzida nesta versão.
- Perguntas abertas: quem mantém a trilha? O que se sabe do nevoeiro? Não atribuir origem, povo, culto ou calendário sem aprovação.

## Ficha de hub: Pedra do Freixo
- Confirmado: interface de assentamento, não vila caminhável. Forja da Vigília, Paliçada, Capela das Brasas, Botica do Freixo, Torre dos Batedores; comércio e escoltas, ameaça/defesa. Progresso: `settlement`, `war`, `trade`, `night`.
- Três grupos existentes: Companhia do Ferro (`iron`, ferreiros/guardiões), Círculo do Freixo (`ash`, curandeiros/herboristas/batedores), Ordem da Vigília (`veil`, eruditos/exorcistas). Conflito de valores registrado pelos desfechos: Aurora de Ferro, Sementes nas Cinzas, A Última Vigília. Não inventar líderes, língua ou traição.
- Hipótese 2.1: refletir a descoberta real em briefing/relato curto e códice, inclusive após derrota; sem abrir tela extra nem reaplicar recompensa. Não tornar vila caminhável.

## Storylet existente: peregrino
| Campo | Registro verificado |
|---|---|
| ID e condição | `pilgrim`; forest; não existir `legacy.choices.pilgrim` |
| Apresentação | interação G/LB, pausa; mapa rasgado e chama; viajante sem nome |
| Escolhas | mercy (+8 HP futuro), bargain (+3 dano de espada futuro) |
| Persistência | `legacy.choices.pilgrim`; escolha única, cancelamento não muda dados; native.13 exige gravação bem-sucedida |
| Consequência | ambas revelam lugar do segredo; não implicam salvar/matar peregrino ou mudança territorial |
| Segredo | `eclipse` Cervo do Eclipse; escolha e dois baús/tesouros; antes do guardião |
| Descoberta | `legacy.discovered.eclipse`, bestiário condicionado; não equivale a conclusão da crônica |
| Crônica próxima | `lament.tracks`: investiga 3 locais do Vale; separar do segredo |

Causalidade comprovada: encontrar → escolher (gravar) → acesso à pedra ritual → cumprir chaves → enfrentar Cervo. Edrik é Vigia de Aço, com formas, Bravura e Juramento; não há passado pessoal adicional estabelecido aqui. O segredo permanece opcional. Se voltar sem escolha, o encontro pode ser revisitado. Se falhar a gravação, não consumir encontro nem contador; repetir não duplica concessão.

## Portão para 2.1 (roadmap: próxima fatia vertical)
1. QA físico Windows, gamepad/teclado, 960×540, FHD/ultrawide, 160 inimigos, efeitos reduzidos; conferir save real com cópia prévia e perfil importado; coletar média/p95 do HUD diagnóstico (alvo 60 FPS a calibrar).
2. No mesmo seed, comparar composição do Vale e leitura de aviso; mapear POIs/rotas e movimentos, sem escrever cânone novo.
3. Prototipar arco com briefing → encontro já existente → relato no retorno → códice. ID/estado/repetição (não recompensar novamente); testar vitória, derrota depois da descoberta e retirada antes de descoberta. Narrativa essencial disponível sem RNG.
4. Revisar texto, arte e consequências com Yan; só então implementar 2.1. Não iniciar reworks de outros vigias, outros biomas ou campanha paralela. Documentar divergências, capturas, regressões e testes humanos.

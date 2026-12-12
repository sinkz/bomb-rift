# Overdrive · combate

Uma fase continua com 120 segundos de horda e o mesmo desfecho de campanha. Na caçada, vença o campeão. Na perseguição, reduza o guardião a 30% de vida. No duelo, derrube o guardião. A câmera e os comandos continuam os mesmos.

## Como sobreviver ao frenesi

O frenesi começa aos 54 s na caçada, aos 66 s na perseguição e aos 78 s no duelo. Há 2 s de preparação e de quatro a seis pulsos. A cada pulso, o jogo fixa as casas de impacto e deixa de 1,35 a 1,8 s para reagir. A mira permanece no chão mesmo quando o jogador se move.

| Mundo | Frenesi | Como reagir |
| --- | --- | --- |
| Ruínas | Revoada dos sinos | Saia dos eixos da cruz. No anel seguinte, o centro é seguro. |
| Forja | Mar de lava | Saia da fileira marcada e use a faixa entre as duas linhas. |
| Abismo | Maré invertida | Alterne entre sair das diagonais e permanecer no centro das linhas paralelas. |
| Jardim | Floração selvagem | No primeiro pulso, dê um passo para fora do centro. No seguinte, fique no centro livre. |
| Tempestade | Curto-circuito | Alterne movimentos horizontais e verticais conforme as colunas viram fileiras. |
| Gelo | Nevasca prismática | No floco completo, procure uma casa fora dos eixos e das diagonais. Na segunda marca, saia das diagonais. |

A abertura restaura um escudo, a esquiva e o selo equipado. A esquiva recarrega em dobro até o fim da sequência. As marcas também ferem a horda, então vale atrair monstros para a área antes de sair. Os ataques ambientais regulares dão uma pausa.

Em qualquer fase, atravesse uma marca de dano nos últimos **450 ms** para receber um escudo e recuperar a esquiva. Sair de uma casa marcada também conta. Cada aviso paga uma vez. Marcas inofensivas e efeitos que só prendem o jogador ficam fora dessa regra.

## Como enfrentar os chefes

Veja as [técnicas dos doze rivais](CONFRONTOS.md), com exemplos das marcas no chão.

- O campeão mostra primeiro a marca em solo. Depois alterna o pulso do frenesi local com o salto característico. Com metade da vida ou menos, ele pode saltar durante o pulso. Depois do impacto, recebe +1 de dano por golpe durante 1,25 s. Se ele surgir isolado, o jogo procura uma posição acessível e, quando necessário, abre uma rota por caixas comuns. O baú de relíquia é preservado.
- No duelo de campanha o guardião abre com um [solo de quatro compassos](SOLOS.md). A perseguição e o treino regular ensinam o salto primeiro. Interromper o solo com duas esquivas perfeitas dá 2 s de atordoamento. Se o solo terminar, a recuperação concede +1 de dano por golpe por 2 s.
- O guardião alterna os golpes disponíveis no ato. Os ataques de contato e arremesso também anunciam a casa de destino. A recuperação de um ataque comum concede +1 de dano por golpe.
- Bloquear uma investida com uma bomba armada interrompe a linha. Uma bomba ainda acesa no alvo dourado de um salto anula o impacto e restaura a esquiva. As duas interrupções dão 2 s de atordoamento. Quebrar uma âncora interrompe o combo e dá 4 s. Enquanto estiver atordoado, o guardião recebe 50% mais dano.
- No duelo, as bordas racham por 1,35 s nas mudanças de ato em 60% e 30% de vida. Partes da ilha caem, preservando rotas, objetos e posições ocupadas. O terceiro ato anuncia o golpe característico assim que a vida chega a 30%. O tempo restante de atordoamento ou congelamento entra no aviso. A vida continua vulnerável. Depois do último impacto, inclusive nas assinaturas duplas de Vulkar e Fulgra, há 2,25 s com +2 de dano por golpe.
- A escolha de abrigo leva em conta obstáculos, lentidão, piso ativo e avisos pendentes. Quando faltar uma saída, o jogo retira uma casa da marca ou suprime o novo ataque. Bombas plantadas depois do aviso, inimigos em movimento e outras mudanças no caminho ainda podem fechar a rota.

## Escolhas e juramento

A abertura oferece ataque. Com até 35% de vida, o sorteio procura cura ou defesa. As mãos seguintes favorecem evoluir algo que já está na build e completar uma dupla. A partir do nível 2, o primeiro novo sorteio da fase é grátis. Os próximos custam seis cristais. A carta jurada fica reservada e as demais mudam enquanto houver alternativas.

A segunda escolha define o juramento. Escolher a cura consumível nessa hora deixa a fase sem juramento. Seguir a habilidade jurada sem desviar desperta a maestria na quarta escolha dela. Desviar antes de despertar devolve o requisito de cinco. O relatório de ranking envia `oath` apenas quando a maestria jurada foi cumprida. O servidor aceita uma única exceção de nível quatro e conserva a regra anterior para relatórios sem esse campo. A fórmula de pontuação não mudou.

| Dupla | Habilidades | Bônus |
| --- | --- | --- |
| Sol distante | Pólvora instável e Rastro de fogo | +2 de dano a partir de três casas do centro da bomba |
| Efeito dominó | Bolsos sem fundo e Pavio curto | +3 de dano na bomba acionada por outra bomba |
| Cometa duplo | Salto dimensional e Rastro de cometa | +2 de dano na esquiva e 1 s de recarga recuperado ao acertar |
| Coração de aço | Coração de pedra e Égide de cristal | Cada bloqueio recupera 15 de vida |
| Fluxo astral | Chamado da fenda e Alquimia da fenda | Cada coleta de cristais recupera 0,5 s da esquiva e do selo |
| Lua de sangue | Segundo fôlego e Pacto carmesim | +5 de cura por abate com metade da vida ou menos |
| Raio polar | Cristal de inverno e Arco voltaico | +1 de dano elétrico e 1 s de congelamento na horda |
| Flor do vento | Passos fantasma e Rosa de estilhaços | 3 de dano nas quatro diagonais vizinhas ao fim da esquiva |

## Validação local

Os testes de regressão novos rodam com `node --test tests/frenzy.test.js tests/skill-pairs.test.js`. Eles verificam as 18 fases, o tempo de reação, a pausa durante a escolha, a proteção da relíquia, o bloqueio de investidas, o selo Ferrão contra um guardião sozinho, a vulnerabilidade no terceiro ato, os oito pares, as prévias e a validação do juramento.

Uma simulação adicional usou 500 sementes por fase e cinco padrões por mapa. Nas 45 mil marcações avaliadas, todas tiveram uma casa alcançável, com lentidão em metade das sementes. Das 3 mil caçadas em mapas intactos, todas tinham rota até o campeão. Esse teste é geométrico e não reproduz o movimento simultâneo da horda.

O comparativo com a revisão `7179094` usou pilotos automáticos, uma vida, fases isoladas, passo de 50 ms, sementes `7 + 31 × i` e o marcador de rancor ativo. O piloto simples decidiu a cada 250 ms, buscou itens e rotas em até três passos e sempre aceitou a primeira carta. Jogou no Fácil sem talentos, esquiva ou forja. Foram 60 tentativas por fase e versão.

| Fase | Vitórias na referência | Vitórias no Overdrive | Chegaram ao confronto no Overdrive |
| --- | --- | --- | --- |
| 1 | 78% | 73% | 95% |
| 2 | 68% | 72% | 85% |
| 3 | 63% | 60% | 88% |

Na fase 18, no Difícil, um piloto com equipamento, talentos, forja e esquivas decidiu a cada 100 ms. Venceu 11 das 12 tentativas em cada versão. A soma de assinaturas anunciadas passou de 4 para 12 e a duração média da fase passou de 157,2 para 151,3 s. Um anúncio pode terminar em interrupção ou vitória antes do impacto.

Esses ensaios de equilíbrio são amostras locais, fora da suíte de regressão. Eles servem para comparar comportamento em condições controladas. As taxas não estimam a dificuldade para pessoas. No Chrome local, a verificação com estado de jogo preparado cobriu sorteio pelo teclado, escolha de dupla, juramento, frenesi, esquiva e assinatura em duas etapas. A tela de escolha foi conferida em 1280 × 720 e 390 × 844.

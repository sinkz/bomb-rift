# Bomb Rift · Guardiões em cena

[Assistir com som](../standalone/ENCONTROS.html) · [Abrir o Camarim](../standalone/ELENCO-3D.html) · [Comparar os guardiões](../standalone/MODELOS-3D.html) · [Treinar contra Vulkar](../standalone/BOMB-RIFT.html#golpe-5)

Os quatro HTML funcionam offline no Chrome com WebGL 2 e suporte a vídeo H.264. Deixe os arquivos juntos para usar os atalhos entre as páginas. O relatório traz vídeos, vozes, legendas opcionais e diagramas. **Ver tudo** reproduz as 25 cenas dos seis mundos e das habilidades em 4 min 19 s. O Camarim traz oito vídeos adicionais dos treinos de Frenesi.

Com `npm run dev` na porta 5173, também é possível [abrir o relatório pelo servidor local](http://127.0.0.1:5173/standalone/ENCONTROS.html). O Vite entrega os HTML portáteis como arquivos prontos. Para ver o código em desenvolvimento, abra [o jogo](http://127.0.0.1:5173/#golpe-5) ou [o estúdio](http://127.0.0.1:5173/GUARDIOES-LAB.html?chefe=vulkar&anim=Strike).

## Do vídeo à partida

1. Escolha [Vulkar → Golpe e fuga](../standalone/ENCONTROS.html#vulkar/golpe). **Pilar** mostra a guitarra partindo uma coluna que resiste às explosões de Faísca. **Salto** mostra a perseguição. **Contra-ataque** mostra a resposta à bomba. **Fuga** leva à saída pelo portal.
2. Use **0,5×** ou **Repetir cena**. As teclas **1–4** abrem os capítulos do rival. Vírgula e ponto andam um quadro por vez. Pause durante um solo, golpe ou fuga e clique em **Comparar 3D**. No estúdio, use **H** para seguir cada mão no instrumento e arraste para ver o encaixe por trás. [Controles e exportação em GLB](../lab/README.md).
3. **Treinar** abre o atlas com a fase e a modalidade em foco. Aperte **Enter** para iniciar. A apresentação suspende o combate e mostra a fala legendada. Espere o final ou pule com Espaço, Enter, Esc ou o botão na tela. O treino tem seu próprio estado e preserva a expedição.
4. Em **Golpe**, o primeiro escudo pode absorver o ataque. Logo após o impacto, use **Shift** para disparar para a direita. Se o inimigo marcar o chão sob seus pés, deixe a bomba com **Espaço** quando aparecer **PLANTE!**. Saia com **S** e depois **D**. A esquina protege Faísca da explosão. A bomba acesa interrompe a queda, devolve a esquiva e deixa o rival vulnerável por dois segundos, com 50% de dano adicional.
5. Escolha [Nácar → Minichefe](../standalone/ENCONTROS.html#nyxara/minichefe). A marca **II** antecipa o Eco. Pause a segunda onda e abra **Camarim** para girar o minichefe na pose correspondente. **Treinar** abre a caçada já na metade da vida do rival.
6. No Camarim, abra [Horda → Baú faminto](../standalone/ELENCO-3D.html#mimic/Disguise) e veja o disfarce. Clique em **Ver na arena** e use **Carta**, **Pulso**, **Esquiva** e **Placar** para saltar entre os momentos da partida. O botão **Treinar** leva à ficha do monstro no jogo. Pressione Enter para escolher um poder.

## As seis aberturas

| Guardião | Instrumento e andamento | Como escapar do golpe físico em terreno aberto |
| --- | --- | --- |
| [Mórthos](../standalone/ENCONTROS.html#morthos/golpe) | Sinos · 120 BPM | Os sinos caem nas duas pontas. A terceira casa em frente ao guardião fica livre. |
| [Vulkar](../standalone/ENCONTROS.html#vulkar/golpe) | Guitarra · 150 BPM | O arco cobre cinco casas perto dele. Afaste-se pela diagonal. |
| [Nyxara](../standalone/ENCONTROS.html#nyxara/golpe) | Harpa · 132 BPM | Saia da coluna central e passe pelo vão entre as pontas do leque. |
| [Briarok](../standalone/ENCONTROS.html#briarok/golpe) | Tambores · 144 BPM | Fique entre os dois impactos paralelos, junto ao guardião. |
| [Fulgra](../standalone/ENCONTROS.html#fulgra/golpe) | Toca-discos · 160 BPM | O giro alcança a frente e as costas. Ganhe três casas de distância. |
| [Nivor](../standalone/ENCONTROS.html#nivor/golpe) | Órgão · 128 BPM | Evite a segunda fileira inteira. Na terceira, há duas brechas. |

Confira sempre as marcas da arena. A mira do salto trava antes da decolagem. Paredes, rotas de saída e a posição de Faísca influenciam as casas atingidas. A pedra e as caixas rachadas podem cair. As bordas e o baú de relíquia ficam protegidos.

A trilha de cada arena acompanha o andamento e a harmonia do guardião. O ataque encaixa na próxima colcheia que respeita a janela mínima de reação. A música dá espaço às vozes e ao [solo de quatro compassos](SOLOS.md). No modo silencioso, as marcas e o ritmo visual continuam funcionando. Cada guardião tem uma provocação de perseguição, uma de duelo e uma despedida. Os seis minichefes têm apresentações próprias. O [guia de confrontos](CONFRONTOS.md) explica como gerar as 48 falas sintetizadas em português e inglês.

## Habilidades

Em [Habilidades](../standalone/ENCONTROS.html#cards/2), veja as cartas abrirem em sequência. O azul anuncia as raras, o violeta as épicas e o dourado a escolha que desperta a maestria. O acorde acompanha a carta mais rara da oferta. **Reduzir movimento** preserva a informação de raridade.

O sorteio de novas habilidades usa pesos relativos de 8, 6 e 3 para comum, rara e épica. A regra vale para a descoberta. Uma habilidade já aprendida volta a ter peso 8. As ofertas de sobrevivência, sinergia e juramento mantêm suas regras. A lendária aparece quando a próxima escolha desperta a maestria, normalmente na quinta escolha daquela habilidade ou na quarta com juramento mantido.

## Como foram feitas as gravações

Os seis guardiões usam os arquivos GLB de `lab/models/`. Os seis minichefes, Faísca e as oito criaturas usam os arquivos de `src/assets/cast/`. O gerador em **C++26** produz os 21 modelos e as 164 animações. O navegador desenha as cenas com **Three.js** e mantém a câmera da partida. O estúdio dos guardiões conserva a coleção experimental feita em JavaScript e os modelos anteriores para comparação.

São 25 tomadas dirigidas no treino. O [roteiro](../scripts/encounters/director.js) prepara posições, obstáculos, vida, cadência de ataques, cartas e entradas do jogador. Por exemplo, em **Golpe e fuga**, o escudo inicial é retirado para mostrar o dano e o chefe começa próximo do limiar de fuga. O motor da partida resolve as colisões, a quebra das barreiras, o salto e o contra-ataque. O treino jogável começa com escudo e o guardião com vida cheia.

O [gravador](../scripts/encounters/capture.py) simula dois passos de 1/60 s por quadro a 30 fps, captura a tela em 1920 × 1080 e reduz para 1280 × 720. O áudio sai do conjunto de canais do jogo em estéreo a 48 kHz. A edição usa os tempos dos eventos do motor para posicionar os atalhos. O roteiro e os controles de captura ficam fora da versão jogável.

O [piloto do Frenesi](../qa/frenzy-controls.js) usa as posições atuais e as marcas visíveis da arena. Os clipes mostram a oferta de abertura real, a carta lendária e uma rota sem dano no Easy. O roteiro escolhe os instantes de plantar bombas. Nenhuma alteração de vida, cadência ou cenário é feita durante essas oito gravações. O placar conta impactos dos pulsos contra a horda.

## Reproduzir e testar

Na raiz, use `npm ci`. O relatório e o Camarim versionados já contêm os vídeos e registros necessários para reconstruir os reprodutores. Para atualizar as quatro páginas sem regravar, rode os comandos abaixo.

```sh
npm run build
npm run standalone
node lab/pack.mjs
npm run cast
npm run encounters
```

Para recapturar as cenas, instale Chrome, Playwright para Python, FFmpeg e FFprobe. Deixe `npm run dev` aberto na porta 5173. Os arquivos intermediários e o MP4 completo com capítulos vão para `shots/encore/`.

```sh
python -B scripts/encounters/covers.py
python -B scripts/encounters/capture.py --force
python -B scripts/encounters/mix.py
npm run encounters -- --refresh
python -B scripts/encounters/capture.py --horde --force
python -B scripts/encounters/reels.py
npm run cast -- --refresh
```

A opção `--probe` verifica a sequência de eventos sem recodificar os vídeos. Para gravar só a perseguição de Vulkar, use `python -B scripts/encounters/capture.py --force --worlds forge --takes strike`. O comando sem `--force` reaproveita as tomadas concluídas.

Com o MP4 completo e os quatro HTML prontos, gere o pacote portátil. O empacotador confere os clipes de cada GLB e testa a integridade do arquivo antes de gravar `shots/encore/BOMB-RIFT-Revisao.zip`. A pasta `Modelos/C++26` contém os 21 personagens da partida. Os outros seis GLBs estão em `Modelos/Three.js`.

```sh
node lab/export-three.mjs
python -B scripts/encounters/bundle.py --verify
```

Com `--verify`, o gerador extrai os 33 arquivos para uma pasta temporária, compara os conteúdos por SHA-256 e abre os atalhos no Chrome com a rede desligada. Essa verificação usa Python 3.11 ou superior.

## Testes

```sh
npm test
node qa/practice.mjs
node qa/practice.mjs --solo
node qa/practice.mjs --strike
node qa/practice.mjs --echo
node qa/frenzy.mjs
node qa/guardian-routes.mjs
python -B lab/cast/verify.py --screens
python -B qa/crests.py
python -B qa/horde.py
python -B qa/horde-practice.py --offline
python -B qa/champion-echo.py
python -B qa/champion-echo.py --phone
python -B qa/encounters.py
python -B qa/encounters.py --offline
python -B qa/solo-sync.py
python -B qa/solo-sync.py --fps 12
python -B scripts/encounters/verify.py --report --concert --combat --screens
```

- O piloto verifica vitórias nos 18 treinos, 12 solos, seis golpes e seis Ecos. O piloto de Frenesi tenta as três cartas nas três dificuldades contra os oito grupos. O teste de rotas pula o relógio da horda e isola a movimentação em 576 simulações, combinando 12 fases, três dificuldades, quatro mapas por fase e quatro padrões de movimento. Ele verifica saltos, avisos, quebra de pilares e proteção do baú.
- Os testes de navegador verificam as apresentações, o atlas, o bestiário, as poses e o tempo do áudio. A opção `--fps 12` limita os quadros durante o solo e mantém o relógio de áudio livre.
- O último comando abre os HTML com a rede bloqueada, verifica os controles e os 131 atalhos, assiste à reprodução contínua e executa os seis contra-ataques com o teclado. Omita `--concert` para conferir apenas as transições entre os vídeos.

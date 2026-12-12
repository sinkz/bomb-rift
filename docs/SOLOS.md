# Bomb Rift · Solos dos guardiões

Para ouvir a guitarra de Vulkar, abra **Jogar → Caldeira Rubra → Fase 06 → Solo**. O mesmo atalho fica disponível nas 12 perseguições e duelos, inclusive em fases bloqueadas. O resultado do ensaio mostra quantos solos você interrompeu. **Treino** continua disponível para praticar o salto e a bomba na casa dourada.

Ouça [a entrada de Vulkar e o primeiro acorde](../standalone/ENCONTROS.html#vulkar/solo). Ao pausar, use **Comparar 3D** e pressione **H** para enquadrar cada mão. No [Camarim](../standalone/ELENCO-3D.html#vulkar/Solo), escolha **Ângulo da arena** para conferir o movimento com a inclinação do jogo.

## Como devolver o som

1. **Ouça a primeira batida ou olhe a barra.** Cada compasso tem quatro tempos. O chão vermelho marca as casas que serão atingidas. Os traços nas barreiras indicam onde a onda vai abrir caminho.
2. **Leia as duas ondas do chefe.** A primeira passa perto dele e a segunda alcança casas mais distantes. O solo recarrega a esquiva no início. Uma abertura entre as marcas oferece uma rota para sair a pé.
3. **Mude de casa quando aparecer Mira.** O terceiro e o quarto compassos miram a posição de Faísca no começo de cada um. O alvo fica fixo até o impacto. Se você escapou do terceiro, prepare-se para o quarto na nova posição.
4. **Atravesse a marca quando as setas ficarem verdes.** Use **Shift** ou a esquiva de toque nos últimos **0,45 s**. A esquiva perfeita restaura o escudo e a esquiva. O primeiro losango da barra acende após o impacto. Faça o mesmo em outra onda do solo para devolver o golpe.
5. **Aproveite o silêncio.** Dois ecos anulam o impacto e o restante da música. O guardião fica atordoado por **2 s** e recebe **50% a mais de dano**. Também dá para simplesmente escapar das quatro ondas e aproveitar os **2 s** de recuperação com **+1 de dano por golpe**.

![Faísca diante dos amplificadores e das casas marcadas pelo riff de Vulkar](overdrive/solo-vulkar.webp)

As ondas também acertam a horda. As barreiras rachadas podem cair, mas o baú de relíquia e o contorno da ilha ficam protegidos. Explodir uma âncora interrompe a música e atordoa o guardião por 4 s. A música pode voltar depois de quatro golpes regulares. No terceiro ato, a técnica final do chefe tem prioridade.

## Repertório

| Duelo | Guardião | Faixa | BPM | Como o ataque se move |
|---|---|---|---:|---|
| 03 | Mórthos | [Sinos de ferro](../src/assets/solos/ruins.mp3) | 120 | Os sinos desenham quadrados e duas cruzes de tamanhos diferentes. |
| 06 | Vulkar | [Riff vulcânico](../src/assets/solos/forge.mp3) | 150 | A guitarra abre anéis. A última cruz também marca quatro casas nas diagonais. |
| 09 | Nyxara | [Harpa abissal](../src/assets/solos/abyss.mp3) | 132 | A harpa abre losangos, corta as diagonais e termina em cruz. |
| 12 | Briarok | [Tambores de seiva](../src/assets/solos/garden.mp3) | 144 | Os tambores passam de anéis para marcas em torno de Faísca. |
| 15 | Fulgra | [Curto estéreo](../src/assets/solos/storm.mp3) | 160 | Os toca-discos alternam casas e trocam a coluna pela fileira. |
| 18 | Nivor | [Órgão glacial](../src/assets/solos/frost.mp3) | 128 | Os tubos de gelo desenham estrelas e fecham as diagonais. |

Em **Talentos → Bestiário → Guardiões**, selecione um rival e toque no botão **Solo** com o andamento da faixa. Você pode girar o modelo, observar as articulações e acompanhar o desenho de cada compasso. O botão **Treino** nessa página abre o ensaio musical quando o diagrama do solo está selecionado.

![A guitarra de Vulkar e o diagrama do solo no bestiário](overdrive/solo-bestiario.webp)

## Primeiro relatório visual

As capturas e os comandos desta seção pertencem à versão anterior à escolha do elenco C++26. Os arquivos atuais, os testes e o roteiro das gravações estão no [guia de Encontros](ENCONTROS-CPP.md).

Abra [RELATORIO-VISUAL.html](../standalone/RELATORIO-VISUAL.html) no Chrome ou Edge. Selecione um guardião e escolha **Ouvir solo**. Para conferir o movimento dos dedos, clique em **Ver mãos**. Os dois botões sobre o modelo seguem as mãos durante a música. Você também pode pausar, mover a barra de tempo e arrastar o guardião para ver a pose por outro ângulo.

[![Nyxara toca a harpa com as duas mãos. Dois detalhes mostram os dedos nas cordas curtas e longas.](overdrive/nyxara-harpa.webp)](../standalone/RELATORIO-VISUAL.html?chefe=nyxara)

Com o foco no modelo, use **1** e **2** para alternar entre as mãos e as setas laterais para girar. **Home** ou **Inteiro** volta à visão geral. Para abrir direto na Harpa abissal, acrescente `?chefe=nyxara` ao endereço do relatório. O cetro reaparece quando Nyxara volta ao combate.

**Ver na arena** abre uma gravação do ensaio. **Pausar GIFs** suspende as prévias automáticas. Se o navegador não tiver WebGL 2 ou descompressão nativa, o relatório usa retratos capturados.

Os botões abaixo de cada vídeo pausam nas duas ondas e nas duas miras. Em **Assistir ao contra-ataque**, veja a bomba que Faísca planta entre as esquivas. A explosão durante o atordoamento causa 8 de dano com uma bomba de 5. A vida de Vulkar cai de 38 para 30.

O relatório inclui os modelos, imagens, GIFs, falas em português, músicas e vídeos. Para jogar a partir de **Treinar fase**, mantenha [BOMB-RIFT.html](../standalone/BOMB-RIFT.html) na mesma pasta. O fragmento `#solo-6` abre o atlas com **Solo** em foco, pronto para Enter ou toque. O link não inicia uma expedição.

As gravações de combate usam o jogo local com comandos programados. Algumas capturas de efeitos foram preparadas para destacar uma reação específica. A seção de celular usa emulação de toque do Chrome.

## Atualizar e verificar

A [partitura](../src/solo-score.js) define o andamento e a divisão dos ataques. O [sintetizador](../scripts/render-solos.py) usa Python, NumPy, SciPy, Node.js e FFmpeg. As faixas são originais, sem amostras externas. Gere novamente apenas as faixas que mudar. O comando sem argumentos gera as seis.

```sh
python scripts/render-solos.py forge
npm run build
npm run standalone
npm run report
```

O [gerador do relatório](../scripts/visual-report/build.mjs) reutiliza as capturas históricas do HTML versionado e recompila o palco com os modelos, músicas e vozes atuais. Para trocar todas as capturas, use `npm run report -- caminho/da/pasta` com os arquivos esperados pelo gerador. Vídeos e GIFs preservam a versão gravada até essa troca.

```sh
npm test
node qa/practice.mjs
node qa/practice.mjs --solo
python qa/visual-report.py
python qa/encounters.py --offline
```

As verificações de navegador usam Playwright para Python e Chrome. Com o Vite rodando, use os comandos abaixo para medir a reprodução real, conferir a interface e testar a campanha.

```sh
python qa/solo-sync.py
python qa/solo-sync.py --fps 12 --stage 6
python qa/instrument-views.py
python qa/encounters.py
python qa/overdrive.py --layout --campaign
```

O teste de sincronismo conta quantas fontes de áudio tocam por solo, mede o tempo real contra a partitura e confirma os quatro compassos no modelo. A medição depende do hardware e da carga da máquina. O piloto de treino usa o perfil inicial no Easy.

### Encaixe dos instrumentos

Para os modelos C++26 e as alternativas do comparador, siga a [verificação do Camarim](../lab/README.md#verificação). Ela inclui as animações de golpe e os encaixes da turbina de Fulgra. Os comandos abaixo verificam o conjunto anterior.

O [teste de ângulos](../qa/instrument-views.py) salva oito vistas de cada guardião em `shots/instruments`. Para verificar uma pose específica, passe os índices dos modelos de 0 a 5 e o tempo em batidas. Por exemplo, `python qa/instrument-views.py --models 2 --beats 1 2 3 4` mostra Nyxara em quatro momentos do primeiro compasso.

O [teste de contato](../qa/instrument-clearance.py) carrega as malhas e as transformações reais do Three.js pelo Node e compara os triângulos no Blender. Rode uma vez para o corpo e outra para o contorno.

```sh
blender --background --factory-startup --python-exit-code 1 --python qa/instrument-clearance.py
blender --background --factory-startup --python-exit-code 1 --python qa/instrument-clearance.py -- --outline
```

Cada passagem amostra os seis solos a 60 quadros por segundo e inclui a pose com movimento reduzido. O teste verifica a continuidade de cada braço, a distância das mãos ao instrumento (até 0,0045 unidade do modelo), o espaço acima do chão e as interseções indevidas entre as peças. Os encaixes intencionais, como o ombro no tronco e as teclas no órgão, têm regras próprias.

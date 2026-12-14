# Bomb Rift · A Última Canção

> Duas batidas pra chamar. Uma nota longa pra responder.

Faísca acorda junto à fogueira. A cadeira ao lado está vazia. Só ele parece ter esquecido quem se sentava ali. Cada um dos seis guardiões guarda uma parte da história da irmã dele, Lume.

## Por onde começar

No título ou no Refúgio, abra a **Caixa de música** com **N**. Os dentes da chave mostram quantos dos seis selos já voltaram a tocar. A primeira expedição em modo **História** abre com o prólogo. As vitórias nos duelos das fases 3, 6, 9, 12, 15 e 18 revelam as memórias.

- As setas esquerda e direita voltam e avançam uma fala. **P** pausa a cena. **Esc** pula a cena ou volta na navegação. Os mesmos controles estão na tela.
- A aba **Memórias** permite rever capítulos. Pular uma cena mantém as decisões seguintes. Em **Arcade** os capítulos continuam sendo desbloqueados e o jogo dispensa as cenas automáticas da campanha e as provocações extras.
- A primeira vitória sobre Nyxara oferece uma escolha. A opção **Afinar** permite trocar de voz depois. A proteção de Lume e o ataque de Faísca só valem para o duelo secreto.
- A trilha **A Última Canção** ganha instrumentos no Refúgio conforme os selos voltam. Quem escolheu outra trilha pode trocar em Configurações.
- **Revanche** indica quantas vezes aquele rival venceu seguidas. Ele só ganha a provocação se deu o golpe fatal. Usar uma vida extra, morrer para a horda ou entrar no treino não conta. Cada provocação fica reservada para a próxima apresentação daquele rival.

### Ecos do Refúgio

Cada derrota que encerra uma expedição deixa um pequeno Faísca no Refúgio. Isso também vale para o duelo secreto e o Bis. Um eco pode se aquecer junto ao fogo, cuidar das flores, chamar um pássaro, ler, tocar o portal ou trabalhar na bigorna. Toque nele ou use **Tab** e **Enter** para ouvir duas notas e ler uma lembrança da tentativa. A cor do cachecol acompanha a tintura daquela partida.

Até quatro ecos passeiam juntos, ou três em telas compactas. O mais recente chega primeiro e os demais se revezam. Com **Reduzir movimento**, eles ficam parados e ainda respondem ao toque. A aparição de Lume tem seu próprio lugar na história. Treinos, abandonos, escudos e vidas extras preservam a contagem.

### Cinema offline

Rode `npm run song:cinema` e abra `shots/cancao/TODAS-AS-CENAS.html` no navegador. O arquivo inclui as artes, as vozes em português e inglês, a trilha e os modelos 3D. Pode ser copiado sozinho. As decisões duram uma sessão e o cinema não acessa o progresso do jogo. Os links com `#ecos` e `#rivais` abrem essas abas diretamente.

- **História** reúne as 19 cenas, com os três finais, as quatro provocações de Zero e o Bis. **Assistir a todas** exibe também os caminhos alternativos. Em **Ver todas** é possível escolher uma cena, ler o roteiro ou ir direto a uma decisão.
- **Fazer escolhas** segue uma rota por vez e pula os combates. Para chamar Lume, toque duas vezes na caixa e espere a resposta.
- **Rivais** reúne 18 apresentações, 36 provocações e seis falas de fuga. Na campanha, os guardiões falam durante a fuga. No cinema, cada trecho toca sobre o retrato do guardião.
- **Ecos da Fenda** usa derrotas de exemplo. Toque em cada vulto para ler sua lembrança. **Por que a Fenda se abriu?** contém spoilers e leva às cenas que explicam a origem do ciclo.

Use **P** para pausar, **M** para silenciar e **Esc** para voltar. As setas mudam de fala. **B** e **N** voltam e avançam uma cena na sequência. **F** alterna a tela cheia nos navegadores compatíveis.

Com Python, Playwright e Chrome instalados, rode `python qa/song-cinema.py` para testar a navegação e os finais. Acrescente `--flat` para testar sem WebGL e sem áudio. As opções `--play story` e `--play cast` verificam as filas em tempo real. Use `--lang en` para testar em inglês.

### Instrumentos dos guardiões

O começo de cada uma das seis memórias exibe o instrumento usado pelo guardião na arena. Pause com **P** e arraste para girar a peça. O clipe `Solo` acompanha a trilha da história a 72 BPM. Os sinos e os tambores ficam mais próximos entre si, os amplificadores recuam para revelar as asas da guitarra e os dois bancos do órgão se fecham atrás dos teclados. O jogo mantém a disposição original dos instrumentos nas mãos dos chefes.

Para comparar os modelos, rode `npm run song:stage` e abra `shots/cancao/INSTRUMENTOS.html`. O chefe e o instrumento tocam juntos no andamento original do solo. Selecione o retrato ou use **1** a **6**. Arraste para girar os dois modelos, use a roda do mouse para aproximar, **R** para restaurar a vista, **P** para pausar e **M** para ouvir o solo. Os links com `#vulkar` e `#nyxara` abrem diretamente a guitarra e a harpa. Para incluir **Ver antes**, passe `-- --before=pasta` ao comando. A pasta deve conter seis capturas anteriores com os nomes `bell.jpg`, `guitar.jpg`, `harp.jpg`, `drum.jpg`, `disc.jpg` e `organ.jpg`.

Ao alterar um instrumento no [laboratório C++26](../lab/README.md), regenere o guardião e rode `npm run song:instruments`. O exportador `lab/native/recital.cpp` reaproveita as esculturas e os movimentos do guardião, separa os braços e grava os seis GLBs em `src/assets/recital/`. O teste `node --test tests/song-instruments.test.js` compara as malhas e os clipes da arena com os arquivos das cenas. Na luta contra Zero, cada miniatura reutiliza uma pose dessas mesmas peças com duas chamadas de desenho.

Depois de gerar os dois HTMLs, rode `python qa/song-instruments.py` para conferir os seis solos, os controles e os tamanhos de tela. O teste também simula uma troca de capítulo durante o carregamento e uma falha de conexão.

### Ensaio privado

Rode `npm run song:review`. Os arquivos ficam em `shots/cancao/` e abrem direto no Chrome ou Edge com WebGL 2. Cada arquivo é autônomo.

| Arquivo | Uso |
| --- | --- |
| `ENSAIO.html` | Abre qualquer trecho da demonstração. Cada recarga apaga apenas o ensaio e traz o seletor de volta. O menu da prévia está em português. |
| `ECOS.html` | Abre direto no Refúgio com sete derrotas de exemplo e armazenamento temporário. A opção **Ecos do Refúgio** no ensaio abre a mesma cena. |
| `BOMB-RIFT-3.html` | Jogo completo offline, com progresso e ranking locais conforme o armazenamento disponível no navegador. |

Comece por **Prólogo** e **Provocações** para evitar spoilers. A segunda opção reúne os 13 rivais, com as vozes em português e inglês. Para testar um final sem refazer toda a campanha, abra **Escolha final**. Em **Epílogo**, toque em Lume ou no grupo de canecas. A versão de ensaio cria um armazenamento temporário antes de iniciar o jogo e nunca envia resultados.

<details>
<summary>Roteiro, duelo secreto e rotas dos finais · contém spoilers</summary>

## O que os guardiões sabem

| Fase | Guardião | Pista |
| --- | --- | --- |
| 3 | Mórthos | Tocou o sino por cada desaparecido. Quando chegou a vez de Lume, recebeu uma resposta. |
| 6 | Vulkar | Mantém a fornalha acesa para a filha que dormia com o barulho da casa. |
| 9 | Nyxara | Usou uma corda da harpa para cada tentativa de Faísca. As cordas acabaram faz tempo. |
| 12 | Briarok | Cada perda fez nascer uma flor. O canteiro de Lume está vazio. |
| 15 | Fulgra | Rebobina o instante em que Faísca, com medo do silêncio, também tocou a parte de Lume. A sétima nota partiu o mundo. |
| 18 | Nivor | Congelou a torre entre duas notas a pedido de Lume. Ela ainda espera a oportunidade de responder. |

O Refúgio é obra de Faísca Zero, a primeira versão do protagonista e a única que se lembra de todas as tentativas. Ele construiu um lugar onde sempre daria para recomeçar. Agora precisa aceitar que pode haver um amanhã.

### Refúgio Invertido

**Atravessar a fenda** abre uma arena opcional de 15 × 13 com a câmera e os controles da campanha. As três habilidades mais escolhidas na expedição que venceu Nivor ficam guardadas na caixa. Cada uma respeita o limite de nível do jogo. Um perfil antigo sem histórico recebe alcance, esquiva e poder.

Zero alterna seis instrumentos e ecos dessas habilidades. Repare na posição espelhada da última esquiva ou bomba, saia das marcas antes do impacto e tente esquivar no último instante para devolver uma nota. A arena se desfaz nas bordas. Ataque enquanto ele recupera o fôlego. Lume oferece um escudo a cada 16 batidas. Faísca dobra o dano durante a recuperação dos solos.

Depois de perder, é possível mudar de voz e pedir revanche. Zero lembra se Faísca caiu na própria explosão ou nem chegou a esquivar. O duelo normal dá 15 pontos de vida por derrota consecutiva, até 45. O **Bis +** combina solos e dispensa essa ajuda. O jogo mantém os dois históricos de revanche separados.

### Três finais e duas cenas extras

1. **O ciclo**. Com os seis selos, escolha **Dar mais uma volta**. Algo resiste à repetição. O progresso permanece salvo.
2. **O silêncio**. Vença Zero e escolha **Quebrar a caixa**. A ponte é reconstruída, mas os irmãos passam um pelo outro sem se reconhecer.
3. **A última canção**. Escolha **Chamar Lume**, toque duas vezes e espere que ela complete a melodia. A família se reencontra. A Flor de Lume pode ser ligada ou desligada na Caixa de música.

Depois da primeira vitória, **A chave** reabre a decisão final. É possível colecionar os três finais no mesmo perfil. Com o reencontro, toque em Lume para ver **Café pra dois**. Vença o **Bis +** para ver **A terceira caneca** e reveja a cena tocando nas canecas da fogueira. As duas cenas extras também aparecem na aba **Finais**.

</details>

## Integração

- `src/story/script.js` concentra falas, legendas, elenco e ordem dos quadros nos dois idiomas. O diretório `src/assets/song/` reúne 17 ilustrações e duas pranchas de objetos. As referências estão em [Artes da canção](ARTES-CANCAO.md).
- `director.js` cuida das cenas, escolhas, foco e retorno. `cinema.js`, `props.js` e `film-fx.js` juntam ilustrações com animações de câmera, partículas e objetos 3D. As legendas continuam disponíveis se o áudio falhar. A opção de movimento reduzido vale para as cenas.
- `memory.js` guarda a versão 1 em `bomb-rift-song-v1`, preserva a geração anterior em `bomb-rift-song-v1-backup` e relê as alterações de outras abas antes de gravar. A migração usa as fases concluídas de `bestStage` e separa selo obtido de capítulo assistido. O progresso narrativo é local a cada perfil e origem do navegador.
- `echo-history.js` guarda o número de cada eco, fase, causa e tintura. Cada registro antigo ocupa três caracteres. Para um perfil anterior à atualização, a contagem inicial inclui só as derrotas confirmadas pelos rivais e por Zero, com lembranças genéricas. `camp-echoes.js` reutiliza o renderizador do Refúgio e desenha os visitantes juntos em uma única passagem 3D.
- O prólogo termina antes do início da partida pontuada. A campanha registra o resultado antes da memória do guardião. `ZeroGame` usa uma cópia da progressão e a simulação do jogo com regras próprias. O duelo é opcional e fica fora das 18 fases do ranking. A vitória ou derrota fica salva no golpe final, antes da animação de saída.
- `score.js` toca a frase dos irmãos a 68 BPM na fogueira, 72 nas cenas e 124 na arena. Os ataques usam a tônica do compasso. Há 90 falas novas por idioma em `src/assets/song-voices/`. A síntese local com Kokoro foi feita antes da distribuição. Para gerar as falas que faltam, veja as [dependências de áudio](CONFRONTOS.md) e execute `python scripts/render-lines.py --song`. Para substituir gravações existentes use `--force` e os identificadores desejados, por exemplo `python scripts/render-lines.py --song --force r0-0`.
- Os pacotes de portal comprimem os 12 modelos dos rivais e os seis instrumentos com gzip. O carregador recupera os mesmos bytes GLB. O seletor de ensaio e as ferramentas de captura ficam fora do jogo de distribuição.

## Como verificar

Use Node.js e `npm ci`. Os testes de navegador usam Python com Playwright e Chrome instalado. Eles rodam em perfis descartáveis, interceptam chamadas de ranking e testam os pacotes localmente. A simulação do SDK serve para verificar o comportamento com e sem o provedor disponível.

```sh
npm test
npm run song:balance -- 10
npm run song:review
npm run build:portals
npm run build:cloudflare
python qa/song-review.py
python qa/song-packages.py
```

O primeiro teste Python confere as entradas do ensaio, o isolamento do save e a decodificação das 80 gravações de provocações. O segundo inicia os pacotes compactados em iframes, a versão do Cloudflare e o HTML offline. Também abre as seis memórias e compara os 18 modelos compactados com os arquivos originais.

Inicie `npm run dev` e use o endereço local do Vite em outro terminal. O teste de fluxo acelera as hordas e força resultados para percorrer as 18 fases, as escolhas, os três finais, o Bis e a volta ao Refúgio. O teste de equilíbrio usa somente movimento, esquiva e bombas durante os combates.

```sh
python qa/song-flow.py http://127.0.0.1:5173/
python qa/camp-echoes.py http://127.0.0.1:5173/
```

Para gravar os vídeos de inspeção em `shots/cancao/`, instale também o FFmpeg. O capturador controla o relógio de quadros e registra a mixagem Web Audio do jogo a 48 kHz. As apresentações de rivais usam históricos de exemplo. A revanche é jogada pelo piloto de `qa/song-pilot.js`.

```sh
python qa/song-record.py opening --url http://127.0.0.1:5173/
python qa/song-record.py rivals --url http://127.0.0.1:5173/
python qa/song-record.py revenge --url http://127.0.0.1:5173/
python qa/song-record.py echoes --url http://127.0.0.1:5173/
```

Com o ensaio, o jogo e os vídeos do prólogo, dos rivais e da revanche prontos, `npm run song:screening` gera a sala de cinema e verifica o arquivo portátil `shots/cancao/A-ULTIMA-CANCAO.zip`. Para conferir a reprodução no Chrome, execute `python qa/song-review.py --screening`. Quem receber o ZIP deve extrair os seis arquivos juntos e abrir `ESTREIA.html`. A prévia direta `ECOS.html` e o vídeo `ECOS.mp4` podem ser vistos separadamente.

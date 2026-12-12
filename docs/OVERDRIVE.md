# Bomb Rift — O último refúgio

Overdrive é a revisão da campanha Three.js baseada em `7179094`. A perspectiva isométrica, os controles de zoom, os modelos aprovados e a estrutura de 18 fases continuam no jogo. A abertura leva direto ao atlas. O refúgio segue disponível para explorar a vila, trocar equipamentos e resgatar recompensas.

![Faísca à frente da fenda, com acesso ao jogo, talentos, refúgio, ranking e opções](overdrive/abertura.webp)

## Como experimentar

1. Abra **Jogar** e toque no retrato do rival para ouvir sua fala. Use **Treino** para experimentar o salto ou **Solo** para enfrentar o [ataque musical](SOLOS.md) de um guardião. O [guia de Confrontos](CONFRONTOS.md) mostra os saltos, o colapso da arena, o bestiário e o provador.
2. Entre na primeira fase. Abra as caixas com explosões em cruz, colete cristais e vire a esquina para se proteger das chamas. Use **B** para conferir a build. A forja usa **E**.
3. Escolha com **1**, **2** ou **3**. A partir do nível 2, o primeiro sorteio extra da fase é grátis com **R**. Os seguintes custam seis cristais. A segunda escolha permite jurar uma habilidade. A carta informa se uma decisão vai romper o juramento.
4. Aos 54 segundos da primeira fase, o frenesi devolve a esquiva, o selo equipado e uma carga de escudo. A esquiva recarrega duas vezes mais depressa até o fim do evento. Atraia a horda para as marcas.
5. Quando a indicação ficar turquesa, use **Shift** para cruzar uma marca de dano nos últimos 450 ms. A esquiva perfeita dá escudo e devolve a carga imediatamente. No toque, mantenha o direcional pressionado com um dedo e use o outro na esquiva.
6. Derrube o campeão, force a fuga do guardião na segunda arena e enfrente o duelo na terceira. O ciclo se repete com padrões próprios em cada mundo.

![Mórthos prepara Dobrar dos sinos enquanto Faísca está no alvo dourado](overdrive/morthos.webp)

## Ler o combate

O topo da tela alterna entre contagem da horda, preparação para o frenesi, tempo restante do frenesi e barra do adversário. O preenchimento sob o nome do golpe avança junto com o aviso no chão. A barra sinaliza ataques de dano, ritos sem dano, momentos de esquiva e janelas de contra-ataque.

Os guardiões mudam de ato em 60% e 30% de vida. Na perseguição, o segundo limiar encerra o combate. No duelo, ele anuncia a assinatura do guardião. Destruir uma âncora rende quatro segundos de atordoamento. Uma interrupção com bomba no caminho da investida ou no destino do salto dá dois segundos. Durante o atordoamento, o dano recebido pelo guardião sobe 50%.

![O golpe Chão incandescente de Vulkar e a indicação de esquiva](overdrive/vulkar.webp)

Veja os [seis frenesis, as oito duplas e os ensaios de equilíbrio](OVERDRIVE-COMBATE.md). Os resultados dos pilotos automáticos são comparações controladas. A movimentação da horda e as decisões de uma pessoa podem mudar a dificuldade.

## Legado de Faísca

Na árvore, selecione um talento ou selo para ler o efeito, os pré-requisitos e o custo. Aprenda pelo menos um nível de cada um dos três talentos de um ramo para reduzir em 20% a recarga dos dois selos desse ramo. Somente um selo fica equipado por vez. Ative-o na arena com **Q**.

![Ramo de Demolição completo e recarga do Estouro reduzida para 9,6 segundos](overdrive/talentos.webp)

- A opção de reorganizar pede confirmação e reembolsa o investimento em talentos. A coleção de selos permanece.
- A oficina compara a troca com os itens equipados. Ela mostra também os bônus que você perde.
- Os baús dos ranques **2, 3, 5, 8, 12, 18, 25, 35 e 50** aparecem em **Contratos**. Cada baú dá uma escolha entre essências ou sucata com núcleos. Perfis antigos recebem as escolhas já conquistadas.
- O progresso continua em `bomb-rift-v1`. A migração preserva equipamentos, trajes, selos e dificuldade desbloqueada. Cada navegador e endereço usa seu próprio armazenamento. O HTML independente e o servidor local podem ter perfis diferentes.
- A tentativa atual fica na memória. Recarregar encerra a tentativa. Ao fechar uma fase, o jogo registra os ganhos permanentes uma única vez.

## Direção visual e áudio

As [ilustrações e os prompts](OVERDRIVE-ARTE.md) cobrem abertura, logotipo, Faísca, guardiões e atlas. A arena usa os modelos 3D, animações de personagem, cenário por bioma e efeitos de preparação e impacto. Em **Opções** é possível reduzir movimento, alterar a qualidade visual e regular música e efeitos separadamente.

A [trilha adaptativa](OVERDRIVE-AUDIO.md) usa Web Audio para os seis mundos e seus confrontos. As duas gravações do refúgio continuam selecionáveis. Se o navegador limitar o início automático, toque na tela ou pressione uma tecla.

## Verificação

Use Node 24 e execute na raiz do repositório.

```sh
npm ci
npm test
npm run build
npm run standalone
npm run build:cloudflare
```

O HTML independente fica em `standalone/BOMB-RIFT.html`. O pacote estático de Pages fica em `dist-cloudflare/`. Para disponibilizar o ranking global, publique também a versão correspondente da API. Ela reconhece o despertar antecipado de uma habilidade jurada e aceita os relatórios anteriores. O ranking local funciona sem essa infraestrutura.

Para verificar o jogo no Chrome, deixe `npm run dev` aberto. A verificação opcional usa Python, Playwright e o Chrome instalado. Passe `--port` se o Vite usar outra porta.

```sh
python qa/overdrive.py --layout --campaign
python qa/encounters.py
python qa/encounters.py --offline
node qa/practice.mjs
```

A rotina `qa/overdrive.py` abre perfis descartáveis, intercepta a API e verifica teclado e toque simultâneo em sete tamanhos. A opção `--layout` mede 13 telas por tamanho. A opção `--campaign` acelera o combate para testar transições, recompensas, carregamento dos guardiões, placar final e desbloqueio da próxima dificuldade após recarregar. A página `/qa/skills.html` usa as cartas de produção para inspecionar todos os poderes nos dois idiomas. Os atalhos de simulação ficam restritos ao ambiente de desenvolvimento.

As imagens deste guia são capturas no Chrome com um perfil de teste e encontros preparados. Os testes móveis usam emulação. Desempenho, toque e áudio em aparelhos físicos ainda precisam de uma rodada com jogadores.

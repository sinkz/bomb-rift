# Camarim e Estúdio dos Guardiões

## Elenco da campanha

Abra [ELENCO-3D.html](../standalone/ELENCO-3D.html) para inspecionar os personagens usados em jogo. Escolha uma animação, pause e arraste a barra do tempo. Vírgula e ponto mudam um quadro de 1/60 s. Use as setas para mudar de personagem, arraste o modelo para girar e aproxime com a roda do mouse ou com dois dedos. **Ângulo da arena** reproduz a inclinação da câmera do jogo. **GLB** baixa o arquivo original com todas as animações daquele personagem.

| Grupo | Modelos | Animações | O que testar |
| --- | ---: | ---: | --- |
| [Faísca](../standalone/ELENCO-3D.html#spark/Run) | 1 | 9 | Compare o tecido com o visor, as botas, o equipamento e o troféu. |
| [Horda](../standalone/ELENCO-3D.html#mimic/Disguise) | 8 | 41 | Passe do disfarce ao golpe. **Ver na arena** mostra um treino completo com som para cada espécie. |
| [Minichefes](../standalone/ELENCO-3D.html#nacar/Echo?t=0.88) | 6 | 54 | Inspecione a queda e o retorno do Eco no ponto de impacto. |
| [Guardiões](../standalone/ELENCO-3D.html#nyxara/Solo) | 6 | 60 | Ligue o som do solo e confira o contato dos dedos. |

Os três grupos novos usam os GLBs de `src/assets/cast/`. As duas páginas leem os guardiões de `lab/models/`. Faísca guarda as variantes de equipamento no mesmo arquivo. O jogo mantém na malha apenas as faces das peças equipadas. Cada espécie da horda compartilha uma malha entre suas instâncias. Os quadros de pose ficam em uma textura na GPU e cada criatura tem seu próprio tempo de animação. No teste com 40 monstros em `qa/horde.py`, a passagem de cor da horda fez 8 chamadas com 136.870 triângulos. O caminho alternativo precisou de 130 chamadas com 194.510 triângulos. A medição exclui o restante da arena, as sombras e o pós-processamento.

## Comparador de guardiões

Abra [MODELOS-3D.html](../standalone/MODELOS-3D.html) no Chrome, Edge ou Firefox recente com WebGL 2. Esse arquivo portátil inclui a página, os modelos, as fontes e o som de cada solo, golpe e despedida. No [relatório de encontros](../standalone/ENCONTROS.html), pause um desses movimentos e use **Comparar 3D** para inspecionar a pose nos dois palcos.

Para trabalhar no código, use `npm run dev` na raiz do repositório e abra `/GUARDIOES-LAB.html`. Exemplos de comparação incluem `?chefe=vulkar&anim=Solo` e `?chefe=nyxara&a=old&b=js&pausa=1`.

### Turbina de Fulgra

Abra [Fulgra em repouso](../standalone/MODELOS-3D.html?chefe=fulgra&anim=Idle), gire até ver as costas e aproxime a câmera. Na fileira de cima, a primeira imagem mostra os cabos cruzando o caminho das pás. À direita eles entram nas duas tomadas laterais. A fileira de baixo mostra o resultado com os materiais da arena.

![A turbina de Fulgra antes e depois da correção, com duas vistas da carcaça em jogo](../docs/overdrive/turbina.webp)

O teste de geometria procura interseções entre a turbina e o corpo nos dez clipes. Também mede a distância ao suporte para evitar que o conjunto fique suspenso. Essa verificação usa as superfícies do GLB sem a segunda camada de contorno.

## Como comparar

- Os retratos e as teclas de 1 a 6 escolhem o guardião. Em cada palco, o seletor permite alternar entre **C++26**, **Three.js** e **Anterior**. A seta de download exporta os dez clipes do modelo novo como GLB, sem a trilha nem a base do palco.
- Arraste para orbitar, use a roda ou pinça para aproximar e o botão direito ou dois dedos para deslocar a câmera. Um clique duplo isola ou restaura o palco.
- Use espaço para pausar e as setas para avançar ou recuar 1/60 s. Shift com as setas salta entre as notas de **Solo** ou para o impacto de **Golpe**. Em ambos os movimentos, H alterna entre as duas mãos e a figura inteira.
- G gira sem parar, R avança em quartos de volta e 0 restaura a câmera. M ativa o som em **Solo**, **Golpe** e **Fuga**. O áudio começa desligado. As despedidas do estúdio estão em português.
- **C++26** usa malhas, esqueleto, instrumentos e curvas gerados em C++ com Clang em modo `-std=c++26`. **Three.js** usa outra escultura, construída em JavaScript por peças articuladas e animada em tempo real. As duas coleções usam as mesmas durações, partituras e identidade dos chefes. O navegador usa Three.js para desenhar todos os palcos. O enquadramento é normalizado pela silhueta animada. A comparação é visual, sem medir desempenho entre linguagens ou escala de colisão da arena.
- **Anterior** abre os GLBs e o conjunto de instrumentos usados na primeira versão do jogo com solos. Ela tem oito animações. Para comparar **Golpe** e **Fuga**, selecione nos dois palcos uma das novas coleções. O laboratório mantém os saves e a campanha intactos.

Para conferir o ponto de contato, abra [a harpa no instante do impacto](../standalone/MODELOS-3D.html?chefe=nyxara&anim=Strike&pausa=1&tempo=1.0000). O parâmetro `tempo` é medido em segundos dentro do clipe. Na arena, a antecipação pode se alongar para coincidir com a música. A página converte o tempo do vídeo para o instante equivalente do modelo.

## Reprodução da entrega

Na raiz do projeto, instale as dependências com `npm ci`. A ferramenta nativa requer um compilador compatível com `-std=c++26` e `std::format`. Defina `CXX` com o caminho do compilador se `clang++` estiver fora do PATH. No Windows foi usado Clang 23.1.7 do LLVM-MinGW 20261202 UCRT.

```sh
node lab/build-models.mjs
node lab/qa/poses.mjs cpp --framing --sample 37
node lab/qa/poses.mjs js --framing --sample 37
node lab/qa/poses.mjs old --framing --sample 27
node lab/pack.mjs
```

Para refazer os outros 15 modelos e atualizar os enquadramentos do Camarim, deixe o Vite na porta 5173 para a etapa das miniaturas. O comando `npm run cast` reaproveita os oito filmes da página versionada. O [guia de capturas](../docs/ENCONTROS-CPP.md) mostra como atualizar os filmes.

```sh
node lab/build-models.mjs --campaign
node lab/qa/poses.mjs hero --wearables --framing --fps 48
node lab/qa/poses.mjs minis --framing --fps 48
node lab/qa/poses.mjs horde --framing --fps 48
python -B lab/cast/pins.py
npm run cast
```

O gerador lê o ritmo de quatro compassos de cada solo, emite um cabeçalho temporário e compila a ferramenta. A geometria fica em `native/` e `three/`. O jogo e o estúdio leem os mesmos seis GLBs nativos de `lab/models/`. Os clipes `Idle`, `Walk`, `Entrance`, `Attack`, `Hurt`, `Stagger`, `Death`, `Solo`, `Strike` e `Escape` compartilham o relógio do comparador. O golpe dura 1,6 s e acerta em 1 s. A fuga dura 3,2 s. O GLB exportado de Three.js converte a animação procedural em curvas de posição, rotação e escala. Os tempos dos golpes musicais caem em quadros-chave da exportação.

## Verificação

```sh
node lab/export-three.mjs
node lab/qa/reopen.mjs
node lab/qa/poses.mjs cpp --dump --fps 60
node lab/qa/poses.mjs js --dump --fps 60
blender --background --factory-startup --python-exit-code 1 --python lab/qa/geometry.py -- "cpp-*-*" --strict
blender --background --factory-startup --python-exit-code 1 --python lab/qa/geometry.py -- "js-*-*" --strict
python lab/qa/gallery.py --screens
node lab/qa/poses.mjs hero --wearables --dump --fps 120
node lab/qa/poses.mjs minis --dump --fps 60
node lab/qa/poses.mjs horde --dump --fps 120
blender --background --factory-startup --python-exit-code 1 --python lab/qa/geometry.py -- "hero-*-*" --strict
blender --background --factory-startup --python-exit-code 1 --python lab/qa/geometry.py -- "minis-*-*" --strict
python -B lab/cast/verify.py --screens
```

Os diagnósticos e as cópias exportadas vão para `shots/cpp26/`. O teste da página usa Playwright para Python e Chrome. A opção `--dev` testa o Vite na porta 5173. A execução padrão abre o HTML com a rede do navegador desligada.

O teste de geometria usa as superfícies transformadas de cada peça para detectar interseções indesejadas, braços desconectados e distância de contato acima de 0,009 unidade. Verifica mãos e antebraços no traje normal e as ligações com os instrumentos durante solos e golpes. No órgão verifica os seis dedos e as seis teclas móveis. Encaixes intencionais ficam fora da busca de interseções. A amostragem cobre os quadros avaliados, sem garantir todas as interpolações possíveis de outros programas 3D.

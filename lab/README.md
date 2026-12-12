# Estúdio dos Guardiões

Abra [MODELOS-3D.html](../standalone/MODELOS-3D.html) no Chrome, Edge ou Firefox recente com WebGL 2. Esse arquivo portátil inclui a página, os modelos, as fontes e o som de cada solo, golpe e despedida. No [relatório de encontros](../standalone/ENCONTROS.html), pause um desses movimentos e use **Comparar 3D** para inspecionar a pose nos dois palcos.

Para trabalhar no código, use `npm run dev` na raiz do repositório e abra `/GUARDIOES-LAB.html`. Exemplos de comparação incluem `?chefe=vulkar&anim=Solo` e `?chefe=nyxara&a=old&b=js&pausa=1`.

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
```

Os diagnósticos e as cópias exportadas vão para `shots/cpp26/`. O teste da página usa Playwright para Python e Chrome. A opção `--dev` testa o Vite na porta 5173. A execução padrão abre o HTML com a rede do navegador desligada.

O teste de geometria usa as superfícies transformadas de cada peça para detectar interseções indesejadas, braços desconectados e distância de contato acima de 0,009 unidade. Verifica mãos e antebraços no traje normal e as ligações com os instrumentos durante solos e golpes. No órgão verifica os seis dedos e as seis teclas móveis. Encaixes intencionais ficam fora da busca de interseções. A amostragem cobre os quadros avaliados, sem garantir todas as interpolações possíveis de outros programas 3D.

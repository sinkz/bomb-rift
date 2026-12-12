# Estúdio dos Guardiões

Abra [MODELOS-3D.html](../standalone/MODELOS-3D.html) no Chrome, Edge ou Firefox recente com WebGL 2. O arquivo contém a página, os modelos, as seis faixas e as fontes. Dá para copiar só esse HTML para outro computador.

Para trabalhar no código, use `npm run dev` na raiz do repositório e abra `/GUARDIOES-LAB.html`. Exemplos de comparação incluem `?chefe=vulkar&anim=Solo` e `?chefe=nyxara&a=old&b=js&pausa=1`.

## Como comparar

- Os retratos e as teclas de 1 a 6 escolhem o guardião. Em cada palco, o seletor permite alternar entre **C++26**, **Three.js** e **Anterior**. A seta de download exporta os oito clipes do modelo novo como GLB, sem a trilha nem a base do palco.
- Arraste para orbitar, use a roda ou pinça para aproximar e o botão direito ou dois dedos para deslocar a câmera. Um clique duplo isola ou restaura o palco.
- Use espaço para pausar, as setas para avançar ou recuar 1/60 s e Shift com as setas para ir de nota em nota. Durante o solo, H alterna entre as duas mãos e a figura inteira.
- G gira sem parar, R avança em quartos de volta, 0 restaura a câmera e M ativa a música. O áudio começa desligado.
- **C++26** usa malhas, esqueleto, instrumentos e curvas gerados em C++ com Clang em modo `-std=c++26`. **Three.js** usa outra escultura, construída em JavaScript por peças articuladas e animada em tempo real. As duas coleções usam as mesmas durações, partituras e identidade dos chefes. O navegador usa Three.js para desenhar todos os palcos. O enquadramento é normalizado pela silhueta animada. A comparação é visual, sem medir desempenho entre linguagens ou escala de colisão da arena.
- **Anterior** abre os GLBs e o conjunto de instrumentos usados na versão aprovada do jogo. O laboratório não escreve nos saves nem modifica a campanha.

## Reprodução da entrega

Na raiz do projeto, instale as dependências com `npm ci`. A ferramenta nativa requer um compilador compatível com `-std=c++26` e `std::format`. Defina `CXX` com o caminho do compilador se `clang++` estiver fora do PATH. No Windows foi usado Clang 23.1.7 do LLVM-MinGW 20261202 UCRT.

```sh
node lab/build-models.mjs
node lab/qa/poses.mjs cpp --framing --sample 37
node lab/qa/poses.mjs js --framing --sample 37
node lab/qa/poses.mjs old --framing --sample 27
node lab/pack.mjs
```

O gerador lê apenas o ritmo de quatro compassos de cada solo, emite um cabeçalho temporário e compila a ferramenta. A geometria fica em `native/` e `three/`. Os clipes `Idle`, `Walk`, `Entrance`, `Attack`, `Hurt`, `Stagger`, `Death` e `Solo` são amostrados pelo mesmo relógio do comparador. O GLB exportado de Three.js converte a animação procedural em curvas de posição, rotação e escala. Os tempos dos golpes musicais caem em quadros-chave da exportação.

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

O teste de geometria usa as superfícies transformadas de cada peça para detectar interseções indesejadas, braços desconectados e distância de contato acima de 0,009 unidade. Verifica mãos e antebraços no traje normal e as ligações com os instrumentos durante os solos. No órgão verifica os seis dedos e as seis teclas móveis. Encaixes intencionais ficam fora da busca de interseções. A amostragem cobre os quadros avaliados, sem garantir todas as interpolações possíveis de outros programas 3D.

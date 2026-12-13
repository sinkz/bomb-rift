# Salão das Faíscas e Refúgio

## Prévia local

Com `npm run dev`, abra uma das páginas abaixo. Elas usam o código do jogo com 43 jogadores fictícios e a fórmula real de pontuação. O armazenamento do teste existe só na aba. Ao recarregar, o perfil, as publicações e o progresso do teste voltam ao estado inicial.

- [Tela inicial com o Top 5](http://127.0.0.1:5173/tests/fixtures/menus.html?menu=title)
- [Refúgio com tintura rosa, coroa de gelo e pássaro](http://127.0.0.1:5173/tests/fixtures/menus.html?menu=refuge&visual=ice&pose=birds)
- [Jardim e regador](http://127.0.0.1:5173/tests/fixtures/menus.html?menu=refuge&pose=water)
- [Ranking cheio](http://127.0.0.1:5173/tests/fixtures/menus.html)
- [Refúgio com recompensas disponíveis](http://127.0.0.1:5173/tests/fixtures/menus.html?menu=refuge)
- [Ranking em inglês](http://127.0.0.1:5173/tests/fixtures/menus.html?lang=en)
- [Temporada vazia](http://127.0.0.1:5173/tests/fixtures/menus.html?empty)
- [Serviço global indisponível](http://127.0.0.1:5173/tests/fixtures/menus.html?offline)

## Como navegar

| Tela | Comando | O que acontece |
| --- | --- | --- |
| Início ou Refúgio | Nome no Top 5 | Abre a ficha do jogador no Salão das Faíscas |
| Início ou Refúgio | Domínio com seta ↗ | Abre o projeto em outra aba |
| Início ou Refúgio | Troféu do Top 5 | Abre a lista nas telas compactas. A seta do cabeçalho recolhe o painel |
| Início | → em uma opção do menu | Leva o foco para o Top 5 quando há resultados |
| Refúgio | Toque em Faísca | Alterna entre o passarinho, o livro, o cochilo e a comemoração |
| Refúgio | Regar flores | Leva Faísca ao canteiro |
| Refúgio | Setas ou W, A, S, D | Move o foco entre as estações da cena |
| Refúgio | M ou portal | Abre o atlas para explorar, treinar ou escolher dificuldade |
| Refúgio | Botão de expedição | Joga a próxima fase na dificuldade indicada |
| Refúgio | Clique no retrato | Abre o visual de Faísca |
| Refúgio | B, L, I, C, H, R | Abre talentos, loja, mochila, contratos, bestiário ou ranking |
| Ranking | ↑ e ↓ na lista | Seleciona a expedição anterior ou seguinte |
| Ranking | ← e →, Page Up ou Page Down | Muda de página na lista |
| Ranking | Home e End | Vai para o primeiro ou último registro da página |
| Ranking | Enter | Abre a ficha em uma tela estreita. No computador, leva o foco ao projeto ou à pontuação |
| Ranking | Seta ↗ ao lado dos pontos | Abre o projeto do jogador em outra aba, se houver link |
| Ficha | Ver pontuação | Abre os critérios da fase escolhida. Selecione um critério para ver a fórmula |
| Menus | Esc | Volta uma etapa. Durante a confirmação de uma denúncia, cancela o envio |

O ranking global continua recebendo até 20 jogadores por consulta. Cada tela exibe 1, 2, 4, 5 ou 10 linhas conforme o espaço vertical. A rotação do celular muda a quantidade de linhas e mantém a seleção. Um perfil pode publicar uma expedição salva. Ao voltar para a tela de resultado da mesma partida, o estado de publicação acompanha a mudança.

Na tela inicial e no Refúgio, o Top 5 usa a classificação global. O nome identifica o jogador pelo ID mesmo se a posição mudar entre as consultas. Em telas estreitas, o troféu abre os cinco nomes. Se houver espaço, o primeiro colocado e seu domínio já aparecem ao lado do troféu. Com a temporada vazia ou o serviço indisponível, o painel fica oculto.

A consulta `GET /api/leaderboard?stage=0&page=0&preview=1` lê até cinco perfis públicos. A prévia deixa de fora relatórios de campanha e estatísticas de cliques. As duas telas compartilham o resultado por até 30 segundos. Publicar uma partida ou editar um perfil invalida a prévia. Os cliques de saída usam a mesma métrica do salão.

## Faísca no Refúgio

A cena usa outra instância do `spark.glb` do combate, com o mesmo sistema de roupas, peças e troféus. As poses do jardim são aplicadas sobre as animações originais. O retrato é capturado ao trocar de visual. Refúgio, provador e bestiário compartilham uma única prévia WebGL. A opção de movimento reduzido mantém cada ação em uma pose estática.

O código preserva as regras de pontuação, a ordenação do servidor, as chaves de salvamento, o banco D1 e a câmera de combate. A página de teste simula as chamadas de rede e fica fora das compilações do jogo.

## Arte de vitória

O gerador integrado `imagegen` criou [Faísca com a taça](../src/assets/overdrive/victory.webp) com fundo transparente a partir de [Faísca](../src/assets/overdrive/spark.webp) e do [troféu](../src/assets/pixel/ui-Trophy.webp) do próprio jogo. O jogo usa uma versão WebP de 864 × 576 pixels.

### Prompt final

Create a polished, original full-color key illustration for a game victory screen. A single isolated die-cut character with a truly transparent background. Reference image 1 is the exact character and art style to match, our game hero Faísca. Reference image 2 is the trophy design to adapt into the first image's painted illustration style. Draw the same heroic tiny champion in a NEW celebratory pose, a dynamic foreshortened waist-up three-quarter composition. He is on the right side of the composition, facing to our left with confident determined eyes like the reference, raising one big gleaming two-handled gold trophy on our left. His nearer white leather mitten firmly grasps the narrow trophy stem just above the base. His other white gloved fist is raised in celebration to his right. Keep the trophy wholly visible, including the round base, two handles and purple diamond gem. Place the big cup level with the hero's helmet, the upper rim slightly above the helmet, a lively outward lean. The cream helmet with the little orange ball antenna, circular gold earpieces, two long simple black oval eyes with angled eyebrows on a flat apricot face behind the black frame, no nose or mouth, orange jacket, brown straps, trailing scarlet scarf waving to our right must match the first image exactly. Clean thick midnight outlines, painterly ink hatching, bright warm highlights reflected from the golden trophy, fine blue rim lighting, punchy illustrated arcade game key art. Bold simple readable shapes. Just a few sharp gold gleams like four-point stars on the cup. Landscape 3:2 composition, compact strong silhouette. Keep every point of the antenna, the scarf, hands and trophy comfortably inside the canvas with a little margin. Finish the bottom of the bust neatly at the belt. No words, numerals, borders, logos, panels, background, scenery, pedestal, ground, watermark, other characters or floating shadows.

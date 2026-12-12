# BOMB RIFT — O último refúgio

Guie Faísca por 18 arenas, combine poderes e enfrente os seis guardiões da fenda. Jogo de ação em grade com Three.js, em português brasileiro e inglês.

[Solos dos guardiões](docs/SOLOS.md) · [Guia de Confrontos](docs/CONFRONTOS.md) · [Guia de Overdrive](docs/OVERDRIVE.md) · [Combate e equilíbrio](docs/OVERDRIVE-COMBATE.md) · [Áudio](docs/OVERDRIVE-AUDIO.md) · [Arte](docs/OVERDRIVE-ARTE.md) · [Invariantes](docs/ESTADO-E-INVARIANTES.md)

## Guardiões em combate

Abra [Encontros](standalone/ENCONTROS.html) e escolha **Vulkar → Golpe e fuga**. Pause o golpe e use **Comparar 3D** para conferir as duas versões da animação. Em **Treinar**, pressione Enter para tentar desviar da guitarra e interromper o salto. Mantenha `ENCONTROS.html`, `MODELOS-3D.html` e `BOMB-RIFT.html` na mesma pasta para usar esses atalhos offline.

[Guia dos encontros, vídeos e testes](docs/ENCONTROS-CPP.md) · [Estúdio dos guardiões](lab/README.md)

## O riff de Vulkar

Abra **Jogar → Caldeira Rubra → Fase 06 → Solo**. Duas ondas saem da guitarra e as duas seguintes miram Faísca. Cruze duas marcas nos últimos 0,45 s com **Shift** para devolver o som. O guardião fica atordoado por 2 s e recebe 50% a mais de dano.

[![O palco de Vulkar no relatório visual](docs/overdrive/palco.webp)](standalone/RELATORIO-VISUAL.html)

Abra o [relatório visual](standalone/RELATORIO-VISUAL.html) em um navegador para girar os seis modelos, ouvir as faixas e comparar as telas com a versão anterior. Use **Ver mãos** para acompanhar os dedos de [Nyxara na harpa](standalone/RELATORIO-VISUAL.html?chefe=nyxara) ou a palheta de Vulkar. Guarde o [jogo offline](standalone/BOMB-RIFT.html) na mesma pasta para usar **Treinar fase** nos vídeos.

## Overdrive

A abertura dá acesso direto ao atlas, à árvore de talentos, ao refúgio explorável, ao ranking e às opções. No atlas, escolha uma fase e toque no retrato para ouvir a provocação do rival. **Treino** leva direto ao confronto, inclusive nas fases bloqueadas. Em **Talentos**, abra o **Bestiário** para estudar os golpes ou **Visual** para provar tinturas e equipamentos. A [versão publicada](https://bomb-rift.pages.dev/) tem um ciclo de publicação separado e pode estar atrás desta branch.

- Cada mundo tem três fases. Depois de 120 segundos de horda, derrote o campeão, force a fuga do guardião ou enfrente o duelo.
- Plante uma bomba no alvo dourado do salto e saia do caminho. Se o pavio ainda estiver aceso na queda, você interrompe o golpe e recupera a esquiva.
- Nos seis frenesis, as marcas também atingem monstros. Ao atravessar uma marca de dano com a esquiva nos últimos 0,45 s, você ganha um escudo e recupera a esquiva.
- As 16 habilidades formam oito duplas. Um juramento mantido permite despertar a habilidade na quarta escolha dela. O despertar comum exige cinco.
- O legado inclui nove talentos, seis selos ativos, nove equipamentos, trajes, contratos e nove baús de ranque. Os baús já conquistados por perfis antigos ficam em **Contratos**.
- Concluir a campanha em Easy desbloqueia Medium. Concluir Medium desbloqueia Hard.

Habilidades da fase, relíquias e cristais reiniciam entre arenas. As vidas e a pontuação acompanham a tentativa. O legado permanece salvo neste navegador. Recarregar a página encerra a tentativa em andamento. Veja as [regras de expedição](docs/EXPEDITIONS.md).

## Rodar localmente

Use Node.js 24 LTS e npm com as versões fixadas em `package-lock.json`.

```sh
npm ci
npm run dev
```

Abra o endereço localhost exibido pelo Vite. Não é necessário configurar Cloudflare para experimentar o combate. O ranking global requer a API: no preview estático, o jogo usa o estado local/offline.

```sh
npm test
npm run build:cloudflare
```

O pacote de produção fica em `dist-cloudflare/`. Páginas de aprovação, fixtures e arquivos Blender não entram nesse build, mas estão versionados para edição e revisão.

Para gerar o HTML independente:

```sh
npm run build
npm run standalone
```

Arquivo resultante: `standalone/BOMB-RIFT.html`, com os assets e GLBs incorporados. Ranking online depende do ambiente de publicação; o HTML offline serve para jogar localmente.

## Controles

| Ação | Desktop |
|---|---|
| Mover | WASD ou setas |
| Bomba | Espaço |
| Esquiva | Shift |
| Ativar o selo equipado | Q |
| Escolher habilidade | 1, 2 ou 3 |
| Sortear novas cartas | R |
| Forjar melhoria | E |
| Ver build | B |
| Pausar | Esc ou P |

Use as setas e Enter nos menus. No celular, mova o direcional virtual com o polegar esquerdo e ative as habilidades à direita. O zoom original continua disponível na arena.

## Estrutura

- `src/game.js`, `src/campaign.js`, `src/legacy.js`: simulação, campanha e metaprogressão.
- `src/scene.js`, `src/boss-models.js`, `src/boss-ai.js`, `src/boss-mechanics.js`: renderização e chefes.
- `src/main.js`, `src/refuge-home.js`, `src/pixel-interface.css`: interface e controles.
- `src/assets/`, `public/guardian-review/`, `public/pixel-library/`: arte, áudio e fontes de trabalho.
- `shared/`, `server/`, `functions/`, `migrations/`: pontuação, API e banco do ranking.
- `tests/`, `qa/`, páginas `*-APROVACAO.html`: validações e prévias locais.
- `docs/`: decisões, relatórios e planos.

## Cloudflare e dados

`wrangler.jsonc` registra a infraestrutura deste jogo. Quem publicar uma cópia deve configurar seu próprio Pages, D1 e widget Turnstile. Credenciais e variáveis secretas não estão incluídas; `.env*`, `.dev.vars*`, caches e logs ficam ignorados pelo Git.

Consulte [o registro da publicação 2.5](docs/RELEASE-2.5.md). Os scripts `setup-ranking-*.mjs` são utilitários específicos do ambiente original, não passos necessários para rodar localmente. O ranking é casual: o servidor valida relatórios e recalcula pontos, mas não reproduz a simulação para impedir toda trapaça.

## Verificação e histórico

Veja as [verificações de Overdrive](docs/OVERDRIVE.md#verificação), o [relatório de desempenho anterior](docs/PERFORMANCE-2026-09-07.md) e o [plano de evolução](docs/plans/2026-09-07-evolucao-ux-mobile-progressao.md). O experimento em Godot tem [instruções próprias](docs/GODOT-SETUP.md).

As descrições e verificações de versões anteriores estão preservadas em [HISTORY.md](docs/HISTORY.md); suas regras podem ter sido substituídas pelas expedições da versão 2.5.

## Dependências e assets

Three.js, Vite, Lucide e fontes distribuídas via Fontsource; versões em `package-lock.json`. Músicas do refúgio fornecidas para o projeto; procedência documentada em `src/assets/music/README.md`. Modelos e artes de trabalho acompanham o código. Este checkpoint não adiciona uma licença de redistribuição ao projeto ou aos assets; dependências mantêm suas próprias licenças.

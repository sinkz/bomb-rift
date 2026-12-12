# Bomb Rift • áudio de Overdrive

O jogo usa Web Audio para tocar o tema de horda e a resposta do guardião de cada mundo. O navegador sintetiza o acompanhamento em memória. Os [seis solos](SOLOS.md) têm gravações originais em estéreo, geradas a partir da partitura que controla as poses e os impactos. O mesmo código funciona no HTML independente.

## Como ouvir

Em **Opções**, ajuste **Volume da música** e **Volume dos efeitos** separadamente. Os valores iniciais são 42% e 80%. Os interruptores preservam os volumes escolhidos. A escolha da trilha, os volumes e os interruptores ficam em `bomb-rift-audio-v1`, separados da campanha.

O refúgio mantém as duas [gravações originais](../src/assets/music/README.md), à velocidade original. A faixa escolhida pode ser decodificada antes do primeiro gesto. Se o navegador bloquear o início automático, uma tecla ou um toque libera a reprodução. Ao sair para o combate, a gravação pausa. Ao voltar, ela retoma a posição anterior. **O pavio pode esperar** é a terceira opção e também assume quando o download ou a decodificação falha.

No atlas, toque no retrato para ver a entrada. As [36 falas de Confrontos](CONFRONTOS.md#vozes) usam o volume dos efeitos. Enquanto o rival fala, a música baixa automaticamente. As legendas também funcionam com o áudio desligado. Na arena, o mesmo timbre acompanha a entrada e os ataques. O aviso inicial varia conforme o golpe. Os anéis descem de tom, as investidas usam um som contínuo descendente e a assinatura repete o motivo próprio do chefe.

| Mundo | Tema da horda | Tema do confronto | BPM da horda nas três fases |
| --- | --- | --- | --- |
| Vale dos Ecos | Ecos sob a pedra | O sino sem alma | 114 / 119 / 124 |
| Caldeira Rubra | Coração de brasa | A fornalha respira | 122 / 127 / 132 |
| Maré Espectral | Maré das estrelas mortas | O chamado de Nyxara | 112 / 117 / 122 |
| Jardim Voraz | Raízes que sussurram | Seiva voraz | 118 / 123 / 128 |
| Cidadela do Trovão | O relógio do trovão | Engrenagem celeste | 128 / 133 / 138 |
| Coroa Glacial | A memória da aurora | A última coroa | 108 / 113 / 118 |

A horda ganha camadas aos 24, 72 e 104 segundos. Um frenesi antecipa a intensidade máxima. O confronto com o campeão ou guardião acrescenta 16 BPM e introduz metais e cordas. A troca entra no próximo compasso. As viradas de ato preservam a posição da música. Os efeitos de perigo respondem imediatamente à simulação.

Dois sons merecem atenção durante a partida.

- **Um chiado curto** avisa se o personagem ainda está na área de uma bomba quando o pavio chega aos últimos 0,64 s.
- **Dois toques agudos** indicam a janela da esquiva perfeita. O aviso exige uma esquiva disponível e uma marca de dano na casa do personagem ou numa vizinha ortogonal. A janela vem de `PERFECT_WINDOW`, atualmente 0,45 s. É preciso cruzar uma casa marcada para receber a recompensa. A confirmação tem três notas ascendentes.

## Onde ajustar

- [music.js](../src/music.js) contém as tonalidades, os ritmos e as melodias. Cada linha representa oito colcheias. Os dígitos são graus da escala a partir de zero. O ponto indica pausa e o hífen sustenta a nota anterior.
- [sound-kit.js](../src/sound-kit.js) gera os instrumentos, reutiliza as amostras e encerra as vozes. A música usa uma reverberação estéreo curta. Os efeitos usam reflexões curtas para preservar os ataques.
- [sound-effects.js](../src/sound-effects.js) traduz eventos em sons. As vozes comuns podem ocupar até 26 das 40 vagas de efeitos. As demais ficam disponíveis para sinais prioritários. O monitor de perigo lê as marcas presentes no jogo. Uma marca cancelada antes da janela perde o aviso.
- [audio.js](../src/audio.js) controla o volume, a redução temporária da música durante sinais importantes e a saída com compressor. [recorded-music.js](../src/recorded-music.js) mantém as gravações em cache e evita uma nova requisição a cada interação.

## Validação

Execute na raiz do projeto com Node.js 24.

```sh
node --test tests/adaptive-audio.test.js tests/audio-warmup.test.js tests/recorded-music.test.js tests/refuge-integration.test.js
npm run dev
```

Os testes conferem o agendamento das frases, mudanças de ato, limites de vozes, cancelamento das marcas, reutilização do ruído, cache, persistência e silêncio. A avaliação de timbre e volume usa a saída real do Web Audio.

### Conferência no navegador

1. Abra o endereço do Vite em um perfil de teste. Interaja com o menu e consulte `window.bombRiftAudio()` no console. O diagnóstico informa a faixa, a reprodução, os volumes, a intensidade e o andamento das músicas sintetizadas.
2. Em **Opções**, troque de gravação, selecione a trilha sintetizada e volte à primeira gravação. Confira uma requisição de áudio por arquivo na aba Rede durante essa sessão. Altere os dois volumes, desative os dois interruptores e recarregue para conferir a persistência.
3. Para testar a recuperação, bloqueie as requisições de MP3 antes de recarregar e ative a música. A faixa sintetizada deve começar após um gesto.
4. Em combate no servidor de desenvolvimento, execute `bombRiftDev.game.elapsed = bombRiftDev.game.frenzyAt - 0.1` durante a horda. Observe a mudança da intensidade no próximo compasso. Use `bombRiftDev.skipToBoss()` para testar a transição final. A primeira fase de cada mundo termina com o campeão.
5. Pause, retome e oculte a aba. A pausa abaixa a trilha e a aba oculta silencia os dois canais. Verifique também com efeitos desligados e música ativa, depois com a combinação inversa.

### Medição da mixagem

O ensaio de 11/12/2026 usou Chrome com `OfflineAudioContext` estéreo a 48 kHz e renderizações de 165 s. Um piloto sintético avançou a simulação a 60 Hz, atualizou o áudio a cada 100 ms e encaminhou os eventos do jogo. Cada sessão começou com `seededRandom(300 + fase)`. O piloto moveu o personagem, plantou bombas, escolheu habilidades, repôs vida para alcançar o confronto e reduziu a vida do guardião para exercitar os três atos. Esses ensaios medem áudio. A sobrevivência do piloto não serve como medida de dificuldade.

| Fase | Música / efeitos | Volume integrado | Pico verdadeiro |
| --- | --- | --- | --- |
| 3 | 42% / 80% | −23,9 LUFS | −4,8 dBTP |
| 15 | 42% / 80% | −23,3 LUFS | −4,6 dBTP |
| 18 | 42% / 80% | −23,9 LUFS | −4,5 dBTP |
| 15 | 100% / 100% | −16,9 LUFS | −3,3 dBTP |

Para medir outra captura com FFmpeg, exporte a saída estéreo em PCM float de 32 bits, little-endian, com os canais intercalados a 48 kHz.

```sh
ffmpeg -hide_banner -nostats -f f32le -ar 48000 -ac 2 -i partida.f32le -af ebur128=peak=true:framelog=quiet -f null -
```

O teste usou o sinal digital. Dispositivos físicos, alto-falantes de celular e condições reais de escuta podem alterar a percepção dos graves e dos avisos.

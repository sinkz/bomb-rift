// The same lines drive subtitles and the optional offline voice bake.
// Cast order matches scripts/render-lines.py. A cue's seconds are a *minimum*,
// extended by the director if a recording needs more space.
export const CAST = [
  'Bronzo', 'Mórthos', 'Fúsel', 'Vulkar', 'Nácar', 'Nyxara',
  'Urze', 'Briarok', 'Vóltis', 'Fulgra', 'Sérac', 'Nivor',
  'Lume', 'Faísca', 'Faísca Zero',
];
export const WORLDS = ['ruins', 'forge', 'abyss', 'garden', 'storm', 'frost'];
export const ENDINGS = ['cycle', 'quiet', 'duet'];

export const line = (pt, en) => ({ pt, en });
const part = (role, pt, en) => ({ role, pt, en });
const shot = (art, fx, seconds, ...dialogue) => ({
  art, fx, seconds, ...(dialogue.length ? part(...dialogue) : {}),
});
const chapter = (pt, en, cues) => ({ title:line(pt, en), cues });

export const CHAPTERS = {
  opening:chapter('A caixa de música', 'The music box', [
    shot('box','knock',2.4),
    shot('duet','sun',4.1,12,'Duas batidas pra chamar, lembra, Faísca?', 'Two taps to call me. Remember, Spark?'),
    shot('duet','answer',3.4,12,'E uma nota longa pra dizer que eu tô aqui.', 'And one long note to say I’m here.'),
    shot('tower','crack',3.4,12,'Espera, irmão! Ainda tem gente na ponte!', 'Wait! There are still people on the bridge!'),
    shot('fracture','rift',2.9),
    shot('embers','fire',4.2,1,'Você acorda aqui toda vez. Toda vez, esquece.', 'You wake up here every time. And every time, you forget.'),
    shot('box','seal',4.3,1,'Se quer lembrar, encontre os seis guardiões.', 'If you want to remember, find the six guardians.'),
  ]),
  ruins:chapter('O sino sem nome', 'The nameless bell', [
    shot('bell','bell',4.2,1,'Toquei uma vez por cada pessoa que sumiu.', 'I rang the bell once for each person we lost.'),
    shot('ruins','dust',4.4,1,'Quando chegou a vez da sua irmã, o sino respondeu.', 'When I got to your sister, the bell rang back.'),
    shot('embers','knock',3.2,1,'Duas batidas. Guardei o lugar dela.', 'Two taps. I saved her a seat.'),
  ]),
  forge:chapter('A última brasa', 'The last ember', [
    shot('guitar','fire',4.5,3,'Lá embaixo, minha filha dormia com o som da fornalha.', 'Down there, my little girl slept to the hum of the furnace.'),
    shot('forge','fire',4.3,3,'Se eu parar de tocar e a casa esfriar…', 'If I stop playing and the house gets cold…'),
    shot('embers','sun',3.5,3,'Deixa uma caneca pra ela também?', 'Will you keep a cup out for her, too?'),
  ]),
  abyss:chapter('As outras tentativas', 'All the other tries', [
    shot('harp','rain',4.5,5,'Uma corda pra cada vez que você tentou salvar a Lume.', 'A string for every time you tried to save Lume.'),
    shot('abyss','rain',3.7,5,'Fiquei sem cordas há muito tempo.', 'I ran out of strings a long time ago.'),
    shot('duet','knock',4.4,5,'Duas vozes ficaram presas na caixa. Qual eu afino?', 'Two voices are caught in the box. Which should I tune?'),
  ]),
  garden:chapter('O que brota', 'What grows back', [
    shot('drum','bloom',4.1,7,'Aqui, cada flor nasce da lembrança de alguém que se foi.', 'Each flower grows from a memory of someone we lost.'),
    shot('garden','bloom',4.1,7,'Tentei plantar a da Lume. Sabe o que nasceu?', 'I tried planting one for Lume. Know what grew?'),
    shot('tower','answer',3.1,7,'Nada. Ela tá viva.', 'Nothing. She’s alive.'),
  ]),
  storm:chapter('O segundo roubado', 'The stolen second', [
    shot('disc','rewind',3.6,9,'Volta um segundo. Escuta as seis notas.', 'Rewind one second. Hear those six notes?'),
    shot('storm','rewind',4.4,9,'A nossa canção segurava o mundo inteiro. Aí veio a sétima.', 'Our song held the world together. Then came the seventh.'),
    shot('pulse','crack',4.4,9,'Você tocou a parte dela também. Olha a sua mão.', 'You played her part too. Look at your hand.'),
    shot('fracture','rift',2.2),
  ]),
  frost:chapter('O pedido de Lume', 'Lume’s wish', [
    shot('organ','snow',4.2,11,'Ela me pediu que congelasse a torre entre duas notas.', 'She asked me to freeze the tower between two notes.'),
    shot('frost','snow',4.2,11,'Cada um de nós guardou um selo. Você quebrou os seis.', 'Each of us kept a seal. You broke all six.'),
    shot('tower','knock',3.7,12,'Faísca? Dessa vez, deixa eu responder.', 'Spark? Let me answer this time.'),
    shot('box','answer',3.5,13,'Eu me lembro de você.', 'I remember you.'),
    shot('mirror','eclipse',4.4,11,'Quem fez essa prisão ainda está aí. Do outro lado.', 'The one who built this prison is still there. On the other side.'),
  ]),
  crossing:chapter('O Refúgio Invertido', 'The Inverted Refuge', [
    shot('mirror','eclipse',4.8,14,'Eu fiz o Refúgio. Cada volta te dá mais uma chance.', 'I built the Refuge. Every turn gives you one more chance.'),
    shot('zero','rift',4.1,14,'Eu fui o primeiro de nós. O único que não esqueceu.', 'I was the first of us. The only one who never forgot.'),
    shot('zero','knock',3.8,14,'Eu também achei que conseguiria salvá-la.', 'I thought I could save her too.'),
  ]),
  rematch:chapter('Mais uma volta', 'One more turn', [
    shot('zero','rift',3.6,14,'Essa esquiva quase funcionou. Quase.', 'That dodge almost worked. Almost.'),
  ]),
  rematchBomb:chapter('O mesmo pavio', 'The same fuse', [
    shot('zero','fire',3.6,14,'Eu nem precisei tocar. Você se explodiu sozinho.', 'I didn’t even have to play. You blew yourself up.'),
  ]),
  rematchAgain:chapter('Outra volta', 'Another turn', [
    shot('zero','rewind',3.8,14,'Quer que eu marque o chão de novo? De outra cor?', 'Should I mark the floor again? In a different color?'),
  ]),
  rematchStill:chapter('Nem uma esquiva', 'Not one dash', [
    shot('zero','rain',4.1,14,'Tá guardando a esquiva pra uma ocasião especial?', 'Saving that dash for a special occasion?'),
  ]),
  coffee:chapter('Café pra dois', 'Coffee for two', [
    shot('dawn','sun',3.7,12,'Ei, seu café. Duas colheres de açúcar, né?', 'Hey, here’s your coffee. Two sugars, right?'),
    shot('duet','knock',3.3,13,'Como é que você lembra disso?', 'How do you remember that?'),
    shot('dawn','answer',4.4,12,'Todo dia você batia a colher duas vezes na caneca.', 'Every day, you tapped your spoon against the cup twice.'),
  ]),
  encore:chapter('Bis', 'Encore', [
    shot('zero','rift',3.5,14,'Já sei a sua parte de cor. Agora improvisa.', 'I know your part by heart. Now improvise.'),
  ]),
  third:chapter('A terceira caneca', 'The third cup', [
    shot('zero','eclipse',4.5,14,'Pela primeira vez, eu não sei o que acontece amanhã.', 'For the first time, I don’t know what happens tomorrow.'),
    shot('embers','knock',3.5,12,'Amanhã você faz o café.', 'Tomorrow, you make the coffee.'),
    shot('third','sun',3.8,14,'Tem certeza de que eu posso ficar?', 'Are you sure I can stay?'),
    shot('third','bloom',4.4,13,'Acha que eu trouxe três canecas pra quê?', 'Why do you think I brought three cups?'),
    shot('third','answer',3.3),
  ]),
  cadence:chapter('A chave', 'The key', [
    shot('lastnote','snow',4.2,14,'Quebre a caixa e a ponte volta. Todo mundo passa.', 'Break the box and the bridge comes back. Everyone gets across.'),
    shot('lastnote','sun',4.4,14,'Mas tudo que ela guarda de nós dois também se apaga.', 'But every memory of us goes with it.'),
    shot('tower','knock',3.3,12,'Ei. Você ainda tá aí?', 'Hey. Are you still there?'),
  ]),
  cycle:chapter('O ciclo', 'The cycle', [
    shot('box','rewind',3.6,14,'Só mais uma volta. É o que eu sempre digo.', 'Just one more turn. That’s what I always say.'),
    shot('fracture','rewind',2.1),
    shot('embers','fire',4.4,1,'Você acorda aqui toda vez. Toda vez…', 'You wake up here every time. And every time…'),
    shot('embers','knock',3.7,1,'Ué. Quem trouxe a segunda caneca?', 'Wait. Who brought that second cup?'),
  ]),
  quiet:chapter('O silêncio', 'The silence', [
    shot('box','break',2.8),
    shot('ruins','sun',3.6,1,'Hoje eu toquei o sino pra abrir a ponte.', 'Today I rang the bell to open the bridge.'),
    shot('quiet','dust',4.7,12,'Desculpa… a gente se conhece?', 'Sorry… have we met?'),
    shot('quiet','sun',3.9,13,'Acho que não. Gostei da sua flor.', 'I don’t think so. I like your flower.'),
    shot('quiet','knock',3.3),
  ]),
  duet:chapter('A última canção', 'The last song', [
    shot('lastnote','sun',3.6,13,'Naquele dia eu tive medo do silêncio.', 'That day, I was scared of the silence.'),
    shot('tower','sun',3.6,13,'Vai, Lume. É a sua vez.', 'Go on, Lume. Your turn.'),
    shot('box','answer',3.6),
    shot('duet','bloom',3.2,12,'Demorou, hein?', 'Took you long enough.'),
    shot('dawn','bloom',4.6,3,'Ei! Ouviram isso? Minha filha tá cantando!', 'Hey! Hear that? My little girl’s singing!'),
    shot('dawn','sun',4.2,12,'Agora chega mais. O café vai esfriar.', 'Come on over. Your coffee’s getting cold.'),
  ]),
};

// On defeat, each rival gets one opening line for the next encounter.
// The third variant concerns a win by the player, not a third defeat.
const rivals = [
  [
    ['Olha só! Meu sino voltou andando!', 'Look! My bell grew legs and came back!'],
    ['De novo? Esse capacete já tá afinado!', 'Again? That helmet’s already in tune!'],
  ],
  [
    ['Desta vez quer escolher o toque do seu funeral?', 'Want to pick your funeral music this time?'],
    ['Já toquei tanto por você que ganhei calo.', 'I’ve rung for you so much I’ve got blisters.'],
    ['Da última vez, quem ouviu o sino fui eu.', 'Last time, the bell rang for me.'],
    ['Meu solo fez você dançar. De cara no chão.', 'My solo made you dance. Face first.'],
  ],
  [
    ['Olha a torradinha da casa!', 'Look who popped out of the toaster!'],
    ['Mais uma? Você gosta bem passado, hein?', 'Again? You really like it well done.'],
  ],
  [
    ['Voltou pro bis ou esqueceu a sobrancelha?', 'Back for an encore? Or did you forget your eyebrows?'],
    ['Já queimei tanto você que a fumaça sabe o refrão.', 'Even the smoke knows your chorus by now.'],
    ['Belo solo da última vez. Agora é a minha vez.', 'Nice solo last time. Now it’s my turn.'],
    ['Caiu no primeiro show e já quer ingresso pro segundo?', 'You went down at the first show. Back for tickets?'],
  ],
  [
    ['Dessa vez trouxe boia?', 'Did you bring floaties this time?'],
    ['Vou te dar uma carteirinha de mergulho.', 'You’ve earned a diving certificate.'],
  ],
  [
    ['Lembra de mim? Da queda eu sei que lembra.', 'Remember me? I bet you remember the fall.'],
    ['De todas as suas versões, essa é a mais teimosa.', 'Of all your versions, this one’s the most stubborn.'],
    ['Ainda ouço a corda que você partiu.', 'I still hear the string you snapped.'],
    ['Você afundou no meu solo. De novo não, hein?', 'You sank during my solo. Try to stay afloat.'],
  ],
  [
    ['Meu adubo favorito voltou!', 'My favorite compost is back!'],
    ['Se cair de novo, vou te pôr num vaso.', 'Fall again and I’ll put you in a pot.'],
  ],
  [
    ['Ué, eu não tinha plantado você ali?', 'Didn’t I plant you right over there?'],
    ['Mais uma queda e você cria raiz.', 'One more fall and you’ll put down roots.'],
    ['Aquele seu golpe ainda faz o chão tremer.', 'The ground still shakes from that hit of yours.'],
    ['Pelo menos você caiu no ritmo do tambor.', 'At least you fell in time with the drum.'],
  ],
  [
    ['Já cresceu o cabelo de novo?', 'Your hair grew back already?'],
    ['Você dá um ótimo para-raios!', 'You make a great lightning rod!'],
  ],
  [
    ['Gravei seu tombo. Quer ouvir em estéreo?', 'I sampled your fall. Want to hear it in stereo?'],
    ['Seu grito ficou ótimo no refrão!', 'Your scream sounds great in the chorus!'],
    ['Tá bom. Você ganhou aquela batalha de som.', 'Fine. You won that sound clash.'],
    ['Foi só entrar o grave e você caiu junto.', 'The bass dropped. So did you.'],
  ],
  [
    ['Descongelou depressa, hein?', 'Well, you thawed out fast.'],
    ['Mais um picolé de capacete?', 'Another popsicle in a helmet?'],
  ],
  [
    ['Eu ia guardar sua estátua. Você se mexeu.', 'I liked you as a statue. Then you moved.'],
    ['Até o inverno acaba. Sua teimosia, nunca.', 'Even winter ends. Your stubbornness never will.'],
    ['Você fez o gelo cantar uma vez. Repita.', 'You made the ice sing once. Do it again.'],
    ['Meu órgão parou você na primeira fileira.', 'My organ stopped you right in the front row.'],
  ],
];
export const RIVALS = rivals.map((variants, role) => variants.map(([pt,en],i) => ({
  ...part(role, pt, en), id:`r${role}-${i}`,
})));

for (const [id, chapter] of Object.entries(CHAPTERS)) {
  chapter.cues.forEach((cue,i) => { cue.id = `${id}-${i}`; });
}
export const VOICE_LINES = [
  ...RIVALS.flat(),
  ...Object.values(CHAPTERS).flatMap(chapter => chapter.cues.filter(cue => cue.role != null)),
];

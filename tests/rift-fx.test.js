import test from 'node:test';
import assert from 'node:assert/strict';
import { Group } from 'three';
import { criarRiftFX } from '../src/rift-fx.js';

// Cena de mentira: o modulo so precisa de um punhado de metodos, e e por isso
// que da para testar efeito de cena sem WebGL nenhum.
const cenaFalsa = () => {
  const feito = [];
  return {
    feito,
    time: 0, reducedMotion: false, quality: true, retiredBoss: null,
    scene: { add: (...o) => feito.push({ o: 'add', quantos: o.length }) },
    game: { biome: { color: '#bfa2ff' } },
    at: (x, z) => [x, z],
    later: (d, fn) => { feito.push({ o: 'later', d }); fn(); },
    burst: () => feito.push({ o: 'burst' }),
    pulse: () => feito.push({ o: 'pulse' }),
    impactLight: () => feito.push({ o: 'luz' }),
  };
};

// Relatado jogando: "o buraco negro apareceu pros mini bosses tambem, so devem
// mostrar pros chefes finais". A fenda e um gesto raro -- gasta-la no campeao
// tira o peso dela na unica hora que importa.
test('a fenda abre para o guardiao e nunca para o campeao', () => {
  for (const [tipo, deveAbrir] of [['bossDefeated', true], ['championDefeated', false], ['miniDefeated', false]]) {
    const cena = cenaFalsa();
    const fx = criarRiftFX({});
    fx.handle(cena, { type: tipo, x: 5, z: 5, id: 1 });
    const abriu = cena.feito.some(f => f.o === 'add');
    assert.equal(abriu, deveAbrir, `${tipo} ${deveAbrir ? 'devia' : 'nao devia'} abrir a fenda`);
  }
});

test('sem posicao a fenda nao abre, em vez de abrir no canto do mundo', () => {
  const cena = cenaFalsa();
  criarRiftFX({}).handle(cena, { type: 'bossDefeated', id: 1 });
  assert.deepEqual(cena.feito, []);
});

test('o frame nao faz nada enquanto nenhuma fenda esta aberta', () => {
  const cena = cenaFalsa();
  const fx = criarRiftFX({});
  fx.frame(cena, 1 / 60);
  assert.deepEqual(cena.feito, [], 'mexeu na cena sem fenda aberta');
});

test('a fenda recolhe o guardião morto no salto sem cortar o voo ou alterar o tamanho na abertura', () => {
  for(const reducedMotion of [false,true]) {
    const scene=cenaFalsa();
    const model=scene.retiredBoss=new Group();
    model.scale.setScalar(2.65);
    model.position.set(2,3,10);
    scene.reducedMotion=reducedMotion;
    const fx=criarRiftFX();
    fx.handle(scene,{type:'bossDefeated',x:7,z:5,id:3});
    fx.frame(scene,.16);
    assert.equal(model.scale.x,2.65);
    if (!reducedMotion) {
      assert(model.position.y>0 && model.position.y<3);
      assert(model.position.x>2 && model.position.x<7);
    }
    fx.frame(scene,.31);
    assert.deepEqual(model.position.toArray(),[7,0,5]);
    fx.frame(scene,1.1);
    assert(model.position.y<0 && model.scale.x<2.65);
    assert.equal(model.rotation.y===0,reducedMotion);
  }
});

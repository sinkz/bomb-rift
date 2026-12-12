export const CHAMPION_KEYS = {
  ruins:'bronzo', forge:'fusel', abyss:'nacar', garden:'urze', storm:'voltis', frost:'serac',
};

export function challengerFor(stage) {
  const { world, kind } = stage;
  if (kind === 'hunt') return CHAMPIONS[world.id];
  return {
    name:world.boss, title:world.title, line:kind === 'chase' ? world.quote : world.grudgeLine,
    tip:world.bossAttack,
  };
}

// Same order and IDs as the campaign. Names carry through the atlas, callout,
// boss meter and the report of the hit that got through.
export const CHAMPIONS = {
  ruins: {
    name: 'BRONZO', title: 'O último sineiro', line: 'Vou fazer seu capacete tocar.', echo: 'DOBRE DE FINADOS',
    strike: 'BADALADA DE BRONZE', tip: 'O salto abre uma cruz. Fuja pela diagonal.',
    shell: 0x6842a5, plate: 0xab83dd, edge: 0xffb73e, core: 0xd080ff,
  },
  forge: {
    name: 'FÚSEL', title: 'O fole vivo', line: 'Chegou mais carvão!', echo: 'PISTÕES GÊMEOS',
    strike: 'PRENSA EM BRASA', tip: 'A prensa corta uma fileira. Corra para o lado.',
    shell: 0x512c37, plate: 0x955040, edge: 0xff8326, core: 0xff5809,
  },
  abyss: {
    name: 'NÁCAR', title: 'A sentinela da maré', line: 'Respire fundo. É a última vez.', echo: 'RESSACA CRUZADA',
    strike: 'MERGULHO ESPELHADO', tip: 'O mergulho corta as diagonais. Escape em linha reta.',
    shell: 0x1a3768, plate: 0x23969f, edge: 0xffc74c, core: 0x40ffeb,
  },
  garden: {
    name: 'URZE', title: 'O espinho rubro', line: 'Seu medo dá uma bela flor.', echo: 'COROLA CARNÍVORA',
    strike: 'ESPINHOS EM FLOR', tip: 'Os espinhos crescem em anel. A faixa interna é segura.',
    shell: 0x623924, plate: 0x679334, edge: 0xe3aa4d, core: 0x9aff40,
  },
  storm: {
    name: 'VÓLTIS', title: 'A bobina rebelde', line: 'Um choque e você acorda.', echo: 'TRILHOS DE ARCO',
    strike: 'PARA-RAIOS', tip: 'O raio corre pela coluna. Saia pela lateral.',
    shell: 0x223665, plate: 0xce7922, edge: 0xffce46, core: 0x47dbff,
  },
  frost: {
    name: 'SÉRAC', title: 'O dente da geleira', line: 'Até sua sombra vai tremer.', echo: 'GRANIZO PARTIDO',
    strike: 'QUEDA DA GELEIRA', tip: 'Entre as pontas de gelo, procure uma casa livre.',
    shell: 0x2d5390, plate: 0x94ddff, edge: 0x398fcd, core: 0xc4faff,
  },
};

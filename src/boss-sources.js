// The game and the lab use the very same C++ export, including its contacts.
import morthos from '../lab/models/morthos.glb?url&no-inline';
import vulkar from '../lab/models/vulkar.glb?url&no-inline';
import nyxara from '../lab/models/nyxara.glb?url&no-inline';
import briarok from '../lab/models/briarok.glb?url&no-inline';
import fulgra from '../lab/models/fulgra.glb?url&no-inline';
import nivor from '../lab/models/nivor.glb?url&no-inline';

// Independently cached assets on Pages. The standalone packager embeds GLBs offline.
export const bossSources = { morthos, vulkar, nyxara, briarok, fulgra, nivor };

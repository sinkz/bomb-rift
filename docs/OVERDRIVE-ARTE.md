# Arte de Bomb Rift

O pacote usa sete ilustrações originais geradas com a ferramenta integrada ImageGen (`image_gen`). O jogo carrega cópias em WebP. O logotipo, o retrato e as três folhas de sprites preservam a transparência. Os seis mundos estão em ordem de campanha, da esquerda para a direita, em duas linhas de três.

A arte entra na abertura, no HUD, no atlas, na árvore de talentos e nas apresentações dos minichefes e guardiões. Os personagens, os cenários e as animações de combate são renderizados em 3D. Os modelos de guardião existentes foram preservados.

## Arquivos do jogo

| Arte | Dimensões | Caminho |
|---|---|---|
| Ilustração de abertura | 1672 × 941 | [rift.webp](../src/assets/overdrive/rift.webp) |
| Logotipo | 1100 × 668 | [title.webp](../src/assets/overdrive/title.webp) |
| Retrato de Faísca | 360 × 360 | [spark.webp](../src/assets/overdrive/spark.webp) |
| Seis guardiões | 1536 × 1024 | [guardians.webp](../src/assets/overdrive/guardians.webp) |
| Seis minichefes | 1536 × 1024 | [champions.webp](../src/assets/overdrive/champions.webp) |
| Céu do atlas | 1672 × 941 | [sky.webp](../src/assets/overdrive/sky.webp) |
| Seis ilhas | 1536 × 1024 | [isles.webp](../src/assets/overdrive/isles.webp) |

## Ícones do legado

Os seis selos, a marca do juramento, o espaço de selo vazio e o talento de esquiva têm cópias de interface com 384 × 384 pixels em `src/assets/pixel/compact/`. O formato WebP sem perdas mantém o canal de transparência. Os arquivos de 1254 × 1254 seguem em `src/assets/pixel/` para revisão.

A compilação usa os arquivos versionados. Para atualizar as cópias depois de alterar a arte de origem, execute `node scripts/compact-icons.mjs` com o ImageMagick instalado. O gerador do catálogo dá preferência à cópia compacta quando ela existe.

## Prompts de geração

### Ilustração de abertura

```text
Create an original, utterly spectacular 2048×1152 extra wide 16:9 VIDEO GAME TITLE SCREEN key illustration, full bleed, NO TEXT OR LETTERS OR LOGO OR UI of any kind. Artistic direction: a stunning, striking, premium hand-inked 2D graphic-novel arcade fantasy action game cover, dynamic foreshortening, chunky confident deep midnight-blue tapered ink outlines with angular facet shapes, expressive cel shading, crisp thin electric highlights, woodblock hatching in shadows, beautifully controlled color, a little screenprinted grit. NOT pixelated. Not 3D. This is promotional art inspired by two pixel sprites of our OWN game attached as model references. Match characters faithfully but bring them to life.
Composition is very important: the entire LEFT 40% must be dark quiet indigo and navy negative space with subtle distant broken ancient ruins, a few tiny scattered cyan sparks and warm embers. All the dynamic action weighted on the RIGHT. In the right foreground centered at x=68%, y=58% of the canvas, very large full-body hero from reference 1, an adorable stocky small explorer with an oversized rounded ivory white miner helmet with orange-tipped little antenna and round brass ear protectors, square peach face opening with black vertical oval eyes and determined tiny brows, bright orange jumpsuit, brown utility belt and off-white big gloves and orange boots. Add a vivid long orange-red scarf, dramatically streaming to the right. He is sprint-leaping straight out of the picture slightly facing left, one boot raised big towards camera, foreshortened fist, carrying a SINGLE round dark blue-black arcade cartoon bomb in his near glove with tiny orange sparkling fuse and white 4-point star symbol. His face is the focal point, character fills 65% of picture height. Underside lit by warm exploding orange-gold brushstrokes, embers and shards of rock ripping up the cobblestone path. Behind him rising over his shoulder in top RIGHT corner, massive looming ominous indigo stone golem from reference 2 with two broken crescent horns, luminous violet eyes, glowing purple diamond core, giant fist, partially silhouetted against a wide bright electric turquoise rift in a broken stone archway. Dramatic spray of bright rim lighting. Distant floating ruin fragments, magical wisps, dramatic perspective, depth, painterly. Keep room above characters, reserve the left for dark atmosphere, no borders, no typography, no watermarks.
```

### Logotipo

```text
Design ONE spectacular custom hand-lettered game logo, isolated on fully TRANSPARENT alpha, of the exact words "BOMB" above "RIFT", with no other characters, subtitles or writing whatsoever. Logo for a polished premium fantasy action arcade game. Tight compact stacked composition centered, width to height 1.65:1, ALL CAPS, forward leaning, highly readable bold carved chunky almost block shapes with uniquely cut sharp angular corners and chipped edge details. Slight kinetic upward slant. "BOMB" in huge warm ivory with orange-gold beveled bottom edge and dark orange extruded shadows, "RIFT" just as wide just below it in vivid bright turquoise grading to deep cerulean at the base with crystalline glints. Both rows are joined as one strong silhouette with thick deep midnight navy ink outline and dark navy 3D extrusion. A small lit golden comic spark with sparks off the top of the O in BOMB like a cartoon bomb fuse. A few sharp, energetic shard shapes that echo a dimensional fracture coming off both edges of the logo. High quality graphic novel inked illustration, hard facet cel highlights, simple two-tone shadows, crisp edges. No backdrop behind it, no shields, NO banner, no outer glow, no gradients outside letters, no mockup, no watermark. It should be a single tightly united sticker-like graphic. All tips visible inside frame. Wide landscape aspect ratio.
```

### Retrato de Faísca

```text
For the HUD of our original arcade game draw a square player portrait icon on a fully transparent background of ONLY the white helmeted running hero in the attached key art. A close-up bust of his head and shoulders from a 3/4 view, strong silhouette facing RIGHT. Include small antenna, ivory space miner helmet with brass round ear parts, two vertical black eyes in warm peach visor, expressive determined brows, red scarf trailing a little on the left, shoulders in orange jumpsuit. No mouth or nose. Preserve proportions and exact same hand-inked graphic novel illustration style, sharp cel shading, thick midnight navy outline, bright edge highlights, clean and punchy for tiny sizes. Cropped at shoulders, not full body, no hands, no other objects, no text, no frame, NO background. Keep whole helmet and antenna within square.
```

### Seis guardiões

```text
Draw an atlas of exactly SIX separate illustrated guardian monsters in a PERFECT THREE COLUMN by TWO ROW GRID on a real transparent alpha background. Landscape 3:2 format. Each of the six equal square cells contains ONE of the six creatures described below (the first five are attached in order; the sixth is described in text). Leave plenty of transparent margin between cells. No text, no frames, no border, no shared background. Each guardian entirely within own cell, no touching sides. These are for a premium arcade fantasy game world select screen and dramatic combat cut-ins. Redraw our game's reference creatures in expressive hand-inked graphic novel illustration with vivid saturated colors, confident midnight navy thick contours, sharp hard cel shading, tiny etched hatching in darks, thin colored rim highlights, bold and readable as a sticker. NOT pixel art. Make each a forceful attack pose facing diagonally LEFT, viewed from below, strong foreshortening and fierce expressions. Capture these specific details:
Top left Morthos, massive purple granite golem with two curved horns and a glowing amethyst diamond inside bell-shaped hole in his chest, raising a fist.
Top center Vulkar, flaming dark charcoal golem with golden horns, orange eyes and incandescent lava cracks, furnace grate in belly.
Top right Nyxara, spectral sorceress queen floating with turquoise crystal staff and majestic antler crown, flowing teal robe and eerie black shadow face with cyan eyes.
Bottom left Briarok, wrathful plant beast with huge red-petalled flower for a face with fangs inside, dark green thorny vines and reaching claws.
Bottom center Fulgra, mechanical bronze and black spider with orange single eye, electric blue coils and electricity arcing between two towers on back.
Bottom right Nivor, roaring polar bear with blue eyes, jagged ice spire fortress growing from back and cyan crystal in chest.
Prioritize graphic silhouette and personality. All SIX centered in their individual squares, transparent space around each.
```

### Céu do atlas

```text
Create a 16:9 cinematic hand painted wide background environment for our arcade adventure game, a fantastical sea of midnight clouds framing empty AIR. Indigo blue night sky with a distant glowing lavender horizon in the lower third, tiny scattered stars, a faint diffuse arc of aurora-like light and dramatic sculptural banks of violet clouds. Distant broken ruins of ancient towers on small floating rocky outcrops dot the far left and right edges, fragments of stone and little lights. Deep chasm of glowing mist in the lower center and plenty of atmospheric perspective. Dark at top and bottom, luminous at middle. Mostly dark navy and soft periwinkle colors, no other colors. Graphic illustrated painted fantasy cartoon with crisp chiseled shapes, screenprinted brushwork, grain texture and chunky cel shading. Beautiful like a hand drawn animation background. This will sit behind a level select map so CENTER MUST BE OPEN EMPTY SKY. NO large main island, no ground in the middle, no characters, no text, no symbols, no map lines, no UI, no border. Wide image.
```

### Seis ilhas

```text
Create an illustrated world map sprite sheet for a premium action arcade roguelike game. Exactly SIX separate floating diorama islands on real alpha TRANSPARENT background. Grid of exactly THREE columns x TWO rows, true 3:2 image. Arrange six independent islands centered in their individual equal square cells, with ample transparent margins and no overlaps. No horizon, no sky backdrop, no panels, NO typography, NO route lines, no pins, no characters, no symbols. Each is an isometric view of a single floating shattered rock with chunks levitating just below it and a lovingly crafted fantasy environment built on top. High-end hand-illustrated 2D cartoon art, rich color, clean chunky deep ink outlines with energetic cel highlights and tactile shadow hatching. Keep the shape and topography very readable, close to square isometric rock slabs with stylized large features. Each island has path or steps winding from the lower left to upper right where the main landmark is, with a distinct focused palette per biome:
Top left: haunting violet and lavender ruined monastery with ruined purple stone arches, stone steps, a broken belltower, dark pine trees and amethyst crystals on the underside.
Top center: erupting volcanic forge with a flaming black fortress and molten orange lava pouring off crumbling basalt cliffs.
Top right: spectral tide, ancient turquoise ghostly shipwreck and grand water temple with aquamarine waterfalls.
Bottom left: lush jungle island, thick old twisted tree with red flowers, moss-covered ruins, thorny vines and oversize carnivorous plants.
Bottom center: steampunk citadel of thunder, brass clockwork towers with gold mechanisms, magical sparking electric coils.
Bottom right: icy fortress on an iceberg, ice blue castle spires, snowy pines, icicles.
```

### Seis minichefes

```text
Use case: original video game character art. Create ONE production-ready TRANSPARENT sprite sheet in 3:2 landscape aspect ratio, six original vividly painted mini-boss character key illustrations, arranged strictly THREE COLUMNS by TWO ROWS. Each of the six equal square cells contains precisely one independent, complete, fully visible heroic little golem. Perfect even spacing. Leave a small margin on every side inside each cell. ZERO overlap, transparent around and between. No floor, no background, no colored matte, no cast shadows, no panels, borders or dividers, no letters, typography or logos.
Style: premium arcade action RPG character selection art. Daring low angle foreshortening, dynamic aggressive three-quarter turn to the LEFT looking at viewer, in action with fist cocked, full body, giant hands, boots, tiny legs. Charming but fearsome. Confident ink contours, tiny hatch accents, bold graphic cel-shading, deep indigo near-black shadows, brilliant warm gold specular edges, intense luminous color in crystals, strong polished hand-painted highlights, richly saturated, crisply readable contrast at miniature scale, high fidelity, not a 3D render, NOT pixel art. Treat all SIX as siblings in one polished game. All share a bulky compact squat armored sentinel silhouette, cylindrical helmet with two bright fierce eyes in one dark visor band, broad stone spaulders and a jewel in the chest. Different poses for each. No swords or held weapons. Exactly SIX separate characters, ordered as follows.
TOP LEFT: massive blocky lavender/purple granite bell sentinel, violet diamond in chest, wide BRASS BELL as a helmet, raised purple fist.
TOP MIDDLE: charred dark obsidian furnace guard with molten hot red seams, glowing orange slot grille on belly, two short cylindrical foundry smokestacks on the back with small flames. Punching.
TOP RIGHT: sea-turquoise and navy hooded crystal oracle golem with two floating spectral mint fins, blue-green glowing visor, large faceted sea green crystal in the chest, hovering.
BOTTOM LEFT: sturdy mossy tree-stump forest golem, timber fists, fern and vine shoulders, a bright red-pink pointed flower crown at the top of its head, emerald chest.
BOTTOM MIDDLE: storm dynamo sentinel, yellow brass and dark cobalt mechanical plating, two electric coil rods on shoulders, single elegant cyan arc of electricity between them over its head. Bright electric blue core.
BOTTOM RIGHT: broad ice sentinel with sharp tousled pale icy turquoise crystal crown and big chipped glacial pauldrons, dark blue stone arms, white glowing eyes and snow-colored gemstone.
Every character fills roughly 88 percent of its own equal-sized cell. Six characters only, each silhouette wholly contained inside its square.
```

### Seis emblemas de habilidades

O atlas [skill-crests.webp](../src/assets/overdrive/skill-crests.webp) reúne as quatro raras e as duas épicas em uma grade de três colunas por duas linhas. A arte foi gerada com o ImageGen em fundo transparente e convertida para WebP. As partículas, os reflexos e as faíscas de revelação são animados no jogo.

```text
Use case: stylized-concept. Create ONE production game texture atlas, landscape 1536 by 1024 pixels. One regular 3-column and 2-row tightly aligned sprite sheet of six very legible elemental emblems, each tile transparent, for an original energetic fantasy arcade roguelike. This is a single atlas that must work as-is in a game. Three icons across and two icons down. Imagine six invisible equally sized square slots. Position each emblem EXACTLY in the middle of its own slot, with an ample transparent gutter of at least 13% around each emblem (including its highlights and sparks). They all have similar scale, mass, polish and detail.
Crafted premium retro pixel art as if hand drawn on a 48x48 pixel grid per emblem, clean fat stair-stepped deep ink navy outlines, chromatic inner outlines, rich chunky clusters of saturated jewel-tone pixels, faceted crystal highlights, dark colored shadows, three-four tones per material and small pure white glints at key edges, arcade fantasy loot style, glints as white diamond stars in a few pixels. Each icon should be a single large powerful bold graphic silhouette easy to see at a very small size on a dark background; no textures or gradients outside the silhouettes. No text, no letters, no numbers, no names, no logos, absolutely no grid lines or squares, no medallion frames, no UI buttons, no ground or shadows below. Transparent background.
Order in the atlas:
TOP LEFT at x16.67% y25%, an electric arc ability, one huge jagged golden yellow lightning bolt crackling with vivid azure sparks and small electric branching arcs.
TOP CENTER at x50% y25%, a winter ability, a single ice-blue faceted snowflake crystal with six thick spiky branches, turquoise and cool blue core.
TOP RIGHT at x83.33% y25%, a faceted mint green crystal heater shield with an emerald diamond at center, elegant bright silver raised rim.
BOTTOM LEFT at x16.67% y75%, the comet dash ability, a single brilliant turquoise four-pointed star in motion with long streaming cyan flame trails extending to its upper right, very dynamic.
BOTTOM CENTER at x50% y75%, the vampiric pact ability, a large glossy ruby-red drop gem with a pair of small dark plum bat wings, two tiny white fangs.
BOTTOM RIGHT at x83.33% y75%, an explosive rose made of brilliant coral red and orange shards, gold sparks at its molten yellow core, four sharp petals bursting out diagonally in an X. Clearly a blossoming fiery crystal rose seen from the front. Only one emblem per cell. Consistent 2D pixel art style across the entire atlas.
```

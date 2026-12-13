import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { getLocale, setLocale } from '../src/i18n.js';
import { CHAPTERS, RIVALS, WORLDS, VOICE_LINES } from '../src/story/script.js';
import { story, storyArt, cast, title, chapter, afterFilm } from '../scripts/cinema/program.js';

test('the screening shows every authored chapter once, including all versions of Zero', () => {
  assert.equal(story.length, Object.keys(CHAPTERS).length);
  assert.deepEqual(new Set(story), new Set(Object.keys(CHAPTERS)));
  assert.deepEqual(story.slice(0,7), ['opening', ...WORLDS]);
  assert.deepEqual(story.slice(-4), ['duet','coffee','encore','third']);
  for (const id of story) {
    assert.ok(existsSync(new URL(`../src/assets/song/${storyArt(id)}.webp`,import.meta.url)), id);
    assert.ok(chapter(id));
    assert.ok(title(id));
  }
});

test('each cinematic choice leads to the right film and the endings stay distinct', () => {
  function untilChoice(id) {
    const path = [];
    while (CHAPTERS[id]) {
      assert.ok(!path.includes(id), `Unintended loop after ${id}`);
      path.push(id);
      id = afterFilm(id);
    }
    return [...path,id];
  }
  assert.deepEqual(untilChoice('opening'),['opening','ruins','forge','abyss','tune']);
  assert.deepEqual(untilChoice('garden'),['garden','storm','frost','gate']);
  assert.deepEqual(untilChoice('cycle'),['cycle',null]);
  assert.deepEqual(untilChoice('crossing'),['crossing','cadence','decision']);
  assert.deepEqual(untilChoice('quiet'),['quiet',null]);
  assert.deepEqual(untilChoice('duet'),['duet','coffee','bonus']);
  assert.deepEqual(untilChoice('encore'),['encore','third',null]);
});

test('every recording has a caption and a local file in both cinema languages', () => {
  const previous = getLocale();
  try {
    for (const language of ['pt','en']) {
      setLocale(language==='pt'?'pt-BR':'en');
      const actors = cast();
      const clips = actors.flatMap(a=>a.clips);
      assert.equal(actors.length,RIVALS.length);
      assert.equal(clips.length,60);
      assert.equal(new Set(clips.map(c=>c.id)).size,60);
      assert.equal(clips.filter(c=>c.exit).length,6);
      assert.equal(clips.filter(c=>!c.memory && !c.exit).length,18);
      const dialogue = story.flatMap(id=>CHAPTERS[id].cues.filter(c=>c.role!=null));
      const all = dialogue.concat(clips.filter(c=>c.memory).map(c=>c.memory));
      assert.deepEqual(new Set(all.map(c=>c.id)),new Set(VOICE_LINES.map(c=>c.id)));
      for (const clip of [...dialogue, ...clips]) {
        const file = clip.stage && !clip.memory ? 'voices' : 'song-voices';
        assert.ok(clip.line || clip[language],clip.id);
        assert.ok(existsSync(new URL(`../src/assets/${file}/${language}-${clip.id}.mp3`,import.meta.url)),clip.id);
      }
    }
  } finally {
    setLocale(previous);
  }
});

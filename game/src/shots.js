// RUNE FORGE — screenshot scenes behind ?shot=start|play|end&seed=N.
// Each scene plays the real rules forward from a fresh world, steered by the
// same best-word finder a player could use, so every frame is what a short
// game really looks like — and the same seed always gives the same frame.
import { findBestWord } from './world.js';

/**
 * Put `world` into the named scene and return the screen to draw.
 * start: the title screen. play: mid-battle after a few good forges.
 * end: the victory screen (the autopilot plays to win).
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    world.screen = 'title';
    return;
  }
  world.screen = 'play';
  if (name === 'play') {
    // Forge three strong words, then leave a word half-built for the frame.
    for (let round = 0; round < 3; round += 1) {
      const best = findBestWord(world.rack, world.monster.weakness);
      if (!best) break;
      playWord(world, best.word);
      if (world.screen !== 'play') break;
    }
    // Half-build the next word so the frame shows the word in progress.
    const next = findBestWord(world.rack, world.monster.weakness);
    if (next && world.screen === 'play') {
      const half = next.word.slice(0, Math.max(2, Math.floor(next.word.length / 2)));
      playWordPartial(world, half);
    }
    return;
  }
  // end: play to win, capping the turns so the scene always finishes.
  for (let turn = 0; turn < 60 && world.screen === 'play'; turn += 1) {
    world.clearWord();
    let best = findBestWord(world.rack, world.monster.weakness);
    if (!best) {
      // A dead rack: swap it for fresh runes and carry on.
      if (!world.redraw()) break;
      best = findBestWord(world.rack, world.monster.weakness);
      if (!best) break;
    }
    playWord(world, best.word);
  }
}

/** Forge a whole word by feeding its letters through the real input path. */
function playWord(world, word) {
  for (const ch of word) {
    const index = world.rack.findIndex((tile) => tile.letter === ch);
    if (index === -1) {
      // A letter went missing mid-word: put the tiles back, do not jam.
      world.clearWord();
      return;
    }
    world.useTile(index);
  }
  world.forge();
}

/** Build part of a word and leave it on the table (for the play frame). */
function playWordPartial(world, partial) {
  for (const ch of partial) {
    const index = world.rack.findIndex((tile) => tile.letter === ch);
    if (index === -1) return;
    world.useTile(index);
  }
}

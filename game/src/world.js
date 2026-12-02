// RUNE FORGE — the world: rack, monsters, turns, damage, score.
// Pure rules, no drawing and no input: render.js and shots.js read this.
import {
  CRITICAL_MULTIPLIER, ELEMENT_KEYS, LETTER_BAG, LETTER_POINTS, LENGTH_BONUS_5,
  LENGTH_BONUS_7, MIN_WORD, MONSTER_DEFEAT_BONUS, MONSTERS, PLAYER_MAX_HP,
  RACK_SIZE, VICTORY_HP_BONUS,
} from './config.js';
import { isWord, WORDS } from './words.js';
import { makeRng, pick } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';
export const SCREEN_WIN = 'win';

export const EVENT_NONE = 0;
export const EVENT_FORGED = 1;
export const EVENT_MONSTER_DOWN = 2;
export const EVENT_PLAYER_DOWN = 4;
export const EVENT_WIN = 8;

function drawTile(rng) {
  const letter = LETTER_BAG[Math.floor(rng() * LETTER_BAG.length)];
  return { letter, points: LETTER_POINTS[letter], element: pick(rng, ELEMENT_KEYS) };
}

/** The element of a word: the element most of its tiles carry (first tile breaks ties). */
export function wordElement(tiles) {
  const counts = { ember: 0, frost: 0, thorn: 0 };
  for (const tile of tiles) counts[tile.element] += 1;
  let best = tiles[0].element;
  for (const key of ELEMENT_KEYS) if (counts[key] > counts[best]) best = key;
  return best;
}

export function wordDamage(word, tiles) {
  let points = 0;
  for (const tile of tiles) points += tile.points;
  let bonus = 0;
  if (word.length >= 7) bonus = LENGTH_BONUS_7;
  else if (word.length >= 5) bonus = LENGTH_BONUS_5;
  return points + bonus;
}

/** Can the rack spell `word` (letter counts respected)? Returns the tiles, or null. */
export function spellWord(rack, word) {
  const pool = rack.slice();
  const tiles = [];
  for (const ch of word.toUpperCase()) {
    const at = pool.findIndex((tile) => tile.letter === ch);
    if (at === -1) return null;
    tiles.push(pool.splice(at, 1)[0]);
  }
  return tiles;
}

/**
 * The best word the rack can spell: most damage wins, longest breaks ties.
 * The autopilot (and a hint key) use it; the player is free to forge anything.
 */
export function findBestWord(rack, weakness) {
  let best = null;
  for (const word of WORDS) {
    if (word.length < MIN_WORD || word.length > rack.length) continue;
    const tiles = spellWord(rack, word);
    if (!tiles) continue;
    let damage = wordDamage(word, tiles);
    if (wordElement(tiles) === weakness) damage *= CRITICAL_MULTIPLIER;
    if (!best || damage > best.damage || (damage === best.damage && word.length > best.word.length)) {
      best = { word: word.toUpperCase(), tiles, damage };
    }
  }
  return best;
}

export class World {
  constructor(seed) {
    this.rng = makeRng(seed);
    this.screen = SCREEN_TITLE;
    this.reset();
  }

  reset() {
    this.monsterIndex = 0;
    this.playerHp = PLAYER_MAX_HP;
    this.score = 0;
    this.rack = [];
    this.word = [];
    this.feedback = '';
    this.feedbackKind = '';
    this.wordsForged = [];
    this.bestWord = '';
    this.bestDamage = 0;
    this.staggered = false;
    this.monster = this.spawnMonster();
    this.refillRack();
  }

  spawnMonster() {
    const def = MONSTERS[this.monsterIndex];
    return { ...def, hp: def.maxHp };
  }

  refillRack() {
    while (this.rack.length < RACK_SIZE) this.rack.push(drawTile(this.rng));
  }

  startGame() {
    this.reset();
    this.screen = SCREEN_PLAY;
  }

  /** Take a tile from the rack into the word being forged. */
  useTile(index) {
    if (this.screen !== SCREEN_PLAY || index < 0 || index >= this.rack.length) return false;
    if (this.word.length >= 8) return false;
    this.word.push(this.rack.splice(index, 1)[0]);
    return true;
  }

  /** Put the last word tile back on the rack. */
  unuseTile() {
    if (this.screen !== SCREEN_PLAY || this.word.length === 0) return false;
    this.rack.push(this.word.pop());
    return true;
  }

  /** Clear the word in progress back onto the rack. */
  clearWord() {
    while (this.word.length > 0) this.rack.push(this.word.pop());
  }

  /** Swap the whole rack for fresh runes; the monster gets a free strike. */
  redraw() {
    if (this.screen !== SCREEN_PLAY) return false;
    this.clearWord();
    this.rack = [];
    this.refillRack();
    this.playerHp = Math.max(0, this.playerHp - this.monster.attack);
    this.feedback = 'New runes drawn — the monster strikes while you fumble!';
    this.feedbackKind = 'bad';
    if (this.playerHp === 0) {
      this.screen = SCREEN_OVER;
      return false;
    }
    return true;
  }

  forge() {
    if (this.screen !== SCREEN_PLAY) return EVENT_NONE;
    const text = this.word.map((tile) => tile.letter).join('');
    if (text.length < MIN_WORD) {
      this.feedback = `Too short — forge ${MIN_WORD} letters or more.`;
      this.feedbackKind = 'bad';
      return EVENT_NONE;
    }
    if (!isWord(text)) {
      this.feedback = `"${text}" is not in the lexicon.`;
      this.feedbackKind = 'bad';
      return EVENT_NONE;
    }
    const element = wordElement(this.word);
    const critical = element === this.monster.weakness;
    let damage = wordDamage(text, this.word);
    if (critical) damage *= CRITICAL_MULTIPLIER;
    this.monster.hp = Math.max(0, this.monster.hp - damage);
    this.score += damage;
    this.wordsForged.push({ word: text, damage, critical });
    if (damage > this.bestDamage) {
      this.bestDamage = damage;
      this.bestWord = text;
    }
    const spent = this.word;
    this.word = [];
    this.refillRack();
    if (this.monster.hp === 0) {
      this.score += MONSTER_DEFEAT_BONUS;
      this.feedback = critical
        ? `CRITICAL! ${text} shatters ${this.monster.name} for ${damage}!`
        : `${text} fells ${this.monster.name} for ${damage}!`;
      this.feedbackKind = 'good';
      this.staggered = true;
      if (this.monsterIndex + 1 >= MONSTERS.length) {
        this.score += this.playerHp * VICTORY_HP_BONUS;
        this.screen = SCREEN_WIN;
        return EVENT_WIN;
      }
      this.monsterIndex += 1;
      this.monster = this.spawnMonster();
      this.staggered = false;
      return EVENT_MONSTER_DOWN;
    }
    this.feedback = critical
      ? `CRITICAL! ${text} burns ${this.monster.name} for ${damage}!`
      : `${text} hits ${this.monster.name} for ${damage}.`;
    this.feedbackKind = critical ? 'crit' : 'good';
    // The monster strikes back, unless the critical hit staggered it.
    if (critical) {
      this.staggered = true;
    } else {
      this.staggered = false;
      this.playerHp = Math.max(0, this.playerHp - this.monster.attack);
      if (this.playerHp === 0) {
        this.screen = SCREEN_OVER;
        return EVENT_PLAYER_DOWN;
      }
    }
    return EVENT_FORGED;
  }
}

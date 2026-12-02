// RUNE FORGE — configuration: canvas, colours, timing, scoring, monsters.
// One job: every number the game tunes lives here, so balancing is one file.
export const VIEW = { width: 1280, height: 800 };

export const COLOURS = {
  bg: '#17120c',
  bgTop: '#241a10',
  panel: '#f3e6c8',
  panelEdge: '#8a6d3b',
  ink: '#2b2118',
  inkSoft: '#6b5636',
  gold: '#e8b23a',
  goldDark: '#9a7414',
  red: '#d84a35',
  green: '#4d9e4d',
  blue: '#4d8fd1',
};

export const ELEMENTS = {
  ember: { name: 'Ember', colour: '#d84a35', dark: '#8f2a1c' },
  frost: { name: 'Frost', colour: '#4d8fd1', dark: '#2a5a8f' },
  thorn: { name: 'Thorn', colour: '#4d9e4d', dark: '#2a6b2a' },
};
export const ELEMENT_KEYS = ['ember', 'frost', 'thorn'];

// Letter points, Scrabble-style: rare letters hit harder.
export const LETTER_POINTS = {
  A: 1, B: 3, C: 3, D: 2, E: 1, F: 4, G: 2, H: 4, I: 1, J: 8, K: 5, L: 1, M: 3,
  N: 1, O: 1, P: 3, Q: 10, R: 1, S: 1, T: 1, U: 1, V: 4, W: 4, X: 8, Y: 4, Z: 10,
};

// How often each letter shows up on a fresh tile (rough English frequency).
export const LETTER_BAG =
  'AAAAAAAAABBCCDDDDEEEEEEEEEEEEFFGGGHHIIIIIIIIIJKLLLLMMNNNNNNOOOOOOOOPPQRRRRRRSSSSTTTTTTUUUUVVWWXYYZ';

export const RACK_SIZE = 7;
export const MIN_WORD = 3;
export const PLAYER_MAX_HP = 40;
export const LENGTH_BONUS_5 = 10;
export const LENGTH_BONUS_7 = 25;
export const CRITICAL_MULTIPLIER = 2;

// The three monsters, in order. weakness is the element that crits them.
export const MONSTERS = [
  { name: 'Mossback', title: 'the Overgrown', maxHp: 40, attack: 2, weakness: 'ember', body: '#5d8a3c', belly: '#8fb45a', horn: '#3c5a24' },
  { name: 'Frostbite', title: 'the Shivering', maxHp: 60, attack: 3, weakness: 'thorn', body: '#5a8fd1', belly: '#9cc3e8', horn: '#2a5a8f' },
  { name: 'Embermaw', title: 'the Burning', maxHp: 90, attack: 4, weakness: 'frost', body: '#c65a35', belly: '#e89a6a', horn: '#7a2a14' },
];

export const MONSTER_DEFEAT_BONUS = 50;
export const VICTORY_HP_BONUS = 2;

export const SHOT_SEED = 1;

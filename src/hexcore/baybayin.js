/*
 * Tagalog written in Baybayin, for the rings. Words stay in the Latin alphabet
 * here so they can be read and changed. R is written with the DA letter, as is
 * traditional, and final consonants carry the cross (krus-kudlit). "ng" on its
 * own is spelled the way it is said: nang.
 */
export const RING_WORDS = {
  // "Creation of the mind, work of the hand."
  core: ['likha nang isip', 'gawa nang kamay'],
  // One per job, newest first, in the order of JOBS.
  gates: [
    ['husay'], // excellence
    ['tiyaga'], // perseverance
    ['lumikha'], // to create
    ['aral'], // study, lesson
    ['sipag'], // diligence
  ],
  // Development, infrastructure, data, AI: creating, foundation, knowledge, intelligence.
  dial: ['paglikha', 'saligan', 'kaalaman', 'talino'],
};

export const BAYBAYIN_FONT = '"Noto Sans Tagalog"';

const BASE = {
  k: 'ᜃ', g: 'ᜄ', ng: 'ᜅ', t: 'ᜆ', d: 'ᜇ', r: 'ᜇ', n: 'ᜈ', p: 'ᜉ',
  b: 'ᜊ', m: 'ᜋ', y: 'ᜌ', l: 'ᜎ', w: 'ᜏ', s: 'ᜐ', h: 'ᜑ',
};
const VOWEL = { a: 'ᜀ', i: 'ᜁ', e: 'ᜁ', o: 'ᜂ', u: 'ᜂ' };
const MARK = { a: '', i: '\u1712', e: '\u1712', o: '\u1713', u: '\u1713' };
const CROSS = '\u1714';

// One entry per written character, marks included.
export function toBaybayin(word) {
  return [...word.matchAll(/(ng|[bdghklmnprstwy])([aeiou])?|[aeiou]/g)].map(([whole, consonant, vowel]) =>
    consonant ? BASE[consonant] + (vowel ? MARK[vowel] : CROSS) : VOWEL[whole],
  );
}

// The rings are painted once, so the font has to be there first. A slow or
// failed download should not hold the scene back for long.
export function loadBaybayin() {
  return Promise.race([
    document.fonts.load(`64px ${BAYBAYIN_FONT}`, 'ᜀ').catch(() => {}),
    new Promise((resolve) => setTimeout(resolve, 2500)),
  ]);
}

// The lagoon's fish: twelve original species, each with its own silhouette
// shape, colours, weight range, value, home water and fighting temper.
// spots: [reed shallows, lantern channel, moonken deep] affinity 0..3.
// clock: 0 = feeds at first dusk, 1 = hunts deep into the night.
// fight: steady | dasher | diver | surger — how it behaves on the line.
export const SPECIES = [
  { id: 'minnow', name: 'Silver Minnow', tier: 'Common', shape: 'slim', kg: [0.1, 0.5], coinsPerKg: 14,
    body: '#c8d6dd', belly: '#eef4f6', fin: '#8fb3c4', accent: '#5f87a0', spots: [3, 2, 0], clock: 0.15, zone: 0, fight: 'steady', strength: 0.35, blurb: 'A flicker of tin in the reeds.' },
  { id: 'perch', name: 'Reed Perch', tier: 'Common', shape: 'deep', kg: [0.3, 1.1], coinsPerKg: 18,
    body: '#7fa653', belly: '#e6e3b8', fin: '#d98e4a', accent: '#476b33', spots: [3, 1, 0], clock: 0.25, zone: 0, fight: 'steady', strength: 0.5, blurb: 'Striped, spiny, always hungry.' },
  { id: 'tetra', name: 'Moonfin Tetra', tier: 'Common', shape: 'slim', kg: [0.2, 0.7], coinsPerKg: 26,
    body: '#5fb8c9', belly: '#dff6f2', fin: '#f2c14e', accent: '#2b6f8e', spots: [2, 3, 1], clock: 0.55, zone: 1, fight: 'dasher', strength: 0.55, blurb: 'Its fins catch the moon like coins.' },
  { id: 'snapper', name: 'Coral Snapper', tier: 'Uncommon', shape: 'deep', kg: [0.8, 2.6], coinsPerKg: 30,
    body: '#e2705c', belly: '#f7d9c4', fin: '#b8432f', accent: '#8e2f22', spots: [1, 3, 1], clock: 0.35, zone: 1, fight: 'surger', strength: 0.85, blurb: 'Rose-red and rude about hooks.' },
  { id: 'koi', name: 'Ember Koi', tier: 'Uncommon', shape: 'round', kg: [1.2, 3.8], coinsPerKg: 34,
    body: '#f08a3c', belly: '#fbe3c2', fin: '#d95f2e', accent: '#a63d1c', spots: [2, 3, 1], clock: 0.3, zone: 1, fight: 'surger', strength: 1.0, blurb: 'A coal that learned to swim.' },
  { id: 'catfish', name: 'Dusk Catfish', tier: 'Uncommon', shape: 'cat', kg: [1.5, 4.5], coinsPerKg: 28,
    body: '#5d5a7a', belly: '#b9b4cc', fin: '#403d59', accent: '#2e2b45', spots: [2, 2, 2], clock: 0.7, zone: 1, fight: 'steady', strength: 1.15, blurb: 'Whiskers first, questions later.' },
  { id: 'eel', name: 'Lantern Eel', tier: 'Rare', shape: 'eel', kg: [0.9, 3.2], coinsPerKg: 48,
    body: '#3f7d6b', belly: '#cfe8c9', fin: '#2b5a4c', accent: '#ffd97a', spots: [0, 2, 3], clock: 0.85, zone: 2, fight: 'dasher', strength: 1.25, blurb: 'It glows faintly, like it swallowed a firefly.' },
  { id: 'arowana', name: 'Aurora Arowana', tier: 'Rare', shape: 'long', kg: [1.8, 5.5], coinsPerKg: 55,
    body: '#7ac7a3', belly: '#eaf7dc', fin: '#e58bb1', accent: '#3f8f74', spots: [0, 2, 3], clock: 0.6, zone: 2, fight: 'dasher', strength: 1.45, blurb: 'Green-gold scales, pink river-light fins.' },
  { id: 'sturgeon', name: 'Glass Sturgeon', tier: 'Rare', shape: 'long', kg: [3.0, 8.0], coinsPerKg: 52,
    body: '#9db8c6', belly: '#e8f1f4', fin: '#6d8fa3', accent: '#47697f', spots: [0, 1, 3], clock: 0.75, zone: 2, fight: 'diver', strength: 1.7, blurb: 'Armoured in river glass, patient as stone.' },
  { id: 'moth', name: 'Velvet Mothfish', tier: 'Epic', shape: 'deep', kg: [2.2, 6.0], coinsPerKg: 80,
    body: '#8e6bb8', belly: '#e3d4f5', fin: '#5d4390', accent: '#ffd97a', spots: [0, 2, 3], clock: 0.95, zone: 2, fight: 'diver', strength: 1.9, blurb: 'Wings like dusk, eyes like lamps.' },
  { id: 'serpent', name: 'Cinder Serpent', tier: 'Epic', shape: 'eel', kg: [4.0, 10.0], coinsPerKg: 95,
    body: '#a03d33', belly: '#f0c39a', fin: '#6e241d', accent: '#ffb347', spots: [0, 1, 3], clock: 0.9, zone: 2, fight: 'surger', strength: 2.3, blurb: 'The deep channel keeps one, and it is not friendly.' },
  { id: 'lanternback', name: 'Old Lanternback', tier: 'Legendary', shape: 'round', kg: [7.0, 14.0], coinsPerKg: 160,
    body: '#c98f2e', belly: '#fbe9bd', fin: '#8a5a1d', accent: '#fff3b0', spots: [0, 2, 3], clock: 1.0, zone: 2, fight: 'surger', strength: 2.9, blurb: 'Said to carry the first lantern ever lit on this water.' },
];
export const speciesById = (id) => SPECIES.find((s) => s.id === id);
export const TIER_RANK = { Common: 0, Uncommon: 1, Rare: 2, Epic: 3, Legendary: 4 };
export const TIER_COLOR = { Common: '#b9c9c2', Uncommon: '#8fd18b', Rare: '#6fc3df', Epic: '#c39be8', Legendary: '#ffd97a' };

// Three places to row to. depth tints the water; bite scales the wait.
export const SPOTS = [
  { id: 'reeds', name: 'Reed Shallows', key: '1', bite: 1.25, depth: 0.25, note: 'Small fish, fast bites, safe water.' },
  { id: 'channel', name: 'Lantern Channel', key: '2', bite: 1.0, depth: 0.55, note: 'The glow ring draws a mixed crowd.' },
  { id: 'deep', name: 'Moonken Deep', key: '3', bite: 0.8, depth: 0.9, note: 'Slow, dark, and something big below.' },
];

// Five gear tracks, three upgrades each. Prices in coins, effect text shown
// in the shop; the numbers themselves live in gearEffects().
export const GEAR = [
  { id: 'rod', name: 'Bamboo Rod', icon: 'rod', prices: [60, 140, 280],
    levels: ['Willow switch', 'Split bamboo', 'Carbon reed', 'Lanternwood master'],
    effect: 'Longer cast, gentler tension rise' },
  { id: 'line', name: 'Braided Line', icon: 'line', prices: [50, 120, 240],
    levels: ['Twine', 'Waxed braid', 'Silk-core braid', 'Moonspun line'],
    effect: 'Holds longer in the red before snapping' },
  { id: 'lure', name: 'Glow Lure', icon: 'lure', prices: [45, 110, 220],
    levels: ['Bare hook', 'Firefly bead', 'Ember lure', 'Lantern lure'],
    effect: 'Fish find the bait sooner, rarer ones notice' },
  { id: 'creel', name: 'Creel Basket', icon: 'creel', prices: [40, 100, 200],
    levels: ['Small creel', 'Woven creel', 'Deep creel', 'Harbour creel'],
    effect: 'Carry more fish before you must sell' },
  { id: 'oil', name: 'Lantern Oil', icon: 'oil', prices: [55, 130, 260],
    levels: ['Half flask', 'Full flask', 'Amber oil', 'Everbright oil'],
    effect: 'A longer dusk before the lantern dies' },
];

// Derived numbers for the gear the player owns (levels: {rod:0..3, ...}).
export function gearEffects(levels) {
  return {
    castReach: 760 + levels.rod * 90,
    tensionRise: 1 - levels.rod * 0.13,
    snapGrace: 0.65 + levels.line * 0.45,
    biteRate: 1 + levels.lure * 0.3,
    rarePull: 1 + levels.lure * 0.45,
    creelCap: 6 + levels.creel * 4,
    daySeconds: 360 + levels.oil * 45,
  };
}
export const freshGear = () => ({ rod: 0, line: 0, lure: 0, creel: 0, oil: 0 });

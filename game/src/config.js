// Canting & Cloth — The Indigo Ascent. Shared constants and palette.
// A batik atelier at night: deep indigo cloth, molten wax gold, madder red.
export const W = 1280;
export const H = 720;

export const PAL = {
  ink: "#0b1026",        // deepest indigo night
  cloth: "#16204a",      // dyed cloth
  cloth2: "#1f2c63",     // lighter dye bath
  indigo: "#2e4a9e",
  sky: "#7fa8e0",
  pale: "#dfe8ff",
  cream: "#f6ecd7",      // undyed cotton
  gold: "#e8b64c",       // molten wax gold
  goldHi: "#ffd97a",
  madder: "#c94f4f",     // madder red dye
  madderHi: "#ff7a6b",
  teal: "#3fae9c",
  leaf: "#7fbf5a",
  violet: "#9a6fd6",
  shadow: "rgba(4,6,18,0.55)",
};

export const RUN = {
  maxHp: 72,
  startGold: 99,
  energyPerTurn: 3,
  handSize: 5,
  floors: 9,             // 8 cloth rows + the boss vat
  potionSlots: 3,
};

export const RARITY = {
  starter: { name: "Starter", color: "#9db4dd", weight: 0 },
  common: { name: "Common", color: "#dfe8ff", weight: 62 },
  uncommon: { name: "Uncommon", color: "#7fd0e8", weight: 30 },
  rare: { name: "Rare", color: "#ffd97a", weight: 8 },
};

export const CARD_TYPE = {
  attack: { name: "Attack", color: "#c94f4f" },
  skill: { name: "Skill", color: "#2e4a9e" },
  power: { name: "Power", color: "#9a6fd6" },
};

export const NODE = {
  battle: { name: "Dye Vat", icon: "sword", color: "#7fa8e0" },
  elite: { name: "Elite Weaver", icon: "horns", color: "#ff7a6b" },
  rest: { name: "Drying Rack", icon: "moon", color: "#7fbf5a" },
  shop: { name: "Pigment Stall", icon: "coin", color: "#ffd97a" },
  event: { name: "Old Pattern", icon: "scroll", color: "#9a6fd6" },
  boss: { name: "The Deep Vat", icon: "crown", color: "#c94f4f" },
};

export const STATUS = {
  vulnerable: { name: "Vulnerable", short: "VUL", color: "#ff9d5c", desc: "Takes 50% more attack damage." },
  weak: { name: "Weak", short: "WEAK", color: "#9db4dd", desc: "Deals 25% less attack damage." },
  poison: { name: "Poison", short: "PSN", color: "#7fbf5a", desc: "Loses HP equal to Poison at turn start, then Poison -1." },
  strength: { name: "Strength", short: "STR", color: "#ff7a6b", desc: "Attacks deal +1 damage per Strength." },
  dexterity: { name: "Dexterity", short: "DEX", color: "#3fae9c", desc: "Gain +1 Block per Dexterity from cards." },
  ritual: { name: "Ritual", short: "RIT", color: "#9a6fd6", desc: "Gains Strength every turn." },
  thorns: { name: "Thorns", short: "THN", color: "#e8b64c", desc: "Attackers take damage back." },
};

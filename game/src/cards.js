// Card, relic and potion definitions for Canting & Cloth.
// Every name is original to this game: batik tools, dyes, motifs and cloth lore.
// A card instance is { id, up } — `up` marks the upgraded (+) version.
import { RARITY } from "./config.js";

// fx fields understood by combat.js:
// dmg, hits, block, draw, energy, vuln, weak, poison, str, dex, heal,
// thorns, all (hits every enemy), exhaust (this card exhausts), retain,
// gold, clearDebuff, doublePoison, dmgPerCard (damage per card in hand)
export const CARDS = {
  canting_strike: { name: "Canting Strike", type: "attack", rarity: "starter", cost: 1, art: "canting", fx: { dmg: 6 }, up: { dmg: 9 } },
  wax_guard: { name: "Wax Guard", type: "skill", rarity: "starter", cost: 1, art: "wax", fx: { block: 5 }, up: { block: 8 } },
  indigo_bolt: { name: "Indigo Bolt", type: "attack", rarity: "common", cost: 1, art: "bolt", fx: { dmg: 8 }, up: { dmg: 11 } },
  parang_slash: { name: "Parang Slash", type: "attack", rarity: "common", cost: 1, art: "parang", fx: { dmg: 7, vuln: 1 }, up: { dmg: 9, vuln: 2 } },
  twin_needles: { name: "Twin Needles", type: "attack", rarity: "common", cost: 1, art: "needles", fx: { dmg: 4, hits: 2 }, up: { dmg: 5, hits: 2 } },
  dye_splash: { name: "Dye Splash", type: "attack", rarity: "common", cost: 1, art: "splash", fx: { dmg: 5, all: true, weak: 1 }, up: { dmg: 7, all: true, weak: 1 } },
  madder_stain: { name: "Madder Stain", type: "attack", rarity: "common", cost: 1, art: "stain", fx: { poison: 4 }, up: { poison: 6 } },
  cloth_wrap: { name: "Cloth Wrap", type: "skill", rarity: "common", cost: 1, art: "wrap", fx: { block: 8 }, up: { block: 11 } },
  steam_press: { name: "Steam Press", type: "skill", rarity: "common", cost: 1, art: "steam", fx: { block: 6, draw: 1 }, up: { block: 9, draw: 1 } },
  rinse_cycle: { name: "Rinse Cycle", type: "skill", rarity: "common", cost: 0, art: "rinse", fx: { draw: 2, exhaust: true }, up: { draw: 3, exhaust: true } },
  hot_wax: { name: "Hot Wax", type: "attack", rarity: "common", cost: 2, art: "hotwax", fx: { dmg: 13 }, up: { dmg: 17 } },
  thread_pull: { name: "Thread Pull", type: "attack", rarity: "common", cost: 0, art: "thread", fx: { dmg: 4, draw: 1 }, up: { dmg: 6, draw: 1 } },
  kawung_circle: { name: "Kawung Circle", type: "skill", rarity: "uncommon", cost: 1, art: "kawung", fx: { block: 7, dex: 1 }, up: { block: 10, dex: 1 } },
  deep_vat: { name: "Deep Vat", type: "power", rarity: "uncommon", cost: 1, art: "vat", fx: { str: 2 }, up: { str: 3 } },
  mendung_cloud: { name: "Mendung Cloud", type: "skill", rarity: "uncommon", cost: 2, art: "cloud", fx: { block: 14, weak: 1, all: true }, up: { block: 18, weak: 2, all: true } },
  soga_venom: { name: "Soga Venom", type: "attack", rarity: "uncommon", cost: 1, art: "venom", fx: { dmg: 5, poison: 3 }, up: { dmg: 7, poison: 4 } },
  loom_rhythm: { name: "Loom Rhythm", type: "skill", rarity: "uncommon", cost: 0, art: "loom", fx: { energy: 1, exhaust: true }, up: { energy: 1, draw: 1, exhaust: true } },
  truntum_stars: { name: "Truntum Stars", type: "attack", rarity: "uncommon", cost: 1, art: "stars", fx: { dmg: 3, hits: 3 }, up: { dmg: 4, hits: 3 } },
  iron_mordant: { name: "Iron Mordant", type: "skill", rarity: "uncommon", cost: 1, art: "mordant", fx: { thorns: 4, block: 4 }, up: { thorns: 6, block: 6 } },
  pattern_read: { name: "Read the Pattern", type: "skill", rarity: "uncommon", cost: 1, art: "pattern", fx: { draw: 3 }, up: { draw: 3, cost: 0 } },
  ceplok_burst: { name: "Ceplok Burst", type: "attack", rarity: "uncommon", cost: 2, art: "ceplok", fx: { dmg: 9, all: true }, up: { dmg: 12, all: true } },
  second_dip: { name: "Second Dip", type: "skill", rarity: "uncommon", cost: 1, art: "dip", fx: { doublePoison: true }, up: { doublePoison: true, draw: 1 } },
  golden_canting: { name: "Golden Canting", type: "attack", rarity: "rare", cost: 2, art: "goldcanting", fx: { dmg: 10, gold: 12 }, up: { dmg: 14, gold: 18 } },
  megamendung: { name: "Mega Mendung", type: "attack", rarity: "rare", cost: 3, art: "mega", fx: { dmg: 22, all: true, vuln: 2 }, up: { dmg: 28, all: true, vuln: 3 } },
  master_weaver: { name: "Master Weaver", type: "power", rarity: "rare", cost: 2, art: "master", fx: { str: 2, dex: 2 }, up: { str: 3, dex: 3 } },
  dawn_rinse: { name: "Dawn Rinse", type: "skill", rarity: "rare", cost: 1, art: "dawn", fx: { heal: 6, clearDebuff: true, exhaust: true }, up: { heal: 10, clearDebuff: true, exhaust: true } },
  endless_cloth: { name: "Endless Cloth", type: "attack", rarity: "rare", cost: 1, art: "endless", fx: { dmgPerCard: 3 }, up: { dmgPerCard: 4 } },
  wax_resist: { name: "Wax Resist", type: "skill", rarity: "rare", cost: 2, art: "resist", fx: { block: 20, retain: true }, up: { block: 26, retain: true } },
};

export const RELICS = {
  brass_canting: { name: "Brass Canting", icon: "canting", desc: "Start each combat with 1 extra Energy on turn 1." },
  indigo_seed: { name: "Indigo Seed", icon: "seed", desc: "Heal 6 HP after every battle." },
  wax_tablet: { name: "Wax Tablet", icon: "tablet", desc: "Start each combat with 8 Block." },
  soga_root: { name: "Soga Root", icon: "root", desc: "Enemies start combat with 2 Poison." },
  golden_thread: { name: "Golden Thread", icon: "thread", desc: "Gain 25% more gold from battles." },
  loom_shuttle: { name: "Loom Shuttle", icon: "shuttle", desc: "Draw 1 extra card on turn 1." },
  madder_heart: { name: "Madder Heart", icon: "heart", desc: "+12 Max HP. Heal 12 now." },
  mirror_cloth: { name: "Mirror Cloth", icon: "mirror", desc: "Start each combat with 2 Thorns." },
  star_chart: { name: "Truntum Chart", icon: "stars", desc: "Card rewards offer 4 choices instead of 3." },
  vat_lid: { name: "Vat Lid", icon: "lid", desc: "Take 1 less damage from every enemy hit." },
};

export const POTIONS = {
  vigor: { name: "Vigor Draught", icon: "flask", color: "#ff7a6b", desc: "Gain 2 Energy." },
  ward: { name: "Ward Draught", icon: "flask", color: "#7fa8e0", desc: "Gain 12 Block." },
  venom: { name: "Venom Draught", icon: "flask", color: "#7fbf5a", desc: "Apply 8 Poison to an enemy." },
  tonic: { name: "Cloth Tonic", icon: "flask", color: "#ffd97a", desc: "Heal 10 HP." },
};

export function cardDef(inst) { return CARDS[inst.id]; }
export function cardFx(inst) {
  const d = CARDS[inst.id];
  return inst.up ? { ...d.fx, ...d.up } : { ...d.fx };
}
export function cardCost(inst) {
  const d = CARDS[inst.id];
  const fx = cardFx(inst);
  return fx.cost !== undefined ? fx.cost : d.cost;
}
export function cardName(inst) {
  return CARDS[inst.id].name + (inst.up ? "+" : "");
}

export function describeCard(inst) {
  const fx = cardFx(inst);
  const parts = [];
  if (fx.dmgPerCard) parts.push(`Deal ${fx.dmgPerCard} damage for each card in your hand.`);
  if (fx.dmg) {
    const hits = fx.hits || 1;
    parts.push(`Deal ${fx.dmg}${hits > 1 ? "×" + hits : ""} damage${fx.all ? " to ALL enemies" : ""}.`);
  }
  if (fx.block) parts.push(`Gain ${fx.block} Block.`);
  if (fx.poison) parts.push(`Apply ${fx.poison} Poison${fx.all ? " to ALL" : ""}.`);
  if (fx.doublePoison) parts.push("Double an enemy's Poison.");
  if (fx.vuln) parts.push(`Apply ${fx.vuln} Vulnerable${fx.all ? " to ALL" : ""}.`);
  if (fx.weak) parts.push(`Apply ${fx.weak} Weak${fx.all ? " to ALL" : ""}.`);
  if (fx.str) parts.push(`Gain ${fx.str} Strength.`);
  if (fx.dex) parts.push(`Gain ${fx.dex} Dexterity.`);
  if (fx.thorns) parts.push(`Gain ${fx.thorns} Thorns.`);
  if (fx.heal) parts.push(`Heal ${fx.heal} HP.`);
  if (fx.clearDebuff) parts.push("Remove your Weak and Vulnerable.");
  if (fx.energy) parts.push(`Gain ${fx.energy} Energy.`);
  if (fx.draw) parts.push(`Draw ${fx.draw} card${fx.draw > 1 ? "s" : ""}.`);
  if (fx.gold) parts.push(`Gain ${fx.gold} gold.`);
  if (fx.retain) parts.push("Retain.");
  if (fx.exhaust) parts.push("Exhaust.");
  return parts.join(" ");
}

export function starterDeck() {
  const deck = [];
  for (let i = 0; i < 5; i++) deck.push({ id: "canting_strike", up: false });
  for (let i = 0; i < 4; i++) deck.push({ id: "wax_guard", up: false });
  deck.push({ id: "parang_slash", up: false });
  deck.push({ id: "madder_stain", up: false });
  return deck;
}

export function rollCardRewards(rng, count, eliteBonus) {
  const pool = Object.keys(CARDS).filter((id) => CARDS[id].rarity !== "starter");
  const out = [];
  let guard = 0;
  while (out.length < count && guard++ < 200) {
    const id = rng.weighted(pool, (cid) => {
      const r = CARDS[cid].rarity;
      return RARITY[r].weight * (eliteBonus && r === "rare" ? 2.2 : 1);
    });
    if (!out.includes(id)) out.push(id);
  }
  return out.map((id) => ({ id, up: false }));
}

export function rollRelic(rng, owned) {
  const pool = Object.keys(RELICS).filter((id) => !owned.includes(id));
  return pool.length ? rng.pick(pool) : null;
}
export function rollPotion(rng) { return rng.pick(Object.keys(POTIONS)); }

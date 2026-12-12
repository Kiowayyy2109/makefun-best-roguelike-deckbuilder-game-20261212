// Combat rules: turn-based card battles against the creatures of the dye house.
// Pure logic, no DOM — the playtest imports this file directly in Node.
import { RUN } from "./config.js";
import { cardFx, cardCost, cardDef } from "./cards.js";

// move: { kind: attack|defend|buff|debuff|summon-less special, dmg, hits, block, str, weak, vuln, poison, label }
export const ENEMIES = {
  dye_imp: { name: "Dye Imp", hp: [24, 30], art: "imp", hue: "#7fa8e0", moves: [
    { kind: "attack", dmg: 6, label: "Splash" }, { kind: "attack", dmg: 4, hits: 2, label: "Double Splash" },
    { kind: "debuff", weak: 1, label: "Stain" }] },
  wax_moth: { name: "Wax Moth", hp: [20, 26], art: "moth", hue: "#e8b64c", moves: [
    { kind: "attack", dmg: 5, label: "Wing Dust" }, { kind: "defend", block: 7, label: "Wax Coat" },
    { kind: "attack", dmg: 8, label: "Hot Wing" }] },
  loom_spider: { name: "Loom Spider", hp: [28, 34], art: "spider", hue: "#9a6fd6", moves: [
    { kind: "attack", dmg: 7, label: "Thread Bite" }, { kind: "debuff", vuln: 1, label: "Tangle" },
    { kind: "attack", dmg: 4, hits: 2, label: "Warp Strike" }] },
  kiln_golem: { name: "Kiln Golem", hp: [38, 46], art: "golem", hue: "#c94f4f", moves: [
    { kind: "attack", dmg: 10, label: "Kiln Fist" }, { kind: "defend", block: 10, label: "Firebrick" },
    { kind: "buff", str: 2, label: "Stoke" }] },
  river_serpent: { name: "River Serpent", hp: [32, 40], art: "serpent", hue: "#3fae9c", moves: [
    { kind: "attack", dmg: 8, label: "Current Coil" }, { kind: "debuff", poison: 3, label: "Brackish Spit" },
    { kind: "attack", dmg: 5, hits: 2, label: "Twin Currents" }] },
  mask_dancer: { name: "Mask Dancer", hp: [30, 36], art: "mask", hue: "#ff9d5c", moves: [
    { kind: "attack", dmg: 7, label: "Gamelan Step" }, { kind: "buff", str: 2, label: "Tempo Up" },
    { kind: "attack", dmg: 11, label: "Final Pose" }] },
  thorn_ape: { name: "Thorn Ape", hp: [36, 44], art: "ape", hue: "#7fbf5a", moves: [
    { kind: "attack", dmg: 9, label: "Thorn Slam" }, { kind: "attack", dmg: 5, hits: 2, label: "Canopy Rush" },
    { kind: "defend", block: 8, str: 1, label: "Bark Skin" }] },
  ash_revenant: { name: "Ash Revenant", hp: [34, 42], art: "revenant", hue: "#9db4dd", moves: [
    { kind: "attack", dmg: 9, label: "Ash Grasp" }, { kind: "debuff", weak: 2, label: "Cold Hearth" },
    { kind: "attack", dmg: 13, label: "Ember Wail" }] },
  tide_wraith: { name: "Tide Wraith", hp: [30, 38], art: "wraith", hue: "#7fd0e8", moves: [
    { kind: "attack", dmg: 6, hits: 2, label: "Undertow" }, { kind: "debuff", vuln: 2, label: "Salt Rot" },
    { kind: "defend", block: 12, label: "Foam Veil" }] },
  parang_warlord: { name: "Parang Warlord", hp: [78, 86], art: "warlord", hue: "#ff7a6b", elite: true, moves: [
    { kind: "attack", dmg: 12, label: "Parang Arc" }, { kind: "attack", dmg: 6, hits: 3, label: "Flame Tongues" },
    { kind: "buff", str: 3, label: "War Pattern" }, { kind: "attack", dmg: 16, label: "Execution Cut" }] },
  kawung_colossus: { name: "Kawung Colossus", hp: [92, 102], art: "colossus", hue: "#e8b64c", elite: true, moves: [
    { kind: "attack", dmg: 14, label: "Palm Slam" }, { kind: "defend", block: 16, label: "Seed Shell" },
    { kind: "debuff", weak: 2, vuln: 1, label: "Pollen Haze" }, { kind: "attack", dmg: 8, hits: 2, label: "Twin Palms" }] },
  nila: { name: "Nila, Mother of the Deep Vat", hp: [132, 132], art: "nila", hue: "#2e4a9e", boss: true, moves: [
    { kind: "attack", dmg: 13, label: "Indigo Wave" }, { kind: "debuff", weak: 2, poison: 2, label: "Bitter Dye" },
    { kind: "attack", dmg: 7, hits: 3, label: "Three Dips" }, { kind: "buff", str: 3, block: 14, label: "Deepen the Vat" },
    { kind: "attack", dmg: 18, label: "The Unfinished Cloth" }] },
};

export const ENCOUNTERS = {
  battle: [["dye_imp", "wax_moth"], ["loom_spider"], ["dye_imp", "dye_imp"], ["wax_moth", "wax_moth"],
    ["river_serpent"], ["mask_dancer", "dye_imp"], ["kiln_golem"], ["thorn_ape"],
    ["ash_revenant", "wax_moth"], ["tide_wraith", "loom_spider"], ["mask_dancer"], ["river_serpent", "dye_imp"]],
  elite: [["parang_warlord"], ["kawung_colossus"]],
  boss: [["nila"]],
};

function freshStatus() {
  return { vulnerable: 0, weak: 0, poison: 0, strength: 0, dexterity: 0, ritual: 0, thorns: 0 };
}

export function makeEnemy(rng, id, floorScale) {
  const def = ENEMIES[id];
  const hp = rng.range(def.hp[0], def.hp[1]) + Math.floor((floorScale || 0) * 1.5);
  return { id, def, hp, maxHp: hp, block: 0, status: freshStatus(), intent: null, lastMove: -1, flash: 0, dead: false };
}

export function newCombat(rng, run, kind, floor) {
  const table = ENCOUNTERS[kind] || ENCOUNTERS.battle;
  const group = rng.pick(table);
  const c = {
    kind, turn: 0, energy: 0, maxEnergy: RUN.energyPerTurn,
    enemies: group.map((id) => makeEnemy(rng, id, kind === "battle" ? floor : 0)),
    draw: rng.shuffle(run.deck.map((card) => ({ ...card }))),
    hand: [], discard: [], exhaust: [],
    playerBlock: 0, pstatus: freshStatus(), over: false, won: false, log: [],
  };
  if (run.relics.includes("wax_tablet")) c.playerBlock += 8;
  if (run.relics.includes("mirror_cloth")) c.pstatus.thorns += 2;
  if (run.relics.includes("soga_root")) for (const e of c.enemies) e.status.poison += 2;
  startPlayerTurn(rng, run, c, true);
  return c;
}

export function drawCards(rng, c, n) {
  let drawn = 0;
  while (drawn < n) {
    if (c.draw.length === 0) {
      if (c.discard.length === 0) break;
      c.draw = rng.shuffle(c.discard);
      c.discard = [];
    }
    c.hand.push(c.draw.pop());
    drawn++;
  }
  return drawn;
}

export function startPlayerTurn(rng, run, c, first) {
  c.turn++;
  c.playerBlock = first ? c.playerBlock : 0;
  c.energy = c.maxEnergy + (first && run.relics.includes("brass_canting") ? 1 : 0);
  // poison ticks on enemies at the start of the player's turn
  for (const e of c.enemies) tickPoison(e);
  const drawN = RUN.handSize + (first && run.relics.includes("loom_shuttle") ? 1 : 0);
  drawCards(rng, c, drawN);
  for (const e of c.enemies) if (!e.dead) rollIntent(rng, e);
  checkEnd(run, c);
}

function tickPoison(e) {
  if (e.dead || e.status.poison <= 0) return 0;
  const dmg = e.status.poison;
  e.hp -= dmg;
  e.status.poison = Math.max(0, e.status.poison - 1);
  if (e.hp <= 0) { e.hp = 0; e.dead = true; }
  return dmg;
}

export function rollIntent(rng, e) {
  const moves = e.def.moves;
  let idx = rng.range(0, moves.length - 1);
  if (moves.length > 1 && idx === e.lastMove && rng.chance(0.7)) idx = (idx + 1) % moves.length;
  e.lastMove = idx;
  e.intent = { ...moves[idx] };
  return e.intent;
}

// Damage the player would take from an intent, after Weak/Strength/Vulnerable.
export function intentDamage(c, e) {
  const m = e.intent;
  if (!m || m.kind !== "attack") return 0;
  let per = m.dmg + e.status.strength;
  if (e.status.weak > 0) per = Math.floor(per * 0.75);
  if (c.pstatus.vulnerable > 0) per = Math.floor(per * 1.5);
  return Math.max(0, per) * (m.hits || 1);
}

function dealToEnemy(c, e, raw, events) {
  if (e.dead) return 0;
  let dmg = raw;
  if (c.pstatus.weak > 0) dmg = Math.floor(dmg * 0.75);
  if (e.status.vulnerable > 0) dmg = Math.floor(dmg * 1.5);
  dmg = Math.max(0, dmg);
  const blocked = Math.min(e.block, dmg);
  e.block -= blocked;
  const hpLoss = dmg - blocked;
  e.hp -= hpLoss;
  e.flash = 1;
  if (e.hp <= 0) { e.hp = 0; e.dead = true; events.push({ t: "kill", enemy: e }); }
  events.push({ t: "hit", enemy: e, dmg: hpLoss, blocked });
  return hpLoss;
}

export function canPlay(c, handIdx) {
  const card = c.hand[handIdx];
  return !!card && !c.over && cardCost(card) <= c.energy;
}

// Play hand[handIdx] at targetIdx (enemy index; ignored for self/all cards).
// Returns an events array for animation/sound; mutates run + combat.
export function playCard(rng, run, c, handIdx, targetIdx) {
  const events = [];
  if (!canPlay(c, handIdx)) return events;
  const card = c.hand[handIdx];
  const fx = cardFx(card);
  const def = cardDef(card);
  c.energy -= cardCost(card);
  c.hand.splice(handIdx, 1);
  const targets = fx.all
    ? c.enemies.filter((e) => !e.dead)
    : def.type === "attack" || fx.poison || fx.doublePoison || fx.vuln || fx.weak
      ? [c.enemies[targetIdx] && !c.enemies[targetIdx].dead ? c.enemies[targetIdx] : c.enemies.find((e) => !e.dead)].filter(Boolean)
      : [];
  if (fx.dmgPerCard) {
    const total = fx.dmgPerCard * (c.hand.length + 1);
    for (const e of targets) dealToEnemy(c, e, total + c.pstatus.strength, events);
  }
  if (fx.dmg) {
    const hits = fx.hits || 1;
    for (let h = 0; h < hits; h++)
      for (const e of targets) dealToEnemy(c, e, fx.dmg + c.pstatus.strength, events);
  }
  for (const e of targets) {
    if (fx.poison) { e.status.poison += fx.poison; events.push({ t: "status", enemy: e, what: "poison", n: fx.poison }); }
    if (fx.doublePoison) { e.status.poison *= 2; events.push({ t: "status", enemy: e, what: "poison", n: e.status.poison }); }
    if (fx.vuln) { e.status.vulnerable += fx.vuln; events.push({ t: "status", enemy: e, what: "vulnerable", n: fx.vuln }); }
    if (fx.weak) { e.status.weak += fx.weak; events.push({ t: "status", enemy: e, what: "weak", n: fx.weak }); }
  }
  if (fx.block) {
    const gained = fx.block + c.pstatus.dexterity;
    c.playerBlock += gained;
    events.push({ t: "block", n: gained });
  }
  if (fx.str) c.pstatus.strength += fx.str;
  if (fx.dex) c.pstatus.dexterity += fx.dex;
  if (fx.thorns) c.pstatus.thorns += fx.thorns;
  if (fx.heal) { run.hp = Math.min(run.maxHp, run.hp + fx.heal); events.push({ t: "heal", n: fx.heal }); }
  if (fx.clearDebuff) { c.pstatus.weak = 0; c.pstatus.vulnerable = 0; }
  if (fx.energy) c.energy += fx.energy;
  if (fx.gold) { run.gold += fx.gold; events.push({ t: "gold", n: fx.gold }); }
  if (fx.draw) drawCards(rng, c, fx.draw);
  if (fx.exhaust || def.type === "power") c.exhaust.push(card);
  else c.discard.push(card);
  events.push({ t: "played", card });
  checkEnd(run, c);
  return events;
}

export function usePotion(rng, run, c, potionId, targetIdx) {
  const events = [];
  const idx = run.potions.indexOf(potionId);
  if (idx < 0 || c.over) return events;
  run.potions.splice(idx, 1);
  if (potionId === "vigor") c.energy += 2;
  if (potionId === "ward") c.playerBlock += 12;
  if (potionId === "tonic") { run.hp = Math.min(run.maxHp, run.hp + 10); events.push({ t: "heal", n: 10 }); }
  if (potionId === "venom") {
    const e = c.enemies[targetIdx] && !c.enemies[targetIdx].dead
      ? c.enemies[targetIdx] : c.enemies.find((x) => !x.dead);
    if (e) { e.status.poison += 8; events.push({ t: "status", enemy: e, what: "poison", n: 8 }); }
  }
  events.push({ t: "potion", potionId });
  return events;
}

// End the player's turn: discard hand (Retain stays), enemies act, statuses decay.
export function endTurn(rng, run, c) {
  const events = [];
  if (c.over) return events;
  const kept = [];
  for (const card of c.hand) {
    if (cardFx(card).retain) kept.push(card);
    else c.discard.push(card);
  }
  c.hand = kept;
  for (const e of c.enemies) {
    if (e.dead || c.over) continue;
    e.block = 0;
    const m = e.intent || { kind: "attack", dmg: 5 };
    if (m.kind === "attack") {
      const hits = m.hits || 1;
      for (let h = 0; h < hits; h++) {
        let per = m.dmg + e.status.strength;
        if (e.status.weak > 0) per = Math.floor(per * 0.75);
        if (c.pstatus.vulnerable > 0) per = Math.floor(per * 1.5);
        per = Math.max(0, per);
        if (run.relics.includes("vat_lid") && per > 0) per -= 1;
        const blocked = Math.min(c.playerBlock, per);
        c.playerBlock -= blocked;
        const hpLoss = per - blocked;
        run.hp -= hpLoss;
        events.push({ t: "playerHit", enemy: e, dmg: hpLoss, blocked });
        if (c.pstatus.thorns > 0 && !e.dead) {
          e.hp -= c.pstatus.thorns;
          events.push({ t: "thorns", enemy: e, dmg: c.pstatus.thorns });
          if (e.hp <= 0) { e.hp = 0; e.dead = true; events.push({ t: "kill", enemy: e }); }
        }
        if (run.hp <= 0) { run.hp = 0; break; }
      }
    }
    if (m.block) e.block += m.block;
    if (m.str) e.status.strength += m.str;
    if (m.weak) c.pstatus.weak += m.weak;
    if (m.vuln) c.pstatus.vulnerable += m.vuln;
    if (m.poison) c.pstatus.poison += m.poison;
    if (m.kind !== "attack") events.push({ t: "enemyAct", enemy: e, move: m });
    if (e.status.ritual > 0) e.status.strength += e.status.ritual;
    checkEnd(run, c);
  }
  // decay timed statuses
  for (const e of c.enemies) {
    if (e.status.vulnerable > 0) e.status.vulnerable--;
    if (e.status.weak > 0) e.status.weak--;
  }
  if (c.pstatus.vulnerable > 0) c.pstatus.vulnerable--;
  if (c.pstatus.weak > 0) c.pstatus.weak--;
  if (c.pstatus.poison > 0 && !c.over) {
    run.hp -= c.pstatus.poison;
    events.push({ t: "playerPoison", dmg: c.pstatus.poison });
    c.pstatus.poison = Math.max(0, c.pstatus.poison - 1);
    if (run.hp <= 0) run.hp = 0;
  }
  checkEnd(run, c);
  if (!c.over) startPlayerTurn(rng, run, c, false);
  return events;
}

export function checkEnd(run, c) {
  if (c.over) return;
  if (run.hp <= 0) { c.over = true; c.won = false; }
  else if (c.enemies.every((e) => e.dead)) { c.over = true; c.won = true; }
}

export function battleGold(rng, run, kind) {
  let gold = kind === "boss" ? 120 : kind === "elite" ? rng.range(45, 65) : rng.range(18, 32);
  if (run.relics.includes("golden_thread")) gold = Math.floor(gold * 1.25);
  return gold;
}

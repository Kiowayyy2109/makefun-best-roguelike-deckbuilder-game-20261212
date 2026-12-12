// Canting & Cloth — game state, screen flow and turn orchestration.
// Rules live in combat.js / map.js / cards.js; drawing in render.js.
import { W, H, PAL, RUN } from "./config.js";
import { Rng, randomSeedString } from "./random.js";
import { starterDeck, rollCardRewards, rollRelic, rollPotion, cardDef, cardFx, RELICS, POTIONS } from "./cards.js";
import { generateMap, reachableNodes } from "./map.js";
import { newCombat, playCard, endTurn, usePotion, battleGold, canPlay } from "./combat.js";
import { render, LAYOUT, handCardRect, enemyRect, mapNodePos } from "./render.js";
import { attachInput } from "./input.js";
import { initAudio, toggleMute, sfx } from "./audio.js";
import { stageShot } from "./shots.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

export const game = {
  screen: "title", overlay: null, run: null, combat: null,
  hoverCard: -1, hoverEnemy: -1, hoverBtn: null, selectedCard: -1, targeting: false,
  particles: [], floats: [], shake: 0, hurtFlash: 0, flying: null, message: "",
  reward: null, shop: null, event: null, ui: {}, time: 0, pendingAfterOverlay: null,
};

export function newRun(seed) {
  const rng = new Rng(seed);
  game.run = {
    seed, rng, hp: RUN.maxHp, maxHp: RUN.maxHp, gold: RUN.startGold,
    deck: starterDeck(), relics: [], potions: ["ward"],
    map: generateMap(rng), pos: null, floor: 0, battlesWon: 0,
  };
  game.combat = null;
  game.overlay = null;
  refreshUi();
  return game.run;
}

function refreshUi() {
  const ui = game.ui;
  ui.startBtn = { x: 470, y: 540, w: 340, h: 68 };
  ui.newSeedBtn = { x: 470, y: 622, w: 340, h: 48 };
  ui.againBtn = { x: 470, y: 600, w: 340, h: 64 };
  ui.skipBtn = { x: 520, y: 596, w: 240, h: 56 };
  ui.leaveBtn = { x: 520, y: 640, w: 240, h: 52 };
  ui.restBtn = { x: 300, y: 540, w: 320, h: 72 };
  ui.upgradeBtn = { x: 660, y: 540, w: 320, h: 72 };
  ui.closeBtn = { x: 540, y: 640, w: 200, h: 52 };
  const n = game.reward ? game.reward.cards.length : 3;
  ui.rewardCards = [];
  for (let i = 0; i < n; i++)
    ui.rewardCards.push({ x: 640 - (n * 196) / 2 + i * 196 + 13, y: 262, w: 170, h: 238 });
  ui.shopCards = [];
  for (let i = 0; i < 4; i++)
    ui.shopCards.push({ x: 150 + i * 196, y: 196, w: 170, h: 238 });
  ui.shopRows = [0, 1, 2].map((i) => ({ x: 150, y: 492 + i * 0, w: 0, h: 0 }));
  ui.shopRows = [
    { x: 150, y: 500, w: 470, h: 62 },
    { x: 660, y: 500, w: 470, h: 62 },
    { x: 150, y: 574, w: 470, h: 62 },
  ];
  ui.eventBtns = [0, 1].map((i) => ({ x: 390, y: 470 + i * 84, w: 500, h: 68 }));
}

// ---------- fx helpers ----------
export function burst(x, y, color, count, speed) {
  for (let i = 0; i < (count || 18); i++) {
    const a = Math.random() * Math.PI * 2;
    const v = (speed || 160) * (0.3 + Math.random() * 0.7);
    game.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60,
      r: 2 + Math.random() * 3.4, life: 0.9, color,
    });
  }
}
export function floatText(x, y, str, color, size) {
  game.floats.push({ x, y, str, color: color || "#fff", size: size || 30, life: 1.15 });
}

function enemyCenter(enemy) {
  const c = game.combat;
  const i = c.enemies.indexOf(enemy);
  const r = enemyRect(Math.max(0, i), c.enemies.length, enemy);
  return { x: r.cx, y: r.baseY - 110 * r.big };
}

function applyEvents(events) {
  for (const ev of events) {
    if (ev.t === "hit") {
      const p = enemyCenter(ev.enemy);
      if (ev.dmg > 0) {
        floatText(p.x + (Math.random() - 0.5) * 92, p.y - 40 - Math.random() * 26, `-${ev.dmg}`, PAL.madderHi, ev.dmg >= 14 ? 42 : 32);
        burst(p.x, p.y, PAL.madderHi, 14, 190);
        game.shake = Math.max(game.shake, ev.dmg >= 14 ? 9 : 4.5);
        sfx[ev.dmg >= 14 ? "bigHit" : "hit"]();
      } else if (ev.blocked > 0) {
        floatText(p.x, p.y - 40, "blocked", PAL.sky, 22);
        sfx.block();
      }
    } else if (ev.t === "kill") {
      const p = enemyCenter(ev.enemy);
      burst(p.x, p.y, PAL.goldHi, 42, 260);
      floatText(p.x, p.y - 70, "UNRAVELED", PAL.goldHi, 26);
    } else if (ev.t === "playerHit") {
      if (ev.dmg > 0) {
        floatText(LAYOUT.player.x, LAYOUT.player.y - 150, `-${ev.dmg}`, "#ff5c5c", 36);
        burst(LAYOUT.player.x, LAYOUT.player.y - 90, PAL.madder, 16, 200);
        game.shake = Math.max(game.shake, 8);
        game.hurtFlash = 1;
        sfx.hurt();
      } else if (ev.blocked > 0) {
        floatText(LAYOUT.player.x, LAYOUT.player.y - 150, "blocked", PAL.sky, 22);
        sfx.block();
      }
    } else if (ev.t === "block") {
      floatText(LAYOUT.player.x, LAYOUT.player.y - 170, `+${ev.n} Block`, PAL.sky, 24);
      sfx.block();
    } else if (ev.t === "heal") {
      floatText(LAYOUT.player.x, LAYOUT.player.y - 170, `+${ev.n} HP`, PAL.leaf, 26);
      sfx.heal();
    } else if (ev.t === "gold") {
      floatText(LAYOUT.player.x + 60, LAYOUT.player.y - 190, `+${ev.n} gold`, PAL.goldHi, 24);
      sfx.gold();
    } else if (ev.t === "status") {
      const p = enemyCenter(ev.enemy);
      floatText(p.x, p.y - 86, `${ev.what} ${ev.n}`, ev.what === "poison" ? PAL.leaf : PAL.violet, 21);
      if (ev.what === "poison") sfx.poison();
    } else if (ev.t === "thorns") {
      const p = enemyCenter(ev.enemy);
      floatText(p.x, p.y - 50, `-${ev.dmg} thorns`, PAL.gold, 20);
    } else if (ev.t === "playerPoison") {
      floatText(LAYOUT.player.x, LAYOUT.player.y - 150, `-${ev.dmg} poison`, PAL.leaf, 26);
      sfx.poison();
    }
  }
}

// ---------- flow ----------
export function startCombat(kind) {
  const run = game.run;
  game.combat = newCombat(run.rng, run, kind, run.floor);
  game.screen = "combat";
  game.selectedCard = -1;
  game.targeting = false;
  game.message = kind === "boss" ? "Nila rises from the Deep Vat…" : "";
  sfx.draw();
}

function afterCombat() {
  const run = game.run, c = game.combat;
  if (!c.won) {
    game.screen = "defeat";
    sfx.defeat();
    return;
  }
  run.battlesWon++;
  const gold = battleGold(run.rng, run, c.kind);
  run.gold += gold;
  if (run.relics.includes("indigo_seed")) run.hp = Math.min(run.maxHp, run.hp + 6);
  const reward = {
    gold, boss: c.kind === "boss",
    cards: rollCardRewards(run.rng, run.relics.includes("star_chart") ? 4 : 3, c.kind !== "battle"),
    relic: null, potion: null,
  };
  if (c.kind === "elite" || c.kind === "boss") reward.relic = rollRelic(run.rng, run.relics);
  if (run.rng.chance(0.45) && run.potions.length < RUN.potionSlots) reward.potion = rollPotion(run.rng);
  if (reward.relic) gainRelic(reward.relic);
  if (reward.potion) run.potions.push(reward.potion);
  game.reward = reward;
  game.screen = "reward";
  refreshUi();
  sfx.victory();
}

export function gainRelic(id) {
  const run = game.run;
  if (!run.relics.includes(id)) run.relics.push(id);
  if (id === "madder_heart") { run.maxHp += 12; run.hp = Math.min(run.maxHp, run.hp + 12); }
}

function finishNode() {
  const run = game.run;
  if (run.pos) run.map[run.pos.floor][run.pos.idx].done = true;
  if (game.reward && game.reward.boss) { game.screen = "victory"; return; }
  game.screen = "map";
}

export function enterNode(floor, idx) {
  const run = game.run;
  run.pos = { floor, idx };
  run.floor = floor;
  const type = run.map[floor][idx].type;
  sfx.click();
  if (type === "battle" || type === "elite" || type === "boss") startCombat(type);
  else if (type === "rest") game.screen = "rest";
  else if (type === "shop") openShop();
  else openEvent();
}

function openShop() {
  const run = game.run, rng = run.rng;
  const cards = rollCardRewards(rng, 4, false).map((card) => ({
    card, sold: false,
    price: { common: rng.range(45, 60), uncommon: rng.range(70, 95), rare: rng.range(130, 165) }[cardDef(card).rarity],
  }));
  const relicId = rollRelic(rng, run.relics);
  game.shop = {
    cards,
    relic: relicId ? { id: relicId, price: rng.range(140, 175) } : null,
    potion: { id: rollPotion(rng), price: rng.range(45, 60) },
    removePrice: 75, removed: false,
  };
  game.screen = "shop";
  refreshUi();
}

const EVENTS = [
  {
    title: "The Old Pattern Book",
    body: "A pattern book older than the dye house lies open. One page glows with a motif no living weaver remembers. Studying it will cost blood-pricked fingers — or you could copy it quickly and risk the pattern's temper.",
    choices: [
      { label: "Study it slowly", sub: "Lose 6 HP, gain a Rare card", apply(run) {
        run.hp = Math.max(1, run.hp - 6);
        const rare = rollCardRewards(run.rng, 6, true).find((c) => cardDef(c).rarity === "rare") || { id: "megamendung", up: false };
        run.deck.push(rare);
        return `You learn ${cardDef(rare).name}.`;
      } },
      { label: "Copy it quickly", sub: "50%: gain 70 gold · 50%: lose 10 HP", apply(run) {
        if (run.rng.chance(0.5)) { run.gold += 70; return "The copy sells for 70 gold."; }
        run.hp = Math.max(1, run.hp - 10);
        return "The pattern bites back. −10 HP.";
      } },
    ],
  },
  {
    title: "A Vat of Living Indigo",
    body: "The vat breathes. Something in the dye offers a trade: your warmth for its strength, or a draught of its deepest blue.",
    choices: [
      { label: "Dip your hands in", sub: "Lose 8 HP, upgrade a random card", apply(run) {
        run.hp = Math.max(1, run.hp - 8);
        const plain = run.deck.filter((c) => !c.up);
        if (plain.length) { const c = run.rng.pick(plain); c.up = true; return `${cardDef(c).name} is upgraded.`; }
        return "The dye finds nothing to deepen.";
      } },
      { label: "Bottle the blue", sub: "Gain a random potion", apply(run) {
        if (run.potions.length < RUN.potionSlots) { run.potions.push(rollPotion(run.rng)); return "A draught, stoppered and humming."; }
        run.gold += 40; return "No room — you sell the bottle for 40 gold.";
      } },
    ],
  },
  {
    title: "The Sleeping Weaver",
    body: "An old weaver sleeps beside a finished cloth of impossible beauty. Her purse hangs open. Her loom, though, could teach your hands a new rhythm if you wake her gently.",
    choices: [
      { label: "Wake her gently", sub: "Heal 14 HP", apply(run) {
        run.hp = Math.min(run.maxHp, run.hp + 14);
        return "She shares tea and mends your sleeve. +14 HP.";
      } },
      { label: "Take the purse", sub: "Gain 90 gold, gain a Weak-heavy curse card", apply(run) {
        run.gold += 90;
        run.deck.push({ id: "wax_guard", up: false });
        return "90 gold — and a heavy conscience in your deck.";
      } },
    ],
  },
];

function openEvent() {
  game.event = game.run.rng.pick(EVENTS);
  game.screen = "event";
  refreshUi();
}

// ---------- actions ----------
function needsTarget(card) {
  const fx = cardFx(card);
  return !fx.all && (cardDef(card).type === "attack" || fx.poison || fx.doublePoison || fx.vuln || fx.weak);
}

export function tryPlayCard(handIdx, targetIdx) {
  const c = game.combat;
  if (!c || c.over || !canPlay(c, handIdx)) { sfx.click(); return false; }
  const card = c.hand[handIdx];
  const rect = handCardRect(handIdx, c.hand.length, true);
  const dest = targetIdx >= 0 && c.enemies[targetIdx]
    ? enemyCenter(c.enemies[targetIdx]) : { x: LAYOUT.player.x, y: LAYOUT.player.y - 90 };
  game.flying = { card, handIdx, fromX: rect.cx, fromY: rect.y + 100, toX: dest.x, toY: dest.y, p: 0 };
  sfx.playCard();
  const events = playCard(game.run.rng, game.run, c, handIdx, targetIdx);
  applyEvents(events);
  game.selectedCard = -1;
  game.targeting = false;
  if (c.over) setTimeout(afterCombat, 900);
  return true;
}

export function doEndTurn() {
  const c = game.combat;
  if (!c || c.over) return;
  game.selectedCard = -1;
  game.targeting = false;
  sfx.turn();
  const events = endTurn(game.run.rng, game.run, c);
  applyEvents(events);
  sfx.draw();
  if (c.over) setTimeout(afterCombat, 900);
}

function inRect(x, y, r) { return r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h; }

export function handleClick(x, y) {
  initAudio();
  const run = game.run;
  // top bar buttons work on most screens
  if (game.screen !== "title" && !game.overlay) {
    if (inRect(x, y, LAYOUT.deckBtn)) { game.overlay = "deck"; sfx.click(); return; }
    if (inRect(x, y, LAYOUT.helpBtn)) { game.overlay = "help"; sfx.click(); return; }
    // potions in combat
    if (game.screen === "combat" && y < 60 && x > 850 && x < 1010) {
      const i = Math.floor((x - 861) / 46);
      const id = run.potions[i];
      if (id) {
        const target = game.hoverEnemy >= 0 ? game.hoverEnemy : 0;
        applyEvents(usePotion(run.rng, run, game.combat, id, target));
        sfx.heal();
      }
      return;
    }
  }
  if (game.overlay) {
    if (inRect(x, y, game.ui.closeBtn)) {
      const was = game.overlay;
      game.overlay = null;
      if (was === "remove" && game.pendingAfterOverlay) { /* stay in shop */ }
      sfx.click();
      return;
    }
    if (game.overlay === "upgrade" || game.overlay === "remove") {
      const i = deckIndexAt(x, y);
      if (i >= 0) {
        if (game.overlay === "upgrade" && !run.deck[i].up) {
          run.deck[i].up = true;
          game.overlay = null;
          sfx.victory();
          finishNode();
        } else if (game.overlay === "remove") {
          run.deck.splice(i, 1);
          game.overlay = null;
          sfx.click();
        }
      }
    }
    return;
  }
  switch (game.screen) {
    case "title":
      if (inRect(x, y, game.ui.startBtn)) { game.screen = "map"; sfx.victory(); }
      else if (inRect(x, y, game.ui.newSeedBtn)) { newRun(randomSeedString()); sfx.click(); }
      break;
    case "map": {
      for (const r of reachableNodes(run.map, run.pos)) {
        const p = mapNodePos(r.floor, r.idx, run.map[r.floor].length);
        if (Math.hypot(x - p.x, y - p.y) < 38) { enterNode(r.floor, r.idx); break; }
      }
      break;
    }
    case "combat": {
      const c = game.combat;
      if (inRect(x, y, LAYOUT.endTurn)) { doEndTurn(); break; }
      if (game.targeting) {
        const ei = enemyIndexAt(x, y);
        if (ei >= 0 && !c.enemies[ei].dead) { tryPlayCard(game.selectedCard, ei); break; }
      }
      const hi = handIndexAt(x, y);
      if (hi >= 0) {
        const card = c.hand[hi];
        if (!canPlay(c, hi)) { game.message = "Not enough Energy."; sfx.click(); break; }
        if (needsTarget(card) && c.enemies.filter((e) => !e.dead).length > 1) {
          game.selectedCard = hi;
          game.targeting = true;
          sfx.click();
        } else {
          const target = c.enemies.findIndex((e) => !e.dead);
          tryPlayCard(hi, target);
        }
      } else if (game.targeting) {
        game.targeting = false;
        game.selectedCard = -1;
      }
      break;
    }
    case "reward": {
      let picked = false;
      game.ui.rewardCards.forEach((rect, i) => {
        if (!picked && inRect(x, y, rect)) {
          run.deck.push(game.reward.cards[i]);
          picked = true;
          sfx.gold();
          finishNode();
        }
      });
      if (!picked && inRect(x, y, game.ui.skipBtn)) { sfx.click(); finishNode(); }
      break;
    }
    case "shop": {
      const shop = game.shop;
      game.ui.shopCards.forEach((rect, i) => {
        const item = shop.cards[i];
        if (!item.sold && inRect(x, y, rect) && run.gold >= item.price) {
          run.gold -= item.price;
          item.sold = true;
          run.deck.push(item.card);
          sfx.gold();
        }
      });
      const [relicRow, potionRow, removeRow] = game.ui.shopRows;
      if (shop.relic && inRect(x, y, relicRow) && run.gold >= shop.relic.price) {
        run.gold -= shop.relic.price;
        gainRelic(shop.relic.id);
        shop.relic = null;
        sfx.victory();
      } else if (shop.potion && inRect(x, y, potionRow) && run.gold >= shop.potion.price
        && run.potions.length < RUN.potionSlots) {
        run.gold -= shop.potion.price;
        run.potions.push(shop.potion.id);
        shop.potion = null;
        sfx.gold();
      } else if (!shop.removed && inRect(x, y, removeRow) && run.gold >= shop.removePrice) {
        run.gold -= shop.removePrice;
        shop.removed = true;
        game.overlay = "remove";
        sfx.click();
      } else if (inRect(x, y, game.ui.leaveBtn)) {
        sfx.click();
        finishNode();
      }
      break;
    }
    case "rest":
      if (inRect(x, y, game.ui.restBtn)) {
        run.hp = Math.min(run.maxHp, run.hp + Math.floor(run.maxHp * 0.3));
        sfx.heal();
        finishNode();
      } else if (inRect(x, y, game.ui.upgradeBtn)) {
        game.overlay = "upgrade";
        sfx.click();
      }
      break;
    case "event":
      game.event.choices.forEach((choice, i) => {
        if (inRect(x, y, game.ui.eventBtns[i])) {
          game.message = choice.apply(run);
          sfx.gold();
          finishNode();
          game.screen = "map";
        }
      });
      break;
    case "victory": case "defeat":
      if (inRect(x, y, game.ui.againBtn)) {
        newRun(randomSeedString());
        game.screen = "title";
        sfx.click();
      }
      break;
  }
}

function handIndexAt(x, y) {
  const c = game.combat;
  if (!c) return -1;
  for (let i = c.hand.length - 1; i >= 0; i--) {
    const rect = handCardRect(i, c.hand.length, game.hoverCard === i);
    if (inRect(x, y, rect)) return i;
  }
  return -1;
}
function enemyIndexAt(x, y) {
  const c = game.combat;
  if (!c) return -1;
  for (let i = 0; i < c.enemies.length; i++) {
    const r = enemyRect(i, c.enemies.length, c.enemies[i]);
    if (Math.abs(x - r.cx) < 100 * r.big && y > r.baseY - 250 * r.big && y < r.baseY + 30) return i;
  }
  return -1;
}
function deckIndexAt(x, y) {
  const perRow = 8, cw = 128, ch = 180;
  for (let i = 0; i < game.run.deck.length; i++) {
    const col = i % perRow, row = Math.floor(i / perRow);
    const rx = 640 - (perRow * (cw + 12)) / 2 + col * (cw + 12);
    const ry = 132 + row * (ch + 14);
    if (x >= rx && x <= rx + cw && y >= ry && y <= ry + ch) return i;
  }
  return -1;
}

export function handleMove(x, y) {
  game.hoverCard = -1;
  game.hoverEnemy = -1;
  game.hoverBtn = null;
  if (game.overlay === "deck" || game.overlay === "upgrade" || game.overlay === "remove")
    game.hoverCard = deckIndexAt(x, y);
  else if (game.screen === "combat") {
    game.hoverCard = handIndexAt(x, y);
    game.hoverEnemy = enemyIndexAt(x, y);
    if (inRect(x, y, LAYOUT.endTurn)) game.hoverBtn = "end";
  } else if (game.screen === "reward") {
    game.ui.rewardCards.forEach((rect, i) => { if (inRect(x, y, rect)) game.hoverCard = i; });
    if (inRect(x, y, game.ui.skipBtn)) game.hoverBtn = "skip";
  } else if (game.screen === "shop") {
    game.ui.shopCards.forEach((rect, i) => { if (inRect(x, y, rect)) game.hoverCard = i; });
    if (inRect(x, y, game.ui.shopRows[0])) game.hoverBtn = "relic";
    if (inRect(x, y, game.ui.shopRows[1])) game.hoverBtn = "potion";
    if (inRect(x, y, game.ui.shopRows[2])) game.hoverBtn = "remove";
    if (inRect(x, y, game.ui.leaveBtn)) game.hoverBtn = "leave";
  } else if (game.screen === "title") {
    if (inRect(x, y, game.ui.startBtn)) game.hoverBtn = "start";
    if (inRect(x, y, game.ui.newSeedBtn)) game.hoverBtn = "seed";
  } else if (game.screen === "rest") {
    if (inRect(x, y, game.ui.restBtn)) game.hoverBtn = "rest";
    if (inRect(x, y, game.ui.upgradeBtn)) game.hoverBtn = "upgrade";
  } else if (game.screen === "event") {
    game.ui.eventBtns.forEach((rect, i) => { if (inRect(x, y, rect)) game.hoverBtn = "ev" + i; });
  } else if (game.screen === "victory" || game.screen === "defeat") {
    if (inRect(x, y, game.ui.againBtn)) game.hoverBtn = "again";
  }
  if (game.overlay && inRect(x, y, game.ui.closeBtn)) game.hoverBtn = "close";
  canvas.style.cursor = game.hoverCard >= 0 || game.hoverBtn || game.hoverEnemy >= 0 ? "pointer" : "default";
}

export function handleKey(key) {
  initAudio();
  if (key === "m" || key === "M") { game.message = toggleMute() ? "Muted" : "Sound on"; return; }
  if (key === "Escape") {
    if (game.overlay) game.overlay = null;
    game.targeting = false;
    game.selectedCard = -1;
    return;
  }
  if (key === "d" || key === "D") {
    game.overlay = game.overlay === "deck" ? null : "deck";
    return;
  }
  if (key === "h" || key === "H") {
    game.overlay = game.overlay === "help" ? null : "help";
    return;
  }
  if (game.screen === "title" && (key === "Enter" || key === " ")) { game.screen = "map"; return; }
  if (game.screen === "combat" && !game.overlay) {
    if (key === " " || key === "Enter") { doEndTurn(); return; }
    const n = parseInt(key, 10);
    if (n >= 1 && n <= 9) {
      const hi = n - 1;
      const c = game.combat;
      if (c && c.hand[hi] && canPlay(c, hi)) {
        if (needsTarget(c.hand[hi]) && c.enemies.filter((e) => !e.dead).length > 1) {
          game.selectedCard = hi;
          game.targeting = true;
        } else tryPlayCard(hi, c.enemies.findIndex((e) => !e.dead));
      }
    }
  }
}

// ---------- boot + loop ----------
function resize() {
  const scale = Math.min(window.innerWidth / W, window.innerHeight / H);
  canvas.width = Math.round(W * scale * (window.devicePixelRatio || 1));
  canvas.height = Math.round(H * scale * (window.devicePixelRatio || 1));
  canvas.style.width = Math.round(W * scale) + "px";
  canvas.style.height = Math.round(H * scale) + "px";
}
window.addEventListener("resize", resize);

const params = new URLSearchParams(location.search);
newRun(params.get("seed") || randomSeedString());
resize();
attachInput(canvas, game, { handleClick, handleMove, handleKey });
if (params.get("shot")) stageShot(game, params.get("shot"), { enterNode, tryPlayCard, doEndTurn, gainRelic, refreshUi, burst, floatText });

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  game.time += dt;
  game.shake = Math.max(0, game.shake - dt * 26);
  game.hurtFlash = Math.max(0, game.hurtFlash - dt * 2.4);
  if (game.combat) for (const e of game.combat.enemies) e.flash = Math.max(0, e.flash - dt * 3);
  if (game.flying) {
    game.flying.p += dt * 3.2;
    if (game.flying.p >= 1) game.flying = null;
  }
  game.particles = game.particles.filter((p) => (p.life -= dt) > 0);
  for (const p of game.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 320 * dt; }
  game.floats = game.floats.filter((f) => (f.life -= dt) > 0);
  for (const f of game.floats) f.y -= 46 * dt;
  const sx = canvas.width / W, sy = canvas.height / H;
  ctx.setTransform(sx, 0, 0, sy, 0, 0);
  render(ctx, game, game.time);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

export { RELICS, POTIONS };

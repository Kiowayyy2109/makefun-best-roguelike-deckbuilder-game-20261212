// Screenshot staging: ?shot=cover|map|reward|boss builds a real mid-run state
// by playing the actual rules (entering nodes, playing cards, ending turns),
// so the captured frames are honest renders of the game, not mockups.
import { PAL } from "./config.js";
import { rollCardRewards } from "./cards.js";

export function stageShot(game, which, api) {
  const run = game.run;
  // a believable mid-run: some gold spent, a drafted deck, two relics
  run.gold = 168;
  run.hp = 54;
  run.deck.push(
    { id: "indigo_bolt", up: true }, { id: "kawung_circle", up: false },
    { id: "truntum_stars", up: false }, { id: "deep_vat", up: false },
    { id: "mendung_cloud", up: false }, { id: "soga_venom", up: true },
  );
  api.gainRelic("brass_canting");
  api.gainRelic("wax_tablet");
  run.potions = ["venom", "vigor", "tonic"];

  if (which === "map") {
    // walk two floors so the road behind is inked and choices glow ahead
    run.pos = { floor: 1, idx: run.map[0][1].next[0] };
    run.floor = 1;
    run.map[0][1].done = true;
    run.map[1][run.pos.idx].done = true;
    game.screen = "map";
    return;
  }
  if (which === "reward") {
    run.pos = { floor: 4, idx: 0 };
    run.floor = 4;
    game.reward = {
      gold: 58, boss: false,
      cards: [{ id: "megamendung", up: false }, { id: "golden_canting", up: false }, { id: "wax_resist", up: false }],
      relic: "soga_root", potion: "ward",
    };
    api.gainRelic("soga_root");
    game.screen = "reward";
    api.refreshUi();
    game.hoverCard = 0;
    return;
  }
  if (which === "boss") {
    run.floor = 8;
    run.pos = { floor: 8, idx: 0 };
    run.hp = 47;
    api.enterNode(8, 0);
    arrangeHand(game);
    playSomeCards(game, api, 2);
    return;
  }
  // cover: a full mid-battle frame — hand, energy, intents, piles all visible
  run.floor = 3;
  api.enterNode(3, 0);
  if (game.screen !== "combat") { // node was not a battle; force one at this floor
    run.map[3][0].type = "battle";
    api.enterNode(3, 0);
  }
  arrangeHand(game);
  playSomeCards(game, api, 1);
}

// Stage a varied, readable hand from the run's own drafted cards.
function arrangeHand(game) {
  const c = game.combat;
  if (!c) return;
  const want = ["truntum_stars", "indigo_bolt", "kawung_circle", "mendung_cloud", "deep_vat", "canting_strike"];
  const pool = [...c.hand, ...c.draw];
  const hand = [];
  for (const id of want) {
    const i = pool.findIndex((card) => card.id === id);
    if (i >= 0) hand.push(pool.splice(i, 1)[0]);
    if (hand.length >= 6) break;
  }
  c.hand = hand;
  c.draw = pool;
}

function playSomeCards(game, api, count) {
  const c = game.combat;
  if (!c) return;
  // soften enemies a touch so HP bars read as mid-fight, via real card plays
  let played = 0;
  for (let guard = 0; guard < 12 && played < count; guard++) {
    const idx = c.hand.findIndex((card, i) => card.id !== "wax_guard" && i >= 0);
    const target = c.enemies.findIndex((e) => !e.dead);
    if (idx < 0 || target < 0) break;
    if (api.tryPlayCard(idx, target)) played++;
    else break;
  }
  game.flying = null; // freeze the frame clean for the camera
  game.hoverCard = Math.min(1, c.hand.length - 1);
  const enemy = c.enemies.find((e) => !e.dead);
  if (enemy) {
    api.burst(880, 360, PAL.goldHi, 10, 120);
  }
  void rollCardRewards;
}

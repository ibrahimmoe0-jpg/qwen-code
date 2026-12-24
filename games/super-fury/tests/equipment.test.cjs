// Checks for the equipment, training, shop and save systems, run against the real game page.
// Usage: node games/super-fury/tests/equipment.test.cjs   (needs Playwright with Chromium)
const path = require('path');
const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(
    'file://' + (process.env.GAME || path.join(__dirname, '..', 'index.html')),
  );
  await page.waitForTimeout(800);

  const results = await page.evaluate(() => {
    /* global P, G, GEAR, ITEMS, MENU, SAVE, CAST, pressed, BAG_MAX, TRAIN_CAP, RESPEC_COST */
    /* global startGame, startSaga, stat, moveSpeed, meleeDmg, kiDmg, kiCost, gainExp, equipItem */
    /* global buyItem, sellItem, respec, bagAdd, bagCount, train, trainNeed, dmgEnemy, hitPlayer */
    /* global makeEnemy, saveGame, continueGame, grantReward, handleMenu, refreshGear, spendPoint, menuRows */
    const out = [];
    const check = (name, ok, detail) => out.push({ name, ok: !!ok, detail });
    const near = (a, b) => Math.abs(a - b) < 1e-6;
    const fresh = (lvl = 20) => {
      startGame();
      G.dialog = null;
      P.lvl = lvl;
      P.inv = 0;
      P.expNext = 1e9;
    };
    const give = (...ids) => ids.forEach((id) => bagAdd(id, 1));
    const owned = (id) =>
      (P.bag[id] || 0) + Object.values(P.equip).filter((e) => e === id).length;

    // --- bonuses, penalties and restoring on unequip
    fresh();
    const base = {
      str: stat('str'),
      spd: stat('spd'),
      move: moveSpeed(),
      melee: meleeDmg(),
      hp: P.maxHp,
      ki: P.maxKi,
    };
    give('wraps', 'wvest', 'gi', 'circlet');
    equipItem('hands', 'wraps');
    check('flat bonus applies', stat('str') === base.str + 1, stat('str'));
    check('bonus reaches damage', near(meleeDmg(), base.melee + 2), meleeDmg());
    equipItem('body', 'wvest');
    check(
      'move penalty applies',
      near(
        moveSpeed() / base.move,
        0.9 * ((2.2 + base.spd * 0.95 * 0.1) / (2.2 + base.spd * 0.1)),
      ),
      moveSpeed() / base.move,
    );
    check(
      'agility penalty applies',
      near(stat('spd'), base.spd * 0.95),
      stat('spd'),
    );
    const exp0 = P.exp;
    gainExp(100);
    check('weighted gear raises EXP', P.exp - exp0 === 120, P.exp - exp0);
    equipItem('body', 'gi');
    check(
      'swap returns the old item',
      P.bag.wvest === 1 && !P.bag.gi,
      JSON.stringify(P.bag),
    );
    check('HP gear raises max HP', P.maxHp === base.hp + 10, P.maxHp);
    equipItem('head', 'circlet');
    check('KI gear raises max KI', P.maxKi === base.ki + 20, P.maxKi);
    P.hp = P.maxHp;
    for (const s of ['hands', 'body', 'head']) equipItem(s, null);
    check(
      'unequipping restores everything',
      stat('str') === base.str &&
        near(moveSpeed(), base.move) &&
        P.maxHp === base.hp &&
        P.maxKi === base.ki &&
        P.hp === base.hp &&
        GEAR.exp === 0,
      JSON.stringify([stat('str'), moveSpeed(), P.maxHp, P.maxKi, P.hp]),
    );

    // --- sets and stacking caps
    fresh();
    give(
      'wvest',
      'wbands',
      'wboots',
      'xvest',
      'sgear',
      'plate',
      'gauntlets',
      'greaves',
    );
    equipItem('body', 'wvest');
    equipItem('hands', 'wbands');
    check(
      'two-piece set bonus',
      near(GEAR.exp, 0.4) && GEAR.tspd === 0,
      GEAR.exp,
    );
    equipItem('feet', 'wboots');
    check(
      'three-piece replaces two-piece',
      near(GEAR.exp, 0.6) && near(GEAR.tstr, 0.45) && near(GEAR.tpow, 0.15),
      JSON.stringify([GEAR.exp, GEAR.tstr, GEAR.tpow]),
    );
    equipItem('body', 'xvest');
    equipItem('gear', 'sgear');
    check('EXP bonus is capped at +100%', GEAR.exp === 1, GEAR.exp);
    check('move penalty is capped at -50%', GEAR.move === -0.5, GEAR.move);
    equipItem('body', 'plate');
    equipItem('hands', 'gauntlets');
    equipItem('feet', 'greaves');
    check(
      'second set works',
      near(GEAR.melee, 0.15) && near(GEAR.crit, 0.05),
      JSON.stringify([GEAR.melee, GEAR.crit]),
    );

    // --- rules: level, slot type, bag limit, no duplication
    fresh(1);
    give('wvest', 'wraps');
    check(
      'level requirement refuses',
      equipItem('body', 'wvest') === false &&
        P.bag.wvest === 1 &&
        !P.equip.body,
    );
    check(
      'wrong slot refuses',
      equipItem('head', 'wraps') === false && !P.equip.head,
    );
    check(
      'missing item refuses',
      equipItem('feet', 'shoes') === false && !P.equip.feet,
    );
    for (let i = 0; i < 25; i++) {
      equipItem('hands', 'wraps');
      equipItem('hands', i % 2 ? null : 'wraps');
    }
    check('equip loops never duplicate', owned('wraps') === 1, owned('wraps'));
    P.zeni = 100000;
    const room = BAG_MAX - bagCount();
    let bought = 0;
    for (let i = 0; i < 40; i++) if (buyItem('band')) bought++;
    check(
      'bag limit is respected',
      bagCount() === BAG_MAX && bought === room,
      `${bagCount()} ${bought}`,
    );
    equipItem('hands', 'wraps');
    buyItem('band');
    check(
      'full bag refuses unequip',
      equipItem('hands', null) === false &&
        P.equip.hands === 'wraps' &&
        bagCount() === BAG_MAX,
      bagCount(),
    );

    // --- shop and currency
    fresh();
    P.zeni = 299;
    check(
      'cannot overspend',
      buyItem('wvest') === false && P.zeni === 299 && !P.bag.wvest,
    );
    P.zeni = 300;
    check(
      'buying costs the price',
      buyItem('wvest') && P.zeni === 0 && P.bag.wvest === 1,
    );
    check(
      'selling pays half',
      sellItem('wvest') && P.zeni === 150 && !P.bag.wvest,
    );
    check(
      'cannot sell what is not there',
      sellItem('wvest') === false && P.zeni === 150,
    );
    G.saga = 0;
    MENU.tab = 2;
    check(
      'shop stock is gated by chapter',
      !menuRows().includes('wvest') && menuRows().includes('gi'),
    );
    G.saga = 1;
    check(
      'later chapters stock more',
      menuRows().includes('wvest') && !menuRows().includes('crown'),
    );

    // --- training: real hits only, per-chapter budget, permanent, gear multiplies
    fresh();
    const foe = () => {
      const e = makeEnemy('sellsword', P.x + 40, P.y);
      e.hp = e.maxHp = 1e9;
      G.enemies.push(e);
      return e;
    };
    const e1 = foe();
    dmgEnemy(e1, 5, 0, 'melee');
    check(
      'a melee hit trains STR',
      P.train.str === 1 && P.trainLeft.str === TRAIN_CAP - 1,
      P.train.str,
    );
    dmgEnemy(e1, 5, 0, 'ki');
    check('a ki hit trains KI', P.train.pow === 1, P.train.pow);
    const str0 = P.str;
    for (let i = 0; i < 100; i++) dmgEnemy(e1, 5, 0, 'melee');
    check(
      'chapter budget stops training',
      P.trainLeft.str === 0 && P.train.str === 0 && P.trained.str === 1,
      JSON.stringify([P.trainLeft.str, P.train.str, P.trained.str]),
    );
    check('a full meter adds a permanent point', P.str === str0 + 1, P.str);
    check('each rank costs more', trainNeed('str') === 65, trainNeed('str'));
    const dummy = Object.keys(CAST).find((k) => CAST[k].passive);
    if (dummy) {
      const d = makeEnemy(dummy, P.x + 40, P.y);
      d.hp = d.maxHp = 1e9;
      G.enemies.push(d);
      const before = P.train.pow;
      dmgEnemy(d, 5, 0, 'ki');
      check(
        'harmless targets train nothing',
        P.train.pow === before,
        P.train.pow,
      );
    }
    fresh();
    give('wvest');
    equipItem('body', 'wvest');
    const e2 = foe();
    for (let i = 0; i < 10; i++) dmgEnemy(e2, 5, 0, 'melee');
    check(
      'weighted gear multiplies training',
      near(P.train.str, 11.5),
      P.train.str,
    );
    P.train.str = trainNeed('str') - 0.5;
    const str1 = P.str;
    dmgEnemy(e2, 5, 0, 'melee');
    equipItem('body', null);
    check(
      'training gains survive unequipping',
      P.str === str1 + 1 && stat('str') === str1 + 1,
      P.str,
    );
    P.inv = 0;
    const end0 = P.train.end;
    hitPlayer(10, 1, 0);
    check('taking a hit trains DEF', P.train.end === end0 + 2, P.train.end);

    // --- respec keeps training, refunds spent points
    fresh();
    P.pts = 3;
    P.zeni = RESPEC_COST;
    P.trained.str = 2;
    P.str += 2;
    const hp0 = P.maxHp;
    spendPoint('str');
    spendPoint('end');
    spendPoint('end');
    check(
      'spending tracks points',
      P.alloc.str === 1 && P.alloc.end === 2 && P.maxHp === hp0 + 8,
    );
    check(
      'respec refunds',
      respec() &&
        P.pts === 3 &&
        P.str === 7 &&
        P.end === 5 &&
        P.maxHp === hp0 &&
        P.zeni === 0,
      JSON.stringify([P.pts, P.str, P.end, P.maxHp, P.zeni]),
    );
    check('respec with nothing spent refuses', respec() === false);

    // --- passives
    fresh();
    give('amp', 'charm', 'sigil');
    const ki0 = kiDmg();
    equipItem('acc1', 'amp');
    check(
      'amplifier raises ki damage and cost',
      near(kiDmg(), ki0 * 1.2) && kiCost(40) === 50,
      `${kiDmg()} ${kiCost(40)}`,
    );
    equipItem('acc2', 'sigil');
    const e3 = foe();
    const rnd = Math.random;
    Math.random = () => 0;
    const hpB = e3.hp;
    dmgEnemy(e3, 10, 0, 'melee');
    Math.random = rnd;
    check('critical hits deal 1.5x', hpB - e3.hp === 15, hpB - e3.hp);
    equipItem('acc2', 'charm');
    P.hp = 1;
    P.inv = 0;
    hitPlayer(9999, 1, 0);
    check(
      'charm revives once',
      G.state === 'play' && P.hp === Math.round(P.maxHp / 2),
      `${G.state} ${P.hp}`,
    );
    P.inv = 0;
    hitPlayer(9999, 1, 0);
    check('second fall is final', G.state === 'gameover', G.state);

    // --- rewards
    fresh();
    grantReward(0);
    grantReward(0);
    check(
      'chapter reward is granted once',
      P.bag.ankle === 1 && P.got.length === 1,
      JSON.stringify(P.bag),
    );

    // --- saving and loading
    fresh();
    give('gi', 'wvest', 'wraps');
    equipItem('body', 'gi');
    equipItem('hands', 'wraps');
    P.zeni = 777;
    P.train.spd = 12.5;
    P.trained.pow = 1;
    P.alloc.end = 2;
    P.trainLeft.str = 7;
    G.saga = 3;
    const snap = JSON.stringify([
      P.equip,
      P.bag,
      P.zeni,
      P.train,
      P.trained,
      P.alloc,
      P.trainLeft,
      P.maxHp,
      P.maxKi,
      stat('str'),
    ]);
    saveGame();
    const stored = JSON.parse(localStorage.getItem('superfury.save'));
    check(
      'save is versioned',
      stored.v === SAVE_V && stored.maxHp === P.maxHp - 10,
      `${stored.v} ${stored.maxHp}`,
    );
    P.zeni = 0;
    equipItem('body', null);
    sellItem('gi');
    SAVE.data = stored;
    continueGame();
    G.dialog = null;
    check(
      'load restores gear, bag, zeni and training',
      JSON.stringify([
        P.equip,
        P.bag,
        P.zeni,
        P.train,
        P.trained,
        P.alloc,
        P.trainLeft,
        P.maxHp,
        P.maxKi,
        stat('str'),
      ]) === snap && G.saga === 3,
      JSON.stringify([P.equip, P.bag, P.zeni, P.maxHp]),
    );
    SAVE.data = {
      v: 3,
      saga: 2,
      lvl: 6,
      exp: 10,
      expNext: 300,
      pts: 1,
      str: 9,
      pow: 7,
      end: 8,
      spd: 6,
      maxHp: 172,
      maxKi: 86,
      maxForm: 2,
      kills: 30,
    };
    continueGame();
    G.dialog = null;
    check(
      'older saves load with empty gear',
      G.saga === 2 &&
        P.str === 9 &&
        P.maxHp === 172 &&
        P.zeni === 0 &&
        Object.keys(P.equip).length === 0 &&
        P.trainLeft.str === TRAIN_CAP,
      JSON.stringify([G.saga, P.str, P.maxHp, P.zeni]),
    );
    SAVE.data = {
      v: 4,
      saga: 1,
      lvl: 4,
      exp: 0,
      expNext: 200,
      pts: 0,
      str: 6,
      pow: 5,
      end: 5,
      spd: 5,
      maxHp: 136,
      maxKi: 68,
      maxForm: 2,
      zeni: -50,
      bag: { nope: 3, gi: 'x', wraps: 2.7 },
      equip: { body: 'wraps', head: 'ghost', hands: 'wraps' },
      train: 'bad',
      trained: { str: -4 },
      alloc: null,
      trainLeft: { str: 5 },
      got: 'no',
    };
    continueGame();
    G.dialog = null;
    check(
      'damaged saves are cleaned up',
      P.zeni === 0 &&
        JSON.stringify(P.bag) === '{"wraps":2}' &&
        JSON.stringify(P.equip) === '{"hands":"wraps"}' &&
        P.train.str === 0 &&
        P.trained.str === 0 &&
        P.trainLeft.str === 5 &&
        P.trainLeft.pow === TRAIN_CAP &&
        Array.isArray(P.got) &&
        stat('str') === 7,
      JSON.stringify([
        P.zeni,
        P.bag,
        P.equip,
        P.train,
        P.trained,
        P.trainLeft,
        P.got,
      ]),
    );

    // --- menu flow with key presses
    fresh();
    give('wraps');
    G.menu = true;
    Object.assign(MENU, { tab: 0, row: 0, pick: -1, note: '' });
    const press = (...codes) => {
      for (const c of codes) pressed[c] = true;
      handleMenu();
      for (const c of codes) pressed[c] = false;
    };
    press('KeyD');
    check('D moves to the equipment tab', MENU.tab === 1);
    press('KeyS');
    press('KeyS');
    press('KeyS');
    press('Enter');
    check(
      'ENTER opens the bag for the slot',
      MENU.row === 3 && MENU.pick === 0,
      `${MENU.row} ${MENU.pick}`,
    );
    press('Enter');
    check(
      'ENTER equips the choice',
      P.equip.hands === 'wraps' && MENU.pick === -1,
      JSON.stringify(P.equip),
    );
    press('KeyK');
    check('K takes it off', !P.equip.hands && P.bag.wraps === 1);
    press('KeyA');
    P.pts = 1;
    press('KeyJ');
    check('a punch press never spends a point', P.pts === 1 && MENU.tab === 0);
    press('Digit3');
    check(
      'digits still spend points',
      P.pts === 0 && P.end === 6 && P.alloc.end === 1,
    );
    refreshGear();
    return out;
  });

  await browser.close();
  let failed = errors.length;
  for (const r of results) {
    if (!r.ok) failed++;
    console.log(
      `${r.ok ? 'ok  ' : 'FAIL'} ${r.name}${r.ok ? '' : `  -> ${r.detail}`}`,
    );
  }
  for (const e of errors) console.log('PAGE ERROR', e);
  console.log(
    `${results.length - results.filter((r) => !r.ok).length}/${results.length} checks passed`,
  );
  process.exit(failed ? 1 : 0);
})();

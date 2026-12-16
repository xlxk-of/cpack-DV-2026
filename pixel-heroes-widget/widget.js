// from start.js, as it is
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const box = (x, y, w, h, ...kids) => ZStack({ align: "topLeading", width: w, height: h, frameAlign: "topLeading", offset: { x, y } }, kids);
const dice = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const dayOf = (when, zone) => {
  if (typeof when === "string" && /^\d{4}-\d{2}-\d{2}([T ][\d:.]+)?$/.test(when)) return dayAt(+when.slice(0, 4), +when.slice(5, 7), +when.slice(8, 10));
  if (typeof when === "number" && Math.abs(when) < 1e7) return when;
  const date = new Date(typeof when === "number" && when >= 1e9 && when < 4e9 ? when * 1000 : when ?? NaN), p = {};
  if (isNaN(date)) return NaN;
  for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(date)) p[type] = +value;
  return dayAt(p.year, p.month, p.day);
};
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });
const system = ({ ground = { light: "#FFFFFF", dark: "#1F1F1F" }, well = { light: "#F4F4F4", dark: "#2C2C2C" }, ink = { light: "#1A1A1A", dark: "#EFEFEF" }, gray = { light: "#1A1A1AB3", dark: "#EFEFEFB3" }, accent = ink, muted = { light: "#1A1A1A9E", dark: "#EFEFEF8C" } } = {}) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o }), pill = (label, color, { icon, font = 15, ...o }) => HStack({ spacing: 6, clip: "capsule", ...o }, icon ? Icon(icon, { font: 17, weight: "semibold", color }) : null, t(label, font, "semibold", { color, padding: { trailing: icon ? 4 : 0 } }));
  return { ground, well, ink, gray, accent, muted, t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
    main: (label, action, args, o = {}) => Button({ action, args }, pill(label, ground, { height: 40, padding: { horizontal: 16 }, background: ink, ...o })),
    quiet: (label, action, args, o = {}) => Button({ action, args }, pill(label, ink, { height: 32, padding: { horizontal: 12 }, border: { color: { color: ink, opacity: 0.2 }, width: 1 }, ...o })),
    root: { containerBackground: { linear: [ground, ground] }, tint: accent, color: ink, lineGap: 3, padding: 4, ...FULL } }; };

// The game: tap to hit, beat stages, a boss at each 5th stage brings a new hero, coins buy levels, 1 gift a day.
const P = (light, dark) => ({ light, dark }), LEFT = { maxWidth: "infinity", frameAlign: "leading" };
const GROUND = P("#FFFFFF", "#121419"), INK = P("#14161A", "#F2F3F5"), RED = P("#C92A31", "#FF6B70"), LINE = { color: { color: INK, opacity: 0.2 }, width: 1 };
const { t, second, main, quiet, gray, muted, root: base } = system({ ground: GROUND, ink: INK, gray: P("#14161AB3", "#F2F3F5B3"), muted: P("#14161A9E", "#F2F3F58C"), accent: RED });
const PAL = { k: "#1B1B2B", w: "#FFFFFF", s: "#F6C9A0", r: "#E5484D", b: "#3B82F6", g: "#3FB950", l: "#A6E36E", y: "#F5B83D", p: "#A78BFA", o: "#F2813B", n: "#8A5A3B", a: "#AEB6C4", d: "#4B5263", c: "#4FD1E0", m: "#F472B6" };
const px = s => s.split(" ");   // a sprite: 10 letters a row, each a color of PAL, a dot is air
const HEROES = [
  { name: "Knight", px: px("...rr..... ..aaaa..w. .aaaaaa.w. .akaaka.w. .aaaaaa.w. ..bbbb.yyy .abbbbasn. ..bbbb.... ..a..a.... ..k..k....") },
  { name: "Witch", px: px("....p..... ...ppp..c. ...ppp..n. .ppyypp.n. ..kssk..n. .ppppppsn. .pppppp.n. .pppppp.n. ppppppppn. pppppppp..") },
  { name: "Archer", px: px("...ggg.... ..ggggg... ..gsssg.n. ..gkskg..n ...sss...n .nlllls..n ..llll...n ..llll..n. ..n..n.... ..n..n....") },
  { name: "Ninja", px: px(".......... ..dddd.... .dddddd... .rrrrrr.r. .dksskd.r. .dddddd..a ..dddd..a. ..ddddsa.. ..d..d.... ..d..d....") },
  { name: "Robot", px: px("....y..... ....a..... ..aaaaaa.. ..acaaca.. ..aaaaaa.. ..akkkka.. .dccccccd. .dcyccccd. ..cccccc.. ..dd..dd..") },
  { name: "Dragon", px: px("..r....r.. ..rrrrrr.. .rrkrrkrr. .rrrrrrrr. ..ryyyyr.. o.rryyrr.o oorryyrroo o.rryyrr.o ..rr..rr.. ..rr..rr.r") },
];
const POWER = [1, 3, 6, 12, 25, 50], COST = [10, 30, 70, 160, 380, 900], BOSS_TAPS = 10, CROWN = px("..y.yy.y.. ..yyyyyy..");
const tri = (i, p) => 1 - Math.abs((i % p) / (p / 2) - 1);
const BIOMES = [   // 5 stages each. f and n: the height of the far and the near ridge at column i, as a share of the sky
  { name: "Meadow", foe: "Slime", px: px(".......... .......... ...mmmm... ..mwmmmm.. .mmmmmmmm. .mmkmmkmm. mmmmmmmmmm mmmmkkmmmm mmmmmmmmmm .mmmmmmmm."), sky: ["#5DB9F0", "#BFE8F7"], far: "#8FDBA8", near: "#3FAE5A", soil: "#2E8B47", edge: "#62D27A", sun: "#FFE066", f: i => 0.34 + 0.16 * Math.sin(i * 0.16 + 1) + 0.06 * Math.sin(i * 0.41), n: i => 0.16 + 0.08 * Math.sin(i * 0.11 + 4) },
  { name: "Dunes", foe: "Cactus", px: px("....m..... ...ggg.... ...ggg..g. .g.kgk..g. .g.gggggg. .ggggg.... ...ggg.... ...ggg.... ...ggg.... ..nnnnn..."), sky: ["#F08A4B", "#FAD48B"], far: "#DE9A55", near: "#BC6A33", soil: "#8F4A22", edge: "#E9B26B", sun: "#FFF3C4", f: i => 0.16 + 0.3 * Math.abs(Math.sin(i * 0.07 + 0.6)), n: i => 0.06 + 0.14 * Math.abs(Math.sin(i * 0.05 + 2)) },
  { name: "Pinewood", foe: "Bat", px: px(".......... ...p..p... p..pppp..p pp.yppy.pp pppppppppp pppppppppp p.pppppp.p ...pwwp... ....pp.... .........."), sky: ["#3E5C9A", "#9DB4DC"], far: "#2F6B5E", near: "#1F4D45", soil: "#173B33", edge: "#3C8A6B", sun: "#FFD9A0", f: i => 0.28 + 0.28 * tri(i, 8), n: i => 0.1 + 0.2 * tri(i + 3, 6) },
  { name: "Frost peaks", foe: "Ghost", px: px("...bbbb... ..bbbbbb.. .bbbbbbbb. .bbwbbwbb. .bbkbbkbb. .bbbbbbbb. .bbbkkbbb. .bbbbbbbb. .bbbbbbbb. .bb.bb.bb."), sky: ["#4C7FE0", "#CDE3FF"], far: "#F2F7FF", near: "#A9C7F0", soil: "#DCEBFF", edge: "#FFFFFF", sun: "#FFF6D6", f: i => 0.12 + 0.48 * tri(i + 4, 26), n: i => 0.08 + 0.2 * tri(i + 9, 14) },
  { name: "Ember crater", foe: "Imp", px: px("....yy.... ..o.yy.o.. ..oooooo.. ..okooko.. ..oooooo.. ...owwo... .oooooooo. ...oooo... ...o..o... ..oo..oo.."), sky: ["#3B1D36", "#C2412D"], far: "#2A1A24", near: "#1B1218", soil: "#24161C", edge: "#FF7A2F", sun: "#FFB36B", f: (i, n) => { const d = Math.abs(i - n * 0.45); return d < 2 ? 0.48 : Math.max(0.1, Math.min(0.56, 0.68 - d * 0.04)); }, n: i => 0.08 + 0.1 * tri(i, 5) },
  { name: "Night keep", foe: "Skeleton", px: px("...wwww... ..wwwwww.. ..wkwwkw.. ..wwwwww.. ...wkkw... ....ww.... .wwwwwwww. .w.wwww.w. ...w..w... ..ww..ww.."), sky: ["#2B2459", "#7A5BB8"], far: "#3D3470", near: "#251F4D", soil: "#1C183B", edge: "#5A4E9C", sun: "#F3E9FF", f: i => (i % 16 < 5 ? 0.52 : 0.3) + (i % 2 ? 0.04 : 0), n: i => 0.12 + (i % 4 < 2 ? 0.05 : 0) },
];
const isBoss = st => st % 5 === 0, biomeOf = st => Math.floor((st - 1) / 5) % BIOMES.length;
const baseHp = st => Math.round(4 * Math.pow(1.25, st - 1)), maxHp = st => baseHp(st) * (isBoss(st) ? 3 : 1), loot = st => Math.ceil(maxHp(st) * 1.2);
const hit = s => s.lv.reduce((sum, lv, i) => sum + lv * POWER[i], 0), cost = (i, lv) => COST[i] * lv;
const bestBuy = s => s.lv.reduce((best, lv, i) => (lv && cost(i, lv) <= s.coins && (best < 0 || POWER[i] / cost(i, lv) > POWER[best] / cost(best, s.lv[best])) ? i : best), -1);   // the most power for a coin
const today = ctx => dayOf(ctx.now, ctx.timeZone), canClaim = ctx => ctx.state.claimDay < today(ctx);
const giftOf = (s, streak) => Math.round(baseHp(s.stage) * 4 * (1 + Math.min(streak, 7) / 7)), nextStreak = ctx => (ctx.state.claimDay === today(ctx) - 1 ? ctx.state.streak + 1 : 1);
const fmt = (n, fine = 10) => { if (n < 1000) return String(Math.round(n)); if (n >= 1e15) return n.toExponential(1).replace("+", ""); const k = Math.floor(Math.log10(n) / 3), v = n / Math.pow(1000, k); return (v >= 100 ? Math.floor(v) : v >= 10 ? Math.floor(v * fine / 10) / (fine / 10) : Math.floor(v * fine) / fine) + " KMBT"[k]; };   // 1.84K, or with fine 1 the short 1.8K
const mix = (a, b, k) => "#" + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, "0")).join("");
const night = c => P(c, mix(c, "#0A0E2A", 0.55));   // dark mode: the same stage by night
const sprite = (rows, cell, o = {}) => Dots({ data: rows.join("").split("").map(c => (c === "." ? null : o.faint ? 0.25 : PAL[c])), columns: rows[0].length, gap: 0, shape: "square", color: INK, empty: "clear", width: rows[0].length * cell, height: rows.length * cell, ...(o.label ? { label: o.label } : {}) });
const ridge = (f, n, rows) => { const d = [["M", 0, 1]]; let last = -1;   // a skyline in steps of 1 pixel, as ONE Path
  for (let i = 0; i < n; i++) { const y = 1 - Math.round(f(i, n) * rows) / rows; if (y !== last) { if (i) d.push(["L", i / n, last]); d.push(["L", i / n, y]); last = y; } }
  return [...d, ["L", 1, last], ["L", 1, 1], ["Z"]]; };

// The stage: sky in bands, sun or moon, 2 ridges, ground, the party at the left and the enemy at the right. u: 1 pixel in points.
const scene = (ctx, w, h, u, most) => {
  const s = ctx.state, st = s.stage, B = BIOMES[biomeOf(st)], boss = isBoss(st), gh = 4 * u, sky = h - gh, n = Math.min(94, Math.round(w / u)), rows = Math.round(sky / u), r = dice(7 + biomeOf(st)), stars = [];
  const foe = boss ? [...CROWN, ...B.px.filter(row => /[^.]/.test(row))] : B.px, fc = boss ? 1.5 * u : u, fx = w - 20 - 10 * fc - u, feet = h - gh + u;
  const party = s.lv.map((lv, i) => i).filter(i => s.lv[i] > 0).sort((a, b) => s.lv[a] * POWER[a] - s.lv[b] * POWER[b]).slice(-most), lead = fx - 8 - 12 * u, step = party.length > 1 ? Math.min(11 * u, (lead - 20) / (party.length - 1)) : 0;
  for (let k = 0; k < 8; k++) { const x = Math.floor(r() * n) / n, y = Math.floor(r() * rows * 0.5) / rows; stars.push(["M", x, y], ["L", x + 1 / n, y], ["L", x + 1 / n, y + 1 / rows], ["L", x, y + 1 / rows], ["Z"]); }
  const band = (from, color) => box(0, Math.round(rows * from) * u, w, sky - Math.round(rows * from) * u, Rectangle({ fill: night(color) }));
  const hill = (f, color) => box(0, 0, w, sky, Path({ d: ridge(f, n, rows), fill: night(color), width: w, height: sky }));
  return ZStack({ align: "topLeading", width: w, height: h, label: party.map(i => HEROES[i].name).join(", ") + " against " + (boss ? "King " : "") + B.foe + " in " + B.name },
    Rectangle({ fill: night(B.sky[0]), width: w, height: h }), band(0.4, mix(B.sky[0], B.sky[1], 0.5)), band(0.68, B.sky[1]),
    box(0, 0, w, sky, Path({ d: stars, fill: P("#FFFFFF00", "#FFFFFFCC"), width: w, height: sky })),
    box(Math.round(w * 0.28 / u) * u, 2 * u, 6 * u, 6 * u, ZStack({ width: 6 * u, height: 6 * u }, Rectangle({ fill: P(B.sun, "#F4F1DE"), width: 6 * u, height: 4 * u }), Rectangle({ fill: P(B.sun, "#F4F1DE"), width: 4 * u, height: 6 * u }))),
    hill(B.f, B.far), hill(B.n, B.near),
    box(0, sky, w, gh, Rectangle({ fill: night(B.soil) })), box(0, sky, w, u, Rectangle({ fill: night(B.edge) })),
    party.map((i, j) => box(lead - (party.length - 1 - j) * step + (j === party.length - 1 && s.swing ? 2 * u : 0), feet - 10 * u, 10 * u, 10 * u, sprite(HEROES[i].px, u))),
    box(fx + (s.swing ? u : 0), feet - foe.length * fc, 10 * fc, foe.length * fc, sprite(foe, fc)));
};

const bar = (s, w, h) => { const m = maxHp(s.stage), left = Math.max(0, m - s.dmg);
  return ZStack({ align: "leading", width: w, height: h, clip: "capsule", label: "Enemy health" }, Rectangle({ fill: { color: INK, opacity: 0.15 }, width: w, height: h }), Rectangle({ fill: RED, width: Math.max(h, w * left / m), height: h, accentable: true })); };
const coin = cell => sprite(px(".yyy. yywyy yyyyy yyyyy .yyy."), cell, { label: "Coins" });
const purse = (s, font) => HStack({ spacing: 4 }, coin(3), t(fmt(s.coins), font, "semibold", { contentTransition: "numericText" }));
// Small and medium: 1 round key beside Attack. The gift of the day while it waits, else the upgrade that gives the most.
const key = ctx => { const look = { font: 17, color: INK, width: 36, height: 36, clip: "circle", border: LINE };
  return canClaim(ctx) ? Button({ action: "claim", style: "plain" }, Icon("gift", { label: "Claim the daily gift", ...look })) : Button({ action: "upgrade", style: "plain", hidden: bestBuy(ctx.state) < 0 }, Icon("arrow-fat-up", { label: "Upgrade a hero", ...look })); };
// A hero on the shelf: a key that buys 1 level, or the shadow of one who joins after a boss.
const card = (ctx, i, cw) => { const s = ctx.state, lv = s.lv[i], H = HEROES[i], c = cost(i, lv), col = { spacing: 2, width: cw, height: 80 };
  if (!lv) return VStack(col, sprite(H.px, 3, { faint: true, label: H.name + ", joins after the boss of stage " + 5 * i }), Icon("lock", { font: 17, color: muted, height: 20 }), HStack({ spacing: 2, height: 20 }, Icon("skull", { font: 17, color: muted }), second(String(5 * i), 13)));
  return Button({ action: "upgrade", args: { i }, style: "plain", hidden: s.coins < c }, VStack({ ...col, cornerRadius: 12, border: LINE }, sprite(H.px, 3, { label: "Upgrade " + H.name }), t("Lv " + lv, 13, "semibold", { height: 16, minScale: 0.7 }), HStack({ spacing: 3, height: 20 }, coin(2), second(fmt(c, 1), 13, { minScale: 0.7 })))); };
const gift = ctx => { const s = ctx.state;
  return canClaim(ctx) ? quiet("Daily +" + fmt(giftOf(s, nextStreak(ctx))), "claim", undefined, { icon: "gift", font: 13, width: 128, padding: 0 })
    : VStack({ align: "trailing", spacing: 0, width: 128, height: 32 }, t("Day " + s.streak + " streak", 13, "semibold"), second("Gift tomorrow", 13)); };
// The 5 stages of this land as tiles: beaten, now, to come, and the boss at the end.
const road = (ctx, w) => { const s = ctx.state, st = s.stage, first = st - (st - 1) % 5, tw = (w - 32) / 5;
  return VStack({ align: "leading", spacing: 8 }, t("Road to the boss", 15, "semibold", { height: 18, ...LEFT }),
    HStack({ spacing: 8, height: 40 }, [0, 1, 2, 3, 4].map(k => { const n = first + k, done = n < st, ink = n <= st ? GROUND : gray;
      return ZStack({ width: tw, height: 40, background: n === st ? RED : done ? INK : { color: INK, opacity: 0.15 }, cornerRadius: 10 }, done ? Icon("check", { font: 17, color: ink, label: "Stage " + n + " beaten" }) : k === 4 ? Icon("skull", { font: 17, color: ink, label: "Boss, stage " + n }) : t(String(n), 15, "semibold", { color: ink })); })),
    HStack({ height: 16 }, second(BIOMES[(biomeOf(st) + 1) % BIOMES.length].name + " from stage " + (first + 5), 13, LEFT), second((s.days[today(ctx)] || 0) + " beaten today", 13))); };

widget = {
  layout: 2,
  initialState: { stage: 1, dmg: 0, taps: 0, coins: 0, lv: [1, 0, 0, 0, 0, 0], swing: 0, note: "", claimDay: 0, streak: 0, days: {} },
  refreshMinutes: 720,
  timeline(ctx) { return midnights(ctx.now); },   // the gift of the day comes at midnight
  extraWide: ctx => widget.render(ctx),
  actions: {
    attack(ctx) { const s = ctx.state, st = s.stage, boss = isBoss(st), day = today(ctx);
      s.swing = s.swing ? 0 : 1; s.dmg += hit(s); s.note = "";
      if (s.dmg >= maxHp(st)) { const gain = loot(st), h = st / 5; s.coins += gain; s.note = "+" + fmt(gain) + " coins";
        if (boss && h < HEROES.length && !s.lv[h]) { s.lv[h] = 1; s.note = HEROES[h].name + " joined"; }
        s.days = Object.fromEntries(Object.entries({ ...s.days, [day]: (s.days[day] || 0) + 1 }).filter(([d]) => d > day - 14));   // the log by day
        s.stage = Math.min(999, st + 1); s.dmg = 0; s.taps = 0;
      } else if (boss && ++s.taps >= BOSS_TAPS) { s.stage = st - 1; s.dmg = 0; s.taps = 0; s.note = "Boss escaped"; } },   // back 1 stage to earn coins
    upgrade(ctx, args) { const s = ctx.state, i = args?.i ?? bestBuy(s); if (!(i >= 0) || !s.lv[i]) return; const c = cost(i, s.lv[i]); if (s.coins < c) return;
      s.coins -= c; s.lv[i]++; s.note = HEROES[i].name + " level " + s.lv[i]; },
    claim(ctx) { const s = ctx.state; if (!canClaim(ctx)) return; const streak = nextStreak(ctx), gain = giftOf(s, streak);
      s.streak = streak; s.claimDay = today(ctx); s.coins += gain; s.note = "Gift +" + fmt(gain) + " coins"; },
  },
  render(ctx) {
    const W = ctx.width, H = ctx.height, f = ctx.family, s = ctx.state, st = s.stage, boss = isBoss(st), m = maxHp(st), left = Math.max(0, m - s.dmg), hits = BOSS_TAPS - s.taps;
    const root = { ...base, fullBleed: true, padding: 0, spacing: 0 }, name = (boss ? "King " : "") + BIOMES[biomeOf(st)].foe;
    const attack = main("Attack", "attack", undefined, { height: 36, maxWidth: "infinity", padding: { horizontal: 8 } });
    if (f === "small")
      return VStack(root, scene(ctx, W, 68, 3, 1),
        VStack({ spacing: 8, padding: { horizontal: 20, top: 8, bottom: 16 }, ...FULL },
          VStack({ spacing: 4 }, HStack({ height: 16 }, t((boss ? "Boss " : "Stage ") + st, 13, "semibold", LEFT), second(boss ? hits + " hits" : fmt(left) + " HP", 13)), bar(s, W - 40, 6)),
          HStack({ spacing: 8, height: 36, margin: { horizontal: -4 } }, key(ctx), attack)));
    if (f === "medium") { const sw = Math.round(W / 2), cw = W - sw - 36;
      return HStack(root, scene(ctx, sw, H, 4, 2),
        VStack({ align: "leading", spacing: 5, padding: { leading: 16, trailing: 20, top: 20, bottom: 16 }, ...FULL },
          HStack({ height: 20 }, second("Stage " + st, 15, LEFT), purse(s, 15)),
          t(name, 17, "semibold", { height: 20, minScale: 0.8, ...LEFT }), bar(s, cw, 6),
          second(s.note || (boss ? hits + " hits left" : fmt(left) + " of " + fmt(m) + " HP"), 13, { height: 16, minScale: 0.8, ...LEFT }),
          Spacer({ minLength: 0 }), HStack({ spacing: 8, height: 36, margin: { trailing: -4 } }, key(ctx), attack))); }
    const wide = f === "extraWide", tall = f === "extraLarge", gap = tall ? 12 : 10, w = wide ? W - Math.round(W / 2) - 36 : W - 40;
    const panel = [
      VStack({ spacing: 6 }, HStack({ height: 20 }, t("Stage " + st + " \u00B7 " + name, 15, "semibold", { minScale: 0.8, ...LEFT }), purse(s, 15)), bar(s, w, 8),
        HStack({ height: 16 }, second(s.note || (boss ? fmt(left) + " HP, " + hits + " hits left" : fmt(left) + " of " + fmt(m) + " HP"), 13, LEFT), second(fmt(hit(s)) + " per hit", 13))),
      HStack({ spacing: 6, height: 80, margin: { horizontal: -4 } }, HEROES.map((hero, i) => card(ctx, i, (w - 22) / 6))),
      wide || tall ? road(ctx, w) : null, Spacer({ minLength: 0 }),
      HStack({ spacing: 8, height: 44, margin: { horizontal: -4 } }, main("Attack", "attack", undefined, { icon: "sword", height: 44, maxWidth: "infinity" }), gift(ctx))];
    if (wide) return HStack(root, scene(ctx, Math.round(W / 2), H, 6, 6), VStack({ spacing: gap, padding: { leading: 16, trailing: 20, top: 20, bottom: 16 }, ...FULL }, panel));
    return VStack(root, scene(ctx, W, tall ? 200 : 120, tall ? 5 : 4, 6), VStack({ spacing: gap, padding: { horizontal: 20, top: gap, bottom: 16 }, ...FULL }, panel));
  },
};

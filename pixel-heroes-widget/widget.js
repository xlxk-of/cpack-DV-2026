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
const count = (n, one, many = one + "s") => n + " " + (+n === 1 ? one : many);
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });
const F35 = { 0: "75557", 1: "26227", 2: "71747", 3: "71717", 4: "55711", 5: "74717", 6: "74757", 7: "71111", 8: "75757", 9: "75717", ":": "02020", "-": "00700" };
const pixels = (text, { on = 1, off = null, shadow = null, fine = shadow ? 2 : 1 } = {}) => { const cs = (String(text) || " ").split("").map(c => F35[c] || "00000"), e = shadow ? 1 : 0, own = Math.max(0, cs.length * 4 - 1) * fine, data = [];
  const lit = (r, i) => { const y = Math.floor(r / fine), x = Math.floor(i / fine); return r >= 0 && y < 5 && i >= 0 && i < own && x % 4 < 3 && (+cs[Math.floor(x / 4)][y] >> (2 - x % 4) & 1) === 1; };
  for (let r = 0; r < 5 * fine + e; r++) for (let i = 0; i < own + e; i++) data.push(lit(r, i) ? on : shadow && lit(r - 1, i - 1) ? shadow : off);
  return { data, columns: own + e, rows: 5 * fine + e }; };
const system = ({ ground = { light: "#FFFFFF", dark: "#1F1F1F" }, well = { light: "#F4F4F4", dark: "#2C2C2C" }, ink = { light: "#1A1A1A", dark: "#EFEFEF" }, gray = { light: "#1A1A1AB3", dark: "#EFEFEFB3" }, accent = ink, muted = { light: "#1A1A1A9E", dark: "#EFEFEF8C" } } = {}) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o });
  return { ground, well, ink, gray, accent, muted, t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
    root: { containerBackground: { linear: [ground, ground] }, tint: accent, color: ink, lineGap: 3, padding: 4, ...FULL } }; };

// The game: tap the stage to hit, beat stages, a boss at each 5th stage drops a loot box. Boxes hold heroes: new ones join, repeats level up.
// Up to 3 heroes fight as the team. Coins buy levels. Coming back pays: the daily gift (a bigger one each 7th day in a row), the camp that earns while you are away,
// a hero in training who comes back stronger, and 3 new quests each day.
const P = (light, dark) => ({ light, dark }), LEFT = { maxWidth: "infinity", frameAlign: "leading" };
const GROUND = P("#FFFFFF", "#121419"), INK = P("#14161A", "#F2F3F5"), RED = P("#C92A31", "#FF6B70"), LINE = { color: { color: INK, opacity: 0.2 }, width: 1 };
const { t, second, gray, muted, root: base } = system({ ground: GROUND, ink: INK, gray: P("#14161AB3", "#F2F3F5B3"), muted: P("#14161A9E", "#F2F3F58C"), accent: RED });
const PAL = { k: "#1B1B2B", w: "#FFFFFF", s: "#F6C9A0", r: "#E5484D", b: "#3B82F6", g: "#3FB950", l: "#A6E36E", y: "#F5B83D", p: "#A78BFA", o: "#F2813B", n: "#8A5A3B", a: "#AEB6C4", d: "#4B5263", c: "#4FD1E0", m: "#F472B6" };
const px = s => s.split(" ");   // a sprite: 10 letters a row, each a color of PAL, a dot is air
const RARE = ["Common", "Rare", "Epic"], RCOL = [gray, P("#1E5FBF", "#7FB2FF"), P("#7A3DC8", "#C9A6FF")];
const HEROES = [   // atk: power per level. cost: coins for the next level, times the level
  { name: "Knight", r: 0, atk: 1, cost: 10, px: px("...rr..... ..aaaa..w. .aaaaaa.w. .akaaka.w. .aaaaaa.w. ..bbbb.yyy .abbbbasn. ..bbbb.... ..a..a.... ..k..k....") },
  { name: "Witch", r: 0, atk: 3, cost: 30, px: px("....p..... ...ppp..c. ...ppp..n. .ppyypp.n. ..kssk..n. .ppppppsn. .pppppp.n. .pppppp.n. ppppppppn. pppppppp..") },
  { name: "Archer", r: 1, atk: 6, cost: 70, px: px("...ggg.... ..ggggg... ..gsssg.n. ..gkskg..n ...sss...n .nlllls..n ..llll...n ..llll..n. ..n..n.... ..n..n....") },
  { name: "Ninja", r: 1, atk: 12, cost: 160, px: px(".......... ..dddd.... .dddddd... .rrrrrr.r. .dksskd.r. .dddddd..a ..dddd..a. ..ddddsa.. ..d..d.... ..d..d....") },
  { name: "Robot", r: 2, atk: 25, cost: 380, px: px("....y..... ....a..... ..aaaaaa.. ..acaaca.. ..aaaaaa.. ..akkkka.. .dccccccd. .dcyccccd. ..cccccc.. ..dd..dd..") },
  { name: "Dragon", r: 2, atk: 50, cost: 900, px: px("..r....r.. ..rrrrrr.. .rrkrrkrr. .rrrrrrrr. ..ryyyyr.. o.rryyrr.o oorryyrroo o.rryyrr.o ..rr..rr.. ..rr..rr.r") },
  { name: "Monk", r: 0, atk: 2, cost: 20, px: px(".......... ...ssss... ..ssssss.. ..skssks.. ..ssssss.. ...ssss... .oooooooo. s.oyooyo.s ..oooooo.. ..k....k..") },
  { name: "Pirate", r: 0, atk: 4, cost: 40, px: px("..dddddd.. .dddwwddd. ..ssssss.. ..skssdd.. ..ssssss.. ...rrrr..a ..nnnnnn.a .snnnnnnsa ..nn..nn.. ..kk..kk..") },
  { name: "Golem", r: 1, atk: 10, cost: 140, px: px("..aaaaaa.. .aaaaaaaa. .acaaaaca. .aaaaaaaa. aaddddddaa aaaaaaaaaa a.aaaaaa.a ..aaaaaa.. ..aa..aa.. .ddd..ddd.") },
  { name: "Fairy", r: 1, atk: 8, cost: 110, px: px("....yy.... ...ssss... cc.skks.cc ccc.ss.ccc .cc.mm.cc. ...mmmm... ..mmmmmm.. ...mmmm... ....ss.... ....ss....") },
  { name: "Samurai", r: 2, atk: 30, cost: 600, px: px("...dddd... ..dddddd.w ..ssssss.w ..skssks.w ..ssssss.w .bbbbbbbbn .bbrrbbb.. ..bbbbbb.. ..b....b.. ..k....k..") },
  { name: "Phoenix", r: 2, atk: 40, cost: 750, px: px("....y..... ...yoy.... ..yorry... y.orkro..y oyorrrroyo .ooryyroo. ..oryyro.. ...oyyo... ....oo.... ...o..o...") },
];
const CROWN = px("..y.yy.y.. ..yyyyyy.."), CHEST = px(".nnnnnnnn. nyyyyyyyyn nnnnnnnnnn nynnyynnyn nnnnyynnnn nynnnnnnyn nynnnnnnyn nnnnnnnnnn"), BOSS_TAPS = 10;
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
const L = s => HEROES.map((_, i) => (s.lv || [])[i] || 0);   // the level of each hero, 0 if not found yet
const power = (s, i) => HEROES[i].atk * L(s)[i], cost = (i, lv) => HEROES[i].cost * lv;
const teamOf = s => { const lv = L(s), mine = (s.team || []).filter(i => lv[i] > 0).slice(0, 3); return mine.length ? mine : lv.map((_, i) => i).filter(i => lv[i]).sort((a, b) => power(s, b) - power(s, a)).slice(0, 3); };
const hit = s => teamOf(s).reduce((sum, i) => sum + power(s, i), 0);
const bestBuy = s => L(s).reduce((best, lv, i) => (lv && cost(i, lv) <= s.coins && (best < 0 || HEROES[i].atk / cost(i, lv) > HEROES[best].atk / cost(best, L(s)[best])) ? i : best), -1);   // the most power for a coin
const boxPrice = s => 80 + 40 * (s.opened || 0);
const today = ctx => dayOf(ctx.now, ctx.timeZone), canClaim = ctx => ctx.state.claimDay < today(ctx);
const giftOf = (s, streak) => Math.round(baseHp(s.stage) * 4 * (1 + Math.min(streak, 7) / 7)), nextStreak = ctx => (ctx.state.claimDay === today(ctx) - 1 ? ctx.state.streak + 1 : 1);
const fmt = (n, fine = 10) => { if (n < 1000) return String(Math.round(n)); if (n >= 1e15) return n.toExponential(1).replace("+", ""); const k = Math.floor(Math.log10(n) / 3), v = n / Math.pow(1000, k); return (v >= 100 ? Math.floor(v) : v >= 10 ? Math.floor(v * fine / 10) / (fine / 10) : Math.floor(v * fine) / fine) + " KMBT"[k]; };
const mix = (a, b, k) => "#" + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, "0")).join("");
const night = c => P(c, mix(c, "#0A0E2A", 0.55));   // dark mode: the same stage by night
const anim = (value, curve = "snappy", duration = 0.35) => ({ animation: { curve, duration, value } });
const sprite = (rows, cell, o = {}) => Dots({ data: rows.join("").split("").map(c => (c === "." ? null : o.faint ? 0.25 : PAL[c])), columns: rows[0].length, gap: 0, shape: "square", color: INK, empty: "clear", width: rows[0].length * cell, height: rows.length * cell, ...(o.label ? { label: o.label } : {}) });
const walk = (rows, k) => (k ? [...rows.slice(0, 8), ...rows.slice(8).map(r => "." + r.slice(0, 9))] : rows);   // 2 frames: the feet step
const at = (x, y, w, h, o, ...kids) => ZStack({ align: "topLeading", width: w, height: h, frameAlign: "topLeading", offset: { x, y }, ...o }, kids);
const ridge = (f, n, rows) => { const d = [["M", 0, 1]]; let last = -1;   // a skyline in steps of 1 pixel, as ONE Path
  for (let i = 0; i < n; i++) { const y = 1 - Math.round(f(i, n) * rows) / rows; if (y !== last) { if (i) d.push(["L", i / n, last]); d.push(["L", i / n, y]); last = y; } }
  return [...d, ["L", 1, last], ["L", 1, 1], ["Z"]]; };

// Coming back: the camp, training, quests. Each has its own clock, so a visit later in the day finds something new.
const HOUR = 3600000, CAMP_CAP = 12, CAMP_STEP = 4, TRAIN_H = 8, TRAIN_LV = 2;
const QUESTS = [{ k: "hits", n: 50, text: "Tap 50 times", icon: "hand-tap" }, { k: "stages", n: 5, text: "Beat 5 stages", icon: "flag" }, { k: "boss", n: 1, text: "Beat a boss", icon: "crown" }, { k: "boxes", n: 1, text: "Open a box", icon: "package" }, { k: "ups", n: 3, text: "Upgrade 3 times", icon: "arrow-fat-up" }];
const questsOf = day => [day % 5, (day + 1) % 5, (day + 3) % 5].map(i => QUESTS[i]);   // 3 a day, a new mix each day
const qOf = ctx => { const q = ctx.state.q, d = today(ctx); return q && q.day === d ? q : { day: d, hits: 0, stages: 0, boss: 0, boxes: 0, ups: 0, got: [] }; };
const bump = (ctx, k) => { const q = qOf(ctx); q[k]++; ctx.state.q = q; };
const prize = (s, Q) => (Q.k === "boss" ? "1 box" : fmt(giftOf(s, 1)) + " coins");
const campRate = s => Math.max(5, Math.round(hit(s) * 4)), campHours = ctx => (ctx.state.campAt ? Math.min(CAMP_CAP, CAMP_STEP * Math.floor((ctx.now - ctx.state.campAt) / HOUR / CAMP_STEP)) : 0), campCoins = ctx => campHours(ctx) * campRate(ctx.state);   // the camp pays in 4-hour shifts
const pupil = s => { const lv = L(s); return lv.map((l, i) => i).filter(i => lv[i]).sort((a, b) => lv[a] - lv[b])[0]; };   // the hero with the lowest level trains
const trainDone = ctx => ctx.state.trainEnd > 0 && ctx.now >= ctx.state.trainEnd;
const readyOf = ctx => { const q = qOf(ctx); return questsOf(q.day).filter(Q => q[Q.k] >= Q.n && !q.got.includes(Q.k)).length + (trainDone(ctx) || !ctx.state.trainEnd ? 1 : 0) + (campHours(ctx) > 0 ? 1 : 0); };
const clock = (ctx, ms) => formatOf(ctx.locale, { hour: "numeric", minute: "2-digit", hour12: ctx.units.hours === 12, timeZone: ctx.timeZone }).format(new Date(ms));

// The stage. The land slides in when it changes, the heroes step and lunge, the enemy recoils, a slash and the damage pop up, a new enemy walks in.
const scene = (ctx, w, h, u) => {
  const s = ctx.state, st = s.stage, bi = biomeOf(st), B = BIOMES[bi], boss = isBoss(st), gh = 4 * u, sky = h - gh, n = Math.min(94, Math.round(w / u)), rows = Math.round(sky / u), r = dice(7 + bi), stars = [], hits = s.hits || 0, fresh = ctx.now - (s.hitAt || 0) < 60000;
  const foe = boss ? [...CROWN, ...B.px.filter(row => /[^.]/.test(row))] : B.px, fc = boss ? 1.5 * u : u, fx = w - 20 - 10 * fc - u, feet = h - gh + u, fh = foe.length * fc;
  const party = teamOf(s).slice().sort((a, b) => power(s, a) - power(s, b)), lead = fx - 8 - 12 * u, step = party.length > 1 ? Math.min(11 * u, (lead - 20) / (party.length - 1)) : 0;
  for (let k = 0; k < 8; k++) { const x = Math.floor(r() * n) / n, y = Math.floor(r() * rows * 0.5) / rows; stars.push(["M", x, y], ["L", x + 1 / n, y], ["L", x + 1 / n, y + 1 / rows], ["L", x, y + 1 / rows], ["Z"]); }
  const band = (from, color) => box(0, Math.round(rows * from) * u, w, sky - Math.round(rows * from) * u, Rectangle({ fill: night(color) }));
  const hill = (f, color) => box(0, 0, w, sky, Path({ d: ridge(f, n, rows), fill: night(color), width: w, height: sky }));
  const dmg = pixels(String(Math.min(s.lastHit || 0, 99999)), { on: "#FFFFFF", shadow: "#1B1B2B" }), ph = 5 * u, pw = ph / dmg.rows * dmg.columns;
  return ZStack({ align: "topLeading", frameAlign: "topLeading", width: w, height: h, label: party.map(i => HEROES[i].name).join(", ") + " against " + (boss ? "King " : "") + B.foe + " in " + B.name },
    at(0, 0, w, h, { id: "land" + bi, transition: "push:trailing", animation: { curve: "smooth", duration: 0.8 } },
      Rectangle({ fill: night(B.sky[0]), width: w, height: h }), band(0.4, mix(B.sky[0], B.sky[1], 0.5)), band(0.68, B.sky[1]),
      box(0, 0, w, sky, Path({ d: stars, fill: P("#FFFFFF00", "#FFFFFFCC"), width: w, height: sky })),
      box(Math.round(w * 0.28 / u) * u, 2 * u, 6 * u, 6 * u, ZStack({ width: 6 * u, height: 6 * u }, Rectangle({ fill: P(B.sun, "#F4F1DE"), width: 6 * u, height: 4 * u }), Rectangle({ fill: P(B.sun, "#F4F1DE"), width: 4 * u, height: 6 * u }))),
      hill(B.f, B.far), hill(B.n, B.near), box(0, sky, w, gh, Rectangle({ fill: night(B.soil) })), box(0, sky, w, u, Rectangle({ fill: night(B.edge) }))),
    party.map((i, j) => { const k = (hits + j) % 2, front = j === party.length - 1;
      return at(lead - (party.length - 1 - j) * step + (front && fresh && s.swing ? 2 * u : 0), feet - 10 * u - (k ? u : 0), 10 * u, 10 * u, { id: "h" + i, transition: "move:leading", ...anim(hits) }, sprite(walk(HEROES[i].px, k), u)); }),
    at(fx + (fresh && s.swing ? u : 0), feet - fh, 10 * fc, fh, { id: "foe" + st, transition: "move:trailing", ...anim(hits, "bouncy", 0.4) }, sprite(foe, fc)),
    fresh ? at(fx - u, feet - fh, 10 * fc + 2 * u, fh, { id: "s" + hits, transition: "opacity", ...anim(hits, "easeOut", 0.3) }, Path({ d: s.swing ? [["M", 0, 0.1], ["L", 1, 0.9]] : [["M", 1, 0.1], ["L", 0, 0.9]], stroke: "#FFFFFF", lineWidth: u, lineCap: "square", width: 10 * fc + 2 * u, height: fh })) : null,
    fresh && s.lastHit ? at(Math.min(fx + 5 * fc - pw / 2, w - 20 - pw), Math.max(2 * u, feet - fh - ph - 3 * u), pw, ph, { id: "d" + hits, transition: "push:bottom", ...anim(hits, "bouncy", 0.5) }, Dots({ data: dmg.data, columns: dmg.columns, gap: 0, shape: "square", empty: "clear", width: pw, height: ph, label: "Hit for " + s.lastHit })) : null,
    canClaim(ctx) ? at(20, 2 * u, 10 * u * 0.6, 8 * u * 0.6, { transition: "scale" }, sprite(CHEST, u * 0.6, { label: "Daily gift ready" })) : null);
};

const bar = (s, w, h) => { const m = maxHp(s.stage), left = Math.max(0, m - s.dmg);
  return ZStack({ align: "leading", width: w, height: h, clip: "capsule", label: "Enemy health" }, Rectangle({ fill: { color: INK, opacity: 0.15 }, width: w, height: h }), Rectangle({ fill: RED, width: Math.max(h, w * left / m), height: h, accentable: true, ...anim(s.dmg + "/" + s.stage, "smooth", 0.4) })); };
const coin = cell => sprite(px(".yyy. yywyy yyyyy yyyyy .yyy."), cell, { label: "Coins" });
const purse = (s, font) => HStack({ spacing: 4 }, coin(font > 13 ? 3 : 2.4), t(fmt(s.coins), font, "semibold", { contentTransition: "numericText" }));
const round = (icon, label, action, args, o = {}) => Button({ action, args, style: "plain" }, Icon(icon, { label, font: 17, color: INK, width: 32, height: 32, clip: "circle", border: LINE, ...o }));
const pill = (label, action, args, ready, name) => Button({ action, args, style: "plain", hidden: !ready }, t(label, 13, "semibold", { height: 32, padding: { horizontal: 12 }, border: LINE, clip: "capsule", label: label + ", " + name }));
const viewOf = ctx => (ctx.state.view || {})[ctx.family] || (ctx.family === "medium" ? "battle" : "team");
const order = s => { const lv = L(s); return HEROES.map((_, i) => i).sort((a, b) => (lv[b] > 0) - (lv[a] > 0) || power(s, b) - power(s, a) || HEROES[b].r - HEROES[a].r); };
// A hero row: the sprite, its name, level and stats, then team and upgrade keys.
const row = (ctx, i, rh) => { const s = ctx.state, lv = L(s)[i], H = HEROES[i], own = lv > 0, inTeam = teamOf(s).includes(i), c = cost(i, lv || 1), away = s.trainEnd > 0 && s.trainee === i;
  return HStack({ spacing: 8, height: rh, maxWidth: "infinity" }, sprite(walk(H.px, (s.hits || 0) % 2 && inTeam ? 1 : 0), 2.4, { faint: !own, label: H.name }),
    VStack({ align: "leading", spacing: 2, ...LEFT }, t(own ? H.name + " \u00B7 Lv " + lv : H.name, 13, "semibold", { contentTransition: "numericText" }), second(own ? "ATK " + fmt(power(s, i)) + " \u00B7 " + (away ? "training" : RARE[H.r]) : RARE[H.r] + " \u00B7 in boxes", 13, { color: own ? gray : RCOL[H.r] })),
    Button({ action: "team", args: { i }, style: "plain", hidden: !own }, Icon(inTeam ? "check-circle" : "plus-circle", { font: 17, style: inTeam ? "fill" : undefined, color: INK, width: 32, height: 32, label: (inTeam ? "In the team: " : "Add to the team: ") + H.name, effect: { value: inTeam } })),
    Button({ action: "upgrade", args: { i }, style: "plain", hidden: !own || s.coins < c }, HStack({ spacing: 3, height: 32, padding: { horizontal: 8 }, border: LINE, clip: "capsule", label: "Upgrade " + H.name + " for " + fmt(c) + " coins" }, coin(2), t(fmt(c, 1), 13, "semibold")))); };
const heroList = (ctx, rh, pad) => { const s = ctx.state, found = L(s).filter(Boolean).length;
  return List({ id: "heroes", spacing: 0 }, Header({ height: 32, padding: { trailing: pad } }, t("Heroes \u00B7 " + found + " of " + HEROES.length, 15, "semibold", { maxWidth: "infinity", frameAlign: "leading", minScale: 0.8 })), order(s).map(i => row(ctx, i, rh))); };
// The daily list: the streak calendar, the camp, training and the 3 quests of today.
const drow = (rh, icon, title, meta, button) => HStack({ spacing: 8, height: rh, maxWidth: "infinity" }, Icon(icon, { font: 20, style: "duotone", color: INK, fill: "#F5B83D", width: 28, height: 28 }), VStack({ align: "leading", spacing: 2, ...LEFT }, t(title, 13, "semibold"), meta), button);
const dailyList = (ctx, rh, pad) => { const s = ctx.state, q = qOf(ctx), got = !canClaim(ctx), day7 = got ? (s.streak - 1) % 7 + 1 : (nextStreak(ctx) - 1) % 7, hours = campHours(ctx), away = s.trainEnd > 0, done = trainDone(ctx), who = away ? s.trainee : pupil(s);
  return List({ id: "daily", spacing: 0 }, Header({ height: 32, padding: { trailing: pad } }, t("Daily \u00B7 " + count(readyOf(ctx), "reward") + " ready", 15, "semibold", { maxWidth: "infinity", frameAlign: "leading", minScale: 0.8 })),
    drow(rh, "calendar-check", got ? "Streak \u00B7 day " + s.streak : "Gift waits for a tap", Dots({ data: [0, 1, 2, 3, 4, 5, 6].map(k => (k < day7 ? 1 : 0)), columns: 7, gap: 0.4, shape: "rounded", color: RED, width: 84, height: 10, label: day7 + " of 7 days, day 7 brings 3 boxes", ...anim(day7, "bouncy", 0.6) }), pill("Gift", "attack", undefined, false, "the gift")),
    drow(rh, "tent", "Camp \u00B7 " + fmt(campRate(s)) + " an hour", second(hours >= CAMP_CAP ? "Full: " + fmt(campCoins(ctx)) + " coins" : fmt(campCoins(ctx)) + " coins, " + hours + " of " + CAMP_CAP + " h", 13, { contentTransition: "numericText" }), pill("Collect", "collect", undefined, hours > 0, "the camp coins")),
    drow(rh, "barbell", who == null ? "Training" : (away ? "Training " : "Train ") + HEROES[who].name, second(!away ? "+" + TRAIN_LV + " levels in " + TRAIN_H + " h" : done ? "Back: +" + TRAIN_LV + " levels" : "Back at " + clock(ctx, s.trainEnd), 13), pill(away ? "Done" : "Train", "train", undefined, who != null && (!away || done), "training")),
    questsOf(q.day).map(Q => { const n = Math.min(Q.n, q[Q.k]), mine = q.got.includes(Q.k);
      return drow(rh, Q.icon, Q.text, second(mine ? "Claimed" : n + " of " + Q.n + " \u00B7 " + prize(s, Q), 13, { contentTransition: "numericText" }), pill("Claim", "quest", { k: Q.k }, n >= Q.n && !mine, Q.text)); })); };
// The team: 3 cards with stats, and the best upgrade.
const teamTab = (ctx, w, C) => { const s = ctx.state, team = teamOf(s), cw = (w - 16) / 3, cell = C > 150 ? 5 : 2.4, b = bestBuy(s);
  const card = k => { const i = team[k]; if (i == null) return VStack({ spacing: 2, width: cw, height: 10 * cell + 36 }, Icon("plus", { font: 17, color: muted, label: "Empty team slot" }), second("Open slot", 13));
    return VStack({ spacing: 2, width: cw, id: "c" + i, transition: "push:bottom", ...anim(i, "smooth", 0.5) }, sprite(walk(HEROES[i].px, ((s.hits || 0) + k) % 2), cell, { label: HEROES[i].name }), t(HEROES[i].name, 13, "semibold", { height: 16 }), second("Lv " + L(s)[i] + " \u00B7 ATK " + fmt(power(s, i)), 13, { height: 16, minScale: 0.7 })); };
  return VStack({ spacing: 6, width: w, height: C }, HStack({ spacing: 8 }, [0, 1, 2].map(card)), Spacer({ minLength: 0 }),
    C > 150 ? second("Camp " + fmt(campCoins(ctx)) + " coins \u00B7 " + count(readyOf(ctx), "daily reward") + " ready", 13, { height: 16, ...LEFT }) : null,
    HStack({ height: 32 }, second("Team power " + fmt(hit(s)), 13, { contentTransition: "numericText", ...LEFT }),
      Button({ action: "upgrade", style: "plain", hidden: b < 0 }, HStack({ spacing: 4, height: 32, padding: { horizontal: 12 }, border: LINE, clip: "capsule", label: "Upgrade the best buy" }, Icon("arrow-fat-up", { font: 17, color: INK }), t(b < 0 ? "Upgrade" : HEROES[b].name + " \u00B7 " + fmt(cost(b, L(s)[b]), 1), 13, "semibold"))))); };
// The loot box: open one you have, or buy one. What came out jumps up in its place.
const lootTab = (ctx, w, C, pad = 0) => { const s = ctx.state, rv = s.reveal, price = boxPrice(s), boxes = s.boxes || 0, can = boxes > 0 || s.coins >= price, cell = Math.min(8, Math.floor((C - 8) / 10));
  return HStack({ spacing: 16, width: w, height: C },
    ZStack({ width: 10 * cell, height: 10 * cell, id: "r" + (rv ? rv.n : 0), transition: "scale", ...anim(rv ? rv.n : 0, "bouncy", 0.7) }, rv ? sprite(HEROES[rv.i].px, cell, { label: HEROES[rv.i].name }) : sprite(CHEST, cell, { label: "Loot box" })),
    VStack({ align: "leading", spacing: 4, ...FULL, frameAlign: "leading" },
      t(rv ? (rv.isNew ? "New hero!" : "Level up!") : "Loot box", 15, "semibold", { padding: { trailing: pad } }),
      second(rv ? HEROES[rv.i].name + " \u00B7 " + RARE[HEROES[rv.i].r] : "A random hero", 13, rv ? { color: RCOL[HEROES[rv.i].r] } : {}),
      second(count(boxes, "box", "boxes") + " to open", 13, { contentTransition: "numericText" }), Spacer({ minLength: 0 }),
      Button({ action: "open", style: "plain", hidden: !can }, t(boxes ? "Open box" : "Buy box \u00B7 " + fmt(price), 15, "semibold", { color: GROUND, background: INK, height: 36, maxWidth: "infinity", clip: "capsule", margin: { trailing: -4, bottom: -4 } })))); };
const stats = (ctx, w) => { const s = ctx.state, st = s.stage, boss = isBoss(st), m = maxHp(st), left = Math.max(0, m - s.dmg), name = (boss ? "King " : "") + BIOMES[biomeOf(st)].foe;
  return VStack({ spacing: 6 }, HStack({ height: 20 }, t("Stage " + st + " \u00B7 " + name, 15, "semibold", { minScale: 0.8, ...LEFT }), purse(s, 15)), bar(s, w, 8),
    HStack({ height: 16 }, second(s.note || (boss ? fmt(left) + " HP, " + (BOSS_TAPS - s.taps) + " hits left" : fmt(left) + " of " + fmt(m) + " HP"), 13, { minScale: 0.8, ...LEFT }), second(fmt(hit(s)) + " per hit", 13, { contentTransition: "numericText" }))); };
const tabs = ctx => { const boxes = ctx.state.boxes || 0, ready = readyOf(ctx);
  return HStack({ spacing: 6, height: 32, margin: { horizontal: -4 } }, [["team", "Team"], ["heroes", "Heroes"], ["loot", "Loot" + (boxes ? " " + boxes : "")], ["daily", "Daily" + (ready ? " " + ready : "")]].map(([v, label]) => { const on = viewOf(ctx) === v;
    return Button({ action: "view", args: { v }, style: "plain" }, t(label, 13, "semibold", { label: label + (on ? ", shown" : ""), color: on ? GROUND : INK, height: 32, maxWidth: "infinity", clip: "capsule", minScale: 0.8, ...(on ? { background: INK } : { border: LINE }) })); })); };
const content = (ctx, w, C) => { const v = viewOf(ctx), rh = (C - 32) / Math.max(1, Math.floor((C - 32) / 36));
  return v === "heroes" ? heroList(ctx, rh, 0) : v === "daily" ? dailyList(ctx, rh, 0) : v === "loot" ? lootTab(ctx, w, C) : teamTab(ctx, w, C); };
const daily = ctx => { const s = ctx.state; if (!canClaim(ctx)) return false; const streak = nextStreak(ctx), gain = giftOf(s, streak), big = streak % 7 === 0;
  s.streak = streak; s.claimDay = today(ctx); s.coins += gain; s.boxes = (s.boxes || 0) + (big ? 3 : 1); s.note = big ? "Day 7: 3 boxes" : "Gift +" + fmt(gain); return true; };
const prep = ctx => { const s = ctx.state; s.lv = L(s); s.team = teamOf(s); s.boxes = s.boxes ?? 1; s.view = s.view || {}; s.campAt = s.campAt || ctx.now; s.q = qOf(ctx); return daily(ctx); };

widget = {
  layout: 2,
  initialState: { stage: 1, dmg: 0, taps: 0, coins: 0, lv: [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], swing: 0, note: "", claimDay: 0, streak: 0, days: {}, hits: 0, hitAt: 0, lastHit: 0, team: null, boxes: 1, opened: 0, reveal: null, view: {}, campAt: 0, trainee: null, trainEnd: 0, q: null },
  refreshMinutes: 720,
  timeline(ctx) { const s = ctx.state, out = midnights(ctx.now).map(e => e.at), h = campHours(ctx);   // midnight, each camp hour, the trainee's return, the slash fading
    if ((s.hitAt || 0) + 60000 > ctx.now) out.push(s.hitAt + 61000);
    const camp = s.campAt || ctx.now; for (let k = h + CAMP_STEP; k <= CAMP_CAP; k += CAMP_STEP) out.push(camp + k * HOUR + 1000);   // each shift of the camp
    if (s.trainEnd > ctx.now) out.push(s.trainEnd + 1000);
    return [...new Set(out)].filter(at => at > ctx.now).sort((a, b) => a - b).slice(0, 6).map(at => ({ at, state: {} })); },
  extraWide: ctx => widget.render(ctx),
  leftOut: { small: ["upgrade", "team", "open", "view", "collect", "train", "quest"] },   // small is the battle alone, the rest is in medium and up
  actions: {
    attack(ctx) { const gifted = prep(ctx), s = ctx.state, st = s.stage, boss = isBoss(st), day = today(ctx), dmg = hit(s);
      s.swing = s.swing ? 0 : 1; s.hits = (s.hits || 0) + 1; s.hitAt = ctx.now; s.lastHit = dmg; s.dmg += dmg; bump(ctx, "hits"); if (!gifted) s.note = "";
      if (s.dmg >= maxHp(st)) { const gain = loot(st); s.coins += gain; s.note = "+" + fmt(gain) + " coins"; bump(ctx, "stages");
        if (boss) { s.boxes++; s.note = "+" + fmt(gain) + ", 1 box"; bump(ctx, "boss"); }
        s.days = Object.fromEntries(Object.entries({ ...s.days, [day]: (s.days[day] || 0) + 1 }).filter(([d]) => d > day - 14));   // the log by day
        s.stage = Math.min(999, st + 1); s.dmg = 0; s.taps = 0;
      } else if (boss && ++s.taps >= BOSS_TAPS) { s.stage = st - 1; s.dmg = 0; s.taps = 0; s.note = "Boss escaped"; } },   // back 1 stage to earn coins
    upgrade(ctx, args) { prep(ctx); const s = ctx.state, i = args?.i ?? bestBuy(s); if (!(i >= 0) || !s.lv[i]) return; const c = cost(i, s.lv[i]); if (s.coins < c) return;
      s.coins -= c; s.lv[i]++; s.note = HEROES[i].name + " Lv " + s.lv[i]; bump(ctx, "ups"); },
    team(ctx, args) { prep(ctx); const s = ctx.state, i = args?.i; if (!s.lv[i]) return; const at = s.team.indexOf(i);
      if (at >= 0) { if (s.team.length > 1) s.team.splice(at, 1); return; }
      if (s.team.length < 3) s.team.push(i); else { const weak = s.team.reduce((w, j, k) => (power(s, j) < power(s, s.team[w]) ? k : w), 0); s.team[weak] = i; }   // a full team swaps out its weakest
      s.note = HEROES[i].name + " joined"; },
    open(ctx) { prep(ctx); const s = ctx.state, price = boxPrice(s); if (s.boxes > 0) s.boxes--; else if (s.coins >= price) s.coins -= price; else return;
      s.opened = (s.opened || 0) + 1; const r = dice(s.opened * 7919 + s.stage * 104729 + 13); r(); const roll = r(), rar = roll < 0.62 ? 0 : roll < 0.92 ? 1 : 2, pool = HEROES.map((_, i) => i).filter(i => HEROES[i].r === rar), i = pool[Math.floor(r() * pool.length)];
      const isNew = !s.lv[i]; s.lv[i]++; if (isNew && s.team.length < 3) s.team.push(i); bump(ctx, "boxes");
      s.reveal = { i, isNew, n: s.opened }; s.note = isNew ? HEROES[i].name + " found" : HEROES[i].name + " Lv " + s.lv[i]; },
    collect(ctx) { prep(ctx); const s = ctx.state, c = campCoins(ctx); if (!c) return; s.coins += c; s.campAt = ctx.now; s.note = "Camp +" + fmt(c); },
    train(ctx) { prep(ctx); const s = ctx.state;
      if (s.trainEnd > 0) { if (ctx.now < s.trainEnd) return; s.lv[s.trainee] += TRAIN_LV; s.note = HEROES[s.trainee].name + " Lv " + s.lv[s.trainee]; s.trainee = null; s.trainEnd = 0; return; }
      const i = pupil(s); if (i == null) return; s.trainee = i; s.trainEnd = ctx.now + TRAIN_H * HOUR; s.note = HEROES[i].name + " training"; },
    quest(ctx, args) { prep(ctx); const s = ctx.state, q = s.q, Q = questsOf(q.day).find(x => x.k === args?.k); if (!Q || q[Q.k] < Q.n || q.got.includes(Q.k)) return;
      q.got.push(Q.k); if (Q.k === "boss") s.boxes++; else s.coins += giftOf(s, 1); s.note = "Quest +" + prize(s, Q); },
    view(ctx, args) { prep(ctx); ctx.state.view[ctx.family] = args?.v || "team"; },
  },
  render(ctx) {
    const W = ctx.width, H = ctx.height, f = ctx.family, s = ctx.state, st = s.stage, boss = isBoss(st), m = maxHp(st), left = Math.max(0, m - s.dmg), v = viewOf(ctx);
    const bleed = { ...base, fullBleed: true, padding: 0, spacing: 0 }, attack = (w, h, ...kids) => ZStack({ width: w, height: h }, kids, Button({ action: "attack", style: "plain" }, Rectangle({ fill: { color: "#FFFFFF", opacity: 0.01 }, width: w - 16, height: h - 16, label: "Attack" })));   // a tap anywhere on the stage attacks: a clear key over it, 8 pt in
    if (f === "small")
      return VStack(bleed, attack(W, H, VStack({ spacing: 0, ...FULL }, scene(ctx, W, 106, 3),
        VStack({ spacing: 4, padding: { horizontal: 20, top: 8, bottom: 16 }, ...FULL }, HStack({ height: 16 }, t((boss ? "Boss " : "Stage ") + st, 13, "semibold", LEFT), second(boss ? (BOSS_TAPS - s.taps) + " hits" : fmt(left) + " HP", 13)), bar(s, W - 40, 6)))));
    if (f === "medium") { const w = W - 40, h = H - 40, back = round("x", "Back to the battle", "view", { v: "battle" }), ready = readyOf(ctx);
      if (v === "heroes") return VStack({ ...base, spacing: 0 }, ZStack({ align: "topTrailing", ...FULL }, heroList(ctx, (h - 32) / 2, 40), back));
      if (v === "daily") return VStack({ ...base, spacing: 0 }, ZStack({ align: "topTrailing", ...FULL }, dailyList(ctx, (h - 32) / 2, 40), back));
      if (v === "loot") return VStack({ ...base, spacing: 0 }, ZStack({ align: "topTrailing", ...FULL }, lootTab(ctx, w, h, 40), back));
      const sw = 190, cw = W - sw - 34, name = (boss ? "King " : "") + BIOMES[biomeOf(st)].foe;
      return HStack(bleed, attack(sw, H, scene(ctx, sw, H, 4)),
        VStack({ align: "leading", spacing: 4, padding: { leading: 14, trailing: 20, top: 20, bottom: 16 }, ...FULL },
          HStack({ height: 16 }, second((boss ? "Boss " : "Stage ") + st, 13, LEFT), purse(s, 13)), t(name, 15, "semibold", { height: 18, minScale: 0.8, ...LEFT }), bar(s, cw, 6),
          second(s.note || (boss ? (BOSS_TAPS - s.taps) + " hits left" : fmt(left) + " HP"), 13, { height: 16, minScale: 0.8, ...LEFT }), Spacer({ minLength: 0 }),
          HStack({ spacing: 8, height: 32, margin: { leading: -4, bottom: -4 } }, round("users", "Heroes", "view", { v: "heroes" }), round("package", "Loot, " + count(s.boxes || 0, "box", "boxes"), "view", { v: "loot" }),
            round("calendar-check", "Daily, " + count(ready, "reward") + " ready", "view", { v: "daily" }, ready ? { style: "fill", effect: { value: ready } } : {}), Spacer({ minLength: 0 })))); }
    if (f === "extraWide") { const sw = Math.round(W / 2), w = W - sw - 40;
      return HStack(bleed, attack(sw, H, scene(ctx, sw, H, 6)), VStack({ spacing: 10, padding: { horizontal: 20, top: 20, bottom: 16 }, ...FULL }, stats(ctx, w), tabs(ctx), content(ctx, w, H - 144))); }
    const tall = f === "extraLarge", SH = tall ? 200 : 120, w = W - 40;
    return VStack(bleed, attack(W, SH, scene(ctx, W, SH, tall ? 5 : 4)), VStack({ spacing: 10, padding: { horizontal: 20, top: 10, bottom: 16 }, ...FULL }, stats(ctx, w), tabs(ctx), content(ctx, w, H - SH - 134)));
  },
};

// from start.js, as it is
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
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
const partsOf = day => { const d = new Date(day * DAY); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, n: d.getUTCDate(), weekday: d.getUTCDay() }; };
const sayDay = (day, locale, options = { weekday: "short", month: "short", day: "numeric" }) => formatOf(locale, { ...options, timeZone: "UTC" }).format(new Date(day * DAY));
const count = (n, one, many = one + "s") => n + " " + (+n === 1 ? one : many);
const daysFrom = (first, n) => Array.from({ length: n }, (_, i) => first + i);
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });
const weekOf = (day, firstWeekday = 0) => daysFrom(day - (partsOf(day).weekday - firstWeekday + 7) % 7, 7);
const weekdayLabels = (locale, firstWeekday = 0, width = "narrow") => daysFrom(3 + firstWeekday, 7).map(day => sayDay(day, locale, { weekday: width }));
const system = ({ ground = { light: "#FFFFFF", dark: "#1F1F1F" }, well = { light: "#F4F4F4", dark: "#2C2C2C" }, ink = { light: "#1A1A1A", dark: "#EFEFEF" }, gray = { light: "#1A1A1AB3", dark: "#EFEFEFB3" }, accent = ink, muted = { light: "#1A1A1A9E", dark: "#EFEFEF8C" } } = {}) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o });
  return { ground, well, ink, gray, accent, muted, t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
    root: { containerBackground: { linear: [ground, ground] }, tint: accent, color: ink, lineGap: 3, padding: 4, ...FULL } }; };

// The game: an egg costs 1 coin, Gulp eats what is in the carton. Coins come back with time, 1 in 5 minutes, up to 24.
const P = (light, dark) => ({ light, dark }), LEFT = { maxWidth: "infinity", frameAlign: "leading" };
const GROUND = P("#BFE3FF", "#0A2238"), INK = P("#0B2E4F", "#E3F2FF"), WELL = P("#6FB3EA", "#16406A"), YOLK = "#FFB703", NAVY = "#0B2E4F", INK25 = { color: INK, opacity: 0.25 };
const { t: T, gray, root: base } = system({ ground: GROUND, well: WELL, ink: INK, gray: P("#0B2E4FB3", "#E3F2FFB3"), muted: P("#0B2E4F9E", "#E3F2FF8C") });
const t = (s, font, weight, o = {}) => T(s, font, weight, { design: "monospaced", ...o }), second = (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o });   // blocky type for the words, the large count keeps the plain face
const CUPS = 12, CAP = 24, RATE = 5 * 60000, TITLES = [[0, "Peckish"], [10, "Snacker"], [25, "Muncher"], [50, "Big eater"], [100, "Bottomless"], [250, "Egg legend"]];
const rank = n => TITLES.reduce((k, [from], i) => (n >= from ? i : k), 0);
const next = (n, unit = "") => { const up = TITLES[rank(n) + 1]; return up ? up[1] + " at " + up[0] + unit : "Top title reached"; };
const fmt = n => (n < 1000 ? String(n) : n < 1e6 ? Math.floor(n / 100) / 10 + "K" : Math.floor(n / 1e5) / 10 + "M");
const today = ctx => dayOf(ctx.now, ctx.timeZone);
const coinsAt = ctx => { const s = ctx.state; return s.at ? Math.min(CAP, s.coins + Math.floor((ctx.now - s.at) / RATE)) : s.coins; };
const settle = ctx => { const s = ctx.state, c = coinsAt(ctx); s.at = !s.at || c >= CAP ? ctx.now : s.at + (c - s.coins) * RATE; s.coins = c; };   // the coins that time brought go into the purse

const rim = w => Math.min(2.5, w * 0.12);   // the drawn line around a shape: a darker copy under it, never a stroke
// He stands on 2 stub legs and stares with half-shut eyes and a flat mouth. Only an egg opens the mouth.
const gulp = (d, eating, from = "bottom", n = 0) => { const b = d * 0.84, up = -d * 0.08, k = rim(d), leg = side => [Capsule({ fill: NAVY, width: d * 0.16, height: d * 0.3, offset: { x: side * d * 0.25, y: d * 0.35 } }), Capsule({ fill: YOLK, width: d * 0.16 - 2 * k, height: d * 0.3 - 2 * k, offset: { x: side * d * 0.25, y: d * 0.35 } })];
  return ZStack({ width: d * 1.2, height: d, label: eating ? "Gulp gulps an egg down" : "Gulp stares, deadpan" }, leg(-1), leg(1),
    RoundedRectangle({ radius: b * 0.42, fill: NAVY, width: d * 1.2, height: b, offset: { x: 0, y: up } }),
    RoundedRectangle({ radius: b * 0.42 - k, fill: YOLK, width: d * 1.2 - 2 * k, height: b - 2 * k, offset: { x: 0, y: up }, accentable: true }),
    [-1, 1].map(side => Path({ d: [["M", 0, 0], ["L", 1, 0], ["A", 0.5, 0, 1, 0, 180], ["Z"]], fill: NAVY, width: d * 0.2, height: d * 0.1, offset: { x: side * d * 0.26, y: up - b * 0.14 } })),   // a half disc: the lid is down
    eating ? Ellipse({ fill: NAVY, width: d * 0.36, height: d * 0.28, offset: { x: 0, y: up + b * 0.2 }, transition: "scale", animation: { curve: "bouncy", duration: 0.6 } }) : Capsule({ fill: NAVY, width: d * 0.3, height: d * 0.07, offset: { x: 0, y: up + b * 0.2 } }),
    eating ? ZStack({ id: "egg" + n, width: d * 0.18, height: d * 0.23, offset: { x: 0, y: up + b * 0.17 }, transition: "move:" + from, animation: { curve: "easeOut", duration: 0.8 } },   // the egg flies in from the carton's side
      Ellipse({ fill: NAVY, width: d * 0.18, height: d * 0.23 }), Ellipse({ fill: "#FFFFFF", width: d * 0.18 - 2 * k, height: d * 0.23 - 2 * k })) : null); };
// The carton: 12 cups, a white egg in each full one.
const cupsOf = s => s.cups ?? Array.from({ length: CUPS }, (_, i) => i < s.eggs);   // which cups hold an egg
const carton = (s, cols, w, eh, gap, pad, o = {}) => VStack({ spacing: gap, padding: pad, background: WELL, cornerRadius: 16, label: s.eggs + " of " + CUPS + " eggs in the carton", ...o },
  Array.from({ length: CUPS / cols }, (_, r) => HStack({ spacing: gap }, Array.from({ length: cols }, (_, c) => { const cw = (w - 2 * pad - (cols - 1) * gap) / cols;   // an empty cup is a flat dip, as wide as an egg
    const i = r * cols + c, cup = ZStack({ width: cw, height: eh }, cupsOf(s)[i] ? [Ellipse({ fill: NAVY, width: cw, height: eh }), Ellipse({ fill: "#FFFFFF", width: cw - 2 * rim(cw), height: eh - 2 * rim(cw) })] : Ellipse({ fill: { color: INK, opacity: 0.25 }, width: cw, height: Math.min(eh, cw) * 0.45 }));
    return cupsOf(s)[i] && cw >= 32 && eh >= 32 ? Button({ action: "feed", args: { i }, style: "plain" }, ZStack({ label: "Feed Gulp the egg in cup " + (i + 1) }, cup)) : cup; }))));
const press = (label, action, off, o = {}) => Button({ action, style: "plain", hidden: off }, t(label, 15, "semibold", { color: o.quiet ? INK : GROUND, height: o.height || 40, maxWidth: "infinity", clip: "capsule", ...(o.quiet ? { border: { color: { color: INK, opacity: 0.25 }, width: 1 }, width: o.width } : { background: INK }) }));
// The week as 7 columns: a dot for a day with no egg, a bar that grows out of it.
const week = (ctx, w, bh) => { const s = ctx.state, now = today(ctx), days = weekOf(now), most = Math.max(1, ...days.map(d => s.days[d] || 0)), labels = weekdayLabels(ctx.locale), bw = 12;
  return VStack({ spacing: 8 }, HStack({ height: 18 }, t("This week", 15, "semibold", LEFT), second(count(s.days[now] || 0, "egg") + " today", 15)),
    ZStack({ label: count(days.reduce((sum, d) => sum + (s.days[d] || 0), 0), "egg") + " eaten this week" }, HStack({ spacing: 8, height: bh + 20 }, days.map((d, i) => { const v = s.days[d] || 0;
      return VStack({ spacing: 4, width: (w - 48) / 7 }, ZStack({ align: "bottom", width: bw, height: bh }, Capsule({ fill: v > 0 ? YOLK : d === now ? INK : INK25, width: bw, height: Math.max(bw, v / most * bh) })), second(labels[i], 13, d === now ? { color: INK, weight: "semibold" } : {})); })))); };
const ladder = (s, w, rh) => { const k = rank(s.eaten), cell = ([from, name], i) => VStack({ align: "leading", spacing: 4, width: (w - 16) / 3, height: rh }, t(name, 13, i <= k ? "semibold" : "regular", { height: 16, ...(i <= k ? {} : { color: gray }) }), second(count(from, "egg"), 13, { height: 16 }));
  return VStack({ spacing: 8 }, t("Titles", 15, "semibold", { height: 18, ...LEFT }), VStack({ spacing: 8 }, HStack({ spacing: 8 }, TITLES.slice(0, 3).map(cell)), HStack({ spacing: 8 }, TITLES.slice(3).map((row, i) => cell(row, i + 3))))); };

widget = {
  layout: 2,
  initialState: { eggs: 3, cups: null, coins: 9, at: 0, eaten: 0, fedAt: 0, days: {} },
  refreshMinutes: 120,
  timeline(ctx) { const s = ctx.state, out = midnights(ctx.now).map(e => e.at);   // the mouth opens again, the coins come in, the new day
    if (s.fedAt + 60000 > ctx.now) out.push(s.fedAt + 61000);
    for (let k = 1; k <= 4; k++) out.push(ctx.now + k * 30 * 60000);
    return [...new Set(out)].filter(at => at > ctx.now).sort((a, b) => a - b).map(at => ({ at, state: {} })); },
  extraWide: ctx => widget.render(ctx),
  actions: {
    buy(ctx) { settle(ctx); const s = ctx.state, cups = cupsOf(s), i = cups.indexOf(false); if (i < 0) return; if (s.coins > 0) s.coins--; else if (s.eggs > 0) return; cups[i] = true; s.cups = cups; s.eggs++; },   // with no coin and no egg, 1 egg is free
    feed(ctx, args) { settle(ctx); const s = ctx.state, day = today(ctx), cups = cupsOf(s), i = cups[args?.i] ? args.i : cups.lastIndexOf(true); if (i < 0) return; cups[i] = false; s.cups = cups; s.eggs = cups.filter(Boolean).length; s.eaten++; s.fedAt = ctx.now;
      s.days = Object.fromEntries(Object.entries({ ...s.days, [day]: (s.days[day] || 0) + 1 }).filter(([d]) => d > day - 14)); },   // the log by day
  },
  render(ctx) {
    const W = ctx.width, f = ctx.family, s = ctx.state, coins = coinsAt(ctx), chewing = ctx.now - s.fedAt < 60000, free = coins < 1 && s.eggs < 1, full = s.eggs >= CUPS, noBuy = full || (coins < 1 && !free), w = W - 40;
    const eaten = (font, o = {}) => T(fmt(s.eaten), font, "bold", { contentTransition: "numericText", minScale: 0.8, ...o }), purse = second(count(coins, "coin"), 13);
    if (f === "small")
      return VStack({ ...base, spacing: 0 },
        HStack({ spacing: 10, height: 44, maxWidth: "infinity" }, gulp(40, chewing, "bottom", s.eaten), VStack({ align: "leading", spacing: 0, ...LEFT }, second("Eaten", 15), eaten(20, { height: 26 }))),
        Spacer({ minLength: 8 }), carton(s, 12, w, 9, 3, 6, { cornerRadius: 10 }), Spacer({ minLength: 8 }),
        HStack({ spacing: 8, height: 36, margin: { horizontal: -4, bottom: -4 } },
          Button({ action: "buy", style: "plain", hidden: noBuy }, Icon("plus", { label: free ? "Take a free egg" : "Buy an egg for 1 coin", font: 17, weight: "semibold", color: INK, width: 36, height: 36, clip: "circle", border: { color: { color: INK, opacity: 0.25 }, width: 1 } })),
          press("Feed", "feed", s.eggs < 1, { height: 36 })));
    const buy = (h, bw) => press(free ? "Free egg" : "Buy \u00B7 1 coin", "buy", noBuy, { quiet: true, height: h, width: bw });
    if (f === "medium")
      return VStack({ ...base, spacing: 10 },
        HStack({ spacing: 12, height: 78, maxWidth: "infinity" }, gulp(64, chewing, "trailing", s.eaten),
          VStack({ align: "leading", spacing: 1, ...LEFT }, second("Eggs eaten", 15), eaten(34, { height: 40 }), second(TITLES[rank(s.eaten)][1], 15)),
          VStack({ align: "trailing", spacing: 4 }, carton(s, 6, 96, 18, 3, 6), purse)),
        HStack({ spacing: 8, height: 36, margin: { horizontal: -4, bottom: -4 } }, buy(32, 144), press("Feed Gulp", "feed", s.eggs < 1, { height: 36 })));
    const wide = f === "extraWide", tall = f === "extraLarge", cw = wide ? (W - 72) / 2 : w;
    const hero = HStack({ spacing: 16, height: tall ? 100 : 104, maxWidth: "infinity" }, gulp(92, chewing, "bottom", s.eaten), VStack({ align: "leading", spacing: 2, ...LEFT }, second("Eggs eaten", 15), eaten(34, { height: 42, accentable: true }), second(next(s.eaten), 15)));
    const box = VStack({ spacing: 6 }, HStack({ height: 16 }, second(s.eggs + " of " + CUPS + " in the carton", 13, LEFT), purse), carton(s, 6, cw, 44, 8, 12));
    const keys = HStack({ spacing: 8, height: 44, margin: wide ? { bottom: -4 } : { horizontal: -4, bottom: -4 } }, buy(32, 152), press("Feed Gulp", "feed", s.eggs < 1, { height: 44 }));
    if (wide) return HStack({ ...base, spacing: 32 }, VStack({ spacing: 14, width: cw }, hero, box, keys), VStack({ spacing: 12, width: cw }, week(ctx, cw, 110), ladder(s, cw, 56)));
    return VStack({ ...base, spacing: tall ? 10 : 14 }, hero, box, tall ? week(ctx, w, 36) : null, tall ? ladder(s, w, 36) : null, keys);
  },
};

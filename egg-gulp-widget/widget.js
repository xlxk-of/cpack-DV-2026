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

// The game: a tap sends 1 egg down the belt into Gulp's mouth. The count of eggs earns titles. Each change animates.
const P = (light, dark) => ({ light, dark }), LEFT = { maxWidth: "infinity", frameAlign: "leading" };
const GROUND = P("#BFE3FF", "#0A2238"), INK = P("#0B2E4F", "#E3F2FF"), WELL = P("#6FB3EA", "#16406A"), YOLK = "#FFB703", NAVY = "#0B2E4F", INK25 = { color: INK, opacity: 0.25 };
const { t: T, gray, root: base } = system({ ground: GROUND, well: WELL, ink: INK, gray: P("#0B2E4FB3", "#E3F2FFB3"), muted: P("#0B2E4F9E", "#E3F2FF8C") });
const t = (s, font, weight, o = {}) => T(s, font, weight, { design: "monospaced", ...o }), second = (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o });   // blocky type for the words, the large count keeps the plain face
const TITLES = [[0, "Peckish"], [10, "Snacker"], [25, "Muncher"], [50, "Big eater"], [100, "Bottomless"], [250, "Egg legend"]];
const rank = n => TITLES.reduce((k, [from], i) => (n >= from ? i : k), 0);
const next = n => { const up = TITLES[rank(n) + 1]; return up ? up[1] + " at " + up[0] : "Top title reached"; };
const fmt = n => (n < 1000 ? String(n) : n < 1e6 ? Math.floor(n / 100) / 10 + "K" : Math.floor(n / 1e5) / 10 + "M");
const today = ctx => dayOf(ctx.now, ctx.timeZone);
const anim = (n, curve = "bouncy", duration = 0.6) => ({ animation: { curve, duration, value: n } });   // plays when n changes

const rim = w => Math.min(2.5, w * 0.12);   // the drawn line around a shape: a darker copy under it, never a stroke
// He stands on 2 stub legs and stares with half-shut eyes and a flat mouth. An egg opens the mouth, and he wobbles as he gulps.
const gulp = (d, eating, n) => { const b = d * 0.84, up = -d * 0.08, k = rim(d), leg = side => [Capsule({ fill: NAVY, width: d * 0.16, height: d * 0.3, offset: { x: side * d * 0.25, y: d * 0.35 } }), Capsule({ fill: YOLK, width: d * 0.16 - 2 * k, height: d * 0.3 - 2 * k, offset: { x: side * d * 0.25, y: d * 0.35 } })];
  return ZStack({ width: d * 1.2, height: d, label: eating ? "Gulp gulps an egg down" : "Gulp stares, deadpan" }, leg(-1), leg(1),
    ZStack({ width: d * 1.2, height: d, rotation: eating ? (n % 2 ? 3 : -3) : 0, offset: { x: 0, y: eating ? -d * 0.02 : 0 }, ...anim(n) },   // the body wobbles and rises on its legs
      RoundedRectangle({ radius: b * 0.42, fill: NAVY, width: d * 1.2, height: b, offset: { x: 0, y: up } }),
      RoundedRectangle({ radius: b * 0.42 - k, fill: YOLK, width: d * 1.2 - 2 * k, height: b - 2 * k, offset: { x: 0, y: up }, accentable: true }),
      [-1, 1].map(side => Path({ d: [["M", 0, 0], ["L", 1, 0], ["A", 0.5, 0, 1, 0, 180], ["Z"]], fill: NAVY, width: d * 0.2, height: d * (eating ? 0.06 : 0.1), offset: { x: side * d * 0.26, y: up - b * 0.14 }, ...anim(n, "snappy", 0.3) })),   // half discs: the lids drop lower as he gulps
      eating ? Ellipse({ fill: NAVY, width: d * 0.36, height: d * 0.28, offset: { x: 0, y: up + b * 0.2 }, transition: "scale", animation: { curve: "bouncy", duration: 0.6 } }) : Capsule({ fill: NAVY, width: d * 0.3, height: d * 0.07, offset: { x: 0, y: up + b * 0.2 }, transition: "opacity" }),
      eating ? ZStack({ id: "egg" + n, width: d * 0.18, height: d * 0.23, offset: { x: 0, y: up + b * 0.17 }, transition: "move:leading", animation: { curve: "easeOut", duration: 1 } },   // the egg rides in along the belt
        Ellipse({ fill: NAVY, width: d * 0.18, height: d * 0.23 }), Ellipse({ fill: "#FFFFFF", width: d * 0.18 - 2 * k, height: d * 0.23 - 2 * k })) : null)); };
// The belt runs in past the left edge and ends in his mouth. Its rollers step on by half a gap with each egg.
// edge: how far the scene stands from the widget's left edge, 0 where words stand there
const scene = (ctx, w, h, d, edge = 20) => { const s = ctx.state, eating = ctx.now - s.fedAt < 60000, gx = w - 0.6 * d - 4, top = h - d, my = top + 0.5 * d + 0.18 * d, bh = Math.max(10, Math.round(0.14 * d)), k = rim(bh * 2);
  const out = edge ? edge + Math.ceil(0.2 * gx) : 0, len = gx + out, gap = bh * 0.6, step = bh * 0.4 + gap, n = Math.floor(len / step);
  return ZStack({ align: "topLeading", frameAlign: "topLeading", width: w, height: h, label: eating ? "Gulp gulps an egg off the belt" : "Gulp waits at the end of the egg belt" },
    ZStack({ width: d * 1.2, height: d, offset: { x: gx - 0.6 * d, y: top } }, gulp(d, eating, s.eaten)),
    ZStack({ align: "leading", width: len, height: bh, clip: "capsule", offset: { x: -out, y: my } }, Capsule({ fill: NAVY, width: len, height: bh }), Capsule({ fill: WELL, width: len - 2 * k, height: bh - 2 * k, offset: { x: k, y: 0 } }),
      HStack({ spacing: gap, offset: { x: bh * 0.3 + (s.eaten % 2) * step / 2, y: 0 }, ...anim(s.eaten, "easeOut", 1) }, Array.from({ length: n }, () => Circle({ fill: NAVY, width: bh * 0.4, height: bh * 0.4 }))))); };
const big = (s, font, o = {}) => T(fmt(s.eaten), font, "bold", { contentTransition: "numericText", accentable: true, ...anim(s.eaten, "bouncy", 0.5), ...o });   // the count rolls to its new value
const title = (s, text) => ZStack({ align: "leading", height: 20, ...LEFT }, second(text, 15, { id: "t" + rank(s.eaten), transition: "push:top", animation: { curve: "smooth", duration: 0.6 } }));   // a new title pushes the old one up
const hero = (s, wide) => VStack({ align: "leading", spacing: 2, ...LEFT }, second("Eggs eaten", 15), big(s, wide ? 34 : 28, { minScale: 0.8, height: wide ? 42 : 34 }), title(s, wide ? next(s.eaten) : TITLES[rank(s.eaten)][1]));

// The week as 7 columns: a dot for a day with no egg, a bar that grows out of it.
const week = (ctx, w, bh) => { const s = ctx.state, now = today(ctx), days = weekOf(now), most = Math.max(1, ...days.map(d => s.days[d] || 0)), labels = weekdayLabels(ctx.locale), bw = 12;
  return VStack({ spacing: 8 }, HStack({ height: 18 }, t("This week", 15, "semibold", LEFT), second(count(s.days[now] || 0, "egg") + " today", 15, { contentTransition: "numericText" })),
    ZStack({ label: count(days.reduce((sum, d) => sum + (s.days[d] || 0), 0), "egg") + " eaten this week" }, HStack({ spacing: 8, height: bh + 20 }, days.map((d, i) => { const v = s.days[d] || 0;
      return VStack({ spacing: 4, width: (w - 48) / 7 }, ZStack({ align: "bottom", width: bw, height: bh }, Capsule({ fill: v > 0 ? YOLK : d === now ? INK : INK25, width: bw, height: Math.max(bw, v / most * bh), ...anim(s.eaten, "bouncy", 0.7) })), second(labels[i], 13, d === now ? { color: INK, weight: "semibold" } : {})); })))); };
const ladder = (s, w, rh) => { const k = rank(s.eaten), cell = ([from, name], i) => VStack({ align: "leading", spacing: 4, width: (w - 16) / 3, height: rh }, t(name, 13, i <= k ? "semibold" : "regular", { height: 16, ...(i <= k ? {} : { color: gray }) }), second(count(from, "egg"), 13, { height: 16 }));
  return VStack({ spacing: 8 }, t("Titles", 15, "semibold", { height: 18, ...LEFT }), VStack({ spacing: 8 }, HStack({ spacing: 8 }, TITLES.slice(0, 3).map(cell)), HStack({ spacing: 8 }, TITLES.slice(3).map((row, i) => cell(row, i + 3))))); };

widget = {
  layout: 2,
  initialState: { eggs: 3, cups: null, coins: 9, at: 0, eaten: 0, fedAt: 0, days: {} },
  refreshMinutes: 720,
  timeline(ctx) { const s = ctx.state, out = midnights(ctx.now).map(e => e.at);   // the mouth shuts again, the new day
    if (s.fedAt + 60000 > ctx.now) out.push(s.fedAt + 61000);
    return [...new Set(out)].filter(at => at > ctx.now).sort((a, b) => a - b).map(at => ({ at, state: {} })); },
  extraWide: ctx => widget.render(ctx),
  actions: {
    feed(ctx) { const s = ctx.state, day = today(ctx); s.eaten++; s.fedAt = ctx.now;
      s.days = Object.fromEntries(Object.entries({ ...s.days, [day]: (s.days[day] || 0) + 1 }).filter(([d]) => d > day - 14)); },   // the log by day
  },
  render(ctx) {
    const W = ctx.width, H = ctx.height, f = ctx.family, s = ctx.state, w = W - 40, h = H - 40;
    const tap = (...kids) => VStack(base, Button({ action: "feed", style: "plain", ...FULL }, ZStack({ label: "Send an egg down the belt", ...FULL }, kids)));   // from medium on the whole widget is 1 button
    if (f === "small") return VStack({ ...base, spacing: 8 },
      ZStack({ align: "topLeading", width: w, height: 78 }, scene(ctx, w, 78, 56), VStack({ align: "leading", spacing: 0 }, second("Eaten", 15), big(s, 20, { height: 26 }))),
      Button({ action: "feed", style: "plain" }, t("Feed", 15, "semibold", { color: GROUND, background: INK, height: 36, maxWidth: "infinity", clip: "capsule", margin: { horizontal: -4, bottom: -4 } })));
    if (f === "medium") return tap(HStack({ spacing: 12, ...FULL }, VStack({ width: 104, ...FULL }, hero(s, false)), scene(ctx, w - 116, h, 92, 0)));
    const wide = f === "extraWide", tall = f === "extraLarge", cw = wide ? (W - 72) / 2 : w;
    if (wide) return tap(HStack({ spacing: 32, ...FULL }, VStack({ spacing: 16, width: cw }, scene(ctx, cw, 214, 180), hero(s, true)), VStack({ spacing: 16, width: cw }, week(ctx, cw, 110), ladder(s, cw, 56))));
    if (tall) return tap(VStack({ spacing: 12, ...FULL }, scene(ctx, w, 186, 168), hero(s, true), week(ctx, w, 40), ladder(s, w, 36)));
    return tap(VStack({ spacing: 16, ...FULL }, scene(ctx, w, 220, 196), hero(s, true)));
  },
};

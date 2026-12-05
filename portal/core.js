// Holiday portals (chagim/<page>/): sorts each material of the holidays catalog by subject, by kind and by grade, from its
// title alone. Every page brings its own subjects in topics.js (PORTAL.topics(...)); kinds and grades are shared here.
// node can load this file too (module.exports), to check a page's coverage before it goes out.
(function (root) {
  const HE = "א-ת";
  const norm = s => (s || "").replace(/[֑-ׇ]/g, "").replace(/[״“”„]/g, '"').replace(/[׳‘’`]/g, "'").replace(/[_]+/g, " ").toLowerCase();
  // w("סביבון"): the word with the usual prefixes (ו/ב/ל/ה/מ/ש/כ) and any ending; x("אור"): the same, but the word ends there
  const P = `(?<![${HE}])[ובלהמשכ]{0,3}`;
  // a stem that ends in a final letter also matches its longer forms (שירון -> שירונים)
  const FIN = {"ן": "[ןנ]", "ם": "[םמ]", "ך": "[ךכ]", "ף": "[ףפ]", "ץ": "[ץצ]"};
  const stem = s => FIN[s.slice(-1)] ? s.slice(0, -1) + FIN[s.slice(-1)] : s;
  const w = (...a) => new RegExp(a.map(s => P + stem(s)).join("|"));
  const x = (...a) => new RegExp(a.map(s => P + s + `(?![${HE}])`).join("|"));
  const any = (...r) => new RegExp(r.map(e => e.source).join("|"));

  // kinds: the catalog's own nine, some of them split by the title or by the file
  const KINDS = [
    {k: "lesson", l: "מערכי שיעור", e: "🎓"}, {k: "pres", l: "מצגות", e: "🖥️"}, {k: "video", l: "סרטונים", e: "🎬"},
    {k: "audio", l: "הקלטות ושירים", e: "🎧"}, {k: "booklet", l: "חוברות", e: "📒"}, {k: "work", l: "דפי עבודה", e: "✏️"},
    {k: "test", l: "מבחנים ודפי חזרה", e: "📝"}, {k: "quiz", l: "חידונים וחידות", e: "❓"}, {k: "game", l: "משחקים", e: "🧩"},
    {k: "puzzle", l: "תפזורות ותשבצים", e: "🔎"}, {k: "story", l: "סיפורים", e: "📖"}, {k: "color", l: "דפי צביעה", e: "🖍️"},
    {k: "art", l: "יצירה וקישוט", e: "🎨"}, {k: "summary", l: "סיכומים", e: "📋"}, {k: "more", l: "עוד", e: "🗂️"},
  ];
  const R = {
    puzzle: w("תפזורת", "תפזורות", "תשבץ", "תשבצ", "מבוך", "מבוכים", "כתב סתר", "צופן", "מצא את ההבדל", "חפש את"),
    quiz: w("חידון", "חידונ", "חידה", "חידות", "טריווי", "מי אני", "קהוט", "אחד נגד", "שאלות ותשובות", "המרוץ למיליון"),
    color: any(w("צביע", "דף צבע", "דפי צבע"), x("לצבוע", "צבע לפי", "צביעה לפי")),
    booklet: w("חוברת", "חוברות", "מחברת", "ספרון", "קונטרס"),
    game: w("בינגו", "דומינו", "רביעיות", "לוטו", "משחק", "זכרון", "זיכרון", "חדר בריחה", "חדרי בריחה"),
    test: w("מבחן", "מבחנ", "בוחן", "חזרה", "שאלות", "מבדק", "סיכום", "בחינה", "תשובות"),
  };
  const fmt = f => f.f.replace("achiya:", "");
  function kindOf(it, t) {
    const fs = it.files.map(fmt); let c = it.c;
    if (c === "game") return R.puzzle.test(t) ? "puzzle" : R.quiz.test(t) ? "quiz" : "game";
    if (c === "art") return R.color.test(t) ? "color" : R.puzzle.test(t) ? "puzzle" : R.game.test(t) ? "game" : "art";
    if (c === "test" && !R.test.test(t)) c = "work";   // the catalog files many plain booklets under tests
    if (c === "pres" || c === "more" || c === "story") {
      if (fs.every(f => f === "audio")) return "audio";
      if (c !== "story" && fs.every(f => f === "video")) return "video";
      return c;
    }
    if (c === "work") return R.puzzle.test(t) ? "puzzle" : R.quiz.test(t) ? "quiz" : R.booklet.test(t) ? "booklet" : R.color.test(t) ? "color" : R.game.test(t) ? "game" : "work";
    return c;
  }

  const GRADES = ["הגיל הרך", "כיתה א׳", "כיתה ב׳", "כיתה ג׳", "כיתה ד׳", "כיתה ה׳", "כיתה ו׳", "כיתות ז-ח", "מורים", "הורים"];
  const LET = {"א": 1, "ב": 2, "ג": 3, "ד": 4, "ה": 5, "ו": 6, "ז": 7, "ח": 7};
  // grades named in the title: "כיתה ג", "כתות א-ב", "לכיתות ד'-ו'", "גן", "גיל הרך"
  function gradesOf(it, t) {
    const out = new Set(it.grs || (it.gr ? [it.gr] : []));
    if (out.has("כיתות א׳-ב׳")) { out.delete("כיתות א׳-ב׳"); out.add(GRADES[1]); out.add(GRADES[2]); }
    if (!out.size) {
      if (/(?<![א-ת])(?:[ובלהמש]{0,2})(?:גיל הרך|גן|גנים|גננ\S*|קדם יסודי|פעוטו\S*|לקטנים)(?![א-ת])/.test(t)) out.add(GRADES[0]);
      const m = t.match(/(?:כיתה|כתה|כיתות|כתות)\s*([א-ח])['"]?(?:\s*(?:-|עד|ו-?)\s*([א-ח])['"]?)?(?![א-ת])/);
      if (m) { const a = LET[m[1]], b = m[2] ? LET[m[2]] : a; for (let i = Math.min(a, b); i <= Math.max(a, b); i++) out.add(GRADES[i]); }
    }
    return [...out].filter(g => GRADES.includes(g));
  }

  // A topic: {k, l, e, c, d, r?, f?, not?, tabs?, own?, groups?}. r = a pattern on the title; f(it, t) = one more way in
  // (the files too, e.g. a recording of a known song); not = a title pattern that keeps a material out; tabs = only materials
  // of these catalog tabs (with no r: every material of them); own = materials of those tabs get this topic alone.
  // Nothing matched -> page.general.
  // groups: the topic's list is split into parts, shown in this order, each with its heading (the user, 4.12.2026: "שירים
  // ממש, הסברים על שירים, שירים לפי נושאים"). A part: {k, l, e, c, d, r?, f?(it, t, kd), p?}; a material goes to the first
  // part that fits, by p (lower first, default 5); the part with rest: true (or else the first part with no r and no f) takes the rest.
  const inTopic = (o, it, t) => (o.r ? o.r.test(t) : !!o.tabs) || !!(o.f && o.f(it, t));
  function groupOf(o, it, t, kd) {
    const pr = g => g.p || (g.r || g.f ? 5 : 99);   // the part that takes the rest comes last
    if (!o._gs) o._gs = o.groups.map((g, i) => [g, i]).sort((a, b) => (pr(a[0]) - pr(b[0])) || a[1] - b[1]).map(a => a[0]);
    const g = o._gs.find(g => (g.r && g.r.test(t)) || (g.f && g.f(it, t, kd))) || o.groups.find(g => g.rest) || o.groups.find(g => !g.r && !g.f);
    return g ? g.k : o.groups[o.groups.length - 1].k;
  }
  // The page's hand sorting (<page>/sort.js, PORTAL.sort({id: "kind|topic:part,topic:part"}), the user 4.12.2026: "כל אחד
  // למקומו"): every material checked one by one; it wins over the title patterns. A material that came later (not in it)
  // is sorted by the patterns as before. An empty kind keeps the computed one.
  function bySort(it, page, t) {
    const e = page.SORT && it.files && it.files[0] && page.SORT[it.files[0].id]; if (!e) return null;
    const [k, ts] = e.split("|"), tp = [], sg = {};
    ts.split(",").forEach(x => { const [a, b] = x.split(":"); if (!tp.includes(a)) tp.push(a); if (b && !sg[a]) sg[a] = b; });
    if (!tp.length) return null;
    return {tp, kd: k || kindOf(it, t), gr: gradesOf(it, t), sg};
  }
  function classify(it, page) {
    const t = norm(it.t), T = page.TOPICS, hand = bySort(it, page, t); if (hand) return hand;
    const kd = kindOf(it, t);
    const own = T.find(o => o.own && o.tabs.includes(it.tab));
    let tp;
    if (own) tp = [own.k];
    else {
      tp = T.filter(o => !o.own && (!o.tabs || o.tabs.includes(it.tab)) && inTopic(o, it, t) && !(o.not && o.not.test(t))).map(o => o.k);
      if (tp.includes("english") && tp.length > 1 && /[א-ת]{3}/.test(t)) tp = tp.filter(k => k !== "english");
      if (!tp.length) tp = [page.general.k];
    }
    const sg = {};
    tp.forEach(k => { const o = T.find(x => x.k === k); if (o && o.groups) sg[k] = groupOf(o, it, t, kd); });
    return {tp, kd, gr: gradesOf(it, t), sg};
  }
  // English materials: the same pattern on every page
  const ENGLISH = /(?:^|[^a-z])(?:english|freebie|worksheet|the|for|and|of|with|my|your|happy)(?:[^a-z]|$)|אנגלית/;
  const api = {KINDS, GRADES, classify, norm, w, x, any, ENGLISH,
    topics(make) { const page = root.PAGE || (root.PAGE = {}); page.TOPICS = make(api); return page.TOPICS; },
    sort(map) { const page = root.PAGE || (root.PAGE = {}); page.SORT = map; return map; },
    // a card picture chosen by hand for a material (<page>/pics.js, the user 5.12.2026: "אין קשר בין התמונה של הכרטיס לשיר")
    pics(map) { const page = root.PAGE || (root.PAGE = {}); page.PICS = Object.assign(page.PICS || {}, map); return map; }};
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.PORTAL = api;
})(typeof window !== "undefined" ? window : globalThis);

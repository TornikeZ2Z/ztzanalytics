/* AD SPEND PLAN (ZTZ-202, 1 Dec 2026) — what to spend on each ad channel this winter, and the proof behind each number.

   His words: "with the todays staff how it should be re-arranged, where should we rise quantities", then "i need this
   thing to be more scientifical ... on our reporting portal ... click the provider and have more proof on why its
   like this". A RECOMMENDATION for marketing: nothing here changes an ad account (his rule: "we dont touch the
   marketings actions - we just let them know our reccomendations").

   The numbers are built hourly by src/ad_plan.py (after the Ads Budget Planner's marts): four pieces of evidence per
   channel, a decision rule, a +-30% step, state splits; reviewed independently ("sound with fixes", all applied).
   This page only shows them: the table, then one channel's evidence when its row is clicked. Admins only, next to
   the Ads Budget Planner in Administration. CSS prefix asp- (ap- belongs to Area Plan). */
(function () {
  const LS = "adplan.open";
  const esc = s => RSC.esc(s == null ? "" : String(s));
  const num = v => (v == null || v === "" ? null : Number(v));
  const money = v => v == null || !isFinite(v) ? "—" : "$" + Math.round(v).toLocaleString("en-US");
  const moneyK = v => v == null || !isFinite(v) ? "—" : Math.abs(v) >= 10000 ? "$" + (v / 1000).toFixed(1) + "k" : money(v);
  const signed = v => v == null || !isFinite(v) ? "—" : (v > 0 ? "+" : v < 0 ? "−" : "") + money(Math.abs(v));
  const n1 = v => v == null || !isFinite(v) ? "—" : Math.abs(v) >= 100 ? Math.round(v).toLocaleString("en-US") : (Math.round(v * 10) / 10).toString();
  const f2 = v => v == null || !isFinite(v) ? "—" : Number(v).toFixed(2);
  const pct = v => v == null || !isFinite(v) ? "—" : Math.round(100 * v) + "%";
  const monthName = m => { if (!m) return ""; const [y, mo] = String(m).split("-"); return new Date(Date.UTC(+y, +mo - 1, 15)).toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" }); };
  const span = (a, b) => monthName(a) + (b && b !== a ? "–" + monthName(b) : "");

  const CH_COLS = ["Company", "Family", "Kind", "Base From", "Base To", "Spend Basis", "Spend Now", "Bookings Base", "Bookings Now",
    "Leads Now", "Value Per Booking", "Billed Per Booking", "CPB", "CPB Lo", "CPB Hi", "B", "B SD", "K", "K SD", "E Model",
    "E Model SD", "E", "E SD", "E Star", "Did Weight", "Prior Weight", "E Basis", "Season Factor", "Bookings Winter", "MC Lo",
    "MC Mid", "MC Hi", "P Worth", "Best Multiple", "T2 From", "T2 To", "T2 Spend Now", "T2 Spend LY", "T2 Book Now",
    "T2 Book LY", "T2 Unpaid Now", "T2 Unpaid LY", "T2 Steady Now", "T2 Steady LY", "T2 R Unpaid", "T2 R Steady", "T2 E",
    "T2 SE", "T2 Phi", "T2 Status", "T2 Note", "J From", "J To", "J Spend Now", "J Spend LY", "J Book Now", "J Book LY", "J E",
    "J SE", "J Status", "J Note", "Test States", "Test MDE", "Test Leads", "Decision", "Reason", "Plan Spend", "Plan Multiple",
    "Delta Lo", "Delta Mid", "Delta Hi", "Delta Mid B", "Update Date"];
  const DS = {
    ap_channel: { table: "mart_adplan_channel", cols: CH_COLS },
    ap_state: { table: "mart_adplan_state", cols: ["Company", "Family", "State", "From", "To", "Spend", "Spend Basis", "Bookings",
      "Leads Month", "CPB", "CPB Lo", "CPB Hi", "Plan Spend", "Decision"] },
    ap_month: { table: "mart_adplan_month", cols: ["Company", "Family", "Month", "Spend", "Leads", "Bookings", "Bookings Raw", "Control Bookings"] },
    ap_curve: { table: "mart_adplan_curve", cols: ["Company", "Family", "Multiple", "Spend", "Book Lo", "Book Mid", "Book Hi", "Next Cost"] },
    ap_cap: { table: "mart_adplan_capacity", cols: ["Company", "From", "To", "Jobs", "Jobs LY", "Foremen", "Foremen LY", "Crew Days",
      "Crew Days LY", "Crew Days Possible", "Desk Month", "Desk Reps", "Desk Leads", "Desk Room", "Control Now", "Control LY",
      "Control From", "Control To", "K", "K SD", "Closings Last", "Plan Months", "Update Date"] },
  };
  for (const k in DS) if (!RS.DATASETS[k]) RS.DATASETS[k] = Object.assign({ dateCols: {}, defaultDate: null }, DS[k]);

  const DEC = {
    Raise: { cls: "ok", say: "Raise" }, Cut: { cls: "warn", say: "Cut" }, Stop: { cls: "bad", say: "Stop" },
    Test: { cls: "info", say: "Test first" }, Hold: { cls: "mute", say: "Hold" }, Off: { cls: "mute", say: "Off" },
    Control: { cls: "mute", say: "Control" },
  };
  const YEAR = { ok: "read", confounded: "can't be read", none: "no comparison" };
  const S = { data: null, open: null, charts: [] };

  const HOW = "<p><b>The question for each channel:</b> is the next dollar worth it? A booking is worth <b>V</b> = jobs per booking × "
    + "the winter profit per job, the closing sheet's “Profit per Job” (the bill less that job's own crew, truck and material "
    + "costs, no overhead): what one more job adds while crews have free days.</p>"
    + "<p><b>A · Average cost.</b> What a booking cost over the channel's window, with its 90% interval (bookings counted as a Poisson "
    + "count). If even the optimistic end is above V, the channel loses money on average: no model is needed.</p>"
    + "<p><b>B · The response model</b> (the Ads Budget Planner's). Bookings grow as spend<sup>e</sup>. e = b × k: b is the channel's "
    + "own year-on-year estimate blended with a typical value for its kind; k (about 0.35 ± 0.18) is how far bookings actually followed "
    + "past forecasts. Both are drawn 4,000 times. The next booking pays for itself only if e is above the <b>break-even response "
    + "e*</b> = spend ÷ (V × bookings).</p>"
    + "<p><b>C · This year against last year</b> (difference-in-differences). The response implied by the change in spend and bookings, "
    + "after what two controls say would have happened anyway: the unpaid sources (recommendations, returning customers, the website) "
    + "and the paid channels whose spend held steady. When the two controls disagree, or the implied response is implausible, the year "
    + "<b>can't be read</b> and is not used. Otherwise B and C are combined by their precision.</p>"
    + "<p><b>D · Google as one.</b> Google Ads and Google Local swap leads, and the free listing sits inside Google Local, so they are "
    + "also read together.</p>"
    + "<p><b>The rule.</b> <b>Off</b>: no spend lately, or postcards in winter (decided per mailing). <b>Stop</b>: no bookings where a channel "
    + "paying its way would have brought several, or a booking costs over twice V even at the optimistic end. Google and Google Local "
    + "(ads mixed with organic): <b>Test first</b>, a full pause in the dearest states for 8 weeks against the rest, only where it can "
    + "detect a 35% change in leads. Pay per lead: judged on the average cost against V. Everything else: <b>Cut</b> if it loses money on "
    + "average; otherwise <b>Raise</b> when the next booking pays in 85%+ of draws, <b>Cut</b> when in 15% or fewer, <b>Hold</b> between. "
    + "Each change is one step of at most ±30%, then the plan is read again after 4 weeks.</p>"
    + "<p><b>Limits.</b> e is the weakest number: our month-to-month spend rarely moved on its own, so the model leans on typical values "
    + "(the share is shown per channel), and “sure” means “under the model's assumptions”. State spend is exact for Google Ads, "
    + "Yelp, Thumbtack and postcards and split by leads for the rest. An independent review checked the method on 1 December.</p>"
    + "<p>A recommendation for marketing: nothing on this page changes an ad account.</p>";

  function css(v) { return getComputedStyle(document.documentElement).getPropertyValue(v).trim() || "#888"; }

  function prep(d) {
    const conv = r => { const o = {}; for (const k in r) o[k] = (typeof r[k] === "string" && !/Family|State|From|To|Month|Note|Reason|Basis|Kind|Decision|Status|States|Company/.test(k) && /^-?\d+(\.\d+)?$/.test(r[k])) ? Number(r[k]) : r[k]; return o; };
    const ch = (d.ch || []).map(conv);
    ch.sort((a, b) => (num(b["Spend Now"]) || 0) - (num(a["Spend Now"]) || 0));
    const by = (rows, key) => { const m = {}; (rows || []).forEach(r => (m[r[key]] = m[r[key]] || []).push(conv(r))); return m; };
    return { ch, st: by(d.st, "Family"), mo: by(d.mo, "Family"), cv: by(d.cv, "Family"), cap: (d.cap || [])[0] || null };
  }

  function pill(dec) { const x = DEC[dec] || DEC.Hold; return '<span class="rs-pill ' + x.cls + '">' + esc(x.say) + "</span>"; }

  /* an interval drawn against the value line: the bar is the interval, the dot the middle, the tick V */
  function ivBar(lo, mid, hi, V, max) {
    if (lo == null || hi == null || !max) return "";
    const p = x => Math.max(0, Math.min(100, 100 * x / max));
    return '<span class="asp-iv" aria-hidden="true"><i class="asp-iv-r" style="left:' + p(lo) + "%;width:" + Math.max(1, p(hi) - p(lo)) + '%"></i>'
      + (mid != null ? '<i class="asp-iv-m" style="left:' + p(mid) + '%"></i>' : "")
      + (V ? '<i class="asp-iv-v" style="left:' + p(V) + '%"></i>' : "") + "</span>";
  }
  function cpbText(c, lo, hi) {
    if (c == null) return '<span class="asp-faint">no bookings</span>' + (lo != null ? ' <span class="asp-faint">(at least ' + money(lo) + ")</span>" : "");
    return money(c) + ' <span class="asp-faint">' + money(lo) + "–" + money(hi) + "</span>";
  }

  function head() {
    return RSC.pageHeadHtml({ title: "Ad Spend Plan", key: "ad-plan", chip: "Recommendation for marketing",
      sub: "What to spend on each ad channel this winter, and the evidence behind every number. Click a channel for its proof.",
      howTitle: "How it's decided", how: HOW });
  }

  function teamHtml(c) {
    if (!c) return "";
    const jobs = num(c["Jobs"]), ly = num(c["Jobs LY"]), cd = num(c["Crew Days"]), cdp = num(c["Crew Days Possible"]);
    const dl = num(c["Desk Leads"]), dr = num(c["Desk Room"]), cn = num(c["Control Now"]), cl = num(c["Control LY"]);
    return '<h2 class="asp-h2">The team today</h2>' + RSC.kpisHtml([
      { label: "Jobs, last 4 weeks", value: n1(jobs), sub: n1(ly) + " in the same weeks a year ago" + (ly ? " (" + (jobs >= ly ? "+" : "") + Math.round(100 * (jobs / ly - 1)) + "%)" : "") },
      { label: "Crew-days used", value: pct(cdp ? cd / cdp : null), sub: n1(cd) + " of about " + n1(cdp) + " (" + n1(c["Foremen"]) + " foremen × 5 days × 4 weeks)" },
      { label: "Sales desk load", value: pct(dr ? dl / dr : null), sub: n1(dl) + " leads in " + monthName(c["Desk Month"]) + " for " + n1(c["Desk Reps"]) + " working reps (room ~270 each)" },
      { label: "Unpaid sources' bookings", value: cl ? ((cn >= cl ? "+" : "") + Math.round(100 * (cn / cl - 1)) + "%") : "—", sub: span(c["Control From"], c["Control To"]) + " vs a year earlier (one of the year comparison's controls)" },
    ]);
  }

  function planHtml(ch) {
    const now = ch.reduce((a, r) => a + (num(r["Spend Now"]) || 0), 0);
    const plan = ch.reduce((a, r) => a + (num(r["Plan Spend"]) || 0), 0);
    const dm = ch.reduce((a, r) => a + (num(r["Delta Mid"]) || 0), 0);
    const db = ch.reduce((a, r) => a + (num(r["Delta Mid B"]) || 0), 0);
    const counts = {};
    ch.forEach(r => counts[r.Decision] = (counts[r.Decision] || 0) + 1);
    const mix = ["Raise", "Cut", "Stop", "Test", "Hold", "Off"].filter(k => counts[k]).map(k => counts[k] + " " + DEC[k].say.toLowerCase()).join(" · ");
    return '<h2 class="asp-h2">The plan</h2>' + RSC.kpisHtml([
      { label: "Spend today", value: moneyK(now), sub: "a month, each channel's recent run rate" },
      { label: "Plan", value: moneyK(plan), sub: "a month for December–March (during the Google Local test)" },
      { label: "Change", value: (plan - now >= 0 ? "+" : "−") + moneyK(Math.abs(plan - now)), sub: mix },
      { label: "Bookings change", value: (dm >= 0 ? "+" : "−") + n1(Math.abs(dm)) + " a month", sub: "the model's middle; " + (db >= 0 ? "+" : "−") + n1(Math.abs(db)) + " if bookings followed spend fully (no k)" },
    ]);
  }

  function yearCell(r) {
    const st = r["T2 Status"];
    if (st === "ok") return '<span class="asp-t2 asp-t2-ok">e ' + f2(r["T2 E"]) + " ± " + f2(r["T2 SE"]) + "</span>";
    return '<span class="asp-t2">' + esc(YEAR[st] || "—") + "</span>";
  }

  function tableHtml(ch) {
    const maxC = Math.max(1, ...ch.map(r => Math.min(num(r["CPB Hi"]) || 0, 3 * (num(r["Value Per Booking"]) || 0))), ...ch.map(r => num(r["Value Per Booking"]) || 0)) * 1.05;
    const rows = ch.map(r => {
      const now = num(r["Spend Now"]), plan = num(r["Plan Spend"]), V = num(r["Value Per Booking"]);
      const open = S.open === r.Family;
      const es = num(r["E Star"]);
      return '<tr class="asp-row' + (open ? " on" : "") + '" data-fam="' + esc(r.Family) + '" tabindex="0" aria-expanded="' + open + '">'
        + '<td><b>' + esc(r.Family) + '</b> <span class="asp-car">' + (open ? "▾" : "▸") + "</span></td>"
        + "<td>" + pill(r.Decision) + "</td>"
        + '<td class="num">' + money(now) + '</td><td class="num"><b>' + money(plan) + "</b></td>"
        + '<td class="num ' + (plan > now ? "asp-up" : plan < now ? "asp-down" : "") + '">' + (Math.abs(plan - now) < 1 ? "—" : signed(plan - now)) + "</td>"
        + '<td class="asp-cpb">' + cpbText(num(r.CPB), num(r["CPB Lo"]), num(r["CPB Hi"])) + ivBar(num(r["CPB Lo"]), num(r.CPB), num(r["CPB Hi"]), V, maxC) + "</td>"
        + '<td class="num">' + money(V) + "</td>"
        + '<td class="num">' + f2(r.E) + ' <span class="asp-faint">± ' + f2(r["E SD"]) + "</span></td>"
        + '<td class="num">' + (es == null ? "—" : es > 9 ? "&gt;9" : f2(es)) + "</td>"
        + '<td class="num">' + (r["P Worth"] != null ? pct(r["P Worth"]) : "—") + "</td>"
        + "<td>" + yearCell(r) + "</td></tr>"
        + (open ? '<tr class="asp-open"><td colspan="11"><div id="apDetail"></div></td></tr>' : "");
    }).join("");
    const now = ch.reduce((a, r) => a + (num(r["Spend Now"]) || 0), 0), plan = ch.reduce((a, r) => a + (num(r["Plan Spend"]) || 0), 0);
    return '<h2 class="asp-h2">Spend per channel</h2>'
      + '<p class="asp-lead"><b>Average cost</b>: what a booking cost, with its 90% interval (the bar; the tick is what a booking earns). '
      + "<b>Response e</b>: how much bookings move with spend (e = 0.3: +10% spend, +3% bookings). <b>Break-even e*</b>: the response the "
      + "next booking would need to pay for itself, so a channel whose e is below e* is over-funded at the margin. <b>Worth it</b>: the share of "
      + "4,000 draws where the next booking earns more than it costs. <b>Year check</b>: the response implied by this year against last.</p>"
      + '<div class="asp-card"><div class="asp-scroll"><table class="asp-t"><thead><tr><th>Channel</th><th>Decision</th><th class="num">Today / mo</th>'
      + '<th class="num">Plan / mo</th><th class="num">Change</th><th>Average cost (90%)</th><th class="num">A booking earns</th>'
      + '<th class="num">Response e</th><th class="num">Break-even e*</th><th class="num">Worth it</th><th>Year check</th></tr></thead><tbody>' + rows
      + '</tbody><tfoot><tr><td>Total</td><td></td><td class="num">' + money(now) + '</td><td class="num">' + money(plan)
      + '</td><td class="num">' + signed(plan - now) + '</td><td colspan="6"></td></tr></tfoot></table></div></div>';
  }

  /* ---------------------------------------------------------------- one channel's proof */
  function yearTable(r, pre) {
    const T = pre === "T2";
    const from = T ? r["T2 From"] : r["J From"], to = T ? r["T2 To"] : r["J To"];
    if (!from) return '<p class="asp-note">' + esc((T ? r["T2 Note"] : r["J Note"]) || "No comparison possible.") + "</p>";
    const sN = num(T ? r["T2 Spend Now"] : r["J Spend Now"]), sL = num(T ? r["T2 Spend LY"] : r["J Spend LY"]);
    const bN = num(T ? r["T2 Book Now"] : r["J Book Now"]), bL = num(T ? r["T2 Book LY"] : r["J Book LY"]);
    const e = num(T ? r["T2 E"] : r["J E"]), se = num(T ? r["T2 SE"] : r["J SE"]);
    const st = T ? r["T2 Status"] : r["J Status"], note = T ? r["T2 Note"] : r["J Note"];
    const ch = (a, b) => b ? (a >= b ? "+" : "−") + Math.round(Math.abs(100 * (a / b - 1))) + "%" : "";
    let rows = "<tr><th>Months</th><td>" + esc(span(from, to)) + '</td><td class="asp-faint">vs the same months a year earlier</td></tr>'
      + "<tr><th>Spend</th><td>" + money(sN) + " vs " + money(sL) + "</td><td>" + ch(sN, sL) + "</td></tr>"
      + "<tr><th>Bookings</th><td>" + n1(bN) + " vs " + n1(bL) + "</td><td>" + ch(bN, bL) + "</td></tr>";
    if (T) {
      rows += "<tr><th>Control 1 · unpaid sources</th><td>" + n1(r["T2 Unpaid Now"]) + " vs " + n1(r["T2 Unpaid LY"]) + "</td><td>× " + f2(r["T2 R Unpaid"]) + "</td></tr>"
        + "<tr><th>Control 2 · steady paid channels</th><td>" + n1(r["T2 Steady Now"]) + " vs " + n1(r["T2 Steady LY"]) + "</td><td>× " + f2(r["T2 R Steady"]) + "</td></tr>";
    }
    rows += "<tr><th>Implied response e</th><td><b>" + f2(e) + (se != null ? " ± " + f2(se) : "") + "</b></td><td>" + (T ? "dispersion φ " + f2(r["T2 Phi"]) : "") + "</td></tr>"
      + "<tr><th>Verdict</th><td><b>" + esc(st === "ok" ? "read: used in the combined e" : YEAR[st] || st || "—") + "</b></td><td>" + esc(note || "") + "</td></tr>";
    return '<table class="asp-t asp-mini"><tbody>' + rows + "</tbody></table>";
  }

  function detailHtml(r) {
    const V = num(r["Value Per Booking"]), fam = r.Family;
    const states = (S.data.st[fam] || []).slice().sort((a, b) => (num(b.Spend) || 0) - (num(a.Spend) || 0));
    const pw = num(r["Prior Weight"]), es = num(r["E Star"]);
    const google = fam === "Google" || fam === "Google Local";
    const stRows = states.map(s => {
      const lo = num(s["CPB Lo"]), hi = num(s["CPB Hi"]);
      return "<tr><td><b>" + esc(s.State) + '</b></td><td class="num">' + money(s.Spend) + '</td><td class="num">' + n1(s["Leads Month"])
        + '</td><td class="num">' + n1(s.Bookings) + "</td><td>" + cpbText(num(s.CPB), lo, hi)
        + ivBar(lo, num(s.CPB), hi, V, Math.max(V * 2.5, 1)) + '</td><td class="num"><b>' + money(s["Plan Spend"]) + "</b></td><td>" + pill(s.Decision)
        + '</td><td class="asp-faint">' + esc(s["Spend Basis"]) + "</td></tr>";
    }).join("");
    const testBox = r["Test States"] ? '<section class="asp-box"><h4>The state test</h4><p class="asp-note">Pause it in <b>' + esc(r["Test States"])
      + "</b> for 8 weeks; the other states are the control. Those states bring about <b>" + n1(r["Test Leads"]) + "</b> leads in 8 weeks, so the test can detect a change in leads of <b>"
      + pct(r["Test MDE"]) + "</b> or more (80% power, 5% two-sided)" + (r.Decision === "Test" ? ", enough to be worth running." : ": not enough to be worth running, so the budget holds instead.") + "</p></section>" : "";
    return '<div class="asp-d">'
      + '<div class="asp-d-head"><h3>' + esc(fam) + " " + pill(r.Decision) + '</h3><p class="asp-reason">' + esc(r.Reason) + "</p></div>"
      + RSC.kpisHtml([
        { label: "Today → plan", value: money(r["Spend Now"]) + " → " + money(r["Plan Spend"]), sub: "a month · spend from " + (r["Spend Basis"] || "—") },
        { label: "Bookings change", value: (num(r["Delta Mid"]) >= 0 ? "+" : "") + n1(r["Delta Mid"]) + " a month", sub: "10–90%: " + n1(r["Delta Lo"]) + " to " + n1(r["Delta Hi"]) + "; " + n1(r["Delta Mid B"]) + " if bookings followed spend fully" },
        { label: "A booking earns", value: money(V), sub: "profit per job before ads · bills " + money(r["Billed Per Booking"]) },
        { label: "Average cost", value: r.CPB != null ? money(r.CPB) : "no bookings", sub: "90%: " + money(r["CPB Lo"]) + "–" + money(r["CPB Hi"]) + " · " + n1(r["Bookings Base"]) + " bookings, " + span(r["Base From"], r["Base To"]) },
      ])
      + '<div class="asp-grid">'
      + '<section class="asp-box"><h4>B · The response model</h4>'
      + '<p class="asp-note">b = <b>' + f2(r.B) + "</b> ± " + f2(r["B SD"]) + (pw != null ? " (" + pct(pw) + " a typical value for its kind, " + pct(1 - pw) + " its own history)" : "")
      + " × k = <b>" + f2(r.K) + "</b> ± " + f2(r["K SD"]) + " gives e = <b>" + f2(r["E Model"]) + "</b> ± " + f2(r["E Model SD"]) + "."
      + (num(r["Did Weight"]) > 0 ? " With the year comparison (weight " + pct(r["Did Weight"]) + "), the combined e is <b>" + f2(r.E) + "</b> ± " + f2(r["E SD"]) + "." : "")
      + " The next booking pays for itself only if e is above <b>e* = " + (es == null ? "—" : es > 9 ? "over 9" : f2(es)) + "</b>. It costs <b>" + money(r["MC Mid"])
      + "</b> (10–90%: " + money(r["MC Lo"]) + "–" + money(r["MC Hi"]) + ") against <b>" + money(V) + "</b> earned: worth it in <b>" + pct(r["P Worth"]) + "</b> of the draws.</p>"
      + '<div class="asp-chart"><canvas id="apCurve" aria-label="Bookings a month at each budget"></canvas></div>'
      + '<div class="asp-chart asp-chart-s"><canvas id="apNext" aria-label="Cost of the next booking at each budget"></canvas></div></section>'
      + '<section class="asp-box"><h4>C · This year against last year</h4>' + yearTable(r, "T2")
      + (google ? '<h4 class="asp-h4b">D · Google Ads and Google Local together</h4>' + yearTable(r, "J") : "") + "</section>"
      + "</div>" + testBox
      + '<section class="asp-box"><h4>History · 24 months</h4><div class="asp-grid3">'
      + '<div class="asp-chart asp-chart-s"><canvas id="apSpend" aria-label="Spend per month"></canvas></div>'
      + '<div class="asp-chart asp-chart-s"><canvas id="apBook" aria-label="Bookings per month"></canvas></div>'
      + '<div class="asp-chart asp-chart-s"><canvas id="apCpb" aria-label="Cost per booking per month"></canvas></div></div></section>'
      + (states.length ? '<section class="asp-box"><h4>By state · ' + esc(span(states[0].From, states[0].To)) + "</h4>"
        + '<div class="asp-scroll"><table class="asp-t"><thead><tr><th>State</th><th class="num">Spend / mo</th><th class="num">Leads / mo</th><th class="num">Bookings</th>'
        + '<th>Average cost (90%)</th><th class="num">Plan / mo</th><th>Decision</th><th>How spend is placed</th></tr></thead><tbody>'
        + stRows + "</tbody></table></div>"
        + '<p class="asp-note">A state loses its money when a booking there costs more than V even at the optimistic end. Where spend is “split by leads”, '
        + "the state's spend is the channel's spend shared by its leads, so its cost per booking follows its booking rate, not its own bill.</p></section>" : "")
      + "</div>";
  }

  function drawCharts(r) {
    S.charts.forEach(c => { try { c.destroy(); } catch (e) { /* gone */ } });
    S.charts = [];
    if (typeof Chart === "undefined") return;
    const fam = r.Family, V = num(r["Value Per Booking"]);
    const brand = css("--brand"), ink = css("--muted"), line = css("--line-2"), blue = css("--blue"), warn = css("--amber");
    const base = { responsive: true, maintainAspectRatio: false, animation: false,
      plugins: { legend: { display: false }, tooltip: { mode: "index", intersect: false } },
      scales: { x: { grid: { display: false }, ticks: { color: ink } }, y: { grid: { color: line }, ticks: { color: ink }, beginAtZero: true } } };
    const title = t => ({ display: true, text: t, color: ink, align: "start" });
    const cv = (S.data.cv[fam] || []).slice().sort((a, b) => num(a.Multiple) - num(b.Multiple));
    const mk = (id, cfg) => { const el = document.getElementById(id); if (el) S.charts.push(new Chart(el, cfg)); };
    if (cv.length) {
      const labels = cv.map(c => moneyK(num(c.Spend)));
      const planM = num(r["Plan Multiple"]);
      const mark = cv.map(c => (Math.abs(num(c.Multiple) - 1) < 1e-6 || Math.abs(num(c.Multiple) - planM) < 0.13) ? 5 : 0);
      mk("apCurve", { type: "line", data: { labels, datasets: [
        { label: "10%", data: cv.map(c => num(c["Book Lo"])), borderWidth: 0, pointRadius: 0, fill: false },
        { label: "90%", data: cv.map(c => num(c["Book Hi"])), borderWidth: 0, pointRadius: 0, fill: "-1", backgroundColor: brand + "33" },
        { label: "Bookings a month", data: cv.map(c => num(c["Book Mid"])), borderColor: brand, borderWidth: 2, pointRadius: mark, pointBackgroundColor: brand },
      ] }, options: Object.assign({}, base, { plugins: { legend: { display: false }, title: title("Winter bookings a month at each budget (band 10–90%; dots: today and the plan)") } }) });
      mk("apNext", { type: "line", data: { labels, datasets: [
        { label: "The next booking costs", data: cv.map(c => num(c["Next Cost"])), borderColor: warn, borderWidth: 2, pointRadius: 0 },
        { label: "A booking earns", data: cv.map(() => V), borderColor: blue, borderDash: [6, 4], borderWidth: 2, pointRadius: 0 },
      ] }, options: Object.assign({}, base, { plugins: { legend: { display: true, labels: { color: ink, boxWidth: 12 } }, title: title("The next booking's cost against what it earns") } }) });
    }
    const mo = (S.data.mo[fam] || []).slice().sort((a, b) => a.Month < b.Month ? -1 : 1);
    if (mo.length) {
      const labels = mo.map(m => monthName(m.Month).replace(" 20", " '"));
      mk("apSpend", { type: "bar", data: { labels, datasets: [{ label: "Spend", data: mo.map(m => num(m.Spend)), backgroundColor: brand, borderRadius: 4 }] },
        options: Object.assign({}, base, { plugins: { legend: { display: false }, title: title("Spend per month") } }) });
      mk("apBook", { type: "bar", data: { labels, datasets: [{ label: "Bookings", data: mo.map(m => num(m.Bookings)), backgroundColor: blue, borderRadius: 4 }] },
        options: Object.assign({}, base, { plugins: { legend: { display: false }, title: title("Bookings per month") } }) });
      mk("apCpb", { type: "line", data: { labels, datasets: [
        { label: "Cost per booking", data: mo.map(m => num(m.Bookings) ? num(m.Spend) / num(m.Bookings) : null), borderColor: warn, borderWidth: 2, pointRadius: 2, spanGaps: false },
        { label: "A booking earns", data: mo.map(() => V), borderColor: blue, borderDash: [6, 4], borderWidth: 2, pointRadius: 0 },
      ] }, options: Object.assign({}, base, { plugins: { legend: { display: false }, title: title("Cost per booking per month (dashed: what it earns)") } }) });
    }
  }

  /* PROVISIONAL (his word, 1 Dec 2026: "we cant plan for anything until we correct novembers data from our software").
     Since 23 Nov the office closes jobs in the software, which the portal can't read yet (ZTS-15): while the closings
     stop short of the window, recent jobs and bookings are understated and so is everything built on them. */
  function provisionalHtml(c) {
    const last = c && c["Closings Last"], to = c && c["To"];
    if (!last || !to || String(last).slice(0, 10) >= String(to).slice(0, 10)) return "";
    return '<div class="asp-warn" role="alert"><b>Provisional: don’t act on this plan yet.</b> Closed jobs in the portal stop on '
      + esc(new Date(String(last).slice(0, 10) + "T12:00:00Z").toLocaleDateString("en-US", { day: "numeric", month: "long", timeZone: "UTC" }))
      + ": since then the office closes jobs in the software, which the portal can’t read yet. Recent jobs and bookings are "
      + "understated, and so are the team figures and every channel’s results below. The plan is read again once the software’s "
      + "data is loaded.</div>";
  }

  function paint(host) {
    const d = S.data;
    host.innerHTML = '<div class="asp">' + head() + provisionalHtml(d.cap) + teamHtml(d.cap) + planHtml(d.ch) + tableHtml(d.ch)
      + '<p class="asp-foot">Built ' + esc(String((d.ch[0] || {})["Update Date"] || "").slice(0, 16)) + " UTC with the hourly data run · a recommendation for marketing; nothing here changes an ad account.</p></div>";
    host.querySelectorAll("tr.asp-row").forEach(tr => {
      const go = () => {
        const f = tr.getAttribute("data-fam");
        S.open = S.open === f ? null : f;
        try { S.open ? sessionStorage.setItem(LS, S.open) : sessionStorage.removeItem(LS); } catch (e) { /* none */ }
        paint(host);
        if (S.open) { const el = host.querySelector(".asp-open"); if (el) el.scrollIntoView({ block: "nearest", behavior: "smooth" }); }
      };
      tr.onclick = go;
      tr.onkeydown = ev => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); go(); } };
    });
    if (S.open) {
      const r = d.ch.find(x => x.Family === S.open);
      const box = host.querySelector("#apDetail");
      if (r && box) { box.innerHTML = detailHtml(r); drawCharts(r); }
    }
  }

  registerPage({
    id: "ad-plan",
    group: "administration",
    title: "Ad Spend Plan",
    async render(host) {
      injectStyle();
      try { S.open = sessionStorage.getItem(LS) || null; } catch (e) { S.open = null; }
      host.innerHTML = RSC.loadingHtml("Ad Spend Plan", "Reading each channel's evidence…");
      try {
        const [ch, st, mo, cv, cap] = await Promise.all(["ap_channel", "ap_state", "ap_month", "ap_curve", "ap_cap"].map(k => RS.load(k)));
        S.data = prep({ ch, st, mo, cv, cap });
      } catch (e) {
        RSC.failed(host, { title: "The Ad Spend Plan couldn't load", error: String(e && e.message || e), onRetry: () => this.render(host) });
        return;
      }
      if (!S.data.ch.length) {
        host.innerHTML = head() + RSC.emptyHtml({ title: "The plan's numbers aren't ready", body: "They are rebuilt with the hourly data run." });
        return;
      }
      paint(host);
    },
  });

  function injectStyle() {
    if (document.getElementById("asp-style")) return;
    const st = document.createElement("style");
    st.id = "asp-style";
    st.textContent = [
      ".asp{min-width:0}",
      ".asp-h2{font-size:17px;margin:22px 0 10px;color:var(--ink)}",
      ".asp-warn{margin:12px 0 4px;padding:12px 16px;border-radius:12px;background:var(--warn-bg);color:var(--ink);border:1px solid var(--warn);border-left-width:5px;font-size:14px;line-height:1.55;max-width:120ch}",
      ".asp-warn b{color:var(--warn)}",
      ".asp-lead{color:var(--muted);font-size:13.5px;margin:0 0 10px;max-width:120ch;line-height:1.55}",
      ".asp-card{background:var(--panel);border:1px solid var(--line-2);border-radius:14px;overflow:hidden;box-shadow:0 1px 2px rgba(15,23,42,.06),0 6px 18px rgba(15,23,42,.05)}",
      ".asp-scroll{overflow-x:auto;max-width:100%}",
      ".asp-t{width:100%;border-collapse:collapse;font-size:14px;font-variant-numeric:tabular-nums}",
      ".asp-t th{text-align:left;white-space:nowrap;padding:11px 12px;font-size:12px;font-weight:800;letter-spacing:.05em;text-transform:uppercase;color:var(--ink);background:color-mix(in srgb,var(--brand) 16%,var(--panel));border-bottom:2px solid var(--brand)}",
      ".asp-t td{padding:10px 12px;border-bottom:1px solid var(--line-2);vertical-align:middle;color:var(--ink)}",
      ".asp-t th.num,.asp-t td.num{text-align:right}",
      ".asp-t tfoot td{font-weight:800;background:var(--panel-2);border-top:2px solid var(--line-2);border-bottom:0}",
      ".asp-t tr.asp-row{cursor:pointer}",
      ".asp-t tr.asp-row td:first-child{box-shadow:inset 3px 0 0 transparent}",
      ".asp-t tr.asp-row:hover td:first-child,.asp-t tr.asp-row.on td:first-child{box-shadow:inset 3px 0 0 var(--brand)}",
      ".asp-t tr.asp-row.on td{background:color-mix(in srgb,var(--brand) 7%,var(--panel))}",
      ".asp-t tr.asp-row:focus-visible{outline:2px solid var(--brand);outline-offset:-2px}",
      ".asp-t tr.asp-open>td{background:var(--panel-2);padding:16px}",
      ".asp-car{color:var(--faint);font-size:12px}",
      ".asp-up{color:var(--pos);font-weight:700}",
      ".asp-down{color:var(--warn);font-weight:700}",
      ".asp-faint{color:var(--faint);font-size:12.5px}",
      ".asp-cpb{min-width:190px;white-space:nowrap}",
      ".asp-iv{position:relative;display:block;height:8px;margin-top:5px;background:var(--panel-2);border-radius:4px}",
      ".asp-iv-r{position:absolute;top:1px;height:6px;border-radius:3px;background:color-mix(in srgb,var(--blue) 45%,transparent)}",
      ".asp-iv-m{position:absolute;top:-1px;width:10px;height:10px;margin-left:-5px;border-radius:50%;background:var(--blue)}",
      ".asp-iv-v{position:absolute;top:-3px;width:2px;height:14px;margin-left:-1px;background:var(--ink)}",
      ".asp-t2{font-size:12.5px;font-weight:700;padding:2px 9px;border-radius:999px;white-space:nowrap;background:var(--panel-2);color:var(--muted);border:1px solid var(--line-2)}",
      ".asp-t2-ok{background:var(--pos-bg);color:var(--pos);border-color:transparent}",
      ".asp-d{display:grid;gap:14px}",
      ".asp-d-head h3{margin:0;font-size:19px;color:var(--ink);display:flex;align-items:center;gap:10px;flex-wrap:wrap}",
      ".asp-reason{margin:6px 0 0;color:var(--muted);font-size:14px;max-width:120ch}",
      ".asp-grid{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);gap:14px}",
      ".asp-grid3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}",
      ".asp-box{background:var(--panel);border:1px solid var(--line-2);border-radius:12px;padding:14px 16px;min-width:0}",
      ".asp-box h4{margin:0 0 8px;font-size:14px;color:var(--ink);text-transform:uppercase;letter-spacing:.04em}",
      ".asp-box h4.asp-h4b{margin-top:16px}",
      ".asp-note{margin:0 0 10px;color:var(--muted);font-size:13.5px;line-height:1.6}",
      ".asp-chart{position:relative;height:230px;margin-top:6px}",
      ".asp-chart-s{height:190px}",
      ".asp-mini th{background:none;border-bottom:1px solid var(--line-2);text-transform:none;letter-spacing:0;font-size:13px;color:var(--muted);width:38%;white-space:normal}",
      ".asp-mini td{font-size:13.5px}",
      ".asp-foot{color:var(--faint);font-size:12.5px;margin:12px 0 0}",
      "@media (max-width:900px){.asp-grid,.asp-grid3{grid-template-columns:1fr}}",
    ].join("\n");
    document.head.appendChild(st);
  }
})();

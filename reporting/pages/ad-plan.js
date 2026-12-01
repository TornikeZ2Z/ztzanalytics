/* AD SPEND PLAN (ZTZ-202) — where to raise the ad budget, where to cut it, and which areas to focus on this winter.

   His words (1 Dec 2026): "with the todays staff how it should be re-arranged, where should we rise quantities"; then,
   on version 1: "kinda good looking but stupid ... we may rise a budget just to have jobs for the crews so we can hold
   them, what is the booking rate so if we raise it will go down, what is the ROI / ROA ... just tell where to increase
   budget ... which areal to focus on". His picks: a crew floor of 3 days a week, states grouped by crew pool, the moves
   first. A RECOMMENDATION for marketing: nothing here changes an ad account (his rule: "we dont touch the marketings
   actions - we just let them know our reccomendations").

   The numbers are built hourly by src/ad_plan.py: per channel and state, what the next booking costs (the booking-rate
   falloff measured, the lead response from the planner discounted by its backtest), what a booking earns and bills,
   the crew pools against the floor, and the plan. This page only shows them. Admins only, beside the Ads Budget
   Planner in Administration. CSS prefix asp- (ap- belongs to Area Plan). */
(function () {
  const LS = "adplan.open";
  const esc = s => RSC.esc(s == null ? "" : String(s));
  const num = v => (v == null || v === "" ? null : Number(v));
  const money = v => v == null || !isFinite(v) ? "—" : "$" + Math.round(v).toLocaleString("en-US");
  const moneyK = v => v == null || !isFinite(v) ? "—" : Math.abs(v) >= 1000 ? "$" + (v / 1000).toFixed(1) + "k" : money(v);
  const signed = v => v == null || !isFinite(v) ? "—" : (v > 0 ? "+" : v < 0 ? "−" : "") + money(Math.abs(v));
  const signedK = v => v == null || !isFinite(v) ? "—" : (v > 0 ? "+" : v < 0 ? "−" : "") + moneyK(Math.abs(v));
  const n1 = v => v == null || !isFinite(v) ? "—" : Math.abs(v) >= 100 ? Math.round(v).toLocaleString("en-US") : (Math.round(v * 10) / 10).toString();
  const sn1 = v => v == null || !isFinite(v) ? "—" : Math.abs(v) < 0.05 ? "0" : (v > 0 ? "+" : "−") + n1(Math.abs(v));
  /* the next booking: unknown for Google (mixed with organic), none to price where no booking came */
  const nextCost = r => r.Family === "Google" ? '<span class="asp-faint">unknown</span>' : !(num(r.Bookings) > 0) && r.State ? '<span class="asp-faint">no bookings</span>' : money(num(r["MC Mid"]));
  const f2 = v => v == null || !isFinite(v) ? "—" : Number(v).toFixed(2);
  const pct = v => v == null || !isFinite(v) ? "—" : Math.round(100 * v) + "%";
  const pct1 = v => v == null || !isFinite(v) ? "—" : (Math.round(1000 * v) / 10) + "%";
  const x1 = v => v == null || !isFinite(v) ? "—" : (Math.round(10 * v) / 10).toFixed(1) + "×";
  const monthName = m => { if (!m) return ""; const [y, mo] = String(m).split("-"); return new Date(Date.UTC(+y, +mo - 1, 15)).toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" }); };
  const span = (a, b) => monthName(a) + (b && b !== a ? "–" + monthName(b) : "");
  const sureText = p => p == null ? "—" : (p > 0.9 ? "over 90%" : pct(p));

  const CH_COLS = ["Company", "Family", "Kind", "Base From", "Base To", "Spend Basis", "Spend Now", "Spend Avg", "Bookings Base",
    "Bookings Now", "Leads Now", "Value Per Booking", "Billed Per Booking", "Keep Per Booking", "CPB", "CPB Lo", "CPB Hi", "B", "B SD", "K", "K SD",
    "E Lead", "E Lead SD", "E Lead Used", "G", "G SD", "G Raw", "G Raw SE", "G Pool", "G Pool SE", "G Cells", "E Model",
    "E Model SD", "E", "E SD", "E Star", "Did Weight", "Prior Weight", "E Basis", "Season Factor", "Bookings Winter", "MC Lo",
    "MC Mid", "MC Hi", "P Worth", "Best Multiple", "Rate", "Rate Plan", "ROAS", "POAS", "T2 From", "T2 To", "T2 Spend Now",
    "T2 Spend LY", "T2 Book Now", "T2 Book LY", "T2 Unpaid Now", "T2 Unpaid LY", "T2 Steady Now", "T2 Steady LY", "T2 R Unpaid",
    "T2 R Steady", "T2 E", "T2 SE", "T2 Phi", "T2 Status", "T2 Note", "J From", "J To", "J Spend Now", "J Spend LY", "J Book Now",
    "J Book LY", "J E", "J SE", "J Status", "J Note", "Test States", "Test MDE", "Test Leads", "Test Control", "Decision", "Reason", "Plan Spend",
    "Plan Multiple", "Delta Lo", "Delta Mid", "Delta Hi", "Delta Jobs", "Profit Change", "Floor Cost", "Season Spend", "Season Jobs Plan",
    "Season Jobs Measured", "Season Jobs Autumn", "Update Date"];
  const DS = {
    ap_channel: { table: "mart_adplan_channel", cols: CH_COLS },
    ap_state: { table: "mart_adplan_state", cols: ["Company", "Family", "State", "Pool", "From", "To", "Spend", "Spend Now",
      "Spend Basis", "Bookings", "Bookings Month", "Leads Month", "Rate", "Rate Plan", "CPL", "CPB", "CPB Lo", "CPB Hi",
      "Value Per Booking", "Billed Per Booking", "Keep Per Booking", "ROAS", "POAS", "MC Lo", "MC Mid", "MC Hi", "P Profit", "P Keep", "Sure", "Plan Spend", "Plan Multiple",
      "Decision", "Why", "Reason", "Delta Lo", "Delta Mid", "Delta Hi", "Delta Jobs", "Profit Change", "Floor Cost"] },
    ap_month: { table: "mart_adplan_month", cols: ["Company", "Family", "Month", "Spend", "Leads", "Bookings", "Bookings Raw", "Control Bookings"] },
    ap_curve: { table: "mart_adplan_curve", cols: ["Company", "Family", "Multiple", "Spend", "Book Lo", "Book Mid", "Book Hi", "Next Cost"] },
    ap_cap: { table: "mart_adplan_capacity", cols: ["Company", "Pool", "From", "To", "Jobs", "Jobs LY", "Foremen", "Foremen LY",
      "Crew Days", "Crew Days LY", "Crew Days Possible", "Desk Month", "Desk Reps", "Desk Leads", "Desk Room", "Control Now",
      "Control LY", "Control From", "Control To", "K", "K SD", "Closings Last", "Plan Months", "Floor", "Winter Ratio",
      "Pool Foremen", "Per Week", "Winter Per Week", "Plan Per Week", "Gap Jobs", "Short Jobs", "Plan Jobs", "Fill Jobs",
      "Fill Spend", "Occasional", "Crew Pay", "Spend Now", "Plan Spend", "Delta Mid", "Profit Change", "Floor Cost", "ROAS", "POAS", "G Pool", "G Pool SE",
      "G Cells", "Update Date"] },
  };
  DS.ap_kpi = { table: "mart_adplan_kpi", cols: ["Company", "Month", "Kpi", "Kind", "Value", "Partial", "Basis", "Update Date"] };
  for (const k in DS) if (!RS.DATASETS[k]) RS.DATASETS[k] = Object.assign({ dateCols: {}, defaultDate: null }, DS[k]);

  const DEC = {
    Raise: { cls: "ok", say: "Raise" }, Cut: { cls: "warn", say: "Cut" }, Stop: { cls: "bad", say: "Stop" },
    Test: { cls: "info", say: "Test raise" }, Hold: { cls: "mute", say: "Hold" }, Off: { cls: "mute", say: "Off" },
    Shift: { cls: "info", say: "Shift" },
  };
  const WHY = { profit: "on profit", crews: "for the crews", "profit+crews": "profit + crews" };
  const POOLS = ["NJ + NY", "PA + DE + MD", "CT + MA + RI"];
  const POOL_STATES = { "NJ + NY": ["NJ", "NY"], "PA + DE + MD": ["PA", "DE", "MD", "VA"], "CT + MA + RI": ["CT", "MA"] };
  const YEAR = { ok: "read", confounded: "can't be read", none: "no comparison" };
  const S = { data: null, open: null, charts: [], kpi: null, month: null, review: null, reviewErr: null, calc: null, edit: null, goalsOpen: false, moreOpen: false };

  const HOW = "<p><b>The question, per channel and state:</b> does the next dollar bring a booking worth more than it costs? "
    + "A booking <b>earns</b> its jobs' winter profit (the closing sheet's “Profit per Job”: the bill less that job's own crew, truck and "
    + "material costs, no overhead) and <b>bills</b> its jobs' winter bill. The software's jobs (from 23 November) have no profit yet, so "
    + "they count at their channel and state's margin.</p>"
    + "<p><b>The next booking costs more than the average one</b>, for two reasons. Extra spend buys extra leads at a higher price "
    + "(the <b>lead response</b>), and the extra leads book at a lower rate (the <b>booking-rate falloff g</b>). The next booking costs "
    + "the average cost ÷ e, with e = lead response × g. <b>g is measured</b> on 24 months of channel × state × month counts (how bookings "
    + "followed leads within one channel and state, with the season and the company-wide level taken out). g = 0.8 means +10% leads "
    + "bring +8% bookings, so the booking rate falls about 2%. It reads leads that came for any reason, so it stands in for how ad-bought "
    + "leads book. The <b>lead response</b> is the Ads Budget Planner's. For click channels (and flat-billed Angi) it is multiplied by "
    + "k (about 0.35): past spend changes moved bookings only about a third as far as fitted curves said. For pay-per-lead channels "
    + "that view and “each lead bought at its price” disagree, so k is drawn between the two. Everything is drawn 4,000 times, so each "
    + "step says how sure it is, <i>under these assumptions</i>.</p>"
    + "<p><b>Billed per $1</b> (ROAS) and <b>profit per $1</b> are the last three months' bookings × what a booking bills or earns, "
    + "÷ the spend. They describe the <i>average</i> dollar: a channel can return 3× on average and still lose money on the <i>next</i> dollar.</p>"
    + "<p><b>The crew floor (3 days a week per foreman).</b> Each foreman with 4+ days in the last four weeks belongs to the pool where "
    + "most of his jobs were (fewer days: occasional, outside the floor). This winter's crew-days = the last four weeks × the usual "
    + "Dec–Mar level against November (crew-days follow the jobs). While a pool is below the floor, a booking in its states is worth "
    + "buying up to its <b>profit plus the crew's pay</b> on it (about $580 a job): beyond that, paying the crew directly would be "
    + "cheaper (truck, fuel and materials aren't saved by idling). Above the floor, a booking is worth its profit.</p>"
    + "<p><b>States</b> take their share of the channel's spend and bookings from the state data's last three months, at the channel's "
    + "current level (so Google Local's states are priced at its new campaign since 16 October). A state's bookings are pulled toward what "
    + "it would bring at the channel's average cost, so a state with 0 or 1 booking isn't judged on noise.</p>"
    + "<p><b>The rule.</b> <b>Stop</b>: no bookings where a paying channel would have brought several, or the cost is over twice what a "
    + "booking earns even at the optimistic end. <b>Raise</b> when the next booking earns more than it costs in 85%+ of draws, <b>Cut</b> "
    + "when in 15% or fewer, <b>Hold</b> between. Then, for each pool below the floor, a cut is held when its jobs may still be worth "
    + "their profit plus the crew's pay (or its response is mostly assumed), and the cheapest next bookings are raised until the floor "
    + "is met. <b>Google</b> Ads are mixed with organic Google search, "
    + "so history can't price its next booking. Where a Google booking pays even if half of them would have come anyway, and crews need "
    + "jobs, the step is a <b>test raise</b>, read on Google's own paid conversions (no organic) against the Google states left alone, "
    + "with the rise the test can see. Every step is at most ±30%, then the plan is read again after "
    + "4 weeks. Postcards are decided per mailing (none before April), so they are left out of the winter plan.</p>"
    + "<p>A recommendation for marketing: nothing on this page changes an ad account.</p>";

  function css(v) { return getComputedStyle(document.documentElement).getPropertyValue(v).trim() || "#888"; }

  function prep(d) {
    const keep = /Family|State|Pool|From|To|Month|Note|Reason|Basis|Kind|Decision|Status|States|Company|Why/;
    const conv = r => { const o = {}; for (const k in r) o[k] = (typeof r[k] === "string" && !keep.test(k) && /^-?\d+(\.\d+)?$/.test(r[k])) ? Number(r[k]) : r[k]; return o; };
    const ch = (d.ch || []).map(conv);
    ch.sort((a, b) => (num(b["Spend Now"]) || num(b["Spend Avg"]) || 0) - (num(a["Spend Now"]) || num(a["Spend Avg"]) || 0));
    const cells = (d.st || []).map(conv);
    const by = (rows, key) => { const m = {}; (rows || []).forEach(r => (m[r[key]] = m[r[key]] || []).push(r)); return m; };
    const cap = (d.cap || []).map(conv);
    return { ch, cells, st: by(cells, "Family"), mo: by((d.mo || []).map(conv), "Family"), cv: by((d.cv || []).map(conv), "Family"),
      cap: cap.find(r => r.Pool === "All" || r.Pool == null) || cap[0] || null, pools: cap.filter(r => r.Pool && r.Pool !== "All") };
  }

  function pill(dec) { const x = DEC[dec] || DEC.Hold; return '<span class="rs-pill ' + x.cls + '">' + esc(x.say) + "</span>"; }
  function whyTag(w, dec) {
    if (dec === "Test") return '<span class="asp-why asp-why-test">test</span>';
    return w && WHY[w] ? '<span class="asp-why asp-why-' + (w === "crews" ? "crew" : "profit") + '">' + esc(WHY[w]) + "</span>" : "";
  }

  /* an interval drawn against the value line: the bar is the interval, the dot the middle, the tick what it earns */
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
  function rateText(a, b) {
    if (a == null) return "—";
    if (b == null || Math.abs(b - a) < 0.0005) return pct1(a);
    return pct1(a) + ' <span class="asp-faint">→ ' + pct1(b) + "</span>";
  }

  function head() {
    return RSC.pageHeadHtml({ title: "Ad Spend Plan", key: "ad-plan", chip: "Recommendation for marketing",
      sub: "What to do with the ad budget this winter, how the month is going against its goals, and each department's projects. "
        + "How we worked it out is folded at the bottom.",
      howTitle: "How it's decided", how: HOW });
  }

  /* ---------------------------------------------------------------- the answer */
  function answerHtml(d) {
    const c = d.cap || {};
    const now = num(c["Spend Now"]), plan = num(c["Plan Spend"]);
    const ch = d.ch;
    const dLo = ch.reduce((a, r) => a + (num(r["Delta Lo"]) || 0), 0), dHi = ch.reduce((a, r) => a + (num(r["Delta Hi"]) || 0), 0);
    const pc = ch.find(r => r.Kind === "mail");
    const kp = RSC.kpisHtml([
      { label: "Ad spend a month", value: moneyK(now) + " → " + moneyK(plan), sub: "Dec–Mar · " + signedK(plan - now) + (pc ? " · postcards apart (none mailed before April)" : "") },
      { label: "Bookings", value: sn1(num(c["Delta Mid"])) + " a month", sub: "10–90%: " + sn1(dLo) + " to " + sn1(dHi) + " (each channel's range added up)" },
      { label: "Profit", value: signedK(num(c["Profit Change"])) + " a month", sub: "the bookings' profit change less the spend change (the middle; it leans on k, see below)" },
      { label: "Crew days a week, per foreman", value: f2(num(c["Winter Per Week"])) + " → " + f2(num(c["Plan Per Week"])), sub: "this winter without → with the plan · the floor is " + n1(num(c.Floor)) },
    ]);
    return '<h2 class="asp-h2">The answer</h2>' + kp + '<p class="asp-sum">' + summaryText(d) + "</p>";
  }

  function summaryText(d) {
    const moves = d.cells.filter(r => !["Hold", "Off"].includes(r.Decision) && Math.abs((num(r["Plan Spend"]) || 0) - (num(r["Spend Now"]) || 0)) >= 50);
    const group = dec => {
      const m = {};
      moves.filter(r => r.Decision === dec).forEach(r => (m[r.Family] = m[r.Family] || []).push(r));
      return Object.keys(m).sort((a, b) => sumAbs(m[b]) - sumAbs(m[a])).map(f => "<b>" + esc(f) + "</b>" + (m[f][0].State === "All" ? "" : " in " + listAnd(m[f].sort((a, b) => sumAbs([b]) - sumAbs([a])).map(r => r.State))));
    };
    const sumAbs = rs => rs.reduce((a, r) => a + Math.abs((num(r["Plan Spend"]) || 0) - (num(r["Spend Now"]) || 0)), 0);
    const parts = [];
    const add = (word, dec) => { const g = group(dec); if (g.length) parts.push(word + " " + listAnd(g)); };
    add("Raise", "Raise"); add("Test a raise of", "Test"); add("Cut", "Cut"); add("Stop", "Stop");
    const held = d.cells.filter(r => r.Decision === "Hold" && r.Why === "crews");
    let s = parts.length ? parts.join(". ") + "." : "Hold every channel: no step is clear enough to take.";
    s += areasText(d);
    if (held.length) s += " Hold " + listAnd(held.map(r => esc(r.Family) + " " + esc(r.State))) + " to keep jobs for the crews.";
    const c = d.cap || {};
    if (num(c["Short Jobs"]) > 1) {
      s += " <b>Ads alone won't fill the crews:</b> even with the plan, the crew pools are about <b>" + n1(num(c["Short Jobs"]))
        + " jobs a month</b> short of " + n1(num(c.Floor)) + " days a week. Raising every channel (by up to half) until a booking costs its profit plus the crew's pay would add only about "
        + n1(num(c["Fill Jobs"])) + (num(c["Fill Spend"]) > 0 ? " for " + signedK(num(c["Fill Spend"])) + " a month" : "") + ". The rest has to come from converting more of the leads we already get.";
      /* the same gap in booking-rate points: on the leads the sales desk already works, one point is about leads / 100 jobs */
      const rest = num(c["Short Jobs"]) - (num(c["Fill Jobs"]) || 0), dl = num(c["Desk Leads"]);
      if (rest > 0.5 && dl > 0) s += " That is about <b>+" + (Math.round(1000 * rest / dl) / 10) + " points of booking rate</b> on the ~"
        + n1(dl) + " leads a month the sales desk works (each point is about " + n1(dl / 100) + " jobs).";
    }
    const cuts = d.cells.filter(r => r.Decision === "Cut" && r.Why === "profit").length;
    if (cuts) s += " <span class=\"asp-caveat\">The cuts lean on one measured fact: past spend changes moved bookings only about a third as far as fitted curves said (k ≈ "
      + f2(num(c.K)) + "). If that is too pessimistic, they cost more bookings than shown, so each is one −30% step, read again after 4 weeks.</span>";
    return s;
  }
  /* the areas: states whose money holds or grows (best billed per $1 first), and where it pulls back most */
  function areasText(d) {
    const st = {};
    d.cells.filter(r => r.State !== "All" && r.State !== "Other").forEach(r => {
      const x = st[r.State] = st[r.State] || { now: 0, plan: 0, rev: 0, sw: 0 };
      x.now += num(r["Spend Now"]) || 0; x.plan += num(r["Plan Spend"]) || 0;
      x.rev += (num(r.ROAS) || 0) * (num(r.Spend) || 0); x.sw += num(r.Spend) || 0;
    });
    const rows = Object.keys(st).map(k => Object.assign({ st: k }, st[k])).filter(x => x.now >= 500);
    const byKeep = rows.slice().sort((a, b) => b.plan / b.now - a.plan / a.now);
    let keep = byKeep.filter(x => x.plan >= x.now * 0.9);
    if (!keep.length) keep = byKeep.slice(0, 2);
    const back = byKeep.filter(x => x.plan < x.now * 0.85 && !keep.includes(x)).reverse();
    if (!keep.length && !back.length) return "";
    const ch = x => { const v = 100 * (x.plan / x.now - 1); return Math.abs(v) < 0.5 ? "holds" : (v > 0 ? "+" : "−") + Math.round(Math.abs(v)) + "%"; };
    return " <b>Areas:</b> focus on " + listAnd(keep.map(x => esc(x.st) + " (" + ch(x) + ", " + x1(x.sw ? x.rev / x.sw : null) + " billed per $1)"))
      + ", where the money holds best" + (back.length ? "; pull back most in " + listAnd(back.map(x => esc(x.st) + " (" + ch(x) + ")")) : "") + ".";
  }
  function listAnd(a) { return a.length <= 1 ? (a[0] || "") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1]; }

  /* ---------------------------------------------------------------- where to move money */
  function movesHtml(d) {
    const rows = d.cells.filter(r => Math.abs((num(r["Plan Spend"]) || 0) - (num(r["Spend Now"]) || 0)) >= 50 && r.Decision !== "Off")
      .sort((a, b) => Math.abs(num(b["Plan Spend"]) - num(b["Spend Now"])) - Math.abs(num(a["Plan Spend"]) - num(a["Spend Now"])));
    if (!rows.length) return '<h2 class="asp-h2">Where to move money</h2><p class="asp-note">No channel or state moves this time: every step is a hold.</p>';
    const body = rows.map(r => {
      const now = num(r["Spend Now"]), plan = num(r["Plan Spend"]), up = plan > now;
      const keep = r.Why === "crews" || r.Why === "profit+crews";
      const ref = keep ? num(r["Keep Per Booking"]) : num(r["Value Per Booking"]);
      return '<tr class="asp-mv" data-fam="' + esc(r.Family) + '" tabindex="0">'
        + '<td><span class="asp-arrow ' + (up ? "asp-up" : "asp-down") + '" aria-hidden="true">' + (up ? "▲" : "▼") + "</span> <b>" + esc(r.Family) + "</b>"
        + (r.State !== "All" ? " · " + esc(r.State) : ' <span class="asp-faint">· all states</span>') + (r.Pool ? ' <span class="asp-chip">' + esc(r.Pool) + "</span>" : "")
        + '<div class="asp-mv-why">' + esc(r.Reason) + "</div></td>"
        + "<td>" + pill(r.Decision) + " " + whyTag(r.Why, r.Decision) + "</td>"
        + '<td class="num">' + money(now) + " → <b>" + money(plan) + '</b><div class="' + (up ? "asp-up" : "asp-down") + '">' + signed(plan - now) + "</div></td>"
        + '<td class="num">' + x1(num(r.ROAS)) + '<div class="asp-faint">' + x1(num(r.POAS)) + " profit" + (r.Family === "Google" ? ", organic incl." : "") + "</div></td>"
        + '<td class="num">' + rateText(num(r.Rate), num(r["Rate Plan"])) + "</td>"
        + '<td class="num">' + nextCost(r)
        + '<div class="asp-faint">vs ' + money(ref) + (keep ? " profit + crew pay" : " earned") + "</div></td>"
        + '<td class="num">' + sn1(num(r["Delta Jobs"])) + "</td>"
        + '<td class="num">' + (r.Decision === "Test" ? '<span class="asp-faint">a test</span>' : r.Decision === "Stop" ? '<span class="asp-faint">rule</span>' : sureText(num(r.Sure))) + "</td></tr>";
    }).join("");
    return '<h2 class="asp-h2">Where to move money</h2>'
      + '<p class="asp-lead">Every change, largest first. <b>Billed per $1</b> (ROAS) and <b>profit per $1</b> describe the average dollar over the last three months; '
      + "the <b>next booking</b> is what one more booking would cost at today's spend, against what it earns (or its profit plus the crew's pay, where it's for the crews). "
      + "<b>Booking rate</b> today → at the plan: extra leads book at a lower rate. Click a row for its channel's proof.</p>"
      + '<div class="asp-card"><div class="asp-scroll"><table class="asp-t"><thead><tr><th>Move</th><th>Step</th><th class="num">Today → plan / mo</th>'
      + '<th class="num">Billed per $1</th><th class="num">Booking rate</th><th class="num">Next booking</th><th class="num">Jobs / mo</th><th class="num">How sure</th></tr></thead><tbody>'
      + body + "</tbody></table></div></div>";
  }

  /* ---------------------------------------------------------------- the crew pools */
  function poolsHtml(d) {
    if (!d.pools.length) return "";
    const cards = POOLS.map(name => {
      const p = d.pools.find(x => x.Pool === name);
      if (!p) return "";
      const fl = num(p.Floor) || 3, win = num(p["Winter Per Week"]), pl = num(p["Plan Per Week"]), nov = num(p["Per Week"]);
      const below = (pl != null ? pl : win) < fl - 0.05;
      const pos = v => Math.max(0, Math.min(100, 100 * (v || 0) / 5));
      const states = (POOL_STATES[name] || []).map(st => {
        const cs = d.cells.filter(r => r.State === st);
        const now = cs.reduce((a, r) => a + (num(r["Spend Now"]) || 0), 0), plan = cs.reduce((a, r) => a + (num(r["Plan Spend"]) || 0), 0);
        if (now < 1 && plan < 1) return "";
        const sw = cs.reduce((a, r) => a + (num(r.Spend) || 0), 0);
        const rev = cs.reduce((a, r) => a + (num(r.ROAS) || 0) * (num(r.Spend) || 0), 0), prof = cs.reduce((a, r) => a + (num(r.POAS) || 0) * (num(r.Spend) || 0), 0);
        const focus = plan > now * 1.05 ? '<span class="rs-pill ok">Focus</span>' : plan < now * 0.95 ? '<span class="rs-pill warn">Pull back</span>' : '<span class="rs-pill mute">Hold</span>';
        return "<tr><td><b>" + esc(st) + '</b></td><td class="num">' + moneyK(now) + " → <b>" + moneyK(plan) + '</b></td><td class="num">' + x1(sw ? rev / sw : null)
          + '</td><td class="num">' + x1(sw ? prof / sw : null) + "</td><td>" + focus + "</td></tr>";
      }).join("");
      return '<section class="asp-pool">'
        + '<h3>' + esc(name) + " " + (below ? '<span class="rs-pill warn">below the floor</span>' : '<span class="rs-pill ok">at the floor</span>') + "</h3>"
        + '<div class="asp-gauge" role="img" aria-label="Crew days a week per foreman: ' + f2(win) + " this winter, " + f2(pl) + " with the plan, floor " + n1(fl) + '">'
        + '<i class="asp-gauge-win" style="width:' + pos(win) + '%"></i><i class="asp-gauge-plan" style="left:' + pos(win) + "%;width:" + Math.max(0, pos(pl) - pos(win)) + '%"></i>'
        + '<i class="asp-gauge-floor" style="left:' + pos(fl) + '%"></i></div>'
        + '<div class="asp-gauge-k"><span>0</span><span>days a week per foreman</span><span>5</span></div>'
        + '<p class="asp-note"><b>' + n1(num(p.Foremen)) + "</b> foremen · November <b>" + f2(nov) + "</b> days a week · this winter about <b>" + f2(win)
        + "</b> · with the plan <b>" + f2(pl) + "</b> · floor <b>" + n1(fl) + "</b>." + (num(p.Occasional) > 0 ? " " + n1(num(p.Occasional)) + (num(p.Occasional) > 1 ? " occasional foremen" : " occasional foreman") + " (under 4 days in four weeks) not counted." : "") + "</p>"
        + '<p class="asp-note">' + (num(p["Gap Jobs"]) > 0.5
          ? "Short about <b>" + n1(num(p["Gap Jobs"])) + " jobs a month</b>. " + (num(p["Plan Jobs"]) < -0.05
            ? "The plan takes away <b>" + n1(-num(p["Plan Jobs"])) + "</b>: its cuts here cost more than the jobs are worth even to the crews. "
            : "The plan adds <b>" + sn1(num(p["Plan Jobs"])) + "</b>. ")
            + (num(p["Fill Jobs"]) > 0.5 ? "Raising its states by up to half more could add about " + n1(num(p["Fill Jobs"])) + " for " + signedK(num(p["Fill Spend"])) + " a month before a job costs more than its profit plus the crew's pay."
              : "No state here can be raised before a job costs more than its profit plus the crew's pay.")
          : "At or above the floor: a booking here is worth its profit. The plan adds <b>" + sn1(num(p["Plan Jobs"])) + "</b> jobs a month.")
        + (num(p["Floor Cost"]) > 50 ? " Keeping the crews costs about " + moneyK(num(p["Floor Cost"])) + " a month beyond what those jobs earn." : "") + "</p>"
        + (states ? '<table class="asp-t asp-mini asp-pool-t"><thead><tr><th>State</th><th class="num">Today → plan</th><th class="num">Billed per $1</th><th class="num">Profit per $1</th><th>Focus</th></tr></thead><tbody>' + states + "</tbody></table>" : "")
        + "</section>";
    }).join("");
    return '<h2 class="asp-h2">Areas: the crew pools</h2>'
      + '<p class="asp-lead">States grouped by the crews that work them. The bar is this winter\'s crew-days a week per foreman (from the last four weeks × the usual '
      + "December–March level), the darker part what the plan adds, the tick the floor of 3. <b>Focus</b>: the plan puts more money into the state.</p>"
      + '<div class="asp-pools">' + cards + "</div>";
  }

  /* ---------------------------------------------------------------- the state x channel grid */
  function gridHtml(d) {
    const fams = d.ch.filter(r => r.Kind !== "mail" && !/not an ad/.test(r.Reason || "") && d.cells.some(c => c.Family === r.Family && c.State !== "All")).map(r => r.Family);
    if (!fams.length) return "";
    const cell = c => {
      if (!c || (num(c["Spend Now"]) || 0) < 1) return '<td class="asp-gc"><span class="asp-faint">·</span></td>';
      const now = num(c["Spend Now"]), plan = num(c["Plan Spend"]), dlt = plan - now;
      const cls = c.Decision === "Stop" ? "stop" : c.Decision === "Test" ? "test" : dlt > now * 0.02 ? "up" : dlt < -now * 0.02 ? "down" : "hold";
      const lab = c.Decision === "Stop" ? "Stop" : cls === "hold" ? "Hold" : signedK(dlt);
      return '<td class="asp-gc"><span class="asp-g asp-g-' + cls + '" title="' + esc(c.Family + " · " + c.State + ": " + c.Reason) + '">' + esc(lab) + '</span><div class="asp-faint">' + moneyK(now) + "</div></td>";
    };
    let rows = "";
    POOLS.forEach(p => {
      rows += '<tr class="asp-gp"><td colspan="' + (fams.length + 1) + '">' + esc(p) + "</td></tr>";
      (POOL_STATES[p] || []).forEach(st => {
        const cs = d.cells.filter(c => c.State === st);
        if (!cs.some(c => (num(c["Spend Now"]) || 0) >= 1)) return;
        rows += "<tr><th>" + esc(st) + "</th>" + fams.map(f => cell(cs.find(c => c.Family === f))).join("") + "</tr>";
      });
    });
    const allRow = d.ch.filter(r => d.cells.some(c => c.Family === r.Family && c.State === "All") && r.Kind !== "mail" && (num(r["Spend Now"]) || 0) > 0);
    const others = allRow.length ? '<p class="asp-note"><b>Not placed by state</b> (one plan for all states): ' + allRow.map(r => esc(r.Family) + " " + pill(r.Decision) + " "
      + moneyK(num(r["Spend Now"])) + " → " + moneyK(num(r["Plan Spend"]))).join(" · ") + ".</p>" : "";
    return '<h2 class="asp-h2">By state and channel</h2>'
      + '<p class="asp-lead">Each cell is the change a month (today\'s spend under it). Hover a cell for its reason.</p>'
      + '<div class="asp-card"><div class="asp-scroll"><table class="asp-t asp-grid-t"><thead><tr><th>State</th>' + fams.map(f => '<th class="asp-gc">' + esc(f) + "</th>").join("")
      + "</tr></thead><tbody>" + rows + "</tbody></table></div></div>" + others;
  }

  /* ---------------------------------------------------------------- the channels */
  function tableHtml(ch) {
    const maxC = Math.max(1, ...ch.map(r => Math.min(num(r["CPB Hi"]) || 0, 3 * (num(r["Value Per Booking"]) || 0))), ...ch.map(r => num(r["Value Per Booking"]) || 0)) * 1.05;
    const rows = ch.map(r => {
      const mail = r.Kind === "mail";
      const now = num(r["Spend Now"]), plan = num(r["Plan Spend"]), V = num(r["Value Per Booking"]);
      const open = S.open === r.Family;
      return '<tr class="asp-row' + (open ? " on" : "") + '" data-fam="' + esc(r.Family) + '" tabindex="0" aria-expanded="' + open + '">'
        + '<td><b>' + esc(r.Family) + '</b> <span class="asp-car">' + (open ? "▾" : "▸") + "</span></td>"
        + "<td>" + pill(r.Decision) + "</td>"
        + '<td class="num">' + (mail ? '<span class="asp-faint">none mailed (' + moneyK(num(r["Spend Avg"])) + " avg)</span>" : money(now)) + '</td><td class="num"><b>' + money(plan) + "</b></td>"
        + '<td class="num ' + (plan > now ? "asp-up" : plan < now ? "asp-down" : "") + '">' + (Math.abs(plan - now) < 1 ? "—" : signed(plan - now)) + "</td>"
        + '<td class="num">' + rateText(num(r.Rate), mail ? null : num(r["Rate Plan"])) + "</td>"
        + '<td class="num">' + f2(r.G) + "</td>"
        + '<td class="num">' + x1(num(r.ROAS)) + (r.Family === "Google" ? '<div class="asp-faint">organic incl.</div>' : "") + "</td><td class=\"num\">" + x1(num(r.POAS)) + "</td>"
        + '<td class="asp-cpb">' + cpbText(num(r.CPB), num(r["CPB Lo"]), num(r["CPB Hi"])) + ivBar(num(r["CPB Lo"]), num(r.CPB), num(r["CPB Hi"]), V, maxC) + "</td>"
        + '<td class="num">' + (r.Family === "Google" ? '<span class="asp-faint">unknown</span>' : money(num(r["MC Mid"]))) + '</td><td class="num">' + money(V) + "</td></tr>"
        + (open ? '<tr class="asp-open"><td colspan="12"><div id="apDetail"></div></td></tr>' : "");
    }).join("");
    const live = ch.filter(r => r.Kind !== "mail");
    const now = live.reduce((a, r) => a + (num(r["Spend Now"]) || 0), 0), plan = live.reduce((a, r) => a + (num(r["Plan Spend"]) || 0), 0);
    return '<h2 class="asp-h2">Channels</h2>'
      + '<p class="asp-lead"><b>Falloff g</b>: how bookings follow extra leads (1 = they book like today\'s; 0.8 = +10% leads, +8% bookings). '
      + "<b>Average cost</b>: what a booking cost, with its 90% interval (the bar; the tick is what a booking earns). "
      + "<b>Next booking</b>: what one more would cost. Click a channel for its proof.</p>"
      + '<div class="asp-card"><div class="asp-scroll"><table class="asp-t"><thead><tr><th>Channel</th><th>Step</th><th class="num">Today / mo</th>'
      + '<th class="num">Plan / mo</th><th class="num">Change</th><th class="num">Booking rate</th><th class="num">Falloff g</th><th class="num">Billed per $1</th>'
      + '<th class="num">Profit per $1</th><th>Average cost (90%)</th><th class="num">Next booking</th><th class="num">A booking earns</th></tr></thead><tbody>' + rows
      + '</tbody><tfoot><tr><td>Total (postcards apart)</td><td></td><td class="num">' + money(now) + '</td><td class="num">' + money(plan)
      + '</td><td class="num">' + signed(plan - now) + '</td><td colspan="7"></td></tr></tfoot></table></div></div>';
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
      + "<tr><th>Verdict</th><td><b>" + esc(st === "ok" ? (r.Kind === "pay per lead" ? "read (shown only: a pay-per-lead channel's spend follows its leads)" : "read: used in the combined e") : YEAR[st] || st || "—") + "</b></td><td>" + esc(note || "") + "</td></tr>";
    return '<table class="asp-t asp-mini"><tbody>' + rows + "</tbody></table>";
  }

  function responseBox(r) {
    const V = num(r["Value Per Booking"]), ppl = r.Kind === "pay per lead", google = r.Family === "Google";
    if (google) {
      return '<section class="asp-box"><h4>What the next booking costs</h4><p class="asp-note">Google Ads sit in the same family as organic Google search, so '
        + "history can't say how many of its bookings the ads bring. Its own year-on-year lead response is <b>" + f2(r["E Lead"]) + "</b>, the year check "
        + "reads between the two controls, so the response is drawn evenly over the range the data allows: e from <b>" + f2(num(r.E) - Math.sqrt(3) * num(r["E SD"]))
        + "</b> to <b>" + f2(num(r.E) + Math.sqrt(3) * num(r["E SD"])) + "</b>. That's why its steps are tests, judged on its average cost: a booking costs <b>"
        + money(r.CPB) + "</b> against <b>" + money(V) + "</b> earned.</p>"
        + '<div class="asp-chart"><canvas id="apCurve" aria-label="Bookings a month at each budget"></canvas></div></section>';
    }
    const el = num(r["E Lead"]), elu = num(r["E Lead Used"]), g = num(r.G), e = num(r.E), es = num(r["E Star"]);
    return '<section class="asp-box"><h4>What the next booking costs</h4>'
      + '<p class="asp-note">Lead response <b>' + f2(el) + "</b>" + (ppl ? " (pay per lead: the lead is bought at about its price, no k)" : " × k <b>" + f2(r.K) + "</b> = <b>" + f2(elu) + "</b>")
      + ", × booking-rate falloff g <b>" + f2(g) + "</b> gives e = <b>" + f2(num(r["E Model"])) + "</b>"
      + (num(r["Did Weight"]) > 0 ? "; with the year check (weight " + pct(r["Did Weight"]) + ") <b>" + f2(e) + "</b> ± " + f2(r["E SD"]) : " ± " + f2(r["E Model SD"])) + ". "
      + "+10% spend → about +" + n1(100 * (Math.pow(1.1, elu || 0) - 1)) + "% leads and +" + n1(100 * (Math.pow(1.1, e || 0) - 1)) + "% bookings. "
      + "The next booking costs <b>" + money(r["MC Mid"]) + "</b> (10–90%: " + money(r["MC Lo"]) + "–" + money(r["MC Hi"]) + ") against <b>" + money(V) + "</b> earned "
      + "(it pays for itself only if e is above <b>" + (es == null ? "—" : es > 9 ? "9" : f2(es)) + "</b>): worth it in <b>" + pct(r["P Worth"]) + "</b> of the draws, at the channel level.</p>"
      + '<div class="asp-chart"><canvas id="apCurve" aria-label="Bookings a month at each budget"></canvas></div>'
      + '<div class="asp-chart asp-chart-s"><canvas id="apNext" aria-label="Cost of the next booking at each budget"></canvas></div></section>';
  }

  function falloffBox(r) {
    const g = num(r.G), raw = num(r["G Raw"]), se = num(r["G Raw SE"]), gp = num(r["G Pool"]);
    const drop = g != null ? 100 * (Math.pow(1.1, g) / 1.1 - 1) : null;
    return '<section class="asp-box"><h4>Booking rate as leads rise</h4>'
      + '<p class="asp-note">Measured on 24 months of ' + esc(r.Family) + "'s states month by month, with each state's own level and each month's company-wide level taken out: "
      + (raw != null ? "its own reading is <b>" + f2(raw) + "</b> ± " + f2(se) + (num(r["G Cells"]) ? " over " + n1(num(r["G Cells"])) + " states" : "") + ", " : "too little of its own history to read, so ")
      + "shrunk toward all channels' <b>" + f2(gp) + "</b> ± " + f2(r["G Pool SE"]) + " gives <b>g = " + f2(g) + "</b>. "
      + (drop != null && Math.abs(drop) >= 0.1 ? "+10% leads bring +" + n1(100 * (Math.pow(1.1, g) - 1)) + "% bookings: the booking rate falls about " + n1(Math.abs(drop)) + "%." : "Extra leads book about like today's.")
      + "</p><p class=\"asp-note\">Booking rate over the last three months: <b>" + pct1(num(r.Rate)) + "</b>" + (r.Kind !== "mail" && num(r["Rate Plan"]) != null ? ", at the plan <b>" + pct1(num(r["Rate Plan"])) + "</b>" : "") + ".</p></section>";
  }

  function detailHtml(r) {
    const V = num(r["Value Per Booking"]), fam = r.Family;
    const cells = (S.data.st[fam] || []).slice().sort((a, b) => (num(b["Spend Now"]) || num(b.Spend) || 0) - (num(a["Spend Now"]) || num(a.Spend) || 0));
    const stRows = cells.map(s => {
      const lo = num(s["CPB Lo"]), hi = num(s["CPB Hi"]);
      return "<tr><td><b>" + esc(s.State) + '</b>' + (s.Pool ? ' <span class="asp-faint">' + esc(s.Pool) + "</span>" : "") + '</td><td class="num">' + money(s["Spend Now"]) + " → <b>" + money(s["Plan Spend"])
        + "</b></td><td>" + pill(s.Decision) + " " + whyTag(s.Why, s.Decision) + '</td><td class="num">' + n1(s["Leads Month"]) + '</td><td class="num">' + rateText(num(s.Rate), num(s["Rate Plan"]))
        + "</td><td>" + cpbText(num(s.CPB), lo, hi) + ivBar(lo, num(s.CPB), hi, num(s["Value Per Booking"]), Math.max((num(s["Value Per Booking"]) || V) * 2.5, 1))
        + '</td><td class="num">' + nextCost(s) + '</td><td class="num">' + money(s["Value Per Booking"]) + '<div class="asp-faint">+ crew pay ' + money(s["Keep Per Booking"])
        + '</div></td><td class="num">' + x1(num(s.ROAS)) + " / " + x1(num(s.POAS)) + '</td></tr><tr class="asp-rsn"><td colspan="9">' + esc(s.Reason) + '<span class="asp-faint"> · spend: ' + esc(s["Spend Basis"]) + "</span></td></tr>";
    }).join("");
    const testBox = r["Test States"] && fam === "Google" ? '<section class="asp-box"><h4>The test</h4><p class="asp-note">Raise it 30% in <b>' + esc(r["Test States"])
      + "</b> for 8 weeks and leave <b>" + esc(r["Test Control"] || "the other states") + "</b> alone. Read it on the ad account's own conversion count "
      + "(the calls, forms and other actions Google counts for the ads: more than leads, and no organic search): about <b>" + n1(r["Test Leads"])
      + "</b> in the raised states over 8 weeks, enough to see a rise of <b>" + pct(r["Test MDE"]) + "</b> or more against the others. "
      + "Keep the raise if they rise that much. If they don't, a gain wasn't seen (it may still be there, smaller): return the money, or run it 8 more weeks.</p></section>" : "";
    return '<div class="asp-d">'
      + '<div class="asp-d-head"><h3>' + esc(fam) + " " + pill(r.Decision) + '</h3><p class="asp-reason">' + esc(r.Reason) + "</p></div>"
      + RSC.kpisHtml([
        { label: "Today → plan", value: (r.Kind === "mail" ? "none" : money(r["Spend Now"])) + " → " + money(r["Plan Spend"]), sub: "a month · spend from " + (r["Spend Basis"] || "—") },
        { label: "Bookings change", value: sn1(num(r["Delta Mid"])) + " a month", sub: "10–90%: " + n1(r["Delta Lo"]) + " to " + n1(r["Delta Hi"]) + " · profit " + signed(num(r["Profit Change"])) + " a month" },
        { label: "A booking earns", value: money(V), sub: "profit per job before ads, winter · bills " + money(r["Billed Per Booking"]) },
        { label: "Average cost", value: r.CPB != null ? money(r.CPB) : "no bookings", sub: "90%: " + money(r["CPB Lo"]) + "–" + money(r["CPB Hi"]) + " · " + n1(r["Bookings Base"]) + " bookings, " + span(r["Base From"], r["Base To"]) },
      ])
      + '<div class="asp-grid">' + responseBox(r) + '<div class="asp-stack">' + falloffBox(r)
      + '<section class="asp-box"><h4>This year against last year</h4>' + yearTable(r, "T2")
      + (fam === "Google" || fam === "Google Local" ? '<h4 class="asp-h4b">Google Ads and Google Local together</h4>' + yearTable(r, "J") : "") + "</section></div>"
      + "</div>" + testBox
      + (cells.length ? '<section class="asp-box"><h4>By state · ' + esc(span(cells[0].From, cells[0].To)) + "</h4>"
        + '<div class="asp-scroll"><table class="asp-t"><thead><tr><th>State</th><th class="num">Today → plan / mo</th><th>Step</th><th class="num">Leads / mo</th><th class="num">Booking rate</th>'
        + '<th>Average cost (90%)</th><th class="num">Next booking</th><th class="num">Earns</th><th class="num">Billed / profit per $1</th></tr></thead><tbody>'
        + stRows + "</tbody></table></div>"
        + '<p class="asp-note">Where spend is “split by leads”, a state\'s spend is the channel\'s spend shared out by its leads, so its cost per booking follows its booking rate, not its own bill.</p></section>' : "")
      + '<section class="asp-box"><h4>History · 24 months</h4><div class="asp-grid3">'
      + '<div class="asp-chart asp-chart-s"><canvas id="apSpend" aria-label="Spend per month"></canvas></div>'
      + '<div class="asp-chart asp-chart-s"><canvas id="apBook" aria-label="Bookings per month"></canvas></div>'
      + '<div class="asp-chart asp-chart-s"><canvas id="apCpb" aria-label="Cost per booking per month"></canvas></div></div></section>'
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
        { label: "Profit + the crew's pay (the crew-floor limit)", data: cv.map(() => num(r["Keep Per Booking"])), borderColor: ink, borderDash: [2, 4], borderWidth: 2, pointRadius: 0 },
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
     While the closings stop short of the window, recent jobs and bookings are understated and so is everything built
     on them. Since ZTS-15 (1 Dec) the software's jobs are loaded, so this clears by itself. */
  function provisionalHtml(c) {
    const last = c && c["Closings Last"], to = c && c["To"];
    if (!last || !to || String(last).slice(0, 10) >= String(to).slice(0, 10)) return "";
    return '<div class="asp-warn" role="alert"><b>Provisional: don’t act on this plan yet.</b> Closed jobs in the portal stop on '
      + esc(new Date(String(last).slice(0, 10) + "T12:00:00Z").toLocaleDateString("en-US", { day: "numeric", month: "long", timeZone: "UTC" }))
      + ": since then the office closes jobs in the software, which the portal can’t read yet. Recent jobs and bookings are "
      + "understated, and so are the team figures and every channel’s results below. The plan is read again once the software’s "
      + "data is loaded.</div>";
  }

  /* ================================================================ Giga's monthly review (ZTZ-202, 1 Dec 2026)
     Giga's ChatGPT plan grown into this page at Tornike's pick ("ad spend plan is same as whta giga did - but a little
     enhanced"; one page): one scorecard per department (previous, actual, goal, next goal), each source planned vs
     actual, a what-if calculator on our measured numbers with his budget x booking-rate table redrawn, and each
     department's top-5 projects. Goals and projects are typed by anyone who can see the page (/api/_adreview,
     bridge/ad_review.py, every change logged); next month's goals are suggested from our plans (mart_adplan_kpi rows
     of Kind 'suggest'). */
  const KPI = [
    ["spend", "Marketing", "Ad spend", "$", -1], ["leads", "Marketing", "Leads", "n", 1], ["cpl", "Marketing", "Cost per lead", "$", -1],
    ["cpb", "Marketing", "Cost per booking", "$", -1], ["roas", "Marketing", "Billed per $1", "x", 1], ["poas", "Marketing", "Profit per $1", "x", 1],
    ["reps", "Sales", "Salespeople (30+ leads)", "n", 0], ["leads_per_rep", "Sales", "Leads per salesperson", "n", 0],
    ["desk_load", "Sales", "Sales desk load", "%", 0], ["booking_rate", "Sales", "Booking rate", "%", 1], ["bookings", "Sales", "Bookings", "n", 1],
    ["booked_estimate", "Sales", "Booked estimate value", "$", 1], ["jobs", "Dispatch", "Jobs", "n", 1], ["crew_days", "Dispatch", "Crew-days used", "n", 1],
    ["foremen", "Dispatch", "Foremen working (4+ days)", "n", 0], ["crews_needed", "Dispatch", "Crews needed", "n", 0],
    ["utilization", "Dispatch", "Crew utilization", "%", 1], ["days_per_week", "Dispatch", "Days a week per foreman", "n", 1],
    ["revenue", "Finance", "Revenue", "$", 1], ["bill_per_job", "Finance", "Bill per job", "$", 1], ["margin", "Finance", "Margin before ads", "%", 1],
    ["profit_before_ads", "Finance", "Profit before ads", "$", 1], ["fixed_costs", "Finance", "Fixed costs", "$", -1],
    ["profit_after", "Finance", "Profit after ads and fixed costs", "$", 1], ["reviews_google", "Reputation", "Google reviews", "n", 1],
    ["reviews_total", "Reputation", "Reviews, all tracked platforms", "n", 1],
  ].map(([k, dept, label, unit, good]) => ({ k, dept, label, unit, good }));
  const SC_DEPTS = ["Marketing", "Sales", "Dispatch", "Finance", "Reputation"];
  const PJ_DEPTS = ["Marketing", "Sales", "Dispatch", "Finance", "HR", "Customer service", "IT"];
  const DESK_ROOM = 270;
  const addM = (m, n) => { if (!m) return ""; const [y, mo] = m.split("-").map(Number); const k = y * 12 + mo - 1 + n; return Math.floor(k / 12) + "-" + String(k % 12 + 1).padStart(2, "0"); };
  const daysIn = m => { const [y, mo] = m.split("-").map(Number); return new Date(Date.UTC(y, mo, 0)).getUTCDate(); };
  const fmtK = (u, v, k) => v == null || !isFinite(v) ? "—" : u === "$" ? moneyK(v) : u === "%" ? pct1(v) : u === "x" ? x1(v)
    : (k === "crews_needed" || k === "days_per_week" ? (Math.round(v * 10) / 10).toFixed(1) : n1(v));
  const toInput = (u, v) => v == null || !isFinite(v) ? "" : u === "%" ? String(Math.round(v * 1000) / 10) : u === "$" || Math.abs(v) >= 100 ? String(Math.round(v))
    : String(Math.round(v * 10) / 10);
  const fromInput = (u, s) => { const t = String(s == null ? "" : s).replace(/[$,%×x\s]/g, ""); if (!t) return null; const f = Number(t); return isFinite(f) ? (u === "%" ? f / 100 : f) : NaN; };

  function kpiIndex(rows) {
    const out = {};
    (rows || []).forEach(r => {
      const x = out[r.Month] = out[r.Month] || { actual: {}, suggest: {}, partial: 0 };
      x[r.Kind === "suggest" ? "suggest" : "actual"][r.Kpi] = { v: num(r.Value), basis: r.Basis || null };
      if (r.Kind !== "suggest" && num(r.Partial)) x.partial = 1;
    });
    return out;
  }
  // months with actuals, and the plan's months ahead (their goals can be set in advance: the Season 2027 plan's)
  const reviewMonths = () => Object.keys(S.kpi || {}).filter(m => Object.keys(S.kpi[m].actual).length || Object.keys(S.kpi[m].suggest).length).sort();
  function defaultMonth() { const ks = reviewMonths().filter(m => Object.keys(S.kpi[m].actual).length); const full = ks.filter(m => !S.kpi[m].partial); return full[full.length - 1] || ks[ks.length - 1] || null; }
  const goalOf = (m, k) => (((S.review || {}).goals || {})[m] || {})[k] || null;

  async function reviewApi(qs, body) {
    const opt = { headers: { "Authorization": "Bearer " + ZTZ.getToken() } };
    if (body) { opt.method = "POST"; opt.headers["Content-Type"] = "application/json"; opt.body = JSON.stringify(body); }
    const r = await fetch(ZTZ.API + "/api/_adreview" + (qs || ""), opt);
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error(j.error || ("HTTP " + r.status)); e.status = r.status; throw e; }
    return j;
  }
  async function loadReview() {
    if (!S.month) { S.review = { ready: false, goals: {}, projects: [] }; return; }
    try { S.review = await reviewApi("?month=" + S.month); S.reviewErr = null; }
    catch (e) { S.review = { ready: false, goals: {}, projects: [] }; S.reviewErr = e.message; }
  }

  function navHtml() {
    const go = ["The answer", "Where to move money", "Sources", "Season 2027 check", "What if", "Areas", "By state", "Channels"];
    return '<nav class="asp-nav" aria-label="Sections">' + go.map(g => '<button class="asp-navb" data-go="' + esc(g) + '">' + esc(g) + "</button>").join("") + "</nav>";
  }

  function goalCell(m, x, g, sug) {
    const ready = S.review && S.review.ready;
    const val = g && g.value != null ? toInput(x.unit, num(g.value)) : "";
    const ph = sug && sug.v != null ? toInput(x.unit, sug.v) : "";
    const tip = g ? "Set by " + (g.by || "someone") + ", " + String(g.at || "").slice(0, 16).replace("T", " ") + " UTC"
      : (sug && sug.basis ? "Suggested from " + sug.basis : "Type a goal");
    return (x.unit === "$" ? '<span class="asp-unit">$</span>' : "")
      + '<input class="asp-goal" data-m="' + esc(m) + '" data-k="' + esc(x.k) + '" data-u="' + esc(x.unit) + '" inputmode="decimal" value="' + esc(val)
      + '" placeholder="' + esc(ph) + '" title="' + esc(tip) + '" aria-label="' + esc(x.label + " goal, " + monthName(m)) + '"' + (ready ? "" : " disabled") + ">"
      + (x.unit === "%" ? '<span class="asp-unit">%</span>' : x.unit === "x" ? '<span class="asp-unit">×</span>' : "")
      + (!g && ph && ready ? '<button class="asp-use" data-m="' + esc(m) + '" data-k="' + esc(x.k) + '" data-v="' + esc(String(sug.v)) + '" title="' + esc(tip) + '">use</button>' : "");
  }

  function reviewHtml() {
    const M = S.month;
    if (!M) return "";
    const P = addM(M, -1), N = addM(M, 1), I = S.kpi || {};
    const cur = I[M] || { actual: {}, suggest: {} }, prev = I[P] || { actual: {} }, nxt = I[N] || { suggest: {} };
    const months = reviewMonths(), i = months.indexOf(M);
    const btn = (m, lab) => '<button class="asp-btn" data-mon="' + esc(m || "") + '"' + (m ? "" : " disabled") + ">" + lab + "</button>";
    const ahead = !Object.keys(cur.actual).length;
    const nav = '<div class="asp-mnav">' + btn(months[i - 1], "‹ " + esc(monthName(months[i - 1]))) + "<b>" + esc(monthName(M)) + (ahead ? " (ahead: goals only)" : cur.partial ? " (so far)" : "") + "</b>"
      + btn(months[i + 1], esc(monthName(months[i + 1])) + " ›") + "</div>";
    const dept = d => {
      const rows = KPI.filter(x => x.dept === d).map(x => {
        const a = cur.actual[x.k] || {}, pv = (prev.actual[x.k] || {}).v, g = goalOf(M, x.k), gn = goalOf(N, x.k);
        const gv = g && g.value != null ? num(g.value) : null;
        const cmp = gv != null && a.v != null && x.good ? ((a.v - gv) * x.good >= 0 ? "asp-up" : "asp-down") : "";
        return "<tr><td>" + esc(x.label) + (a.basis ? ' <span class="asp-star" title="' + esc(a.basis) + '">*</span>' : "") + "</td>"
          + '<td class="num asp-faint">' + fmtK(x.unit, pv, x.k) + '</td><td class="num ' + cmp + '"><b>' + fmtK(x.unit, a.v, x.k) + "</b></td>"
          + '<td class="num asp-gc2">' + goalCell(M, x, g, cur.suggest[x.k]) + '</td><td class="num asp-gc2">' + goalCell(N, x, gn, nxt.suggest[x.k]) + "</td></tr>";
      }).join("");
      return '<section class="asp-sc"><h3>' + esc(d) + '</h3><div class="asp-scroll"><table class="asp-t asp-sct"><thead><tr><th>KPI</th><th class="num">' + esc(monthName(P))
        + '</th><th class="num">' + esc(monthName(M)) + '</th><th class="num">Goal</th><th class="num">Next goal</th></tr></thead><tbody>' + rows + "</tbody></table></div></section>";
    };
    const note = !(S.review && S.review.ready) ? '<p class="asp-warn2">Goals can be typed once the review\'s tables are set up' + (S.reviewErr ? " (" + esc(S.reviewErr) + ")" : "") + ".</p>" : "";
    return '<h2 class="asp-h2">Monthly review</h2>'
      + '<p class="asp-lead">Giga\'s scorecard: every department\'s numbers for the month, the one before, and the goals. <b>Goal</b> is what was set for this month; '
      + "<b>next goal</b> is for " + esc(monthName(N)) + ". Grey numbers in an empty goal box are suggested from our plans (the Ad Spend Plan and the crew floor for the winter, the Season 2027 team plan for April–September); "
      + "type over them or press <b>use</b>. Anyone who can see this page can set goals; every change is logged. A <b>*</b> marks a number with a note (hover it).</p>"
      + nav + note + '<div class="asp-scg">' + SC_DEPTS.map(dept).join("") + "</div>"
      + '<p class="asp-note">Fixed costs come from the Fixed Costs register (from November 2026), less its Marketing card, which is the ad spend counted above. '
      + "Fuel, truck rentals and tolls in it may also sit in jobs' own costs, so profit after fixed costs is a floor. Crew working days are Giga's: 26 a month Apr–Oct, 20 off season. "
      + "The sales desk's room is about " + DESK_ROOM + " leads a rep. Booking rate is bookings among the month's leads, so the latest month rises as late leads book.</p>";
  }

  function sourcesHtml() {
    const M = S.month;
    if (!M) return "";
    const N = addM(M, 1), I = S.kpi || {};
    const sM = (I[M] || {}).suggest || {}, sN = (I[N] || {}).suggest || {};
    const rows = S.data.ch.map(r => {
      const f = r.Family, key = "spend:" + f, x = { k: key, unit: "$", label: f + " planned spend" };
      const mo = (S.data.mo[f] || []).find(z => z.Month === M) || {};
      const g = goalOf(M, key), gn = goalOf(N, key), sp = num(mo.Spend), b = num(mo.Bookings), l = num(mo.Leads);
      if (!sp && !b && !g && !gn && !(sN[key] && sN[key].v)) return "";
      const gv = g && g.value != null ? num(g.value) : null;
      const vs = gv && sp != null ? (sp / gv - 1) : null;
      return "<tr><td><b>" + esc(f) + '</b></td><td class="num asp-gc2">' + goalCell(M, x, g, sM[key]) + '</td><td class="num">' + money(sp)
        + '</td><td class="num ' + (vs != null && vs > 0.05 ? "asp-down" : "") + '">' + (vs == null ? "—" : (vs >= 0 ? "+" : "−") + Math.round(Math.abs(100 * vs)) + "%")
        + '</td><td class="num">' + n1(l) + '</td><td class="num">' + n1(b) + '</td><td class="num">' + (b && sp ? money(sp / b) : "—")
        + '</td><td class="num asp-gc2">' + goalCell(N, x, gn, sN[key]) + "</td></tr>";
    }).join("");
    return '<h2 class="asp-h2">Sources</h2>'
      + '<p class="asp-lead">Each source planned against what it spent and brought in ' + esc(monthName(M)) + ". The plan for " + esc(monthName(N))
      + " is suggested from the Ad Spend Plan above; type over it to set it. Invoice-paid channels (Yelp, Angi, Thumbtack and others) show $0 until their invoice is entered.</p>"
      + '<div class="asp-card"><div class="asp-scroll"><table class="asp-t"><thead><tr><th>Source</th><th class="num">Planned</th><th class="num">Spent</th><th class="num">vs plan</th>'
      + '<th class="num">Leads</th><th class="num">Bookings</th><th class="num">Cost per booking</th><th class="num">Plan · ' + esc(monthName(N)) + "</th></tr></thead><tbody>"
      + rows + "</tbody></table></div></div>";
  }

  /* ---------------------------------------------------------------- the Season 2027 check (his "Yes, connect them", 1 Dec 2026)
     The season plan's money on each platform (scripts/load_season_targets.py, from the team deck) against what the
     measured response says that money brings. A check, not a rewrite: changing the plan's split is his call. */
  function seasonHtml() {
    const rows = S.data.ch.filter(r => num(r["Season Spend"]) > 0);
    if (!rows.length) return "";
    let tp = 0, tm = 0, ta = 0, worst = null;
    const body = rows.map(r => {
      const sp = num(r["Season Spend"]), pj = num(r["Season Jobs Plan"]), mj = num(r["Season Jobs Measured"]), aj = num(r["Season Jobs Autumn"]);
      if (pj != null && mj != null) { tp += pj; tm += mj; ta += aj != null ? aj : mj; }
      const gap = pj != null && mj != null ? mj - pj : null;
      if (gap != null && (!worst || gap < worst.gap)) worst = { fam: r.Family, gap: gap };
      const why = r.Kind === "mail" ? "per mailing: its jobs follow the drops, not a curve" : r.Family === "Google" ? "Google's response is a range (mixed with organic search)"
        : r.Family === "Google Local" ? "with its free listing, as the plan counts it" : "";
      return "<tr><td><b>" + esc(r.Family) + '</b></td><td class="num">' + moneyK(sp) + '</td><td class="num">' + (pj == null ? "—" : n1(pj))
        + '</td><td class="num">' + (mj == null ? "—" : n1(mj)) + '</td><td class="num ' + (gap == null ? "" : gap < -0.1 * (pj || 1) ? "asp-down" : gap > 0.1 * (pj || 1) ? "asp-up" : "")
        + '">' + (gap == null ? "—" : sn1(gap)) + '</td><td class="asp-faint">' + esc(why) + "</td></tr>";
    }).join("");
    const share = worst && tm < tp && worst.gap < 0 ? -worst.gap / (tp - tm) : 0;
    const lead = tp ? "At last season's response, the plan's platform money brings about <b>" + n1(tm) + "</b> of the <b>" + n1(tp) + "</b> jobs it expects ("
      + sn1(tm - tp) + ")" + (share >= 0.5 ? ", and most of the gap is <b>" + esc(worst.fam) + "</b> (" + sn1(worst.gap) + ")" : "") + ". "
      + (ta && Math.abs(ta - tm) >= 0.05 * tm ? "If this autumn's weaker booking level carried into the season, it would be about " + n1(ta) + ". " : "") : "";
    return '<h2 class="asp-h2">Season 2027 check</h2>'
      + '<p class="asp-lead">The Season 2027 team plan\'s money per platform, against what it brought last season: each platform\'s bookings in the same months of 2026, '
      + "scaled by how far the money moves, at that platform's measured response (more money brings less than its share). " + lead
      + "The plan ranks platforms by return per dollar, an average; this reads what the extra dollars bring. Where they disagree, the plan's split can be revisited: that's a money call, and nothing here changes it.</p>"
      + '<div class="asp-card"><div class="asp-scroll"><table class="asp-t"><thead><tr><th>Platform</th><th class="num">Plan spend, season</th><th class="num">Plan expects jobs</th>'
      + '<th class="num">Last season\'s response gives</th><th class="num">Gap</th><th>Note</th></tr></thead><tbody>' + body + "</tbody></table></div></div>";
  }

  /* ---------------------------------------------------------------- the what-if calculator */
  function curveAt(cv, m) {
    if (!cv || !cv.length) return 0;
    const pts = cv.slice().sort((a, b) => num(a.Multiple) - num(b.Multiple));
    const x = Math.max(num(pts[0].Multiple), Math.min(num(pts[pts.length - 1].Multiple), m));
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], xa = num(a.Multiple), xb = num(b.Multiple);
      if (x <= xb) return num(a["Book Mid"]) + (num(b["Book Mid"]) - num(a["Book Mid"])) * (x - xa) / ((xb - xa) || 1);
    }
    return num(pts[pts.length - 1]["Book Mid"]);
  }
  function calcBase() {
    const a = (((S.kpi || {})[S.month]) || {}).actual || {}, g = k => (a[k] || {}).v;
    return { leads: g("leads") || 0, rate: g("booking_rate") || 0, bookings: g("bookings") || 0, jobs: g("jobs") || 0, bill: g("bill_per_job") || 0,
      margin: g("margin") || 0, spend: g("spend") || 0, fixed: g("fixed_costs") || 0, crewDays: g("crew_days") || 0, foremen: g("foremen") || 0,
      reps: g("reps") || 0, month: S.month };
  }
  function simulate(b, c) {
    const mult = Math.max(0, 1 + c.budget / 100);
    let dAds = 0;
    S.data.ch.forEach(r => { if (r.Kind !== "mail" && !/not an ad/.test(r.Reason || "")) dAds += curveAt(S.data.cv[r.Family], mult) - curveAt(S.data.cv[r.Family], 1); });
    const leads = b.leads + (b.rate ? dAds / b.rate : 0);
    const bookings = Math.max(0, b.bookings + dAds + (c.rate / 100) * leads + b.bookings * (c.price / 10) * (c.resp / 100));
    const jobs = bookings * (b.bookings ? b.jobs / b.bookings : 1);
    const ppj = b.bill * b.margin + b.bill * c.price / 100;
    const spend = b.spend * mult;
    const crewDays = jobs * (b.jobs ? b.crewDays / b.jobs : 0.88);
    return { leads, bookings, jobs, spend, revenue: jobs * b.bill * (1 + c.price / 100), profit: jobs * ppj - spend - b.fixed,
      dpw: c.foremen ? crewDays / c.foremen / (daysIn(b.month) / 7) : null, desk: c.reps ? leads / (c.reps * DESK_ROOM) : null };
  }
  function whatifHtml() {
    if (!S.month) return "";
    const b = calcBase();
    if (!b.jobs) return "";
    const c = S.calc = Object.assign({ budget: 0, rate: 0, price: 0, resp: 0, foremen: b.foremen, reps: b.reps }, S.calc && S.calc.month === S.month ? S.calc : {}, { month: S.month });
    const sl = (k, lab, min, max, step, unit) => '<label class="asp-wi-in"><span>' + esc(lab) + ' <b data-out="' + k + '">' + (c[k] > 0 && unit !== "" ? "+" : "") + c[k] + unit + "</b></span>"
      + '<input type="range" data-calc="' + k + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + c[k] + '" aria-label="' + esc(lab) + '"></label>';
    const nb = (k, lab) => '<label class="asp-wi-in"><span>' + esc(lab) + '</span><input class="asp-goal" type="number" min="1" max="60" data-calc="' + k + '" value="' + c[k] + '" aria-label="' + esc(lab) + '"></label>';
    return '<h2 class="asp-h2">What if</h2>'
      + '<p class="asp-lead">Giga\'s calculator, on our measured numbers. It starts from ' + esc(monthName(S.month)) + "'s actuals. The ad budget moves bookings along each channel's measured curve "
      + "(the next booking costs more than the average, and Google's response is a range), not at today's average cost. The booking rate adds points on the month's leads. "
      + "Price changes the bill and the profit per job. How bookings answer price is your assumption: last winter about 38% more per job cost no volume, "
      + "but this November's 37% came with 27% fewer jobs.</p>"
      + '<div class="asp-wi"><div class="asp-wi-ctl">' + sl("budget", "Ad budget", -50, 100, 5, "%") + sl("rate", "Booking rate, points", -5, 5, 0.5, " pts")
      + sl("price", "Price per job", -20, 20, 1, "%") + sl("resp", "Bookings for each +10% price", -30, 10, 1, "%")
      + nb("foremen", "Foremen") + nb("reps", "Salespeople") + '</div><div class="asp-wi-out" id="apWiOut">' + whatifOut() + "</div></div>"
      + '<h3 class="asp-h3">Giga\'s budget × booking-rate table, on our numbers</h3>'
      + '<p class="asp-note">Each cell is profit after ads and fixed costs for ' + esc(monthName(S.month)) + ", with the change against today, and the crews' days a week (the floor is 3). "
      + "His version assumed every extra dollar buys bookings at today's average cost; this one uses what the next booking really costs.</p>"
      + '<div class="asp-scroll" id="apWiMx">' + matrixHtml() + "</div>";
  }
  function whatifOut() {
    const b = calcBase(), c = S.calc, base = simulate(b, Object.assign({}, c, { budget: 0, rate: 0, price: 0 })), r = simulate(b, c);
    const tile = (lab, v, sub) => '<div class="asp-wi-t"><div class="asp-faint">' + esc(lab) + '</div><div class="asp-wi-v">' + v + '</div><div class="asp-faint">' + sub + "</div></div>";
    const dd = (a, z) => (a - z >= 0 ? "+" : "−") + n1(Math.abs(a - z));
    return tile("Bookings a month", n1(r.bookings), dd(r.bookings, base.bookings) + " against today")
      + tile("Jobs a month", n1(r.jobs), dd(r.jobs, base.jobs) + " against today")
      + tile("Crew days a week, per foreman", r.dpw == null ? "—" : (Math.round(r.dpw * 10) / 10).toFixed(1), "the floor is 3")
      + tile("Sales desk load", r.desk == null ? "—" : pct(r.desk), n1(r.leads) + " leads for " + n1(c.reps) + " reps")
      + tile("Ad spend", moneyK(r.spend), signedK(r.spend - base.spend) + " against today")
      + tile("Profit after ads and fixed costs", moneyK(r.profit), signedK(r.profit - base.profit) + " against today");
  }
  function matrixHtml() {
    const b = calcBase(), c = S.calc, base = simulate(b, Object.assign({}, c, { budget: 0, rate: 0 }));
    const cols = [-30, 0, 30, 60], rowsR = [-2, 0, 2, 4];
    const head = '<table class="asp-t asp-mx"><thead><tr><th>Booking rate</th>' + cols.map(x => '<th class="num">Budget ' + (x > 0 ? "+" : x < 0 ? "−" : "") + Math.abs(x) + "%</th>").join("") + "</tr></thead><tbody>";
    const body = rowsR.map(rr => "<tr><th>" + (rr > 0 ? "+" : rr < 0 ? "−" : "") + Math.abs(rr) + " pts</th>" + cols.map(bb => {
      const r = simulate(b, Object.assign({}, c, { budget: bb, rate: rr }));
      const on = bb === c.budget && rr === c.rate;
      return '<td class="num' + (on ? " asp-mx-on" : "") + '"><b>' + moneyK(r.profit) + '</b> <span class="' + (r.profit >= base.profit ? "asp-up" : "asp-down") + '">' + signedK(r.profit - base.profit)
        + '</span><div class="asp-faint">' + (r.dpw == null ? "—" : (Math.round(r.dpw * 10) / 10).toFixed(1)) + " days a week</div></td>";
    }).join("") + "</tr>").join("");
    return head + body + "</tbody></table>";
  }

  /* ---------------------------------------------------------------- the top-5 projects */
  function projectsHtml() {
    const M = S.month;
    if (!M) return "";
    const ready = S.review && S.review.ready, ps = ((S.review || {}).projects || []).filter(p => p.m === M), E = S.edit;
    const form = (dept, kind, p) => {
      const v = k => esc(p && p[k] != null ? String(p[k]).slice(0, k === "deadline" ? 10 : 300) : "");
      const f = (k, lab, type) => '<label><span>' + esc(lab) + '</span><input class="asp-pjin" data-f="' + k + '" type="' + (type || "text") + '" value="' + v(k) + '"></label>';
      return '<div class="asp-pjf" data-dept="' + esc(dept) + '" data-kind="' + kind + '" data-id="' + (p && p.id ? p.id : "") + '">'
        + f("rank", "No. (1–5)", "number") + f("title", "Project")
        + (kind === "done" ? f("planned", "Planned result") + f("result", "Actual result") + f("impact", "Business impact")
          : f("planned", "Expected result / KPI") + f("owner", "Responsible person") + f("deadline", "Deadline", "date"))
        + '<div class="asp-pjb"><button class="asp-btn asp-pj-save">Save</button><button class="asp-btn asp-pj-cancel">Cancel</button>'
        + (p && p.id ? '<button class="asp-btn asp-pj-del">Remove</button>' : "") + "</div></div>";
    };
    const list = (dept, kind) => {
      const items = ps.filter(p => p.dept === dept && p.kind === kind).sort((a, b) => num(a.rank) - num(b.rank));
      const rows = items.map(p => (E && E.id === p.id) ? form(dept, kind, p)
        : '<div class="asp-pjr" data-id="' + p.id + '" tabindex="0" role="button" aria-label="Edit ' + esc(p.title) + '"><b>' + esc(p.rank) + ". " + esc(p.title) + "</b>"
          + '<div class="asp-faint">' + esc(kind === "done" ? [p.planned && "planned: " + p.planned, p.result && "actual: " + p.result, p.impact && "impact: " + p.impact].filter(Boolean).join(" · ")
            : [p.planned, p.owner && "owner: " + p.owner, p.deadline && "by " + String(p.deadline).slice(0, 10)].filter(Boolean).join(" · ")) + "</div></div>").join("");
      const adding = E && !E.id && E.dept === dept && E.kind === kind;
      return '<div class="asp-pjl"><div class="asp-pjh">' + (kind === "done" ? "Done in " + esc(monthName(M)) : "Next: " + esc(monthName(addM(M, 1)))) + "</div>"
        + (rows || (adding ? "" : '<div class="asp-faint">None yet.</div>')) + (adding ? form(dept, kind, null)
          : (ready && items.length < 5 ? '<button class="asp-btn asp-pj-add" data-dept="' + esc(dept) + '" data-kind="' + kind + '">+ Add</button>' : "")) + "</div>";
    };
    return '<h2 class="asp-h2">Top 5 projects</h2>'
      + '<p class="asp-lead">Each department\'s five projects done in ' + esc(monthName(M)) + " and five for next month, for the monthly meeting. "
      + "At the meeting each department answers the same five questions: what was the goal, what did we do, why the gap, what to raise, cut or hold, and the next goal. "
      + "Click a project to edit it.</p>"
      + (ready ? "" : '<p class="asp-warn2">Projects can be added once the review\'s tables are set up.</p>')
      + '<div class="asp-pj">' + PJ_DEPTS.map(d => '<section class="asp-pjc"><h3>' + esc(d) + "</h3>" + list(d, "done") + list(d, "next") + "</section>").join("") + "</div>";
  }

  function bindReview(host) {
    const keep = () => { const y = window.scrollY; paint(host); window.scrollTo(0, y); };
    host.querySelectorAll(".asp-navb").forEach(b => b.onclick = () => {
      const h = [...host.querySelectorAll(".asp-h2")].find(x => x.textContent.trim().indexOf(b.getAttribute("data-go")) === 0 || (b.getAttribute("data-go") === "Areas" && /^Areas/.test(x.textContent)));
      if (h) h.scrollIntoView({ block: "start", behavior: "smooth" });
    });
    host.querySelectorAll(".asp-btn[data-mon]").forEach(b => b.onclick = async () => {
      const m = b.getAttribute("data-mon");
      if (!m) return;
      S.month = m; S.edit = null; S.calc = null;
      await loadReview(); keep();
    });
    const saveGoal = async (m, k, v) => {
      try { await reviewApi("", { action: "goal", month: m, kpi: k, value: v }); await loadReview(); keep(); }
      catch (e) { alert("The goal wasn't saved: " + e.message); }
    };
    host.querySelectorAll("input.asp-goal[data-k]").forEach(inp => inp.onchange = () => {
      const u = inp.getAttribute("data-u"), v = fromInput(u, inp.value);
      if (v !== null && isNaN(v)) { inp.setCustomValidity("Type a number"); inp.reportValidity(); return; }
      inp.setCustomValidity("");
      saveGoal(inp.getAttribute("data-m"), inp.getAttribute("data-k"), v);
    });
    host.querySelectorAll(".asp-use").forEach(b => b.onclick = () => saveGoal(b.getAttribute("data-m"), b.getAttribute("data-k"), Number(b.getAttribute("data-v"))));
    host.querySelectorAll("[data-calc]").forEach(inp => inp.oninput = () => {
      const k = inp.getAttribute("data-calc");
      S.calc[k] = Number(inp.value);
      const o = host.querySelector('[data-out="' + k + '"]');
      if (o) o.textContent = (S.calc[k] > 0 ? "+" : "") + S.calc[k] + (k === "rate" ? " pts" : "%");
      const w = host.querySelector("#apWiOut"), mx = host.querySelector("#apWiMx");
      if (w) w.innerHTML = whatifOut();
      if (mx) mx.innerHTML = matrixHtml();
    });
    host.querySelectorAll(".asp-pj-add").forEach(b => b.onclick = () => { S.edit = { dept: b.getAttribute("data-dept"), kind: b.getAttribute("data-kind") }; keep(); });
    host.querySelectorAll(".asp-pjr").forEach(r => {
      const go = () => { if (!(S.review && S.review.ready)) return; S.edit = { id: Number(r.getAttribute("data-id")) }; keep(); };
      r.onclick = go;
      r.onkeydown = ev => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); go(); } };
    });
    host.querySelectorAll(".asp-pjf").forEach(f => {
      const val = k => { const i = f.querySelector('[data-f="' + k + '"]'); return i ? i.value : null; };
      f.querySelector(".asp-pj-cancel").onclick = () => { S.edit = null; keep(); };
      f.querySelector(".asp-pj-save").onclick = async () => {
        const body = { action: "project", month: S.month, dept: f.getAttribute("data-dept"), kind: f.getAttribute("data-kind"), rank: val("rank"), title: val("title"),
          planned: val("planned"), result: val("result"), impact: val("impact"), owner: val("owner"), deadline: val("deadline") };
        if (f.getAttribute("data-id")) body.id = Number(f.getAttribute("data-id"));
        try { await reviewApi("", body); S.edit = null; await loadReview(); keep(); } catch (e) { alert("The project wasn't saved: " + e.message); }
      };
      const del = f.querySelector(".asp-pj-del");
      if (del) del.onclick = async () => {
        if (!confirm("Remove this project?")) return;
        try { await reviewApi("", { action: "project_remove", id: Number(f.getAttribute("data-id")) }); S.edit = null; await loadReview(); keep(); }
        catch (e) { alert("The project wasn't removed: " + e.message); }
      };
    });
  }

  /* ================================================================ the plain view (1 Dec 2026)
     His word: "i feel like this is more kinda scientific project then real useful tool ... i need user to be able to
     understand whats happening there". His picks: a plain top with the details folded, written for managers and
     marketing, no statistics words. The verdict, the money moves with one plain reason each, the crews, eight key
     numbers against their goals, the projects; everything analytical below "How we worked it out". */
  const KEY8 = ["jobs", "booking_rate", "spend", "profit_after", "leads", "days_per_week", "revenue", "reviews_google"];
  const money1 = x => x >= 1 ? "$" + (x >= 10 ? Math.round(x) : x.toFixed(2)) : Math.round(x * 100) + "¢";

  function moveGroups(d) {
    const g = {};
    d.cells.forEach(r => {
      const now = num(r["Spend Now"]) || 0, plan = num(r["Plan Spend"]) || 0, dlt = plan - now;
      if (Math.abs(dlt) < 50 || r.Decision === "Off") return;
      const kind = r.Decision === "Stop" ? "stop" : dlt > 0 ? "up" : "down", test = r.Decision === "Test";
      const key = kind + "|" + r.Family + "|" + (test ? "t" : "") + "|" + (r.Why === "crews" ? "c" : "");
      const x = g[key] = g[key] || { kind, fam: r.Family, test, crews: r.Why === "crews", dlt: 0, states: [], cells: [] };
      x.dlt += dlt;
      if (r.State !== "All") x.states.push(r.State);
      x.cells.push(r);
    });
    return Object.values(g).sort((a, b) => Math.abs(b.dlt) - Math.abs(a.dlt));
  }
  function plainReason(x) {
    const big = x.cells.slice().sort((a, b) => Math.abs(num(b["Plan Spend"]) - num(b["Spend Now"])) - Math.abs(num(a["Plan Spend"]) - num(a["Spend Now"])))[0];
    const V = num(big["Value Per Booking"]), mc = num(big["MC Mid"]), back = mc ? V / mc : null;
    const angi = x.fam === "Angi" && x.kind !== "up" ? " (Angi is a flat fee: this means a smaller area)" : "";
    if (x.kind === "stop") return (/don't book/.test(big.Reason || "") ? "its leads here don't book" : "no bookings in the last 3 months") + angi;
    if (x.test) return "our cheapest bookings, but we can't tell how many come from the ads: try it for 8 weeks and compare";
    if (x.kind === "up") return x.crews ? "keeps crews working this winter: each extra job costs less than its profit plus the crew's pay"
      : (back ? "the next $1 here brings back about " + money1(back) + " of profit" : "it pays for itself");
    return (back != null ? "extra money here mostly buys leads that don't book: the last $1 brings back about " + money1(back) + " of profit" : "it costs more than it brings") + angi;
  }

  function plainHtml(d) {
    const c = d.cap || {};
    const now = num(c["Spend Now"]), plan = num(c["Plan Spend"]), db = num(c["Delta Mid"]) || 0, dp = num(c["Profit Change"]) || 0;
    const verdict = "This winter, spend <b>" + moneyK(plan) + "</b> a month instead of " + moneyK(now) + ". "
      + (Math.abs(db) < 3 ? "About the same bookings" : db > 0 ? "About " + Math.round(db) + " more bookings" : "About " + Math.round(-db) + " fewer bookings")
      + " and " + (dp >= 0 ? "about <b>" + moneyK(dp) + " more profit</b>" : "about " + moneyK(-dp) + " less profit") + " a month.";
    const gs = moveGroups(d);
    const col = (kind, title, icon, cls) => {
      const items = gs.filter(x => x.kind === kind);
      const shown = items.slice(0, 5).map(x => '<div class="asp-pi"><b>' + esc(x.fam) + (x.states.length ? " " + esc(listAnd(x.states)) : "") + "</b> "
        + (kind === "stop" ? "" : '<span class="' + (x.dlt > 0 ? "asp-up" : "asp-down") + '">' + signedK(x.dlt) + "</span>") + (x.test ? ' <span class="asp-faint">a test</span>' : "")
        + '<div class="asp-faint">' + esc(plainReason(x)) + "</div></div>").join("");
      return '<section class="asp-col asp-col-' + cls + '"><h3>' + icon + " " + esc(title) + "</h3>" + (shown || '<div class="asp-faint">Nothing this winter.</div>')
        + (items.length > 5 ? '<div class="asp-faint">and ' + (items.length - 5) + " smaller ones below</div>" : "") + "</section>";
    };
    const fl = num(c.Floor) || 3, wk = num(c["Plan Per Week"]) != null ? num(c["Plan Per Week"]) : num(c["Winter Per Week"]);
    const short = num(c["Short Jobs"]) || 0, fill = num(c["Fill Jobs"]) || 0, dl = num(c["Desk Leads"]);
    const pts = dl ? Math.max(0, short - fill) / dl * 100 : null;
    const lastFull = (reviewMonths().filter(m => S.kpi[m] && Object.keys(S.kpi[m].actual).length && !S.kpi[m].partial).slice(-1)[0]) || null;
    const nov = lastFull ? ((S.kpi[lastFull].actual.days_per_week || {}).v) : null;
    const was = nov != null ? " (" + esc(monthName(lastFull).split(" ")[0]) + ": " + (Math.round(nov * 10) / 10).toFixed(1) + ")" : "";
    const crews = short > 1
      ? "<b>Crews:</b> about " + (Math.round(wk * 10) / 10).toFixed(1) + " days a week each from December to March" + was + "; the goal is " + fl + ". More ads won't close that: even raising every channel would add only about "
        + Math.round(fill) + " jobs a month. " + (pts != null ? "Booking about <b>" + (Math.round(pts * 10) / 10).toFixed(1) + "% more</b> of the leads we already get would (each 1% is about " + Math.round(dl / 100) + " jobs a month)." : "")
      : "<b>Crews:</b> about " + (Math.round(wk * 10) / 10).toFixed(1) + " days a week each from December to March" + was + ", at or above the goal of " + fl + ".";
    return '<div class="asp-plain">' + verdict + "</div>"
      + '<div class="asp-cols">' + col("up", "Put more money", "▲", "up") + col("down", "Take money out", "▼", "down") + col("stop", "Stop", "✕", "stop") + "</div>"
      + '<div class="asp-crew">' + crews + plainAreas(d) + "</div>";
  }
  function plainAreas(d) {
    const st = {};
    d.cells.filter(r => r.State !== "All" && r.State !== "Other").forEach(r => {
      const x = st[r.State] = st[r.State] || { now: 0, plan: 0 };
      x.now += num(r["Spend Now"]) || 0; x.plan += num(r["Plan Spend"]) || 0;
    });
    const rows = Object.keys(st).map(k => Object.assign({ st: k }, st[k])).filter(x => x.now >= 500).sort((a, b) => b.plan / b.now - a.plan / a.now);
    let keep = rows.filter(x => x.plan >= x.now * 0.9);
    if (!keep.length) keep = rows.slice(0, 2);
    const back = rows.filter(x => x.plan < x.now * 0.85 && !keep.includes(x)).reverse();
    return keep.length ? " <b>Areas:</b> focus on " + listAnd(keep.map(x => esc(x.st))) + ", where the money works best" + (back.length ? "; pull back most in " + listAnd(back.map(x => esc(x.st))) : "") + "." : "";
  }

  function keyNumbersHtml() {
    const M = S.month;
    if (!M) return "";
    const I = S.kpi || {}, cur = I[M] || { actual: {} }, months = reviewMonths().filter(m => Object.keys((I[m] || {}).actual || {}).length), i = months.indexOf(M);
    const btn = (m, lab) => '<button class="asp-btn" data-mon="' + esc(m || "") + '"' + (m ? "" : " disabled") + ">" + lab + "</button>";
    const tiles = KEY8.map(k => {
      const x = KPI.find(z => z.k === k), a = (cur.actual[k] || {}).v, g = goalOf(M, k), gv = g && g.value != null ? num(g.value) : null;
      const st = gv == null || a == null ? "none" : !x.good ? "none" : (a - gv) * x.good >= 0 ? "ok" : "bad";
      return '<div class="asp-key"><div class="asp-faint">' + esc(x.label) + '</div><div class="asp-key-v">' + fmtK(x.unit, a, k) + "</div>"
        + '<div class="asp-dot asp-dot-' + st + '">● ' + (gv == null ? "no goal set" : (st === "ok" ? "on track · goal " : "behind · goal ") + fmtK(x.unit, gv, k)) + "</div></div>";
    }).join("");
    return '<div class="asp-keyh"><h2 class="asp-h2">' + esc(monthName(M)) + (cur.partial ? " so far" : "") + " against its goals</h2>"
      + '<div class="asp-mnav">' + btn(months[i - 1], "‹ " + esc(monthName(months[i - 1]))) + btn(months[i + 1], esc(monthName(months[i + 1])) + " ›") + "</div></div>"
      + '<div class="asp-keys">' + tiles + "</div>"
      + '<details class="asp-more" data-fold="goals"' + (S.goalsOpen ? " open" : "") + "><summary>All numbers and goals · set next month's goals here</summary>" + reviewHtml() + "</details>";
  }

  function foldBind(host) {
    host.querySelectorAll("details.asp-more").forEach(el => el.addEventListener("toggle", () => {
      if (el.getAttribute("data-fold") === "goals") S.goalsOpen = el.open; else S.moreOpen = el.open;
    }));
  }

  function openChannel(host, fam, scroll) {
    S.open = S.open === fam && !scroll ? null : fam;
    S.moreOpen = true;                  // the channel's proof lives in the folded analysts' part
    try { S.open ? sessionStorage.setItem(LS, S.open) : sessionStorage.removeItem(LS); } catch (e) { /* none */ }
    paint(host);
    if (S.open) { const el = host.querySelector(".asp-open"); if (el) el.scrollIntoView({ block: scroll ? "start" : "nearest", behavior: "smooth" }); }
  }

  function paint(host) {
    const d = S.data;
    host.innerHTML = '<div class="asp">' + head() + provisionalHtml(d.cap) + plainHtml(d) + keyNumbersHtml() + projectsHtml()
      + '<details class="asp-more asp-more-big" data-fold="more"' + (S.moreOpen ? " open" : "") + "><summary>How we worked it out (for analysts): every channel and state, "
      + "what one more booking costs, the calculator, the crew pools, the Season 2027 check</summary>"
      + navHtml() + answerHtml(d) + movesHtml(d) + sourcesHtml() + seasonHtml() + whatifHtml() + poolsHtml(d) + gridHtml(d) + tableHtml(d.ch) + "</details>"
      + '<p class="asp-foot">Built ' + esc(String((d.ch[0] || {})["Update Date"] || "").slice(0, 16)) + " UTC with the hourly data run · a recommendation for marketing; nothing here changes an ad account.</p></div>";
    const bind = (sel, scroll) => host.querySelectorAll(sel).forEach(tr => {
      const go = () => openChannel(host, tr.getAttribute("data-fam"), scroll);
      tr.onclick = go;
      tr.onkeydown = ev => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); go(); } };
    });
    bind("tr.asp-row", false);
    bind("tr.asp-mv", true);
    bindReview(host);
    foldBind(host);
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
      host.innerHTML = RSC.loadingHtml("Ad Spend Plan", "Reading each channel and state…");
      try {
        // the monthly review's table is optional: until it is built the rest of the page still loads
        const [ch, st, mo, cv, cap, kpi] = await Promise.all(["ap_channel", "ap_state", "ap_month", "ap_curve", "ap_cap", "ap_kpi"]
          .map(k => k === "ap_kpi" ? RS.load(k).catch(() => []) : RS.load(k)));
        S.data = prep({ ch, st, mo, cv, cap });
        S.kpi = kpiIndex((kpi || []).map(r => Object.assign({}, r)));
        if (!S.month || !S.kpi[S.month]) S.month = defaultMonth();
        await loadReview();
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
      ".asp-h2{font-size:17px;margin:24px 0 10px;color:var(--ink)}",
      ".asp-warn{margin:12px 0 4px;padding:12px 16px;border-radius:12px;background:var(--warn-bg);color:var(--ink);border:1px solid var(--warn);border-left-width:5px;font-size:14px;line-height:1.55;max-width:120ch}",
      ".asp-warn b{color:var(--warn)}",
      ".asp-sum{margin:12px 0 0;padding:14px 16px;border-radius:12px;background:var(--panel);border:1px solid var(--line-2);border-left:5px solid var(--brand);font-size:15px;line-height:1.6;color:var(--ink);max-width:130ch}",
      ".asp-lead{color:var(--muted);font-size:13.5px;margin:0 0 10px;max-width:120ch;line-height:1.55}",
      ".asp-caveat{color:var(--muted);font-size:14px}",
      ".asp-card{background:var(--panel);border:1px solid var(--line-2);border-radius:14px;overflow:hidden;box-shadow:0 1px 2px rgba(15,23,42,.06),0 6px 18px rgba(15,23,42,.05)}",
      ".asp-scroll{overflow-x:auto;max-width:100%}",
      ".asp-t{width:100%;border-collapse:collapse;font-size:14px;font-variant-numeric:tabular-nums}",
      ".asp-t th{text-align:left;white-space:nowrap;padding:11px 12px;font-size:12px;font-weight:800;letter-spacing:.05em;text-transform:uppercase;color:var(--ink);background:color-mix(in srgb,var(--brand) 16%,var(--panel));border-bottom:2px solid var(--brand)}",
      ".asp-t td{padding:10px 12px;border-bottom:1px solid var(--line-2);vertical-align:middle;color:var(--ink)}",
      ".asp-t th.num,.asp-t td.num{text-align:right}",
      ".asp-t tfoot td{font-weight:800;background:var(--panel-2);border-top:2px solid var(--line-2);border-bottom:0}",
      ".asp-t tr.asp-row,.asp-t tr.asp-mv{cursor:pointer}",
      ".asp-t tr.asp-row td:first-child,.asp-t tr.asp-mv td:first-child{box-shadow:inset 3px 0 0 transparent}",
      ".asp-t tr.asp-row:hover td:first-child,.asp-t tr.asp-row.on td:first-child,.asp-t tr.asp-mv:hover td:first-child{box-shadow:inset 3px 0 0 var(--brand)}",
      ".asp-t tr.asp-row.on td{background:color-mix(in srgb,var(--brand) 7%,var(--panel))}",
      ".asp-t tr.asp-row:focus-visible,.asp-t tr.asp-mv:focus-visible{outline:2px solid var(--brand);outline-offset:-2px}",
      ".asp-t tr.asp-open>td{background:var(--panel-2);padding:16px}",
      ".asp-t tr.asp-rsn td{padding-top:0;color:var(--muted);font-size:12.5px;border-bottom:1px solid var(--line-2)}",
      ".asp-mv-why{color:var(--muted);font-size:12.5px;margin-top:4px;max-width:70ch;white-space:normal;line-height:1.45}",
      ".asp-arrow{font-size:12px}",
      ".asp-chip{display:inline-block;font-size:12px;font-weight:700;padding:1px 8px;border-radius:999px;background:var(--panel-2);border:1px solid var(--line-2);color:var(--muted);margin-left:4px}",
      ".asp-why{display:inline-block;font-size:12px;font-weight:700;padding:1px 8px;border-radius:999px;margin-left:2px;white-space:nowrap}",
      ".asp-why-profit{background:var(--pos-bg);color:var(--pos)}",
      ".asp-why-crew{background:color-mix(in srgb,var(--blue) 14%,var(--panel));color:var(--blue)}",
      ".asp-why-test{background:color-mix(in srgb,var(--amber) 16%,var(--panel));color:var(--ink)}",
      ".asp-car{color:var(--faint);font-size:12px}",
      ".asp-up{color:var(--pos);font-weight:700}",
      ".asp-down{color:var(--warn);font-weight:700}",
      ".asp-faint{color:var(--faint);font-size:12.5px}",
      ".asp-cpb{min-width:190px;white-space:nowrap}",
      ".asp-iv{position:relative;display:block;height:8px;margin-top:5px;background:var(--panel-2);border-radius:4px}",
      ".asp-iv-r{position:absolute;top:1px;height:6px;border-radius:3px;background:color-mix(in srgb,var(--blue) 45%,transparent)}",
      ".asp-iv-m{position:absolute;top:-1px;width:10px;height:10px;margin-left:-5px;border-radius:50%;background:var(--blue)}",
      ".asp-iv-v{position:absolute;top:-3px;width:2px;height:14px;margin-left:-1px;background:var(--ink)}",
      ".asp-pools{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}",
      ".asp-pool{background:var(--panel);border:1px solid var(--line-2);border-radius:14px;padding:14px 16px;min-width:0}",
      ".asp-pool h3{margin:0 0 10px;font-size:16px;color:var(--ink);display:flex;align-items:center;gap:8px;flex-wrap:wrap}",
      ".asp-gauge{position:relative;height:14px;border-radius:7px;background:var(--panel-2);border:1px solid var(--line-2);margin:4px 0 2px}",
      ".asp-gauge-win{position:absolute;left:0;top:0;bottom:0;border-radius:7px 0 0 7px;background:color-mix(in srgb,var(--blue) 40%,transparent)}",
      ".asp-gauge-plan{position:absolute;top:0;bottom:0;background:var(--blue)}",
      ".asp-gauge-floor{position:absolute;top:-4px;bottom:-4px;width:3px;margin-left:-1px;background:var(--ink);border-radius:2px}",
      ".asp-gauge-k{display:flex;justify-content:space-between;color:var(--faint);font-size:12px;margin-bottom:8px}",
      ".asp-pool-t{margin-top:6px}",
      ".asp-grid-t td.asp-gc,.asp-grid-t th.asp-gc{text-align:center;white-space:nowrap}",
      ".asp-grid-t tr.asp-gp td{background:var(--panel-2);font-weight:800;font-size:13px;color:var(--muted);padding:7px 12px}",
      ".asp-grid-t tbody th{background:none;border-bottom:1px solid var(--line-2);text-transform:none;letter-spacing:0;font-size:14px}",
      ".asp-g{display:inline-block;min-width:62px;font-weight:800;font-size:13px;padding:3px 8px;border-radius:8px}",
      ".asp-g-up{background:var(--pos-bg);color:var(--pos)}",
      ".asp-g-down{background:var(--warn-bg);color:var(--warn)}",
      ".asp-g-stop{background:var(--neg-bg);color:var(--neg)}",
      ".asp-g-test{background:color-mix(in srgb,var(--amber) 16%,var(--panel));color:var(--ink)}",
      ".asp-g-hold{background:var(--panel-2);color:var(--muted)}",
      ".asp-d{display:grid;gap:14px}",
      ".asp-d-head h3{margin:0;font-size:19px;color:var(--ink);display:flex;align-items:center;gap:10px;flex-wrap:wrap}",
      ".asp-reason{margin:6px 0 0;color:var(--muted);font-size:14px;max-width:120ch}",
      ".asp-grid{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);gap:14px}",
      ".asp-stack{display:grid;gap:14px;align-content:start;min-width:0}",
      ".asp-grid3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}",
      ".asp-box{background:var(--panel);border:1px solid var(--line-2);border-radius:12px;padding:14px 16px;min-width:0}",
      ".asp-box h4{margin:0 0 8px;font-size:14px;color:var(--ink);text-transform:uppercase;letter-spacing:.04em}",
      ".asp-box h4.asp-h4b{margin-top:16px}",
      ".asp-note{margin:0 0 10px;color:var(--muted);font-size:13.5px;line-height:1.6}",
      ".asp-chart{position:relative;height:230px;margin-top:6px}",
      ".asp-chart-s{height:190px}",
      ".asp-mini th{background:none;border-bottom:1px solid var(--line-2);text-transform:none;letter-spacing:0;font-size:13px;color:var(--muted);white-space:normal}",
      ".asp-mini td{font-size:13.5px}",
      ".asp-foot{color:var(--faint);font-size:12.5px;margin:12px 0 0}",
      ".asp-nav{display:flex;flex-wrap:wrap;gap:6px;margin:14px 0 2px}",
      ".asp-navb{font-size:13px;font-weight:700;padding:5px 11px;border-radius:999px;border:1px solid var(--line-2);background:var(--panel);color:var(--ink);cursor:pointer}",
      ".asp-navb:hover{border-color:var(--brand)}",
      ".asp-h3{font-size:15px;margin:18px 0 6px;color:var(--ink)}",
      ".asp-mnav{display:flex;align-items:center;gap:12px;margin:4px 0 12px}",
      ".asp-mnav b{font-size:16px;color:var(--ink)}",
      ".asp-btn{font-size:13px;font-weight:700;padding:5px 12px;border-radius:8px;border:1px solid var(--line-2);background:var(--panel);color:var(--ink);cursor:pointer}",
      ".asp-btn:hover:not(:disabled){border-color:var(--brand)}",
      ".asp-btn:disabled{opacity:.45;cursor:default}",
      ".asp-warn2{margin:6px 0 10px;padding:8px 12px;border-radius:8px;background:var(--warn-bg);color:var(--ink);font-size:13.5px}",
      ".asp-scg{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}",
      ".asp-sc{background:var(--panel);border:1px solid var(--line-2);border-radius:14px;padding:12px 14px;min-width:0}",
      ".asp-sc h3,.asp-pjc h3{margin:0 0 8px;font-size:15px;color:var(--ink)}",
      ".asp-sct td,.asp-sct th{padding:7px 8px}",
      ".asp-gc2{white-space:nowrap}",
      ".asp-goal{width:86px;font-size:13px;padding:4px 6px;border:1px solid var(--line-2);border-radius:6px;background:var(--panel);color:var(--ink);text-align:right;font-variant-numeric:tabular-nums}",
      ".asp-goal::placeholder{color:var(--faint)}",
      ".asp-goal:disabled{background:var(--panel-2)}",
      ".asp-unit{color:var(--faint);font-size:12px;margin:0 2px}",
      ".asp-use{font-size:12px;font-weight:700;padding:2px 7px;margin-left:4px;border-radius:6px;border:1px solid var(--line-2);background:var(--panel-2);color:var(--muted);cursor:pointer}",
      ".asp-star{color:var(--warn);font-weight:800;cursor:help}",
      ".asp-wi{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.4fr);gap:16px;background:var(--panel);border:1px solid var(--line-2);border-radius:14px;padding:14px 16px}",
      ".asp-wi-ctl{display:grid;gap:10px;align-content:start}",
      ".asp-wi-in{display:grid;gap:4px;font-size:13.5px;color:var(--muted)}",
      ".asp-wi-in b{color:var(--ink)}",
      ".asp-wi-in input[type=range]{width:100%}",
      ".asp-wi-out{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;align-content:start}",
      ".asp-wi-t{background:var(--panel-2);border-radius:10px;padding:10px 12px}",
      ".asp-wi-v{font-size:20px;font-weight:800;color:var(--ink);margin:2px 0}",
      ".asp-mx td,.asp-mx th{padding:8px 10px}",
      ".asp-mx tbody th{background:none;border-bottom:1px solid var(--line-2);font-size:13px}",
      ".asp-mx td.asp-mx-on{background:color-mix(in srgb,var(--brand) 12%,var(--panel));box-shadow:inset 0 0 0 2px var(--brand)}",
      ".asp-pj{display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:14px}",
      ".asp-pjc{background:var(--panel);border:1px solid var(--line-2);border-radius:14px;padding:12px 14px;min-width:0}",
      ".asp-pjl{margin-top:8px}",
      ".asp-pjh{font-size:12px;font-weight:800;letter-spacing:.05em;text-transform:uppercase;color:var(--muted);margin-bottom:4px}",
      ".asp-pjr{padding:6px 8px;border-radius:8px;cursor:pointer;font-size:13.5px;color:var(--ink)}",
      ".asp-pjr:hover,.asp-pjr:focus-visible{background:var(--panel-2);outline:none}",
      ".asp-pjf{display:grid;gap:6px;padding:8px;border:1px solid var(--line-2);border-radius:10px;background:var(--panel-2);margin:4px 0}",
      ".asp-pjf label{display:grid;gap:2px;font-size:12.5px;color:var(--muted)}",
      ".asp-pjin{font-size:13.5px;padding:5px 7px;border:1px solid var(--line-2);border-radius:6px;background:var(--panel);color:var(--ink)}",
      ".asp-pjb{display:flex;gap:6px;flex-wrap:wrap}",
      ".asp-pj-add{margin-top:4px}",
      ".asp-plain{margin:14px 0 12px;padding:14px 18px;border-radius:12px;background:color-mix(in srgb,var(--brand) 9%,var(--panel));border:1px solid var(--line-2);font-size:17px;line-height:1.5;color:var(--ink)}",
      ".asp-cols{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}",
      ".asp-col{background:var(--panel);border:1px solid var(--line-2);border-radius:14px;padding:12px 14px;min-width:0}",
      ".asp-col h3{margin:0 0 8px;font-size:15px}",
      ".asp-col-up h3{color:var(--pos)}",
      ".asp-col-down h3{color:var(--warn)}",
      ".asp-col-stop h3{color:var(--neg)}",
      ".asp-pi{margin:0 0 9px;font-size:14px;color:var(--ink);line-height:1.45}",
      ".asp-crew{margin:12px 0 0;padding:12px 16px;border-radius:12px;background:var(--panel);border:1px solid var(--line-2);font-size:14.5px;line-height:1.6;color:var(--ink)}",
      ".asp-keyh{display:flex;align-items:baseline;justify-content:space-between;gap:12px;flex-wrap:wrap}",
      ".asp-keys{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}",
      ".asp-key{background:var(--panel);border:1px solid var(--line-2);border-radius:12px;padding:10px 12px}",
      ".asp-key-v{font-size:22px;font-weight:800;color:var(--ink);margin:2px 0}",
      ".asp-dot{font-size:12.5px;font-weight:700}",
      ".asp-dot-ok{color:var(--pos)}",
      ".asp-dot-bad{color:var(--neg)}",
      ".asp-dot-none{color:var(--faint)}",
      ".asp-more{margin:12px 0 0;border:1px solid var(--line-2);border-radius:12px;background:var(--panel);padding:10px 14px}",
      ".asp-more>summary{cursor:pointer;font-weight:700;font-size:14px;color:var(--ink)}",
      ".asp-more-big{margin-top:22px;background:var(--panel-2)}",
      "@media (max-width:1100px){.asp-pools{grid-template-columns:1fr}.asp-scg{grid-template-columns:1fr}.asp-wi{grid-template-columns:1fr}.asp-cols{grid-template-columns:1fr}.asp-keys{grid-template-columns:repeat(2,minmax(0,1fr))}}",
      "@media (max-width:900px){.asp-grid,.asp-grid3{grid-template-columns:1fr}}",
    ].join("\n");
    document.head.appendChild(st);
  }
})();

/* OPERATING PLAN (ZTZ-202; page id operating-plan, #page=ad-plan forwards here since 2 Dec 2026) — month by month from
   Dec 2026 to Sep 2027, run from the crew ramp, read like a plan: one sentence, four numbers, the jobs chart, a card per
   month with its steps, the areas, this week's lines, then the numbers he types (crews, jobs a crew, salespeople). Built
   hourly by src/op_plan.py; see "the Operating Plan" section below. It grew out of, and still holds (folded):

   AD SPEND PLAN — where to raise the ad budget, where to cut it, and which areas to focus on this winter.

   His words (1 Dec 2026): "with the todays staff how it should be re-arranged, where should we rise quantities"; then,
   on version 1: "kinda good looking but stupid ... we may rise a budget just to have jobs for the crews so we can hold
   them, what is the booking rate so if we raise it will go down, what is the ROI / ROA ... just tell where to increase
   budget ... which areal to focus on". His picks: a crew floor of 3 days a week, states grouped by crew pool, the moves
   first. A RECOMMENDATION for marketing: nothing here changes an ad account (his rule: "we dont touch the marketings
   actions - we just let them know our reccomendations").

   The numbers are built hourly by src/ad_plan.py: per channel and state, what the next booking costs (the booking-rate
   falloff measured, the lead response from the planner discounted by its backtest), what a booking earns and bills,
   the crew pools against the floor, and the plan. This page only shows them. Admins only, beside the Ads Budget
   Planner in Administration; since 2 Dec 2026 the Operating Plan, at the top of Company Overview. CSS prefix asp- (ap- belongs to Area Plan). */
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
  /* the Operating Plan's marts (src/op_plan.py). The typed crews and floor are NOT a dataset: they come live from /api/_opplan */
  DS.op_month = { table: "mart_opplan_month", cols: ["Month", "Pool", "Crews", "Floor", "Crews Default", "Floor Default", "Pace Rough", "Jobs Need", "Jobs Levers", "Jobs Levers Low", "Jobs Actual",
    "Jobs No Push", "Search Plan", "Search Bookings", "Booked Now", "Booked LY", "Final LY", "Pace", "Book Need", "No Budget", "Angi", "Paid Need", "Desk Rate", "Leads Need", "Leads Have", "Ads", "Ads Now",
    "Gap Jobs", "Gap Points", "Reps Need Target", "Reps Need Real", "Reps Have", "Hires", "Desk Default", "Desk Typed", "Leads All", "Jobs LY", "Leads Target", "Need Season", "Return Plan", "Return LY", "Return No Google", "Ads No Google", "Jobs Unproven", "Google Bk", "Google $", "Paid Tested Bk", "Paid Tested $",
    "Paid Untested Bk", "Paid Untested $", "Free LY", "Google LY", "Google LY $", "Paid LY", "Paid LY $",
    // the aims chain (8 Dec 2026): the booking target, the dead-lead budget and last year's same month
    "Book Plan", "Rate Need", "Rate Plan", "Rate LY", "Rate Aim", "Aim Held", "Book Aim", "Jobs Aim", "Leads Short",
    "Dead Budget", "Dead Share", "Dead Per Book", "Leads LY", "Book LY", "Dead LY", "Dead Share LY", "Dead Per Book LY",
    "Bill", "Contribution", "Profit Target", "Profit Levers", "Crews Typed", "Floor Typed", "Update Date"] };
  DS.op_ads = { table: "mart_opplan_ads", cols: ["Month", "Platform", "State", "Pool", "Spend Now", "Spend Base", "Spend Plan", "Bookings Base",
    "Bookings Plan", "Mult", "Why", "Cap", "Leads Plan", "Billed Plan"] };
  DS.op_reads = { table: "mart_opplan_reads", cols: ["Pos", "Dept", "Level", "Text", "Metric", "Value"] };
  DS.op_mx = { table: "mart_opplan_matrix", cols: ["Month", "Matrix", "Row", "Col", "Value", "Note"] };
  DS.op_base = { table: "mart_opplan_base", cols: ["Month", "Base", "Name", "Branch", "Pool", "Kind", "Crews", "Crews Default", "Crews Typed", "Hires",
    "Season Crews", "Jobs Need", "Jobs", "Leads", "Ads", "Profit", "Share", "Demand Share", "Push", "Served By", "Crews Now", "Lat", "Lon",
    "Bookings", "Short", "Ads Now", "Jobs Served", "Jobs Other Areas", "Drive Cost"] };
  // per base (3 Dec 2026, his "do everything on each base - not on state level"): a base's own area from each lead's pickup
  // zip; the zips carry their 12 months by platform, and the playbook is a row per base and platform. The bridge drops a
  // column a mart doesn't have yet, and a missing table loads as no rows, so the page never waits on the engine.
  DS.op_zip = { table: "mart_opplan_zip", cols: ["Zip", "State", "City", "County", "Base", "Tier", "Leads 12m", "Lat", "Lon", "Booked 12m", "Dead",
    "Leads GL", "Booked GL", "Leads Google", "Booked Google", "Leads Yelp", "Booked Yelp", "Leads Angi", "Booked Angi", "Leads Thumbtack", "Booked Thumbtack",
    "Leads Other", "Booked Other"] };
  DS.op_bads = { table: "mart_opplan_base_ads", cols: ["Month", "Base", "Platform", "Spend Now", "Spend Plan", "Leads Plan", "Bookings Plan", "Jobs Plan",
    "Action", "Why", "Target", "Push Zips"] };
  // 4 Dec 2026, "push the stuff and make the numbers like what are we doing": how we close the gap, lever by lever
  DS.op_lev = { table: "mart_opplan_levers", cols: ["Month", "Lever", "Pos", "Label", "Jobs", "Ads", "Jobs Need", "In Plan"] };
  // 4 Dec 2026, "yes add the december tracker to gigai": this month's bookings day by day, by base
  DS.op_track = { table: "mart_opplan_track", cols: ["Month", "Day", "Base", "Kind", "Booked"] };
  // 4 Dec 2026, "for each account we need to plan reviews ... plan yelp increase": reviews by listing against its goals
  DS.op_rv = { table: "mart_opplan_reviews", cols: ["Month", "Line", "Platform", "State", "Jobs Plan", "Rate", "Reviews Plan", "Reviews Target",
    "Total Now", "Goal", "Goal Month", "Needed A Month"] };
  // 4 Dec 2026, "here is what you did last month and here is its results": each department's frozen asks read against the
  // data, and the Analysis tab's numbers (src/op_results.py)
  DS.op_res = { table: "mart_opplan_results", cols: ["Month", "Code", "Base", "Dept", "Pos", "Step", "Metric", "Unit", "Mode", "Pace", "Target", "Actual",
    "Expected", "LY", "Through", "Status", "Result Label", "Result Value", "Result LY", "Tick", "Frozen At", "Update Date"] };
  DS.op_ana = { table: "mart_opplan_analysis", cols: ["Id", "Section", "Month", "Name", "Area", "Pos", "Leads", "Leads LY", "Booked", "Booked LY", "Rate", "Rate LY",
    "Z", "Lead Part", "Mix Part", "Rate Part", "Low", "Mid", "High", "Value", "Value LY", "Plan", "N", "Verdict", "Text"] };
  // 9 Dec 2026, his charter's Monday plan: last week against the plan, this week's moves and his questions (src/op_monday.py)
  DS.op_week = { table: "mart_opplan_week", cols: ["Week", "Section", "Pos", "Label", "Value", "Compare", "Status", "Text", "Update Date"] };
  DS.op_mq = { table: "opplan_monday_q", cols: ["Week", "Pos", "Question", "Options", "Recommended", "Status", "Answer", "Created", "Updated"] };
  DS.op_over = { table: "mart_opplan_overview", cols: ["Month", "Pool", "Platform", "Kind", "Crews", "Sales", "Ads", "Leads", "Jobs", "Jobs Need", "Profit", "Ads Est",
    "Reviews", "Paid Reviews", "Complaints", "Refunds", "Qualified", "Booked", "Paid Count", "Crews Idle"] };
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
  const S = { data: null, open: null, charts: [], kpi: null, month: null, review: null, reviewErr: null, calc: null, edit: null, goalsOpen: false, moreOpen: false,
    op: { rows: [], by: {}, ads: [], reads: [] }, inputs: null, inputsErr: null, opEdit: null, folds: {} };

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

  function css(v) { return getComputedStyle(document.body).getPropertyValue(v).trim() || getComputedStyle(document.documentElement).getPropertyValue(v).trim() || "#888"; }   // the kit sets its colours on body.rs-app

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
    return " <b>Money by state:</b> focus on " + listAnd(keep.map(x => esc(x.st) + " (" + ch(x) + ", " + x1(x.sw ? x.rev / x.sw : null) + " billed per $1)"))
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
    return keep.length ? " <b>Money by state:</b> focus on " + listAnd(keep.map(x => esc(x.st))) + ", where the money works best" + (back.length ? "; pull back most in " + listAnd(back.map(x => esc(x.st))) : "") + "." : "";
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

  /* ================================================================ the Operating Plan (ZTZ-202, 1 Dec 2026, late)
     The owner's ask: turn this page into "how to act" month by month, run from the crew ramp; he approved the proposal
     ("Yes, build it"). Reality on top (where this month is heading), then the plan table (crews and jobs a crew are
     typed here by anyone with the page), one strip per department, and this week's lines. Everything the Ad Spend
     Plan showed stays, folded under "Marketing detail". Built hourly by src/op_plan.py (mart_opplan_month / _ads /
     _reads). A typed value is read back from /api/_opplan (bridge/op_plan_inputs.py), never from the mart: the mart
     only has it after the next run. Totals only: no customer and no staff names. */
  const OP_MONTHS = ["2026-12", "2027-01", "2027-02", "2027-03", "2027-04", "2027-05", "2027-06", "2027-07", "2027-08", "2027-09"];
  const OP_POOLS = ["NJ+NY", "PA+DE+MD", "CT+MA+RI"];
  const OP_SAY = { "NJ+NY": "NJ + NY", "PA+DE+MD": "PA + DE + MD", "CT+MA+RI": "CT + MA + RI", All: "All pools" };
  const OP_TEXT = /^(Month|Pool|Platform|State|Why|Cap|Dept|Level|Text|Metric|Kind|Matrix|Note|Base|Name|Branch|Push|Served By|Zip|City|County|Action|Target|Lever|Label|Line|Goal Month|Update Date)$/;
  const OP_LEVEL = { act: "Act", watch: "Watch", ok: "OK" };
  const OP_HOW = "<p><b>The plan starts from the crews.</b> Jobs needed = crews × jobs a crew. Both are typed under “Your numbers”; "
    + "the defaults are the owner's crew ramp. A month's jobs are booked about half in that month, 42% the month before and 8% earlier, "
    + "so each month's bookings look ahead.</p>"
    + "<p><b>What the levers bring</b> adds up three things: bookings that come without ad money (repeat, referral and organic: last "
    + "year's same month at this year's level), Angi as it is, and paid leads at the sales desk's booking rate. Experienced salespeople "
    + "get leads first, up to 300 each (experienced means 12 months or more on the desk); newer salespeople book at a share of their rate "
    + "that the page measures again on every update, from the last months' leads (see the Sales tab). Ad money goes up in a "
    + "platform and state only while the next booking costs less than it is worth. The low case is the same plan if the booking rate is 10% lower.</p>"
    + "<p><b>December is held</b> (the owner's ruling, 8 December 2026: no December ad changes, the plan starts on 1 January): December keeps "
    + "today's money on every platform and in every area, YouTube included. The steps set for December on 4 December read “held” and count neither "
    + "for nor against; the money moves below start in January.</p>"
    + "<p><b>Google search</b> (2 December 2026): from September Google moved our money from search ads to YouTube (November: "
    + "$13.2k on YouTube, $1.1k on search), and YouTube brings almost no leads. Our ads show for only 16–28% of the mover searches in "
    + "NJ, PA, DE and CT. When search had money, each $1k brought 14–20 leads and 2–4 bookings. So the plan moves the YouTube money back "
    + "to search, at the same money. Google's base is today's Google through the year, without the lift last year's "
    + "search money gave; search adds its bookings on top, fewer for each extra $1k as it grows, and they need salespeople like any "
    + "lead. This month the push counts only from a week on, the time to move the money. “Without the push” is the same plan with "
    + "Google left as it is.</p>"
    + "<p><b>Feeding the crews</b> (2 December 2026: “increase marketing so we get more leads and more jobs. we are okay to loose money”, then "
    + "on 3 December “main thing is to get jobs and keep crew fed”): while an area's crews are short, one more job may cost up to the move's "
    + "price. The return (billed ÷ ad money, each source at its own bill per job) is tracked month by month against last year's, so the "
    + "cost of feeding the crews stays in view.</p>"
    + "<p><b>Lead provider types</b> (3 December 2026: “google local is pay per lead - thumbtack also, yelp is like put budget and receive "
    + "leads ... the conversion is the same if the resourse is there”, “the only issue is the manpower”, “on off-season, we can turn on that "
    + "shitty lead providers ... and on season we can turn them off”). Pay-per-lead sources (Google Local, Thumbtack, Move Buddha) and "
    + "budget sources (Reddit, Meta) bring leads one for one with the money, at each one's own price a lead and booking rate: "
    + "Google Local ran $60–90 a lead from $4k to $20k a month in 2025–26. So the plan raises them, cheapest booking first, as far "
    + "as each area's crews need and as far as the salespeople can work (300 leads each: a lead nobody can work books nothing). "
    + "The weak providers (Angi, Thumbtack, Move Buddha and Meta book 2–10% of their leads) run October–April to keep the salespeople "
    + "busy and are off May–September, when their time belongs to better leads. Yelp gets last winter's $10.5k a month January–March and today's money after (his words on 3 December: more budget brings no more leads there; this autumn the summer's $16.6k bought no more leads than last winter's $10.5k). Google search doubles to $28k a month (his word, 3 December; "
    + "its leads mix ads and organic), Angi keeps its flat price while it runs, and postcards are drops to the big houses we target: a February drop like last "
    + "winter's, and the Season 2027 plan's drops from April. The plan puts each month's money where the crews need it; money far "
    + "above what a source has ever spent is the plan's bet, so marketing should raise it in steps and read the leads and bookings "
    + "every week. Experienced salespeople get up to the 70% target of the leads (they had 46% in November).</p>"
    + "<p><b>Where we stand</b> compares today's bookings for the month with the same day last year and with how that month ended. "
    + "Today's bookings count the software's booked jobs where it has more than Moveboard. "
    + "The pace is in jobs (bookings × the jobs a booking brings). With fewer than 15 bookings at this point last year it is only rough, and the page says so.</p>"
    + "<p><b>Salespeople</b> are your number, typed like the crews: 9 now, rising to 18 by April unless you type otherwise. New salespeople "
    + "start in the month the number rises and, for their first year, book at a share of an experienced salesperson's rate, measured "
    + "from the desk's own months for the first 3 months, 3–6 and 6–12. Booking rates are read two months back, because last month's "
    + "leads haven't had time to book.</p>"
    + "<p><b>Profit</b> = jobs × the month's usual bill × 69%, less $500 a job (and $60 more in December–March), less ad money and "
    + "$69k of overhead a month.</p>"
    + "<p>A reporting page: nothing here changes the software, a price or an ad account.</p>"
    + "<p><b>Marketing detail (the Ad Spend Plan)</b></p>";
  const opConv = r => { const o = {}; for (const k in r) o[k] = OP_TEXT.test(k) ? r[k] : num(r[k]); return o; };
  const mShort = m => monthName(m).split(" ")[0];
  const mLong = m => { const [y, mo] = String(m).split("-"); return new Date(Date.UTC(+y, +mo - 1, 15)).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" }); };
  const int0 = v => v == null || !isFinite(v) ? "—" : Math.round(v).toLocaleString("en-US");
  const kk = v => v == null || !isFinite(v) ? "—" : (v < 0 ? "−" : "") + "$" + Math.round(Math.abs(v) / 1000).toLocaleString("en-US") + "k";

  function opPrep(mo, ads, reads, over, mx, base, zip, bads) {
    const rows = (mo || []).map(opConv), by = {}, baseRows = (base || []).map(opConv), baseBy = {};
    rows.forEach(r => { by[r.Month + "|" + r.Pool] = r; });
    baseRows.forEach(r => { baseBy[r.Month + "|" + r.Base] = r; });
    return { rows, by, ads: (ads || []).map(opConv), reads: (reads || []).map(opConv).sort((a, b) => (a.Pos || 0) - (b.Pos || 0)),
      over: (over || []).map(opConv).sort((a, b) => (a.Month < b.Month ? -1 : a.Month > b.Month ? 1 : 0)), mx: (mx || []).map(opConv),
      base: baseRows, baseBy, zip: (zip || []).map(opConv), bads: (bads || []).map(opConv) };
  }
  const opRow = (m, p) => S.op.by[m + "|" + p] || {};
  /* the plan month the engine built for (its "today" is New York's): the first one carrying the books */
  function opCur() {
    const withBooks = OP_MONTHS.filter(m => num(opRow(m, "All")["Booked Now"]) != null || num(opRow(m, "All").Pace) != null);
    if (withBooks.length) return withBooks[0];
    const u = String((S.op.rows[0] || {})["Update Date"] || new Date().toISOString()).slice(0, 7);
    return u < OP_MONTHS[0] ? OP_MONTHS[0] : u > OP_MONTHS[OP_MONTHS.length - 1] ? OP_MONTHS[OP_MONTHS.length - 1] : u;
  }
  const opReady = () => !!(S.inputs && S.inputs.ready);
  function opTyped(kind, m, pool) {
    const x = ((S.inputs || {}).inputs || []).find(r => r.kind === kind && r.month === m && (r.pool || "") === (pool || ""));
    return x && x.value != null ? Number(x.value) : null;
  }
  /* what to show: the typed value if there is one, else the engine's default (so a cleared value shows the true
     default at once). "wait" marks a value the plan hasn't been rebuilt with yet. */
  const opDef = (r, k) => (num(r[k + " Default"]) != null ? num(r[k + " Default"]) : num(r[k]));
  function opCrews(m, pool) {
    const mine = opBases().filter(b => b.pool === pool);
    if (mine.length && opPlanMonths().includes(m)) {                  // a pool's crews are its bases' (3 Dec 2026)
      const xs = mine.map(b => opCrewsBase(m, b.key));
      return { v: xs.reduce((a, x) => a + (x.v || 0), 0), def: xs.reduce((a, x) => a + (x.def || 0), 0), typed: xs.some(x => x.typed), wait: xs.some(x => x.wait) };
    }
    const t = opTyped("crews", m, pool), r = opRow(m, pool), v = t != null ? t : opDef(r, "Crews");
    return { v, def: opDef(r, "Crews"), typed: t != null, wait: opReady() && num(r.Crews) != null && v !== num(r.Crews) };
  }
  function opCrewsAll(m) {
    const xs = OP_POOLS.map(p => opCrews(m, p));
    return { v: xs.every(x => x.v == null) ? null : xs.reduce((a, x) => a + (x.v || 0), 0), typed: xs.some(x => x.typed), wait: xs.some(x => x.wait) };
  }
  function opFloor(m) {
    const t = opTyped("floor", m, ""), r = opRow(m, "All"), v = t != null ? t : opDef(r, "Floor");
    return { v, def: opDef(r, "Floor"), typed: t != null, wait: opReady() && num(r.Floor) != null && v !== num(r.Floor) };
  }
  const OP_SEASON_TARGET = ["2027-05", "2027-06", "2027-07", "2027-08", "2027-09"];   // the Season 2027 plan's jobs (src/op_plan.py)
  function opNeed(m, pool) {
    if (OP_SEASON_TARGET.includes(m) && num(opRow(m, pool || "All")["Need Season"]) === 1 && !(pool === "All" ? opCrewsAll(m) : opCrews(m, pool)).typed && !opFloor(m).typed) {
      const v = num(opRow(m, pool || "All")["Jobs Need"]); if (v != null) return v;        // the Season 2027 plan's, unless typed
    }
    const c = pool === "All" ? opCrewsAll(m) : opCrews(m, pool), f = opFloor(m);
    return c.v == null || f.v == null ? null : c.v * f.v;
  }
  async function opApi(body) {
    const opt = { headers: { "Authorization": "Bearer " + ZTZ.getToken() }, cache: "no-store" };
    if (body) { opt.method = "POST"; opt.headers["Content-Type"] = "application/json"; opt.body = JSON.stringify(body); }
    const r = await fetch(ZTZ.API + "/api/_opplan", opt);
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error(j.error || ("HTTP " + r.status)); e.status = r.status; throw e; }
    return j;
  }
  async function loadInputs() {
    try { S.inputs = await opApi(); S.inputsErr = null; }
    catch (e) { S.inputs = { ready: false, inputs: [], log: [] }; S.inputsErr = e.message; }
  }

  /* ---------------------------------------------------------------- the plan, read like a plan (2 Dec 2026)
     His words on the first version: "it sucks ... make it more like a plan and not like an excel. i dont get any idea
     from here", and before that "wtf is 4.7 salesperson, i have 9 NOW and i plan to have 18". So the top of the page is
     one sentence, four numbers, one chart, a card per month with that month's steps (crews, sales, ads, price), and the
     areas; the numbers he types (crews, jobs a crew, salespeople) sit under it; every table is folded below. The steps
     are worked out here from the plan's own rows (mart_opplan_month / _ads / _reads), so they follow every typed change
     after the hourly run. Price steps are the owner's plan (1 Dec: a January NJ + NY test; "feed the crew on off season
     and increase the prices on season"): planned, not live, and the page says so.
     PRICES ON HOLD (9 Dec 2026), the owner's words: "don't touch pricing yet", and of the January step "Hold it too". The
     plan has no price steps until the owner says so: the January "Min + no surcharges" step, the NJ + NY test and the
     season's higher prices are all held. OP_PRICE stays as the place a month's price step goes when prices come back. */
  const OP_SEASON_FROM = "2027-05";                         // May–September share one card
  const OP_GL_CAP = 19500;                                  // Google Local's monthly account cap since Apr 2026 (src/op_plan.py)
  const OP_PRICE = {};
  const OP_PRICE_HOLD = "Prices stay as they are: no price change until the owner says so (9 Dec)";
  const PLAT = { "Post Card": "Postcards" };
  const platName = p => PLAT[p] || p;

  function opDesk(m) {
    const t = opTyped("desk", m, ""), r = opRow(m, "All"), def = num(r["Desk Default"]), v = t != null ? t : def;
    return { v, def, typed: t != null, wait: opReady() && num(r["Reps Have"]) != null && v != null && v !== num(r["Reps Have"]) };
  }
  const opGot = (m, p) => num(opRow(m, p || "All")["Jobs Levers"]);
  const sumOf = (ms, f) => ms.reduce((s, m) => s + (f(m) || 0), 0);
  const mRange = ms => ms.length ? (ms.length === 1 ? mShort(ms[0]) : mShort(ms[0]) + "–" + mShort(ms[ms.length - 1])) : "";
  const kRange = (a, b) => (Math.round(a / 1000) === Math.round(b / 1000) ? kk(a) : kk(a).replace(/k$/, "") + "–" + kk(b).replace(/^\$/, ""));
  const floorSpan = ms => { const f = ms.map(m => opFloor(m).v).filter(v => v != null); return !f.length ? "—" : Math.min(...f) === Math.max(...f) ? n1(f[0]) : n1(Math.min(...f)) + "–" + n1(Math.max(...f)); };
  const bigK = v => v == null || !isFinite(v) ? "—" : Math.abs(v) >= 1e6 ? (v < 0 ? "−" : "") + "$" + (Math.abs(v) / 1e6).toFixed(1) + "M" : kk(v);
  function opRead(k) { const r = S.op.reads.find(x => x.Metric === k); return r ? num(r.Value) : null; }
  /* why a month he held keeps today's money (op_plan.HELD_MONTHS, 11 Dec 2026): the plan's "Held" line for that month,
     kept for this month and the last, so last month's held steps still say why; "" when the month isn't held */
  function heldWhy(m) {
    const k = m ? +String(m).replace("-", "") : null;
    const r = (S.op.reads || []).find(x => x.Dept === "Held" && x.Metric === "held_month" && num(x.Value) === k);
    return r ? r.Text || "" : "";
  }

  /* ad money by platform for a month: k = "Spend Now" (today's level) or "Spend Plan" */
  function adMap(m, k) {
    const o = {};
    S.op.ads.filter(a => a.Month === m).forEach(a => {
      const x = o[a.Platform] = o[a.Platform] || { t: 0, st: {}, test: [] };
      const v = num(a[k]) || 0;
      x.t += v; x.st[a.State] = (x.st[a.State] || 0) + v;
      if (k === "Spend Plan" && a.Cap === "test" && v > 0 && a.State !== "All") x.test.push(a.State);
    });
    return o;
  }
  /* what changes in the ad money this month, against last month's plan (the first month: against today) */
  function adChanges(m, i) {
    const b = i ? adMap(OP_MONTHS[i - 1], "Spend Plan") : adMap(m, "Spend Now"), a = adMap(m, "Spend Plan");
    const more = [], less = [], stop = [], start = [];
    let capNote = false;
    [...new Set(Object.keys(a).concat(Object.keys(b)))].filter(p => p !== "Google").sort().forEach(p => {
      const x = a[p] || { t: 0, st: {}, test: [] }, y = b[p] || { t: 0, st: {} };
      if (y.t >= 100 && x.t < 50) { stop.push(platName(p)); return; }
      if (y.t < 50 && x.t >= 100) { start.push({ d: x.t, s: platName(p) + " " + moneyK(x.t) }); return; }
      Object.keys(y.st).sort().forEach(st => {
        if (st !== "All" && y.st[st] >= 100 && (x.st[st] || 0) < 50) stop.push(platName(p) + " in " + st);
      });
      const d = x.t - y.t;
      if (d >= 1000) {                                      // under $1k a month is noise, not a step
        more.push({ d, s: platName(p) + " +" + moneyK(d) + (x.test.length ? " (a test in " + listAnd(x.test.sort()) + ")" : "") });
        if (p === "Google Local" && x.t > OP_GL_CAP && y.t <= OP_GL_CAP) capNote = x.t;
      } else if (d <= -1000) less.push({ d: -d, s: platName(p) + " −" + moneyK(-d) });
    });
    const by = xs => xs.sort((u, v) => v.d - u.d).map(x => x.s);
    return { more: by(more), less: by(less), stop, start: by(start), capNote, total: Object.values(a).reduce((s, x) => s + x.t, 0),
      google: !!searchLine(m, i) };
  }
  /* the Google search push (2 Dec 2026): the first month moves the YouTube money back to search; later months say
     where search goes and what it adds */
  function searchLine(m, i) {
    const r = opRow(m, "All"), sp = num(r["Search Plan"]), bk = num(r["Search Bookings"]);
    if (sp == null) return null;
    const yt = opRead("youtube_now"), sn = opRead("search_now");
    const add = bk ? " (about +" + int0(bk) + " bookings a month)" : "";
    const pv = i ? num(opRow(OP_MONTHS[i - 1], "All")["Search Plan"]) : null;
    // the first month, or the first after a held one (no search plan: today's Google), moves the YouTube money back
    if (pv == null) return (yt != null && sn != null && yt > sn ? "Google: move the " + kk(yt) + " a month now on YouTube to search ads; search " + kk(sn) + " → " + kk(sp)
      : "Google search " + kk(sp)) + add;
    if (pv != null && Math.abs(sp - pv) >= 1000) return "Google search " + (sp > pv ? "up " : "down ") + kk(Math.abs(sp - pv)) + " to " + kk(sp) + add;
    return null;
  }
  function adLines(c) {
    const out = [];
    if (c.more.length) out.push("More: " + c.more.join(", ") + (c.capNote ? ". Google Local's account budget goes from $19.5k to " + moneyK(c.capNote) + " a month" : ""));
    if (c.less.length) out.push("Less: " + c.less.join(", "));
    if (c.stop.length) out.push("Stop: " + listAnd(c.stop));
    if (c.start.length) out.push("Start: " + c.start.join(", "));
    if (!out.length) out.push((c.google ? "The rest stays as it is: " : "Ad money stays at about ") + kk(c.total) + " a month" + (c.google ? " in all" : ""));
    return out;
  }
  function crewLines(m, i) {
    const now = OP_POOLS.map(p => opCrews(m, p).v);
    if (!i) return [n1(opCrewsAll(m).v) + " crews: " + OP_POOLS.map((p, k) => OP_SAY[p] + " " + n1(now[k])).join(" · ")];
    const prev = OP_POOLS.map(p => opCrews(OP_MONTHS[i - 1], p).v);
    const ds = OP_POOLS.map((p, k) => [p, (now[k] || 0) - (prev[k] || 0)]).filter(x => Math.abs(x[1]) > 0.01);
    if (!ds.length) return ["Crews stay at " + n1(opCrewsAll(m).v)];
    const tot = ds.reduce((s, x) => s + x[1], 0), sg = v => (v > 0 ? "+" : "−") + n1(Math.abs(v));
    return [(Math.abs(tot) > 0.01 ? sg(tot) + " crews, " + n1(opCrewsAll(m).v) + " in all: " : "Crews move: ")
      + ds.map(([p, d]) => OP_SAY[p] + " " + sg(d)).join(", ")];
  }
  function salesLines(m, i, cur) {
    const out = [], d = opDesk(m), L = num(opRow(m, "All")["Leads All"]);
    if (m === cur) {
      const es = opRead("exp_share"), tg = opRead("exp_share_target") || 0.7;
      if (es != null) out.push("Leads go to experienced salespeople first: " + pct(es) + " of leads last month, the target is " + pct(tg));
    }
    const dp = i ? opDesk(OP_MONTHS[i - 1]).v : null;
    if (dp != null && d.v != null && d.v > dp) out.push("+" + int0(d.v - dp) + " new salespeople start (" + int0(d.v) + " on the desk)");
    else if (dp != null && d.v != null && d.v < dp) out.push("The desk goes down to " + int0(d.v) + " salespeople");
    if (L != null && d.v) out.push("About " + int0(L) + " leads: ~" + int0(L / d.v) + " for each of " + int0(d.v) + " salespeople (a full load is 300)");
    return out;
  }
  const step = (tag, cls, txt, note) => '<li><span class="asp-pl-tag asp-pl-' + cls + '">' + tag + "</span><span>" + esc(txt)
    + (note ? ' <span class="asp-pl-planned">' + note + "</span>" : "") + "</span></li>";

  function verdictHtml(cur) {
    // two short lines (4 Dec 2026, the design review): the need, what the plan brings, the gap; then how it is closed
    let ms = OP_MONTHS.filter(m => m >= cur && m < "2027-04");
    if (!ms.length) ms = OP_MONTHS.filter(m => m >= cur);
    const need = sumOf(ms, m => opNeed(m, "All")), got = sumOf(ms, m => opGot(m)), ly = sumOf(ms, m => num(opRow(m, "All")["Jobs LY"]));
    const each = ms.map(m => { const L = num(opRow(m, "All")["Leads All"]), dv = opDesk(m).v; return L != null && dv ? L / dv : null; }).filter(v => v != null);
    const lo = each.length ? Math.min(...each) : null, hi = each.length ? Math.max(...each) : null;
    const gap = Math.max(0, need - got), span = esc(mShort(ms[0])) + "–" + esc(mLong(ms[ms.length - 1]));
    const l1 = span + ": your crews need <b>" + int0(need) + " jobs</b>; the plan brings <b>~" + int0(got) + "</b>"
      + (ly ? " (last year " + int0(ly) + ")" : "") + (gap > 0.5 ? " · <b class=\"asp-neg\">" + int0(gap) + " short</b>" : " · covered");
    const l2 = "To close it: more leads (Google search up to $60k a month in the winter and $90k in the season where crews are short, Google Local pushed "
      + "to the move's price) and booking more of them" + (lo != null ? " (each salesperson gets ~" + int0(lo) + (Math.round(lo) === Math.round(hi) ? "" : "–" + int0(hi)) + " leads of a full 300)" : "") + ".";
    return '<div class="asp-sum asp-pl-verdict"><div class="asp-v1">' + l1 + '</div><div class="asp-v2">' + l2 + "</div></div>";
  }

  function fillBar(got, need) {
    const p = need ? got / need : 0, cls = p >= 0.7 ? "ok" : p >= 0.45 ? "warn" : "bad";
    return '<div class="asp-pl-bar"><i class="asp-pl-' + cls + '" style="width:' + Math.max(2, Math.min(100, Math.round(100 * p))) + '%"></i></div>';
  }
  function monthCard(m, i, cur) {
    const r = opRow(m, "All"), c = opCrewsAll(m).v, need = opNeed(m, "All"), got = opGot(m), ly = num(r["Jobs LY"]);
    const past = m < cur, isCur = m === cur, act = num(r["Jobs Actual"]);
    const shown = past && act != null ? act : got;
    const head = '<div class="asp-pl-mh"><h3>' + esc(mLong(m)) + "</h3>" + (isCur ? '<span class="asp-pl-now">This month</span>' : past ? '<span class="asp-pl-past">Done</span>' : "") + "</div>"
      + '<div class="asp-pl-ms">' + n1(c) + " crews × " + n1(opFloor(m).v) + " = <b>" + int0(need) + " jobs needed</b></div>"
      + fillBar(shown || 0, need)
      + '<div class="asp-pl-mg">' + (past && act != null ? "Done: <b>" + int0(act) + "</b> jobs" : "Plan brings <b>~" + int0(got) + "</b>")
      + (c ? " · ~" + n1(shown / c) + " a crew" : "") + (ly != null ? " · last year " + int0(ly) : "") + "</div>"
      + (isCur && num(r.Pace) != null ? '<div class="asp-pl-pace">At today\'s pace ' + (num(r["Pace Rough"]) === 1 ? "roughly " : "about ") + int0(num(r.Pace))
        + " (" + int0(num(r["Booked Now"]) || 0) + " booked, " + int0(num(r["Booked LY"]) || 0) + " at this point last year); the plan's ~" + int0(got)
        + (heldWhy(m) ? " at today's ad money (the month is held)" : " needs the push to land") + "</div>" : "");
    const ad = adChanges(m, i);
    const steps = crewLines(m, i).map(t => step("Crews", "ops", t)).join("")
      + salesLines(m, i, cur).map(t => step("Sales", "sales", t)).join("")
      + (searchLine(m, i) ? step("Ads", "ads", searchLine(m, i)) : "")
      + adLines(ad).map(t => step("Ads", "ads", t)).join("")
      + (OP_PRICE[m] ? step("Price", "price", OP_PRICE[m], "planned") : isCur || (i === 0 && m > cur) ? step("Price", "price", OP_PRICE_HOLD, "on hold") : "");
    const foot ='<div class="asp-pl-foot">Ad money ' + kk(num(r.Ads)) + " · profit about " + kk(num(r["Profit Levers"])) + "</div>";
    return '<section class="asp-pl-card' + (isCur ? " asp-pl-cur" : "") + (past ? " asp-pl-done" : "") + '">' + head + '<ul class="asp-pl-steps">' + steps + "</ul>" + foot + "</section>";
  }
  /* a month that has ended counts its real jobs (as the chart and the month cards do, and as the engine's profit does) */
  const opDone = (m, cur) => (m < cur && num(opRow(m, "All")["Jobs Actual"]) != null ? num(opRow(m, "All")["Jobs Actual"]) : null);
  function seasonCard(ms, cur) {
    if (!ms.length) return "";
    const gotOr = m => (opDone(m, cur) != null ? opDone(m, cur) : opGot(m));
    const need = sumOf(ms, m => opNeed(m, "All")), got = sumOf(ms, gotOr), ly = sumOf(ms, m => num(opRow(m, "All")["Jobs LY"]));
    const rows = ms.map(m => '<div class="asp-pl-sr"><span>' + esc(mShort(m)) + "</span>" + fillBar(gotOr(m) || 0, opNeed(m, "All"))
      + "<span>" + (opDone(m, cur) != null ? "" : "~") + int0(gotOr(m)) + " of " + int0(opNeed(m, "All")) + "</span></div>").join("");
    const ads = ms.map(m => num(opRow(m, "All").Ads) || 0), crews = ms.map(m => opCrewsAll(m).v || 0);
    const srch = ms.map(m => num(opRow(m, "All")["Search Plan"])).filter(v => v != null), sbk = ms.map(m => num(opRow(m, "All")["Search Bookings"]) || 0);
    const ev = [];
    ms.forEach(m => {
      const c = adChanges(m, OP_MONTHS.indexOf(m));
      if (c.start.length) ev.push(mShort(m) + ": start " + c.start.join(", "));
      if (c.stop.length) ev.push(mShort(m) + ": stop " + listAnd(c.stop));
    });
    const L = ms.map(m => { const l = num(opRow(m, "All")["Leads All"]), d = opDesk(m).v; return l != null && d ? l / d : null; }).filter(v => v != null);
    const dk = ms.map(m => opDesk(m).v || 0);
    const fl = ms.map(m => opFloor(m).v || 0), crewSum = sumOf(ms, m => opCrewsAll(m).v);
    const steps = step("Crews", "ops", (Math.min(...crews) === Math.max(...crews) ? n1(crews[0]) : n1(Math.min(...crews)) + "–" + n1(Math.max(...crews))) + " crews at "
      + (Math.min(...fl) === Math.max(...fl) ? n1(fl[0]) : n1(Math.min(...fl)) + "–" + n1(Math.max(...fl))) + " jobs a crew; the plan brings ~" + (crewSum ? n1(got / crewSum) : "—") + " a crew")
      + (L.length ? step("Sales", "sales", int0(Math.max(...dk)) + " salespeople, ~" + int0(Math.min(...L)) + "–" + int0(Math.max(...L)) + " leads each") : "")
      + (srch.length ? step("Ads", "ads", "Google search " + kRange(Math.min(...srch), Math.max(...srch)) + " a month (about +" + int0(Math.min(...sbk)) + "–" + int0(Math.max(...sbk)) + " bookings a month)") : "")
      + step("Ads", "ads", kRange(Math.min(...ads), Math.max(...ads)) + " a month in all" + (ev.length ? "; " + ev.join("; ") : ""))
      + step("Price", "price", OP_PRICE_HOLD, "on hold");
    return '<section class="asp-pl-card asp-pl-season' + (ms.includes(cur) ? " asp-pl-cur" : "") + '"><div class="asp-pl-mh"><h3>' + esc(mShort(ms[0])) + " – " + esc(mLong(ms[ms.length - 1])) + "</h3></div>"
      + '<div class="asp-pl-ms"><b>' + int0(need) + " jobs: the Season 2027 plan</b> · " + (ms.some(m => opDone(m, cur) != null) ? "done and planned ~" : "plan brings ~") + int0(got) + (ly ? " · last year " + int0(ly) : "") + "</div>"
      + rows + '<ul class="asp-pl-steps">' + steps + '</ul><div class="asp-pl-foot">Ad money ' + bigK(sumOf(ms, m => num(opRow(m, "All").Ads))) + " in all · profit about "
      + bigK(sumOf(ms, m => num(opRow(m, "All")["Profit Levers"]))) + "</div></section>";
  }
  function timelineHtml(cur) {
    const early = OP_MONTHS.filter(m => m < OP_SEASON_FROM), season = OP_MONTHS.filter(m => m >= OP_SEASON_FROM);
    return '<h2 class="asp-h2">Month by month</h2><div class="asp-pl-cards">' + early.map((m, i) => monthCard(m, i, cur)).join("") + seasonCard(season, cur) + "</div>"
      + '<p class="asp-lead asp-pl-note">Each card: the crews you plan, the jobs they need, what the plan brings, and that month\'s steps. '
      + "Prices are on hold: the plan has no price steps until the owner says so. Ad steps are a recommendation for marketing; nothing here changes an ad account, a price or the software.</p>";
  }

  /* ---------------------------------------------------------------- the overview (2 Dec 2026)
     His words: "lets start from 2026 and have in the same screen actuals and have projections for month to month ...
     How many crews we had / have / will have, Sales Persons, how many we spent in marketing - we will spend, how many
     leads it brings, how many jobs it gets, how many profit it gets ... add the stuff for areas and proper marketing
     numbers and thats it". mart_opplan_overview: ended months are actuals, this month on is the plan. Salespeople,
     marketing money and profit are company-wide, so an area shows crews, leads and jobs. */
  const OV_AREAS = [["All", "All areas"], ["NJ+NY", "NJ + NY"], ["PA+DE+MD", "PA + DE + MD"], ["CT+MA+RI", "CT + MA + RI"]];
  const OV_ROWS = [
    { t: "Crews", k: "Crews", stock: true },
    { t: "Salespeople", k: "Sales", stock: true, co: true },
    { t: "Marketing money", k: "Ads", money: true, co: true },
    { t: "Incoming leads", k: "Leads" },
    { t: "Qualified leads", k: "Qualified", q: true, est: true },   // ZP-26: incoming and qualified; ZP-27: by estimate below
    { t: "Jobs", k: "Jobs", need: true },
    { t: "Profit", k: "Profit", money: true, co: true },
    { t: "Customer reviews", k: "Reviews", q: true },          // 3 Dec 2026: reviews and complaints, every base together
    { t: "Complaints", k: "Complaints", q: true },
  ];
  const OV_PLAT = ["Google", "Google Local", "Yelp", "Angi", "Post Card", "Meta", "Reddit"];
  const OP_REVIEW_PRICE = 20;           // his word, 3 Dec 2026: "count 20$ each" (the engine's REVIEW_PRICE)
  const OV_COL = ["#2a78d6", "#eb6834", "#1baf7a", "#eda100", "#e87ba4", "#008300", "#6250d6", "#888780"];
  const ovRowsOf = area => S.op.over.filter(r => r.Pool === area && !r.Platform);
  function ovSpan(ms) {
    if (!ms.length) return "";
    const a = ms[0], b = ms[ms.length - 1];
    return a.slice(0, 4) === b.slice(0, 4) ? mRange(ms) + " " + a.slice(0, 4) : mShort(a) + " " + a.slice(0, 4) + " – " + mShort(b) + " " + b.slice(0, 4);
  }
  function ovLabel(v, money) {
    if (v == null || !isFinite(v)) return "";
    const a = Math.abs(v), sg = v < 0 ? "−" : "";
    if (money) return sg + (a >= 999500 ? (a / 1e6).toFixed(1) + "M" : Math.round(a / 1000) + "k");
    return sg + (a >= 9950 ? Math.round(a / 1000) + "k" : a >= 1000 ? (a / 1000).toFixed(1) + "k" : String(Math.round(a)));
  }
  /* ZP-25 (3 Dec 2026), his words: "wherever there are small numbers - like for sales person from 8 to 9 ets show +1 so
     they can easily figure it out. for big numbers, like 75K to 80K - show percentage increase" */
  function opChg(v, prev, mode) {
    if (v == null || prev == null || !isFinite(v) || !isFinite(prev)) return null;
    if (mode === "abs") { const d = Math.round(v - prev); return d ? { t: (d > 0 ? "+" : "−") + Math.abs(d), up: d > 0 } : null; }
    if (prev <= 0) return null;
    const p = Math.round((v / prev - 1) * 100);
    return p ? { t: (p > 0 ? "+" : "−") + Math.abs(p) + "%", up: p > 0 } : null;
  }
  const opChgHtml = (v, prev, mode) => { const c = opChg(v, prev, mode); return c ? ' <span class="asp-chg ' + (c.up ? "asp-chg-up" : "asp-chg-dn") + '">' + c.t + "</span>" : ""; };
  /* 3 Dec 2026, his words: "i want to highlight kolbaia part here. its from feb 1 mar 1 apr 1": the plan's crews that
     Kolbaia brings himself (his branch's crews over what it has today; he hires them, the plan finds their jobs), within
     the bases picked */
  function opKolNew(m) {
    const ms = opPlanMonths(), sel = opSel();
    if (!ms.includes(m)) return 0;
    const bs = opBases().filter(b => b.branch === "Kolbaia" && (!sel || sel.includes(b.key)));
    return Math.max(0, Math.round(bs.reduce((t, b) => t + (opCrewsBase(m, b.key).v || 0) - (num(opBaseRow(ms[0], b.key)["Crews Now"]) || 0), 0) * 10) / 10);
  }
  function ovBars(rows, k, money, need, label, mode) {
    const slot = 48, bw = 26, W = rows.length * slot, top = 30, ch = 64, H = top + ch + 34;
    const vals = rows.map(r => r[k]);
    const idleOf = r => (k === "Crews" && r.Kind === "actual" ? num(r["Crews Idle"]) || 0 : 0);     // ZP-23: idle crews on top
    const kolOf = r => (k === "Crews" && r.Kind === "plan" ? opKolNew(r.Month) : 0);                 // Kolbaia's own, inside the bar
    const mx = Math.max(1, ...vals.map((v, i) => Math.abs(v || 0) + idleOf(rows[i])), ...(need ? rows.map(r => r["Jobs Need"] || 0) : [0]));
    const first = rows.findIndex(r => r.Kind === "plan");
    const idleRow = rows.some(r => idleOf(r) > 0 || kolOf(r) > 0) ? 14 : 0;                   // an "N idle" / "N Kolbaia" line under the months
    let s = '<svg class="asp-ov-svg" viewBox="0 0 ' + W + " " + (H + idleRow) + '" role="img" aria-label="' + esc(label) + ' by month: actual, then the plan">';
    if (first > 0) s += '<line class="asp-ov-now" x1="' + first * slot + '" x2="' + first * slot + '" y1="2" y2="' + (top + ch) + '"/>';
    rows.forEach((r, i) => {
      const v = r[k], x = i * slot + (slot - bw) / 2, neg = v != null && v < 0;
      const h = v == null ? 0 : neg ? 2 : Math.max(1, v / mx * ch), y = top + ch - h;
      const tip = mLong(r.Month) + (r.Kind === "plan" ? " (plan)" : "") + ": " + (v == null ? "—" : (money ? "$" : "") + Math.round(v).toLocaleString("en-US"))
        + (need && r["Jobs Need"] != null ? " of " + int0(r["Jobs Need"]) + " needed" : "");
      if (v != null) s += '<rect class="' + (neg ? "asp-ov-neg" : r.Kind === "plan" ? "asp-ov-p" : "asp-ov-a") + '" x="' + x + '" y="' + y + '" width="' + bw + '" height="' + h + '" rx="3"><title>' + esc(tip) + "</title></rect>";
      const kol = v != null && !neg ? Math.min(kolOf(r), v) : 0;
      if (kol) s += '<rect class="asp-ov-kol" x="' + x + '" y="' + y + '" width="' + bw + '" height="' + (kol / mx * ch) + '" rx="3"><title>'
        + esc(mLong(r.Month) + " (plan): " + Math.round(v) + " crews, " + n1(kol) + " of them Kolbaia's own (he hires them; the plan finds their jobs)") + "</title></rect>";
      const idl = idleOf(r), ih = idl ? idl / mx * ch : 0;
      if (idl) s += '<rect class="asp-ov-idle" x="' + (x + 0.5) + '" y="' + (y - ih) + '" width="' + (bw - 1) + '" height="' + ih + '" rx="3"><title>'
        + esc(mLong(r.Month) + ": " + idl + " idle (under 4 days, still with us), on top of " + Math.round(v) + " working") + "</title></rect>";
      if (need && r["Jobs Need"] != null) { const ny = top + ch - r["Jobs Need"] / mx * ch; s += '<line class="asp-ov-need" x1="' + (x - 4) + '" x2="' + (x + bw + 4) + '" y1="' + ny + '" y2="' + ny + '"><title>' + esc(tip) + "</title></line>"; }
      const nyl = need && r["Jobs Need"] != null ? top + ch - r["Jobs Need"] / mx * ch : null;      // a needed mark just above the bar: the number goes over it
      const ly = (nyl != null && nyl <= y && nyl > y - 18 ? nyl : y - ih) - 5;
      s += '<text class="asp-ov-v" x="' + (x + bw / 2) + '" y="' + ly + '" text-anchor="middle">' + ovLabel(v, money) + "</text>";
      const c = mode && i ? opChg(v, rows[i - 1][k], mode) : null;
      if (c) s += '<text class="asp-ov-c ' + (c.up ? "asp-ov-cu" : "asp-ov-cd") + '" x="' + (x + bw / 2) + '" y="' + (ly - 11) + '" text-anchor="middle">' + c.t + "</text>";
      s += '<text class="asp-ov-m" x="' + (x + bw / 2) + '" y="' + (top + ch + 15) + '" text-anchor="middle">' + esc(mShort(r.Month)) + "</text>";
      if (!i || r.Month.slice(5) === "01") s += '<text class="asp-ov-m" x="' + (x + bw / 2) + '" y="' + (top + ch + 30) + '" text-anchor="middle">' + r.Month.slice(0, 4) + "</text>";
      if (idl) s += '<text class="asp-ov-m asp-ov-idn" x="' + (x + bw / 2) + '" y="' + (top + ch + 44) + '" text-anchor="middle">' + idl + " idle</text>";
      if (kol) s += '<text class="asp-ov-m asp-ov-kbt" x="' + (x + bw / 2) + '" y="' + (top + ch + 44) + '" text-anchor="middle">' + n1(kol) + " Kolb.</text>";
    });
    return s + "</svg>";
  }
  /* ZP-27 (3 Dec 2026), his words: "for the qualified leads - in the same view i need to see it in SMALL MULTIPLES splitting
     the qualified leads into 4 buckets by estimate ... followed by booking rates we have in those buckets and finally the jobs
     that we have in those buckets - which connects to total jobs". Redrawn the same day after his "looks awful and
     invinsible": a row per measure (qualified leads, booking rate, jobs) and a column per estimate group, every chart in a
     row on one scale so the groups compare by height; the headline number above each chart, taller bars, the plan's bars
     visible, a month axis, the value on hover. */
  const OV_EST = ["0–800", "800–1,500", "1,500–3,000", "3,000+", "No estimate"];
  const OV_EST_SAY = { "0–800": "$0–800", "800–1,500": "$800–1,500", "1,500–3,000": "$1,500–3,000", "3,000+": "$3,000+", "No estimate": "No estimate" };
  /* 3 Dec 2026, his words: "Qualified leads by estimate confuse me a little - i want to have period selector there or
     something so i can dive into the details ... also, no estimate has boking rate for more then 3,000 $ estimate? unreal".
     One period at a time (the last 3 or 6 months, 2026 so far, the plan, or one month): each group's leads, how many
     booked and the jobs they became. A lead sits in a group once a salesperson gave it a quote in that range; a lead with
     no quote never books, so "No quote given" shows its leads and no booking rate. Every base together: the estimate is
     the company's. */
  const OV_EST_PER = [["3", "Last 3 booked-out months"], ["6", "Last 6 months"], ["ytd", "2026 so far"], ["plan", "The plan"]];
  function estMonths() {
    const all = ovRowsOf("All"), act = all.filter(r => r.Kind === "actual").map(r => r.Month), plan = all.filter(r => r.Kind === "plan").map(r => r.Month);
    const p = S.estPer || "3";
    if (p.startsWith("m:")) return [p.slice(2)].filter(m => act.includes(m) || plan.includes(m));
    if (p === "6") return act.slice(-6);
    if (p === "ytd") return act.filter(m => m.startsWith("2026"));
    if (p === "plan") return plan;
    // the default: the last 3 months whose leads have finished booking (the last two still are: Fable, 3 Dec 2026)
    return act.slice(-5, -2).length ? act.slice(-5, -2) : act.slice(-3);
  }
  function estHtml() {
    const kind = {};
    ovRowsOf("All").forEach(r => { kind[r.Month] = r.Kind; });
    const by = {};
    S.op.over.filter(r => r.Pool === "All" && String(r.Platform || "").startsWith("Estimate ")).forEach(r => { by[r.Platform.slice(9) + "|" + r.Month] = r; });
    if (!Object.keys(by).length) return "";
    const allMs = Object.keys(kind).sort(), ms = estMonths();
    const per = S.estPer || "3";
    const one = per.startsWith("m:") ? per.slice(2) : null, oi = one ? allMs.indexOf(one) : -1;
    const lastAct = allMs.filter(m => kind[m] === "actual").pop() || allMs[0];
    const pills = '<div class="asp-ov-pills" role="group" aria-label="Period">' + OV_EST_PER.map(([k, t]) => '<button type="button" class="asp-ov-pill' + (per === k ? " on" : "")
      + '" data-estp="' + k + '">' + esc(t) + "</button>").join("")
      + '<button type="button" class="asp-ov-pill' + (one ? " on" : "") + '" data-estp="m:' + (one || lastAct) + '">One month</button>'
      + (one ? '<button type="button" class="asp-btn" data-estp="m:' + (allMs[oi - 1] || one) + '"' + (oi > 0 ? "" : " disabled") + ' aria-label="The month before">‹</button>'
        + '<b class="asp-est-one">' + esc(mLong(one)) + (kind[one] === "plan" ? " (plan)" : "") + "</b>"
        + '<button type="button" class="asp-btn" data-estp="m:' + (allMs[oi + 1] || one) + '"' + (oi >= 0 && oi < allMs.length - 1 ? "" : " disabled") + ' aria-label="The month after">›</button>' : "")
      + "</div>";
    if (!ms.length) return '<div class="asp-est"><div class="asp-est-top"><div class="asp-est-t">Leads by estimate</div></div>' + pills + '<p class="asp-est-h">No months in this period yet.</p></div>';
    const val = (b, m, k) => { const r = by[b + "|" + m]; if (!r) return null; if (k === "rate") return num(r.Leads) ? num(r.Booked) / num(r.Leads) : null; return num(r[k]); };
    const sum = (b, k) => ms.reduce((t, m) => t + (val(b, m, k) || 0), 0);
    const rateOf = b => { const q = sum(b, "Leads"); return q ? sum(b, "Booked") / q : null; };
    const pct = v => (v == null ? "—" : Math.round(v * 100) + "%");
    const tj = OV_EST.reduce((t, b) => t + sum(b, "Jobs"), 0), tq = OV_EST.reduce((t, b) => t + sum(b, "Leads"), 0);
    const plan = ms.every(m => kind[m] === "plan"), mixed = !plan && ms.some(m => kind[m] === "plan");
    const f = ms.findIndex(m => kind[m] === "plan"), slot = 10, bw = 7, W = ms.length * slot, H = 80;
    const axis = '<div class="asp-est-ax"><span style="left:0">' + esc(mShort(ms[0]) + " ’" + ms[0].slice(2, 4)) + "</span>"
      + (ms.length > 1 ? '<span style="right:0">' + esc(mShort(ms[ms.length - 1]) + " ’" + ms[ms.length - 1].slice(2, 4)) + "</span>" : "") + "</div>";
    const chart = (b, k, mx) => {
      if (ms.length < 2) return "";                     // one month: the number above says it all
      let s = '<svg class="asp-est-svg" viewBox="0 0 ' + W + " " + H + '" preserveAspectRatio="none" role="img" aria-label="'
        + esc(OV_EST_SAY[b] + ", " + (k === "rate" ? "booking rate" : k === "Leads" ? "leads" : "jobs") + ", by month") + '">';
      if (f > 0) s += '<line class="asp-est-now" x1="' + f * slot + '" x2="' + f * slot + '" y1="0" y2="' + H + '"/>';
      ms.forEach((m, i) => {
        const v = val(b, m, k), pl = kind[m] === "plan";
        const tip = mLong(m) + (pl ? " (plan)" : "") + ": " + (v == null ? "—" : k === "rate" ? Math.round(v * 100) + "%" : Math.round(v).toLocaleString("en-US"));
        if (v != null && v > 0) {
          const h = Math.max(1.5, v / mx * (H - 2));
          s += '<rect class="' + (pl ? "asp-est-p" : "asp-est-a") + '" x="' + (i * slot + (slot - bw) / 2) + '" y="' + (H - h) + '" width="' + bw + '" height="' + h + '"/>';
        }
        s += '<rect class="asp-est-hit" x="' + i * slot + '" y="0" width="' + slot + '" height="' + H + '"><title>' + esc(tip) + "</title></rect>";
      });
      return s + '<line class="asp-est-base" x1="0" x2="' + W + '" y1="' + H + '" y2="' + H + '"/></svg>' + axis;
    };
    const ROWS = [
      { k: "Leads", t: "Leads", sub: "qualified, by the month the lead came in",
        top: b => "<b>" + int0(sum(b, "Leads")) + "</b><span>" + (tq ? Math.round(sum(b, "Leads") / tq * 100) + "% of all" : "") + "</span>" },
      { k: "rate", t: "Booking rate", sub: "booked ÷ leads, by the lead's month",
        top: b => (b === "No estimate" ? "<b>0</b><span>booked</span>" : "<b>" + pct(rateOf(b)) + "</b><span>" + int0(sum(b, "Booked")) + " booked</span>") },
      { k: "Jobs", t: "Jobs", sub: "by the month of the move; the five add up to all jobs",
        top: b => "<b>" + int0(sum(b, "Jobs")) + "</b><span>" + (b === "No estimate" ? "jobs with no lead or quote on record"
          : tj ? Math.round(sum(b, "Jobs") / tj * 100) + "% of all" : "") + "</span>" },
    ];
    const mxOf = k => Math.max(k === "rate" ? 0.01 : 1, ...OV_EST.flatMap(b => ms.map(m => val(b, m, k) || 0)));
    const head = '<div></div>' + OV_EST.map(b => '<div class="asp-est-ch">' + esc(b === "No estimate" ? "No quote given" : OV_EST_SAY[b])
      + "<small>" + (b === "No estimate" ? "no quote, or no lead" : "quote") + "</small></div>").join("");
    const body = ROWS.map(o => {
      const mx = mxOf(o.k);
      return '<div class="asp-est-rl">' + esc(o.t) + "<small>" + esc(o.sub) + "</small></div>"
        + OV_EST.map(b => '<div class="asp-est-c"><div class="asp-est-n">' + o.top(b) + "</div>"
          + (o.k === "rate" && b === "No estimate" ? '<div class="asp-est-none">These leads never book: there is no quote to say yes to.</div>' : chart(b, o.k, mx)) + "</div>").join("");
    }).join("");
    const span = ms.length === 1 ? mLong(ms[0]) : mShort(ms[0]) + " " + ms[0].slice(0, 4) + " – " + mShort(ms[ms.length - 1]) + " " + ms[ms.length - 1].slice(0, 4);
    return '<div class="asp-est"><div class="asp-est-top"><div class="asp-est-t">Leads by estimate · ' + esc(span) + (plan ? " (plan)" : mixed ? " (done and planned)" : "") + "</div>"
      + '<div class="asp-ov-keys"><span><i class="asp-ov-ka"></i>Actual</span><span><i class="asp-ov-kp"></i>Plan</span></div></div>' + pills
      + '<p class="asp-est-h">A lead sits in a group once a salesperson gave it a quote in that range. A lead with no quote never books, so it has no '
      + "booking rate: the step that matters there is getting the quote out. Its jobs are moves whose lead or quote isn't on record (a repeat customer, a job "
      + "entered by hand), not bookings from those leads. The last two months' leads are still booking, so their rate reads low; the default period ends before them. "
      + "Read 2026 with care: since the autumn, salespeople close cold leads as Dead or Archive instead of letting them expire, so fewer "
      + "leads count as qualified than a year before. Every base together: the estimate is the company's.</p>"
      + '<div class="asp-scroll"><div class="asp-est-g">' + head + body + "</div></div></div>";
  }
  function ovSummary(o, rows) {
    const A = rows.filter(r => r.Kind === "actual"), P = rows.filter(r => r.Kind === "plan");
    const W = P.filter(r => r.Month < OP_SEASON_FROM), Se = P.filter(r => r.Month >= OP_SEASON_FROM);
    const tot = (rs, k) => rs.reduce((t, r) => t + (r[k] || 0), 0), k = o.k;
    const span = rs => ovSpan(rs.map(r => r.Month));
    const val = v => (o.money ? bigK(v) : int0(v));
    const out = [];
    if (o.stock) {
      if (A.length) out.push(span(A) + ": " + n1(tot(A, k) / A.length) + " on average, " + int0(A[A.length - 1][k]) + " in " + mShort(A[A.length - 1].Month));
      if (k === "Crews" && A.some(r => r["Crews Idle"] != null)) {
        const li = num(A[A.length - 1]["Crews Idle"]) || 0;
        out.push("dashed: idle crews, foremen still with us who got under 4 days (" + int0(li) + " in " + mShort(A[A.length - 1].Month) + ", " + n1(tot(A, "Crews Idle") / A.length) + " a month)");
      }
      if (k === "Crews" && P.length) {               // Kolbaia's own new crews: when each comes
        const steps = P.map((r, i) => [r.Month, opKolNew(r.Month) - (i ? opKolNew(P[i - 1].Month) : 0)]).filter(x => x[1] > 0.01);
        if (steps.length) out.push("orange: Kolbaia's own crews, " + steps.map(([m, d]) => "+" + n1(d) + " " + mShort(m)).join(", ") + " (he hires them; the plan finds their jobs)");
      }
      if (P.length) out.push("plan " + int0(P[0][k]) + " → " + int0(Math.max(...P.map(r => r[k] || 0))));
      return out.join(" · ");
    }
    if (A.length) out.push(span(A) + ": " + val(tot(A, k)));
    const e = o.money && A.find(r => r["Ads Est"] === 1);
    if (e) { const [y, mm] = e.Month.split("-").map(Number), pm = mm === 1 ? (y - 1) + "-12" : y + "-" + String(mm - 1).padStart(2, "0");
      out.push(mShort(e.Month) + " counts " + mShort(pm) + "'s money for invoices not in yet"); }
    if (W.length) {
      let w = "plan " + span(W) + ": " + val(tot(W, k));
      if (o.need) { const cr = tot(W, "Crews"); w += " of " + int0(tot(W, "Jobs Need")) + " needed" + (cr ? ", ~" + n1(tot(W, k) / cr) + " a crew" : ""); }
      out.push(w);
    }
    if (Se.length) {
      let v = span(Se) + ": " + val(tot(Se, k));
      if (o.need) { const cr = tot(Se, "Crews"); v += " of " + int0(tot(Se, "Jobs Need")) + (cr ? ", ~" + n1(tot(Se, k) / cr) + " a crew" : ""); }
      out.push(v);
    }
    // 3 Dec 2026 (Fable's review): how many of the plan's jobs rest on money no source has spent before
    if (o.need && P.length && !opSel()) {
      const un = rs => rs.reduce((t, r) => t + (num(opRow(r.Month, "All")["Jobs Unproven"]) || 0), 0);
      const a = un(W), b = un(Se);
      if (a + b >= 1) out.push("of these, about " + int0(a) + (Se.length ? " (Dec–Apr) and " + int0(b) + " (May–Sep)" : "")
        + " rest on money past what a source has shown (twice its best month; Google Local: today's money): unproven until marketing sees it work");
    }
    return out.join(" · ");
  }
  function ovPlatforms() {
    const pr = S.op.over.filter(r => r.Pool === "All" && r.Platform);
    if (!pr.length) return "";
    const months = [...new Set(ovRowsOf("All").map(r => r.Month))];
    const kind = {}; ovRowsOf("All").forEach(r => { kind[r.Month] = r.Kind; });
    const keys = OV_PLAT.concat(["Other"]), val = {};
    pr.forEach(r => { const key = OV_PLAT.includes(r.Platform) ? r.Platform : "Other"; val[r.Month + "|" + key] = (val[r.Month + "|" + key] || 0) + (r.Ads || 0); });
    const tot = months.map(m => keys.reduce((t, key) => t + (val[m + "|" + key] || 0), 0));
    const slot = 48, bw = 26, W = months.length * slot, top = 20, ch = 120, H = top + ch + 34, mx = Math.max(1, ...tot);
    const first = months.findIndex(m => kind[m] === "plan");
    let s = '<svg class="asp-ov-svg" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Marketing money by platform by month: actual, then the plan">';
    if (first > 0) s += '<line class="asp-ov-now" x1="' + first * slot + '" x2="' + first * slot + '" y1="2" y2="' + (top + ch) + '"/>';
    months.forEach((m, i) => {
      const x = i * slot + (slot - bw) / 2;
      let y = top + ch;
      keys.forEach((key, j) => {
        const v = val[m + "|" + key] || 0, h = v / mx * ch;
        if (h <= 0) return;
        y -= h;
        s += '<rect x="' + x + '" y="' + y + '" width="' + bw + '" height="' + Math.max(0, h - 1) + '" fill="' + OV_COL[j] + '"' + (kind[m] === "plan" ? ' fill-opacity=".55"' : "")
          + "><title>" + esc(mLong(m) + (kind[m] === "plan" ? " (plan)" : "") + ": " + platName(key) + " $" + Math.round(v).toLocaleString("en-US")) + "</title></rect>";
      });
      s += '<text class="asp-ov-v" x="' + (x + bw / 2) + '" y="' + (y - 5) + '" text-anchor="middle">' + ovLabel(tot[i], true) + "</text>";
      s += '<text class="asp-ov-m" x="' + (x + bw / 2) + '" y="' + (top + ch + 15) + '" text-anchor="middle">' + esc(mShort(m)) + "</text>";
      if (!i || m.slice(5) === "01") s += '<text class="asp-ov-m" x="' + (x + bw / 2) + '" y="' + (top + ch + 30) + '" text-anchor="middle">' + m.slice(0, 4) + "</text>";
    });
    const key = keys.map((k2, j) => (months.some(m => (val[m + "|" + k2] || 0) > 0) ? '<span><i style="background:' + OV_COL[j] + '"></i>' + esc(platName(k2)) + "</span>" : "")).join("");
    return '<section class="asp-ov-row"><div class="asp-ov-h"><b>Marketing money by platform</b><span>actual, then the plan; the last month can be short until every invoice is in</span></div>'
      + '<div class="asp-ov-keys">' + key + "</div>" + s + "</svg></section>";
  }
  function overviewHtml() {
    if (!S.op.over.length) return '<div class="asp-ov"><p class="asp-lead">The month-by-month overview arrives with the next hourly update.</p></div>';
    const sel = opSel(), rows = sel ? opBaseSum(sel) : ovRowsOf("All");
    const A = rows.filter(r => r.Kind === "actual"), P = rows.filter(r => r.Kind === "plan");
    const keys = '<div class="asp-ov-keys">' + (A.length ? '<span><i class="asp-ov-ka"></i>Actual, ' + esc(ovSpan(A.map(r => r.Month))) + "</span>" : "")
      + (P.length ? '<span><i class="asp-ov-kp"></i>Plan, ' + esc(mLong(P[0].Month)) + " – " + esc(mLong(P[P.length - 1].Month)) + "</span>" : "")
      + '<span><i class="asp-ov-kn"></i>Jobs your crews need</span>'
      + (opKolNew(OP_SEASON_FROM) > 0 ? '<span><i class="asp-ov-kk"></i>Kolbaia\'s own crews (he hires them; the plan finds their jobs)</span>' : "") + "</div>";
    const body = OV_ROWS.filter(o => !sel || (o.k !== "Sales" && !o.q)).map(o => '<section class="asp-ov-row"><div class="asp-ov-h"><b>' + esc(o.t) + "</b><span>" + esc(ovSummary(o, rows)) + "</span></div>"
      + ovBars(rows, o.k, o.money, o.need, o.t, o.stock ? "abs" : "pct") + "</section>").join("");
    const who = sel ? listAnd(opBases().filter(b => sel.includes(b.key)).map(b => b.name)) : "";
    return '<div class="asp-ov"><h2 class="asp-h2">2026 and the plan, month by month' + (sel ? ": " + esc(who) : "") + "</h2>" + keys + body
      + (sel ? '<p class="asp-lead asp-pl-note">The salespeople serve every base: pick All bases to see them. A base\'s money and profit are the '
        + "company's, shared out by its jobs; its 2026 numbers split each area's by where its jobs were.</p>" : "") + "</div>";
  }
  /* ---------------------------------------------------------------- the bases (3 Dec 2026)
     His words: "i need this plan for each base separatly, including when to hire in which base not in combined states.
     i need filters therefore for each base too, and it should be multi select. i need some map highlights for
     marketing to show where to promote - not on zip level here (just download zip code list button) but highlighted on
     map"; "Yes, build it" on the drawing. mart_opplan_base (Month x Base, actual then plan) and mart_opplan_zip (the tier
     1-2 zips and their base). The overview, the hiring table and the map follow the bases picked; the department plan
     stays every base together. */
  const OP_BRANCH_SAY = { Main: "Main branch", Kolbaia: "Kolbaia branch" };
  const OP_PUSH_COL = { push: "#1D9E75", keep: "#EF9F27", hold: "#888780" };
  const OP_PUSH_SAY = { push: "Push", keep: "Keep", hold: "Hold" };
  function opBases() {
    const seen = new Map();
    ((S.op && S.op.base) || []).forEach(r => { if (!seen.has(r.Base)) seen.set(r.Base, { key: r.Base, name: r.Name || r.Base, branch: r.Branch, pool: r.Pool, lat: num(r.Lat), lon: num(r.Lon) }); });
    return [...seen.values()];
  }
  const opBaseRow = (m, b) => ((S.op && S.op.baseBy) || {})[m + "|" + b] || {};
  function opSel() {
    const all = opBases().map(b => b.key), s = (S.bases || []).filter(k => all.includes(k));
    return s.length && s.length < all.length ? s : null;
  }
  const opPlanMonths = () => OP_MONTHS.filter(m => ((S.op && S.op.base) || []).some(r => r.Month === m && r.Kind === "plan"));
  function basePickHtml() {
    const bs = opBases();
    if (!bs.length) return "";
    const sel = opSel();
    const branch = b => { const ks = bs.filter(x => x.branch === b).map(x => x.key); return !!sel && sel.length === ks.length && ks.every(k => sel.includes(k)); };
    const chip = (label, on, attr) => '<button type="button" class="asp-ov-pill' + (on ? " on" : "") + '" ' + attr + ">" + esc(label) + "</button>";
    return '<div class="asp-bp"><span class="asp-bp-h">Bases</span><div class="asp-ov-pills" role="group" aria-label="Bases">' + chip("All bases", !sel, 'data-bp="*"')
      + ["Main", "Kolbaia"].map(b => chip(OP_BRANCH_SAY[b], branch(b), 'data-bp="branch:' + b + '"')).join("")
      + '<span class="asp-bp-or">or pick any</span>' + bs.map(b => chip(b.name, !!sel && sel.includes(b.key), 'data-bp="' + esc(b.key) + '"')).join("")
      + "</div></div>";
  }
  function bindBases(host) {
    host.querySelectorAll("[data-bp]").forEach(btn => btn.onclick = () => {
      const a = btn.getAttribute("data-bp"), all = opBases().map(b => b.key), sel = opSel();
      if (a === "*") S.bases = null;
      else if (a.startsWith("branch:")) S.bases = opBases().filter(b => b.branch === a.slice(7)).map(b => b.key);
      else {
        const cur = sel ? sel.slice() : [], i = cur.indexOf(a);
        if (i >= 0) cur.splice(i, 1); else cur.push(a);
        S.bases = cur.length && cur.length < all.length ? cur : null;
      }
      const y = window.scrollY; paint(host); window.scrollTo(0, y);
    });
  }
  /* the overview's rows for the picked bases: their crews, leads, jobs, needs, money and profit added up */
  function opBaseSum(sel) {
    const by = {};
    (S.op.base || []).filter(r => sel.includes(r.Base)).forEach(r => {
      const x = by[r.Month] = by[r.Month] || { Month: r.Month, Kind: r.Kind, Crews: null, Leads: null, Jobs: null, "Jobs Need": null, Ads: null, Profit: null, Sales: null };
      ["Crews", "Leads", "Jobs", "Jobs Need", "Ads", "Profit"].forEach(k => { const v = num(r[k]); if (v != null) x[k] = (x[k] || 0) + v; });
    });
    return Object.values(by).sort((a, b) => (a.Month < b.Month ? -1 : 1));
  }
  function opCrewsBase(m, b) {
    // 3 Dec 2026: a typed number holds from its month on, so an untyped month shows the plan's own crews (the last typed
    // number plus the new crews since), not the default's
    const t = opTyped("crews", m, b), r = opBaseRow(m, b), plan = num(r.Crews);
    const def = num(r["Crews Typed"]) || plan == null ? opDef(r, "Crews") : plan, v = t != null ? t : def;
    return { v, def, typed: t != null, wait: opReady() && plan != null && v !== plan };
  }
  /* crews and hiring by base: today, each month with the new crews it brings, and the Season 2027 plan */
  /* WHERE THE BOOKINGS COME FROM (3 Dec 2026), his words: "do we have organic vs paid marketing splits? so i can see better
     like what are the leads increase, since the organic is something i can assume, no? i mean returned and referrals are
     free jobs from marketings standpoint". Each plan month's bookings by where they come from, last year's same month
     under each in grey: free (assumed), Google (mostly organic), paid at money its source has shown, and paid past it
     (the plan's bet: each doubling costs more a lead). */
  function splitHtml() {
    const ms = opPlanMonths();
    if (!ms.length || opSel() || !ms.some(m => opRow(m, "All")["Paid Tested Bk"] != null)) return "";
    const r = m => opRow(m, "All"), n = (m, k) => num(r(m)[k]);
    const ly = t => '<div class="asp-ly">' + t + "</div>";
    const cell = (main, last, cls) => '<td class="num' + (cls ? " " + cls : "") + '">' + main + (last != null ? ly(last) : "") + "</td>";
    const bk = v => (v == null ? "—" : "<b>" + int0(v) + "</b>");
    const bm = (b, s) => (b == null ? "—" : "<b>" + int0(b) + "</b> <small>" + kk(s) + "</small>");
    const tot = m => (n(m, "No Budget") || 0) + (n(m, "Google Bk") || 0) + (n(m, "Paid Tested Bk") || 0) + (n(m, "Paid Untested Bk") || 0);
    const totLy = m => (n(m, "Free LY") || 0) + (n(m, "Google LY") || 0) + (n(m, "Paid LY") || 0);
    const row = (label, f) => "<tr><th>" + label + "</th>" + ms.map(f).join("") + "</tr>";
    const body = row("Free <small>returned, referrals, AI, website</small>", m => cell(bk(n(m, "No Budget")), "LY " + int0(n(m, "Free LY"))))
      + row("Google <small>search money; mostly organic</small>", m => cell(bm(n(m, "Google Bk"), n(m, "Google $")), "LY " + int0(n(m, "Google LY")) + " · " + kk(n(m, "Google LY $"))))
      + row("Paid, at tested money <small>what each source has done</small>", m => cell(bm(n(m, "Paid Tested Bk"), n(m, "Paid Tested $")), "LY " + int0(n(m, "Paid LY")) + " · " + kk(n(m, "Paid LY $"))))
      + row("Paid, past tested money <small>the bet: dearer each doubling</small>", m => { const b = n(m, "Paid Untested Bk") || 0;
          return cell(b >= 0.5 ? bm(b, n(m, "Paid Untested $")) : "—", null, b >= 0.5 ? "asp-bet" : ""); })
      + '<tr class="asp-sv-t"><th>All bookings</th>' + ms.map(m => cell(bk(tot(m)), "LY " + int0(totLy(m)))).join("") + "</tr>"
      + row("Jobs <small>and what the crews need</small>", m => cell(bk(n(m, "Jobs Levers")) + ' <small>of ' + int0(n(m, "Jobs Need")) + "</small>", "LY " + int0(n(m, "Jobs LY"))));
    return '<h2 class="asp-h2">Where the bookings come from</h2>'
      + '<p class="asp-lead">Each month\'s bookings by where they come from, with last year\'s same month in grey. <b>Free</b> (returned customers, '
      + "referrals, AI, the website) is last year's month plus this year's growth: what we can count on. <b>Google</b>'s bookings follow the season, "
      + "not its money (its leads are mostly organic). <b>Paid at tested money</b> is what each source has done before, up to twice its best month (Google Local: today's money). "
      + "<b>Past it</b> is money no source has spent: each doubling costs more a lead, so these bookings are the plan's bet until marketing sees "
      + "them come. Google Local has never spent more than about $19.6k a month and its price rose this autumn at that money ($50 a lead "
      + "all last winter, $90 in November). While the crews are short GigAI still pushes it, up to 3× today's money in the winter and 5× in the season, "
      + "until one more job costs what the move brings in: each step buys a dearer lead, and the crews being short is worth it. "
      + "The $78 / $104 price rule only sets the \"before the push\" line of How we close the gap. Bookings count in the month they are made; "
      + "their moves land over that month and the next two, so the jobs trail the bookings.</p>"
      + '<div class="asp-card"><div class="asp-scroll"><table class="asp-t asp-split"><thead><tr><th></th>'
      + ms.map(m => '<th class="num">' + esc(mShort(m)) + "</th>").join("") + "</tr></thead><tbody>" + body + "</tbody></table></div></div>";
  }
  function hireHtml() {
    const bs = opBases(), ms = opPlanMonths();
    if (!bs.length || !ms.length) return "";
    const sel = opSel(), show = bs.filter(b => !sel || sel.includes(b.key));
    const sc = m => (m >= OP_SEASON_FROM ? " asp-dp-s" : "");
    const now = b => num(opBaseRow(ms[0], b.key)["Crews Now"]) || 0;
    const head = '<tr><th>Base</th><th class="num">Today</th>' + ms.map(m => '<th class="num' + sc(m) + '">' + esc(mShort(m)) + "</th>").join("") + '<th class="num">Season plan</th></tr>';
    const line = b => "<tr><td>" + esc(b.name) + '</td><td class="num">' + int0(now(b)) + "</td>" + ms.map(m => {
      const h = num(opBaseRow(m, b.key).Hires) || 0, c = opCrewsBase(m, b.key);
      return '<td class="num' + sc(m) + '">' + (c.typed ? "<b>" + n1(c.v) + "</b>" : n1(c.v)) + (h >= 0.5 ? '<span class="asp-hire">+' + int0(h) + "</span>" : "") + "</td>";
    }).join("") + '<td class="num">' + seasonCell(b) + "</td></tr>";
    // a season base the plan doesn't budget (Montgomery Co., 3 Dec 2026): its area stays with the nearest base with crews
    function seasonCell(b) {
      const last = ms[ms.length - 1], sp = num(opBaseRow(last, b.key)["Season Crews"]) || 0, c = opCrewsBase(last, b.key).v || 0;
      return int0(sp) + (sp > c + 0.5 ? ' <small class="asp-muted">not budgeted</small>' : "");
    }
    let body = "";
    ["Main", "Kolbaia"].forEach(br => {
      const mine = show.filter(b => b.branch === br);
      if (!mine.length) return;
      body += '<tr class="asp-sv-g"><td colspan="' + (ms.length + 3) + '">' + (br === "Main" ? "Main branch: HR hires these crews" : "Kolbaia branch: he hires his own") + "</td></tr>"
        + mine.map(line).join("")
        + '<tr class="asp-sv-t"><td><b>' + (br === "Main" ? "HR hires, Main" : "Kolbaia hires") + "</b></td><td></td>" + ms.map((m, i) => {
          const tot = mm => mine.reduce((t, b) => t + (opCrewsBase(mm, b.key).v || 0), 0);
          const h = tot(m) - (i ? tot(ms[i - 1]) : mine.reduce((t, b) => t + now(b), 0));
          return '<td class="num' + sc(m) + '"><b>' + (h >= 0.5 ? "+" + int0(h) : "") + "</b></td>";
        }).join("") + "<td></td></tr>";
    });
    return '<section class="asp-ov-row asp-dp-sec"><div class="asp-ov-h"><b>Crews and hiring by base</b><span>today, each month (+ the new crews it brings) and the Season 2027 plan; '
      + 'HR recruits a month ahead; a new crew goes to the base furthest from its season crews; type a base under "Your numbers"</span></div>'
      + '<div class="asp-dp-wrap"><table class="asp-dp asp-sv-tb"><thead>' + head + "</thead><tbody>" + body + "</tbody></table></div></section>";
  }
  /* where marketing promotes: every zip of the bases picked, shaded by what its base's crews need that month */
  /* ---------------------------------------------------------------- marketing by base and zip (3 Dec 2026)
     His words: "show the maps by zipcode so its more detailed please, also on the downloaded zip i kinda need more
     information regarding marketing ... different platforms - where to push, and how it allows us to push. for example,
     google local allows us to target by specific zip code, yelp select region and etc - for each platform we need proper
     plan on how marketing manager should act. on the map i need more clarity and visually more appealing". Each zip is
     shaded by its base's step that month (push / keep / hold), stronger where it brought more leads, grey where it brought
     leads and never a booking; the playbook is a row per platform for the bases picked; the download carries both. */
  const OP_PLAYS = ["Google Local", "Google", "Yelp", "Angi", "Thumbtack", "Post Card", "Reddit", "Meta", "Move Buddha"];
  const OP_ZIPCOL = { "Google Local": "GL", Google: "Google", Yelp: "Yelp", Angi: "Angi", Thumbtack: "Thumbtack" };
  // how each platform can be aimed (the engine's Target column wins when it has one)
  const OP_TARGET = {
    "Google Local": "By zip code or a radius around the base, with a weekly budget (Local Services settings; check in the account)",
    Google: "Search ads by zip, city, county or radius, with bids raised or lowered by location",
    Yelp: "The ad's target area: cities, zip codes or a radius around the business (check in the account)",
    Angi: "The zip code list on the account, by service",
    Thumbtack: "Zip codes or a travel radius, with a weekly budget",
    "Post Card": "Mail routes or a list of households (big houses) in the zips",
    Reddit: "Country, state or metro area (check in the account)",
    Meta: "Zip codes, cities or a radius around a point",
    "Move Buddha": "Its service area (check in the account)",
  };
  const OP_ACT = { raise: ["Raise", "ok"], test: ["Push", "info"], hold: ["Hold", "mute"], cut: ["Cut", "warn"], stop: ["Stop", "bad"], off: ["Off", "mute"] };
  const OP_ACT_RANK = ["test", "raise", "cut", "stop", "off", "hold"];
  const OP_DEAD_COL = "#B4B2A9";
  function opBaseStep(m, b) {
    const r = opBaseRow(m, b);
    const p = r.Push || (r["Served By"] ? opBaseRow(m, r["Served By"]).Push : null);
    return OP_PUSH_COL[p] ? p : "hold";
  }
  const opZips = sel => opAreaZips().filter(z => !sel || sel.includes(z.Base));
  const opBads = (m, sel) => ((S.op && S.op.bads) || []).filter(x => x.Month === m && (!sel || sel.includes(x.Base)));
  const opIsDead = z => num(z.Dead) === 1;
  // 7 Dec 2026: the zip-by-zip monthly step (opZipAct: push / on / off per zip, platform and month) is gone with his
  // "not push / stop thing on each month": a zip's area is its Target Map tier for the season (opAreaZips below)
  const OP_WINTER = new Set(["2026-12", "2027-01", "2027-02", "2027-03"]);
  const OP_METRO = new Set(["Reddit", "Move Buddha", "Pinterest"]);       // aimed by state or metro area, not by zip
  /* the states where a platform's money stops this month (the plan's state rows: money today, none planned) */
  function opStops(m, plat) {
    S.opStopC = S.opStopC || {};
    const k = m + "|" + plat;
    if (!S.opStopC[k]) S.opStopC[k] = new Set(((S.op && S.op.ads) || []).filter(a => a.Month === m && a.Platform === plat && a.State && a.State !== "All"
      && (num(a["Spend Base"]) || 0) >= 100 && (num(a["Spend Plan"]) || 0) < 1).map(a => String(a.State)));
    return S.opStopC[k];
  }
  /* the four numbers for the bases picked and a month: what the crews need, what their own area brings, the short, and
     the ad money landing there (today → the plan) */
  function opNums(m, sel) {
    const bs = opBases().filter(b => !sel || sel.includes(b.key)), picked = new Set(bs.map(b => b.key));
    const has = k => ((S.op && S.op.base) || []).some(r => r.Kind === "plan" && num(r[k]) != null);
    const withServed = has("Jobs Served"), withShort = has("Short"), withNow = has("Ads Now");
    let need = 0, brings = 0, short = 0, ads = 0, now = 0, crews = 0, leads = 0;
    bs.forEach(b => {
      const r = opBaseRow(m, b.key), c = opCrewsBase(m, b.key).v || 0, by = r["Served By"];
      need += num(r["Jobs Need"]) || 0; crews += c; leads += num(r.Leads) || 0; ads += num(r.Ads) || 0; now += num(r["Ads Now"]) || 0;
      if (!withServed) brings += num(r.Jobs) || 0;
      else if (c > 0 || !by) brings += num(r["Jobs Served"]) != null ? num(r["Jobs Served"]) : num(r.Jobs) || 0;
      else if (!picked.has(by)) brings += num(r.Jobs) || 0;      // a base with no crews: its server isn't picked, so count it here
      if (withShort && c > 0) short += num(r.Short) || 0;
    });
    if (!withShort) short = Math.max(0, need - brings);
    return { need, brings, short, ads, now: withNow ? now : null, crews, leads };
  }
  function numsHtml(items) {
    return '<div class="asp-nums">' + items.map(x => '<div class="asp-num' + (x.bad ? " asp-num-bad" : "") + '"><span>' + esc(x.t) + "</span><b>" + x.v + "</b>"
      + (x.s ? "<small>" + x.s + "</small>" : "") + "</div>").join("") + "</div>";
  }
  function mktNumsHtml(m) {
    const x = opNums(m, opSel());
    return numsHtml([
      { t: "Jobs the crews need", v: int0(x.need), s: n1(x.crews) + " crews" },
      { t: "Their own area brings", v: "~" + int0(x.brings), s: int0(x.leads) + " leads" },
      { t: "Short", v: x.short > 0.5 ? int0(x.short) : "covered", bad: x.short > 0.5, s: x.short > 0.5 && x.need ? Math.round(x.short / x.need * 100) + "% of the need" : "" },
      { t: "Ad money landing there", v: kk(x.ads), s: x.now != null ? "today " + kk(x.now) : "the plan" },
    ]);
  }
  /* 4 Dec 2026, his words: "can we use in the maps tier 1s and tier 2s and stuff instead of push ... once we setup the map - we
     cant really change the maps with dont push this and push that - we have separate accounts in states ... each base has its
     separate account and that account has fixed area ... and that area can be pushed and hold back". So the map shows each
     base's account area by tier, and push / keep / hold is the step of the base's whole account, its budget. */
  /* 7 Dec 2026, his pick of three ("Target Map tiers"), after: "seasonal planning page took care of it and we have tiers and
     that tiers should be in marketing plan not push / stop thing on each month - we can't set it up like that we have to
     follow the setup". So the areas are the TARGET MAP's: Seasonal Planning's MAX plan run without drawing
     (window.AREA_PLAN_HEADLESS, as Area Review reads it), pickup basis, every zip of the market -- the same tier, name and
     colour a zip has on Marketing › Target Map, fixed for the season. Each zip stays with its base's account (the plan's
     own zip list, or for a Tier 1-3 zip it left out, the nearest base of its crew area: src/op_plan.py zip_bases). Push /
     keep / hold is only an account's money (Budgets by account), never its area. */
  const OP_AREAS = ["NJ+NY", "PA+DE+MD", "CT+MA+RI"];
  const opPoolOf = key => ((S.op && S.op.base) || []).find(r => r.Base === key && r.Pool) ? S.op.base.find(r => r.Base === key && r.Pool).Pool : null;
  const OP_TIER_SAY = { 1: "Tier 1 · Core", 2: "Tier 2 · Good", 3: "Tier 3 · Normal", 4: "Tier 4 · Don't target", 0: "Not rated" };
  // the Target Map's own palette (its tierColors, handed back with the headless plan); these only until it arrives
  const OP_TIER_COL = { 1: "#3f6b1a", 2: "#a9c08a", 3: "#E0A21B", 4: "#d43d55", 0: "#8a97a6" };
  const OP_BASE_DOT = "#1f2937";        // a base is a place, not a step: one colour for every base
  /* which tiers each platform is set up on, once for the season (7 Dec 2026, option 1). The MAX plan puts its money on
     Tier 1-3 (Tier 3 at less) and none on Tier 4 (area-plan.js zipPlan); postcards keep the big houses of Tier 1-2; the
     platforms that can't aim by zip take the states or metro areas those zips are in */
  const OP_TIERS_ON = { "Post Card": "the big houses of the Tier 1–2 zips" };
  const opTiersOn = p => OP_TIERS_ON[p] || (OP_METRO.has(p) ? "the states or metro areas of the Tier 1–3 zips (it can't aim by zip)"
    : "the Tier 1–3 zips of each base's account, never Tier 4 (Target Map)");
  const opTierCol = t => { const c = S.maxC || {}; return ({ 1: c.t1, 2: c.t2, 3: c.t3, 4: c.t4, 0: c.grey })[t] || OP_TIER_COL[t]; };
  const opTierOf = z => { const t = num(z.Tier); return t >= 1 && t <= 4 ? Math.round(t) : 0; };
  /* the Target Map's tiers, read once a page load: zip -> { st, tier, lat, lon, city, county }; "wait" while the plan
     runs, false when it could not be read (the map then says so and keeps the plan's own tiers) */
  function opMaxTiers(done) {
    if (S.maxT instanceof Map || S.maxT === false) { done(); return; }
    (S.maxWait = S.maxWait || []).push(done);
    if (S.maxT === "wait") return;
    S.maxT = "wait";
    const finish = rows => {
      const T = new Map();
      (rows || []).forEach(r => { const k = String(r.zip == null ? "" : r.zip).replace(/\D/g, "").padStart(5, "0");
        if (k.length === 5) T.set(k, { st: r.st, tier: num(r.tier), lat: num(r.lat), lon: num(r.lon), city: r.city || "", county: r.county || "" }); });
      S.maxT = T.size ? T : false;
      S.maxC = (rows && rows.colors) || null;
      S.opAZ = null;
      const w = S.maxWait || [];
      S.maxWait = [];
      w.forEach(f => { try { f(); } catch (e) { /* the caller's own */ } });
    };
    if (typeof window.AREA_PLAN_HEADLESS === "function") window.AREA_PLAN_HEADLESS(finish); else finish(null);
  }
  const opMiles = (a, b) => { const r = Math.PI / 180, dLa = (b[0] - a[0]) * r, dLo = (b[1] - a[1]) * r;
    const h = Math.sin(dLa / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLo / 2) ** 2;
    return 7917.6 * Math.asin(Math.sqrt(h)); };
  /* the nearest base of the zip's crew area, as src/op_plan.py zip_bases gives every zip of the plan's own list */
  function opNearestBase(st, lat, lon) {
    const pool = OP_AREAS.find(a => a.split("+").includes(String(st || "")));
    if (!pool || lat == null || lon == null) return null;
    let best = null, d = Infinity;
    opBases().forEach(b => {
      if (b.pool !== pool || b.lat == null || b.lon == null) return;
      const x = opMiles([lat, lon], [b.lat, b.lon]);
      if (x < d) { d = x; best = b.key; }
    });
    return best;
  }
  /* every zip of the accounts' areas with its Target Map tier: the plan's zip list (its Tier 1-2 zips and every zip that
     sent a lead) re-tiered, plus the Target Map's Tier 1-3 zips it left out (no lead in 12 months yet) */
  function opAreaZips() {
    const own = (S.op && S.op.zip) || [], T = S.maxT instanceof Map ? S.maxT : null;
    if (!T) return own;
    if (S.opAZ && S.opAZ.own === own && S.opAZ.T === T) return S.opAZ.list;
    const seen = new Set();
    const list = own.map(z => { const k = String(z.Zip).padStart(5, "0"), t = T.get(k);
      seen.add(k);
      return Object.assign({}, z, { Zip: k, Tier: t && t.tier != null ? t.tier : 0 }); });
    T.forEach((t, k) => {
      if (seen.has(k) || !(t.tier >= 1 && t.tier <= 3)) return;
      const b = opNearestBase(t.st, t.lat, t.lon);
      if (b) list.push({ Zip: k, State: t.st, City: t.city, County: t.county, Base: b, Tier: t.tier, "Leads 12m": 0, "Booked 12m": 0, Dead: 0, Added: 1 });
    });
    S.opAZ = { own, T, list };
    return list;
  }
  function mapHtml(m) {
    const bs = opBases(), sel = opSel();
    if (!bs.length || !((S.op && S.op.zip) || []).length) return "";
    const ready = S.maxT instanceof Map, failed = S.maxT === false, shown = ready || failed;
    const zs = opZips(sel), tally = { 1: 0, 2: 0, 3: 0, 4: 0, 0: 0 };
    zs.forEach(z => { tally[opTierOf(z)]++; });
    const key = t => '<span><i style="background:' + opTierCol(t) + '"></i>' + esc(OP_TIER_SAY[t]) + (shown ? " (" + int0(tally[t]) + ")" : "") + "</span>";
    // one map per crew area (4 Dec 2026, the design review: one map of the whole Northeast showed the zips as specks)
    const inArea = (b, a) => (!sel || sel.includes(b.key)) && opPoolOf(b.key) === a && zs.some(z => z.Base === b.key);
    const areas = OP_AREAS.filter(a => bs.some(b => inArea(b, a)));
    const legend = a => bs.filter(b => inArea(b, a)).map(b => {
      const by = opBaseRow(m, b.key)["Served By"], nm = (bs.find(x => x.key === by) || {}).name;
      return '<span class="asp-map-acc"><i class="asp-map-dot"></i>' + esc(b.name) + (by ? " <small>(crews from " + esc(nm || by) + ")</small>" : "") + "</span>";
    }).join("");
    const boxes = areas.map(a => '<div class="asp-map-cell"><div class="asp-map-h">' + esc(a.replace(/\+/g, " + ")) + '</div><div class="asp-map-steps">' + legend(a) + "</div>"
      + '<div class="asp-map" data-opmap="' + esc(a) + '" data-m="' + m + '"><div class="asp-map-wait">' + (shown ? "Drawing the zip codes…" : "Reading the Target Map tiers…")
      + "</div></div></div>").join("");
    const t13 = tally[1] + tally[2] + tally[3];
    return '<section class="asp-ov-row asp-map-sec"><div class="asp-ov-h"><b>Each base\'s account area · the Target Map tiers</b><span>every zip of the bases picked, '
      + "by the tier it has on Marketing › Target Map (Seasonal Planning's MAX plan, by pickup). The areas are fixed for the season: each account is set up "
      + "once on its base's Tier 1–3 zips, never Tier 4. Each month only the money moves (Budgets by account). One map per crew area; a dot is a base</span></div>"
      + (failed ? '<p class="asp-note">The Target Map tiers could not be read just now, so this map shows the plan\'s own tiers. The season\'s tiers are on Marketing › Target Map.</p>' : "")
      + '<div class="asp-ov-keys">' + key(1) + key(2) + key(3) + key(4) + key(0) + "</div>"
      + '<div class="asp-map-grid" id="opMap" data-m="' + m + '">' + boxes + "</div>"
      + '<div class="asp-map-foot"><button type="button" class="asp-btn" data-zipdl="1"' + (shown ? "" : " disabled") + ">Download the accounts' zip codes"
      + (shown ? " (" + int0(zs.length) + " zips, " + int0(t13) + " in Tier 1–3)" : "") + "</button>"
      + '<span class="asp-faint">One row a zip: Zip, State, Tier and Base account, then its tier\'s name, city, county and 12 months of leads and bookings. '
      + "Set each account up once on its Tier 1–3 rows.</span></div></section>";
  }
  /* Leaflet, as the Area Plan's map loads it: one copy for the whole portal (its tags are found by their src) */
  function opLeaflet(cb) {
    if (window.L && window.L.map) { cb(); return; }
    const css = "assets/vendor/leaflet/leaflet.css", js = "assets/vendor/leaflet/leaflet.js";
    if (![...document.querySelectorAll("link[rel=stylesheet]")].some(l => (l.getAttribute("href") || "") === css)) {
      const lc = document.createElement("link");
      lc.rel = "stylesheet"; lc.href = css;
      document.head.appendChild(lc);
    }
    let sc = [...document.querySelectorAll("script")].find(x => (x.getAttribute("src") || "") === js);
    if (sc) { sc.addEventListener("load", () => cb()); return; }
    sc = document.createElement("script");
    sc.src = js;
    sc.onload = () => cb();
    document.head.appendChild(sc);
  }
  function zipTip(z, m, name) {
    const p = (l, b) => (num(z[l]) == null ? "—" : int0(num(z[l])) + (num(z[b]) != null ? "/" + int0(num(z[b])) : ""));
    const lead = num(z["Leads 12m"]) || 0, bk = num(z["Booked 12m"]);
    const by = opBaseRow(m, z.Base)["Served By"];
    return '<div class="asp-zt"><b>' + esc(z.Zip) + " " + esc(z.City || "") + "</b>, " + esc(z.State || "") + "<br>"
      + esc(OP_TIER_SAY[opTierOf(z)]) + " · " + esc(name[z.Base] || z.Base) + " account" + (by ? " (crews from " + esc(name[by] || by) + ")" : "")
      + (opIsDead(z) ? " · leads, never a booking" : "") + "<br>12 months: "
      + (z.Added ? "no lead yet" : int0(lead) + " leads" + (bk != null ? ", " + int0(bk) + " booked" + (lead ? " (" + Math.round(bk / lead * 100) + "%)" : "") : ""))
      + (num(z["Leads GL"]) != null ? "<br>Leads/booked: Google Local " + p("Leads GL", "Booked GL") + " · Google " + p("Leads Google", "Booked Google") + " · Yelp "
        + p("Leads Yelp", "Booked Yelp") + " · Angi " + p("Leads Angi", "Booked Angi") + " · Thumbtack " + p("Leads Thumbtack", "Booked Thumbtack") : "") + "</div>";
  }
  async function drawMap(box) {
    if (!window.L || !box.isConnected) return;
    const m = box.getAttribute("data-m"), area = box.getAttribute("data-opmap"), sel = opSel(), bs = opBases(), name = {};
    bs.forEach(b => { name[b.key] = b.name; });
    const zs = opZips(sel).filter(z => !area || opPoolOf(z.Base) === area), byZ = new Map(zs.map(z => [String(z.Zip).padStart(5, "0"), z]));
    const states = [...new Set(zs.map(z => z.State).filter(Boolean))];
    S.zipGeo = S.zipGeo || {};
    await Promise.all(states.filter(st => !S.zipGeo[st]).map(st => fetch("assets/vendor/geo/zips-" + st + ".json").then(r => r.json())
      .then(j => { S.zipGeo[st] = j; }).catch(() => { S.zipGeo[st] = { features: [] }; })));
    if (!box.isConnected) return;
    box.innerHTML = "";
    const leads = zs.map(z => num(z["Leads 12m"]) || 0).sort((a, b) => a - b);
    const top = Math.max(1, leads[Math.floor(leads.length * 0.9)] || leads[leads.length - 1] || 1);
    const map = L.map(box, { scrollWheelZoom: false, attributionControl: false, preferCanvas: true });
    const pts = bs.filter(b => (!sel || sel.includes(b.key)) && (!area || opPoolOf(b.key) === area) && b.lat != null && b.lon != null).map(b => [b.lat, b.lon]);
    if (pts.length) map.fitBounds(L.latLngBounds(pts).pad(pts.length > 1 ? 0.35 : 0.9)); else map.setView([40.8, -74.3], 7);   // the view first: Leaflet draws shapes against it
    L.tileLayer("https://services.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}", { maxZoom: 14 }).addTo(map);
    const feats = [];
    states.forEach(st => ((S.zipGeo[st] || {}).features || []).forEach(f => { if (f.properties && byZ.has(f.properties.z)) feats.push(f); }));
    const layer = L.geoJSON({ type: "FeatureCollection", features: feats }, {
      style: f => {
        const t = opTierOf(byZ.get(f.properties.z));
        return t === 4 || t === 0 ? { color: "#94a3b8", weight: 0.4, opacity: 0.7, fillColor: opTierCol(t), fillOpacity: 0.45 }
          : { color: "#ffffff", weight: 0.6, opacity: 0.9, fillColor: opTierCol(t), fillOpacity: 0.8 };
      },
      onEachFeature: (f, l) => {
        l.bindTooltip(zipTip(byZ.get(f.properties.z), m, name), { sticky: true, direction: "top", opacity: 0.96 });
        l.on("mouseover", () => l.setStyle({ weight: 2, color: "#1f2937" }));
        l.on("mouseout", () => layer.resetStyle(l));
      },
    }).addTo(map);
    if (feats.length) { const bd = layer.getBounds(); if (bd.isValid()) map.fitBounds(bd.pad(0.03)); }
    bs.forEach(b => {
      if (b.lat == null || b.lon == null || (sel && !sel.includes(b.key)) || (area && opPoolOf(b.key) !== area)) return;
      L.circleMarker([b.lat, b.lon], { radius: 7, color: "#ffffff", weight: 2.5, fillColor: OP_BASE_DOT, fillOpacity: 1 })
        .bindTooltip(esc(b.name), { direction: "top", className: "asp-map-lbl" }).addTo(map);
    });
  }
  /* the playbook: a row per platform for the bases picked and a month */
  function playRows(m) {
    const sel = opSel(), by = {};
    opBads(m, sel).forEach(x => {
      const o = by[x.Platform] = by[x.Platform] || { p: x.Platform, now: 0, plan: 0, leads: 0, books: 0, jobs: 0, zips: 0, acts: {}, why: "", whyS: -1, target: x.Target || "", raised: [], byBase: {} };
      o.now += num(x["Spend Now"]) || 0; o.plan += num(x["Spend Plan"]) || 0; o.leads += num(x["Leads Plan"]) || 0;
      o.books += num(x["Bookings Plan"]) || 0; o.jobs += num(x["Jobs Plan"]) || 0; o.zips += num(x["Push Zips"]) || 0;
      const a = String(x.Action || "hold"); o.acts[a] = (o.acts[a] || 0) + Math.max(num(x["Spend Now"]) || 0, num(x["Spend Plan"]) || 0, 1); o.byBase[x.Base] = a;
      if ((num(x["Spend Plan"]) || 0) > o.whyS) { o.whyS = num(x["Spend Plan"]) || 0; o.why = x.Why || ""; }
      if ((a === "raise" || a === "test") && opBaseStep(m, x.Base) === "push") o.raised.push(x.Base);
    });
    // the platform's step is the one most of its money takes (ties: the rank); one under $500 either way is left out.
    // A state whose money stops (Google Local in MD) is named as a stop, not read as a cut at its bases (Fable, 3 Dec 2026)
    const main = o => Object.keys(o.acts).sort((a, b) => o.acts[b] - o.acts[a] || OP_ACT_RANK.indexOf(a) - OP_ACT_RANK.indexOf(b))[0] || "hold";
    const zs = opZips(sel), sts = new Set(zs.map(z => String(z.State || "")));
    return Object.values(by).filter(o => Math.max(o.now, o.plan) >= 500).map(o => {
      const stops = [...opStops(m, o.p)].filter(st => sts.has(st)).sort();
      const stopNow = ((S.op && S.op.ads) || []).filter(a => a.Month === m && a.Platform === o.p && stops.includes(String(a.State))).reduce((t, a) => t + (num(a["Spend Now"]) || 0), 0);
      let act = main(o);
      if (stops.length && act === "cut" && Math.abs(o.plan - (o.now - stopNow)) <= 0.05 * Math.max(o.plan, 1)) act = "hold";
      return Object.assign(o, { act, stops });
    })
      .sort((a, b) => (OP_PLAYS.indexOf(a.p) < 0 ? 99 : OP_PLAYS.indexOf(a.p)) - (OP_PLAYS.indexOf(b.p) < 0 ? 99 : OP_PLAYS.indexOf(b.p)) || b.plan - a.plan);
  }
  /* what the marketing manager does with it this month, in plain words */
  /* NEW SOURCES TO TEST (4 Dec 2026, his "we need new sources too"): mirror of src/op_plan.py NEW_SOURCES. None has our
     own history, so each is a test from January with a budget and an assumed cost per booking from the nearest source we
     know; on the lever table they sit on the path to the need, not in the plan's totals. */
  const OP_NEW = [
    ["Microsoft Ads (Bing search)", 12000, 800, "Google search", "Import the Google search campaigns into Microsoft Ads, same mover keywords on each base account's area; read the cost per booking after 4 weeks."],
    ["Moving lead marketplaces (3 tests)", 15000, 700, "Thumbtack and Move Buddha", "Open pay-per-lead accounts on three moving marketplaces ($5k a month each), zips of the short bases only; keep the two that book under $1,000."],
    ["Paid referrals: realtors and property managers", 2500, 150, "Recommended", "Pay $150 for each booked job a realtor or property manager sends; start with the agents near Tinton Falls, Oakland and New Haven."],
  ];
  const OP_NEW_FROM = "2027-01", OP_NEW_RAMP = [0.5, 0.75];   // src/op_plan.py NEW_FROM, NEW_RAMP: half, then three quarters while it learns
  const opNewRamp = m => { if (m < OP_NEW_FROM) return 0; const k = OP_MONTHS.indexOf(m) - OP_MONTHS.indexOf(OP_NEW_FROM); return k >= 0 && k < OP_NEW_RAMP.length ? OP_NEW_RAMP[k] : 1; };
  function newSourcesHtml(m) {
    const on = m >= OP_NEW_FROM, rp = opNewRamp(m);
    const rows = OP_NEW.map(([n, amt, cpb, like, how]) => "<tr><td><b>" + esc(n) + '</b><div class="asp-pb-how">priced like ' + esc(like) + "</div></td>"
      + '<td class="num">' + (on ? kk(amt) : "—") + '</td><td class="num">' + money(cpb) + '</td><td class="num">' + (on ? int0(amt / cpb * rp) : "—") + "</td>"
      + '<td class="asp-pb-do">' + esc(on ? how : "Starts in January: line it up in " + mLong(m) + ". " + how) + "</td></tr>").join("");
    const tm = OP_NEW.reduce((t, x) => t + x[1], 0), tb = OP_NEW.reduce((t, x) => t + x[1] / x[2], 0) * (on ? rp : 1);
    return '<section class="asp-ov-row"><div class="asp-ov-h"><b>New sources to test · from January</b><span>sources we haven\'t run, each a test with a '
      + "budget and a cost per booking assumed from the nearest source we know, half of it in the first month and three quarters in the second "
      + "while it learns; the hourly update reads their real leads once they come in</span></div>"
      + '<div class="asp-scroll"><table class="asp-t asp-pb"><thead><tr><th>Source</th><th class="num">A month</th><th class="num">Assumed $ a booking</th>'
      + '<th class="num">Bookings a month</th><th>How to start it</th></tr></thead><tbody>' + rows + '</tbody><tfoot><tr><td>All new sources</td><td class="num">'
      + kk(tm) + '</td><td></td><td class="num">' + int0(tb) + "</td><td></td></tr></tfoot></table></div></section>";
  }
  /* THE ACCOUNTS (4 Dec 2026, the design review: "By base:" lists in long paragraphs were hard to act on; his "each base has its
     separate account"): base accounts × platforms, today's money → the plan's, then one short line per platform */
  const OP_GRID_PLATS = ["Google Local", "Google", "Yelp", "Angi", "Thumbtack", "Reddit", "Move Buddha", "Post Card"];
  function accountGridHtml(m) {
    const sel = opSel(), bs = opBases().filter(b => (!sel || sel.includes(b.key)) && opBads(m, [b.key]).length);
    if (!bs.length) return "";
    const cell = (now, plan) => {
      if (Math.max(now, plan) < 50) return '<td class="num asp-ag-none">—</td>';
      const cls = plan > now * 1.02 + 25 ? "asp-ag-up" : plan < now * 0.98 - 25 ? "asp-ag-down" : "";
      const f = v => (v < 950 ? "$" + int0(Math.round(v / 10) * 10) : kk(v));          // small budgets in dollars, not "$0k"
      return '<td class="num ' + cls + '"><span class="asp-ag-was">' + f(now) + "</span> → <b>" + f(plan) + "</b></td>";
    };
    const sum = (rows, k) => rows.reduce((t, x) => t + (num(x[k]) || 0), 0);
    const tot = { now: 0, plan: 0 }, col = {};
    const body = bs.map(b => {
      const rows = opBads(m, [b.key]), st = opBaseStep(m, b.key), by = opBaseRow(m, b.key)["Served By"];
      const cells = OP_GRID_PLATS.map(p => { const x = rows.filter(r => r.Platform === p), nw = sum(x, "Spend Now"), pl = sum(x, "Spend Plan");
        col[p] = col[p] || { now: 0, plan: 0 }; col[p].now += nw; col[p].plan += pl; return cell(nw, pl); }).join("");
      const nw = sum(rows, "Spend Now"), pl = sum(rows, "Spend Plan");
      tot.now += nw; tot.plan += pl;
      return "<tr><td><b>" + esc(b.name) + "</b>" + (by ? '<div class="asp-faint">crews from ' + esc((opBases().find(z => z.key === by) || {}).name || by) + "</div>" : "")
        + '</td><td><span class="asp-step" style="--c:' + OP_PUSH_COL[st] + '">' + esc(OP_PUSH_SAY[st]) + "</span></td>" + cells + cell(nw, pl) + "</tr>";
    }).join("");
    const foot = '<tr><td colspan="2"><b>All accounts</b></td>' + OP_GRID_PLATS.map(p => cell((col[p] || {}).now || 0, (col[p] || {}).plan || 0)).join("") + cell(tot.now, tot.plan) + "</tr>";
    return '<section class="asp-ov-row"><div class="asp-ov-h"><b>Budgets by account · ' + esc(mLong(m)) + "</b><span>each base's account, today's money a month → "
      + "the plan's, by platform (green up, orange down); the step is the whole account's. A recommendation: nothing here changes an ad account</span></div>"
      + '<div class="asp-scroll"><table class="asp-t asp-ag"><thead><tr><th>Account</th><th>Step</th>' + OP_GRID_PLATS.map(p => '<th class="num">' + esc(platName(p)) + "</th>").join("")
      + '<th class="num">All</th></tr></thead><tbody>' + body + "</tbody><tfoot>" + foot + "</tfoot></table></div></section>";
  }
  /* one short line per platform: how to move its money this month (the grid above says where) */
  function playLine(o, m) {
    const mv = o.plan > o.now * 1.02 ? kk(o.now) + " → " + kk(o.plan) + " a month" : o.plan < o.now * 0.98 ? kk(o.now) + " → " + kk(o.plan) + " a month" : kk(o.plan) + " a month";
    if (o.act === "off") return "Off this month: its leads book rarely; the salespeople's time goes to better ones.";
    if (o.act === "stop") return "Stop it: no bookings for the money (" + kk(o.now) + " a month today).";
    const stops = o.stops && o.stops.length ? " Stop it in " + listAnd(o.stops) + " (its leads there never booked)." : "";
    switch (o.p) {
      case "Google Local": return (o.plan > o.now * 1.02 ? "Raise the budgets " + mv + " (about " + money(o.plan / 4.33) + " a week)" : "Keep " + mv)
        + "; keep raising while a booked job costs less than the move brings in." + stops;
      case "Google": return "Google Ads " + mv + ", all on search ads" + (opRead("search_now") != null ? " (search was " + kk(opRead("search_now")) + " of it)" : "") + "; mover keywords only.";
      case "Yelp": return (o.plan < o.now * 0.98 ? "Lower " : o.plan > o.now * 1.02 ? "Raise " : "Keep ") + mv
        + (o.plan < o.now * 0.98 && OP_WINTER.has(m) ? ": last winter's $10.5k; more money brought no more leads" : "") + ".";
      case "Angi": return "Keep the flat price (" + kk(o.plan) + " a month).";
      case "Thumbtack": return (o.plan > o.now * 1.02 ? "Raise the weekly budget to about " + money(o.plan / 4.33) : "Keep about " + money(o.plan / 4.33) + " a week") + ".";
      case "Post Card": return o.plan > 50 ? "Mail the big houses in the Tier 1–2 areas of the push accounts, about " + kk(o.plan) + ", a month ahead." : "No mailing this month.";
      default: return (OP_ACT[o.act] || OP_ACT.hold)[0] + ": " + mv + "." + stops;
    }
  }
  function playbookHtml(m) {
    const rows = playRows(m);
    if (!rows.length) return '<section class="asp-ov-row"><div class="asp-ov-h"><b>Playbook by platform</b></div><p class="asp-lead">The playbook by platform and base '
      + "arrives with the next hourly update of the plan.</p></section>";
    const pillA = a => { const x = OP_ACT[a] || OP_ACT.hold; return '<span class="rs-pill ' + x[1] + '">' + x[0] + "</span>"; };
    const body = rows.map(o => "<tr><td><b>" + esc(platName(o.p)) + '</b><div class="asp-pb-how">' + esc(o.target || OP_TARGET[o.p] || "Check in the account") + "</div>"
      + '<div class="asp-pb-how"><b>Set up once on:</b> ' + esc(opTiersOn(o.p)) + "</div></td>"
      + "<td>" + pillA(o.act) + '</td><td class="num">' + kk(o.now) + '</td><td class="num"><b>' + kk(o.plan) + '</b></td><td class="num">' + int0(o.leads)
      + '</td><td class="num">' + n1(o.books) + '</td><td class="asp-pb-do">' + esc(playLine(o, m)) + "</td></tr>").join("");
    const tot = k => rows.reduce((t, o) => t + o[k], 0);
    return accountGridHtml(m) + '<section class="asp-ov-row"><div class="asp-ov-h"><b>By platform · ' + esc(mLong(m)) + "</b><span>for the bases picked: how each platform is aimed, "
      + "its money today and in the plan, what it brings, and the one move for this month</span></div>"
      + '<div class="asp-scroll"><table class="asp-t asp-pb"><thead><tr><th>Platform and how it targets</th><th>Step</th><th class="num">Today</th><th class="num">Plan</th>'
      + '<th class="num">Leads</th><th class="num">Bookings</th><th>This month</th></tr></thead><tbody>' + body
      + '</tbody><tfoot><tr><td colspan="2">All platforms</td><td class="num">' + kk(tot("now")) + '</td><td class="num">' + kk(tot("plan")) + '</td><td class="num">'
      + int0(tot("leads")) + '</td><td class="num">' + n1(tot("books")) + "</td><td></td></tr></tfoot></table></div></section>";
  }
  /* the download (7 Dec 2026, option 1): "Zip, State, Tier, Base" first, the Target Map's own shape (a plain zip, no "="
     wrapper, so the ad tools read it), then the tier's name and what the zip did; every base's Tier 1-3 first */
  function zipCsv() {
    const sel = opSel(), name = {};
    opBases().forEach(b => { name[b.key] = b.name; });
    const who = sel ? sel.map(k => name[k] || k).join(", ") : "all bases";
    const q = v => { const s = v == null ? "" : String(v); return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    const rank = t => (t >= 1 && t <= 4 ? t : 5);
    const head = ["Zip", "State", "Tier", "Base", "Tier name", "City", "County", "Leads 12 months", "Booked 12 months", "Leads but never a booking"];
    const rows = opZips(sel).slice().sort((a, b) => String(name[a.Base] || a.Base).localeCompare(String(name[b.Base] || b.Base))
      || rank(opTierOf(a)) - rank(opTierOf(b)) || String(a.Zip).localeCompare(String(b.Zip)))
      .map(z => [String(z.Zip).padStart(5, "0"), z.State, opTierOf(z), name[z.Base] || z.Base, OP_TIER_SAY[opTierOf(z)], z.City, z.County,
                 z["Leads 12m"], z["Booked 12m"], opIsDead(z) ? "yes" : ""]);
    const lines = [head.map(q).join(",")].concat(rows.map(r => r.map(q).join(",")));
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["﻿" + lines.join("\r\n") + "\r\n"], { type: "text/csv;charset=utf-8" }));
    a.download = "Operating Plan areas - Target Map tiers - " + who + " - " + new Date().toISOString().slice(0, 10) + ".csv";
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  function bindMap(host) {
    const dl = host.querySelector("[data-zipdl]");
    if (dl) dl.onclick = zipCsv;
    if (!host.querySelector(".asp-map-sec")) return;
    // the tiers first: the map is drawn once the Target Map's plan has been read (or could not be)
    if (!(S.maxT instanceof Map) && S.maxT !== false) {
      opMaxTiers(() => {
        const sec = host.querySelector(".asp-map-sec"), box = host.querySelector("#opMap");
        if (!sec || !box) return;
        sec.outerHTML = mapHtml(box.getAttribute("data-m"));
        bindMap(host);
      });
      return;
    }
    const boxes = [...host.querySelectorAll("[data-opmap]")];
    if (boxes.length) opLeaflet(() => boxes.forEach(b => drawMap(b)));
  }
  /* ---------------------------------------------------------------- the department plan (2 Dec 2026)
     His words: "our operation plan should be full all inclusive plan for every department - meaning that for example we
     should tell HR to start hiring 3 crews in january, we should tell marketing to push budgets for this this sources on
     this this zip codes (maybe in plan we will just show areas ...) with this amounts. then we tell sales to increase to
     this quantity and so on ... the main thing is to reach the seasonal plan numbers by proper plan". On the first
     draft: "where are leads from angi, yelp, thumbtack, birdeye, idk every source we have". Every row comes from the
     plan's own tables, so it follows the hourly update and what is typed under "Your numbers". */
  const OP_ROSTER_NOW = { "NJ+NY": 9, "PA+DE+MD": 7, "CT+MA+RI": 3 };      // foremen on the roster, 1 Dec 2026 (src/op_plan.py)
  const OP_HELPERS = 1.7;                                                  // helpers a crew: crews ran 2.7 people in Nov 2026
  const OP_SHORT = { "NJ+NY": "NJ", "PA+DE+MD": "PA", "CT+MA+RI": "CT" };
  const OP_RETURN_FLOOR = 0.8;                       // a month's return in red under 80% of last year's (src/op_plan.py RETURN_FLOOR)
  /* the department plan's parts, month by month (every base together), now spread over the department tabs */
  /* THE BOOKING TARGET AND THE DEAD LEADS (8 Dec 2026). His words: "its aim and not real forecast thing"; "i want to
     stabilize in april and go higher and higher"; "it is very important to me to budget the dead leads quantity too". Every
     month's target is a share of ALL its leads; from April it never drops; the dead leads are what the target leaves, shown
     beside last year's same month. The company's numbers, every area together. */
  function aimHtml() {
    // this table's season starts in April (op_plan.AIM_SEASON_FROM: "from April the target never drops"), not in May
    const AIM_FROM = "2027-04";
    const ms = OP_MONTHS, A = m => opRow(m, "All"), sc = m => (m >= AIM_FROM ? " asp-dp-s" : "");
    if (!ms.some(m => num(A(m)["Rate Aim"]) != null)) return "";
    const g = (m, k) => num(A(m)[k]);
    const head = "<tr><th></th>" + ms.map(m => '<th class="num' + sc(m) + '">' + esc(mShort(m)) + "</th>").join("") + "</tr>";
    const row = (label, f) => "<tr><td>" + label + "</td>" + ms.map(m => '<td class="num' + sc(m) + '">' + f(m) + "</td>").join("") + "</tr>";
    const sub = t => '<tr><td colspan="' + (ms.length + 1) + '"><b>' + t + "</b></td></tr>";
    const one = v => (v == null || !isFinite(v) ? "—" : (Math.round(v * 10) / 10).toFixed(1));
    const better = (m, k) => { const v = g(m, k), l = g(m, k + " LY"); return v != null && l != null && v > l + 1e-9; };
    const anyHeld = ms.some(m => g(m, "Aim Held") === 1);
    const body = row("Leads planned", m => int0(g(m, "Leads All")))
      + row("Booking target", m => "<b>" + pct1(g(m, "Rate Aim")) + "</b>" + (g(m, "Aim Held") === 1 ? " *" : ""))
      + row("Bookings at the target", m => int0(g(m, "Book Aim")))
      + row("Dead leads budget", m => int0(g(m, "Dead Budget")))
      + row("Dead leads, share of leads", m => (better(m, "Dead Share") ? '<span class="asp-neg">' + pct1(g(m, "Dead Share")) + "</span>" : pct1(g(m, "Dead Share"))))
      + row("Dead leads per booking", m => (better(m, "Dead Per Book") ? '<span class="asp-neg">' + one(g(m, "Dead Per Book")) + "</span>" : one(g(m, "Dead Per Book"))))
      + sub("Last year, same month")
      + row("Leads", m => int0(g(m, "Leads LY")))
      + row("Booked", m => pct1(g(m, "Rate LY")))
      + row("Dead leads", m => int0(g(m, "Dead LY")))
      + row("Dead leads, share of leads", m => pct1(g(m, "Dead Share LY")))
      + row("Dead leads per booking", m => one(g(m, "Dead Per Book LY")));
    return '<section class="asp-ov-row asp-dp-sec"><div class="asp-ov-h"><b>Booking target and dead leads</b><span>the share of all leads Sales books, and the leads that end without a booking · every area together</span></div>'
      + '<p class="asp-mx-p">From April the target never drops; dead leads must be a smaller share than last year every month.</p>'
      + '<div class="asp-dp-wrap"><table class="asp-dp"><thead>' + head + "</thead><tbody>" + body + "</tbody></table></div>"
      + '<p class="asp-mx-n">Every lead counts: paid, Angi and the ones that come with no ad money. The number of dead leads can be higher than last year, because the plan brings more leads; their share and the dead leads per booking are what must come down.'
      + (anyHeld ? " * the target is held at the month before: from April it never drops." : "") + "</p></section>";
  }
  /* Marketing's part of the same chain: the leads the booking target can't carry (the crews' need asks for more bookings
     than the target books from the plan's leads) */
  function leadsShortHtml(m) {
    const r = opRow(m, "All"), n = num(r["Leads Short"]), L = num(r["Leads All"]);
    if (!(n >= 0.5) || L == null) return "";
    return '<p class="asp-mx-p"><b>Find ' + int0(n) + " more leads in " + esc(mShort(m)) + "</b>: the plan's sources bring " + int0(L) + "; the booking target can't carry it.</p>";
  }
  function deptParts() {
    const ms = OP_MONTHS, sc = m => (m >= OP_SEASON_FROM ? " asp-dp-s" : "");
    const head = "<tr><th></th>" + ms.map(m => '<th class="num' + sc(m) + '">' + esc(mShort(m)) + "</th>").join("") + "</tr>";
    const row = (label, f) => "<tr><td>" + label + "</td>" + ms.map((m, i) => '<td class="num' + sc(m) + '">' + f(m, i) + "</td>").join("") + "</tr>";
    const tbl = rows => '<div class="asp-dp-wrap"><table class="asp-dp"><thead>' + head + "</thead><tbody>" + rows + "</tbody></table></div>";
    const sec = (t, sub, body) => '<section class="asp-ov-row asp-dp-sec"><div class="asp-ov-h"><b>' + t + "</b><span>" + sub + "</span></div>" + body + "</section>";
    const dash = v => (v ? v : "—");
    // the target
    const need = m => opNeed(m, "All"), got = m => opGot(m);
    const seasonOn = OP_SEASON_TARGET.some(m => num(opRow(m, "All")["Need Season"]) === 1);
    const target = sec("The target", seasonOn ? "Dec–Apr: crews × jobs a crew · May–Sep: the Season 2027 plan (a month you type crews for uses crews × jobs a crew)" : "crews × jobs a crew", tbl(
      row("Jobs target", m => int0(need(m))) + row("The plan brings", m => int0(got(m)))
      + row("Short", m => { const s = (need(m) || 0) - (got(m) || 0); return s > 0.5 ? '<span class="asp-neg">' + int0(s) + "</span>" : "covered"; })));
    // operations and HR
    const cr = (m, p) => opCrews(m, p).v || 0, prevC = (i, p) => (i ? cr(ms[i - 1], p) : OP_ROSTER_NOW[p]);
    const adds = i => OP_POOLS.map(p => [p, cr(ms[i], p) - prevC(i, p)]).filter(x => x[1] > 0.01);
    const addN = i => (i < ms.length ? adds(i).reduce((t, x) => t + x[1], 0) : 0);
    // ZP-29 (3 Dec 2026), his words: "we still have to find jos for those crews that kolbaia brings - but as for hr plan - she
    // should not hire those 3": HR's rows count the Main branch only, Kolbaia's are his own (their jobs stay in the plan)
    const bsAll = opBases();
    const brTot = (br, i) => bsAll.filter(b => b.branch === br).reduce((t, b) => t + (i < 0 ? num(opBaseRow(ms[0], b.key)["Crews Now"]) || 0 : opCrewsBase(ms[i], b.key).v || 0), 0);
    const brAdd = (br, i) => (i < ms.length ? Math.max(0, brTot(br, i) - brTot(br, i - 1)) : 0);
    const baseAdds = i => bsAll.map(b => [b, (opCrewsBase(ms[i], b.key).v || 0) - (i ? opCrewsBase(ms[i - 1], b.key).v || 0 : num(opBaseRow(ms[0], b.key)["Crews Now"]) || 0)]).filter(x => x[1] > 0.01);
    const hrRows = bsAll.length
      ? row("New crews start", (m, i) => { const a = baseAdds(i); return a.length ? '<span class="asp-dp-wr">' + a.map(([b, d]) => esc(b.name) + " +" + n1(d) + (b.branch === "Kolbaia" ? " (Kolbaia)" : "")).join(" · ") + "</span>" : "—"; })
        + row("HR recruits foremen, Main", (m, i) => dash(brAdd("Main", i + 1) ? n1(brAdd("Main", i + 1)) : ""))
        + row("Helpers to hire, Main", (m, i) => dash(brAdd("Main", i) ? int0(brAdd("Main", i) * OP_HELPERS) : ""))
        + row("Kolbaia hires his own", (m, i) => dash(brAdd("Kolbaia", i) ? "+" + n1(brAdd("Kolbaia", i)) : ""))
      : row("New crews start", (m, i) => { const a = adds(i); return a.length ? '<span class="asp-dp-wr">' + a.map(([p, d]) => OP_SHORT[p] + " +" + n1(d)).join(" ") + "</span>" : "—"; })
        + row("HR recruits foremen", (m, i) => dash(addN(i + 1) ? n1(addN(i + 1)) : ""))
        + row("Helpers to hire", (m, i) => dash(addN(i) ? int0(addN(i) * OP_HELPERS) : ""));
    const ops = sec("Operations and HR", "HR recruits the Main branch's crews a month before each start (Kolbaia hires his own; the plan still finds their jobs); about " + n1(OP_HELPERS) + " helpers a crew", tbl(
      row("Crews working", (m, i) => n1(opCrewsAll(m).v) + (i ? opChgHtml(opCrewsAll(m).v, opCrewsAll(ms[i - 1]).v, "abs") : ""))
      + hrRows
      + row("Jobs a crew (plan)", m => { const c = opCrewsAll(m).v; return c ? n1(got(m) / c) : "—"; })));
    // sales
    const dk = i => (i >= 0 && i < ms.length ? opDesk(ms[i]).v || 0 : 0), dAdd = i => (i ? Math.max(0, dk(i) - dk(i - 1)) : 0);
    const sales = sec("Sales", "70% of leads to experienced salespeople, Angi and overflow to the new ones; each month's booking target is in the table above", tbl(
      row("Salespeople", (m, i) => int0(dk(i)) + (i ? opChgHtml(dk(i), dk(i - 1), "abs") : ""))
      + row("New salespeople start", (m, i) => dash(dAdd(i) ? "+" + int0(dAdd(i)) : ""))
      + row("HR recruits salespeople", (m, i) => dash(i + 1 < ms.length && dAdd(i + 1) ? int0(dAdd(i + 1)) : ""))
      + row("Leads each a month", (m, i) => { const L = num(opRow(m, "All")["Leads All"]); return L != null && dk(i) ? int0(L / dk(i)) : "—"; })));
    // marketing: every source, month by month (one table, switched by what it shows)
    const mkt = sec("Marketing", "every source by month, by its type: pay per lead and budget sources rise with the money as far as the crews need "
      + "and the salespeople can work; the weak ones run Oct–Apr, off May–Sep; return = billed ÷ ad money, red under 2× for a source and under "
      + "80% of last year's for all", srcMonthsHtml());
    // reviews and complaints (3 Dec 2026, his words: "for sure we need to account for reviews, complains & Claims ... organic
    // that we should get from jobs ... + paid that we kinda pay to other people ... complains ... % from the jobs ... and
    // what is approximate return we will make")
    const ovA = m => S.op.over.find(r => r.Month === m && r.Pool === "All" && !r.Platform) || {};
    const per = (m, k) => { const r = ovA(m), j = num(r.Jobs); return j ? num(r[k]) / j : null; };
    const pctOf = (m, k) => { const v = per(m, k); return v == null ? "" : ' <span class="asp-faint">' + Math.round(v * 100) + "%</span>"; };
    const qual = S.op.over.some(r => r.Reviews != null || r.Complaints != null) ? sec("Reviews and complaints",
      "customer reviews and complaints at the last 12 months' rates per job (half the same month last year, half the year); paid reviews at last year's money, $" + OP_REVIEW_PRICE + " a review; projects come later", tbl(
        row("Customer reviews (from our jobs)", m => int0(num(ovA(m).Reviews)) + pctOf(m, "Reviews"))
        + row("Paid reviews", m => { const n = num(ovA(m)["Paid Count"]); return n == null ? "—" : int0(n) + ' <span class="asp-faint">' + kk(num(ovA(m)["Paid Reviews"])) + "</span>"; })
        + row("All reviews", m => { const a = num(ovA(m).Reviews), b = num(ovA(m)["Paid Count"]); return a == null && b == null ? "—" : "<b>" + int0((a || 0) + (b || 0)) + "</b>"; })
        + row("Complaints", m => int0(num(ovA(m).Complaints)) + pctOf(m, "Complaints"))
        + row("Money back on complaints", m => kk(num(ovA(m).Refunds))))) : "";
    // price and finance
    const price = sec("Price", "on hold since 9 Dec", tbl(row("Step", m => (OP_PRICE[m] ? '<span class="asp-dp-txt">' + esc(OP_PRICE[m]) + "</span>" : m === ms[0] ? '<span class="asp-dp-txt">' + esc(OP_PRICE_HOLD) + "</span>" : ""))));
    const fin = sec("Finance", "the plan's profit: jobs × the month's bill at 69%, less $500 a job, ads and $69k overhead", tbl(
      row("Revenue", m => bigK((got(m) || 0) * (num(opRow(m, "All").Bill) || 0)))
      + row("Marketing", m => kk(num(opRow(m, "All").Ads)))
      + row("Profit", m => kk(num(opRow(m, "All")["Profit Levers"])))
      + (qual ? row("Money back on complaints", m => kk(num(ovA(m).Refunds))) + row("Paid reviews", m => kk(num(ovA(m)["Paid Reviews"])))
        + row("Profit after both", m => { const p = num(opRow(m, "All")["Profit Levers"]); return p == null ? "—" : kk(p - (num(ovA(m).Refunds) || 0) - (num(ovA(m)["Paid Reviews"]) || 0)); }) : "")));
    return { target, ops, sales, mkt, qual, price, fin };
  }
  /* every source by month (3 Dec 2026, his "this things should be kinda combined" and "i need montlhy view of the top
     matrix"): one table, a source a row and a month a column, switched between money, leads, bookings, booking rate and
     return, each period's month on the right; it replaced the every-source table and the month-by-month money table */
  // each source's type (3 Dec 2026, src/op_plan.py PROVIDER_TYPE and WEAK_FAMS)
  const OP_TYPE = { "Google Local": "pay per lead", Thumbtack: "pay per lead", "Move Buddha": "pay per lead", Yelp: "budget, held", Reddit: "budget",
    Meta: "budget", Pinterest: "budget", Google: "budget, held", Angi: "flat price", "Post Card": "drops", BBB: "listing", Birdeye: "listing" };
  const OP_WEAK = { Angi: 1, Thumbtack: 1, "Move Buddha": 1, Meta: 1 };
  // "Bookings per lead": bookings ÷ all of a source's leads, bad ones too, so it reads lower than Source Analysis's booking rate
  // (confirmed ÷ qualified); cost per booking and per lead are what a paid-media manager checks first (the plugin review, 3 Dec 2026)
  const SV_VIEWS = [["money", "Money"], ["leads", "Leads"], ["book", "Bookings"], ["rate", "Bookings per lead"], ["cpb", "Cost per booking"],
    ["cpl", "Cost per lead"], ["ret", "Billed per $1"]];
  function srcMonthsHtml() {
    const ms = OP_MONTHS, view = SV_VIEWS.some(v => v[0] === S.srcView) ? S.srcView : "money";
    const by = {};
    S.op.ads.forEach(a => {
      const k = a.Platform, x = by[k] = by[k] || { m: {}, sp: 0, free: true, now: 0, ld: 0 };
      x.now += num(a["Spend Now"]) || 0; x.ld += num(a["Leads Plan"]) || 0;
      const c = x.m[a.Month] = x.m[a.Month] || { s: 0, l: 0, b: 0, v: 0 };
      const s = num(a["Spend Plan"]) || 0;
      c.s += s; c.l += num(a["Leads Plan"]) || 0; c.b += num(a["Bookings Plan"]) || 0; c.v += num(a["Billed Plan"]) || 0;
      x.sp += s; if (s > 0) x.free = false;
    });
    const srcs = Object.keys(by).sort((a, b) => (by[a].free - by[b].free) || (by[b].sp - by[a].sp) || (a < b ? -1 : 1));
    const paid = srcs.filter(k => !by[k].free && by[k].sp >= 500);
    const freeAll = srcs.filter(k => by[k].free && !(by[k].now > 0) && by[k].ld >= 1);             // no ad money and leads
    const stopped = srcs.filter(k => (by[k].free && by[k].now > 0) || (!by[k].free && by[k].sp < 500)).filter(k => by[k].now > 0);
    const W = ms.filter(m => m < OP_SEASON_FROM), Se = ms.filter(m => m >= OP_SEASON_FROM);
    const sum = (keys, set) => { const o = { s: 0, l: 0, b: 0, v: 0 };
      keys.forEach(k => set.forEach(m => { const c = by[k].m[m]; if (c) { o.s += c.s; o.l += c.l; o.b += c.b; o.v += c.v; } })); return o; };
    const fb = k => sum([k], ms).b;
    const freeSorted = freeAll.slice().sort((a, b) => fb(b) - fb(a));
    const freeTop = freeSorted.slice(0, 3), freeRest = freeSorted.slice(3);                    // the three that book most by name
    const fmt = (o, n, free) => {                                                                 // o: summed over n months
      if (view === "money") return free ? "—" : kk(o.s / n);
      if (view === "leads") return int0(o.l / n);
      if (view === "book") return int0(o.b / n);
      if (view === "rate") return o.l ? pct(o.b / o.l) : "—";
      if (free || !(o.s > 0)) return "—";
      if (view === "cpb") return o.b >= 0.5 ? money(o.s / o.b) : "—";
      if (view === "cpl") return o.l >= 0.5 ? money(o.s / o.l) : "—";
      const r = o.v / o.s;
      return r < 2 ? '<span class="asp-neg">' + n1(r) + "×</span>" : n1(r) + "×";
    };
    const sc = m => (m >= OP_SEASON_FROM ? " asp-dp-s" : "");
    const line = (label, keys) => {
      const free = keys.every(k => by[k].free);
      return "<tr><td>" + label + "</td>" + ms.map(m => '<td class="num' + sc(m) + '">' + fmt(sum(keys, [m]), 1, free) + "</td>").join("")
        + '<td class="num asp-sv-p">' + fmt(sum(keys, W), W.length, free) + '</td><td class="num">' + fmt(sum(keys, Se), Se.length, free) + "</td></tr>";
    };
    // all sources: the plan's own month (its money, leads and return; the return red under 80% of last year's)
    const all = paid.concat(freeAll);
    const mo = (m, c) => num(opRow(m, "All")[c]);
    const allCell = set => {
      const n = set.length, ads = set.reduce((t, m) => t + (mo(m, "Ads") || 0), 0), L = set.reduce((t, m) => t + (mo(m, "Leads All") || 0), 0);
      const bk = sum(all, set).b;
      if (view === "money") return "<b>" + kk(ads / n) + "</b>";
      if (view === "leads") return "<b>" + int0(L / n) + "</b>";
      if (view === "book") return "<b>" + int0(bk / n) + "</b>";
      if (view === "rate") return "<b>" + (L ? pct(bk / L) : "—") + "</b>";
      if (view === "cpb" || view === "cpl") {                                    // the sources with ad money: free bookings cost nothing
        const p = sum(paid, set), q = view === "cpb" ? p.b : p.l;
        return "<b>" + (q >= 0.5 ? money(p.s / q) : "—") + "</b>";
      }
      const rv = set.reduce((t, m) => t + (mo(m, "Return Plan") || 0) * (mo(m, "Ads") || 0), 0), r = ads ? rv / ads : null;
      if (r == null) return "—";
      const y = n === 1 ? mo(set[0], "Return LY") : null;
      return "<b>" + (y != null && r < OP_RETURN_FLOOR * y ? '<span class="asp-neg">' + n1(r) + "×</span>" : n1(r) + "×") + "</b>";
    };
    const allLabel = { money: "All sources, money", leads: "All sources, leads", book: "All sources, bookings", rate: "All sources, bookings per lead",
      cpb: "Sources with ad money, cost per booking", cpl: "Sources with ad money, cost per lead", ret: "Billed per $1 of ad money, the plan" }[view];
    const allRow = '<tr class="asp-sv-t"><td><b>' + allLabel + "</b></td>" + ms.map(m => '<td class="num' + sc(m) + '">' + allCell([m]) + "</td>").join("")
      + '<td class="num asp-sv-p">' + allCell(W) + '</td><td class="num">' + allCell(Se) + "</td></tr>";
    const extra = (label, f) => "<tr><td>" + label + "</td>" + ms.map(m => '<td class="num' + sc(m) + '">' + f([m]) + "</td>").join("")
      + '<td class="num asp-sv-p">' + f(W) + '</td><td class="num">' + f(Se) + "</td></tr>";
    const wavg = (set, c) => { const w = set.reduce((t, m) => t + (mo(m, "Ads") || 0), 0), xs = set.filter(m => mo(m, c) != null);
      return xs.length && w ? xs.reduce((t, m) => t + mo(m, c) * (mo(m, "Ads") || 0), 0) / xs.reduce((t, m) => t + (mo(m, "Ads") || 0), 0) : null; };
    const lt = set => { const xs = set.filter(m => mo(m, "Leads Target") != null); return xs.length ? int0(xs.reduce((t, m) => t + mo(m, "Leads Target"), 0) / xs.length) : ""; };
    // without Google (3 Dec 2026, Fable's review): its money is search ads, its bookings mostly organic
    const ngRet = set => { const w = set.reduce((t, m) => t + (mo(m, "Ads No Google") || 0), 0);
      const v = set.reduce((t, m) => t + (mo(m, "Return No Google") || 0) * (mo(m, "Ads No Google") || 0), 0);
      return w && set.some(m => mo(m, "Return No Google") != null) ? n1(v / w) + "×" : "—"; };
    const more = view === "ret" ? extra("Billed per $1, last year", set => { const y = wavg(set, "Return LY"); return y == null ? "—" : n1(y) + "×"; })
      + extra("Billed per $1 without Google <small>(its bookings are mostly organic)</small>", ngRet)
      : view === "leads" ? extra("Leads, the Season 2027 plan", lt) : "";
    const per = view === "money" || view === "leads" || view === "book" ? "<small>a month</small>" : "";
    const head = "<tr><th>Source</th>" + ms.map(m => '<th class="num' + sc(m) + '">' + esc(mShort(m)) + "</th>").join("")
      + '<th class="num asp-sv-p">' + esc(mRange(W)) + per + '</th><th class="num">' + esc(mRange(Se)) + per + "</th></tr>";
    const grp = t => '<tr class="asp-sv-g"><td colspan="' + (ms.length + 3) + '">' + t + "</td></tr>";
    const pills = '<div class="asp-ov-pills">' + SV_VIEWS.map(([v, t]) => '<button type="button" class="asp-ov-pill' + (v === view ? " on" : "") + '" data-srcv="' + v + '">'
      + t + "</button>").join("") + "</div>";
    return '<div class="asp-sv">' + pills + '<div class="asp-dp-wrap"><table class="asp-dp asp-sv-tb"><thead>' + head + "</thead><tbody>"
      + grp("With ad money") + paid.map(k => line(esc(platName(k)) + (OP_TYPE[k] ? " <small>" + esc(OP_TYPE[k]) + (OP_WEAK[k] ? ", off May–Sep" : "") + "</small>" : ""), [k])).join("")
      + grp("Sources with no ad money") + freeTop.map(k => line(esc(platName(k)), [k])).join("")
      + (freeRest.length ? line('<span title="' + esc(listAnd(freeRest.map(platName))) + '">Other sources with no ad money</span>', freeRest) : "")
      + allRow + more + "</tbody></table></div>"
      + '<p class="asp-lead asp-pl-note">Where each source\'s money goes by base: the playbook by platform on this tab. '
      + (stopped.length ? "Stopped: " + esc(listAnd(stopped.map(platName))) + " (they brought no bookings for the money). " : "")
      + "Google counts its organic leads too: we can't split them from the ads."
      + (view === "rate" ? " Bookings per lead counts every lead, bad ones too, so it reads lower than the booking rate on Source Analysis (booked ÷ qualified)." : "")
      + (view === "cpl" ? " Google Local's cost per lead counts the leads that reached Moveboard, so it reads above what Google charges a lead ($90 in November 2026)." : "")
      + "</p></div>";
  }
  function bindSrc(host) {
    host.querySelectorAll("[data-srcv]").forEach(b => {
      b.onclick = () => {
        S.srcView = b.getAttribute("data-srcv");
        const box = host.querySelector(".asp-sv");
        if (box) { box.outerHTML = srcMonthsHtml(); bindSrc(host); }
      };
    });
  }
  /* Giga's two matrices (his idea board, 2 Dec 2026; Tornike's "Yes, add them", 3 Dec), with our numbers, a month at a
     time: the ad money a month needs by booking rate and how full the crews are, and the profit by price and booking rate */
  function mxHtml() {
    const all = (S.op && S.op.mx) || [];
    const ms = OP_MONTHS.filter(m => all.some(r => r.Month === m));
    if (!ms.length) return "";
    const m = ms.includes(S.mxMonth) ? S.mxMonth : ms.includes(opCur()) ? opCur() : ms[0];
    const rows = all.filter(r => r.Month === m), meta = {};
    rows.filter(r => r.Matrix === "meta").forEach(r => { meta[r.Note] = r.Value; });
    const keys = (mx, k) => [...new Set(rows.filter(r => r.Matrix === mx).map(r => r[k]))].filter(v => v != null).sort((a, b) => a - b);
    const at = (mx, a, b) => rows.find(r => r.Matrix === mx && Math.abs(r.Row - a) < 1e-6 && (b == null || Math.abs(r.Col - b) < 1e-6));
    const pct = v => Math.round(v * 100) + "%", pct1 = v => (v == null || !isFinite(v) ? "—" : (Math.round(v * 1000) / 10) + "%");
    const rates = keys("money", "Row"), fills = keys("money", "Col"), prices = keys("price", "Row"), prates = keys("price", "Col");
    const near = arr => arr.reduce((a, b) => (Math.abs(b - meta.rate) < Math.abs(a - meta.rate) ? b : a), arr[0]);
    const rNow = rates.length ? near(rates) : null, pNow = prates.length ? near(prates) : null;
    const fillNow = meta.full ? meta.jobs / meta.full : null, fillMax = meta.full ? (meta.books_max * meta.jpb) / meta.full : null;
    const pills = '<div class="asp-ov-pills">' + ms.map(x => '<button type="button" class="asp-ov-pill' + (x === m ? " on" : "") + '" data-mxm="' + x + '">'
      + esc(mShort(x)) + "</button>").join("") + "</div>";
    const head1 = "<tr><th>Booking rate</th>" + fills.map(f => '<th class="num">' + pct(f) + " full<small>" + int0(f * meta.full) + " jobs</small></th>").join("") + "</tr>";
    const body1 = rates.map(b => '<tr' + (b === rNow ? ' class="asp-mx-now"' : "") + "><td>" + pct(b) + (b === rNow ? " <small>≈ the plan's</small>" : "") + "</td>"
      + fills.map(f => {
        const c = at("money", b, f), v = c ? c.Value : null;
        if (v == null) return '<td class="num asp-mx-out" title="' + (c && c.Note === "desk" ? "Out of reach: more leads than the salespeople can work"
          : "Out of reach: every source at the most it has shown still falls short") + '">—</td>';
        return '<td class="num ' + (v <= meta.ads ? "asp-mx-lo" : "asp-mx-hi") + '">' + kk(v) + "</td>";
      }).join("") + "</tr>").join("");
    const money = '<p class="asp-mx-p"><b>Ad money a month, by booking rate and how full the crews are.</b> 100% full is ' + n1(meta.crews) + " crews × "
      + n1(meta.floor) + " jobs = " + int0(meta.full) + " jobs. The plan books " + pct1(meta.rate) + " of " + int0(meta.leads) + " leads on "
      + kk(meta.ads) + ": as a steady month (its bookings its jobs) about " + int0(meta.jobs) + " jobs, " + pct(fillNow) + " full. "
      + "At that booking rate ads can fill at most about <b>" + pct(fillMax) + "</b> of the crews; a better booking rate opens the next columns.</p>"
      + '<div class="asp-dp-wrap"><table class="asp-dp asp-mx-t"><thead>' + head1 + "</thead><tbody>" + body1 + "</tbody></table></div>"
      + '<p class="asp-mx-n">Green: less money than the plan\'s ' + kk(meta.ads) + "; red: more; grey —: out of reach, no amount of ad money gets there or the salespeople couldn't work the leads. Each source's "
      + "bookings follow its own past response, up to the plan's ceiling for it; Google search, Angi, postcards and the free sources "
      + "stay as planned (" + kk(meta.fixed_ads) + "); no source drops below 70% of its money. Every area together: one area can still be short "
      + "where another has room. Giga's version bought every lead at one price.</p>"
      + '<p class="asp-mx-n">Past the most a source has ever spent, this table still buys its leads at today\'s price, while the plan above '
      + "counts them dearer there, so these cells show less money than the plan itself needs for the same jobs.</p>";
    const beRow = d => rows.find(r => r.Matrix === "breakeven" && Math.abs(r.Row - d) < 1e-6);
    const be = d => { const c = beRow(d); return c ? c.Value : null; };
    const beTxt = d => { const c = beRow(d); return !c ? "—" : c.Value != null ? pct1(c.Value) : c.Note === "full" ? "crews full" : "never"; };
    const priceName = d => (Math.abs(d) < 1e-9 ? "Today's price" : (d > 0 ? "+" : "−") + Math.round(Math.abs(d) * 100) + "%");
    const head2 = "<tr><th>Price</th>" + prates.map(b => '<th class="num">' + pct(b) + (b === pNow ? "<small>≈ plan</small>" : "<small>booking</small>") + "</th>").join("")
      + '<th class="num">Needs<small>to match today</small></th></tr>';
    const body2 = prices.map(d => '<tr' + (Math.abs(d) < 1e-9 ? ' class="asp-mx-now"' : "") + "><td>" + priceName(d) + "</td>"
      + prates.map(b => {
        const c = at("price", d, b), v = c ? c.Value : null, full = c && c.Note === "full";
        return '<td class="num ' + (v == null ? "" : v >= meta.profit ? "asp-mx-lo" : "asp-mx-hi") + '"' + (full ? ' title="The crews are full: the extra bookings can\'t be moved"' : "")
          + ">" + kk(v) + (full ? "*" : "") + "</td>";
      }).join("") + '<td class="num"><b>' + beTxt(d) + "</b></td></tr>").join("");
    const cut = be(-0.1);
    const price2 ='<p class="asp-mx-p"><b>Profit a month after ads, before the $69k overhead, by price and booking rate.</b> A job bills about $'
      + int0(meta.bill) + " and costs about $" + int0(meta.cost) + " to do (crew, truck and the rest); a price change moves the bill, not the cost. "
      + "Today's price, as a steady month: " + kk(meta.profit)
      + (cut != null ? ". A 10% cut has to lift booking from " + pct1(meta.rate) + " to <b>" + pct1(cut) + "</b> just to earn the same"
        : beRow(-0.1) && beRow(-0.1).Note === "full" ? ". A 10% cut can't earn the same: the crews would be full first" : "")
      + ".</p>"
      + '<div class="asp-dp-wrap"><table class="asp-dp asp-mx-t"><thead>' + head2 + "</thead><tbody>" + body2 + "</tbody></table></div>"
      + '<p class="asp-mx-n">Green: more than today\'s ' + kk(meta.profit) + "; red: less. Needs: the booking rate that price must reach to earn today's "
      + kk(meta.profit) + " (crews full: not even with every crew busy). * the crews are full: more bookings can't be moved that month. "
      + "Every month is read on its own: the month's bookings are its jobs. Giga's version took $1,200 a job and 1,200 leads.</p>";
    return '<section class="asp-ov-row asp-dp-sec asp-mx"><div class="asp-ov-h"><b>Giga\'s two matrices, with our numbers</b><span>from his idea board, 2 December: '
      + esc(mLong(m)) + "</span></div>" + pills + price2
      // the money matrix reads each pushed source straight, so most cells sit on the same floor: folded (the design review, 4 Dec 2026)
      + '<details class="asp-more asp-op-fold" data-fold="mxmoney"' + (S.folds.mxmoney ? " open" : "") + "><summary>Ad money by booking rate and how full the crews are "
      + "(reads each pushed source at today's price, so many cells show the same money)</summary>" + money + "</details></section>";
  }
  function bindMx(host) {
    host.querySelectorAll("[data-mxm]").forEach(b => {
      b.onclick = () => {
        S.mxMonth = b.getAttribute("data-mxm");
        const box = host.querySelector(".asp-mx");
        if (box) { box.outerHTML = mxHtml(); bindMx(host); }
      };
    });
  }
  function bindOverview(host) {
    host.querySelectorAll("[data-ova]").forEach(b => {
      b.onclick = () => {
        S.ovArea = b.getAttribute("data-ova");
        const box = host.querySelector(".asp-ov");
        if (box) { box.outerHTML = overviewHtml(); bindOverview(host); }
      };
    });
  }

  /* the numbers he types: crews (per pool, behind a click), jobs a crew and salespeople, by month */
  function inputsHtml() {
    const cur = opCur(), can = opReady();
    const cc = m => (m === cur ? " asp-op-cur" : "");
    const row = (label, cell) => "<tr><th>" + label + "</th>" + OP_MONTHS.map(m => '<td class="num' + cc(m) + '">' + cell(m) + "</td>").join("") + "</tr>";
    const wait = x => (x.wait ? '<span class="asp-op-wait" title="Shows in the plan after the next hourly update">•</span>' : "");
    const box = (attr, x, m, label, mode) => '<input class="asp-op-in' + (x.typed ? " asp-op-typed" : "") + '" ' + attr + '="' + m + '" inputmode="' + mode + '" value="'
      + (x.typed ? esc(String(x.v)) : "") + '" placeholder="' + (x.def == null ? "" : esc(String(x.def))) + '" aria-label="' + label + ", " + esc(mLong(m)) + '"' + (can ? "" : " disabled") + ">" + wait(x);
    const crews = row("Crews", m => {
      const c = opCrewsAll(m);
      return '<button type="button" class="asp-op-cb' + (c.typed ? " asp-op-typed" : "") + (S.opEdit === m ? " on" : "") + '" data-opm="' + m + '" title="Change the crews of '
        + esc(mLong(m)) + ', by base"' + (can ? "" : " disabled") + ">" + (c.v == null ? "—" : n1(c.v)) + "</button>" + wait(c);
    });
    const edBases = opBases();
    const ed = S.opEdit ? '<div class="asp-op-ed" data-m="' + S.opEdit + '"><b>Crews in ' + esc(mLong(S.opEdit)) + "</b>" + (edBases.length ? edBases.map(b => {
      const c = opCrewsBase(S.opEdit, b.key), d = c.def;
      return "<label>" + esc(b.name) + ' <input class="asp-op-in" data-opp="' + esc(b.key) + '" inputmode="numeric" value="' + (c.typed ? esc(String(c.v)) : "")
        + '" placeholder="' + (d == null ? "" : esc(String(d))) + '"></label>';
    }) : OP_POOLS.map(p => {
      const c = opCrews(S.opEdit, p), d = c.def;
      return "<label>" + esc(OP_SAY[p]) + ' <input class="asp-op-in" data-opp="' + esc(p) + '" inputmode="numeric" value="' + (c.typed ? esc(String(c.v)) : "")
        + '" placeholder="' + (d == null ? "" : esc(String(d))) + '"></label>';
    })).join("") + '<button type="button" class="asp-btn asp-op-save">Save</button><button type="button" class="asp-btn asp-op-cancel">Cancel</button>'
      + '<span class="asp-faint">Leave a box empty for the default.</span></div>' : "";
    return '<h2 class="asp-h2">Your numbers</h2>'
      + '<p class="asp-lead">The plan runs from these. Type over any month; the plan is rebuilt with it in about a minute. Bold is typed, the rest is the default: '
      + "your crew ramp, 17 jobs a crew in December (we start late) and 20–26 after, and 9 salespeople now rising to 18 by April. A base's crews hold from the month you type them, with the new crews on top."
      + (can ? " Click a month's crews to set them by base. Every change is logged." : " Typing opens once the page's inputs are set up." + (S.inputsErr ? " (" + esc(S.inputsErr) + ")" : "")) + "</p>"
      + (S.rebuild ? '<div class="asp-op-rb">' + esc(S.rebuild.say) + "</div>" : "")
      + '<div class="asp-card"><div class="asp-scroll"><table class="asp-t asp-op-t"><thead><tr><th></th>'
      + OP_MONTHS.map(m => '<th class="num">' + esc(mShort(m)) + "</th>").join("") + "</tr></thead><tbody>"
      + crews + row("Jobs a crew", m => box("data-opf", opFloor(m), m, "Jobs a crew", "decimal")) + row("Salespeople", m => box("data-opd", opDesk(m), m, "Salespeople", "numeric"))
      + "</tbody></table></div>" + ed + "</div>";
  }

  function opHead() {
    // 3 Dec 2026, his words: "I want you to name it GigAI" (the page id stays operating-plan: access is keyed on it)
    return RSC.pageHeadHtml({ title: "GigAI", key: "operating-plan", chip: "The operating plan · Dec 2026 → Sep 2027 · updated hourly",
      sub: "The crews we plan, the jobs they need, what the plan brings, and each month's steps for crews, sales, ads and price.",
      howTitle: "How it's worked out", how: OP_HOW + HOW });
  }

  function standHtml() {
    const cur = opCur(), nxt = addM(cur, 1);
    const card = p => {
      const r = opRow(cur, p), c = opCrews(cur, p), f = opFloor(cur), need = opNeed(cur, p), pc = num(r.Pace), done = num(r["Jobs Actual"]);
      const short = need != null && pc != null ? need - Math.round(pc) : null;      // against the rounded pace it is shown beside
      const word = num(r["Pace Rough"]) === 1 ? "roughly" : "about";
      const tone = short == null ? "none" : short > 0.5 ? (short > 0.2 * need ? "bad" : "warn") : "ok";
      return '<section class="asp-op-card asp-op-' + tone + '"><h3>' + esc(OP_SAY[p]) + "</h3>"
        + '<div class="asp-op-big">' + (pc == null ? "Too early to tell" : "Heading for " + word + " " + int0(pc) + " jobs") + "</div>"
        + '<div class="asp-op-line">Needs <b>' + int0(need) + "</b>: " + (c.v == null ? "—" : n1(c.v)) + " crews × " + (f.v == null ? "—" : n1(f.v)) + " jobs a crew"
        + (short == null ? "" : short > 0.5 ? ' · <span class="asp-op-short">' + word + " " + int0(short) + " short</span>" : ' · <span class="asp-op-fine">on track</span>') + "</div>"
        + '<div class="asp-faint">' + int0(num(r["Booked Now"]) || 0) + " booked so far · " + int0(num(r["Booked LY"]) || 0) + " at this point last year, "
        + int0(num(r["Final LY"]) || 0) + " by the month's end" + (done ? " · " + int0(done) + " jobs done" : "")
        + (pc != null && word === "roughly" ? " · few bookings last year to go on, so the pace is rough" : "") + "</div></section>";
    };
    const next = OP_MONTHS.includes(nxt) ? '<p class="asp-op-next"><b>' + esc(mLong(nxt)) + " so far:</b> " + OP_POOLS.map(p => {
      const r = opRow(nxt, p);
      return esc(OP_SAY[p]) + " " + int0(num(r["Booked Now"]) || 0) + " booked (" + int0(num(r["Booked LY"]) || 0) + " at this point last year)";
    }).join(" · ") + ".</p>" : "";
    return '<h2 class="asp-h2">Where we stand · ' + esc(mLong(cur)) + '</h2><div class="asp-op-cards">' + OP_POOLS.map(card).join("") + "</div>" + next;
  }

  function weekHtml() {
    const rows = S.op.reads.filter(r => r.Text && r.Dept !== "Held");
    if (!rows.length) return "";
    const order = ["Operations", "Sales", "Marketing", "Price", "Finance"];
    const pos = x => (order.indexOf(x) < 0 ? order.length : order.indexOf(x));
    const depts = [...new Set(rows.map(r => r.Dept))].sort((x, y) => pos(x) - pos(y));
    return '<h2 class="asp-h2">This week</h2><div class="asp-op-week">' + depts.map(dp => '<div><div class="asp-pjh">' + esc(dp) + "</div>"
      + rows.filter(r => r.Dept === dp).map(r => {
        const lv = OP_LEVEL[r.Level] ? r.Level : "ok";
        return '<div class="asp-op-wl asp-op-l-' + lv + '"><span class="asp-op-tag">' + OP_LEVEL[lv] + "</span> " + esc(r.Text) + "</div>";
      }).join("") + "</div>").join("") + "</div>";
  }

  function opPoolHtml() {
    const c = (v, f) => '<td class="num">' + (f || int0)(v) + "</td>";
    const body = OP_MONTHS.map(m => OP_POOLS.concat(["All"]).map((p, i) => {
      const r = opRow(m, p);
      return "<tr" + (p === "All" ? ' class="asp-op-all"' : "") + "><td>" + (i === 0 ? "<b>" + esc(mShort(m)) + "</b>" : "") + "</td><td>" + esc(OP_SAY[p]) + "</td>"
        + c(num(r.Crews), n1) + c(num(r.Floor), n1) + c(num(r["Jobs Need"])) + c(num(r["Jobs Levers"])) + c(num(r["Book Need"])) + c(num(r["No Budget"])) + c(num(r.Angi), n1)
        + c(num(r["Paid Need"])) + c(num(r["Desk Rate"]), pct1) + c(num(r["Leads Need"])) + c(num(r["Leads Have"])) + c(num(r.Ads), moneyK) + c(num(r["Gap Jobs"])) + "</tr>";
    }).join("")).join("");
    return '<p class="asp-lead">As of the last hourly update. Bookings needed look ahead (half of a month\'s jobs are booked that month, the rest earlier). '
      + "“Jobs short” is what the bookings, the desk and the ad money in the plan leave open: what price or more leads would have to cover.</p>"
      + '<div class="asp-card"><div class="asp-scroll"><table class="asp-t asp-op-pm"><thead><tr><th>Month</th><th>Pool</th><th class="num">Crews</th><th class="num">Jobs a crew</th>'
      + '<th class="num">Jobs needed</th><th class="num">Levers bring</th><th class="num">Bookings needed</th><th class="num">No ad money</th><th class="num">Angi</th>'
      + '<th class="num">Paid needed</th><th class="num">Booking rate</th><th class="num">Leads needed</th><th class="num">Leads coming</th><th class="num">Ad money</th>'
      + '<th class="num">Jobs short</th></tr></thead><tbody>' + body + "</tbody></table></div></div>";
  }

  function opAdsHtml() {
    const cur = opCur(), by = {};
    S.op.ads.forEach(a => {
      const k = a.Platform + "|" + a.State;
      (by[k] = by[k] || { p: a.Platform, s: a.State, now: num(a["Spend Now"]) || 0, m: {} }).m[a.Month] = a;
    });
    const plan = (x, m) => num((x.m[m] || {})["Spend Plan"]) || 0;
    const rows = Object.values(by).filter(x => Math.max(x.now, ...OP_MONTHS.map(m => plan(x, m))) >= 100)
      .sort((x, y) => String(x.p).localeCompare(String(y.p)) || String(x.s).localeCompare(String(y.s)));
    if (!rows.length) return '<p class="asp-lead">No ad rows yet.</p>';
    const cell = (x, m) => {
      const a = x.m[m] || {}, mu = num(a.Mult), v = plan(x, m);
      const cls = a.Cap === "test" ? "asp-op-test" : mu != null && mu > 1.001 ? "asp-up" : mu != null && mu < 0.999 ? "asp-down" : "";
      return '<td class="num' + (m === cur ? " asp-op-cur" : "") + '"' + (a.Why ? ' title="' + esc(mShort(m) + ": " + a.Why) + '"' : "") + ">"
        + (cls ? '<span class="' + cls + '">' + moneyK(v) + "</span>" : moneyK(v)) + "</td>";
    };
    const body = rows.map(x => "<tr><td><b>" + esc(x.p) + "</b></td><td>" + esc(x.s === "All" ? "All states" : x.s) + '</td><td class="num">' + moneyK(x.now) + "</td>"
      + OP_MONTHS.map(m => cell(x, m)).join("") + '<td class="asp-op-why">' + esc((x.m[cur] || {}).Why || "") + "</td></tr>").join("");
    const foot = '<tr><td colspan="2">Total</td><td class="num">' + moneyK(rows.reduce((s, x) => s + x.now, 0)) + "</td>"
      + OP_MONTHS.map(m => '<td class="num">' + moneyK(rows.reduce((s, x) => s + plan(x, m), 0)) + "</td>").join("") + "<td></td></tr>";
    return '<p class="asp-lead">The ad money in the plan, by month. Green is a raise against that month\'s usual level, orange a cut, blue a Google test raise. '
      + "The last column is " + esc(mShort(cur)) + "'s reason; hover a month for its own. A recommendation for marketing only.</p>"
      + '<div class="asp-card"><div class="asp-scroll"><table class="asp-t asp-op-ads"><thead><tr><th>Platform</th><th>State</th><th class="num">Today</th>'
      + OP_MONTHS.map(m => '<th class="num">' + esc(mShort(m)) + "</th>").join("") + "<th>Why (" + esc(mShort(cur)) + ")</th></tr></thead><tbody>" + body
      + "</tbody><tfoot>" + foot + "</tfoot></table></div></div>";
  }

  function bindOp(host) {
    const keep = () => { const y = window.scrollY; paint(host); window.scrollTo(0, y); };
    const parse = s => { const t = String(s == null ? "" : s).replace(/[,\s]/g, ""); if (!t) return null; const f = Number(t); return isFinite(f) ? f : NaN; };
    const save = async bodies => {
      let ok = false;
      try { for (const b of bodies) await opApi(b); ok = bodies.length > 0; }
      catch (e) { alert("That wasn't saved: " + e.message); }
      await loadInputs();                 // read back what the table holds now, saved or not
      if (ok) opRebuildSoon(host);
      keep();
    };
    host.querySelectorAll(".asp-op-cb").forEach(b => b.onclick = () => {
      const m = b.getAttribute("data-opm");
      S.opEdit = S.opEdit === m ? null : m;
      keep();
      const first = host.querySelector(".asp-op-ed input");
      if (first) first.focus();
    });
    host.querySelectorAll("input[data-opf]").forEach(inp => inp.onchange = () => {
      const m = inp.getAttribute("data-opf"), v = parse(inp.value);
      if (v !== null && (isNaN(v) || v < 5 || v > 40)) { inp.setCustomValidity("Jobs a crew is a number from 5 to 40"); inp.reportValidity(); return; }
      inp.setCustomValidity("");
      if (v === opTyped("floor", m, "")) return;
      save([{ kind: "floor", month: m, pool: "", value: v }]);
    });
    host.querySelectorAll("input[data-opd]").forEach(inp => inp.onchange = () => {
      const m = inp.getAttribute("data-opd"), v = parse(inp.value);
      if (v !== null && (isNaN(v) || v < 0 || v > 60 || v !== Math.round(v))) { inp.setCustomValidity("Salespeople is a whole number from 0 to 60"); inp.reportValidity(); return; }
      inp.setCustomValidity("");
      if (v === opTyped("desk", m, "")) return;
      save([{ kind: "desk", month: m, pool: "", value: v }]);
    });
    const ed = host.querySelector(".asp-op-ed");
    if (!ed) return;
    ed.querySelector(".asp-op-cancel").onclick = () => { S.opEdit = null; keep(); };
    ed.querySelector(".asp-op-save").onclick = () => {
      const m = ed.getAttribute("data-m"), bodies = [];
      for (const inp of ed.querySelectorAll("input[data-opp]")) {
        const p = inp.getAttribute("data-opp"), v = parse(inp.value);
        if (v !== null && (isNaN(v) || v < 0 || v > 80 || v !== Math.round(v))) { inp.setCustomValidity("Crews is a whole number from 0 to 80"); inp.reportValidity(); return; }
        inp.setCustomValidity("");
        if (v !== opTyped("crews", m, p)) bodies.push({ kind: "crews", month: m, pool: p, value: v });
      }
      S.opEdit = null;
      save(bodies);
    };
  }

  /* 3 Dec 2026, his "crew size did not update": a typed number used to wait for the hourly run. Now, 3 seconds after the
     last change, the page asks the bridge to rebuild the plan (the loader's op-plan route, about a minute), then watches
     the data stamp and reloads the plan when it moves. While a data run holds the pipeline it asks again every minute. */
  async function opStamp() {
    try { const s = await ZTZ.api("/api/_stats?t=" + Date.now()); return (s && s.marker) || null; } catch (e) { return null; }
  }
  function opRebuildSay(host, say) {
    S.rebuild = say ? { say } : null;
    const el = host.querySelector(".asp-op-rb");
    if (el && say) { el.textContent = say; return; }
    const y = window.scrollY; paint(host); window.scrollTo(0, y);
  }
  function opRebuildSoon(host) {
    clearTimeout(S.rbTimer); clearTimeout(S.rbPoll);
    opRebuildSay(host, "Saved. The plan is rebuilt with it in a moment…");
    S.rbTimer = setTimeout(() => opRebuild(host, 0), 3000);
  }
  async function opRebuild(host, tries) {
    const was = await opStamp();
    let r = "failed";
    try { r = (await opApi({ rebuild: true })).rebuild || "failed"; } catch (e) { r = "failed"; }
    if (r === "busy") {
      if (tries >= 45) { opRebuildSay(host, "Saved. A data update was running the whole time: the plan takes your numbers at the next hourly update."); return; }
      opRebuildSay(host, "Saved. A data update is running now; the plan is rebuilt with your numbers as soon as it ends.");
      S.rbPoll = setTimeout(() => opRebuild(host, tries + 1), 60000);
      return;
    }
    if (r !== "started") { opRebuildSay(host, "Saved. The plan couldn't be rebuilt now, so it takes your numbers at the next hourly update."); return; }
    opRebuildSay(host, "Saved. Rebuilding the plan with your numbers (about a minute)…");
    const t0 = Date.now();
    const watch = async () => {
      const now = await opStamp();
      if (now && now !== was) {
        S.rebuild = null;
        RS.refresh(true);                 // a fresh data stamp: the cached one is up to 5 minutes old
        const y = window.scrollY;
        await PAGE.render(host);
        window.scrollTo(0, y);
        return;
      }
      if (Date.now() - t0 > 4 * 60000) { opRebuildSay(host, "Saved. The rebuild is taking longer than usual; reload the page in a few minutes."); return; }
      S.rbPoll = setTimeout(watch, 10000);
    };
    S.rbPoll = setTimeout(watch, 20000);
  }

  function foldBind(host) {
    host.querySelectorAll("details.asp-more").forEach(el => el.addEventListener("toggle", () => {
      const k = el.getAttribute("data-fold");
      if (k === "goals") S.goalsOpen = el.open; else if (k === "more") S.moreOpen = el.open; else S.folds[k] = el.open;
    }));
  }

  function openChannel(host, fam, scroll) {
    S.open = S.open === fam && !scroll ? null : fam;
    S.moreOpen = true;                  // the channel's proof lives in the folded analysts' part
    S.folds.mkt = true;                 // which sits inside the marketing detail
    try { S.open ? sessionStorage.setItem(LS, S.open) : sessionStorage.removeItem(LS); } catch (e) { /* none */ }
    paint(host);
    if (S.open) { const el = host.querySelector(".asp-open"); if (el) el.scrollIntoView({ block: scroll ? "start" : "nearest", behavior: "smooth" }); }
  }

  /* ---------------------------------------------------------------- the department tabs (3 Dec 2026)
     His words: "i need on top additional menus for each department, like what should dispatch do, what should marketing
     do and etc", and "hide and remove extra stuff"; "Yes, build it" on the drawing. A tab per department, every one
     reading the bases picked and one month, each opening with what that department does that month. The tab is kept for
     the visit and in the address (#page=operating-plan&tab=marketing). */
  // 4 Dec 2026, his words: "i missed the whole plan in one thing now": the whole plan, every department on one page, first
  const OP_TABS = [["all", "Whole plan"], ["monday", "This Monday"], ["overview", "Overview"], ["dispatch", "Dispatch and crews"], ["sales", "Sales"], ["marketing", "Marketing"], ["hr", "HR"], ["finance", "Finance"], ["analysis", "Analysis"]];
  const OP_TAB_DEPT = { dispatch: ["Operations"], sales: ["Sales"], marketing: ["Marketing"], hr: [], finance: ["Finance", "Price"] };
  function opTab() {
    const ok = k => OP_TABS.some(t => t[0] === k);
    const h = (location.hash.match(/[#&]tab=([\w-]+)/) || [])[1];
    if (ok(h)) return (S.tab = h);                       // a link names its tab (Fable, 3 Dec 2026: the visit's tab won)
    if (ok(S.tab)) return S.tab;
    try { const v = sessionStorage.getItem("gigai.tab"); if (ok(v)) return (S.tab = v); } catch (e) { /* none */ }
    return (S.tab = "all");
  }
  function opMonth() {
    if (OP_MONTHS.includes(S.tabMonth)) return S.tabMonth;
    return OP_MONTHS.includes(opCur()) ? opCur() : OP_MONTHS[0];
  }
  function tabsHtml(tab) {
    return '<div class="asp-tabs" role="tablist" aria-label="Departments">' + OP_TABS.map(([k, t]) => '<button type="button" role="tab" class="asp-tabb' + (k === tab ? " on" : "")
      + '" id="opTab-' + k + '" aria-selected="' + (k === tab) + '" aria-controls="opTabPanel" data-tab="' + k + '">' + esc(t) + "</button>").join("") + "</div>";
  }
  function monthPickHtml(m, cur) {
    return '<div class="asp-mp"><span class="asp-mp-h">Month</span><div class="asp-ov-pills" role="group" aria-label="Month">' + OP_MONTHS.map(x => '<button type="button" class="asp-ov-pill'
      + (x === m ? " on" : "") + '" data-tm="' + x + '">' + esc(mShort(x)) + (x === cur ? " · now" : "") + "</button>").join("") + "</div></div>";
  }
  /* "What to do in <month>": the department's steps for the bases picked, and this week's lines when it is this month */
  function todoHtml(tab, m, cur) {
    const i = OP_MONTHS.indexOf(m), sel = opSel(), bs = opBases().filter(b => !sel || sel.includes(b.key)), next = OP_MONTHS[i + 1];
    const li = [];
    if (tab === "dispatch") {
      crewLines(m, i).forEach(t => li.push(step("Crews", "ops", t)));
      bs.forEach(b => {
        const c = opCrewsBase(m, b.key).v || 0, p = i ? opCrewsBase(OP_MONTHS[i - 1], b.key).v || 0 : num(opBaseRow(m, b.key)["Crews Now"]) || 0;
        if (c - p > 0.01) li.push(step("Crews", "ops", b.name + ": " + n1(c - p) + " new crew" + (c - p > 1.01 ? "s" : "") + " start" + (c - p > 1.01 ? "" : "s") + " (" + n1(c) + " in all)"));
      });
      bs.map(b => [b, opNums(m, [b.key])]).filter(([b, x]) => x.need > 0 && x.short > 0.5).sort((u, v) => v[1].short - u[1].short).slice(0, 6).forEach(([b, x]) =>
        li.push(step("Jobs", "ops", b.name + ": " + n1(x.crews) + (Math.abs(x.crews - 1) < 0.01 ? " crew needs " : " crews need ") + int0(x.need) + " jobs; its area brings about "
          + int0(x.brings) + ", " + int0(x.short) + " short")));
    } else if (tab === "sales") {
      salesLines(m, i, cur).forEach(t => li.push(step("Sales", "sales", t)));
      li.push(step("Sales", "sales", "Give every qualified lead a quote: a lead with no quote never books"));
    } else if (tab === "marketing") {
      if (searchLine(m, i)) li.push(step("Ads", "ads", searchLine(m, i)));
      adLines(adChanges(m, i)).forEach(t => li.push(step("Ads", "ads", t)));
      const push = bs.filter(b => opBaseStep(m, b.key) === "push" && (opCrewsBase(m, b.key).v || 0) > 0);
      if (push.length) li.push(step("Ads", "ads", "Push the accounts of " + listAnd(push.map(b => b.name)) + ": their crews' areas bring under 85% of what they need"));
    } else if (tab === "hr" && next) {
      const tot = (mm, br) => bs.filter(b => b.branch === br).reduce((t, b) => t + (opCrewsBase(mm, b.key).v || 0), 0);
      const main = tot(next, "Main") - tot(m, "Main"), kol = tot(next, "Kolbaia") - tot(m, "Kolbaia");
      const where = bs.filter(b => b.branch === "Main").map(b => [b, (opCrewsBase(next, b.key).v || 0) - (opCrewsBase(m, b.key).v || 0)]).filter(x => x[1] > 0.01);
      if (main > 0.01) li.push(step("HR", "ops", "Recruit " + n1(main) + " foremen now for " + mLong(next) + " (" + where.map(([b, d]) => b.name + " +" + n1(d)).join(", ") + ") and about "
        + int0(main * OP_HELPERS) + " helpers"));
      if (kol > 0.01) li.push(step("HR", "ops", "Kolbaia hires his own " + n1(kol) + " for " + mLong(next) + "; nothing for HR"));
      const d0 = opDesk(m).v, d1 = opDesk(next).v;
      if (d0 != null && d1 != null && d1 > d0) li.push(step("HR", "sales", "Recruit " + int0(d1 - d0) + " salespeople now to start in " + mLong(next) + " (" + int0(d1) + " on the desk)"));
    } else if (tab === "finance") {
      const r = opRow(m, "All"), now = Object.values(adMap(m, "Spend Now")).reduce((t, x) => t + x.t, 0);
      li.push(step("Money", "price", "Ad money " + kk(num(r.Ads)) + " this month (today's level " + kk(now) + ")"));
      if (num(r["Profit Levers"]) != null) li.push(step("Money", "price", "Profit about " + kk(num(r["Profit Levers"])) + " after ads and $69k of overhead"));
      if (num(r["Return Plan"]) != null) li.push(step("Money", "price", "Billed per $1 of ads about " + n1(num(r["Return Plan"])) + "×" + (num(r["Return LY"]) != null ? " (last year " + n1(num(r["Return LY"])) + "×)" : "")));
      if (OP_PRICE[m]) li.push(step("Price", "price", OP_PRICE[m], "planned"));
    }
    if (tab === "hr" && !li.length) li.push(step("HR", "ops", next ? "No new crews or salespeople to recruit for " + mLong(next) : "The plan ends in " + mLong(m)));
    const reads = m === cur ? S.op.reads.filter(r => r.Text && (OP_TAB_DEPT[tab] || []).includes(r.Dept)) : [];
    const wk = reads.map(r => { const lv = OP_LEVEL[r.Level] ? r.Level : "ok"; return '<div class="asp-op-wl asp-op-l-' + lv + '"><span class="asp-op-tag">' + OP_LEVEL[lv] + "</span> " + esc(r.Text) + "</div>"; }).join("");
    return '<section class="asp-todo"><h2>What to do in ' + esc(mLong(m)) + "</h2>" + (li.length ? '<ul class="asp-pl-steps">' + li.join("") + "</ul>" : '<p class="asp-lead">Nothing new this month.</p>')
      + (wk ? '<div class="asp-todo-wk"><div class="asp-pjh">This week</div>' + wk + "</div>" : "") + "</section>";
  }
  /* each base that month: its crews, what they need, what its own area brings, the short and its step */
  /* each base this month (3 Dec 2026, his "the crew is not 'tied' to a base ... the job will be more expensive, less
     profitable but it will keep foreman fed"): its crews, what they need, what its own area brings, what its crews do (its
     own area's jobs they're nearest to, plus jobs from other areas within reach, across the NJ/PA line too), the extra
     drive those cost, and the short */
  function baseTableHtml(m) {
    const sel = opSel(), bs = opBases().filter(b => !sel || sel.includes(b.key));
    if (!bs.length) return "";
    const has = ((S.op && S.op.base) || []).some(r => r.Kind === "plan" && num(r["Jobs Served"]) != null);
    let tDrive = 0, tOther = 0;
    const body = bs.map(b => {
      const r = opBaseRow(m, b.key), c = opCrewsBase(m, b.key).v || 0, by = r["Served By"], x = opNums(m, [b.key]);
      const own = num(r.Jobs), does = has ? num(r["Jobs Served"]) : null, oth = num(r["Jobs Other Areas"]), drv = num(r["Drive Cost"]);
      if (c) { tDrive += drv || 0; tOther += oth || 0; }
      return "<tr><td><b>" + esc(b.name) + '</b> <span class="asp-faint">' + esc(OP_BRANCH_SAY[b.branch] || "") + '</span></td><td class="num">' + (c ? n1(c) : "—")
        + '</td><td class="num">' + (c ? int0(x.need) : "—") + '</td><td class="num">' + int0(own) + "</td>"
        + '<td class="num">' + (c && does != null ? "<b>" + int0(does) + "</b>" : "—") + '</td><td class="num">' + (c && oth != null && oth >= 0.5 ? int0(oth) : "—")
        + '</td><td class="num">' + (c && drv != null && drv >= 50 ? money(drv) : "—") + "</td>"
        + '<td class="num">' + (c ? (x.short > 0.5 ? '<span class="asp-neg">' + int0(x.short) + "</span>" : "covered") : "—") + "</td><td>"
        + (by ? '<span class="asp-faint">worked from ' + esc((opBases().find(z => z.key === by) || {}).name || by) + "</span>"
          : '<span class="asp-step" style="--c:' + OP_PUSH_COL[opBaseStep(m, b.key)] + '">' + esc(OP_PUSH_SAY[opBaseStep(m, b.key)]) + "</span>") + "</td></tr>";
    }).join("");
    return '<section class="asp-ov-row"><div class="asp-ov-h"><b>Each base in ' + esc(mLong(m)) + "</b><span>its crews, the jobs they need, what its own area brings "
      + "(each lead's pickup zip) and what its crews do: each zip goes to the nearest crews within " + int0(OP_REACH) + " miles, from any area, across the NJ/PA line too; "
      + "a zip with no crews that near is worked by the base that works its area. "
      + "A job from another area is quoted from that area's base, so the extra drive is ours (about $" + OP_DRIVE.toFixed(2) + " a mile each way, an assumption)</span></div>"
      + '<div class="asp-scroll"><table class="asp-t"><thead><tr><th>Base</th><th class="num">Crews</th><th class="num">Jobs needed</th><th class="num">Its area brings</th>'
      + '<th class="num">Its crews do</th><th class="num">From other areas</th><th class="num">Extra drive</th><th class="num">Short</th><th>Step</th></tr></thead><tbody>' + body
      + "</tbody></table></div>"
      + (has && tOther >= 0.5 ? '<p class="asp-lead">Crews working other areas this month: about <b>' + int0(tOther) + "</b> jobs, <b>" + money(tDrive)
        + "</b> of extra drive (less profit per job, crews fed).</p>" : "") + "</section>";
  }
  const OP_REACH = 45, OP_DRIVE = 2.5;     // src/op_plan.py CREW_REACH_MILES and DRIVE_PER_MILE
  /* salespeople to recruit, month by month (the HR side of the desk) */
  function hrSalesHtml() {
    const ms = OP_MONTHS, dk = i => (i >= 0 && i < ms.length ? opDesk(ms[i]).v || 0 : 0), add = i => (i > 0 ? Math.max(0, dk(i) - dk(i - 1)) : 0);
    const row = (label, f) => "<tr><td>" + label + "</td>" + ms.map((m, i) => '<td class="num">' + f(i) + "</td>").join("") + "</tr>";
    return '<section class="asp-ov-row asp-dp-sec"><div class="asp-ov-h"><b>Salespeople</b><span>HR recruits a month before each start</span></div>'
      + '<div class="asp-dp-wrap"><table class="asp-dp"><thead><tr><th></th>' + ms.map(m => '<th class="num">' + esc(mShort(m)) + "</th>").join("") + "</tr></thead><tbody>"
      + row("On the desk", i => int0(dk(i))) + row("New ones start", i => (add(i) ? "+" + int0(add(i)) : "—")) + row("HR recruits", i => (add(i + 1) ? int0(add(i + 1)) : "—"))
      + "</tbody></table></div></section>";
  }
  /* HOW WE CLOSE THE GAP (4 Dec 2026, his words: "the numbers are very low, i need to push the stuff and make the numbers
     like what are we doing"): the plan re-run lever by lever, each line on top of the one before; the first three are the
     plan, the sales lines are the salespeople's targets on top. Every base together. */
  /* THE MONTH DAY BY DAY (4 Dec 2026, his words: "yes add the december tracker to gigai" and "i dont follow with last
     years increments"): bookings for this month's moves, booked by each day, against what the crews need (the dashed
     path: from today to the need along last year's late-booking shape); last year's same month only as a grey line. For
     the bases picked. */
  function trackHtml() {
    const T = (S.op && S.op.track) || [];
    if (!T.length) return "";
    const sel = opSel(), m = T[0].Month, keys = sel ? sel : ["All"];
    const val = (kind, day) => { let t = 0, any = false; keys.forEach(b => { const r = T.find(x => x.Base === b && x.Kind === kind && num(x.Day) === day);
      if (r) { t += num(r.Booked) || 0; any = true; } }); return any ? t : null; };
    const days = [...new Set(T.map(r => num(r.Day)))].sort((a, b) => a - b), last = days[days.length - 1];
    const nowDays = [...new Set(T.filter(r => r.Kind === "now").map(r => num(r.Day)))], today = Math.max(...nowDays);
    // last year up to the day before today's date: today isn't over, and the month table's pace counts last year the same
    // way (Fable, 3 Dec 2026: last year's whole day 3 against our part of it read 119 here and 108 there); the days left
    // include today
    const need = val("need", 0), have = val("now", today), lyEnd = val("ly", last), lyToday = val("ly", today - 1);
    if (have == null) return "";
    const left = need != null ? Math.max(0, need - have) : null, rest = Math.max(1, last - today + 1);
    const lyRest = lyEnd != null && lyToday != null ? lyEnd - lyToday : null;
    const W = 640, H = 210, pad = 46, top = Math.max(need || 0, lyEnd || 0, have) * 1.1 || 1;
    const x = d => pad + (W - pad - 8) * d / last, y = v => H - 22 - (H - 34) * v / top;
    const line = (kind, from, to) => { const pts = []; for (let d = from; d <= to; d++) { const v = val(kind, d); if (v != null) pts.push(x(d).toFixed(1) + "," + y(v).toFixed(1)); } return pts.join(" "); };
    const hl = (v, cls, label) => v == null ? "" : '<line class="' + cls + '" x1="' + pad + '" x2="' + (W - 8) + '" y1="' + y(v).toFixed(1) + '" y2="' + y(v).toFixed(1) + '"/>'
      + '<text class="asp-tr-lbl" x="' + (pad + 4) + '" y="' + (y(v) - 4).toFixed(1) + '">' + esc(label) + "</text>";
    // the days along the bottom (the line starts with what was booked before the month began), a scale up the side
    const ticks = [1, 8, 15, 22, last].filter((d, i, a) => a.indexOf(d) === i).map(d => '<text class="asp-tr-ax" x="' + x(d).toFixed(1) + '" y="' + (H - 6) + '" text-anchor="middle">'
      + d + "</text>").join("")
      + [0, Math.round(top / 2 / 10) * 10, Math.round(top / 1.1 / 10) * 10].filter((v, i, a) => a.indexOf(v) === i).map(v => '<line class="asp-tr-grid" x1="' + pad + '" x2="' + (W - 8)
        + '" y1="' + y(v).toFixed(1) + '" y2="' + y(v).toFixed(1) + '"/><text class="asp-tr-ax" x="' + (pad - 6) + '" y="' + (y(v) + 4).toFixed(1) + '" text-anchor="end">' + int0(v) + "</text>").join("");
    const svg = '<svg class="asp-tr-svg" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Bookings for ' + esc(mLong(m)) + ' moves, day by day, against what the crews need">'
      + hl(need, "asp-tr-need", "The crews need " + int0(need) + " bookings") + hl(lyEnd, "asp-tr-lyl", "Last year's " + mShort(m) + ": " + int0(lyEnd))
      + '<polyline class="asp-tr-ly" points="' + line("ly", 0, last) + '"/>'
      + (need != null ? '<polyline class="asp-tr-path" points="' + line("path", today, last) + '"/>' : "")
      + '<polyline class="asp-tr-now" points="' + line("now", 0, today) + '"/>'
      + '<circle class="asp-tr-dot" cx="' + x(today).toFixed(1) + '" cy="' + y(have).toFixed(1) + '" r="4"><title>' + esc("Day " + today + ": " + int0(have) + " booked") + "</title></circle>"
      + ticks + "</svg>";
    // by base: the bases picked (every base with a need when none is picked)
    // a booking counts at the base whose crews work its zip, so an area with no crews has no row of its own
    const bs = opBases().filter(b => (!sel || sel.includes(b.key)) && T.some(r => r.Base === b.key));
    const g = (b, kind, day) => { const r = T.find(x => x.Base === b && x.Kind === kind && num(x.Day) === day); return r ? num(r.Booked) : null; };
    const brow = b => { const n = g(b.key, "need", 0), h = g(b.key, "now", today) || 0, l = g(b.key, "ly", today - 1), still = n != null ? Math.max(0, n - h) : null;
      return "<tr><td>" + esc(b.name) + '</td><td class="num">' + (n != null ? int0(n) : "—") + '</td><td class="num"><b>' + int0(h) + '</b></td><td class="num">' + (l != null ? int0(l) : "—")
        + '</td><td class="num">' + (still != null ? int0(still) : "—") + '</td><td class="num">' + (still != null ? n1(still / rest) : "—") + "</td></tr>"; };
    const say = need != null
      ? "<b>" + int0(have) + "</b> booked so far for " + esc(mLong(m)) + " moves; the crews need <b>" + int0(need) + "</b>, so <b>" + int0(left) + "</b> to go: about <b>"
        + n1(left / rest) + " a day</b> for the rest of the month" + (lyRest != null ? " (last year these days brought " + n1(lyRest / rest) + " a day)" : "") + "."
      : "<b>" + int0(have) + "</b> booked so far for " + esc(mLong(m)) + " moves.";
    return '<section class="asp-ov-row asp-tr"><div class="asp-ov-h"><b>' + esc(mLong(m)) + " day by day</b><span>bookings for this month's moves, by the day they were booked, "
      + "against the crews' need (dashed: the path from today); last year's month in grey; " + (sel ? "the bases picked" : "every base") + "</span></div>"
      + '<p class="asp-lead">' + say + " A booking now is mostly a move later this month or next; what fills this month is how many of this week's leads book.</p>"
      + svg + (bs.length ? '<div class="asp-scroll"><table class="asp-t asp-tr-t"><thead><tr><th>Base</th><th class="num">Need</th><th class="num">Booked</th>'
      + '<th class="num">Last year, same point</th><th class="num">Still to book</th><th class="num">A day</th></tr></thead><tbody>' + bs.map(brow).join("") + "</tbody></table></div>" : "")
      + "</section>";
  }
  function leversHtml() {
    const L = (S.op && S.op.lev) || [];
    if (!L.length) return "";
    const ms = OP_MONTHS, by = {};
    L.forEach(r => { by[r.Lever + "|" + r.Month] = r; });
    const keys = [...new Set(L.slice().sort((a, b) => (a.Pos || 0) - (b.Pos || 0)).map(r => r.Lever))];
    const lab = k => (L.find(r => r.Lever === k) || {}).Label || k, inPlan = k => num((L.find(r => r.Lever === k) || {})["In Plan"]) === 1;
    const jobs = (k, m) => num((by[k + "|" + m] || {}).Jobs), ads = k => ms.reduce((t, m) => t + (num((by[k + "|" + m] || {}).Ads) || 0), 0);
    const need = m => num((by[keys[0] + "|" + m] || {})["Jobs Need"]);
    const tot = f => ms.reduce((t, m) => t + (f(m) || 0), 0);
    const planK = keys.filter(inPlan).pop();
    const cell = v => '<td class="num">' + (v == null ? "—" : int0(v)) + "</td>";
    const row = (k, i) => {
      const prev = i ? keys[i - 1] : null, add = prev ? tot(m => jobs(k, m)) - tot(m => jobs(prev, m)) : null;
      return '<tr class="' + (k === planK ? "asp-lv-plan" : inPlan(k) ? "" : "asp-lv-goal") + '"><td>' + esc(lab(k)) + (k === planK ? " <b>= the plan</b>" : "")
        + "</td>" + ms.map(m => cell(jobs(k, m))).join("") + '<td class="num"><b>' + int0(tot(m => jobs(k, m))) + "</b>"
        + (add != null ? ' <small class="asp-muted">' + (add >= 0 ? "+" : "") + int0(add) + "</small>" : "") + '</td><td class="num">' + kk(ads(k)) + "</td></tr>";
    };
    const short = k => tot(m => Math.max(0, (need(m) || 0) - (jobs(k, m) || 0)));
    const last = keys[keys.length - 1];
    const gapCell = (k, m) => { const g = Math.max(0, (need(m) || 0) - (jobs(k, m) || 0)); return '<td class="num">' + (g > 0.5 ? '<span class="asp-neg">' + int0(g) + "</span>" : "—") + "</td>"; };
    const shortRow = (label, k) => '<tr class="asp-lv-short"><td>' + esc(label) + "</td>" + ms.map(m => gapCell(k, m)).join("")
      + '<td class="num"><b class="asp-neg">' + int0(short(k)) + "</b></td><td></td></tr>";
    return '<section class="asp-ov-row"><div class="asp-ov-h"><b>How we close the gap</b><span>the jobs each push adds, December to September, every base '
      + "together; the plan first, then the path to the need: new sources to test and the salespeople's targets</span></div>"
      + '<div class="asp-scroll"><table class="asp-t asp-lv"><thead><tr><th>What we do</th>' + ms.map(m => '<th class="num">' + esc(mShort(m)) + "</th>").join("")
      + '<th class="num">Dec–Sep</th><th class="num">Ad money</th></tr></thead><tbody>' + keys.map(row).join("")
      + '<tr class="asp-lv-need"><td><b>What the crews need</b></td>' + ms.map(m => cell(need(m))).join("") + '<td class="num"><b>' + int0(tot(need)) + "</b></td><td></td></tr>"
      + shortRow("Still short with the plan", planK) + (last !== planK ? shortRow("Still short with every line", last) : "")
      + "</tbody></table></div>"
      + '<p class="asp-lead">With the plan the crews are short about <b>' + int0(short(planK)) + "</b> jobs over the ten months; with the new sources and every sales target met, about <b>"
      + int0(short(last)) + "</b>. The rest has to come from price (cheaper winter moves where the crews are short), new lead sources, or fewer crews. "
      + "Google Local is pushed until one more job costs the move's price: its leads get dearer (they ran $90 in November), which the crews being short is worth. "
      + "Past the money a platform has shown it can take, each step buys fewer jobs per dollar: these are bets, and the hourly update shows "
      + "whether they come in. December barely moves: the month is under way.</p></section>";
  }
  /* REVIEWS BY LISTING (4 Dec 2026, his words: "the reviews plan needs to be more detailed. for each account we need to plan
     reviews, and we need to make sure that we plan yelp increase"). Each review line (a Google listing per state, Yelp per
     state, the company-wide sites) from mart_opplan_reviews: its total today, its next goal and what it needs a month to
     get there, against what the plan's jobs bring at its own rate per job; Yelp a target of its own. The bases picked
     narrow the state lines to their areas' states; the company-wide sites always show. */
  const OP_BASE_STATES = { "Tinton Falls": ["NJ"], Bridgewater: ["NJ"], Oakland: ["NJ", "NY"], Brooklyn: ["NY", "NJ"], Farmingdale: ["NY"],
    Exton: ["PA", "DE", "MD"], Montgomery: ["MD", "VA", "DE"], "New Haven": ["CT", "MA"], Norwood: ["MA", "RI", "CT"] };
  function reviewsHtml(m) {
    const R = (S.op && S.op.rv) || [];
    if (!R.length) return "";
    const sel = opSel(), sts = sel ? new Set(sel.flatMap(b => OP_BASE_STATES[b] || [])) : null;
    const lines = [...new Set(R.map(r => r.Line))];
    const row1 = ln => R.find(r => r.Line === ln) || {};
    const at = (ln, mm) => R.find(r => r.Line === ln && r.Month === mm) || {};
    const winter = OP_MONTHS.filter(x => x < OP_SEASON_FROM), season = OP_MONTHS.filter(x => x >= OP_SEASON_FROM);
    const avg = (ln, ms, k) => { const xs = ms.map(x => num(at(ln, x)[k])).filter(v => v != null); return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null; };
    const group = ln => { const p = row1(ln).Platform; return p === "Google" ? 0 : p === "Yelp" ? 1 : 2; };
    const show = lines.filter(ln => { const st = row1(ln).State; return !st || !sts || sts.has(st); })
      .filter(ln => num(row1(ln)["Total Now"]) != null || num(row1(ln).Goal) != null || (avg(ln, OP_MONTHS, "Reviews Plan") || 0) >= 0.5)
      .sort((a, b) => group(a) - group(b) || (num(row1(b)["Total Now"]) || 0) - (num(row1(a)["Total Now"]) || 0));
    const head = ["Google listings", "Yelp", "Other review sites"];
    let last = -1;
    const body = show.map(ln => {
      const r = row1(ln), mo = at(ln, m), total = num(r["Total Now"]), goal = num(r.Goal), gm = r["Goal Month"];
      const plan = num(mo["Reviews Plan"]), target = num(mo["Reviews Target"]), need = num(mo["Needed A Month"]);
      const left = gm ? OP_MONTHS.filter(x => x >= opCur() && x < gm) : [];
      // what the listing gets by its goal month: the plan's reviews, Yelp's target from the month it starts (Fable, 3 Dec
      // 2026: Yelp read short on today's rate though the page asks for its target); a listing nobody is asked for after
      // a move (no reviews in 6 months) isn't short, it isn't planned
      const got = x => { const r2 = at(ln, x), t = num(r2["Reviews Target"]); return t != null ? t : num(r2["Reviews Plan"]) || 0; };
      const reach = gm && total != null ? total + left.reduce((t, x) => t + got(x), 0) : null;
      const planned = num(r.Rate) > 0 || OP_MONTHS.some(x => num(at(ln, x)["Reviews Target"]) > 0);
      const status = goal == null || reach == null ? "—" : reach >= goal - 0.5 ? '<span class="rs-pill ok">on track</span>'
        : !planned ? '<span class="rs-pill mute">not planned</span>' : '<span class="rs-pill bad">short ' + int0(goal - reach) + "</span>";
      const g = group(ln), sec = g !== last ? '<tr class="asp-rv-g"><td colspan="8">' + head[g] + "</td></tr>" : "";
      last = g;
      const ask = r.Platform === "Yelp" ? "ask out loud on every job (no link allowed)"
        : r.Platform === "Google" ? "the foreman's link, moves in " + (r.State || "")
        : num(r.Rate) ? "in the request after the move" : "not asked after a move";
      return sec + "<tr><td><b>" + esc(ln) + '</b><div class="asp-pb-how">' + esc(ask) + "</div></td>"
        + '<td class="num">' + (total != null ? int0(total) : "—") + '</td><td class="num">' + (goal != null ? int0(goal) + ' <small class="asp-muted">by ' + esc(mShort(gm)) + "</small>" : "—") + "</td>"
        + '<td class="num">' + (need != null ? n1(need) : "—") + '</td><td class="num"><b>' + (plan != null ? n1(plan) : "—") + "</b></td>"
        + '<td class="num">' + (target != null ? "<b>" + n1(target) + "</b>" : "—") + '</td><td class="num">' + n1(avg(ln, season, "Reviews Plan")) + "</td><td>" + status + "</td></tr>";
    }).join("");
    return '<section class="asp-ov-row"><div class="asp-ov-h"><b>Reviews by listing · ' + esc(mLong(m)) + "</b><span>each listing's total today, its next goal and what "
      + "it needs a month to reach it, against what the plan's jobs bring at its own rate per job (last 6 months); Yelp's target is 3 reviews per 100 jobs "
      + "in its state from January (about 1 today); " + (sel ? "the states of the bases picked" : "every listing") + "</span></div>"
      + '<div class="asp-scroll"><table class="asp-t asp-rv"><thead><tr><th>Listing</th><th class="num">Today</th><th class="num">Goal</th>'
      + '<th class="num">Needs a month</th><th class="num">Plan, ' + esc(mShort(m)) + '</th><th class="num">Yelp target</th><th class="num">Season a month</th><th>By the goal</th></tr></thead><tbody>'
      + body + "</tbody></table></div>"
      + '<p class="asp-lead">A listing that needs more a month than the plan brings is short of its goal: either more customers are asked (the foreman\'s '
      + "request, the follow-up email), or its goal moves. Reviews count by the month of the move.</p></section>";
  }
  /* ================================================================ the results loop and the Analysis tab (4 Dec 2026)
     His words: "for us - we can have a huge fucking staitstical analysis so we know for fact what to do, yet for
     departments, it should be simple as that like do this do that - here is what you did last month and here is its
     results ... the next thing for this is how it went and in what it resulted"; "Yes, build it" on the drawing.
     A department tab opens with how last month went (its frozen asks read against the data; for a month GigAI gave no
     asks, the month against last year), this month's steps each with a live check, and this week's lines; the rest folds
     under "The numbers behind it". The asks, their readings and the analysis come from src/op_results.py
     (mart_opplan_results, mart_opplan_analysis); a step the data can't see is ticked here (/api/_adreview, ask:<code>). */
  const RES_TEXT = /^(Month|Code|Base|Dept|Step|Metric|Unit|Mode|Pace|Through|Status|Result Label|Frozen At|Update Date|Section|Name|Area|Verdict|Text)$/;
  const resConv = r => { const o = {}; for (const k in r) o[k] = RES_TEXT.test(k) ? r[k] : num(r[k]); return o; };
  const OP_RES_DEPT = { marketing: ["Marketing", "Reviews"], sales: ["Sales"], dispatch: ["Dispatch"], hr: ["HR"], finance: ["Finance"] };
  const RES_PILL = { "done": "ok", "on track": "ok", "on plan": "ok", "behind": "bad", "under": "bad", "missed": "bad", "not yet": "bad",
    "not done": "bad", "over": "warn", "so far": "mute", "open": "mute", "can't read yet": "mute", "held": "mute" };
  const RES_GOOD = { "done": 1, "on track": 1, "on plan": 1 };
  const RES_WAIT = { "can't read yet": 1, "open": 1, "so far": 1 };      // not counted for or against
  function resScore(rows, what) {                       // "3 of 6 on track or done; 6 can't be read yet or wait for the month's end"
    const st = rows.map(resStatus), held = st.filter(x => x === "held").length, wait = st.filter(x => RES_WAIT[x]).length,
      n = st.length - wait - held, good = st.filter(x => RES_GOOD[x]).length;
    // a held step (a month the owner held, 11 Dec 2026) counts neither for nor against
    const hs = held ? (held === 1 ? "1 step is" : held + " steps are") + " held and not counted" : "";
    if (!n && !wait) return hs ? hs.charAt(0).toUpperCase() + hs.slice(1) : "No step to read";
    if (!n) return "No step can be read yet: " + wait + (wait === 1 ? " waits" : " wait") + " for the data, a tick or the month's end" + (hs ? "; " + hs : "");
    return "<b>" + good + " of " + n + "</b> " + what + (wait ? "; " + wait + " more can't be read yet, wait for a tick or for the month's end" : "") + (hs ? "; " + hs : "");
  }
  const tickBtns = r => r.Mode !== "tick" || r.Status === "held" ? "" : '<span class="asp-lp-ticks"><button type="button" class="asp-tick' + (tickOf(r.Month, r.Code) === 1 ? " on" : "") + '" data-ask="'
    + esc(r.Code) + '" data-askm="' + esc(r.Month) + '" data-askv="1">Done</button><button type="button" class="asp-tick' + (tickOf(r.Month, r.Code) === 0 ? " on" : "")
    + '" data-ask="' + esc(r.Code) + '" data-askm="' + esc(r.Month) + '" data-askv="0">Not done</button></span>';
  // last month against last year, for a month GigAI gave no asks (the monthly review's numbers, mart_adplan_kpi)
  const WENT_KPI = { marketing: ["spend", "leads", "cpl", "cpb"], sales: ["bookings", "booking_rate", "leads_per_rep", "reps"],
    dispatch: ["jobs", "foremen", "utilization", "days_per_week"], hr: ["reps", "foremen"], finance: ["revenue", "bill_per_job", "margin", "profit_before_ads"] };
  const fmtU = (u, v) => v == null || !isFinite(v) ? "—" : u === "$" ? (Math.abs(v) >= 9950 ? "$" + Math.round(v / 1000) + "k"
    : Math.abs(v) >= 1000 ? "$" + (Math.round(v / 100) / 10) + "k" : "$" + Math.round(v)) : u === "%" ? Math.round(100 * v) + "%" : int0(v);
  const dShort = s => { if (!s) return ""; const d = new Date(String(s).slice(0, 10) + "T12:00:00Z"); return isNaN(d) ? "" : d.toLocaleDateString("en-US", { day: "numeric", month: "short", timeZone: "UTC" }); };
  const tickOf = (m, code) => { const g = ((S.ticks || {})[m] || {})["ask:" + code]; return g ? num(g.value) : undefined; };
  // a held step's pill says why on hover (heldWhy: the plan's line for that month)
  const resPill = (st, m) => '<span class="rs-pill ' + (RES_PILL[st] || "mute") + '"' + (st === "held" && heldWhy(m) ? ' title="' + esc(heldWhy(m)) + '"' : "") + ">" + esc(st) + "</span>";
  const resRows = (m, depts) => (S.op.res || []).filter(r => r.Month === m && depts.includes(r.Dept));
  function resStatus(r) {                               // a tick typed here shows at once; the hourly run catches up
    if (r.Mode !== "tick" || r.Status === "held") return r.Status;
    const t = tickOf(r.Month, r.Code);
    return t === undefined ? r.Status : t === 1 ? "done" : t === 0 ? "not done" : "open";
  }
  function resTarget(r) {
    if (r.Mode === "off") return "off";
    if (r.Mode === "atmost") return "under " + fmtU(r.Unit, r.Target);
    return fmtU(r.Unit, r.Target);
  }
  function resBrought(r) {
    if (!r["Result Label"] || r["Result Value"] == null) return "";
    return '<div class="asp-lp-res">' + esc(r["Result Label"]) + ": <b>" + int0(r["Result Value"]) + "</b>"
      + (r["Result LY"] != null ? " (last year " + int0(r["Result LY"]) + ")" : "") + "</div>";
  }
  async function loadTicks() {
    const cur = opCur();
    if (!cur) { S.ticks = {}; return; }
    try { S.ticks = (await reviewApi("?month=" + cur)).goals || {}; } catch (e) { S.ticks = {}; }
  }

  /* "How <last month> went": its asks with what was done and what it brought, else the month against last year */
  function wentHtml(tab, cur) {
    const depts = OP_RES_DEPT[tab];
    if (!depts || !cur) return "";
    const prev = addM(cur, -1), rows = resRows(prev, depts).filter(r => !r.Base).sort((a, b) => depts.indexOf(a.Dept) - depts.indexOf(b.Dept) || a.Pos - b.Pos);
    if (rows.length) {
      const body = rows.map(r => "<tr><td>" + esc(r.Step) + resBrought(r) + '</td><td class="num">' + resTarget(r) + '</td><td class="num"><b>' + fmtU(r.Unit, r.Actual)
        + '</b></td><td class="num">' + fmtU(r.Unit, r.LY) + "</td><td>" + resPill(resStatus(r), r.Month) + tickBtns(r) + "</td></tr>").join("");
      return '<section class="asp-lp asp-lp-went"><h2>How ' + esc(mLong(prev)) + " went</h2>"
        + '<p class="asp-lp-sum">' + resScore(rows, "steps done") + ".</p>"
        + '<div class="asp-scroll"><table class="asp-t asp-lt"><thead><tr><th>What you were asked</th><th class="num">Target</th><th class="num">Done</th>'
        + '<th class="num">Last year</th><th>Result</th></tr></thead><tbody>' + body + "</tbody></table></div></section>";
    }
    const ks = WENT_KPI[tab] || [], I = S.kpi || {}, a = Object.assign({}, (I[prev] || {}).actual || {}), l = Object.assign({}, (I[addM(prev, -12)] || {}).actual || {});
    // the booking rate at the same age (Fable, 4 Dec 2026: the review's rate compares a month still booking with a finished one)
    const wy = ana("why").find(r => r.Month === prev && r.Name === "All" && r.Area === "All");
    if (wy && wy.Rate != null && wy["Rate LY"] != null) {
      a.booking_rate = { v: wy.Rate, basis: "Bookings among " + mShort(prev) + "'s leads so far; last year's at the same age" };
      l.booking_rate = { v: wy["Rate LY"] };
    }
    const v = k => (a[k] || {}).v, w = k => (l[k] || {}).v;
    if (!ks.some(k => v(k) != null)) return "";
    const chg = (x, k) => {
      const now = v(k), ly = w(k);
      if (now == null || ly == null || !ly) return "—";
      const up = x.unit === "%" ? now - ly : now / ly - 1;
      const txt = x.unit === "%" ? (up >= 0 ? "+" : "−") + Math.abs(Math.round(1000 * up) / 10) + " pts" : (up >= 0 ? "+" : "−") + Math.abs(Math.round(100 * up)) + "%";
      const cls = !x.good || Math.abs(up) < 0.02 ? "mute" : up * x.good > 0 ? "ok" : "bad";
      return '<span class="rs-pill ' + cls + '">' + txt + "</span>";
    };
    const rowsK = ks.map(k => KPI.find(x => x.k === k)).filter(Boolean).map(x => "<tr><td>" + esc(x.label) + ((a[x.k] || {}).basis ? ' <span class="asp-star" title="' + esc(a[x.k].basis) + '">*</span>' : "")
      + '</td><td class="num"><b>' + fmtK(x.unit, v(x.k), x.k) + '</b></td><td class="num">' + fmtK(x.unit, w(x.k), x.k) + "</td><td>" + chg(x, x.k) + "</td></tr>").join("");
    const pc = (x, y) => x != null && y ? (x / y - 1 >= 0 ? "+" : "−") + Math.abs(Math.round(100 * (x / y - 1))) + "%" : "—";
    const say = {
      marketing: v("spend") != null && w("spend") ? n1(v("spend") / w("spend")) + "× last year's ad money brought " + pc(v("leads"), w("leads")) + " leads and "
        + pc(v("bookings"), w("bookings")) + " bookings, so a booking cost " + fmtK("$", v("cpb")) + " (last year " + fmtK("$", w("cpb")) + ")." : "",
      sales: v("bookings") != null ? int0(v("bookings")) + " bookings made in " + mShort(prev) + " (last year " + int0(w("bookings")) + "). " + (wy ? int0(wy.Booked) + " of "
        + mShort(prev) + "'s " + int0(wy.Leads) + " leads have booked so far (" + pct1(wy.Rate) + "); last year's had booked " + pct1(wy["Rate LY"]) + " by the same age." : "") : "",
      dispatch: v("jobs") != null && v("foremen") ? int0(v("jobs")) + " jobs with " + int0(v("foremen")) + " foremen working: about " + int0(v("jobs") / v("foremen")) + " each"
        + (w("jobs") != null && w("foremen") ? " (last year " + int0(w("jobs")) + " with " + int0(w("foremen")) + ", about " + int0(w("jobs") / w("foremen")) + " each)." : ".") : "",
      hr: v("reps") != null ? int0(v("reps")) + " salespeople with 30+ leads and " + int0(v("foremen")) + " foremen working (last year " + int0(w("reps")) + " and " + int0(w("foremen")) + ")." : "",
      finance: v("revenue") != null ? "Revenue " + fmtK("$", v("revenue")) + " (" + pc(v("revenue"), w("revenue")) + "), bill per job " + fmtK("$", v("bill_per_job")) + " ("
        + pc(v("bill_per_job"), w("bill_per_job")) + "), profit before ads " + fmtK("$", v("profit_before_ads")) + "." : "",
    }[tab] || "";
    return '<section class="asp-lp asp-lp-went"><h2>How ' + esc(mLong(prev)) + " went</h2>" + (say ? '<p class="asp-lp-sum">' + esc(say) + "</p>" : "")
      + '<div class="asp-scroll"><table class="asp-t asp-lt"><thead><tr><th>Measure</th><th class="num">' + esc(mShort(prev)) + '</th><th class="num">Last year</th><th>Change</th></tr></thead><tbody>'
      + rowsK + "</tbody></table></div>"
      + '<p class="asp-lead">GigAI gave no steps for ' + esc(mLong(prev)) + ", so this is the month against last year's. From " + esc(mLong(addM(cur, 1)))
      + " this box shows what each step of " + esc(mLong(cur)) + " asked, what was done and what it brought.</p></section>";
  }

  /* "Do this in <month>": this month's frozen asks, each read against the data; another month shows the plan's steps */
  function weekHtml(tab, m, cur) {
    const reads = m === cur ? S.op.reads.filter(r => r.Text && (OP_TAB_DEPT[tab] || []).includes(r.Dept)) : [];
    const wk = reads.map(r => { const lv = OP_LEVEL[r.Level] ? r.Level : "ok"; return '<div class="asp-op-wl asp-op-l-' + lv + '"><span class="asp-op-tag">' + OP_LEVEL[lv] + "</span> " + esc(r.Text) + "</div>"; }).join("");
    return wk ? '<div class="asp-todo-wk"><div class="asp-pjh">This week</div>' + wk + "</div>" : "";
  }
  function doHtml(tab, m, cur) {
    const depts = OP_RES_DEPT[tab] || [];
    const rows = m === cur ? resRows(m, depts) : [];
    if (!rows.length) return todoHtml(tab, m, cur);       // another month, or this month's asks aren't frozen yet
    const top = rows.filter(r => !r.Base).sort((a, b) => depts.indexOf(a.Dept) - depts.indexOf(b.Dept) || a.Pos - b.Pos);
    const sub = r => rows.filter(x => x.Base && x.Code === r.Code).sort((a, b) => (b.Target || 0) - (a.Target || 0));
    const sel = opSel();
    const line = (r, child) => {
      const st = resStatus(r), by = (r.Pace === "linear" || r.Pace === "ly") && r.Expected != null ? fmtU(r.Unit, r.Expected) : "—";
      const to = r.Unit === "$" && r.Through ? '<small class="asp-lp-to">to ' + esc(dShort(r.Through)) + "</small>" : "";
      const ticks = tickBtns(r);
      return '<tr class="' + (child ? "asp-lp-sub" : "") + '"><td>' + esc(r.Step) + resBrought(r) + '</td><td class="num">' + resTarget(r) + '</td><td class="num"><b>'
        + fmtU(r.Unit, r.Actual) + "</b>" + to + '</td><td class="num">' + by + '</td><td class="num">' + fmtU(r.Unit, r.LY) + "</td><td>" + resPill(st, r.Month) + ticks + "</td></tr>";
    };
    const body = top.map(r => line(r, false) + sub(r).filter(x => !sel || sel.includes(x.Base)).map(x => line(x, true)).join("")).join("");
    const frozen = (top[0] || {})["Frozen At"], checked = String((top[0] || {})["Update Date"] || "");
    return '<section class="asp-todo asp-lp"><h2>Do this in ' + esc(mLong(m)) + "</h2>"
      + '<p class="asp-lp-sum">' + resScore(top, "on track or done so far") + ". Each step is checked against the data every hour"
      + (checked ? " (last checked " + esc(dShort(checked)) + " " + esc(checked.slice(11, 16)) + " UTC, through yesterday)" : "")
      + (frozen ? "; the steps were set on " + esc(dShort(frozen)) + " and stay as they were set for the month" : "") + ".</p>"
      + '<div class="asp-scroll"><table class="asp-t asp-lt"><thead><tr><th>Step</th><th class="num">Target</th><th class="num">So far</th>'
      + '<th class="num">Should be by now</th><th class="num">Last year, same point</th><th>Status</th></tr></thead><tbody>' + body + "</tbody></table></div>"
      + weekHtml(tab, m, cur) + "</section>";
  }

  /* ---------------------------------------------------------------- the Analysis tab: ours, the numbers behind each step */
  const ana = s => (S.op.ana || []).filter(r => r.Section === s);
  const ANA_AREAS = ["All", "NJ+NY", "PA+DE+MD", "CT+MA+RI"];
  function anaFinish() {
    const rows = ana("finish");
    const all = rows.find(r => r.Area === "All");
    if (!all) return "";
    const bs = rows.filter(r => r.Area !== "All").sort((a, b) => (b.Plan || 0) - (a.Plan || 0));
    const names = Object.fromEntries(opBases().map(b => [b.key, b.name]));
    return '<section class="asp-ana"><h2 class="asp-h2">Where ' + esc(mLong(all.Month)) + " will finish</h2>"
      + '<p class="asp-lp-sum">' + int0(all.Value) + " " + esc(mShort(all.Month)) + " moves booked by yesterday. At the way the books by the same day grew to the month's end in the past three years ("
      + int0(all.N) + " months), " + esc(mShort(all.Month)) + " ends at about <b>" + int0(all.Mid) + "</b> bookings (" + int0(all.Low) + " to " + int0(all.High) + ") against the <b>"
      + int0(all.Plan) + "</b> the crews need" + (all["Value LY"] != null ? "; last year ended at " + int0(all["Value LY"]) : "") + ".</p>"
      + '<div class="asp-scroll"><table class="asp-t asp-lt"><thead><tr><th>Base</th><th class="num">Booked</th><th class="num">Likely finish</th><th class="num">Range</th>'
      + '<th class="num">Crews need</th><th class="num">Short</th></tr></thead><tbody>'
      + bs.map(r => "<tr><td>" + esc(names[r.Area] || r.Area) + '</td><td class="num">' + int0(r.Value) + '</td><td class="num"><b>' + int0(r.Mid) + '</b></td><td class="num">'
        + (r.Low != null ? int0(r.Low) + "–" + int0(r.High) : "too few to say") + '</td><td class="num">' + int0(r.Plan) + '</td><td class="num">' + (r.Plan != null && r.Mid != null && r.Plan - r.Mid > 0.5 ? int0(r.Plan - r.Mid) : "—") + "</td></tr>").join("")
      + "</tbody></table></div>"
      + '<p class="asp-lead">Counted in bookings (the crews\' jobs over jobs a booking). Each base grows the way the company\'s books did; under 20 bookings get no range. '
      + "Bookings cancelled later count in neither year, so the growth reads a little high. " + esc(all.Text || "") + ".</p></section>";
  }
  function anaWhy() {
    const rows = ana("why");
    if (!rows.length) return "";
    const months = [...new Set(rows.map(r => r.Month))].sort();
    const mm = months.includes(S.anaM) ? S.anaM : months[0], area = ANA_AREAS.includes(S.anaArea) ? S.anaArea : "All";
    const at = rows.filter(r => r.Month === mm);
    const top = at.find(r => r.Name === "All" && r.Area === area) || {};
    const ch = (top.Booked || 0) - (top["Booked LY"] || 0);
    const lbl = x => x.indexOf("so far") > 0 ? mShort(x.slice(0, 7)) + " so far" : mShort(x);
    const sgn = v => v == null ? "—" : (v >= 0 ? "+" : "−") + int0(Math.abs(v));
    const src = at.filter(r => r.Name !== "All" && r.Area === area && (r.Leads + r["Leads LY"]) > 0)
      .sort((a, b) => ((a["Lead Part"] || 0) + (a["Rate Part"] || 0)) - ((b["Lead Part"] || 0) + (b["Rate Part"] || 0)));
    const pills = (vals, cur, attr, lab) => '<div class="asp-ov-pills" role="group">' + vals.map(v => '<button type="button" class="asp-ov-pill' + (v === cur ? " on" : "")
      + '" ' + attr + '="' + esc(v) + '">' + esc(lab(v)) + "</button>").join("") + "</div>";
    const verdict = r => r.Verdict === "real" ? '<span class="rs-pill ' + ((r.Rate || 0) >= (r["Rate LY"] || 0) ? "ok" : "bad") + '">real</span>' : '<span class="rs-pill mute">' + esc(r.Verdict || "—") + "</span>";
    return '<section class="asp-ana"><h2 class="asp-h2">Why it went the way it did</h2>'
      + '<div class="asp-ana-pick">' + pills(months, mm, "data-anam", lbl) + pills(ANA_AREAS, area, "data-anaa", x => x === "All" ? "Every area" : x) + "</div>"
      + (top.Leads != null ? '<p class="asp-lp-sum">' + esc(lbl(mm)) + ": <b>" + int0(top.Booked) + "</b> bookings from " + int0(top.Leads) + " leads (" + pct1(top.Rate) + ") against "
        + int0(top["Booked LY"]) + " from " + int0(top["Leads LY"]) + " (" + pct1(top["Rate LY"]) + ") last year at the same age: <b>" + sgn(ch) + "</b>. The number of leads explains <b>"
        + sgn(top["Lead Part"]) + "</b>; the mix of sources <b>" + sgn(top["Mix Part"]) + "</b> (leads moving to sources that booked " + ((top["Mix Part"] || 0) >= 0 ? "better" : "worse")
        + " last year); each source's own booking rate <b>" + sgn(top["Rate Part"]) + "</b>. The overall rate's change is " + (top.Verdict === "real" ? "<b>real</b>" : "within noise") + ".</p>" : "")
      + '<div class="asp-scroll"><table class="asp-t asp-lt"><thead><tr><th>Source</th><th class="num">Leads</th><th class="num">Last year</th><th class="num">Booked</th>'
      + '<th class="num">Last year</th><th class="num">Rate</th><th class="num">Last year</th><th class="num">From leads</th><th class="num">From rate</th><th>Rate change</th></tr></thead><tbody>'
      + src.map(r => "<tr><td>" + esc(r.Name) + '</td><td class="num">' + int0(r.Leads) + '</td><td class="num">' + int0(r["Leads LY"]) + '</td><td class="num">' + int0(r.Booked)
        + '</td><td class="num">' + int0(r["Booked LY"]) + '</td><td class="num">' + pct1(r.Rate) + '</td><td class="num">' + pct1(r["Rate LY"]) + '</td><td class="num">' + sgn(r["Lead Part"])
        + '</td><td class="num">' + sgn(r["Rate Part"]) + "</td><td>" + verdict(r) + "</td></tr>").join("") + "</tbody></table></div>"
      + '<p class="asp-lead">Bookings among each month\'s leads, last year\'s counted at the same age (what they had booked by this date a year ago). The change splits into '
      + "the leads' part (more or fewer leads at last year's rate) and the rate's part (this year's leads at the new rate); the two add up to the change. "
      + "For an area the three parts above add up: the number of leads, the mix of sources, and the sources' own rates. "
      + "A rate change is <b>real</b> when it is too big to be chance (95%, with 30 or more leads and 5 or more expected bookings each year), else noise. Rates are over all leads, not only qualified ones: "
      + "until late 2025 lost leads expired instead of being marked bad, so the qualified counts don't compare across the years. Sources with under 40 leads in both years are pooled.</p></section>";
  }
  function anaAsks() {
    const all = (S.op.res || []).filter(r => !r.Base);
    if (!all.length) return "";
    const months = [...new Set(all.map(r => r.Month))].sort().reverse();
    return '<section class="asp-ana"><h2 class="asp-h2">Every step, every month</h2>'
      + '<p class="asp-lead">What each department was asked, what was done and its status; the plan\'s own forecasts are the Plan rows.</p>'
      + months.map(m => {
        const rs = all.filter(r => r.Month === m).sort((a, b) => DEPT_ORDER.indexOf(a.Dept) - DEPT_ORDER.indexOf(b.Dept) || a.Pos - b.Pos);
        const asks = rs.filter(r => r.Dept !== "Plan");
        return '<h3 class="asp-ana-m">' + esc(mLong(m)) + '</h3><p class="asp-lead">' + resScore(asks, "done or on track") + ".</p>"
          + '<div class="asp-scroll"><table class="asp-t asp-lt"><thead><tr><th>Department</th><th>Step</th><th class="num">Target</th><th class="num">Result</th><th>Status</th></tr></thead><tbody>'
          + rs.map(r => "<tr><td>" + esc(r.Dept) + "</td><td>" + esc(r.Step) + '</td><td class="num">' + resTarget(r) + '</td><td class="num"><b>' + fmtU(r.Unit, r.Actual) + "</b></td><td>"
            + resPill(resStatus(r), r.Month) + "</td></tr>").join("") + "</tbody></table></div>";
      }).join("") + "</section>";
  }
  const DEPT_ORDER = ["Marketing", "Reviews", "Sales", "Dispatch", "HR", "Finance", "Plan"];
  function anaAccuracy() {
    const rows = ana("accuracy");
    const cur = opCur(), fc = (S.op.res || []).filter(r => r.Dept === "Plan" && r.Month === cur);
    const lab = { jobs: "Jobs", leads: "Leads" };
    return '<section class="asp-ana"><h2 class="asp-h2">How far off the plan was</h2>'
      + (rows.length ? '<div class="asp-scroll"><table class="asp-t asp-lt"><thead><tr><th>Month</th><th>Measure</th><th class="num">The plan said</th><th class="num">Happened</th><th class="num">Off by</th></tr></thead><tbody>'
        + rows.sort((a, b) => a.Month < b.Month ? 1 : -1).map(r => "<tr><td>" + esc(mLong(r.Month)) + "</td><td>" + esc(lab[r.Name] || r.Name) + '</td><td class="num">' + int0(r.Mid) + '</td><td class="num">'
          + int0(r.Value) + '</td><td class="num">' + (r.Rate >= 0 ? "+" : "−") + Math.abs(Math.round(100 * r.Rate)) + "%</td></tr>").join("") + "</tbody></table></div>"
        : '<p class="asp-lead">The first reading comes when ' + esc(mLong(cur)) + " closes" + (fc.length ? ": the plan expects " + fc.map(r => int0(r.Target) + " " + (lab[r.Metric] || r.Metric).toLowerCase()).join(" and ") : "")
          + ". Each month's forecast is set on its first day and kept, so the record shows how far to trust the plan.</p>") + "</section>";
  }
  function anaDollar() {
    const rows = ana("dollar").sort((a, b) => (b.Value || 0) + (b.Plan || 0) - (a.Value || 0) - (a.Plan || 0)).slice(0, 30);
    if (!rows.length) return "";
    return '<section class="asp-ana"><h2 class="asp-h2">What the next booking costs</h2>'
      + '<div class="asp-scroll"><table class="asp-t asp-lt"><thead><tr><th>Platform</th><th>State</th><th class="num">Money now</th><th class="num">Plan, ' + esc(mShort(rows[0].Month))
      + '</th><th class="num">A booking costs now</th><th class="num">The next one costs</th><th class="num">Range</th><th class="num">A booking is worth</th><th>Ad Spend Plan says</th></tr></thead><tbody>'
      + rows.map(r => "<tr><td>" + esc(r.Name) + "</td><td>" + esc(r.Area) + '</td><td class="num">' + fmtU("$", r.Value) + '</td><td class="num">' + fmtU("$", r.Plan) + '</td><td class="num">'
        + fmtU("$", r.Rate) + '</td><td class="num"><b>' + fmtU("$", r.Mid) + '</b></td><td class="num">' + (r.Low != null ? fmtU("$", r.Low) + "–" + fmtU("$", r.High) : "too little data")
        + '</td><td class="num">' + fmtU("$", r["Value LY"]) + "</td><td>" + esc(r.Verdict || "") + "</td></tr>").join("") + "</tbody></table></div>"
      + '<p class="asp-lead">From the Ad Spend Plan\'s cells: what one more booking costs at today\'s money on each platform in each state, with its range, against what a booking is '
      + "worth after the job's costs. Where the next booking costs more than it is worth, more money loses; the plan still pays for it while the crews are short.</p></section>";
  }
  function anaSens() {
    const rows = ana("sens");
    if (!rows.length) return "";
    return '<section class="asp-ana"><h2 class="asp-h2">If things go worse</h2>'
      + '<div class="asp-scroll"><table class="asp-t asp-lt"><thead><tr><th>Month</th><th class="num">Crews need</th><th class="num">The plan brings</th><th class="num">Booking rate 10% lower</th>'
      + '<th class="num">Without the push</th><th>Reading</th></tr></thead><tbody>'
      + rows.sort((a, b) => a.Month < b.Month ? -1 : 1).map(r => "<tr><td>" + esc(mLong(r.Month)) + '</td><td class="num">' + int0(r.Plan) + '</td><td class="num"><b>' + int0(r.Mid) + '</b></td><td class="num">'
        + int0(r.Low) + '</td><td class="num">' + int0(r.Value) + "</td><td>" + esc(r.Text || "") + "</td></tr>").join("") + "</tbody></table></div></section>";
  }
  function anaTests() {
    const rows = ana("tests").sort((a, b) => (a.Pos || 0) - (b.Pos || 0));
    if (!rows.length) return "";
    return '<section class="asp-ana"><h2 class="asp-h2">New sources to test</h2>'
      + '<div class="asp-scroll"><table class="asp-t asp-lt"><thead><tr><th>Source</th><th>Like</th><th class="num">Money a month</th><th class="num">Assumed $ a booking</th>'
      + '<th class="num">Leads so far</th><th>Status</th><th>How to start</th></tr></thead><tbody>'
      + rows.map(r => "<tr><td>" + esc(r.Name) + "</td><td>" + esc(r.Area || "") + '</td><td class="num">' + fmtU("$", r.Value) + '</td><td class="num">' + fmtU("$", r.Mid) + '</td><td class="num">'
        + int0(r.Leads) + '</td><td><span class="rs-pill mute">' + (r.Verdict === "not started" ? "starts " + esc(mShort(r.Month)) : "started: read it once it has a source of its own") + "</span></td>"
        + '<td class="asp-pb-do">' + esc(r.Text || "") + "</td></tr>").join("")
      + "</tbody></table></div></section>";
  }
  function analysisHtml() {
    const parts = [anaFinish(), anaWhy(), anaAsks(), anaAccuracy(), anaDollar(), anaSens(), anaTests()].join("");
    return '<p class="asp-lead">The numbers behind every department\'s steps: where the month is heading, why the last one went the way it did, every step '
      + "asked and done, how far off the plan was, what the next booking costs, what happens if things go worse, and the new sources to test.</p>"
      + (parts || '<div class="asp-warn2">The analysis arrives with the next hourly update.</div>');
  }
  function bindLoop(host) {
    const keep = () => { const y = window.scrollY; paint(host); window.scrollTo(0, y); };
    host.querySelectorAll("[data-ask]").forEach(b => b.onclick = async () => {
      const m = b.getAttribute("data-askm"), code = b.getAttribute("data-ask"), v = Number(b.getAttribute("data-askv"));
      const now = tickOf(m, code);
      b.disabled = true;
      try { await reviewApi("", { action: "goal", month: m, kpi: "ask:" + code, value: now === v ? null : v }); await loadTicks(); keep(); }
      catch (e) { b.disabled = false; alert("The tick wasn't saved: " + e.message); }
    });
    host.querySelectorAll("[data-anam]").forEach(b => b.onclick = () => { S.anaM = b.getAttribute("data-anam"); keep(); });
    host.querySelectorAll("[data-anaa]").forEach(b => b.onclick = () => { S.anaArea = b.getAttribute("data-anaa"); keep(); });
  }
  /* ================================================================ This Monday (9 Dec 2026)
     His charter for GigAI (8 Dec 2026): every Monday, last week's numbers against the plan, this week's moves and his
     questions as multiple choice; "lets start with Slack and page and see how it goes". The rows come ready in plain words
     from src/op_monday.py (mart_opplan_week, rebuilt every hour); his questions from opplan_monday_q, which the GigAI chat
     fills during the week. Reporting only: nothing here changes anything. Reachable as #page=operating-plan&tab=monday. */
  function mondayHtml() {
    const rows = S.op.week || [], sec = k => rows.filter(r => r.Section === k).sort((a, b) => a.Pos - b.Pos);
    if (!rows.length) return '<div class="asp-warn2">This Monday\'s plan arrives with the next hourly update.</div>';
    const wk = String(rows[0].Week || "").slice(0, 10), upd = String(rows[0]["Update Date"] || "");
    const dash = v => (v == null || v === "" ? "—" : esc(v));
    const MONEY = "Ad money: ";
    const line = (r, cut) => "<tr><td>" + esc(cut ? String(r.Label || "").slice(cut) : r.Label) + (r.Text ? '<div class="asp-lp-res">' + esc(r.Text) + "</div>" : "")
      + '</td><td class="num"><b>' + dash(r.Value) + "</b></td><td>" + dash(r.Compare) + "</td><td>" + (r.Status ? resPill(r.Status) : "") + "</td></tr>";
    const table = (h, body) => '<div class="asp-scroll"><table class="asp-t asp-lt"><thead><tr><th>' + h[0] + '</th><th class="num">' + h[1] + "</th><th>" + h[2]
      + "</th><th>" + h[3] + "</th></tr></thead><tbody>" + body + "</tbody></table></div>";
    const lw = sec("last_week"), top = lw.filter(r => String(r.Label || "").indexOf(MONEY) !== 0), money = lw.filter(r => String(r.Label || "").indexOf(MONEY) === 0);
    const mv = sec("moves"), mon = ((top.find(r => / moves booked so far$/.test(r.Label || "")) || {}).Label || "the month").replace(/ moves booked so far$/, "");
    // his questions: the table the GigAI chat fills (fresh), else the rows the hourly run copied from it
    const live = (S.op.mq || []).filter(q => q.Status === "open").sort((a, b) => String(a.Week).localeCompare(String(b.Week)) || a.Pos - b.Pos);
    const qs = live.length || (S.op.mq || []).length ? live
      : sec("questions").map(r => ({ Question: r.Label, Options: r.Value, Recommended: num(r.Compare) || 0 }));
    const done = (S.op.mq || []).filter(q => q.Status === "answered" && String(q.Week || "").slice(0, 10) === wk).sort((a, b) => a.Pos - b.Pos);
    const qHtml = qs.map((q, i) => { const opts = String(q.Options || "").split("|").filter(Boolean), rec = q.Recommended || 0;
      return '<div class="asp-mq"><div class="asp-mq-q">' + (i + 1) + ". " + esc(q.Question) + '</div><ol class="asp-mq-o" type="A">' + opts.map((o, j) => "<li>" + esc(o)
        + (j === rec ? ' <span class="rs-pill ok">recommended</span>' : "") + "</li>").join("") + "</ol></div>"; }).join("");
    const doneHtml = done.length ? '<p class="asp-lead">Answered this week: ' + done.map(q => esc(q.Question) + " <b>" + esc(q.Answer || "") + "</b>").join(" · ") + "</p>" : "";
    return '<section class="asp-lp asp-lp-went"><h2>Last week, and ' + esc(mon) + " so far</h2>"
      + '<p class="asp-lp-sum">The week of ' + esc(dShort(wk)) + ": last week is the Monday to Sunday before it, against the same weekdays a year earlier. "
      + "Zip To Zip Moving only" + (upd ? "; last checked " + esc(dShort(upd)) + " " + esc(upd.slice(11, 16)) + " UTC" : "") + ".</p>"
      + table(["Measure", "Now", "Against", "Status"], top.map(r => line(r)).join(""))
      + (money.length ? '<h2 class="asp-mon-h">Ad money this month, against each marketing step</h2>'
        + '<p class="asp-lp-sum">A dash is money the data can\'t see yet (a feed that hasn\'t reported, or an invoice past the bank ledger\'s last day), never $0.</p>'
        + table(["Step", "So far", "Target", "Status"], money.map(r => line(r, MONEY.length)).join("")) : "") + "</section>"
      + '<section class="asp-todo asp-lp"><h2>This week\'s moves</h2>' + (mv.length
        ? '<p class="asp-lp-sum">This month\'s steps that are not done and not on track, at most six: each department\'s first before any second. Every step is on its department\'s tab.</p>'
          + table(["Step", "So far", "Where it should be", "Status"], mv.map(r => line(r)).join(""))
        : '<p class="asp-lp-sum">Every step the data can read is done or on track.</p>') + "</section>"
      + '<section class="asp-lp asp-lp-went"><h2>Questions for you</h2>' + (qs.length
        ? '<p class="asp-lp-sum">Multiple choice, GigAI\'s recommendation marked. Answer in the GigAI chat with the letter.</p>' + qHtml
        : '<p class="asp-lp-sum">No open questions this week.</p>') + doneHtml + "</section>";
  }
  function tabBody(tab, m, cur) {
    if (tab === "all") {                                 // every department, in order, on one page; each section once
      S.allMode = true;
      try {
        return OP_TABS.filter(([k]) => k !== "all" && k !== "analysis" && k !== "monday").map(([k, t]) => '<section class="asp-all-sec"><h2 class="asp-h2 asp-all-h">' + esc(t) + "</h2>"
          + tabBody(k, m, cur) + "</section>").join("");
      } finally { S.allMode = false; }
    }
    const once = html => (S.allMode ? "" : html);          // shown on its own tab, not repeated in the whole plan
    const parts = deptParts(), has = S.data && S.data.ch.length > 0;
    const fold = (k, title, html) => (html ? '<details class="asp-more asp-op-fold" data-fold="' + k + '"' + (S.folds[k] ? " open" : "") + "><summary>" + title + "</summary>" + html + "</details>" : "");
    const dispNums = () => { const x = opNums(m, opSel()); return numsHtml([
      { t: "Crews", v: n1(x.crews), s: "working in " + mShort(m) },
      { t: "Jobs they need", v: int0(x.need), s: n1(opFloor(m).v) + " a crew" },
      { t: "Their own area brings", v: "~" + int0(x.brings), s: x.crews ? "~" + n1(x.brings / x.crews) + " a crew" : "" },
      { t: "Short", v: x.short > 0.5 ? int0(x.short) : "covered", bad: x.short > 0.5 }]); };
    // 4 Dec 2026, "for departments, it should be simple": how last month went, this month's steps with their checks, and
    // the rest under one fold (the marketing playbook stays open: it is how each step is done)
    if (tab === "analysis") return analysisHtml();
    if (tab === "monday") return mondayHtml();
    const went = m === cur ? wentHtml(tab, cur) : "";
    const behind = html => fold("behind-" + tab, "The numbers behind it", html);
    if (tab === "dispatch") return went + doHtml(tab, m, cur) + dispNums() + behind(baseTableHtml(m) + hireHtml() + once(trackHtml() || standHtml())
      + fold("target", "The target, month by month", parts.target));
    if (tab === "sales") return went + doHtml(tab, m, cur) + aimHtml() + behind(once(trackHtml()) + parts.sales + '<section class="asp-ov-row">' + estHtml() + "</section>");
    if (tab === "marketing") return went + doHtml(tab, m, cur) + mktNumsHtml(m) + leadsShortHtml(m) + playbookHtml(m) + behind(mapHtml(m) + newSourcesHtml(m) + reviewsHtml(m)
      + fold("src", "Every source, month by month", parts.mkt) + fold("platmoney", "Marketing money by platform, 2026 and the plan", ovPlatforms())
      + (has ? fold("goals2", "The monthly marketing review: goals and projects", keyNumbersHtml() + projectsHtml()) : ""));
    if (tab === "hr") return went + doHtml(tab, m, cur) + behind(parts.ops + once(hireHtml()) + hrSalesHtml());
    if (tab === "finance") return went + doHtml(tab, m, cur) + behind(parts.fin + parts.qual + parts.price + mxHtml());
    const i = OP_MONTHS.indexOf(m);
    return '<section class="asp-todo asp-todo-ov"><h2>What to do in ' + esc(mLong(m)) + '</h2><div class="asp-pl-cards asp-pl-one">' + monthCard(m, i, cur) + "</div></section>"
      + trackHtml() + leversHtml() + overviewHtml() + splitHtml() + inputsHtml() + fold("months", "Every month's steps, December to September", timelineHtml(cur));
  }
  function bindTabs(host) {
    const keep = () => { const y = window.scrollY; paint(host); window.scrollTo(0, y); };
    host.querySelectorAll("[data-tab]").forEach(b => b.onclick = () => {
      S.tab = b.getAttribute("data-tab");
      try { sessionStorage.setItem("gigai.tab", S.tab); } catch (e) { /* none */ }
      try { history.replaceState(null, "", "#page=operating-plan&tab=" + S.tab); } catch (e) { /* none */ }
      keep();
    });
    const tabs = [...host.querySelectorAll("[data-tab]")];
    tabs.forEach((b, i) => b.onkeydown = ev => {                     // arrow keys move along the tabs
      const j = ev.key === "ArrowRight" ? i + 1 : ev.key === "ArrowLeft" ? i - 1 : null;
      if (j == null) return;
      ev.preventDefault();
      const t = tabs[(j + tabs.length) % tabs.length];
      t.click();
      const again = host.querySelector('[data-tab="' + t.getAttribute("data-tab") + '"]');
      if (again) again.focus();
    });
    host.querySelectorAll("[data-tm]").forEach(b => b.onclick = () => { S.tabMonth = b.getAttribute("data-tm"); keep(); });
    host.querySelectorAll("[data-estp]").forEach(b => b.onclick = () => { S.estPer = b.getAttribute("data-estp"); keep(); });
  }

  function paint(host) {
    const d = S.data, op = S.op.rows.length > 0;
    const foot = '<p class="asp-foot">Built ' + esc(String((S.op.rows[0] || d.ch[0] || {})["Update Date"] || "").slice(0, 16).replace("T", " ")) + " UTC with the hourly data run · a reporting page and a recommendation for marketing; "
      + "nothing here changes an ad account, a price or the software.</p>";
    if (!op) {
      host.innerHTML = '<div class="asp">' + opHead() + provisionalHtml(d.cap) + '<div class="asp-warn2">The operating plan\'s numbers arrive with the next hourly update.</div>' + foot + "</div>";
      return;
    }
    const cur = opCur(), tab = opTab(), m = opMonth();
    host.innerHTML = '<div class="asp">' + opHead() + provisionalHtml(d.cap) + verdictHtml(cur) + basePickHtml() + tabsHtml(tab) + (tab === "monday" ? "" : monthPickHtml(m, cur))
      + '<div class="asp-tab" role="tabpanel" id="opTabPanel" aria-labelledby="opTab-' + tab + '">' + tabBody(tab, m, cur) + "</div>" + foot + "</div>";
    bindTabs(host);
    bindLoop(host);
    bindReview(host);
    bindOp(host);
    foldBind(host);
    bindOverview(host); bindMx(host); bindSrc(host); bindBases(host); bindMap(host);
  }

  const PAGE = {
    id: "operating-plan",
    group: "company",
    title: "GigAI",
    async render(host) {
      injectStyle();
      try { S.open = sessionStorage.getItem(LS) || null; } catch (e) { S.open = null; }
      host.innerHTML = RSC.loadingHtml("GigAI", "Reading the plan…");
      try {
        // the monthly review's table is optional: until it is built the rest of the page still loads
        // (the Operating Plan's tables likewise: the page never blocks before they exist)
        const soft = { ap_kpi: 1, op_month: 1, op_ads: 1, op_reads: 1, op_over: 1, op_mx: 1, op_base: 1, op_zip: 1, op_bads: 1, op_lev: 1, op_track: 1, op_rv: 1, op_res: 1, op_ana: 1, op_week: 1, op_mq: 1 };
        const [ch, st, mo, cv, cap, kpi, opm, opa, opr, opo, opx, opb, opz, opba, oplv, optr, oprv, opres, opana, opwk, opmq] = await Promise.all(["ap_channel", "ap_state", "ap_month", "ap_curve", "ap_cap", "ap_kpi", "op_month", "op_ads", "op_reads", "op_over", "op_mx", "op_base", "op_zip", "op_bads", "op_lev", "op_track", "op_rv", "op_res", "op_ana", "op_week", "op_mq"]
          .map(k => soft[k] ? RS.load(k).catch(() => []) : RS.load(k)));
        S.data = prep({ ch, st, mo, cv, cap });
        S.op = opPrep(opm, opa, opr, opo, opx, opb, opz, opba);
        S.op.lev = (oplv || []).map(opConv);
        S.op.track = (optr || []).map(opConv);
        S.op.rv = (oprv || []).map(opConv);
        S.op.res = (opres || []).map(resConv);
        S.op.ana = (opana || []).map(resConv);
        S.op.week = (opwk || []).map(r => Object.assign({}, r, { Pos: num(r.Pos) }));
        S.op.mq = (opmq || []).map(r => Object.assign({}, r, { Pos: num(r.Pos), Recommended: num(r.Recommended) }));
        S.opStopC = {};
        S.kpi = kpiIndex((kpi || []).map(r => Object.assign({}, r)));
        if (!S.month || !S.kpi[S.month]) S.month = defaultMonth();
        await Promise.all([loadReview(), loadInputs(), loadTicks()]);
      } catch (e) {
        RSC.failed(host, { title: "GigAI couldn't load", error: String(e && e.message || e), onRetry: () => this.render(host) });
        return;
      }
      if (!S.data.ch.length && !S.op.rows.length) {
        host.innerHTML = opHead() + RSC.emptyHtml({ title: "The plan's numbers aren't ready", body: "They are rebuilt with the hourly data run." });
        return;
      }
      paint(host);
    },
  };
  registerPage(PAGE);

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
      ".asp-op-cards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}",
      ".asp-op-card{background:var(--panel);border:1px solid var(--line-2);border-left:5px solid var(--line-2);border-radius:14px;padding:12px 16px;min-width:0}",
      ".asp-op-card h3{margin:0 0 4px;font-size:15px;color:var(--ink)}",
      ".asp-op-card.asp-op-bad{border-left-color:var(--neg)}",
      ".asp-op-card.asp-op-warn{border-left-color:var(--warn)}",
      ".asp-op-card.asp-op-ok{border-left-color:var(--pos)}",
      ".asp-op-big{font-size:19px;font-weight:800;color:var(--ink);margin:2px 0 4px}",
      ".asp-op-line{font-size:14px;color:var(--ink);line-height:1.5;margin-bottom:4px}",
      ".asp-op-short{color:var(--neg);font-weight:800}",
      ".asp-op-fine{color:var(--pos);font-weight:800}",
      ".asp-op-next{margin:10px 0 0;color:var(--muted);font-size:13.5px;line-height:1.55}",
      ".asp-op-next b{color:var(--ink)}",
      ".asp-op-t tbody th,.asp-op-pm tbody th{background:none;border-bottom:1px solid var(--line-2);text-transform:none;letter-spacing:0;font-size:14px;font-weight:700;white-space:nowrap}",
      ".asp-op-t td.asp-op-cur,.asp-op-ads td.asp-op-cur{background:color-mix(in srgb,var(--brand) 8%,var(--panel))}",
      ".asp-op-cb{font:inherit;font-variant-numeric:tabular-nums;min-width:46px;padding:4px 8px;border:1px solid var(--line-2);border-radius:6px;background:var(--panel);color:var(--ink);cursor:pointer;text-align:right}",
      ".asp-op-cb:hover:not(:disabled),.asp-op-cb.on{border-color:var(--brand)}",
      ".asp-op-cb:focus-visible,.asp-op-in:focus-visible{outline:2px solid var(--brand);outline-offset:1px}",
      ".asp-op-cb:disabled{cursor:default;background:var(--panel-2)}",
      ".asp-op-in{width:58px;font:inherit;font-variant-numeric:tabular-nums;padding:4px 6px;border:1px solid var(--line-2);border-radius:6px;background:var(--panel);color:var(--ink);text-align:right}",
      ".asp-op-in::placeholder{color:var(--ink);opacity:.85}",
      ".asp-op-in:disabled{background:var(--panel-2)}",
      ".asp-op-typed{font-weight:800}",
      ".asp-op-wait{color:var(--warn);margin-left:3px;cursor:help}",
      ".asp-op-rb{margin:0 0 10px;padding:8px 12px;border-radius:10px;background:var(--panel-2);border:1px solid var(--line-2);font-size:13.5px;color:var(--ink);max-width:120ch}",
      ".asp-op-ed{display:flex;flex-wrap:wrap;align-items:center;gap:10px 14px;padding:12px 14px;border-top:1px solid var(--line-2);background:var(--panel-2);font-size:14px;color:var(--ink)}",
      ".asp-op-ed label{display:flex;align-items:center;gap:6px;color:var(--muted)}",
      ".asp-op-note{margin-top:8px}",
      ".asp-op-week{display:grid;gap:12px;background:var(--panel);border:1px solid var(--line-2);border-radius:14px;padding:12px 16px}",
      ".asp-op-wl{font-size:14.5px;color:var(--ink);line-height:1.55;padding:2px 0}",
      ".asp-op-tag{display:inline-block;min-width:50px;font-size:12px;font-weight:800;letter-spacing:.04em;text-transform:uppercase}",
      ".asp-op-l-act .asp-op-tag{color:var(--neg)}",
      ".asp-op-l-watch .asp-op-tag{color:var(--warn)}",
      ".asp-op-l-ok .asp-op-tag{color:var(--pos)}",
      ".asp-op-pm tr.asp-op-all td{font-weight:800;background:var(--panel-2)}",
      ".asp-op-test{color:var(--blue);font-weight:700}",
      ".asp-op-why{color:var(--muted);font-size:12.5px;min-width:240px}",
      ".asp-op-fold>.asp-lead{margin-top:10px}",
      /* the plan, read like a plan (2 Dec 2026) */
      ".asp-pl-verdict{font-size:16px;line-height:1.6;max-width:120ch}",
      ".asp-v1{font-size:17px;line-height:1.5}",
      ".asp-v2{font-size:14px;line-height:1.5;color:var(--muted);margin-top:2px}",
      ".asp-ov{margin:16px 0 6px}",
      ".asp-dp-all{margin:18px 0 6px}",
      ".asp-bp{display:flex;gap:10px;align-items:baseline;margin:14px 0 2px;flex-wrap:wrap}",
      ".asp-bp-h{font-size:13px;font-weight:700;color:var(--ink)}",
      ".asp-bp-or{font-size:12px;color:var(--muted);align-self:center;margin:0 4px}",
      ".asp-hire{color:var(--pos);font-size:12px;font-weight:700;margin-left:3px}",
      ".asp-muted{color:var(--muted);font-size:12px;font-weight:400}",
      ".asp-rv .asp-rv-g td{font-size:12px;font-weight:700;color:var(--muted);padding-top:12px;border-bottom:1px solid var(--line-2)}",
      ".asp-all-sec{margin-top:28px;padding-top:6px;border-top:2px solid var(--line-2)}",
      ".asp-all-sec:first-child{margin-top:8px;border-top:0}",
      ".asp-all-h{font-size:19px;margin:10px 0 6px}",
      ".asp-lv{font-size:12px}",
      ".asp-lv td,.asp-lv th{white-space:nowrap;padding:6px 7px}",
      ".asp-lv td:first-child{white-space:normal;min-width:220px;max-width:300px}",
      ".asp-lv .asp-lv-short td{background:var(--neg-bg,rgba(220,38,38,.06))}",
      ".asp-map-steps{display:flex;flex-wrap:wrap;gap:6px 14px;margin:4px 0 8px;font-size:13px}",
      ".asp-map-acc i{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:5px;vertical-align:-1px}",
      ".asp-map-acc i.asp-map-dot{background:#1f2937;border-radius:50%}",
      ".asp-tr-svg{width:100%;max-width:760px;height:auto;display:block;margin:6px 0 10px}",
      ".asp-tr-now{fill:none;stroke:var(--accent,#2563eb);stroke-width:3}",
      ".asp-tr-path{fill:none;stroke:var(--accent,#2563eb);stroke-width:2;stroke-dasharray:6 5}",
      ".asp-tr-ly{fill:none;stroke:var(--muted);stroke-width:2;opacity:.55}",
      ".asp-tr-need{stroke:var(--neg,#dc2626);stroke-width:1;stroke-dasharray:3 4}",
      ".asp-tr-lyl{stroke:var(--muted);stroke-width:1;stroke-dasharray:2 4;opacity:.6}",
      ".asp-tr-lbl{font-size:12px;fill:var(--muted)}",
      ".asp-tr-ax{font-size:12px;fill:var(--muted)}",
      ".asp-tr-grid{stroke:var(--line-2,#e5e7eb);stroke-width:1}",
      ".asp-tr-dot{fill:var(--accent,#2563eb)}",
      ".asp-lv .asp-lv-plan td{background:var(--pos-bg,rgba(16,185,129,.08));font-weight:600}",
      ".asp-lv .asp-lv-goal td{color:var(--muted)}",
      ".asp-lv .asp-lv-need td{border-top:2px solid var(--line-2)}",
      ".asp-chg{font-size:12px;font-weight:700;margin-left:3px}",
      ".asp-est{margin:16px 0 6px;padding-top:14px;border-top:1px solid var(--line-2)}",
      ".asp-est-top{display:flex;justify-content:space-between;align-items:baseline;gap:12px;flex-wrap:wrap}",
      ".asp-est-t{font-size:15px;font-weight:800;color:var(--ink)}",
      ".asp-est-h{font-size:13px;color:var(--muted);margin:4px 0 12px;max-width:120ch;line-height:1.5}",
      ".asp-est-g{display:grid;grid-template-columns:138px repeat(5,minmax(150px,1fr));gap:16px 18px;min-width:960px;padding-bottom:4px}",
      ".asp-est-ch{font-size:14.5px;font-weight:800;color:var(--ink);padding-bottom:6px;border-bottom:2px solid var(--brand)}",
      ".asp-est-ch small{display:block;font-size:12px;font-weight:500;color:var(--muted)}",
      ".asp-est-rl{font-size:14px;font-weight:800;color:var(--ink);padding-top:4px}",
      ".asp-est-rl small{display:block;font-size:12px;font-weight:400;color:var(--muted);margin-top:3px;line-height:1.4}",
      ".asp-est-n{display:flex;align-items:baseline;gap:7px;flex-wrap:wrap;font-variant-numeric:tabular-nums;min-height:24px}",
      ".asp-est-n b{font-size:19px;color:var(--ink);line-height:1.1}",
      ".asp-est-n span{font-size:12px;color:var(--muted)}",
      ".asp-est-svg{display:block;width:100%;height:80px;margin-top:6px;overflow:visible}",
      ".asp-est-a{fill:var(--blue)}",
      ".asp-est-p{fill:var(--blue);fill-opacity:.5}",
      ".asp-est-hit{fill:transparent}",
      ".asp-est-hit:hover{fill:var(--ink);fill-opacity:.06}",
      ".asp-est-base{stroke:var(--line);stroke-width:1;vector-effect:non-scaling-stroke}",
      ".asp-est-now{stroke:var(--muted);stroke-width:1;stroke-dasharray:3 3;vector-effect:non-scaling-stroke}",
      ".asp-est-ax{position:relative;height:16px;margin-top:3px;font-size:12px;color:var(--muted)}",
      ".asp-est-ax span{position:absolute;top:0;white-space:nowrap}",
      ".asp-est-none{height:80px;margin-top:6px;display:flex;align-items:center;justify-content:center;text-align:center;padding:0 10px;border:1px dashed var(--line-2);border-radius:10px;font-size:12.5px;color:var(--muted)}",
      ".asp-chg-up,.asp-ov-cu{color:var(--pos);fill:var(--pos)}",
      ".asp-chg-dn,.asp-ov-cd{color:var(--neg);fill:var(--neg)}",
      ".asp-ov-c{font-size:12px;font-weight:700}",
      ".asp-ov-idle{fill:none;stroke:var(--muted);stroke-width:1.2;stroke-dasharray:3 2}",
      ".asp-ov-idn{font-style:italic}",
      ".asp-split th small{display:block;font-weight:400;color:var(--muted);font-size:12px;text-transform:none;letter-spacing:0}",
      ".asp-split td small{color:var(--muted)}",
      ".asp-ly{color:var(--muted);font-size:12px;margin-top:2px;white-space:nowrap}",
      ".asp-split td.asp-bet{background:color-mix(in srgb,#e8762b 12%,var(--panel))}",
      ".asp-split td.asp-bet b{color:#c25e1d}",
      ".asp-ov-kol{fill:#e8762b}",
      ".asp-ov-m.asp-ov-kbt{fill:#e8762b;font-weight:700}",
      ".asp-map{position:relative;height:420px;border-radius:12px;overflow:hidden;margin:6px 0;border:1px solid var(--line-2);background:var(--panel-2)}",
      ".asp-map-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin:6px 0}",
      ".asp-ag{font-size:12px}",
      ".asp-ag td,.asp-ag th{white-space:nowrap;padding:6px 7px}",
      ".asp-ag td.asp-ag-up{background:rgba(16,185,129,.10)}",
      ".asp-ag td.asp-ag-down{background:rgba(245,158,11,.12)}",
      ".asp-ag td.asp-ag-none{color:var(--muted)}",
      ".asp-ag .asp-ag-was{color:var(--muted)}",
      ".asp-map-cell{min-width:0}",
      ".asp-map-h{font-size:14px;font-weight:700;color:var(--ink);margin:4px 0 2px}",
      "@media (max-width:1100px){.asp-map-grid{grid-template-columns:1fr}}",
      ".asp-map-foot{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:6px 0 10px}",
      ".asp-map-wait{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:13px;color:var(--muted)}",
      ".asp-map-steps{margin:2px 0 6px;line-height:1.6}",
      ".asp-map-steps b{color:var(--ink)}",
      ".asp-ov-keys i.asp-map-kb{background:#1f2937;border-radius:50%;box-shadow:0 0 0 2px var(--panel)}",
      ".asp-zt{font-size:12.5px;line-height:1.5;max-width:340px;white-space:normal}",
      ".asp-map-lbl{font-size:12px;font-weight:800;background:rgba(255,255,255,.92);border:0;box-shadow:0 1px 3px rgba(15,23,42,.25);padding:2px 7px;border-radius:6px;color:#1f2937}",
      /* the department tabs, the month picker and the "What to do" cards (3 Dec 2026) */
      ".asp-tab{min-width:0}",
      ".asp-tabs{display:flex;gap:2px;border-bottom:1px solid var(--line-2);margin:16px 0 10px;overflow-x:auto}",
      ".asp-tabb{font:inherit;font-size:14px;font-weight:700;padding:10px 15px;border:0;border-bottom:3px solid transparent;background:none;color:var(--muted);cursor:pointer;white-space:nowrap}",
      ".asp-tabb:hover{color:var(--ink)}",
      ".asp-tabb.on{color:var(--ink);border-bottom-color:var(--brand)}",
      ".asp-tabb:focus-visible{outline:2px solid var(--brand);outline-offset:-2px}",
      ".asp-mp{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;margin:0 0 4px}",
      ".asp-mp-h{font-size:13px;font-weight:700;color:var(--ink)}",
      ".asp-todo{background:var(--panel);border:1px solid var(--line-2);border-left:5px solid var(--brand);border-radius:14px;padding:12px 16px 14px;margin:8px 0 14px}",
      ".asp-todo h2{font-size:16px;margin:0;color:var(--ink)}",
      ".asp-todo-wk{margin-top:10px;padding-top:10px;border-top:1px solid var(--line-2);display:grid;gap:6px}",
      ".asp-todo-ov{border-left-width:1px}",
      /* the results loop and the Analysis tab (4 Dec 2026) */
      ".asp-lp{margin:8px 0 14px}",
      ".asp-lp h2{font-size:16px;margin:0 0 4px;color:var(--ink)}",
      ".asp-lp-went{background:var(--panel);border:1px solid var(--line-2);border-radius:14px;padding:12px 16px 14px}",
      ".asp-lp-sum{font-size:14px;line-height:1.55;color:var(--ink);margin:2px 0 8px;max-width:120ch}",
      ".asp-lt{width:100%}",
      ".asp-lt td{vertical-align:top}",
      ".asp-lt td:first-child{white-space:normal;min-width:240px;max-width:60ch}",
      ".asp-lp-sub td:first-child{padding-left:26px;color:var(--muted)}",
      ".asp-lp-res{font-size:12.5px;color:var(--muted);margin-top:2px}",
      ".asp-lp-to{display:block;font-size:12px;color:var(--muted);font-weight:400}",
      ".asp-lp-ticks{display:inline-flex;gap:4px;margin-left:6px}",
      ".asp-tick{font:inherit;font-size:12px;padding:2px 8px;border:1px solid var(--line-2);border-radius:999px;background:var(--panel);color:var(--muted);cursor:pointer}",
      ".asp-tick.on{background:var(--ink);color:var(--panel);border-color:var(--ink)}",
      ".asp-tick:focus-visible{outline:2px solid var(--brand);outline-offset:1px}",
      /* This Monday (9 Dec 2026) */
      ".asp-lp h2.asp-mon-h{margin-top:16px}",
      ".asp-mq{border-top:1px solid var(--line-2);padding:10px 0 4px;max-width:120ch}",
      ".asp-mq-q{font-size:14px;font-weight:600;color:var(--ink);line-height:1.5}",
      ".asp-mq-o{margin:6px 0 4px;padding-left:26px;font-size:14px;line-height:1.7;color:var(--ink)}",
      ".asp-ana{margin:0 0 22px}",
      ".asp-ana-m{font-size:14px;margin:14px 0 6px;color:var(--ink)}",
      ".asp-ana-pick{display:flex;gap:12px;flex-wrap:wrap;margin:0 0 8px}",
      ".asp-pl-cards.asp-pl-one{display:block;margin-top:10px}",
      ".asp-nums{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin:4px 0 14px}",
      ".asp-num{background:var(--panel-2);border-radius:12px;padding:10px 14px;min-width:0}",
      ".asp-num span{display:block;font-size:12.5px;color:var(--muted)}",
      ".asp-num b{display:block;font-size:22px;line-height:1.25;color:var(--ink);font-variant-numeric:tabular-nums;margin-top:2px}",
      ".asp-num small{display:block;font-size:12px;color:var(--muted);margin-top:2px}",
      ".asp-num-bad{background:var(--neg-bg)}",
      ".asp-num-bad b{color:var(--neg)}",
      ".asp-step{display:inline-block;font-size:12px;font-weight:800;padding:2px 9px;border-radius:999px;color:var(--c);background:color-mix(in srgb,var(--c) 14%,var(--panel))}",
      ".asp-pb td{vertical-align:top}",
      ".asp-pb-how{font-size:12.5px;color:var(--muted);white-space:normal;max-width:34ch;margin-top:3px;line-height:1.4}",
      ".asp-pb-do{font-size:13.5px;line-height:1.45;min-width:260px;max-width:62ch;white-space:normal}",
      ".asp-est-one{font-size:13.5px;color:var(--ink);align-self:center;min-width:120px;text-align:center}",
      "@media (max-width:900px){.asp-nums{grid-template-columns:repeat(2,minmax(0,1fr))}.asp-map{height:420px}}",
      ".asp-dp.asp-mx-t{table-layout:auto}",
      ".asp-dp.asp-sv-tb{table-layout:auto;width:auto;min-width:100%}",
      ".asp-dp.asp-sv-tb td{overflow:visible}",
      ".asp-sv-tb th small{display:block;font-weight:400;font-size:12px}",
      ".asp-sv-tb .asp-sv-p{border-left:1px solid var(--line-2)}",
      ".asp-sv-g td{color:var(--muted);font-size:12px;padding-top:10px}",
      ".asp-sv-tb td:first-child small{display:block;color:var(--muted);font-size:12px;font-weight:400}",
      ".asp-sv-t td{border-top:1px solid var(--line-2)}",
      ".asp-mx-t th small{display:block;font-weight:400;font-size:12px}",
      ".asp-mx-t td small{font-weight:400;color:var(--muted)}",
      ".asp-mx-lo{background:var(--pos-bg)}",
      ".asp-mx-hi{background:var(--neg-bg)}",
      ".asp-mx-out{color:var(--muted);background:var(--panel-2);font-size:12px}",
      ".asp-mx-now td:first-child{font-weight:800;color:var(--ink)}",
      ".asp-mx-p{font-size:13px;color:var(--ink);margin:10px 0 4px;white-space:normal}",
      ".asp-mx-n{font-size:12px;color:var(--muted);margin:2px 0 10px;white-space:normal}",
      ".asp-dp-wrap{overflow-x:auto;margin:6px 0 4px}",
      ".asp-dp{width:100%;border-collapse:collapse;font-size:12.5px;font-variant-numeric:tabular-nums;table-layout:fixed}",
      ".asp-dp th:first-child,.asp-dp td:first-child{width:180px}",
      ".asp-dp td{overflow:hidden;text-overflow:ellipsis}",
      ".asp-dp th,.asp-dp td{padding:5px 6px;border-bottom:1px solid var(--line);white-space:nowrap;color:var(--ink)}",
      ".asp-dp th{color:var(--muted);font-weight:600;text-align:left}",
      ".asp-dp td:first-child,.asp-dp th:first-child{color:var(--muted);text-align:left;position:sticky;left:0;background:var(--panel)}",
      ".asp-dp .num{text-align:right}",
      ".asp-dp .asp-dp-s{background:var(--panel-2)}",
      ".asp-dp-txt{white-space:normal;display:inline-block;min-width:110px;text-align:left;color:var(--ink)}",
      ".asp-dp-wr{white-space:normal;display:inline-block}",
      ".asp-neg{color:var(--neg);font-weight:700}",
      ".asp-ov-pills{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 8px}",
      ".asp-ov-pill{font:inherit;font-size:13px;padding:5px 14px;border-radius:999px;border:1px solid var(--line-2);background:var(--panel);color:var(--ink);cursor:pointer}",
      ".asp-ov-pill.on{border-color:var(--blue);color:var(--blue);font-weight:800}",
      ".asp-ov-keys{display:flex;flex-wrap:wrap;gap:16px;font-size:12.5px;color:var(--muted);margin:2px 0 4px}",
      ".asp-ov-keys span{display:flex;align-items:center;gap:6px}",
      ".asp-ov-keys i{display:inline-block;width:11px;height:11px;border-radius:3px}",
      ".asp-ov-ka{background:var(--blue)}",
      ".asp-ov-kp{background:var(--blue);opacity:.38}",
      ".asp-ov-kn{background:var(--neg);height:3px!important;width:16px!important}",
      ".asp-ov-kk{background:#e8762b}",
      ".asp-ov-row{background:var(--panel);border:1px solid var(--line-2);border-radius:14px;padding:10px 14px 2px;margin:8px 0;min-width:0}",
      ".asp-ov-h{display:flex;justify-content:space-between;gap:12px;align-items:baseline;flex-wrap:wrap}",
      ".asp-ov-h b{font-size:15px;color:var(--ink)}",
      ".asp-ov-h span{font-size:13px;color:var(--muted)}",
      ".asp-ov-svg{display:block;width:100%;height:auto;margin-top:4px}",
      ".asp-ov-v,.asp-ov-m{font-size:12px;fill:var(--muted)}",
      ".asp-ov-a{fill:var(--blue)}",
      ".asp-ov-p{fill:var(--blue);fill-opacity:.38}",
      ".asp-ov-neg{fill:var(--neg)}",
      ".asp-ov-need{stroke:var(--neg);stroke-width:2.5}",
      ".asp-ov-now{stroke:var(--line-2);stroke-width:1.5;stroke-dasharray:4 4}",
      ".asp-pl-cards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}",
      ".asp-pl-card{background:var(--panel);border:1px solid var(--line-2);border-radius:14px;padding:12px 16px;min-width:0;display:flex;flex-direction:column}",
      ".asp-pl-card.asp-pl-cur{border-color:var(--brand);box-shadow:0 0 0 1px var(--brand)}",
      ".asp-pl-card.asp-pl-done{background:var(--panel-2)}",
      ".asp-pl-mh{display:flex;align-items:center;justify-content:space-between;gap:8px}",
      ".asp-pl-mh h3{margin:0;font-size:16px;color:var(--ink)}",
      ".asp-pl-now,.asp-pl-past{font-size:12px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;padding:2px 8px;border-radius:999px}",
      ".asp-pl-now{background:color-mix(in srgb,var(--brand) 18%,var(--panel));color:var(--ink)}",
      ".asp-pl-past{background:var(--line-2);color:var(--muted)}",
      ".asp-pl-ms{font-size:13.5px;color:var(--muted);margin:4px 0 6px}",
      ".asp-pl-ms b{color:var(--ink)}",
      ".asp-pl-mg{font-size:14px;color:var(--ink);margin-top:6px}",
      ".asp-pl-pace{font-size:13px;color:var(--muted);margin-top:4px}",
      ".asp-pl-bar{height:8px;border-radius:4px;background:var(--line-2);overflow:hidden}",
      ".asp-pl-bar i{display:block;height:100%;border-radius:4px}",
      ".asp-pl-bar i.asp-pl-ok{background:var(--pos)}",
      ".asp-pl-bar i.asp-pl-warn{background:var(--amber)}",
      ".asp-pl-bar i.asp-pl-bad{background:var(--neg)}",
      ".asp-pl-steps{list-style:none;margin:10px 0 0;padding:10px 0 0;border-top:1px solid var(--line-2);display:grid;gap:7px;flex:1}",
      ".asp-pl-steps li{display:flex;gap:8px;align-items:baseline;font-size:13.5px;line-height:1.45;color:var(--ink)}",
      ".asp-pl-tag{flex:none;width:46px;font-size:12px;font-weight:800;letter-spacing:.04em;text-transform:uppercase}",
      ".asp-pl-tag.asp-pl-ops{color:var(--brand)}",
      ".asp-pl-tag.asp-pl-sales{color:var(--blue)}",
      ".asp-pl-tag.asp-pl-ads{color:var(--amber)}",
      ".asp-pl-tag.asp-pl-price{color:var(--pos)}",
      ".asp-pl-planned{font-size:12px;color:var(--muted);border:1px solid var(--line-2);border-radius:999px;padding:0 6px;white-space:nowrap}",
      ".asp-pl-foot{margin-top:10px;padding-top:8px;border-top:1px dashed var(--line-2);font-size:12.5px;color:var(--muted)}",
      ".asp-pl-season{grid-column:span 1}",
      ".asp-pl-sr{display:grid;grid-template-columns:34px minmax(0,1fr) 92px;align-items:center;gap:8px;font-size:13px;color:var(--ink);margin:3px 0;font-variant-numeric:tabular-nums}",
      ".asp-pl-sr span:last-child{text-align:right;color:var(--muted)}",
      ".asp-pl-note{margin-top:10px}",
      "@media (max-width:700px){.asp-pl-cards{grid-template-columns:1fr}}",
      "@media (max-width:1100px){.asp-op-cards{grid-template-columns:1fr}.asp-pl-cards{grid-template-columns:repeat(2,minmax(0,1fr))}.asp-pools{grid-template-columns:1fr}.asp-scg{grid-template-columns:1fr}.asp-wi{grid-template-columns:1fr}.asp-cols{grid-template-columns:1fr}.asp-keys{grid-template-columns:repeat(2,minmax(0,1fr))}}",
      "@media (max-width:900px){.asp-grid,.asp-grid3{grid-template-columns:1fr}}",
    ].join("\n");
    document.head.appendChild(st);
  }
})();

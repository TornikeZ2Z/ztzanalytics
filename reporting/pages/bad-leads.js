/* BAD LEADS — a full statistics board on the leads marked Bad Lead (3 Dec 2026, his ask via the Secretary: "create a
 * full statistics kind of board for 2026 bad leads analysis").
 *
 * A bad lead is his rule's (Operations/Rules, 23 Jul 2026: qualified = not "Bad Lead"): Moveboard's Status Category
 * "Bad Lead". The reason is the Flag the salesperson picked, grouped by src/bad_leads.py (REASON_GROUP) so the board
 * can tell junk the platforms sent from customers we lost. The source is the one Source Analysis counts, with the
 * "source on the call" correction (PR #815). Ad money: each lead carries what one lead of its source cost that month
 * (the source's spend ÷ its leads over three months), so a bad lead's cost is its share of the ad money, never a guess;
 * months past the ad ledger show a dash.
 *
 * One mart, mart_bad_lead: no customer, no phone. Views: Overview, Sources, Reasons, Areas, Salespeople, Worst
 * offenders. Company and year pickers in the bar; everything else is computed here from the rows.
 */
(function () {
  if (window.RS && RS.DATASETS && !RS.DATASETS.bad_lead) {
    RS.DATASETS.bad_lead = {
      table: "mart_bad_lead",
      cols: ["Request Joinkey", "Company", "Job No", "Customer", "Customer Key", "Create Date", "Month", "Bad",
             "Expired", "Status", "Reason", "Reason Group", "Family", "Recorded Family", "Source From Call", "State",
             "County", "Rep", "Moving Type", "Size of Move", "Quote", "Called", "Contacted", "Out Calls",
             "Repeat Number", "Lead Cost"],
      dateCols: {}, defaultDate: null,
    };
  }
})();

registerPage({
  id: "bad-leads",
  title: "Bad Leads",
  subtitle: "Every lead marked Bad Lead: why, from where, what it cost and who marked it.",
  datasets: [],

  render: function (host) {
    const esc = RSC.esc;
    const S = window.__BL || (window.__BL = { tab: "overview", co: "all", year: "2026", state: "", rep: null });
    // the lead lists' filters (Leads tab and a salesperson's profile) and the customer being looked at
    if (!S.f) S.f = { status: "bad", rep: "", fam: "", grp: "", reached: "" };
    if (S.q == null) S.q = "";
    if (S.cust === undefined) S.cust = null;
    const D = window.__BLD || (window.__BLD = { rows: null, err: null, loading: false });

    const GROUPS = ["Junk lead", "Not a job for us", "We couldn't take it", "Never reached",
                    "Lost on price or to another mover", "Plans changed", "No reason given"];
    const GROUP_TIP = {
      "Junk lead": "Invalid phone or email, a duplicate or copy, a low-quality lead, spam: the lead itself was bad.",
      "Not a job for us": "Too small or not interested, a single item, out of our area, a truck rental, a service we don't do.",
      "We couldn't take it": "The customer wanted a date we were fully booked on, or a same/next-day move.",
      "Never reached": "Voicemails, no answer after several follow-ups, a full mailbox, hung up after the introduction.",
      "Lost on price or to another mover": "Our price was over their budget, they booked with others or had hired a mover.",
      "Plans changed": "Not moving any more, already moved, on hold.",
      "No reason given": "“Read Note” (the reason sits in a note), “Read MVD text”, a blank flag, or a flag that is not a reason.",
    };
    const CO_LABEL = { all: "Both companies", Zip: "Zip To Zip Moving", Tuji: "Tuji Moving" };
    const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const MONL = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October",
                  "November", "December"];

    const num = v => (v == null || v === "" || isNaN(v)) ? null : +v;
    const fmtN = v => v == null ? "—" : Math.round(v).toLocaleString();
    const pct = v => v == null || !isFinite(v) ? "—" : Math.round(v * 100) + "%";
    const pct1 = v => v == null || !isFinite(v) ? "—" : (Math.round(v * 1000) / 10).toFixed(1) + "%";
    const money = v => v == null ? "—" : "$" + Math.round(v).toLocaleString();
    const moneyK = v => v == null ? "—" : v >= 10000 ? "$" + Math.round(v / 1000).toLocaleString() + "k" : money(v);
    const pp = v => v == null || !isFinite(v) ? "—" : (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(Math.round(v * 100)) + " pts";
    const css = n => getComputedStyle(document.body).getPropertyValue(n).trim() || "#888";

    // the name as Moveboard has it, as Sales Person Analysis shows it (3 Dec: he looks at people one by one)
    function repName(n) {
      const s = String(n || "").trim().replace(/\s+/g, " ");
      if (!s) return "Unassigned";
      if (/test|training/i.test(s)) return "Test / training accounts";
      return s;
    }
    const personLink = v => '<a href="#" data-person="' + esc(v) + '">' + esc(v) + "</a>";

    if (!document.getElementById("bl-style")) {
      const st = document.createElement("style");
      st.id = "bl-style";
      st.textContent = [
        ".bl-bar{display:flex;flex-wrap:wrap;gap:12px;align-items:center;margin:0 0 12px}",
        ".bl-note{font-size:12.5px;color:var(--muted);line-height:1.55;margin:6px 0 14px;max-width:1100px}",
        ".bl-note b{color:var(--ink)}",
        ".bl-card{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:14px 16px;margin:0 0 14px}",
        ".bl-card h3{margin:0 0 4px;font-size:15px;font-weight:800;color:var(--ink)}",
        ".bl-card .bl-cs{font-size:12.5px;color:var(--muted);margin:0 0 10px}",
        ".bl-heat td.bl-h{text-align:right;font-variant-numeric:tabular-nums}",
        ".bl-heat th.num{text-align:right}",
        ".bl-bars .bl-row{display:grid;grid-template-columns:minmax(140px,220px) 1fr 120px;gap:10px;align-items:center;padding:4px 0}",
        ".bl-bars .bl-lab{font-size:13px;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
        ".bl-bars .bl-trk{height:12px;background:var(--panel-2);border-radius:6px;overflow:hidden}",
        ".bl-bars .bl-fill{height:100%;background:var(--red);border-radius:6px}",
        ".bl-bars .bl-fill.junk{background:var(--red)}",
        ".bl-bars .bl-v{font-size:12.5px;color:var(--muted);text-align:right;font-variant-numeric:tabular-nums}",
        ".bl-bars .bl-v b{color:var(--ink)}",
        "table.bl-t tr.bl-sel td{background:var(--panel-2)}",
        "table.bl-t td.bl-up{color:var(--red);font-weight:700}",
        "table.bl-t td.bl-down{color:var(--brand-d,#5f7c20);font-weight:700}",
        "table.bl-t tr.bl-sub td:first-child{padding-left:28px;color:var(--muted)}",
        ".bl-wrap{overflow:auto;max-height:560px}",
        ".bl-filters{display:flex;flex-wrap:wrap;gap:10px 12px;align-items:flex-end;margin:0 0 12px}",
        ".bl-fld{display:flex;flex-direction:column;gap:4px;font-size:12px;color:var(--muted);font-weight:650}",
        ".bl-fld .rs-inp{min-width:230px}",
        ".bl-back{margin:0 0 12px}",
        ".bl-who{display:flex;flex-wrap:wrap;gap:6px 18px;font-size:13px;color:var(--muted);margin:2px 0 0}",
        ".bl-who b{color:var(--ink)}",
        "table.bl-t td.bl-no{color:var(--red);font-weight:700}",
        ".bl-more{margin:10px 0 0}",
        ".bl-dim{color:var(--faint);font-weight:500}",
      ].join("\n");
      document.head.appendChild(st);
    }

    const HOW = "<p><b>What a bad lead is.</b> A lead whose Moveboard status is in the <i>Bad Lead</i> group "
      + "(Archive, Dead Lead, Spam): your rule that a qualified lead is any lead that is not a Bad Lead. Leads count "
      + "on the day they came in (New York).</p>"
      + "<p><b>The reason</b> is the flag the salesperson picked in Moveboard, grouped: <b>Junk lead</b> (invalid "
      + "phone or email, duplicate, low quality, spam), <b>Not a job for us</b> (too small, single item, out of our "
      + "area, truck rental, a service we don't do), <b>We couldn't take it</b> (a fully booked date, same/next day), "
      + "<b>Never reached</b> (voicemail, no answer after follow-ups), <b>Lost on price or to another mover</b>, "
      + "<b>Plans changed</b>, and <b>No reason given</b> (“Read Note”, a blank flag, and flags that are "
      + "a follow-up step rather than a reason).</p>"
      + "<p><b>The source</b> is the one Source Analysis counts, so where the customer clearly named another source "
      + "on the call than the one a salesperson typed, the call's source is used (“Source on the call”).</p>"
      + "<p><b>Ad money on bad leads.</b> Each lead carries what one lead of its source cost: the source's ad money "
      + "÷ its leads, over the lead's month and the two before (three months, because postcard money lands a "
      + "month before the replies). A bad lead's cost is that share. Free sources (recommended, returning customers, "
      + "Moveboard) cost nothing. Months after the ad ledger's last day show a dash, not $0. Google's cost per lead "
      + "counts its organic leads too, so it is low.</p>"
      + "<p><b>Reached</b> means a two-way contact on the phone or by text, either way, from the call records. "
      + "<b>Repeat number</b>: the same phone sent another lead in the 30 days before.</p>"
      + "<p><b>Comparing with 2025.</b> Until late 2025 most lost leads were left to expire instead of being marked "
      + "Bad Lead. So 2025's bad share is much lower, and most of the rise is the team now marking leads, not worse "
      + "leads. The leads left to expire unmarked are shown beside it.</p>";

    function shell() {
      const yrs = ["2026", "2025"];
      host.innerHTML = RSC.pageHeadHtml({ title: "Bad Leads", key: "bad-leads", how: HOW,
          sub: "Every lead marked Bad Lead: why, from where, what it cost and who marked it.",
          chip: D.rows ? "Leads to " + latestDay() : "" })
        + '<div class="bl-bar"><div class="rs-seg" id="blCo">'
        + ["all", "Zip", "Tuji"].map(k => '<button type="button" data-co="' + k + '"' + (S.co === k ? ' class="on"' : "")
          + ">" + esc(CO_LABEL[k]) + "</button>").join("") + "</div>"
        + '<div class="rs-seg" id="blYr">' + yrs.map(y => '<button type="button" data-yr="' + y + '"'
          + (S.year === y ? ' class="on"' : "") + ">" + y + "</button>").join("") + "</div></div>"
        + RSC.tabsHtml([{ id: "overview", label: "Overview" }, { id: "sources", label: "Sources" },
                        { id: "reasons", label: "Reasons" }, { id: "areas", label: "Areas" },
                        { id: "people", label: "Salespeople" }, { id: "leads", label: "Leads" },
                        { id: "offenders", label: "Worst offenders" }], S.tab)
        + '<div id="blBody"></div>';
      host.querySelectorAll("#blCo button").forEach(b => b.onclick = () => { S.co = b.dataset.co; draw(); });
      host.querySelectorAll("#blYr button").forEach(b => b.onclick = () => { S.year = b.dataset.yr; draw(); });
      host.querySelectorAll(".rs-utab").forEach(b => b.onclick = () => {
        // a tab click goes to the tab's own top: the person or customer being looked at is let go
        if (b.dataset.tab === "people") S.rep = null;
        if (b.dataset.tab === "leads") S.cust = null;
        S.tab = b.dataset.tab; draw();
      });
      // a salesperson's name anywhere opens their profile; a customer's opens all their leads
      host.querySelector("#blBody").addEventListener("click", e => {
        const p = e.target.closest && e.target.closest("[data-person]");
        if (p) { e.preventDefault(); S.tab = "people"; S.rep = p.dataset.person; draw(); host.scrollIntoView && host.scrollIntoView(); return; }
        const c = e.target.closest && e.target.closest("[data-cust]");
        if (c) { e.preventDefault(); S.tab = "leads"; S.cust = c.dataset.cust; S.f.status = "all"; draw(); host.scrollIntoView && host.scrollIntoView(); }
      });
    }

    function latestDay() {
      let mx = "";
      (D.rows || []).forEach(r => { if (r.d > mx) mx = r.d; });
      if (!mx) return "";
      return +mx.slice(8, 10) + " " + MON[+mx.slice(5, 7) - 1] + " " + mx.slice(0, 4);
    }

    function prep(raw) {
      const rows = raw.map(r => ({
        jk: r["Request Joinkey"] || "", cust: String(r["Customer"] || "").trim() || "(no name)", ck: r["Customer Key"] || "",
        status: r["Status"] || "", quote: num(r["Quote"]), outCalls: num(r["Out Calls"]),
        co: String(r["Company"] || "").toLowerCase().indexOf("tuji") === 0 ? "Tuji" : "Zip",
        job: r["Job No"], d: String(r["Create Date"] || "").slice(0, 10), m: r["Month"],
        bad: +r["Bad"] === 1, exp: +r["Expired"] === 1, reason: r["Reason"] || "(no flag)",
        grp: r["Reason Group"] || "", fam: r["Family"] || "(no source)", rec: r["Recorded Family"] || "",
        fromCall: +r["Source From Call"] === 1, st: r["State"] || "?", county: r["County"] || "",
        rep: repName(r["Rep"]), moving: r["Moving Type"] || "", size: r["Size of Move"] || "",
        called: num(r["Called"]), contacted: num(r["Contacted"]), repeat: +r["Repeat Number"] === 1,
        cost: num(r["Lead Cost"]),
      }));
      // how many leads each customer (one phone) sent, both years, both companies
      D.ckN = new Map();
      rows.forEach(r => D.ckN.set(r.ck, (D.ckN.get(r.ck) || 0) + 1));
      return rows;
    }

    // the selection: this year (company-filtered) and last year up to the same day
    function slice() {
      const y = S.year, rows = D.rows.filter(r => S.co === "all" || r.co === S.co);
      const cur = rows.filter(r => r.d.slice(0, 4) === y);
      let cut = "";
      cur.forEach(r => { if (r.d > cut) cut = r.d; });
      const ly = String(+y - 1), lyCut = ly + cut.slice(4);
      const prev = rows.filter(r => r.d.slice(0, 4) === ly && r.d <= lyCut);
      // the month still coming in: its leads are days old and not yet worked, so its bad share is not drawn
      const dim = cut ? new Date(Date.UTC(+cut.slice(0, 4), +cut.slice(5, 7), 0)).getUTCDate() : 0;
      const partial = cut && +cut.slice(8, 10) < dim ? cut.slice(0, 7) : null;
      return { cur, prev, cut, partial };
    }
    const fullMonths = sel => [...new Set(sel.cur.map(r => r.m))].sort().filter(m => m !== sel.partial);

    function agg(rows, keyFn) {
      const m = new Map();
      rows.forEach(r => {
        const k = keyFn(r);
        if (k == null) return;
        let a = m.get(k);
        if (!a) m.set(k, a = { k, n: 0, bad: 0, exp: 0, cost: 0, costN: 0, costAll: 0, junk: 0, noReason: 0,
                               noContact: 0, notCalled: 0, repeat: 0, fromCall: 0, grp: {}, reason: {} });
        a.n++;
        if (r.exp) a.exp++;
        if (r.cost != null) a.costAll += r.cost;
        if (!r.bad) return;
        a.bad++;
        if (r.cost != null) { a.cost += r.cost; a.costN++; }
        if (r.grp === "Junk lead") a.junk++;
        if (r.grp === "No reason given") a.noReason++;
        if (r.contacted === 0) a.noContact++;
        if (r.called === 0) a.notCalled++;
        if (r.repeat) a.repeat++;
        if (r.fromCall) a.fromCall++;
        a.grp[r.grp] = (a.grp[r.grp] || 0) + 1;
        a.reason[r.reason] = (a.reason[r.reason] || 0) + 1;
      });
      return [...m.values()].map(a => Object.assign(a, { share: a.n ? a.bad / a.n : null }));
    }
    const topOf = o => { let best = null, n = 0; Object.keys(o).forEach(k => { if (o[k] > n) { n = o[k]; best = k; } }); return best; };
    const topReason = a => {
      const o = Object.assign({}, a.reason);
      ["Read Note", "(no flag)"].forEach(k => delete o[k]);
      return topOf(o);
    };

    function costMonths(rows) {
      let last = "";
      rows.forEach(r => { if (r.cost != null && r.m > last) last = r.m; });
      if (!last) return null;
      const first = rows.reduce((a, r) => (r.cost != null && (!a || r.m < a) ? r.m : a), "");
      const nm = m => MONL[+m.slice(5, 7) - 1];
      return first === last ? nm(last) : nm(first) + "–" + nm(last);
    }

    function draw() {
      shell();
      const body = host.querySelector("#blBody");
      if (D.err) { RSC.failed(body, { title: "Bad Leads couldn't load", error: String(D.err), onRetry: () => { D.err = null; load(); } }); return; }
      if (!D.rows) { body.innerHTML = RSC.loadingHtml("Bad Leads", "Reading every lead…"); return; }
      const sel = slice();
      if (!sel.cur.length) { body.innerHTML = RSC.emptyHtml({ title: "No leads in " + S.year, body: "Pick the other year or company." }); return; }
      ({ overview, sources, reasons, areas, people, leads, offenders })[S.tab](body, sel);
    }

    /* ---------------- Overview ---------------- */
    function overview(body, sel) {
      const T = agg(sel.cur, () => "all")[0], P = agg(sel.prev, () => "all")[0];
      const fam = agg(sel.cur, r => r.fam).filter(a => a.n >= 100).sort((a, b) => b.share - a.share);
      // the headline names a source we PAY for: "Moveboard" / "Other" are leads without a real source
      const worst = fam.filter(a => a.cost > 0)[0];
      const cm = costMonths(sel.cur);
      const costAll = sel.cur.reduce((s, r) => s + (r.cost || 0), 0);
      const tiles = [
        { label: "Bad leads", value: fmtN(T.bad), sub: pct(T.share) + " of " + fmtN(T.n) + " leads",
          delta: P && P.n ? { text: pp(T.share - P.share) + " vs " + (+S.year - 1) + " (marking changed)", dir: T.share > P.share ? "up" : "down", good: null } : null },
        { label: "Ad money on bad leads", value: moneyK(T.costN ? T.cost : null),
          sub: cm ? pct(costAll ? T.cost / costAll : null) + " of the ad money, " + cm : "no ad ledger for these months" },
        { label: "Junk leads", value: fmtN(T.junk), sub: pct(T.bad ? T.junk / T.bad : null) + " of bad leads: the lead itself was bad",
          title: GROUP_TIP["Junk lead"] },
        { label: "Marked bad, never reached", value: fmtN(T.noContact),
          sub: pct(T.bad ? T.noContact / T.bad : null) + " of bad leads had no two-way contact" },
        { label: "No reason given", value: fmtN(T.noReason), sub: pct(T.bad ? T.noReason / T.bad : null) + " of bad leads" },
        { label: "Left to expire, unmarked", value: fmtN(T.exp), sub: pct(T.n ? T.exp / T.n : null) + " of leads: lost, no reason" },
      ];
      body.innerHTML = RSC.headlineHtml("<b>" + fmtN(T.bad) + "</b> of <b>" + fmtN(T.n) + "</b> leads in " + S.year
          + (S.co !== "all" ? " (" + esc(CO_LABEL[S.co]) + ")" : "") + " were marked Bad Lead (<b>" + pct(T.share) + "</b>)."
          + (worst ? " The worst paid source is <b>" + esc(worst.k) + "</b>, " + pct(worst.share) + " bad." : "")
          + (T.costN ? " They took <b>" + moneyK(T.cost) + "</b> of ad money" + (cm ? " (" + cm + ")" : "") + "." : ""))
        + RSC.kpisHtml(tiles)
        + '<p class="bl-note">Comparing with ' + (+S.year - 1) + ": until late 2025 most lost leads were left to "
        + "<b>expire</b> rather than be marked Bad Lead, so last year's bad share is low and most of the rise is the "
        + "team marking leads. Leads lost either way (bad or expired): <b>" + pct(T.n ? (T.bad + T.exp) / T.n : null)
        + "</b> this year against <b>" + pct(P && P.n ? (P.bad + P.exp) / P.n : null) + "</b> last year to the same day."
        + " The newest weeks' leads are still being worked, so their bad share rises as salespeople mark them"
        + (sel.partial ? "; " + MONL[+sel.partial.slice(5, 7) - 1] + " shows its leads so far, without a share" : "") + ".</p>"
        + '<div id="blMonth"></div><div class="rs-grid2"><div id="blGrp"></div><div id="blFam"></div></div>';

      // the months: bars = bad leads, lines = bad share this year and last
      const months = [...new Set(sel.cur.map(r => r.m))].sort();
      const byM = new Map(agg(sel.cur, r => r.m).map(a => [a.k, a]));
      const prevBy = new Map(agg(sel.prev, r => String(+r.m.slice(0, 4) + 1) + r.m.slice(4)).map(a => [a.k, a]));
      const shareOf = (a, m) => !a || m === sel.partial ? null : Math.round(a.share * 1000) / 10;
      RSC.chartCard(body.querySelector("#blMonth"), {
        title: "Bad leads by month", key: "bl-month",
        buildChart: cv => new Chart(cv, {
          data: {
            labels: months.map(m => MON[+m.slice(5, 7) - 1] + (m === sel.partial ? " so far" : "")),
            datasets: [
              { type: "bar", label: "Bad leads", data: months.map(m => byM.get(m).bad), backgroundColor: css("--red") + "cc", yAxisID: "y", order: 2 },
              { type: "line", label: "Bad share " + S.year, data: months.map(m => shareOf(byM.get(m), m)), borderColor: css("--ink"), backgroundColor: css("--ink"), yAxisID: "y2", tension: .25, order: 1 },
              { type: "line", label: "Bad share " + (+S.year - 1), data: months.map(m => shareOf(prevBy.get(m), m)), borderColor: css("--muted"), borderDash: [5, 4], backgroundColor: css("--muted"), yAxisID: "y2", tension: .25, order: 1 },
            ],
          },
          options: { responsive: true, maintainAspectRatio: false, interaction: { mode: "index", intersect: false },
            plugins: { legend: { position: "bottom" }, tooltip: { callbacks: { label: c => c.dataset.label + ": " + (c.dataset.yAxisID === "y2" ? c.raw + "%" : fmtN(c.raw)) } } },
            scales: { y: { beginAtZero: true, title: { display: true, text: "Bad leads" } },
                      y2: { beginAtZero: true, position: "right", grid: { display: false }, ticks: { callback: v => v + "%" } } } },
        }),
        buildTable: () => RSC.table([
          { key: "k", label: "Month" }, { key: "n", label: "Leads", align: "num", fmt: fmtN },
          { key: "bad", label: "Bad", align: "num", fmt: fmtN }, { key: "share", label: "Bad share", align: "num", fmt: pct1 },
          { key: "ly", label: "Last year", align: "num", fmt: pct1 }, { key: "exp", label: "Expired, unmarked", align: "num", fmt: fmtN },
          { key: "cost", label: "Ad money on bad", align: "num", fmt: money },
        ], months.map(m => { const a = byM.get(m), p = prevBy.get(m);
          return { k: MONL[+m.slice(5, 7) - 1], n: a.n, bad: a.bad, share: a.share, ly: p ? p.share : null, exp: a.exp, cost: a.costN ? a.cost : null }; }),
          { k: "Total", n: T.n, bad: T.bad, share: T.share, ly: P ? P.share : null, exp: T.exp, cost: T.costN ? T.cost : null }),
      });

      body.querySelector("#blGrp").innerHTML = '<div class="bl-card"><h3>Why they were bad</h3><p class="bl-cs">The salesperson\'s reason, grouped. Hover a group for what is in it.</p>'
        + bars(GROUPS.map(g => ({ k: g, v: T.grp[g] || 0, tip: GROUP_TIP[g] })), T.bad) + "</div>";
      body.querySelector("#blFam").innerHTML = '<div class="bl-card"><h3>Bad share by source</h3><p class="bl-cs">Sources with 100 or more leads, worst first.</p>'
        + bars(fam.slice(0, 12).map(a => ({ k: a.k, v: a.share, lab: pct(a.share) + " · " + fmtN(a.bad) })), 1, true) + "</div>";
    }

    function bars(items, total, isShare) {
      const mx = Math.max.apply(null, items.map(i => i.v).concat([0]));
      return '<div class="bl-bars">' + items.map(i => '<div class="bl-row"' + (i.tip ? ' title="' + esc(i.tip) + '"' : "") + '>'
        + '<span class="bl-lab">' + esc(i.k) + "</span>"
        + '<span class="bl-trk"><span class="bl-fill" style="display:block;width:' + (mx ? Math.round(i.v / mx * 100) : 0) + '%"></span></span>'
        + '<span class="bl-v">' + (i.lab ? esc(i.lab) : "<b>" + fmtN(i.v) + "</b> · " + pct(total ? i.v / total : null)) + "</span></div>").join("") + "</div>";
    }

    // a heat table: rows x columns of counts (or shares), each cell shaded by its value
    function heat(rowKeys, colKeys, cell, o) {
      o = o || {};
      let mx = 0;
      rowKeys.forEach(rk => colKeys.forEach(ck => { const v = cell(rk, ck); if (v != null && v > mx) mx = v; }));
      return '<div class="bl-wrap"><table class="rs-table bl-heat bl-t"><thead><tr><th>' + esc(o.corner || "") + "</th>"
        + colKeys.map(ck => '<th class="num">' + esc(o.colLab ? o.colLab(ck) : ck) + "</th>").join("") + "</tr></thead><tbody>"
        + rowKeys.map(rk => "<tr><td class=\"nowrap\">" + esc(o.rowLab ? o.rowLab(rk) : rk) + "</td>" + colKeys.map(ck => {
          const v = cell(rk, ck), a = v == null || !mx ? 0 : Math.min(1, v / mx);
          return '<td class="bl-h" style="background:rgba(224,85,107,' + (a * 0.55).toFixed(2) + ')"'
            + (o.tip ? ' title="' + esc(o.tip(rk, ck)) + '"' : "") + ">" + (v == null ? "—" : (o.fmt || fmtN)(v)) + "</td>";
        }).join("") + "</tr>").join("") + "</tbody></table></div>";
    }

    /* ---------------- Sources ---------------- */
    function sources(body, sel) {
      const T = agg(sel.cur, () => "all")[0];
      const prev = new Map(agg(sel.prev, r => r.fam).map(a => [a.k, a]));
      const fam = agg(sel.cur, r => r.fam).sort((a, b) => (b.cost - a.cost) || (b.bad - a.bad));
      const cm = costMonths(sel.cur);
      const rows = fam.map(a => {
        const p = prev.get(a.k);
        return { k: a.k, n: a.n, bad: a.bad, share: a.share, vs: a.share - T.share, ly: p && p.n >= 20 ? p.share : null,
                 cost: a.costN ? a.cost : null, cpl: a.costN && a.bad ? a.cost / a.costN : null,
                 junk: a.bad ? a.junk / a.bad : null, rep: a.repeat, call: a.fromCall, top: topReason(a) || "—" };
      });
      const big = fam.filter(a => a.n >= 100).map(a => a.k).slice(0, 12);
      const months = fullMonths(sel);
      const fm = new Map(agg(sel.cur, r => r.fam + "|" + r.m).map(a => [a.k, a]));
      body.innerHTML = RSC.headlineHtml("Bad leads by the source Source Analysis counts. <b>"
          + fmtN(T.fromCall) + "</b> bad leads take their source from what the customer said on the call.")
        + '<div class="bl-card"><h3>Every source</h3><p class="bl-cs">Sorted by ad money spent on its bad leads'
        + (cm ? " (" + cm + ")" : "") + ". <b>vs all</b>: the source's bad share against all sources together. "
        + "<b>Cost a lead</b>: what one of its bad leads cost on average.</p><div class=\"bl-wrap\">"
        + RSC.table([
          { key: "k", label: "Source" }, { key: "n", label: "Leads", align: "num", fmt: fmtN },
          { key: "bad", label: "Bad", align: "num", fmt: fmtN }, { key: "share", label: "Bad share", align: "num", fmt: pct },
          { key: "vs", label: "vs all", align: "num", fmt: pp }, { key: "ly", label: "Last year", align: "num", fmt: pct },
          { key: "cost", label: "Ad money on bad", align: "num", fmt: money }, { key: "cpl", label: "Cost a lead", align: "num", fmt: money },
          { key: "junk", label: "Junk", align: "num", fmt: pct }, { key: "rep", label: "Repeat no.", align: "num", fmt: fmtN },
          { key: "call", label: "From the call", align: "num", fmt: fmtN }, { key: "top", label: "Top reason" },
        ], rows, { k: "All sources", n: T.n, bad: T.bad, share: T.share, cost: T.costN ? T.cost : null,
                   junk: T.bad ? T.junk / T.bad : null, rep: T.repeat, call: T.fromCall }).replace('class="tab"', 'class="rs-table bl-t"')
        + "</div></div>"
        + '<div class="bl-card"><h3>Bad share by month, source by source</h3><p class="bl-cs">Sources with 100 or more leads. Darker is worse.</p>'
        + heat(big, months, (f, m) => { const a = fm.get(f + "|" + m); return a && a.n >= 5 ? a.share : null; },
               { corner: "Source", fmt: pct, colLab: m => MON[+m.slice(5, 7) - 1],
                 tip: (f, m) => { const a = fm.get(f + "|" + m); return a ? f + ", " + MONL[+m.slice(5, 7) - 1] + ": " + a.bad + " of " + a.n + " leads" : ""; } })
        + "</div>"
        + '<div class="bl-card"><h3>Why each source\'s leads were bad</h3><p class="bl-cs">Share of the source\'s bad leads in each reason group.</p>'
        + heat(big, GROUPS, (f, g) => { const a = fam.find(x => x.k === f); return a && a.bad ? (a.grp[g] || 0) / a.bad : null; },
               { corner: "Source", fmt: pct }) + "</div>";
    }

    /* ---------------- Reasons ---------------- */
    function reasons(body, sel) {
      const T = agg(sel.cur, () => "all")[0], P = agg(sel.prev, () => "all")[0] || { reason: {}, grp: {}, bad: 0 };
      const bad = sel.cur.filter(r => r.bad);
      const byG = {};
      bad.forEach(r => { (byG[r.grp] = byG[r.grp] || {})[r.reason] = (byG[r.grp] && byG[r.grp][r.reason] || 0) + 1; });
      const rows = [];
      GROUPS.forEach(g => {
        const n = T.grp[g] || 0;
        rows.push('<tr class="rs-group"><td title="' + esc(GROUP_TIP[g]) + '">' + esc(g) + '</td><td class="num">' + fmtN(n)
          + '</td><td class="num">' + pct(T.bad ? n / T.bad : null) + '</td><td class="num">' + fmtN(P.grp[g] || 0) + "</td></tr>");
        Object.keys(byG[g] || {}).sort((a, b) => byG[g][b] - byG[g][a]).forEach(rs => {
          rows.push('<tr class="bl-sub"><td>' + esc(rs) + '</td><td class="num">' + fmtN(byG[g][rs]) + '</td><td class="num">'
            + pct(T.bad ? byG[g][rs] / T.bad : null) + '</td><td class="num">' + fmtN(P.reason[rs] || 0) + "</td></tr>");
        });
      });
      const months = fullMonths(sel);
      const gm = new Map(agg(sel.cur, r => r.grp + "|" + r.m).map(a => [a.k, a]));
      const mAll = new Map(agg(sel.cur, r => r.m).map(a => [a.k, a]));
      const named = Object.assign({}, T.grp);
      delete named["No reason given"];
      body.innerHTML = RSC.headlineHtml("The most common reason is <b>" + esc((topOf(named) || "—").toLowerCase()) + "</b>; <b>"
          + pct(T.bad ? T.noReason / T.bad : null) + "</b> of bad leads carry no reason a report can read.")
        + '<div class="rs-grid2"><div class="bl-card"><h3>Every reason</h3><p class="bl-cs">The flag the salesperson picked, by group. Last year counts to the same day.</p><div class="bl-wrap">'
        + '<table class="rs-table bl-t"><thead><tr><th>Reason</th><th class="num">Bad leads</th><th class="num">Share</th><th class="num">Last year</th></tr></thead><tbody>'
        + rows.join("") + "</tbody></table></div></div>"
        + '<div class="bl-card"><h3>Reasons month by month</h3><p class="bl-cs">Share of each month\'s bad leads.</p>'
        + heat(GROUPS, months, (g, m) => { const a = gm.get(g + "|" + m), t = mAll.get(m); return a && t && t.bad ? a.bad / t.bad : (t && t.bad ? 0 : null); },
               { corner: "Reason", fmt: pct, colLab: m => MON[+m.slice(5, 7) - 1] }) + "</div></div>";
    }

    /* ---------------- Areas ---------------- */
    function areas(body, sel) {
      const T = agg(sel.cur, () => "all")[0];
      const st = agg(sel.cur, r => r.st).sort((a, b) => b.bad - a.bad);
      if (S.state && !st.find(a => a.k === S.state)) S.state = "";
      const out = a => a.reason["Out Of Service Area"] || 0;
      const rows = st.map(a => ({ k: a.k, n: a.n, bad: a.bad, share: a.share, vs: a.share - T.share, cost: a.costN ? a.cost : null,
                                  out: out(a), junk: a.bad ? a.junk / a.bad : null, top: topReason(a) || "—" }));
      const pick = S.state || (st[0] && st[0].k);
      const cty = agg(sel.cur.filter(r => r.st === pick), r => r.county || "(no address)").filter(a => a.n >= 20)
        .sort((a, b) => b.bad - a.bad);
      body.innerHTML = RSC.headlineHtml("By the state and county of the pickup address. <b>" + fmtN(T.reason["Out Of Service Area"] || 0)
          + "</b> bad leads were out of our service area.")
        + '<div class="bl-card"><h3>By state</h3><p class="bl-cs">Click a state for its counties.</p><div class="bl-wrap">'
        + '<table class="rs-table bl-t"><thead><tr><th>State</th><th class="num">Leads</th><th class="num">Bad</th><th class="num">Bad share</th><th class="num">vs all</th><th class="num">Ad money on bad</th><th class="num">Out of area</th><th class="num">Junk</th><th>Top reason</th></tr></thead><tbody>'
        + rows.map(r => '<tr class="click' + (r.k === pick ? " bl-sel" : "") + '" data-st="' + esc(r.k) + '"><td class="strong">' + esc(r.k) + '</td><td class="num">' + fmtN(r.n)
          + '</td><td class="num">' + fmtN(r.bad) + '</td><td class="num">' + pct(r.share) + '</td><td class="num ' + (r.vs > 0.03 ? "bl-up" : r.vs < -0.03 ? "bl-down" : "") + '">' + pp(r.vs)
          + '</td><td class="num">' + money(r.cost) + '</td><td class="num">' + fmtN(r.out) + '</td><td class="num">' + pct(r.junk) + "</td><td>" + esc(r.top) + "</td></tr>").join("")
        + "</tbody></table></div></div>"
        + '<div class="bl-card"><h3>Counties in ' + esc(pick || "—") + '</h3><p class="bl-cs">Counties with 20 or more leads, most bad leads first.</p><div class="bl-wrap">'
        + RSC.table([{ key: "k", label: "County" }, { key: "n", label: "Leads", align: "num", fmt: fmtN },
          { key: "bad", label: "Bad", align: "num", fmt: fmtN }, { key: "share", label: "Bad share", align: "num", fmt: pct },
          { key: "cost", label: "Ad money on bad", align: "num", fmt: money }, { key: "top", label: "Top reason" }],
          cty.map(a => ({ k: a.k, n: a.n, bad: a.bad, share: a.share, cost: a.costN ? a.cost : null, top: topReason(a) || "—" })))
          .replace('class="tab"', 'class="rs-table bl-t"') + "</div></div>";
      body.querySelectorAll("tr[data-st]").forEach(tr => tr.onclick = () => { S.state = tr.dataset.st; draw(); });
    }

    /* ---------------- Salespeople: the list, and one person's profile ---------------- */
    function people(body, sel) {
      if (S.rep) return person(body, sel);
      const T = agg(sel.cur, () => "all")[0];
      const ps = agg(sel.cur, r => r.rep).filter(a => a.n >= 20).sort((a, b) => b.bad - a.bad);
      body.innerHTML = RSC.headlineHtml("Each salesperson's leads and the ones they marked bad. <b>" + fmtN(T.noContact)
          + "</b> bad leads were marked without any two-way contact with the customer.")
        + '<div class="bl-card"><h3>By salesperson</h3><p class="bl-cs">The lead\'s assigned salesperson, 20 or more leads. Click a salesperson for their profile and every lead.</p><div class="bl-wrap">'
        + '<table class="rs-table bl-t"><thead><tr><th>Salesperson</th><th class="num">Leads</th><th class="num">Bad</th><th class="num">Bad share</th><th class="num">vs team</th>'
        + '<th class="num">No reason given</th><th class="num">Never reached</th><th class="num">Never called</th><th class="num">Junk</th><th>Top reason</th></tr></thead><tbody>'
        + ps.map(a => { const vs = a.share - T.share;
          return '<tr class="click" data-person="' + esc(a.k) + '"><td class="strong">' + esc(a.k) + '</td><td class="num">' + fmtN(a.n)
            + '</td><td class="num">' + fmtN(a.bad) + '</td><td class="num">' + pct(a.share) + '</td><td class="num ' + (vs > 0.05 ? "bl-up" : vs < -0.05 ? "bl-down" : "") + '">' + pp(vs)
            + '</td><td class="num">' + pct(a.bad ? a.noReason / a.bad : null) + '</td><td class="num">' + fmtN(a.noContact) + '</td><td class="num">' + fmtN(a.notCalled)
            + '</td><td class="num">' + pct(a.bad ? a.junk / a.bad : null) + "</td><td>" + esc(topReason(a) || "—") + "</td></tr>"; }).join("")
        + "</tbody></table></div></div>";
    }

    function person(body, sel) {
      const name = S.rep;
      const mine = sel.cur.filter(r => r.rep === name);
      const T = agg(sel.cur, () => "all")[0];
      const A = agg(mine, () => "all")[0];
      if (!A) {
        body.innerHTML = '<button type="button" class="rs-btn bl-back" id="blBack">← All salespeople</button>'
          + RSC.emptyHtml({ title: name + " has no leads in " + S.year, body: "Pick the other year or company." });
        body.querySelector("#blBack").onclick = () => { S.rep = null; draw(); };
        return;
      }
      const vs = A.share - T.share;
      const months = [...new Set(sel.cur.map(r => r.m))].sort();
      const pm = new Map(agg(mine, r => r.m).map(a => [a.k, a])), tm = new Map(agg(sel.cur, r => r.m).map(a => [a.k, a]));
      const custs = new Set(mine.filter(r => r.bad).map(r => r.ck)).size;
      body.innerHTML = '<button type="button" class="rs-btn bl-back" id="blBack">← All salespeople</button>'
        + RSC.headlineHtml("<b>" + esc(name) + "</b>: " + fmtN(A.n) + " leads in " + S.year + ", <b>" + fmtN(A.bad)
          + "</b> marked bad (<b>" + pct(A.share) + "</b>, the team " + pct(T.share) + ")."
          + (A.noContact ? " <b>" + fmtN(A.noContact) + "</b> of them without ever reaching the customer." : ""))
        + RSC.kpisHtml([
          { label: "Leads", value: fmtN(A.n), sub: fmtN(custs) + " customers among the bad ones" },
          { label: "Bad leads", value: fmtN(A.bad), sub: pct(A.share) + " of their leads",
            delta: { text: pp(vs) + " vs the team", dir: vs > 0 ? "up" : vs < 0 ? "down" : "flat", good: Math.abs(vs) < 0.02 ? null : vs < 0 } },
          { label: "No reason given", value: pct(A.bad ? A.noReason / A.bad : null), sub: fmtN(A.noReason) + " bad leads; the team " + pct(T.bad ? T.noReason / T.bad : null) },
          { label: "Marked bad, never reached", value: fmtN(A.noContact), sub: "no two-way contact by phone or text" },
          { label: "Never called", value: fmtN(A.notCalled), sub: "bad leads with no call from us" },
          { label: "Left to expire, unmarked", value: fmtN(A.exp), sub: pct(A.n ? A.exp / A.n : null) + " of their leads" },
        ])
        + '<div class="rs-grid2"><div class="bl-card"><h3>Why their leads were bad</h3><p class="bl-cs">Their share against the team\'s.</p>'
        + bars(GROUPS.map(g => ({ k: g, v: A.bad ? (A.grp[g] || 0) / A.bad : 0, tip: GROUP_TIP[g],
            lab: pct(A.bad ? (A.grp[g] || 0) / A.bad : null) + " · team " + pct(T.bad ? (T.grp[g] || 0) / T.bad : null) })), 1, true)
        + '</div><div class="bl-card"><h3>Month by month</h3><p class="bl-cs">Their bad share against the team\'s.</p><div class="bl-wrap">'
        + RSC.table([{ key: "k", label: "Month" }, { key: "n", label: "Leads", align: "num", fmt: fmtN },
            { key: "bad", label: "Bad", align: "num", fmt: fmtN }, { key: "share", label: "Bad share", align: "num", fmt: pct },
            { key: "team", label: "Team", align: "num", fmt: pct }],
            months.filter(m => pm.get(m)).map(m => { const a = pm.get(m), t = tm.get(m);
              return { k: MONL[+m.slice(5, 7) - 1] + (m === sel.partial ? " (so far)" : ""), n: a.n, bad: a.bad,
                       share: m === sel.partial ? null : a.share, team: m === sel.partial ? null : t.share }; }))
          .replace('class="tab"', 'class="rs-table bl-t"')
        + '</div></div></div><div class="bl-card"><h3>' + esc(name) + "'s leads</h3>"
        + '<p class="bl-cs">Click a lead for its full file: the customer, every call and text, the quote and the job. Click a customer for all their leads.</p>'
        + '<div id="blList"></div></div>';
      body.querySelector("#blBack").onclick = () => { S.rep = null; draw(); };
      leadList(body.querySelector("#blList"), mine, { fixedRep: true });
    }

    /* ---------------- Leads: every lead, one customer's leads ---------------- */
    function leads(body, sel) {
      if (S.cust) return customer(body);
      body.innerHTML = RSC.headlineHtml("Every lead in " + S.year + (S.co !== "all" ? " (" + esc(CO_LABEL[S.co]) + ")" : "")
          + ", one by one. Pick what to see; click a lead for its full file, a customer for all their leads, a salesperson for their profile.")
        + '<div class="bl-card"><div id="blList"></div></div>';
      leadList(body.querySelector("#blList"), sel.cur, {});
    }

    function customer(body) {
      const all = D.rows.filter(r => r.ck === S.cust).sort((a, b) => (a.d < b.d ? 1 : -1));
      const back = '<button type="button" class="rs-btn bl-back" id="blBack">← All leads</button>';
      if (!all.length) {
        body.innerHTML = back + RSC.emptyHtml({ title: "This customer is not in the leads any more" });
      } else {
        const names = [...new Set(all.map(r => r.cust))];
        const nBad = all.filter(r => r.bad).length, nExp = all.filter(r => r.exp).length;
        const nConf = all.filter(r => r.status === "Confirmed").length;
        const list = xs => [...new Set(xs)].filter(Boolean).join(", ") || "—";
        body.innerHTML = back
          + RSC.headlineHtml("<b>" + esc(names[0]) + "</b>" + (names.length > 1 ? " (also as " + esc(names.slice(1, 4).join(", ")) + ")" : "")
            + ": " + fmtN(all.length) + " lead" + (all.length === 1 ? "" : "s") + " from the same phone since January 2025, <b>"
            + fmtN(nBad) + "</b> marked bad, " + fmtN(nConf) + " confirmed, " + fmtN(nExp) + " left to expire.")
          + '<div class="bl-card"><div class="bl-who"><span>First lead <b>' + esc(all[all.length - 1].d) + "</b></span><span>Last lead <b>" + esc(all[0].d)
          + "</b></span><span>Sources <b>" + esc(list(all.map(r => r.fam))) + "</b></span><span>Salespeople <b>" + esc(list(all.map(r => r.rep)))
          + "</b></span><span>Company <b>" + esc(list(all.map(r => CO_LABEL[r.co]))) + "</b></span></div></div>"
          + '<div class="bl-card"><p class="bl-cs">Both years and both companies, newest first. Click a lead for its full file.</p><div id="blList"></div></div>';
        leadList(body.querySelector("#blList"), all, { noFilters: true });
      }
      body.querySelector("#blBack").onclick = () => { S.cust = null; S.f.status = "bad"; draw(); };
    }

    // the lead list with its filters. Every row opens the portal's one lead file (sales-team.js: any [data-lead] row)
    function leadList(host, pool, opt) {
      opt = opt || {};
      const F = S.f;
      const STAT = [["bad", "Bad leads"], ["all", "All leads"], ["expired", "Left to expire"], ["confirmed", "Confirmed"],
                    ["open", "Still open"]];
      const reps = [...new Set(pool.map(r => r.rep))].sort(), fams = [...new Set(pool.map(r => r.fam))].sort();
      if (F.rep && reps.indexOf(F.rep) < 0) F.rep = "";
      if (F.fam && fams.indexOf(F.fam) < 0) F.fam = "";
      host.innerHTML = (opt.noFilters ? "" : '<div class="bl-filters" id="blFl">'
          + '<label class="bl-fld"><span>Search</span><input class="rs-inp" id="blQ" type="search" placeholder="Customer name or request #" value="' + esc(S.q) + '"></label>'
          + "</div>") + '<div id="blLT"></div>';
      let limit = 300;
      const keep = r => {
        if (opt.noFilters) return true;
        if (F.status === "bad" && !r.bad) return false;
        if (F.status === "expired" && !r.exp) return false;
        if (F.status === "confirmed" && r.status !== "Confirmed") return false;
        if (F.status === "open" && (r.bad || r.exp || r.status === "Confirmed")) return false;
        if (!opt.fixedRep && F.rep && r.rep !== F.rep) return false;
        if (F.fam && r.fam !== F.fam) return false;
        if (F.grp && r.grp !== F.grp) return false;
        if (F.reached === "no" && r.contacted !== 0) return false;
        if (F.reached === "yes" && r.contacted !== 1) return false;
        if (F.reached === "nocall" && r.called !== 0) return false;
        const q = S.q.trim().toLowerCase();
        if (q && r.cust.toLowerCase().indexOf(q) < 0 && String(r.job || "").indexOf(q) < 0) return false;
        return true;
      };
      const yn = v => v == null ? '<td class="dim">—</td>' : v ? "<td>yes</td>" : '<td class="bl-no">no</td>';
      function paint() {
        const L = pool.filter(keep).sort((a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : 0));
        const cost = L.reduce((s, r) => s + (r.cost || 0), 0);
        host.querySelector("#blLT").innerHTML = '<p class="bl-cs"><b>' + fmtN(L.length) + "</b> lead" + (L.length === 1 ? "" : "s")
          + (cost ? " · " + money(cost) + " of ad money" : "") + (L.length > limit ? " · the newest " + fmtN(limit) + " shown" : "") + "</p>"
          + (L.length ? '<div class="bl-wrap"><table class="rs-table bl-t"><thead><tr><th>Request #</th><th>Came in</th><th>Customer</th>' + (opt.fixedRep ? "" : "<th>Salesperson</th>") + '<th>Source</th>'
          + '<th>Status</th><th>Reason</th><th>Called</th><th>Reached</th><th class="num">Calls out</th><th class="num">Quote</th><th class="num">Ad cost</th></tr></thead><tbody>'
          + L.slice(0, limit).map(r => {
            const n = D.ckN.get(r.ck) || 1;
            return '<tr class="click" data-lead="' + esc(r.jk) + '" title="Open the lead file">'
              + '<td class="nowrap">' + esc(r.job == null ? "" : r.job) + (r.co === "Tuji" ? ' <span class="bl-dim">Tuji</span>' : "") + "</td>"
              + '<td class="nowrap">' + esc(r.d) + "</td>"
              + '<td><a href="#" data-cust="' + esc(r.ck) + '" title="All this customer\'s leads">' + esc(r.cust) + "</a>"
              + (n > 1 ? ' <span class="bl-dim">· ' + n + " leads</span>" : "") + "</td>"
              + (opt.fixedRep ? "" : "<td>" + (r.rep === "Unassigned" ? esc(r.rep) : personLink(r.rep)) + "</td>")
              + "<td>" + esc(r.fam) + (r.fromCall ? ' <span class="bl-dim" title="Taken from what the customer said on the call">☎</span>' : "") + "</td>"
              + "<td>" + esc(r.status || "—") + "</td><td>" + (r.bad ? esc(r.reason) : '<span class="bl-dim">—</span>') + "</td>"
              + yn(r.called) + yn(r.contacted)
              + '<td class="num">' + (r.outCalls == null ? "—" : fmtN(r.outCalls)) + "</td>"
              + '<td class="num">' + money(r.quote) + '</td><td class="num">' + money(r.cost) + "</td></tr>";
          }).join("") + "</tbody></table></div>"
          + (L.length > limit ? '<button type="button" class="rs-btn bl-more" id="blMore">Show ' + fmtN(Math.min(300, L.length - limit)) + " more</button>" : "")
          : RSC.emptyHtml({ title: "No lead matches", body: "Loosen a filter or clear the search." }));
        const more = host.querySelector("#blMore");
        if (more) more.onclick = () => { limit += 300; paint(); };
      }
      // the kit's dropdowns (the page standard allows no bare browser dropdown)
      const fl = host.querySelector("#blFl");
      const pick = (label, values, k, o) => RSC.localSelect(fl, Object.assign({ label: label, values: values, value: F[k],
        onChange: v => { F[k] = v; limit = 300; paint(); } }, o || {}));
      if (fl) {
        pick("Leads", STAT.map(o => ({ v: o[0], l: o[1] })), "status", { required: true });
        if (!opt.fixedRep) pick("Salesperson", reps, "rep", { allLabel: "Everyone" });
        pick("Source", fams, "fam", { allLabel: "Every source" });
        pick("Reason", GROUPS, "grp", { allLabel: "Every reason" });
        pick("Contact", [{ v: "no", l: "Never reached" }, { v: "nocall", l: "Never called" }, { v: "yes", l: "Reached" }], "reached",
             { allLabel: "Any" });
      }
      const q = host.querySelector("#blQ");
      let t = null;
      if (q) q.oninput = () => { clearTimeout(t); t = setTimeout(() => { S.q = q.value; limit = 300; paint(); }, 200); };
      paint();
    }

    /* ---------------- Worst offenders ---------------- */
    function offenders(body, sel) {
      const T = agg(sel.cur, () => "all")[0];
      const fam = agg(sel.cur, r => r.fam);
      // rising: the last three full months against the three before (the current month is still filling)
      const full = fullMonths(sel), last3 = full.slice(-3), prev3 = full.slice(-6, -3);
      const inM = set => r => set.indexOf(r.m) >= 0;
      const a3 = new Map(agg(sel.cur.filter(inM(last3)), r => r.fam).map(a => [a.k, a]));
      const b3 = new Map(agg(sel.cur.filter(inM(prev3)), r => r.fam).map(a => [a.k, a]));
      const rising = [...a3.values()].filter(a => a.n >= 60 && b3.get(a.k) && b3.get(a.k).n >= 60)
        .map(a => ({ k: a.k, now: a.share, before: b3.get(a.k).share, d: a.share - b3.get(a.k).share }))
        .filter(x => x.d > 0).sort((a, b) => b.d - a.d).slice(0, 6);
      const reps = agg(sel.cur, r => r.rep).filter(a => a.n >= 20 && a.k !== "Unassigned" && a.k !== "Test / training accounts");
      // a lead with no county has no address: that is missing data, not an area
      const cty = agg(sel.cur.filter(r => r.county), r => r.county + ", " + r.st).filter(a => a.n >= 50);
      const mlab = ms => ms.length ? MON[+ms[0].slice(5, 7) - 1] + "–" + MON[+ms[ms.length - 1].slice(5, 7) - 1] : "";
      const card = (title, sub, cols, rows) => '<div class="bl-card"><h3>' + esc(title) + '</h3><p class="bl-cs">' + esc(sub) + "</p>"
        + (rows.length ? RSC.table(cols, rows).replace('class="tab"', 'class="rs-table bl-t"') : '<p class="bl-cs">Nothing qualifies yet.</p>') + "</div>";
      body.innerHTML = RSC.headlineHtml("Where bad leads cost most, and who and what stands out against the whole ("
          + pct(T.share) + " bad overall).")
        + '<div class="rs-grid2"><div>'
        + card("Most ad money on bad leads", "Sources by the ad money their bad leads took.",
               [{ key: "k", label: "Source" }, { key: "cost", label: "Ad money on bad", align: "num", fmt: money },
                { key: "bad", label: "Bad", align: "num", fmt: fmtN }, { key: "share", label: "Bad share", align: "num", fmt: pct }],
               fam.filter(a => a.costN).sort((a, b) => b.cost - a.cost).slice(0, 6).map(a => ({ k: a.k, cost: a.cost, bad: a.bad, share: a.share })))
        + card("Highest bad share", "Sources with 100 or more leads.",
               [{ key: "k", label: "Source" }, { key: "share", label: "Bad share", align: "num", fmt: pct },
                { key: "bad", label: "Bad", align: "num", fmt: fmtN }, { key: "n", label: "Leads", align: "num", fmt: fmtN },
                { key: "top", label: "Top reason" }],
               fam.filter(a => a.n >= 100).sort((a, b) => b.share - a.share).slice(0, 6).map(a => ({ k: a.k, share: a.share, bad: a.bad, n: a.n, top: topReason(a) || "—" })))
        + card("Getting worse", "Bad share " + mlab(last3) + " against " + mlab(prev3) + ", sources with 60 or more leads in each.",
               [{ key: "k", label: "Source" }, { key: "before", label: mlab(prev3), align: "num", fmt: pct },
                { key: "now", label: mlab(last3), align: "num", fmt: pct }, { key: "d", label: "Change", align: "num", fmt: pp }], rising)
        + card("Most repeat numbers marked bad", "The same phone sent a lead in the 30 days before: often a duplicate the platform sold again.",
               [{ key: "k", label: "Source" }, { key: "rep", label: "Repeat no.", align: "num", fmt: fmtN },
                { key: "pc", label: "Of its bad leads", align: "num", fmt: pct }],
               fam.filter(a => a.repeat).sort((a, b) => b.repeat - a.repeat).slice(0, 6).map(a => ({ k: a.k, rep: a.repeat, pc: a.bad ? a.repeat / a.bad : null })))
        + "</div><div>"
        + card("Marked bad without reaching the customer", "Salespeople with the most bad leads that had no two-way contact by phone or text.",
               [{ key: "k", label: "Salesperson", fmt: personLink }, { key: "nc", label: "Never reached", align: "num", fmt: fmtN },
                { key: "pc", label: "Of their bad leads", align: "num", fmt: pct }, { key: "ncall", label: "Never called", align: "num", fmt: fmtN }],
               reps.filter(a => a.noContact).sort((a, b) => b.noContact - a.noContact).slice(0, 6).map(a => ({ k: a.k, nc: a.noContact, pc: a.bad ? a.noContact / a.bad : null, ncall: a.notCalled })))
        + card("Bad leads with no reason", "Salespeople with 30 or more bad leads, by the share they left without a reason.",
               [{ key: "k", label: "Salesperson", fmt: personLink }, { key: "pc", label: "No reason", align: "num", fmt: pct },
                { key: "n", label: "Bad leads", align: "num", fmt: fmtN }],
               reps.filter(a => a.bad >= 30).sort((a, b) => b.noReason / b.bad - a.noReason / a.bad).slice(0, 6).map(a => ({ k: a.k, pc: a.noReason / a.bad, n: a.bad })))
        + card("Highest bad share by salesperson", "Salespeople with 100 or more leads.",
               [{ key: "k", label: "Salesperson", fmt: personLink }, { key: "share", label: "Bad share", align: "num", fmt: pct },
                { key: "vs", label: "vs team", align: "num", fmt: pp }, { key: "n", label: "Leads", align: "num", fmt: fmtN }],
               reps.filter(a => a.n >= 100).sort((a, b) => b.share - a.share).slice(0, 6).map(a => ({ k: a.k, share: a.share, vs: a.share - T.share, n: a.n })))
        + card("Counties with the highest bad share", "Counties with 50 or more leads.",
               [{ key: "k", label: "County" }, { key: "share", label: "Bad share", align: "num", fmt: pct },
                { key: "bad", label: "Bad", align: "num", fmt: fmtN }, { key: "top", label: "Top reason" }],
               cty.sort((a, b) => b.share - a.share).slice(0, 6).map(a => ({ k: a.k, share: a.share, bad: a.bad, top: topReason(a) || "—" })))
        + "</div></div>";
    }

    function load() {
      if (D.loading) return;
      D.loading = true;
      draw();
      RS.load("bad_lead").then(raw => { D.rows = prep(raw || []); D.loading = false; draw(); })
        .catch(e => { D.err = e && e.message || String(e); D.loading = false; draw(); });
    }

    if (D.rows) draw(); else load();
  },
});

/* MONTH OUTLOOK (Financial, id month-outlook) -- Tornike 2026-10-06: "based on the jobs already in
   the calendar today, how will this month end if we book nothing more -- roughly what profit --
   plus which regions, weekdays, sources and salespeople are well booked, and how far ahead the
   jobs were booked (1-7, 8-14, 15-30, 30+ days)."

   The month AS BOOKED, not a forecast of new bookings (he deferred that). Read from
   mart_month_outlook (src/month_outlook.py):
     done      a worked day with its closing sheet -- actual bill and Profit per Job
     done_est  a worked day whose closing is not filed yet -- the booking's estimate
     ahead     today onward, as booked -- cash grand total x the learned increase
   WHERE THE BOOKINGS COME FROM (10 Dec 2026, Gvantsa's report, his "Yes, fix it here"): Zip To Zip Moving's jobs
   from 20 Nov on are read from the software (app_booked), because the Google Calendar is no longer kept; Tuji's
   still come from the calendar. The software's jobs carry no customer name, so the job list shows the request.
     ly / pm   the same month last year / the month before, as billed (reference only)
   Page-local filters (month, company, city on the bar; state, local / long distance, source and
   salesperson in the Filters panel): the global bar's date logic would only confuse a page about
   the future.

   BOOKING RATE BY MOVE DATE (ZTZ-50, Ruso's ask, built 2026-11-10): the strip under the cards.
   Lead rows (Phase leads*) are counts per company x state x city x Local / Long distance, so the
   strip and its same-point comparisons follow Company, State, City and Local / Long distance.
   Source and Sales person do not reach it: Moveboard and the job records name them differently. */
if (window.RS && RS.DATASETS && !RS.DATASETS.month_outlook) {
  RS.DATASETS.month_outlook = {
    table: "mart_month_outlook",
    cols: ["Month", "Day", "Weekday", "Phase", "Is Estimate", "Company", "Request #", "Request Joinkey",
           "Customer", "Job Type", "State", "City", "Source", "Sales Person", "Booked Date", "Lead Days",
           "Lead Bucket", "Calendar Total", "Uplift", "Revenue", "Margin", "Profit", "Built At",
           "Move Type", "Leads", "Qualified", "Booked Leads", "Cancelled", "As Of"],
    dateCols: {}, defaultDate: null,
  };
}

registerPage({
  id: "month-outlook",
  group: "financial",
  title: "Month Outlook",
  async render(host) {
    const num = v => (v == null || v === "" ? 0 : +v);
    const money = v => RS.money0 ? RS.money0(v) : "$" + Math.round(v).toLocaleString();
    const moneyK = v => Math.abs(v) >= 1e6 ? "$" + (v / 1e6).toFixed(2) + "M" : (Math.abs(v) >= 1e3 ? "$" + Math.round(v / 1e3) + "k" : "$" + Math.round(v));
    const fmtN = RS.fmtN;
    const esc = s => RSC.esc(s == null ? "" : String(s));
    host.innerHTML = RSC.loadingHtml("Month Outlook", "Reading the bookings…");
    const all = await RS.load("month_outlook");
    const months = [...new Set(all.map(r => r["Month"]))].sort();
    const S = window.__MO_STATE = window.__MO_STATE || { month: months[0], co: "", city: "" };
    if (months.indexOf(S.month) < 0) S.month = months[0];
    /* THE PAGE'S OWN FILTERS (his ask 2026-10-15: "apply it to montlhy report and other reports
       too"): State (it was a single pick on the bar; now it is the panel's, and multi), Local /
       Long distance, Source and Sales person, in the shell's right-hand Filters panel. They live
       on S for this session -- never in RS.state.multi, never in localStorage. City stays on the bar:
       it narrows within the picked states (all of them when none is picked), as it did within one.
       LOCAL / LONG DISTANCE reads `Job Type`, which is the closing's Moving Type on a worked day and
       the calendar's job type ahead. Measured on every calendar job matched to its closing
       (2026-10-15): Standard 6,021 / Flat Rate 410 / Labor Work 126 closed as Local Moving, every
       one; Regular and Straight Moving closed long distance (32 of 574 swapped between the two,
       3 local). In-Home Estimate (15 local, 4 long distance) and a blank type are not mapped. */
    const PF_JOB = { "Local": ["Local Moving", "Standard", "Flat Rate", "Labor Work"], "Long distance": ["Regular Moving", "Straight Moving"] };
    const PF_NAME = { state: "State", job: "Local / Long distance", source: "Source", sales: "Sales person" };
    if (!S.pf) S.pf = { state: [], job: [], source: [], sales: [] };
    const PF_NOTE = "Local / Long distance reads each job's type: Local Moving, and the booking's Standard, Flat Rate and "
      + "Labor Work jobs (every one of those that has closed was a local move), are Local; Regular and Straight Moving are "
      + "Long distance. In-home estimates and jobs with no type follow neither. Last year and last month are kept as company "
      + "totals, with no state, city, type, source or salesperson, so the comparisons step aside while a filter is on.";

    const style = `<style id="mo-style">
      /* ZTZ-103 (15 Nov, his pick A "wide grid"): no page cap of its own -- the portal's 2100px ceiling
         applies; from 1700px the top row holds the money cards AND the booking rate, and the three
         breakdowns sit side by side. Below that the page stacks as before; a phone gets one column. */
      .mo-wrap{max-width:none}
      .mo-sec-top{display:none}
      .mo-topl,.mo-topr{min-width:0}
      .mo-three{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:14px}
      .mo-three>div:nth-child(3){grid-column:1/-1}
      .mo-bar{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin:4px 0 14px}
      .mo-hero{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
      .mo-card{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:14px 16px;box-shadow:var(--shadow)}
      .mo-card.total{border:2px solid var(--brand)}
      .mo-card .k{font-size:12px;font-weight:800;color:var(--muted)}
      .mo-card .v{font-size:26px;font-weight:800;margin-top:4px;letter-spacing:-.5px}
      .mo-card .s{font-size:12.5px;color:var(--muted);margin-top:3px;line-height:1.5}
      .mo-card .s b{color:var(--ink)}
      .mo-up{color:var(--green, #2e7d32);font-weight:800}.mo-dn{color:var(--red);font-weight:800}
      .mo-sec{font-size:13px;font-weight:800;color:var(--muted);margin:22px 0 8px}
      .mo-days{display:flex;align-items:flex-end;gap:3px;height:150px;border-bottom:1px solid var(--line);padding-top:20px}
      .mo-day{flex:1;display:flex;flex-direction:column;justify-content:flex-end;align-items:stretch;height:100%;position:relative;min-width:0}
      .mo-day i{display:block;border-radius:3px 3px 0 0}
      .mo-day .n{position:absolute;top:-17px;left:0;right:0;text-align:center;font-size:12px;font-weight:700;color:var(--muted)}
      .mo-day.wk{background:color-mix(in srgb,var(--line) 35%,transparent)}
      .mo-day.today{outline:2px solid var(--brand);outline-offset:1px}
      .mo-dlab{display:flex;gap:3px}.mo-dlab span{flex:1;text-align:center;font-size:12px;color:var(--faint);min-width:0}
      .mo-leg{display:flex;gap:14px;font-size:12px;color:var(--muted);margin-top:8px;flex-wrap:wrap}
      .mo-leg i{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:5px;vertical-align:-1px}
      .mo-two{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:14px}
      .mo-hb{display:grid;grid-template-columns:110px minmax(0,1fr) 120px;gap:8px;align-items:center;font-size:12.5px;padding:4px 0}
      .mo-hb .t{height:14px;background:var(--panel-2);border-radius:4px;overflow:hidden;display:flex}
      .mo-hb .t i{display:block;height:100%}
      .mo-hb .r{text-align:right;color:var(--muted);font-variant-numeric:tabular-nums}
      .mo-hb .r b{color:var(--ink)}
      /* ZP-5 (Gvantsa, 15 Nov): By state carries each state's booking rate in a fourth column */
      .mo-hb.st{grid-template-columns:110px minmax(0,1fr) 120px 84px}
      .mo-hb-h{font-size:12px;font-weight:600;color:var(--faint);padding:0 0 4px}
      .mo-hb-h .r{color:var(--faint)}
      /* ZP-4 (Gvantsa, 15 Nov): every comparison says what it is against */
      .mo-br-hd{font-size:12px;font-weight:600;color:var(--faint)}
      .mo-br-hd>span:nth-child(2){text-align:right}
      .mo-cmp-h{font-size:12px;font-weight:600;color:var(--muted);margin-top:8px}
      .mo-tbl{width:100%;border-collapse:collapse;font-size:13px}
      .mo-tbl th{text-align:left;font-size:12px;font-weight:800;color:var(--muted);padding:7px 8px;border-bottom:2px solid var(--line)}
      .mo-tbl td{padding:7px 8px;border-bottom:1px solid var(--line)}
      .mo-tbl .r{text-align:right;font-variant-numeric:tabular-nums}
      .mo-note{font-size:12px;color:var(--faint);line-height:1.55;margin-top:8px}
      .mo-br{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:20px;align-items:center}
      .mo-br-main{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
      .mo-br-cmp{border-left:1px solid var(--line);padding-left:20px}
      .mo-br-row{display:grid;grid-template-columns:minmax(0,1fr) 84px 92px 104px;gap:8px;align-items:baseline;font-size:12.5px;color:var(--muted);padding:3px 0}
      .mo-br-row>b{color:var(--ink);text-align:right;font-variant-numeric:tabular-nums}
      .mo-br-row>span:nth-child(3),.mo-br-row>span:nth-child(4){text-align:right;font-variant-numeric:tabular-nums}
      .mo-br-n{color:var(--faint)}
      /* side by side only where the comparison labels fit on one line; below that the numbers sit on top */
      @media(max-width:1280px){.mo-br{grid-template-columns:1fr;gap:14px}.mo-br-cmp{border-left:0;padding-left:0;border-top:1px solid var(--line);padding-top:10px}}
      @media(min-width:1700px){
        .mo-top{display:grid;grid-template-columns:minmax(0,3fr) minmax(0,2fr);gap:14px;align-items:start}
        .mo-top:not(:has(.mo-br)){grid-template-columns:minmax(0,1fr)}
        .mo-sec-top{display:block}
        .mo-top .mo-br{grid-template-columns:1fr;gap:14px}
        .mo-top .mo-br-cmp{border-left:0;padding-left:0;border-top:1px solid var(--line);padding-top:10px}
        .mo-three{grid-template-columns:repeat(3,minmax(0,1fr))}
        .mo-three>div:nth-child(3){grid-column:auto}
        .mo-days{height:180px}}
      @media(max-width:900px){.mo-three{grid-template-columns:1fr}.mo-three>div:nth-child(3){grid-column:auto}.mo-hero,.mo-two{grid-template-columns:1fr}.mo-hb{grid-template-columns:90px minmax(0,1fr) 100px}.mo-hb.st{grid-template-columns:90px minmax(0,1fr) 100px 76px}}
      @media(max-width:600px){.mo-br-main{grid-template-columns:1fr}.mo-br-row{grid-template-columns:minmax(0,1fr) 54px 76px}.mo-br-row>span:nth-child(4){display:none}}
      /* DESIGN V2 ("Calm finance", 2026-10-06) -- MonthOutlook.dc.html: white cards, sentence-case
         labels, pill month toggle, the blue total card, one delta format. Dark is untouched. */
      body.rs-app.light.v2 .mo-bar{gap:8px;margin:4px 0 18px}
      body.rs-app.light.v2 .mo-card{border-color:var(--line);border-radius:10px;box-shadow:none;padding:16px 18px}
      body.rs-app.light.v2 .mo-card.total{border:1px solid #DCEFB0;background:#F4FAE6}
      body.rs-app.light.v2 .mo-card .k{font-size:13px;font-weight:500;letter-spacing:0;text-transform:none;color:var(--muted)}
      body.rs-app.light.v2 .mo-card.total .k{color:#14301F;font-weight:600}
      body.rs-app.light.v2 .mo-card .v{font-size:30px;font-weight:700;letter-spacing:-.6px;font-variant-numeric:tabular-nums}
      body.rs-app.light.v2 .mo-card.total .v,body.rs-app.light.v2 .mo-card.total .s,body.rs-app.light.v2 .mo-card.total .s b{color:#14301F}
      body.rs-app.light.v2 .mo-card .s{font-size:13px}
      body.rs-app.light.v2 .mo-card .s.m{font-size:12.5px;color:var(--faint)}
      body.rs-app.light.v2 .mo-card.total .s .mo-vs{color:var(--muted)}
      body.rs-app.light.v2 .mo-up{color:var(--pos);font-weight:600}
      body.rs-app.light.v2 .mo-dn{color:var(--neg);font-weight:600}
      body.rs-app.light.v2 .mo-sec{font-size:15px;font-weight:600;letter-spacing:0;text-transform:none;color:var(--ink);margin:24px 0 10px}
      body.rs-app.light.v2 .mo-day .n{font-size:12px;font-weight:500;top:-17px}
      body.rs-app.light.v2 .mo-day.today{outline-color:#3F7D20}
      body.rs-app.light.v2 .mo-days{border-bottom-color:var(--line);padding-top:20px}
      body.rs-app.light.v2 .mo-dlab span{font-size:12px;color:var(--faint)}
      body.rs-app.light.v2 .mo-leg{font-size:13px;gap:18px;margin-top:10px}
      body.rs-app.light.v2 .mo-hb{font-size:13.5px;gap:8px 10px}
      body.rs-app.light.v2 .mo-hb .t{height:12px;background:#F1F5F9}
      body.rs-app.light.v2 .mo-tbl{font-size:13.5px}
      body.rs-app.light.v2 .mo-tbl th{font-size:12.5px;font-weight:600;letter-spacing:0;text-transform:none;color:var(--muted);background:#F8FAFC;border-bottom:1px solid var(--line)}
      body.rs-app.light.v2 .mo-tbl td{border-bottom-color:#F1F5F9}
      body.rs-app.light.v2 .mo-tbl tbody tr:hover td{background:#F8FAFC}
      body.rs-app.light.v2 .mo-note{font-size:12.5px;color:var(--faint)}
      body.rs-app.light.v2 .mo-br-row{font-size:13.5px;padding:4px 0}
      body.rs-app.light.v2 .mo-br-row>b{font-weight:600}
      body.rs-app.light.v2 .mo-br-row.mo-br-hd,body.rs-app.light.v2 .mo-hb.mo-hb-h{font-size:12px;padding-top:0}
      body.rs-app.light.v2 .mo-cmp-h{color:#14301F;font-size:12.5px}
    </style>`;
    // bar colours: v2 = navy done / light blue still to move (the canvas spec); read at render
    // time so the theme button, which re-renders the page, switches them
    const C = RS.isV2() ? { done: RS.V2.navy, est: RS.V2.accentL, ahead: "#C9E68A" }
      : { done: "var(--brand-d, #6a8f12)", est: "color-mix(in srgb,var(--brand) 55%,transparent)", ahead: "color-mix(in srgb,var(--blue) 55%,transparent)" };

    const isJob = r => ["done", "done_est", "ahead"].indexOf(r["Phase"]) >= 0;
    const LEAD_PH = ["leads", "leads_ly", "leads_ly_sp", "leads_pm", "leads_pm_sp"];   // ZTZ-50, src/month_outlook.py
    const paint = () => {
      // the picks as Sets (empty = all); a blank value is "—", so it never passes a pick
      const PF = {};
      if (S.pf.state.length) PF.state = new Set(S.pf.state);
      if (S.pf.job.length && S.pf.job.length < Object.keys(PF_JOB).length) PF.jobType = new Set([].concat(...S.pf.job.map(v => PF_JOB[v] || [])));
      if (S.pf.source.length) PF.source = new Set(S.pf.source);
      if (S.pf.sales.length) PF.sales = new Set(S.pf.sales);
      const pfHas = (k, v) => !PF[k] || PF[k].has(v == null || v === "" ? "—" : String(v));
      const pfJob = r => pfHas("jobType", r["Job Type"]) && pfHas("source", r["Source"]) && pfHas("sales", r["Sales Person"]);
      const PF_ON = Object.keys(PF).length > 0;
      const inMonth = all.filter(r => r["Month"] === S.month && (!S.co || r["Company"] === S.co));
      const ref = inMonth.filter(r => r["Phase"] === "ly" || r["Phase"] === "pm");
      let jobs = inMonth.filter(isJob);
      const inStates = jobs.filter(r => pfHas("state", r["State"]));
      const cities = [...new Set(inStates.map(r => r["City"]).filter(Boolean))].sort();
      // jobs a Local / Long distance pick leaves out because their type is neither (said under the cards)
      const untyped = !PF.jobType ? 0 : inStates.filter(r => pfHas("source", r["Source"]) && pfHas("sales", r["Sales Person"])
        && (!S.city || r["City"] === S.city) && !Object.values(PF_JOB).some(a => a.indexOf(r["Job Type"]) >= 0)).length;
      jobs = inStates.filter(pfJob);
      if (S.city) jobs = jobs.filter(r => r["City"] === S.city);
      const sum = (rs, c) => rs.reduce((a, r) => a + num(r[c]), 0);
      const done = jobs.filter(r => r["Phase"] === "done"), dest = jobs.filter(r => r["Phase"] === "done_est"),
            ahead = jobs.filter(r => r["Phase"] === "ahead");
      const refOf = ph => ({ jobs: ref.filter(r => r["Phase"] === ph).reduce((a, r) => a + num(r["Lead Days"]), 0),
                             rev: sum(ref.filter(r => r["Phase"] === ph), "Revenue") });
      const ly = refOf("ly"), pm = refOf("pm");
      const totRev = sum(jobs, "Revenue"), totProf = sum(jobs, "Profit");
      /* ZP-4 (Gvantsa, Slack 14 Nov: the upcoming jobs' estimated total, to see roughly what reaches
         the bank by year end): every month on file from today on, under the same picks. */
      const aheadAll = all.filter(r => r["Phase"] === "ahead" && (!S.co || r["Company"] === S.co) && pfHas("state", r["State"])
        && pfJob(r) && (!S.city || r["City"] === S.city));
      const aheadMos = [...new Set(aheadAll.map(r => r["Month"]))].sort();
      const filtered = !!(PF_ON || S.city);
      /* ZP-4 (Gvantsa, 15 Nov: "what is compared with what"): each line names the month it is
         against and says above / below; the heading says those are billed totals. */
      const cmp = (now, then, name, n) => !then ? "" : (() => { const d = (now - then) / then * 100;
        return `<div class="s"><span class="${d >= 0 ? "mo-up" : "mo-dn"}">${d >= 0 ? "▲" : "▼"} ${Math.abs(d).toFixed(0)}% ${d >= 0 ? "above" : "below"}</span> <b>${esc(name)}</b> <span class="mo-vs">(${moneyK(then)}, ${fmtN(n)} job${n === 1 ? "" : "s"})</span></div>`; })();
      const moShort = k => new Date(+k.slice(0, 4), +k.slice(5, 7) - 1, 1).toLocaleString("en-US", { month: "short", year: "numeric" });
      const moBack = (k, n) => { const i = +k.slice(0, 4) * 12 + +k.slice(5, 7) - 1 - n; return Math.floor(i / 12) + "-" + String(i % 12 + 1).padStart(2, "0"); };
      const thisMo = new Date().toISOString().slice(0, 7);
      const pmKey = moBack(S.month, 1);
      const cmpHtml = !(ly.rev || pm.rev) ? "" : `<div class="mo-cmp-h">Against months already billed</div>`
        + cmp(totRev, ly.rev, moShort(moBack(S.month, 12)), ly.jobs)
        + cmp(totRev, pm.rev, moShort(pmKey) + (pmKey >= thisMo ? " so far" : ""), pm.jobs);
      const [y, m] = S.month.split("-").map(Number);
      const days = new Date(y, m, 0).getDate();
      const todayIso = new Date().toISOString().slice(0, 10);
      const byDay = {};
      jobs.forEach(r => { const d = String(r["Day"]).slice(0, 10); const o = byDay[d] = byDay[d] || { done: 0, est: 0, ahead: 0, n: 0 };
        o[r["Phase"] === "done" ? "done" : (r["Phase"] === "done_est" ? "est" : "ahead")] += num(r["Revenue"]); o.n++; });
      const maxDay = Math.max(1, ...Object.values(byDay).map(o => o.done + o.est + o.ahead));
      const dayCols = [], dayLabs = [];
      for (let i = 1; i <= days; i++) {
        const d = S.month + "-" + String(i).padStart(2, "0");
        const o = byDay[d] || { done: 0, est: 0, ahead: 0, n: 0 };
        const wd = new Date(y, m - 1, i).getDay();
        const h = v => (v / maxDay * 100).toFixed(1) + "%";
        dayCols.push(`<div class="mo-day${wd === 0 || wd === 6 ? " wk" : ""}${d === todayIso ? " today" : ""}" title="${esc(d)}: ${o.n} jobs, ${money(o.done + o.est + o.ahead)}">
          ${o.n ? `<span class="n">${o.n}</span>` : ""}<i style="height:${h(o.ahead)};background:${C.ahead}"></i><i style="height:${h(o.est)};background:${C.est}"></i><i style="height:${h(o.done)};background:${C.done};border-radius:0"></i></div>`);
        dayLabs.push(`<span>${i % 5 === 1 || days <= 16 ? i : ""}</span>`);
      }
      // grouped bars
      const groupBy = (key, order) => {
        const o = {};
        jobs.forEach(r => { const k = (typeof key === "function" ? key(r) : r[key]) || "—";
          const g = o[k] = o[k] || { k, n: 0, rev: 0, prof: 0, done: 0, ahead: 0 };
          g.n++; g.rev += num(r["Revenue"]); g.prof += num(r["Profit"]);
          if (r["Phase"] === "ahead") g.ahead += num(r["Revenue"]); else g.done += num(r["Revenue"]); });
        const list = Object.values(o);
        return order ? order.map(k => o[k] || { k, n: 0, rev: 0, prof: 0, done: 0, ahead: 0 }) : list.sort((a, b) => b.rev - a.rev);
      };
      // extra: a fourth cell per row (By state's booking rate, ZP-5)
      const hbars = (list, extra) => { const mx = Math.max(1, ...list.map(g => g.rev));
        return list.map(g => `<div class="mo-hb${extra ? " st" : ""}"><span>${esc(g.k)}</span>
          <span class="t"><i style="width:${(g.done / mx * 100).toFixed(1)}%;background:${C.done}"></i><i style="width:${(g.ahead / mx * 100).toFixed(1)}%;background:${C.ahead}"></i></span>
          <span class="r"><b>${moneyK(g.rev)}</b> &middot; ${g.n} job${g.n === 1 ? "" : "s"}</span>${extra ? extra(g) : ""}</div>`).join(""); };
      const WD = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
      const wdCount = k => { let n = 0; for (let i = 1; i <= days; i++) if (WD[(new Date(y, m - 1, i).getDay() + 6) % 7] === k) n++; return n; };
      const wdList = groupBy("Weekday", WD).map(g => Object.assign(g, { k: g.k + " (" + (g.n / Math.max(1, wdCount(g.k))).toFixed(1) + "/day)" }));
      const lead = groupBy("Lead Bucket", ["1-7 days", "8-14 days", "15-30 days", "30+ days", "Unknown"]);
      const tbl = (title, list) => `<table class="mo-tbl"><thead><tr><th>${title}</th><th class="r">Jobs</th><th class="r">Revenue</th><th class="r">Gross profit</th><th class="r">Share</th></tr></thead><tbody>
        ${list.slice(0, 15).map(g => `<tr><td>${esc(g.k)}</td><td class="r">${g.n}</td><td class="r">${money(g.rev)}</td><td class="r">${money(g.prof)}</td><td class="r">${totRev ? Math.round(g.rev / totRev * 100) : 0}%</td></tr>`).join("")}</tbody></table>`;
      const up = ahead.length ? (sum(ahead, "Uplift") / ahead.length) : null;
      const mg = ahead.length ? (sum(ahead, "Margin") / ahead.length) : null;
      const label = new Date(y, m - 1, 1).toLocaleString("en-US", { month: "long", year: "numeric" });

      /* BOOKING RATE BY MOVE DATE (ZTZ-50). Each phase is summed over the lead rows that pass the
         filters; a phase the builder did not write (the month before, while it is still running)
         is left out, and one that is written but has no lead under the filters reads "no leads". */
      const leadAll = all.filter(r => r["Month"] === S.month && LEAD_PH.indexOf(r["Phase"]) >= 0);
      const leadType = S.pf.job.length && S.pf.job.length < Object.keys(PF_JOB).length ? new Set(S.pf.job) : null;
      const leadOk = r => (!S.co || r["Company"] === S.co) && pfHas("state", r["State"]) && (!S.city || r["City"] === S.city)
        && (!leadType || leadType.has(r["Move Type"] || "—"));
      // st: one state only (ZP-5, the By state block); a blank state is "—", as in groupBy
      const leadPh = (ph, st) => {
        const raw = leadAll.filter(r => r["Phase"] === ph);
        if (!raw.length) return null;
        const rs = raw.filter(r => leadOk(r) && (st == null || (r["State"] || "—") === st));
        const o = { leads: sum(rs, "Leads"), q: sum(rs, "Qualified"), b: sum(rs, "Booked Leads"), cx: sum(rs, "Cancelled"),
                    mo: String(raw[0]["Day"] || "").slice(0, 7), asOf: raw[0]["As Of"] };
        // RS.bookingRate's rule: more booked than qualified caps at 100%, nothing at all is blank
        o.rate = o.b > o.q ? 1 : (!o.q && !o.b ? null : (o.q ? o.b / o.q : 0));
        return o;
      };
      const leadStrip = () => {
        const cur = leadPh("leads");
        if (!cur) return "";                                    // the mart has not been rebuilt with leads yet
        const pct = v => v == null ? "—" : (v * 100).toFixed(1) + "%";
        const moName = (mo, long) => mo ? new Date(+mo.slice(0, 4), +mo.slice(5, 7) - 1, 1).toLocaleString("en-US", { month: long ? "long" : "short", year: "numeric" }) : "";
        const asOfDay = v => { const s = String(v || ""); return s ? new Date(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)).toLocaleString("en-US", { day: "numeric", month: "short" }) : ""; };
        const delta = ref => {
          if (cur.rate == null || !ref || ref.rate == null) return "<span></span>";
          const d = (cur.rate - ref.rate) * 100;
          return `<span class="${d >= 0 ? "mo-up" : "mo-dn"}">${d >= 0 ? "▲" : "▼"} ${Math.abs(d).toFixed(1)} pts</span>`;
        };
        const line = (lab, ref, withDelta) => !ref ? "" : `<div class="mo-br-row"><span>${lab}</span>
          <b>${ref.q || ref.b ? pct(ref.rate) : "no leads"}</b>${withDelta ? delta(ref) : "<span></span>"}
          <span class="mo-br-n">${fmtN(ref.b)} of ${fmtN(ref.q)}</span></div>`;
        const ly = leadPh("leads_ly"), lysp = leadPh("leads_ly_sp"), pm = leadPh("leads_pm"), pmsp = leadPh("leads_pm_sp");
        const short = moName(S.month, true).split(" ")[0];
        const offFilters = [S.pf.source.length ? "source" : "", S.pf.sales.length ? "salesperson" : ""].filter(Boolean);
        return `<div class="mo-sec">Booking rate by move date</div>
        <div class="mo-card mo-br">
          <div class="mo-br-main">
            <div><div class="k">Leads moving in ${esc(short)}</div><div class="v">${fmtN(cur.q)}</div>
              <div class="s">${fmtN(cur.leads)} counting bad leads</div></div>
            <div><div class="k">Booked</div><div class="v">${fmtN(cur.b)}</div>
              <div class="s">confirmed in Moveboard</div></div>
            <div><div class="k">Booking rate so far</div><div class="v">${pct(cur.rate)}</div>
              <div class="s">booked &divide; leads</div></div>
          </div>
          <div class="mo-br-cmp">
            <div class="mo-br-row mo-br-hd"><span>Compared with</span><span>Booking rate</span><span>Now vs then</span><span>Booked of leads</span></div>
            ${line(`${esc(moName(lysp && lysp.mo))} <span class="mo-br-n">as of ${esc(asOfDay(lysp && lysp.asOf))}</span>`, lysp, true)}
            ${line(`${esc(moName(ly && ly.mo))} <span class="mo-br-n">whole month</span>`, ly, false)}
            ${line(`${esc(moName(pmsp && pmsp.mo))} <span class="mo-br-n">as of ${esc(asOfDay(pmsp && pmsp.asOf))}</span>`, pmsp, true)}
            ${line(`${esc(moName(pm && pm.mo))} <span class="mo-br-n">whole month</span>`, pm, false)}
          </div>
        </div>
        <div class="mo-note">${offFilters.length ? `<b>Not filtered by ${offFilters.join(" or ")}:</b> Moveboard and the job records name them differently. ` : ""}Moveboard as of ${esc(asOfDay(cur.asOf))}, ${esc(String(cur.asOf || "").slice(11, 16))} NY.</div>`;
      };
      /* ZP-5 (Gvantsa, 15 Nov: "booking rates by states next to the jobs done"): the strip's rate,
         one state at a time -- booked / leads moving this month from that state (Moveboard's state),
         under the same Company, City and Local / Long distance picks. A state with jobs but no
         leads reads "—". Without lead rows (a mart built before ZTZ-50) the block is as it was. */
      const stateBlock = () => {
        const list = groupBy("State");
        if (!list.length) return '<div class="mo-note">No jobs.</div>';
        if (!leadPh("leads")) return hbars(list);
        const moLong = new Date(y, m - 1, 1).toLocaleString("en-US", { month: "long" });
        const rateCell = g => { const o = leadPh("leads", g.k);
          return o && (o.q || o.b)
            ? `<span class="r" title="${esc(fmtN(o.b) + " booked of " + fmtN(o.q) + " leads moving in " + moLong + " from " + g.k)}"><b>${(o.rate * 100).toFixed(1)}%</b></span>`
            : `<span class="r" title="${esc("No Moveboard leads moving in " + moLong + " from " + g.k)}">—</span>`; };
        const off = [S.pf.source.length ? "source" : "", S.pf.sales.length ? "salesperson" : ""].filter(Boolean);
        return `<div class="mo-hb st mo-hb-h"><span>State</span><span></span><span class="r">Revenue &middot; jobs</span><span class="r">Booking rate</span></div>`
          + hbars(list, rateCell)
          + `<div class="mo-note">Booking rate = booked &divide; leads moving in ${esc(moLong)} from that state, as in the strip above${off.length ? ` (not filtered by ${off.join(" or ")})` : ""}.</div>`;
      };
      /* ZTZ-80 (the page standard): the definitions that sat under the strip and under the page
         move to How it's counted, worded as before; the panel reads the month and filters on screen. */
      const leadHow = () => {
        const cur = leadPh("leads");
        if (!cur) return "";
        const long = S.month ? new Date(+S.month.slice(0, 4), +S.month.slice(5, 7) - 1, 1).toLocaleString("en-US", { month: "long", year: "numeric" }) : "";
        return `<h3>Booking rate by move date</h3><p>Leads = Moveboard requests whose requested move date is in ${esc(long)}, without bad leads
          (dead, archive, spam, video estimate); booked = Confirmed${cur.cx ? `, so the ${fmtN(cur.cx)} cancelled after booking count as not booked` : ""}.
          "By" a date = the same point a year or a month earlier: only the leads that existed, and the ones confirmed, by that
          moment (a booking cancelled since then is missed there).</p>
          <p>The strip follows Company, State, City and Local / Long distance. Source and Sales person do not reach it:
          Moveboard and the job records name them differently.</p>`;
      };
      const builtAt = String((all[0] || {})["Built At"] || "").replace("T", " ").slice(0, 16);
      const builtChip = builtAt ? "Built " + new Date(+builtAt.slice(0, 4), +builtAt.slice(5, 7) - 1, +builtAt.slice(8, 10))
        .toLocaleString("en-US", { month: "short", day: "numeric" }) + ", " + builtAt.slice(11, 16) + " UTC" : "";
      const howHtml = () => `<h3>What this page shows</h3><p>How ${esc(label)} ends <b>if nothing more is booked</b>: the days already
          worked (their closings), plus every job booked from today on. New bookings will add to it &mdash; this is the floor,
          not a forecast. Zip To Zip Moving's jobs come from the software from 20 Nov 2026 (the Google Calendar is no longer
          kept); Tuji's still come from the calendar.</p>
        <h3>Gross profit</h3><p>Gross profit = the closing's Profit per Job (for a job closed in the software, the software's own job profit);
          for estimated jobs, the same share of revenue as past jobs of that type (about ${mg ? Math.round(mg * 100) : "—"}%). Increase and
          profit share are learned from the software's closed jobs, and from the last 180 days of calendar jobs matched to their closings
          for a job type the software has closed fewer than 20 of.
          Built ${esc(builtAt)} UTC.</p>
        <h3>Against months already billed</h3><p>The ${esc(label)} total (done + still to move) set against the same month
          last year and the month before, each as billed on its closing sheets (Total Bill, every job of that month). The ${esc(label)}
          figure is a floor, so a month still running usually reads below.</p>
        <h3>Today to the end of the last month on file</h3><p>Every booked job from today on, in this month and the next,
          each at its cash total &times; the usual increase to the final bill. It follows the company and the filters.</p>
        ${leadHow()}
        <h3>By state: booking rate</h3><p>The strip's booking rate for one state: booked &divide; leads moving in the month whose
          Moveboard state is that state. The jobs beside it use the job's pickup state, so the two can differ for a move that crosses states.</p>
        <h3>Local / Long distance</h3><p>${esc(PF_NOTE)}</p>`;

      host.innerHTML = style + `<div class="mo-wrap">
        ${RSC.pageHeadHtml({ title: "Month Outlook", key: "month-outlook",
          subHtml: `How ${esc(label)} ends <b>if nothing more is booked</b> &mdash; the floor, not a forecast.`,
          chip: builtChip, how: howHtml })}
        <div class="mo-bar">
          <div class="rs-seg" id="moMonth">${months.map(mm => `<button type="button" data-v="${mm}" class="${mm === S.month ? "on" : ""}">${esc(new Date(+mm.slice(0, 4), +mm.slice(5, 7) - 1, 1).toLocaleString("en-US", { month: "short", year: "numeric" }))}</button>`).join("")}</div>
          <div class="rs-seg" id="moCo">${[["", "All"], ["Zip to Zip", "Zip to Zip"], ["Tuji", "Tuji"]].map(([v, l]) => `<button type="button" data-v="${v}" class="${v === S.co ? "on" : ""}">${l}</button>`).join("")}</div>
          <div id="moCity"></div><span class="rs-spacer"></span><div id="moFilt"></div>
        </div>
        <div class="mo-top"><div class="mo-topl"><div class="mo-sec mo-sec-top">${esc(label)} as booked today</div>
        <div class="mo-hero">
          <div class="mo-card"><div class="k">Done so far</div><div class="v">${money(sum(done, "Revenue") + sum(dest, "Revenue"))}</div>
            <div class="s"><b>${done.length + dest.length}</b> jobs &middot; gross profit <b>${money(sum(done, "Profit") + sum(dest, "Profit"))}</b></div>
            ${dest.length ? `<div class="s">${dest.length} of them have no closing filed yet &mdash; estimated from the booking</div>` : ""}</div>
          <div class="mo-card"><div class="k">Upcoming jobs still to move</div><div class="v">${money(sum(ahead, "Revenue"))}</div>
            <div class="s"><b>${ahead.length}</b> jobs &middot; est. gross profit <b>${money(sum(ahead, "Profit"))}</b></div>
            <div class="s">estimated: cash total &times; ${up ? up.toFixed(2) : "—"} (the usual increase to the final bill)</div>
            ${aheadMos.length > 1 ? (() => { const last = aheadMos[aheadMos.length - 1];
              const end = new Date(+last.slice(0, 4), +last.slice(5, 7), 0).toLocaleString("en-US", { month: "short", day: "numeric" });
              return `<div class="mo-cmp-h">Today to ${esc(end)}: ${money(sum(aheadAll, "Revenue"))} estimated (${fmtN(aheadAll.length)} jobs)</div>
                <div class="s">${aheadMos.map(k => { const rs = aheadAll.filter(r => r["Month"] === k);
                  return `${esc(moShort(k))} <b>${moneyK(sum(rs, "Revenue"))}</b> (${fmtN(rs.length)})`; }).join(" + ")}</div>`; })() : ""}</div>
          <div class="mo-card total"><div class="k">${esc(label)} if nothing more is booked</div><div class="v">${money(totRev)}</div>
            <div class="s"><b>${jobs.length}</b> jobs &middot; gross profit <b>${money(totProf)}</b></div>
            ${filtered ? `<div class="s">${PF_ON ? "<b>Not compared while a filter is on:</b> last year and last month are kept as company totals, with no state, type, source or salesperson"
              : "comparisons hidden while a location filter is on"}</div>` : cmpHtml}</div>
        </div></div>
        <div class="mo-topr">${leadStrip()}</div></div>
        ${untyped ? `<div class="mo-note"><b>${fmtN(untyped)} job${untyped === 1 ? "" : "s"} left out by Local / Long distance:</b> an in-home estimate or no job type, so neither local nor long distance.</div>` : ""}
        <div class="mo-sec">Day by day</div>
        <div class="mo-card"><div class="mo-days">${dayCols.join("")}</div><div class="mo-dlab">${dayLabs.join("")}</div>
          <div class="mo-leg"><span><i style="background:${C.done}"></i>Done, closing filed</span><span><i style="background:${C.est}"></i>Done, closing not filed (estimate)</span>
          <span><i style="background:${C.ahead}"></i>Booked, still to move (estimate)</span><span>numbers = jobs that day &middot; shaded = weekend</span></div></div>
        <div class="mo-three">
          <div><div class="mo-sec">By state</div><div class="mo-card">${stateBlock()}</div></div>
          <div><div class="mo-sec">By weekday &middot; jobs per day of that weekday</div><div class="mo-card">${hbars(wdList)}</div></div>
          <div><div class="mo-sec">How far ahead the jobs were booked</div>
            <div class="mo-card">${hbars(lead)}<div class="mo-note">Days from the Moveboard booking to the move. "Unknown" = no booking date on the lead.</div></div></div>
        </div>
        <div class="mo-two">
          <div><div class="mo-sec">Sources</div><div class="mo-card">${tbl("Source", groupBy("Source"))}</div></div>
          <div><div class="mo-sec">Who booked them</div><div class="mo-card">${tbl("Salesperson", groupBy("Sales Person"))}</div></div>
        </div>
        <details style="margin-top:18px"><summary class="mo-sec" style="cursor:pointer">Every job (${jobs.length})</summary>
          <div class="mo-card" style="overflow:auto"><table class="mo-tbl"><thead><tr><th>Day</th><th>Customer</th><th>State</th><th>Source</th><th>Salesperson</th><th>Booked ahead</th><th class="r">Revenue</th><th></th></tr></thead><tbody>
          ${jobs.slice().sort((a, b) => String(a["Day"]).localeCompare(String(b["Day"]))).map(r => `<tr${r["Request Joinkey"] ? ` data-lead="${esc(r["Request Joinkey"])}" style="cursor:pointer"` : ""}>
            <td>${esc(String(r["Day"]).slice(5, 10))}</td><td>${esc(r["Customer"] || (r["Request #"] ? "Request " + r["Request #"] : "—"))}</td><td>${esc(r["State"] || "—")}</td>
            <td>${esc(r["Source"] || "—")}</td><td>${esc(r["Sales Person"] || "—")}</td><td>${r["Lead Days"] != null ? esc(r["Lead Days"]) + " d" : "—"}</td>
            <td class="r">${money(num(r["Revenue"]))}</td><td>${+r["Is Estimate"] ? '<span class="rs-pill warn">estimate</span>' : '<span class="rs-pill ok">closed</span>'}</td></tr>`).join("")}</tbody></table></div></details>
      </div>`;
      host.querySelectorAll("#moMonth button").forEach(b => b.onclick = () => { S.month = b.dataset.v; S.city = ""; paint(); });
      host.querySelectorAll("#moCo button").forEach(b => b.onclick = () => { S.co = b.dataset.v; paint(); });
      RSC.localSelect(host.querySelector("#moCity"), { label: "City", allLabel: "All cities", values: cities.map(v => ({ v, l: v })),
        value: S.city, onChange: v => { S.city = v; paint(); } });
      // the Filters button ends the bar; the "Filtered by" line sits right under it. Values: the
      // company's own jobs on file (both months), most common first.
      const mine = all.filter(r => isJob(r) && (!S.co || r["Company"] === S.co));
      const counted = col => { const g = {};
        mine.forEach(r => { const v = r[col]; if (v == null || v === "") return; g[v] = (g[v] || 0) + 1; });
        return Object.entries(g).sort((a, b) => b[1] - a[1]).map(([v, n]) => ({ v, l: v, n })); };
      const fields = [
        { key: "state", label: PF_NAME.state, values: counted("State") },
        { key: "job", label: PF_NAME.job, values: Object.keys(PF_JOB).map(k => ({ v: k, l: k, n: mine.filter(r => PF_JOB[k].indexOf(r["Job Type"]) >= 0).length })) },
        { key: "source", label: PF_NAME.source, values: counted("Source") },
        { key: "sales", label: PF_NAME.sales, values: counted("Sales Person") },
      ];
      const apply = next => {
        S.pf = { state: [...next.state], job: [...next.job], source: [...next.source], sales: [...next.sales] };
        // a city outside the picked states would leave the page empty with no visible reason
        if (S.city && S.pf.state.length && !all.some(r => r["City"] === S.city && S.pf.state.indexOf(r["State"]) >= 0)) S.city = "";
        paint();
      };
      RSC.filterPanel(host.querySelector("#moFilt"), { fields, selected: S.pf, note: PF_NOTE, onApply: apply });
      host.querySelector(".mo-bar").insertAdjacentElement("afterend", RSC.filterChips(null, { fields, selected: S.pf, onChange: apply }));
    };
    paint();
  },
});

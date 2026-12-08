/* DIFFERENT ANALYSIS ▸ Seasonal Planning — Area Plan and Area Master joined (2026-09-03).
 *
 * His words: "we should kinda join them - since they cover the same general idea. make sure
 * to dont loose any data we gathered". And his four answers that shape the page:
 *   · the first decision is hiring, then marketing, then the base question -- in that order;
 *   · the season is DETERMINED BY THE DATA (model.season, from the demand curve);
 *   · BOOKED means a closing exists (one rule for the state plan and the city evidence);
 *   · the foreman table SEEDS FROM WHAT ACTUALLY WORKED last season, split by company where
 *     both operate. (The Planning Variables page that could override a cell was removed on his
 *     call 2026-09-22 -- nothing had ever been saved on it. `model.overrides` still wins if set.)
 *
 * THE SHAPE: one page, one scroll, three bands, hinged on a single STATE FOCUS.
 *   BAND A  DECIDE    — state grain, obeys the period picker. The control spine, the decision
 *                       hero, the dials, demand by state, THE EDITABLE PLAN TABLE, county leak.
 *   BAND B  EVIDENCE  — city grain, year to date (its own clock, declared at the band head).
 *                       Ledger, distance ladder, biggest gaps, claims by city, the master table.
 *   BAND C  REFERENCE — collapsed: the outside research, rent vs buy, the method.
 * Clicking a plan row, a demand bar or a Band B chip sets the focus; every Band B panel
 * filters to it; nothing that selects the focus ever hides itself (NO_BAR_COLLAPSE).
 *
 * WHAT IS DELIBERATELY NOT RECONCILED (his rule: never silently). The two bands run on two
 * clocks -- the period picker vs "this year" -- and count jobs two ways (the plan by closing
 * rows in the closing's state; the master by last-encounter closings in the lead's pickup
 * city). Both are labelled where they appear and the coverage line says how much of a
 * state's leads the city rows carry. Outside data (2026-09-15): Zillow home values and Census income /
 * movers per zip, lead source mix and an ESTIMATED ad cost per city (company cost per lead by source),
 * a Planning / Marketing view of the master, and the white space: zips within 35 miles of a depot
 * that never sent a lead. Measured ad spend by area and search volume are still to connect.
 *
 * localStorage: ztzAreaPlan.v5 (the inputs shape gained focus + view state; a v4 blob must
 * not be read).
 */
(function () {
  if (window.RS && RS.DATASETS && !RS.DATASETS.area_plan) {
    RS.DATASETS.area_plan = {
      table: "mart_area_plan",
      cols: ["ym", "company", "state", "county",
             "leads", "qualified", "lost", "booked", "total_cf", "built_at"],
    };
  }
  // the per-city master, whole: every column the mart builds. A column not listed never
  // arrives, and the CSV promises all of them.
  if (window.RS && RS.DATASETS && !RS.DATASETS.area_master) {
    RS.DATASETS.area_master = {
      table: "mart_area_master",
      cols: ["State", "City", "County", "Leads", "Booked", "Booking Rate", "Leads 90d",
             "Jobs", "Revenue", "Avg Ticket", "Revenue Per Lead", "Avg Quote", "Avg CF",
             "Nearest Base", "Miles To Base", "Foremen At Base", "Crew At Base",
             "Foremen Can Work", "Crew Can Work", "Untapped",
             "Claims", "Claims Per 100 Jobs", "Claim Refunds", "Claims Gone Public",
             "Top Claim Reason", "Ad Spend", "Ad Sources", "Search Volume", "Wealth Tier",
             "Latitude", "Longitude", "Foremen From", "Leads No Jobs", "Lead Source Mix", "Est Ad Cost",
             "Est Revenue Per Ad Dollar", "Home Value", "Home Value Change Pct", "Home Value As Of",
             "Median Income", "Mover Rate",
             // 2026-09-24: organic search per city (mart_gsc_area) -- floors, shown in the Marketing view
             "Organic Clicks", "Organic Position", "Organic Clicks Per 1000 Searches"],
    };
  }
  // the white space: every zip inside the territory, with the outside signals (2026-09-15)
  if (window.RS && RS.DATASETS && !RS.DATASETS.area_forecast) {
    RS.DATASETS.area_forecast = {
      table: "mart_area_forecast",
      cols: ["year", "ym", "state", "method", "chosen", "shoulder", "last_jobs", "jobs", "leads_needed", "headroom",
        "hire_by", "growth", "avg_bill", "avg_expense", "revenue_est", "expense_est", "built_at"],
      dateCols: {}, defaultDate: null,
    };
  }
  if (window.RS && RS.DATASETS && RS.DATASETS.area_master && !RS.DATASETS.area_master_season) {
    // the same master over the latest complete season (May-Aug); his 2026-09-16 call: a two-window toggle
    RS.DATASETS.area_master_season = Object.assign({}, RS.DATASETS.area_master, { table: "mart_area_master_season" });
  }
  if (window.RS && RS.DATASETS && !RS.DATASETS.area_whitespace) {
    /* Giga's map, 2026-09-20: "the main map giga wants to see is the TIER for each location, BY
       COLOR... for that color we need a TOOLTIP so he can see the BUDGET for that specific county
       for marketing. and finally the MAX JOBS PER DAY that county should handle - how many crew we
       have that covers that location. CREW COVERING THAT LOCATION is a tricky thing and it should
       be in the area of several radius." */
    RS.DATASETS.area_county = {
      table: "mart_area_county",
      cols: ["State", "County", "Latitude", "Longitude", "Cities", "Leads", "Booked", "Jobs",
             "Revenue", "Booking Rate", "Booking Rate Shrunk", "Avg Ticket", "Avg CF",
             "Miles To Base", "Score Distance", "Score Booking", "Score Estimate", "Score CF",
             "Score", "Tier", "State Lead Share", "Est Ad Cost", "Ad Spend Measured",
             "Foremen Within 60mi", "Foremen Gravity", "Capacity Share", "Foremen Company",
             "Uncovered", "Population", "Movers Per Year", "Median Income", "Owner Share Pct",
             "Leads Per 10k Movers", "Survey Vintage",
             // the trailing-year lead count capture is read on (2026-09-23)
             "Leads 12m",
             // the state's leads with no address, in no county (2026-09-24): a STATE figure on
             // every county row -- read once per state (NOADDR_ST), never summed
             "State No Address Leads 12m"],
    };
    RS.DATASETS.area_whitespace = {
      table: "mart_area_whitespace",
      cols: ["Zip", "City", "County", "State", "Nearest Base", "Miles To Base", "Leads 24m", "Jobs 24m",
             "Last Lead", "Never A Lead", "Home Value", "Home Value Change Pct", "Population",
             "Median Income", "Mover Rate", "Movers Per Year"],
    };
  }
  if (window.RS && RS.DATASETS && !RS.DATASETS.area_year) {
    /* THE MAP, YEAR BY YEAR (his ask 2026-09-30: "can we visualize the map by YEAR results?").
       One row per area per calendar year, counted the way the tier mart counts -- see curated.py. */
    RS.DATASETS.area_year = {
      table: "mart_area_year",
      cols: ["Level", "Area Key", "State", "Year", "Leads", "Booked", "Jobs", "Revenue", "Avg Ticket", "Booking Rate"],
    };
  }
  if (window.RS && RS.DATASETS && !RS.DATASETS.area_tier) {
    /* THE FOUR TIERS AT THREE LEVELS (his planning-day ask 2026-09-29): "do the planning on county
       level ... i may even want to go as down as zip. i need a selector for that", and "i dont see 4
       tiers". One row per zip, city and county, all counted off the zip -- see curated.py. */
    /* TRUCKS AND STORAGE PER BASE (2026-10-07): trucks out per base per day (owned / rented) and
       the measured costs; storage need per zone and where its units sit */
    RS.DATASETS.base_fleet = { table: "mart_base_fleet",
      cols: ["Kind", "Day", "Base", "Owned", "Rental", "Trucks", "Rental USD", "Rental Days", "Owned Fixed USD", "Fleet Paid",
             "Units Active", "Units Damaged", "Units Potential", "Damaged List"],
      dateCols: {}, defaultDate: null };
    if (!RS.DATASETS.storage_plan) RS.DATASETS.storage_plan = { table: "mart_storage_plan",
      cols: ["Kind", "Day", "Month", "Zone", "Customer Our CF", "Customer Rented CF", "LD CF", "Customer Fees",
             "Rent USD", "Facilities", "Jobs", "Miles NJ", "Miles PA", "Miles CT", "Miles CT2", "Lat", "Lng"],
      dateCols: {}, defaultDate: null };
    /* EVERY COLUMN THE MART BUILDS, in its own order (2026-10-19): the Target Map's download promises
       all of them, so Revenue 12m, Avg CF, the three other score parts and Leads 24m are read too */
    RS.DATASETS.area_tier = {
      table: "mart_area_tier",
      cols: ["Level", "Area Key", "State", "County", "City", "Zip", "Name", "Zips", "Latitude", "Longitude",
             "Leads 12m", "Booked 12m", "Jobs 12m", "Revenue 12m", "Booking Rate", "Avg Ticket", "Avg CF",
             "Miles To Base", "Nearest Base", "Foremen Within 60mi", "Score Distance", "Score Booking",
             "Score Estimate", "Score CF", "Data Score", "Data Tier", "Market Score", "Market Tier", "Tier",
             "Tier Source", "Tier Reason", "Leads To Measure", "Never A Lead", "Leads 24m", "Population",
             "Movers Per Year", "Median Income", "Home Value", "Owner Share Pct", "Leads Per 10k Movers",
             "State Lead Share", "State Job Share"],
    };
  }
  /* BY DELIVERY LOCATION (2026-11-10, tracker ZTZ-48): the same tiers counted off where each move is
     delivered (mart_area_tier_delivery, the same SQL as mart_area_tier -- see curated.py), and the lead
     directions, pickup state to delivery state, for route campaigns (mart_lead_route) */
  if (window.RS && RS.DATASETS && RS.DATASETS.area_tier && !RS.DATASETS.area_tier_delivery) {
    RS.DATASETS.area_tier_delivery = Object.assign({}, RS.DATASETS.area_tier, { table: "mart_area_tier_delivery" });
    RS.DATASETS.lead_route = { table: "mart_lead_route",
      cols: ["Company", "Pickup State", "Delivery State", "Leads 12m", "Booked 12m", "Jobs 12m", "Revenue 12m", "Long Distance Leads 12m"],
      dateCols: {}, defaultDate: null };
  }
  if (window.RS && RS.DATASETS && !RS.DATASETS.tuji_area) {
    /* THE TUJI TAB (his ask 2026-10-09): every county and zip within 100 miles of Tuji's base in
       Newark, DE -- Tuji's own leads and jobs, a tier, and the three "needs attention" flags with
       the sentence that explains each. Its own mart (curated.py mart_tuji_area), read only when the
       tab is first opened. Every column the mart builds: the CSV promises all of them. */
    RS.DATASETS.tuji_area = {
      table: "mart_tuji_area",
      cols: ["Level", "Area Key", "State", "County", "City", "Zip", "Name", "Latitude", "Longitude", "Miles From Base",
             "Leads 12m", "Booked 12m", "Jobs 12m", "Revenue 12m", "Booking Rate", "Avg Ticket", "Top Source", "Source Mix",
             "Leads Last 3m", "Leads Same 3m Last Year", "Leads Change Pct", "Months Compared", "Leads Through",
             "Population", "Movers Per Year", "Median Income", "Home Value", "Owner Share Pct", "Leads Per 10k Movers",
             "Measured Median Per 10k", "Tuji Booking Rate", "Market Score", "Market Tier", "Data Score", "Data Tier",
             "Tier", "Tier Source", "Tier Reason", "Flag Falling", "Flag Not Converting", "Flag Untapped",
             "Falling Reason", "Not Converting Reason", "Untapped Reason", "Flag Reason"],
      dateCols: {}, defaultDate: null,
    };
  }
})();

(() => {
  function injectStyle() {
    if (document.getElementById("ap-style")) return;
    const st = document.createElement("style");
    st.id = "ap-style";
    st.textContent = `
    /* Seasonal Planning (ap2-): only what the kit cannot say. */
    .ap2-xp{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:10px;margin:4px 0 2px}
    .ap2-xps{border:1px solid var(--line);border-radius:8px;padding:8px 11px}
    .ap2-xps b{display:block;font-size:13px;color:var(--ink)}
    .ap2-xps span{display:block;font-size:12px;color:var(--warn);font-weight:600;margin:1px 0 3px}
    .ap2-xps small{display:block;font-size:12px;color:var(--faint);line-height:1.4}
    .ap2-xps small strong{color:var(--ink);font-weight:600}
    /* THE MARYLAND BLOCK (2026-09-24): the clock + the Montgomery test. Series colours are tokens on
       the block's own root -- light/paper is the base, dark states itself (the page's convention) --
       so the SVG never carries a literal colour. Each hue was checked against --panel in both themes. */
    .ap2-gt{--gt-t:#2F6316;--gt-c:#6b7280;--gt-pos:#047857;--gt-md:#2F6316;--gt-ref:#b45309;--gt-lvl:#7c3aed;
      --gt-grid:color-mix(in srgb,var(--ink) 10%,transparent);--gt-axis:var(--muted);--gt-mark:var(--faint);
      --gt-band:color-mix(in srgb,#7c3aed 9%,transparent)}
    body.rs-app:not(.light) .ap2-gt{--gt-t:#A3CF3A;--gt-c:#a3a3a3;--gt-pos:#34d399;--gt-md:#A3CF3A;--gt-ref:#fbbf24;--gt-lvl:#c4b5fd;
      --gt-band:color-mix(in srgb,#c4b5fd 12%,transparent)}
    .ap2-gt-h{font-size:12px;font-weight:600;color:var(--muted);margin:6px 0 6px}
    .ap2-gt-chart{overflow-x:auto;-webkit-overflow-scrolling:touch;margin:0 0 4px}
    .ap2-gt-svg{display:block;width:100%;max-width:860px;min-width:520px;height:auto}
    .ap2-gt-svg text{font-size:11px;font-family:inherit} /* std-ok: svg text */
    .ap2-gt-grid{stroke:var(--gt-grid);stroke-width:1}
    .ap2-gt-ax{fill:var(--gt-axis)}
    .ap2-gt-mark{stroke:var(--gt-mark);stroke-width:1;stroke-dasharray:3 3}
    .ap2-gt-mtx{fill:var(--gt-axis);font-weight:600}
    .ap2-gt-band{fill:var(--gt-band)}
    .ap2-gt-ref{stroke-width:1.5;stroke-dasharray:6 4;fill:none}
    .ap2-gt-rtx{font-weight:600}
    .ap2-gt-ln{fill:none;stroke-width:2.2;stroke-linejoin:round;stroke-linecap:round}
    .ap2-gt-pt{stroke:none}
    .ap2-gt-ln.ap2-gt-t{stroke:var(--gt-t)} .ap2-gt-pt.ap2-gt-t{fill:var(--gt-t)}
    .ap2-gt-ln.ap2-gt-c1{stroke:var(--gt-c)} .ap2-gt-pt.ap2-gt-c1{fill:var(--gt-c)}
    .ap2-gt-ln.ap2-gt-pos{stroke:var(--gt-pos)} .ap2-gt-pt.ap2-gt-pos{fill:var(--gt-pos)}
    .ap2-gt-ln.ap2-gt-md{stroke:var(--gt-md)} .ap2-gt-pt.ap2-gt-md{fill:var(--gt-md)}
    .ap2-gt-ref.ap2-gt-tgt{stroke:var(--gt-ref)} .ap2-gt-rtx.ap2-gt-tgt{fill:var(--gt-ref)}
    .ap2-gt-ref.ap2-gt-lvl{stroke:var(--gt-lvl)} .ap2-gt-rtx.ap2-gt-lvl{fill:var(--gt-lvl)}
    .ap2-gt-leg{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:12px;color:var(--muted);margin:2px 0 8px}
    .ap2-gt-leg span{display:inline-flex;align-items:center;gap:6px}
    .ap2-gt-sw{display:inline-block;width:16px;height:3px;border-radius:2px}
    .ap2-gt-sw.ap2-gt-t{background:var(--gt-t)} .ap2-gt-sw.ap2-gt-c1{background:var(--gt-c)}
    .ap2-gt-sw.ap2-gt-pos{background:var(--gt-pos)} .ap2-gt-sw.ap2-gt-md{background:var(--gt-md)}
    .ap2-gt-sw.ap2-gt-dash{height:0;border-top:2px dashed currentColor;background:none}
    .ap2-gt-sw.ap2-gt-dash.ap2-gt-tgt{color:var(--gt-ref)} .ap2-gt-sw.ap2-gt-dash.ap2-gt-lvl{color:var(--gt-lvl)}
    .ap2-gt-guard{font-size:13px;color:var(--muted);line-height:1.9;margin:0 0 4px}
    /* a tripped guard's chip carries a whole sentence ("May 2027: $120 of Google Ads in a test zone;
       2,500 MD/DC/VA cards mailed ...", ~700px): a status pill is nowrap, so at 375px it pushed the
       whole content area sideways the day a guard tripped (2026-09-24 review). Here it wraps. */
    .ap2-gt-guard .rs-pill{white-space:normal;max-width:100%;margin:0 0 4px}
    /* the What-if's small segmented controls: ceilings vs counted, and each typed state's path */
    .ap2-capmode{margin:0 0 10px}
    /* a kit segmented choice that may wrap (eight states, four methods); a second line in an option is muted */
    .rs-seg.ap2-seg-s{flex-wrap:wrap;max-width:100%}
    .ap2-pane .rs-seg button>small,.ap2-scnbar .rs-btn>small{display:block;font-size:12px;font-weight:400;color:var(--muted)}
    .ap2-pane .rs-seg button.on>small{color:inherit;opacity:.85}
    .ap2-pane .rs-tog>small{font-size:12px;font-weight:400;color:var(--muted)}
    .ap2-capcell{min-width:0;margin:0 0 9px}
    .ap2-capcell>.ap2-fld{margin:0}
    .ap2-capcell>.rs-seg.ap2-seg-s{margin-top:5px}
    .ap2-gt-facts{margin:4px 0 0;padding-left:20px;font-size:13px;color:var(--muted);line-height:1.6}
    .ap2-gt-facts b{color:var(--ink)}
    .ap2-gt .ap2-next td small{display:block}
    .ap2-scn{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin:10px 0}
    @media (max-width:1100px){.ap2-scn{grid-template-columns:1fr}}
    .ap2-scnbox{border:1px solid var(--line);border-radius:10px;padding:10px 12px;min-width:0}
    .ap2-capgrid{display:grid;grid-template-columns:1fr 1fr;gap:0 10px}
    .ap2-scnbox h4{margin:0 0 8px;font-size:12px;color:var(--muted)}
    .ap2-fld{display:block;margin:0 0 9px}
    .ap2-fld>span{display:block;font-size:12px;color:var(--ink);font-weight:600;margin-bottom:3px}
    .ap2-fld small{display:block;font-size:12px;color:var(--faint);line-height:1.35;margin-top:2px}
    .ap2-fld .ap2-in{width:100%}
    .ap2-picks{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 10px}
    .ap2-scnbar{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:6px 0 2px}
    .ap2-cname{position:absolute;transform:translate(-50%,-172%);text-align:center;white-space:nowrap;
      font-size:11.5px;font-weight:800;color:var(--ink);letter-spacing:.01em;pointer-events:none; /* std-ok: map label */
      text-shadow:0 0 4px var(--bg),0 0 4px var(--bg),0 0 8px var(--bg)}
    .ap2-cname b{display:block;font-size:10px;font-weight:700;color:var(--muted);letter-spacing:.04em} /* std-ok: map label */
    .ap2-stlbl { position:absolute; transform:translate(-50%,-50%); font:800 11px/1 var(--mono, ui-monospace, monospace); letter-spacing:.22em; color:var(--ink); opacity:.5; white-space:nowrap; pointer-events:none; text-shadow:0 0 3px var(--bg), 0 0 3px var(--bg); }
    .ap2-svbar { display:inline-block; width:64px; height:6px; margin-left:8px; border-radius:3px; background:var(--line); vertical-align:middle; overflow:hidden; }
    .ap2-svbar i { display:block; height:100%; background:var(--pos); border-radius:3px; }
    .ap2-ctl{display:flex;gap:14px;align-items:flex-end;flex-wrap:wrap;margin:0 0 14px}
    .ap2-ctl>.ap2-note{padding-bottom:8px}
    .ap2-warn{font-size:12px;color:var(--warn);font-weight:600}
    /* ONE LINK BUTTON (ZTZ-80): the "... ↓" jumps, the inline links, "← back" and "Show all" were four copies */
    .ap2-goto,.ap2-golink,.ap3-back,.ap-tj-more{font:inherit;font-size:13px;font-weight:600;color:var(--brand-d);background:none;border:0;padding:0;cursor:pointer;text-decoration:none}
    .ap2-goto:hover,.ap3-back:hover,.ap-tj-more:hover{text-decoration:underline}
    .ap2-golink{font-size:inherit;text-decoration:underline}
    .ap2-goto{margin-top:7px}
    .ap3-back{padding:2px 0 10px}
    .ap-tj-more{margin:8px 0 0;padding:2px 0}
    .ap2-sech{font-size:16px;font-weight:600;color:var(--ink);margin:22px 0 6px;scroll-margin-top:72px}
    .ap2-sech:first-child{margin-top:0}
    .ap2-dec{display:grid;grid-template-columns:repeat(auto-fit,minmax(340px,1fr));gap:12px;margin-top:10px;align-items:start}
    .ap2-d{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:14px 16px;border-top:3px solid var(--brand)}
    .ap2-d .dh{font-size:14px;color:var(--muted);line-height:1.5} .ap2-d .dq{font-size:13px;color:var(--muted);margin:0 0 4px}
    .ap2-d .dh b{color:var(--ink);font-size:28px;font-weight:600;line-height:1.15}

    .ap2-d .dx{font-size:12px;color:var(--muted);line-height:1.6;margin-top:9px} .ap2-d .dx b{color:var(--ink)}
    .ap2-dt{width:100%;border-collapse:collapse;margin-top:10px;font-size:13px;font-variant-numeric:tabular-nums}
    .ap2-dt th{font-size:12px;color:var(--faint);font-weight:600;text-align:left;padding:3px 4px;border-bottom:1px solid var(--line)}
    .ap2-dt th.num,.ap2-dt td.num{text-align:right} .ap2-dt td{padding:4px 4px;border-bottom:1px solid color-mix(in srgb,var(--line) 55%,transparent)}
    .ap2-qa{display:grid;grid-template-columns:repeat(auto-fit,minmax(330px,1fr));gap:10px;margin-top:10px}
    .ap2-q{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:12px 14px}
    .ap2-q .qq{font-size:13px;font-weight:600;color:var(--ink);line-height:1.45}
    .ap2-q .qa{font-size:13px;color:var(--muted);line-height:1.6;margin-top:5px}
    .ap2-q .qa b{color:var(--ink)}
    .ap2-q .qh{display:flex;align-items:center;gap:8px;margin-bottom:6px}
    .ap2-q .qn{font-size:12px;font-weight:600;color:var(--brand-d);background:var(--brand-glow);border-radius:999px;padding:1px 8px}
    .ap2-band{display:flex;gap:12px;align-items:baseline;flex-wrap:wrap;margin:22px 0 10px;
      padding-top:14px;border-top:2px solid var(--line)}
    .ap2-band .k{font-size:12px;font-weight:600;
      color:var(--brand)}
    .ap2-band h2{margin:0;font-size:16px;font-weight:600;letter-spacing:-.3px}
    .ap2-band .clock{font-size:12px;color:var(--muted);margin-left:auto}
    .ap2-say{font-size:13px;color:var(--muted);line-height:1.6;max-width:none;margin:0 0 12px}
    .ap2-say b{color:var(--ink)}
    .ap2-stamps{display:flex;gap:16px;flex-wrap:wrap;font-size:12px;color:var(--faint);
      margin:6px 0 0}

    .ap2-dials{display:flex;gap:28px;flex-wrap:wrap;margin-top:16px;padding-top:14px;
      border-top:1px solid var(--line-2)}
    .ap2-dial .l{font-size:12px;font-weight:600;
      color:var(--muted);margin-bottom:5px}
    .ap2-dial .m{font-size:12px;color:var(--faint);margin-top:4px;max-width:250px;
      line-height:1.45}
    /* demand: booked inside leads, per state; the row is a focus target */
    .ap2-dem{display:grid;grid-template-columns:minmax(120px,170px) minmax(80px,1fr) auto;
      gap:12px;align-items:center;padding:8px 6px;border-bottom:1px solid var(--line-2);
      cursor:pointer;border-radius:6px}
    .ap2-dem:last-child{border-bottom:0}
    @media (max-width:640px){.ap2-dem{grid-template-columns:minmax(90px,1fr) minmax(60px,1fr)}
      .ap2-dem .v{grid-column:1/-1;justify-self:end}}
    .ap2-dem:hover{background:var(--panel-2)}
    .ap2-dem.on{background:color-mix(in srgb,var(--brand) 10%,transparent)}
    .ap2-dem .n{font-weight:600;font-size:14px}
    .ap2-dem .n small{display:block;font-weight:600;font-size:12px;color:var(--faint)}
    .ap2-dem .t{height:14px;background:var(--panel-2);border-radius:7px;overflow:hidden;
      position:relative}
    .ap2-dem .t .lead{position:absolute;inset:0 auto 0 0;
      background:color-mix(in srgb,var(--brand) 26%,var(--panel-2));border-radius:7px}
    .ap2-dem .t .book{position:absolute;inset:0 auto 0 0;background:var(--brand);
      border-radius:7px}
    .ap2-dem .v{font-size:13px;color:var(--muted);text-align:right;white-space:nowrap;
      font-variant-numeric:tabular-nums}
    .ap2-dem .v b{color:var(--ink)}
    .ap2-yoy{font-weight:600;font-size:12px}
    .ap2-yoy.up{color:var(--pos)} .ap2-yoy.dn{color:var(--neg)}
    .ap2-lost{color:var(--warn);font-weight:600}
    /* the plan table: focus row, company sub-rows, the measured counterpart */
    .ap2-row{cursor:pointer} .ap2-row:hover td{background:var(--panel-2)}
    .ap2-row.on td{background:color-mix(in srgb,var(--brand) 10%,transparent)}
    .ap2-row.on td:first-child{box-shadow:inset 3px 0 0 var(--brand)}
    .ap2-sub td{color:var(--muted);font-size:12px;background:var(--panel-2)}
    .ap2-sub td:first-child{padding-left:26px}
    .ap2-tie{font-size:12px;color:var(--faint);margin-top:8px}
    .ap2-tie.bad{color:var(--warn);font-weight:600}
    /* the leak rows share the reviews-cases bar language */
    .ap2-leak{display:grid;grid-template-columns:minmax(150px,240px) minmax(60px,1fr) auto;
      gap:10px;align-items:center;padding:6px 0;border-bottom:1px solid var(--line-2)}
    .ap2-leak:last-child{border-bottom:0}
    .ap2-leak .n{font-size:13px;font-weight:600}
    .ap2-leak .n small{color:var(--faint);font-weight:600;margin-left:6px}
    .ap2-leak .t{height:10px;background:var(--panel-2);border-radius:5px;overflow:hidden}
    .ap2-leak .t i{display:block;height:100%;background:var(--warn);border-radius:5px}
    .ap2-leak .v{font-size:13px;color:var(--muted);text-align:right;white-space:nowrap;
      font-variant-numeric:tabular-nums}
    .ap2-next{font-size:13px} .ap2-next th.ap2-sh,.ap2-next td.ap2-sh{color:var(--faint);background:color-mix(in srgb,var(--line) 35%,transparent)}
    .ap2-next td small{display:block;font-size:12px;color:var(--faint);font-weight:600} .ap2-next tr.ap2-tot td{font-weight:600;border-top:2px solid var(--line)}
    .ap2-hire{color:var(--neg)} .ap2-ok{color:var(--pos);font-weight:600;font-size:12px} .ap2-dim{color:var(--faint)}
    .ap2-mpick{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:0 0 10px}
    .ap2-rankw{display:flex;gap:14px;align-items:center;flex-wrap:wrap;margin:0 0 10px;font-size:12px;color:var(--muted)} .ap2-rankw label{display:inline-flex;gap:6px;align-items:center;font-weight:600} .ap2-rankw input{width:64px}
    .ap2-rank2{display:grid;grid-template-columns:1fr 1fr;gap:14px} @media (max-width:1200px){.ap2-rank2{grid-template-columns:1fr}}
    /* Band B: the evidence (carried from Area Master, prefix renamed) */

    .ap2-led-note{margin:-6px 0 12px}
    .ap2-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(370px,1fr));gap:12px;
      margin-top:12px}
    .ap2-grid>.panel{min-width:0}
    .ap2-lad{display:grid;grid-template-columns:76px minmax(60px,1fr) auto auto;gap:10px;
      align-items:center;padding:7px 0;border-bottom:1px solid var(--line-2);font-size:13px}
    .ap2-lad:last-child{border-bottom:0}
    .ap2-lad .t{height:13px;background:var(--panel-2);border-radius:7px;overflow:hidden}
    .ap2-lad .t i{display:block;height:100%;background:var(--brand);border-radius:7px}
    .ap2-lad .v{text-align:right;font-variant-numeric:tabular-nums;color:var(--muted);
      white-space:nowrap}
    .ap2-lad .v b{color:var(--ink)}
    .ap2-small{color:var(--faint);font-size:12px;white-space:nowrap}
    .ap2-th{cursor:pointer;user-select:none;white-space:nowrap}
    .ap2-th:hover{color:var(--brand)} .ap2-th.on{color:var(--brand)}
    /* the tab bar: sticky against .rs-content, whose 16px top padding the inset resolves against
       (monthly-report.js:610 proved top:0 parks it 16px low); z-index under the shell's own filters */
    .ap2-tabs{position:sticky;top:-16px;z-index:28;display:flex;align-items:flex-end;height:54px;box-sizing:border-box;
      background:var(--bg);margin:0 0 12px}
    .ap2-tabs>.rs-utabs{flex:1 1 auto;margin:0}
    .ap2-pane[hidden]{display:none}
    /* a table that scrolls with the page (no .rs-tablewrap, no overflow div of its own) must pin its
       header below the tab bar, or the bar paints straight over it */
    .ap2-pane table.ap2-below-tabs th{top:54px}
    .ap2-assume{display:flex;align-items:flex-start;gap:18px;flex-wrap:wrap;background:var(--panel-2);
      border:1px solid var(--line);border-radius:12px;padding:10px 14px;margin:0 0 14px}
    .ap2-assume>.h{flex:1 1 210px;min-width:180px;font-size:12px;color:var(--muted);line-height:1.5}
    .ap2-assume .ap2-dial{margin:0}
    .ap2-assume .ap2-dials{margin-top:0;padding-top:0;border-top:0}          /* any display rule of our own would defeat the bare attribute */
    .ap2-pane>.ap2-lede,.ap4-secb>.ap2-lede{color:var(--muted);font-size:13px;margin:0 0 14px;max-width:104ch}
    /* STATISTICS = SEVEN SECTIONS (2026-10-07) and one Download menu */
    .ap4-jump{position:sticky;top:var(--ap4-jt,38px);z-index:27;display:flex;flex-wrap:wrap;align-items:center;gap:6px;
      padding:8px 0 10px;margin:0 0 6px;background:var(--bg)}
    .ap4-jump>span{font-size:13px;color:var(--muted);margin-right:2px}
    .ap4-jump>.sp{flex:1}
    .ap4-sec{border:1px solid var(--ap-rule);border-radius:12px;background:var(--panel);margin:0 0 10px}
    .ap4-msec{margin-top:12px}
    .ap4-sec>summary{cursor:pointer;list-style:none;display:flex;align-items:center;gap:10px;padding:13px 16px;font-size:16px}
    .ap4-sec>summary::-webkit-details-marker{display:none}
    .ap4-sec>summary::before{content:"";width:7px;height:7px;border-right:2px solid var(--muted);border-bottom:2px solid var(--muted);transform:rotate(-45deg);transition:transform .15s;flex:none}
    .ap4-sec[open]>summary::before{transform:rotate(45deg)}
    .ap4-sec>summary b{font-weight:600;color:var(--ink)}
    .ap4-secb{padding:0 16px 16px}
    .ap4-sec table.ap2-below-tabs th{top:96px}
    .ap4-dl{position:relative}
    .ap4-dl>summary{list-style:none;cursor:pointer}
    .ap4-dl>summary::-webkit-details-marker{display:none}
    .ap4-dlm{position:absolute;right:0;top:calc(100% + 4px);z-index:40;display:flex;flex-direction:column;min-width:200px;padding:4px;
      background:var(--panel);border:1px solid var(--line);border-radius:10px;box-shadow:0 8px 24px rgba(15,23,42,.12)}
    .ap4-dlm button{font:inherit;font-size:13px;text-align:left;padding:8px 10px;border:0;background:none;border-radius:6px;cursor:pointer;color:var(--ink)}
    .ap4-dlm button:hover{background:var(--panel-2)}
    .ap2-tt{position:sticky;left:0;z-index:1;display:flex;align-items:center;gap:8px;justify-content:flex-end;margin:0 0 6px}
    .ap2-tt .n{font-size:12px;color:var(--faint);margin-right:auto}
    .ap2-meas{margin-left:6px}
    .ap2-pool td{background:color-mix(in srgb,var(--brand) 7%,transparent);border-top:1px solid var(--line)}
    .ap2-pager{display:flex;gap:8px;align-items:center;justify-content:flex-end;margin-top:12px;
      font-size:13px;color:var(--faint)}
    .ap2-bar{display:flex;gap:12px;align-items:flex-end;flex-wrap:wrap;margin:0 0 12px}
    .ap2-in{font-family:inherit;background:var(--panel);border:1px solid var(--line);
      border-radius:9px;color:var(--ink);padding:8px 12px;font-size:13px;outline:0;
      margin-bottom:1px}
    .ap2-in:focus{border-color:var(--brand)}
    /* Band C: the outside picture as cards */
    .ap2-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(330px,1fr));gap:12px}
    .ap2-card{border:1px solid var(--line);border-radius:12px;padding:14px 16px;
      background:var(--panel)}
    .ap2-card h5{margin:0 0 6px;font-size:14px;font-weight:600;display:flex;gap:8px;
      align-items:baseline}
    .ap2-card .case{font-size:13px;line-height:1.6;color:var(--ink)}
    .ap2-card .towns{font-size:12px;color:var(--muted);margin-top:7px;line-height:1.5}
    .ap2-card .foot{display:flex;gap:14px;flex-wrap:wrap;font-size:12px;color:var(--faint);
      margin-top:9px;padding-top:8px;border-top:1px solid var(--line-2);
      font-variant-numeric:tabular-nums}
    .ap2-tension{font-size:12px;color:var(--warn);font-weight:600;margin-top:7px}
    .ap2-eyebrow{font-size:12px;font-weight:600;
      color:var(--muted);margin-bottom:3px}
    .ap2-eyebrow + .panel-title{margin-bottom:5px}
    .ap2-note{font-size:13px;color:var(--muted);line-height:1.6}
    .ap3-ratenote{margin:8px 2px 2px}
.ap3-crewwrap{display:grid;grid-template-columns:minmax(0,1fr);gap:10px;margin:8px 0 4px;overflow-x:auto}
.ap3-crewtab td small,.ap3-crewtab th small{display:block;color:var(--muted);font-weight:400;font-size:12px}
.ap3-crewtab td:first-child,.ap3-crewtab th:first-child{text-align:left}
    .ap2-callout{background:color-mix(in srgb,var(--brand-d) 7%,transparent);
      border:1px solid color-mix(in srgb,var(--brand-d) 30%,transparent);border-radius:12px;
      padding:14px 16px;font-size:13px;line-height:1.65;margin-top:12px}
    details.ap2-ref>summary{cursor:pointer;list-style:none;padding:12px 16px;
      border:1px solid var(--line);border-radius:12px;background:var(--panel);font-weight:600;
      font-size:14px;margin-top:12px}
    details.ap2-ref>summary::-webkit-details-marker{display:none}
    details.ap2-ref>summary::before{content:"▸ ";color:var(--brand)}
    details.ap2-ref[open]>summary::before{content:"▾ "}
    details.ap2-ref>summary small{font-weight:600;color:var(--faint);margin-left:8px}
    details.ap2-ref>.panel{margin-top:8px}

/* ---------- THE FORMULA (2026-09-20) ------------------------------------------ */
.ap2-formula{display:block}
.ap2-formula .f-eq{display:flex;align-items:baseline;gap:9px;flex-wrap:wrap;
  padding:9px 12px;border:1px solid var(--ap-rule);border-radius:var(--ap-r2);
  background:var(--ap-sub);margin:0 0 7px;font-size:14px;color:var(--ink)}
.ap2-formula .f-eq .n{font-family:var(--ap-mono);font-size:12px;font-weight:600;color:var(--ap-live);
  border:1px solid var(--ap-rule-2);border-radius:var(--ap-r3);padding:1px 6px;flex:none}
.ap2-formula .f-eq em{font-style:normal;color:var(--muted);padding:0 1px}
.ap2-formula .f-eq b{font-family:var(--ap-mono);font-weight:600;color:var(--ap-live)}
.ap2-formula .f-eq small{flex:1 1 220px;color:var(--muted);font-size:12px;text-align:right}
.ap2-formula .f-unit{margin:11px 0 0;padding:11px 13px;border-radius:var(--ap-r2);
  background:var(--ap-live-soft);border:1px solid var(--ap-rule-2);font-size:14px;line-height:1.6}
.ap2-formula .f-unit b{color:var(--ink)}
.ap2-formula .f-lead{font-size:14px;color:var(--muted);line-height:1.6;margin:0 0 9px}
.ap2-formula .f-lead b{color:var(--ink);font-size:14px}
.ap2-next td small{display:block;color:var(--muted)}
/* ---------- THE MAP (2026-09-20) ----------------------------------------------
   Leaflet is vendored and lazy-loaded; the tile layer is Carto Voyager, the same one
   cleanup.js and ld-planning.js already use. Colours come from the SEMANTIC tokens so
   the key means the same thing here as everywhere else on the page. */
.ap2-mapbox{height:min(82vh,900px);min-height:600px;border-radius:var(--ap-r1);border:1px solid var(--ap-rule);
  background:#d0cfd4;overflow:hidden}          /* the Esri canvas water, so no seam shows at an edge */
body:not(.light) .ap2-mapbox{background:#1d232b}

.ap2-rampsw{display:inline-block;width:20px;height:13px;vertical-align:-2px;border:1px solid var(--ap-rule-2);
  border-right:0}
.ap2-bub{display:inline-block;border-radius:50%;background:var(--blue);opacity:.30;
  border:1.4px solid var(--blue);vertical-align:middle;margin-right:4px}

.ap2-bub.spend{background:var(--muted);border-color:var(--muted);opacity:.42}
.ap2-rampsw:last-of-type{border-right:1px solid var(--ap-rule-2)}
.ap2-headline{margin:2px 0 10px;padding:11px 14px;border:1px solid var(--ap-rule);border-left:4px solid var(--ap-pos-ink);
  border-radius:var(--ap-r2);background:var(--ap-sub);font-size:16px;line-height:1.5;color:var(--ink)}
.ap2-headline .n{font-size:20px;font-weight:600;font-variant-numeric:tabular-nums;color:var(--ink)}
.ap2-headline .q{color:var(--muted)}
.ap2-mapkey{display:flex;align-items:center;gap:16px;flex-wrap:wrap;margin:0 0 10px;
  font-size:12px;color:var(--muted)}
.ap2-mapkey .sp{flex:1 1 auto}
.ap2-mk{display:inline-flex;align-items:center;gap:6px}
.ap2-mk b{color:var(--ink);font-variant-numeric:tabular-nums}
.ap2-sw{width:14px;height:14px;border-radius:50%;flex:none;border:1px solid var(--ap-rule-2)}
.ap2-sw.push{background:var(--ap-pos-ink)} .ap2-sw.hold{background:var(--ap-warn-ink)}
.ap2-sw.fix{background:var(--ap-neg-ink)}  .ap2-sw.grey{background:var(--muted)}
.ap2-sw.unc{background:transparent;border:2px dashed var(--ap-neg-ink)}
/* NEVER SENT A LEAD IS A TEXTURE, NOT A SHADE (his call 2026-09-22: the two greys "look
   similar"). A hatch cannot be mistaken for a colour at any size or on any projector, and it reads
   as "nothing is known here" rather than as a bad score -- which is what it actually means. */
.ap2-sw.none{background:transparent;border:1px solid var(--ap-rule-2);color:var(--ap-rule-2);overflow:hidden}
.ap2-sw.none svg{display:block;width:100%;height:100%}
.ap2-sw.have{background:var(--ink);border-radius:2px}
.ap2-sw.cover{background:transparent;border:2px dashed var(--ap-pos-ink);border-radius:50%}
/* A BASE FLAG IS A LABEL, NOT A PIN. Six bases and four proposals on one screen: an unlabelled
   marker makes the reader hover ten times to learn what they are looking at. The label rides with
   the mark, anchored at its own left edge so the point stays where the base is. */
.ap2-flag{position:absolute;transform:translate(-7px,-50%);display:flex;align-items:center;gap:5px;white-space:nowrap;pointer-events:auto;cursor:pointer}
.ap2-flag.flip{flex-direction:row-reverse;transform:translate(calc(-100% + 18px),-50%)}
.ap2-flag.up{margin-top:-13px} .ap2-flag.down{margin-top:13px}
/* THE LABELS WERE WHITE ON WHITE IN THE DARK THEME (found in a render 2026-09-22): --ink flips to near
   white there and the chip behind it was hard-coded white, so every base we have was a blank box. */
.ap2-flag i{width:11px;height:11px;flex:none;border-radius:2px;background:var(--ink);box-shadow:0 0 0 2px var(--bg)}
.ap2-flag.cover i{background:var(--bg);border:2px dashed var(--ap-pos-ink);border-radius:50%;box-shadow:0 0 0 2px var(--bg)}
.ap2-flag.cover b{color:var(--ap-pos-ink)}
.ap2-flag b{display:flex;flex-direction:column;gap:1px;padding:3px 7px 4px;line-height:1.2}
.ap2-flag b{position:relative}
.ap2-flag b[data-ld]::after{content:"";position:absolute;left:-14px;width:0;border-left:1.5px solid var(--ink);opacity:.55;height:var(--ld,0)}
.ap2-flag b[data-ld="up"]::after{top:100%}
.ap2-flag b[data-ld="down"]::after{bottom:100%}
.ap2-flag.flip b[data-ld]::after{left:auto;right:-14px}
.ap2-flag b .l1{display:flex;align-items:center;gap:6px;font-size:12px;font-weight:700;color:var(--ink)}
.ap2-flag.cover b .l1{color:var(--ap-pos-ink)}
.ap2-flag b .l2{font-size:11px;font-weight:500;color:var(--muted);letter-spacing:0} /* std-ok: map label */
.ap2-mapbox.ap-nomv .leaflet-apNames-pane,.ap2-mapbox.ap-nopl .leaflet-apLabels-pane{display:none}
.ap3-mapctl .ap3-lblp{display:none;padding:6px 10px 8px;border-top:1px solid var(--ap-rule);background:var(--bg)}
.ap3-mapctl.open .ap3-lblp{display:block}
.ap3-mapctl .ap3-lblp label{display:flex;align-items:center;gap:7px;font-size:12px;color:var(--ink);margin:4px 0;cursor:pointer;white-space:nowrap}
.ap3-mapctl .ap3-lblp hr{border:0;border-top:1px solid var(--ap-rule);margin:6px 0}
.ap2-flag em.ap2-new{font-style:normal;font-size:9px;line-height:1;font-weight:800;text-transform:uppercase;letter-spacing:.06em;color:var(--brand-ink);background:var(--brand);border-radius:999px;padding:3px 6px;box-shadow:0 0 0 2px var(--bg)} /* std-ok: map label */
.ap2-flag i.ico,.ap2-flag.cover i.ico{width:17px;height:17px;margin-left:-3px;background:none;border:0;border-radius:0;box-shadow:none;filter:drop-shadow(0 0 1.5px #fff) drop-shadow(0 1px 1px rgba(15,23,42,.35))}
.ap2-flag i.ico svg,.ap2-mk i.ico svg{display:block;width:100%;height:100%}
.ap2-mk i.ico{display:inline-block;width:15px;height:15px;vertical-align:-3px;margin-right:4px}
.ap2-flag b{font-size:11px;font-weight:800;letter-spacing:.02em;color:var(--ink);background:var(--bg);border:1px solid var(--line);padding:1px 5px;border-radius:3px;box-shadow:0 1px 2px rgba(0,0,0,.18)} /* std-ok: map label */
.ap2-flag:hover b{border-color:var(--ink)}
.leaflet-control a.ap2-mapbtn{width:30px;height:30px;line-height:30px;text-align:center;font-size:15px;
  background:#fff;color:var(--ink);border-radius:4px;box-shadow:0 1px 4px rgba(0,0,0,.25);display:block;margin-top:6px;text-decoration:none}
.leaflet-control a.ap2-mapbtn.on{background:var(--ink);color:#fff}
.ap2-mapbox{cursor:grab} .ap2-mapbox:active{cursor:grabbing}
/* ---------- THE MAP TAB, FOR THE ROOM (2026-09-29) ------------------------------
   The plan in four numbers, what to do per crew pool, the map beside its ranked list, and the
   working in one closed section. ap3- so nothing collides with the ap2- blocks above. */
.ap3-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px;margin:0 0 12px}
.ap3-kpi{position:relative}
.ap3-kpi.drv{box-shadow:inset 0 0 0 2px var(--brand)}
.ap4-kctl{position:absolute;top:10px;right:10px;display:flex;gap:4px}
/* ONE STEPPER (ZTZ-80): the five - / + copies (tiles, base cards, the plan table, the trucks line) are this */
:is(.ap4-kctl,.ap4-stp,.ap3-step .ctl,.ap3-step.plan .site,.ap3-step .trk) button{font:inherit;font-size:14px;font-weight:600;line-height:1;
  width:26px;height:26px;padding:0;flex:none;border-radius:8px;border:1px solid var(--line-2);background:var(--panel);color:var(--ink);cursor:pointer}
:is(.ap4-kctl,.ap4-stp,.ap3-step .ctl,.ap3-step.plan .site,.ap3-step .trk) button:hover{border-color:var(--brand-d);color:var(--brand-d)}
.ap4-planbar{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:0 0 10px}
.ap4-planbar>b{font-size:13px}
.ap4-planbar>span{font-size:12px;color:var(--muted)}
/* SAME FACE AS THE KIT TILE (ZTZ-80): label on top, the value, the line under it. Only the visual
   order moves (flex order): printMap reads :scope > b / span / small, so the DOM order stays. */
.ap3-kpi{display:flex;flex-direction:column;padding:14px 16px;border:1px solid var(--ap-rule);border-radius:var(--ap-r1);background:var(--ap-bay);min-width:0}
.ap3-kpi b{display:block;font-size:28px;font-weight:600;letter-spacing:-.02em;line-height:1.1;color:var(--ink);font-variant-numeric:tabular-nums}
.ap3-kpi>span{order:-1;display:block;margin:0 0 4px;font-size:13px;font-weight:400;color:var(--muted)}
.ap3-kpi:has(.ap4-kctl)>span{padding-right:64px}
.ap3-kpi small{display:block;margin-top:2px;font-size:13px;color:var(--muted)}
.ap3-kpi em{font-style:normal;font-weight:600;color:var(--ap-warn-ink)}
.ap3-todos{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:12px;margin:0 0 18px}
.ap3-todo{border:1px solid var(--ap-rule);border-radius:var(--ap-r1);background:var(--ap-bay);padding:12px 14px;min-width:0}
.ap3-todo .h{display:flex;align-items:baseline;justify-content:space-between;gap:8px;margin:0 0 8px;padding-bottom:7px;border-bottom:1px solid var(--ap-rule)}
.ap3-todo .h b{font-size:16px;color:var(--ink)}
.ap3-todo .h span{font-size:13px;color:var(--muted);font-weight:600;font-variant-numeric:tabular-nums}
.ap3-todo ul{list-style:none;margin:0;padding:0;display:grid;gap:7px}
.ap3-todo li{display:grid;grid-template-columns:76px minmax(0,1fr);gap:8px;font-size:14px;line-height:1.4;color:var(--ink)}
.ap3-todo li i{font-style:normal;font-size:12px;font-weight:600;color:var(--muted);padding-top:3px}
.ap3-todo li.hire b{color:var(--ap-warn-ink)}
.ap3-todo li.push i{color:var(--ap-pos-ink)} .ap3-todo li.weak i{color:var(--ap-neg-ink)}
.ap3-todo li small{display:block;color:var(--faint);font-size:12px}
.ap3-todo .more{color:var(--muted);font-size:12px;font-weight:600}
.ap3-bar{display:flex;align-items:center;flex-wrap:wrap;gap:8px 10px;margin:0 0 10px}
.ap3-bar label{font-size:12px;font-weight:600;color:var(--muted);margin-left:8px}
.ap3-bar label:first-child{margin-left:0}
.ap3-yrs{width:100%;border-collapse:collapse;font-size:13px;margin:2px 0 4px}
.ap3-yrs th{font-size:12px;font-weight:600;color:var(--faint);text-align:right;padding:3px 0}
.ap3-yrs td{text-align:right;padding:4px 0;border-top:1px solid var(--ap-rule);font-variant-numeric:tabular-nums;color:var(--ink)}
.ap3-yrs td:first-child,.ap3-yrs th:first-child{text-align:left;font-weight:600}
.ap3-yrs td small{font-weight:400;color:var(--faint)}
.ap3-yrs tr.on td{background:var(--ap-sub)}
.ap3-find{position:relative;min-width:230px;flex:0 1 280px;margin-left:auto}
/* ZTZ-161: the market is a multi-select -- state toggles with a tick box, "Whole market" clears them */
.ap3-bar label small{display:block;font-size:11px;font-weight:500;color:var(--faint);line-height:1.1} /* std-ok: control caption */
.ap3-mkt{display:flex;flex-wrap:wrap;gap:6px}
.ap3-mkt .rs-tog.ap3-st{padding:5px 11px;gap:6px;min-height:30px}
.ap3-mkt .rs-tog.ap3-st i{width:12px;height:12px;border-radius:3px;background:transparent;border:1.5px solid var(--line-2);position:relative}
.ap3-mkt .rs-tog.ap3-st.on i{background:var(--brand-d,#14301F);border-color:var(--brand-d,#14301F)}
.ap3-mkt .rs-tog.ap3-st.on i::after{content:"";position:absolute;left:3px;top:0;width:3px;height:7px;border:solid #fff;border-width:0 2px 2px 0;transform:rotate(45deg)}
/* the key's tiers are buttons: a click shows only that tier on the map and in the list */
.ap3-tks{display:inline-flex;flex-wrap:wrap;gap:6px}
.ap2-mk.ap3-tk{font:inherit;color:inherit;background:var(--panel,#fff);border:1px solid var(--ap-rule);border-radius:999px;padding:4px 10px 4px 8px;cursor:pointer}
.ap2-mk.ap3-tk:hover{border-color:var(--ink)}
.ap2-mk.ap3-tk.on{border-color:var(--ink);box-shadow:inset 0 0 0 1px var(--ink);color:var(--ink)}
.ap2-mk.ap3-tk.off{opacity:.5}
.ap2-mk.ap3-tk.all{font-weight:600;color:var(--ink)}
.ap3-kbases .ap2-sw{margin-left:2px}.ap3-kbases .ap2-sw.cover{margin-left:10px}
/* zip codes written on the map, close up; the found place's and the clicked zip's outlines */
.ap3-zl{position:absolute;transform:translate(-50%,-50%);font:600 11px/1 "IBM Plex Sans",system-ui,sans-serif;color:#1e293b;white-space:nowrap;pointer-events:none;text-shadow:0 0 2px #fff,0 0 3px #fff,0 0 4px #fff} /* std-ok: map label */
.ap3-zl.off{opacity:.35}
.ap2-stlbl.off{opacity:.18!important}
.ap3-hlz{filter:drop-shadow(0 0 3px rgba(255,255,255,.95))}
.ap3-pinz{filter:drop-shadow(0 0 2px rgba(255,255,255,.95))}
.ap3-pinpop .leaflet-popup-content-wrapper{border-radius:12px;padding:0;box-shadow:0 10px 28px rgba(15,23,42,.18)}
.ap3-pinpop .leaflet-popup-content{margin:0;min-width:210px;padding:12px 34px 12px 14px;color:var(--ink);font-family:inherit}
.ap3-pinpop .leaflet-popup-content-wrapper,.ap3-pinpop .leaflet-popup-tip{background:var(--ap-bay,#fff)}
.ap3-pinpop .ap2-tip{box-shadow:none;border:0}
.ap3-pinpop a.leaflet-popup-close-button{top:6px;right:6px}
.ap3-lock .r{width:100%;font:inherit;text-align:left;background:none;border:0;cursor:pointer}
/* THE MAP ON PAPER: see printMap(). The live nodes are moved into #apPrintRoot, so this is the
   page both on the screen (for the second before the dialog) and on the sheet. */
body.ap3-printing > *:not(#apPrintRoot){display:none !important}
body.ap3-printing{background:#fff !important;overflow:visible !important}
#apPrintRoot{width:277mm;margin:0 auto;padding:0;background:#fff;-webkit-print-color-adjust:exact;print-color-adjust:exact}
#apPrintRoot{font-family:inherit;color:#1b2430}
#apPrintRoot .ap3-print-h{display:flex;align-items:baseline;justify-content:space-between;gap:12px;margin:0 0 3.5mm;padding-bottom:2mm;border-bottom:.3mm solid #1b2430}
#apPrintRoot .ap3-print-h b{font-size:12.5pt;font-weight:800;letter-spacing:-.01em}
#apPrintRoot .ap3-print-h span{font-size:8.5pt;color:#5b6675;white-space:nowrap}
#apPrintRoot .ap3-ptiles{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,.9fr) minmax(0,.9fr) minmax(0,1.15fr) minmax(0,.85fr) minmax(0,1.3fr);gap:2.5mm;margin:0 0 3mm}
#apPrintRoot .ap3-ptile{border:.25mm solid #cfd6de;border-radius:2mm;padding:2.4mm 3mm 2.2mm;min-width:0;display:grid;gap:.6mm;break-inside:avoid}
#apPrintRoot .ap3-ptile > *{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
#apPrintRoot .ap3-ptile b{font-size:14pt;font-weight:800;line-height:1.1;font-variant-numeric:tabular-nums;letter-spacing:-.01em}
#apPrintRoot .ap3-ptile span{font-size:7pt;font-weight:800;text-transform:uppercase;letter-spacing:.06em;color:#3d4957}
#apPrintRoot .ap3-ptile small{font-size:7.5pt;color:#5b6675}
#apPrintRoot .ap3-ptile b em{font-style:normal;font-size:8pt;font-weight:800;color:#4d7a12;margin-left:1.2mm;letter-spacing:0;vertical-align:.25em}
#apPrintRoot .ap3-ptile b em.dn{color:#b3261e}
#apPrintRoot .ap3-ptile i{font-style:normal;font-size:7.5pt;color:#5b6675;border-top:.2mm solid #e3e8ee;padding-top:1mm;margin-top:.6mm;font-variant-numeric:tabular-nums}
#apPrintRoot .ap3-ptile i u{text-decoration:none;font-weight:700;color:#4d7a12}
#apPrintRoot .ap3-ptile i u.dn{color:#b3261e}
#apPrintRoot .ap2-mapkey{margin:0 0 2mm;gap:0 2mm;font-size:6.8pt;letter-spacing:-.01em;flex-wrap:nowrap;white-space:nowrap;justify-content:space-between}
#apPrintRoot .ap2-mapkey .ap2-mk{white-space:nowrap}
#apPrintRoot .ap2-mapkey .ap2-sw{width:2.6mm;height:2.6mm;margin-right:1mm}
#apPrintRoot .ap2-mapbox{height:148mm !important;min-height:0 !important;width:277mm;border-radius:2mm;border:.25mm solid #cfd6de;overflow:hidden}
#apPrintRoot .leaflet-control-container{display:none}
.ap3-find input{width:100%}
.ap3-findres{position:absolute;z-index:1200;top:calc(100% + 4px);left:0;right:0;background:var(--ap-bay);border:1px solid var(--ap-rule);border-radius:var(--ap-r1);box-shadow:0 10px 28px rgba(0,0,0,.16);padding:4px;max-height:340px;overflow:auto}
.ap3-findres button{display:flex;align-items:center;gap:8px;width:100%;text-align:left;font:inherit;font-size:13px;color:var(--ink);background:none;border:0;border-radius:7px;padding:7px 8px;cursor:pointer}
.ap3-findres button:hover,.ap3-findres button:focus-visible{background:var(--ap-sub);outline:0}
.ap3-findres button small{margin-left:auto;color:var(--faint);font-size:12px;white-space:nowrap}
.ap3-findres .tchip{display:inline-block;font-style:normal;font-size:12px;font-weight:600;padding:0 7px;border-radius:6px;color:#fff;flex:none}
.ap3-findres .none{padding:8px;font-size:13px;color:var(--muted)}
.ap3-hl{animation:ap3hl 1.4s ease-in-out infinite}
@keyframes ap3hl{0%,100%{stroke-opacity:1;stroke-width:3}50%{stroke-opacity:.35;stroke-width:7}}
@media (prefers-reduced-motion:reduce){.ap3-hl{animation:none}}
.ap3-list .r:focus-visible{outline:2px solid var(--brand-d);outline-offset:-2px}
.ap2-mk small.far{display:inline;margin-left:5px;color:var(--faint);font-size:12px}
.ap3-mapgrid{display:grid;grid-template-columns:minmax(0,1fr) 380px;gap:12px;align-items:stretch}
.ap3-mapgrid .ap2-mapbox{height:min(78vh,860px);min-height:560px}
/* FULL SCREEN + MOVE ONLY (his ask 2026-10-07): the map and its side panel fill the window; with
   hover off the mouse only moves the map -- no tooltips, no outlines, no reach rings -- and a click
   still opens the full sheet on the right */
.ap3-mapgrid.ap3-fs{position:fixed;inset:0;z-index:9000;background:var(--bg);padding:12px;margin:0}
.ap3-mapgrid:fullscreen{background:var(--bg);padding:12px;width:100vw;height:100vh;box-sizing:border-box}
.rs-content.ap-fsfix{animation:none !important;transform:none !important}
/* Leaflet's panes carry z-indexes up to 1000, so without its own stacking context the map painted
   over the sticky tab bar (z 28) when scrolled under it (found by the Tuji build, 2026-10-09) */
#apMapBox{isolation:isolate}
.ap3-mapgrid.ap3-fs .ap2-mapbox{height:calc(100vh - 24px);min-height:0}
.ap3-mapgrid.ap3-fs>:not(.ap2-mapbox){max-height:calc(100vh - 24px);overflow:auto}
html.ap3-fs-on,html.ap3-fs-on body{overflow:hidden}
.ap2-mapbox.ap-quiet:not(.ap-showtip) .leaflet-tooltip-pane{display:none}
.ap3-mapctl{display:flex;flex-direction:column;background:var(--bg)}
.ap3-mapctl button{font:inherit;font-size:12px;font-weight:600;line-height:1;min-width:30px;height:30px;padding:0 9px;border:0;border-bottom:1px solid var(--ap-rule);background:var(--bg);color:var(--ink);cursor:pointer;white-space:nowrap}
.ap3-mapctl button:last-child{border-bottom:0}
.ap3-mapctl button:hover{background:var(--ap-bay)}
.ap3-mapctl button.on{background:var(--brand);color:var(--brand-ink)}
.ap3-busy{opacity:.72;transition:opacity .2s}
.ap3-list{display:flex;flex-direction:column;height:min(78vh,860px);min-height:560px;border:1px solid var(--ap-rule);
  border-radius:var(--ap-r1);background:var(--ap-bay);overflow:hidden;min-width:0}
.ap3-list .lh{display:flex;align-items:center;gap:8px;padding:10px 12px 6px}
.ap3-list .lh b{font-size:14px;color:var(--ink)}
.ap3-list .lh span{flex:1;color:var(--muted);font-size:13px}
.ap3-routes{margin-top:14px;border:1px solid var(--ap-rule);border-radius:12px;padding:10px 12px;background:var(--panel)}
.ap3-routes .lh{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:8px}
.ap3-routes .lh b{font-size:14px;color:var(--ink)}.ap3-routes .lh span{flex:1;color:var(--muted);font-size:13px}
.ap3-routes .rs-tablewrap{max-height:460px}.ap3-rtin{font-size:12px;color:var(--muted)}
.ap3-basisnote{margin:6px 0 0}
.ap3-list .tt{display:flex;gap:4px;padding:0 10px 8px;flex-wrap:wrap}
.ap3-list .tt .rs-tog i{border-radius:50%}     /* the dot carries the tier's own colour (inline) */
.ap3-list .cols,.ap3-list .r{display:grid;grid-template-columns:24px minmax(0,1fr) 56px 50px 76px;gap:6px;align-items:center}
.ap3-list .cols{padding:6px 12px;border-top:1px solid var(--ap-rule);border-bottom:1px solid var(--ap-rule);font-size:12px;
  font-weight:600;color:var(--muted)}
.ap3-list .cols span{text-align:right}
.ap3-list .cols span:first-child{grid-column:1 / span 2;text-align:left}
.ap3-list .cols small{display:block;font-size:12px;color:var(--faint);font-weight:600}
.ap3-list .rows{overflow-y:auto;flex:1 1 auto}
.ap3-list .r{width:100%;font:inherit;text-align:left;padding:7px 12px;border:0;border-bottom:1px solid var(--ap-rule);
  background:transparent;color:var(--ink);cursor:pointer}
.ap3-list .r:hover{background:var(--ap-sub)} .ap3-list .r.on{background:var(--brand-glow)}
.ap3-list .r .tb{font-style:normal;width:22px;height:22px;border-radius:6px;display:grid;place-items:center;font-size:12px;font-weight:600;color:#fff}
.ap3-list .r .tb.t2,.ap3-list .r .tb.t3,.ap3-list .r .tb.grey{color:#1b2430}
body.rs-app:not(.light) .ap3-list .r .tb{color:#0a0e14}
body.rs-app:not(.light) .ap3-list .r .tb.t2{color:#f2f6ea}
.ap3-list .r .n{min-width:0}
.ap3-list .r .n b{display:block;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ap3-list .r .n small{display:block;font-size:12px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ap3-list .r .v{text-align:right;font-size:13px;font-variant-numeric:tabular-nums}
details.ap3-how{margin-top:16px;border:1px solid var(--ap-rule);border-radius:var(--ap-r1);background:var(--ap-bay);padding:0 16px}
details.ap3-how>summary{cursor:pointer;list-style:none;padding:13px 0;font-weight:600;font-size:14px;color:var(--ink)}
details.ap3-how>summary::-webkit-details-marker{display:none}
details.ap3-how>summary::before{content:"▸ ";color:var(--brand-d)}
details.ap3-how[open]>summary::before{content:"▾ "}
details.ap3-how>summary small{font-weight:600;color:var(--faint);margin-left:8px;font-size:12px}
details.ap3-how[open]{padding-bottom:16px}
.ap3-howcard{margin-top:14px;padding-top:12px;border-top:1px solid var(--ap-rule)}
.ap3-howcard .ap2-h3{font-weight:600;font-size:16px;color:var(--ink);margin:0 0 4px}
.ap3-sc{margin:0 0 18px}
.ap3-steps{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px;margin:0 0 10px}
.ap3-step{border:1px solid var(--ap-rule);border-radius:var(--ap-r1);background:var(--ap-bay);padding:10px 12px;min-width:0}
.ap3-step.tot{background:var(--ap-sub)}
.ap3-step.nb{border-style:dashed;border-color:var(--brand-d)}
.ap3-nbh .ap3-planseg{margin-left:0;align-self:center}
.ap3-plan{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:10px;margin:0 0 10px}
.ap3-step.plan span em{font-weight:600}
.ap3-step.plan .site{display:flex;align-items:center;gap:6px;margin-top:8px}
.ap3-step.plan .site i{font-style:normal;font-size:13px;color:var(--ink);margin-right:auto;min-width:0}
.ap3-step.plan .site i .rs-pill{margin-left:7px;vertical-align:1px}
.ap4-plantbl{margin:4px 0 10px}
.ap4-plantbl td small{display:block;font-size:12px;color:var(--muted)}
.ap4-plantbl td small.w{color:var(--ap-warn-ink)}
.ap4-plantbl tr.ap4-grp td{background:var(--ap-sub);border-top:1px solid var(--ap-rule)}
.ap4-plantbl tr.ap4-grp td b{font-weight:600}
.ap4-plantbl tr.ap4-site td:first-child{padding-left:34px}
.ap4-plantbl tr.ap4-det td{font-size:12px;color:var(--muted);padding-left:34px;background:var(--panel);line-height:1.6}
.ap4-tg{font:inherit;width:22px;height:22px;margin-right:6px;border:1px solid var(--ap-rule);border-radius:6px;background:var(--bg);color:var(--muted);cursor:pointer;line-height:1;padding:0;transition:transform .15s}
.ap4-tg.on{transform:rotate(90deg)}
.ap4-stp{display:inline-flex;align-items:center;gap:6px}
.ap4-stp b{min-width:18px;text-align:center;font-weight:600}
.ap4-pstore{font-size:12px;font-weight:600}
.ap3-step.plan .site i small{display:block;font-size:12px;color:var(--ap-warn-ink)}
.ap3-step.plan .site b{font-size:16px;font-weight:600;color:var(--ink);min-width:22px;text-align:center;font-variant-numeric:tabular-nums}
.ap3-step.plan>small{display:block;margin-top:8px}
.ap3-steps.bases{grid-template-columns:repeat(auto-fit,minmax(170px,1fr))}
.ap3-step.drv{border-color:var(--brand-d);box-shadow:inset 0 3px 0 var(--brand-d)}
.ap3-step span{display:flex;justify-content:space-between;gap:8px;font-size:12px;font-weight:600;color:var(--muted)}
.ap3-step span em{font-style:normal;color:var(--brand-d);text-transform:none;letter-spacing:0}
.ap3-step .ctl{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:6px 0 2px}
.ap3-step .ctl b{font-size:20px;font-weight:600;color:var(--ink);font-variant-numeric:tabular-nums;letter-spacing:-.01em}
.ap3-step small{font-size:12px;color:var(--faint)}
.ap3-step .trk{display:flex;flex-wrap:wrap;align-items:center;gap:4px 12px;margin-top:8px;padding-top:8px;border-top:1px solid var(--ap-rule);font-size:12px;color:var(--muted)}
.ap3-step .trk i{font-style:normal;display:inline-flex;align-items:center;gap:5px;white-space:nowrap}
.ap3-step .trk b{color:var(--ink);font-weight:600;font-variant-numeric:tabular-nums}
.ap3-step .trk i.rent b{color:var(--warn,#b45309)}
.ap3-fleet{margin-top:8px;border-top:1px solid var(--line);padding-top:7px;display:flex;flex-direction:column;gap:3px;font-size:13px}
.ap3-fleet .r{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}
.ap3-fleet .r.sub{color:var(--muted);font-size:12px}
.ap3-fleet .rent{color:var(--warn,#b45309)}
.ap3-store{font:inherit;font-size:12px;font-weight:600;border-radius:6px;padding:2px 8px;cursor:pointer;border:1px solid var(--line-2);background:var(--panel);color:var(--ink)}
.ap3-store.ps{background:var(--blue-bg,#F4FAE6);color:var(--brand-d);border-color:transparent}
.ap3-step .ap3-fleet .r.st span.ap3-store{cursor:default}
.ap3-fleetnote{margin:4px 0 10px;line-height:1.55}
.ap3-fleetin{font-size:13px;color:var(--muted)}
.ap3-fin{font:inherit;font-size:13px;border:1px solid var(--line-2);border-radius:6px;padding:2px 6px;background:var(--panel);color:var(--ink)}
.ap3-fleettot{display:flex;flex-wrap:wrap;gap:6px 16px;align-items:baseline;font-size:13px;padding:8px 12px;border:1px solid var(--line);border-radius:10px;background:var(--panel);margin:2px 0 6px}
.ap2-growth{display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin:8px 0 12px;padding:10px 12px;border:1px solid var(--ap-rule);border-radius:var(--ap-r2);background:var(--ap-sub)}
.ap2-growth label{display:flex;align-items:center;gap:8px;font-size:12px;font-weight:600;color:var(--muted);white-space:nowrap}
.ap2-growth input{font:inherit;font-size:16px;font-weight:600;width:84px;padding:5px 8px;border:1px solid var(--line-2);border-radius:8px;background:var(--panel);color:var(--ink)}
.ap2-growth .ap2-note{flex:1 1 320px}
.ap3-kpi .was{margin-top:8px;padding-top:7px;border-top:1px solid var(--ap-rule);font-size:13px;color:var(--muted)}
.ap3-kpi .was b{display:inline;font-size:14px;font-weight:600;color:var(--ink);letter-spacing:0}
.ap3-kpi .was i{font-style:normal;font-weight:600;margin-left:6px;color:var(--ap-pos-ink)}
.ap3-kpi .was i.dn{color:var(--ap-neg-ink)}
.ap3-kpi .d.dn{color:var(--ap-neg-ink)}

/* the new-base cards (2026-09-29) */
.ap3-nbwrap{margin:0 0 18px}
.ap3-nbh{display:flex;align-items:baseline;gap:10px;margin:0 0 8px}
.ap3-nbh b{font-size:16px;color:var(--ink)} .ap3-nbh span{font-size:13px;color:var(--muted)}

.ap3-nbs{display:grid;grid-template-columns:repeat(auto-fit,minmax(290px,1fr));gap:12px}
.ap3-nb{border:1px solid var(--ap-rule);border-radius:var(--ap-r1);background:var(--ap-bay);padding:12px 14px;min-width:0;opacity:.86}
.ap3-nb.on{opacity:1;border-color:var(--brand-d);box-shadow:inset 0 3px 0 var(--brand-d)}
.ap3-nb .h{display:flex;align-items:center;gap:8px;margin:0 0 8px}
.ap3-nb .h b{font-size:16px;color:var(--ink)}
.ap3-nb .ctl{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:0 0 10px}
.ap3-nb .dials{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:0 0 10px}
.ap3-nb .dials label{display:flex;flex-direction:column;gap:3px;font-size:12px;font-weight:600;
  color:var(--muted)}
.ap3-nb .dials input{font:inherit;font-size:14px;font-weight:600;text-transform:none;letter-spacing:0;width:100%;
  padding:5px 8px;border:1px solid var(--line-2);border-radius:8px;background:var(--panel);color:var(--ink);font-variant-numeric:tabular-nums}
.ap3-nb .dials input:focus-visible{outline:2px solid var(--brand-d);outline-offset:0}
.ap3-nb .dials small{font-size:12px;font-weight:600;text-transform:none;letter-spacing:0;color:var(--faint)}
.ap3-nb ul{list-style:none;margin:0;padding:0;display:grid;gap:6px}
.ap3-nb li{display:grid;grid-template-columns:70px minmax(0,1fr);gap:8px;font-size:14px;line-height:1.4;color:var(--ink)}
.ap3-nb li i{font-style:normal;font-size:12px;font-weight:600;color:var(--muted);padding-top:3px}
.ap3-nb li small{display:block;color:var(--faint);font-size:12px}
.ap3-nb .by{margin-top:8px;font-size:12px;color:var(--muted)}
/* second pass (2026-09-29): the side panel, the glance */
.ap3-kpi .d{display:block;margin-top:4px;font-style:normal;font-size:13px;font-weight:600;color:var(--ap-pos-ink)}
.ap3-nb{opacity:1}
.ap3-nb .h{justify-content:space-between}
.ap3-nb .if{font-size:12px;font-weight:600;color:var(--faint);margin:0 0 2px}
.ap3-nb:not(.on) .big,.ap3-nb:not(.on) .nums{opacity:.62}
.ap3-nb .big{font-size:16px;color:var(--ink);margin:0 0 10px}
.ap3-nb .big b{font-size:28px;font-weight:600;letter-spacing:-.02em;font-variant-numeric:tabular-nums}
.ap3-nb .big small{display:block;font-size:12px;color:var(--muted);margin-top:1px}
.ap3-nb .nums{display:grid;grid-template-columns:1fr 1fr;gap:8px 12px;margin:0 0 10px}
.ap3-nb .nums span{font-size:13px;color:var(--muted);line-height:1.3}
.ap3-nb .nums b{font-size:16px;color:var(--ink);font-variant-numeric:tabular-nums}
.ap3-nb .nums small{display:block;font-size:12px;color:var(--faint)}
.ap3-nbh .ap3-pick{margin-left:auto}
.ap3-nbh span em{font-style:normal;font-weight:600;color:var(--brand-d)}
.ap3-picking .leaflet-container,.ap3-picking .leaflet-interactive,.ap3-picking .leaflet-grab{cursor:crosshair !important}
.ap3-nb .opened{margin-top:10px;display:grid;gap:5px}
.ap3-nb .opened div{display:flex;align-items:center;gap:8px;font-size:13px;color:var(--ink)}
.ap3-nb .opened div small{margin-left:auto;color:var(--faint);white-space:nowrap}
.ap3-nb .opened>small{font-size:12px;color:var(--faint)}
.ap3-det .ap3-nb{border:0;padding:0;background:none}
.ap3-nb .assume{font-size:12px;color:var(--ap-warn-ink);margin:0 0 8px;line-height:1.4}
.ap3-nb .ground{font-size:13px;color:var(--ink);padding-top:8px;border-top:1px solid var(--ap-rule);line-height:1.8}
.ap3-nb .ground small{display:block;color:var(--muted);font-size:12px;line-height:1.4}
.ap3-nb .tchip{display:inline-block;font-style:normal;font-size:12px;font-weight:600;padding:0 7px;margin-left:4px;border-radius:6px;color:#fff}
.ap3-side{min-width:0}
.ap3-det{height:min(78vh,860px);min-height:560px;overflow-y:auto;border:1px solid var(--ap-rule);border-radius:var(--ap-r1);background:var(--ap-bay);padding:12px 16px 16px}
.ap3-det .dh b{display:block;font-size:20px;font-weight:600;color:var(--ink);line-height:1.2}
.ap3-det .dh span{font-size:13px;color:var(--muted)}
.ap3-det .tierline{display:flex;align-items:center;gap:8px;margin:10px 0 2px;font-size:14px;font-weight:600;color:var(--ink)}
.ap3-det .tierline i{width:14px;height:14px;border-radius:4px}
.ap3-det .why{font-size:13px;color:var(--muted)}
.ap3-det .was{margin-top:6px;font-size:13px;font-weight:600;color:var(--ap-pos-ink)}
.ap3-det .sec{margin:14px 0 4px;font-size:12px;font-weight:600;color:var(--muted)}
.ap3-det .kv{display:flex;justify-content:space-between;gap:12px;padding:5px 0;border-bottom:1px solid var(--ap-rule);font-size:14px;color:var(--ink)}
.ap3-det .kv span small{display:block;font-size:12px;color:var(--faint)}
.ap3-det .kv b{font-variant-numeric:tabular-nums;white-space:nowrap}
.ap3-det .ap2-tip{padding:0;min-width:0;max-width:none}
/* WHY THIS COLOUR (ZTZ-156) */
.ap3-det .ap3-why{margin:10px 0 0;padding:10px 12px;border:1px solid var(--ap-rule);border-radius:var(--ap-r1)}
#apPrintRoot .ap2-mkhow{display:none}
.ap3-why .wh{font-size:13px;font-weight:600;color:var(--ink);margin:0 0 4px}
.ap3-why .wl{font-size:13px;color:var(--muted);line-height:1.5;margin:2px 0}
.ap3-why .wl b{color:var(--ink);font-variant-numeric:tabular-nums}
.ap3-why table{width:100%;border-collapse:collapse;margin:6px 0 4px;font-size:13px}
.ap3-why td{padding:4px 0;border-bottom:1px solid var(--ap-rule);color:var(--ink);vertical-align:top}
.ap3-why td small{display:block;font-size:12px;color:var(--faint)}
.ap3-why td.n{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums;padding-left:10px}
.ap3-why tr.tot td{font-weight:600;border-bottom:0}
.ap3-glance .why2{margin-top:6px;font-size:12px;color:var(--muted);max-width:300px}
.ap2-mkhow{position:relative}
.ap2-mkhow summary{cursor:pointer;color:var(--ink);text-decoration:underline;text-underline-offset:2px;list-style:none}
.ap2-mkhow summary::-webkit-details-marker{display:none}
.ap2-mkhow .bd{position:absolute;z-index:700;top:22px;left:0;width:min(440px,86vw);padding:12px 14px;border:1px solid var(--ap-rule-2);
  border-radius:var(--ap-r1);background:var(--ap-bay);box-shadow:0 8px 24px rgba(0,0,0,.18);font-size:13px;color:var(--ink);line-height:1.5}
.ap2-mkhow .bd p{margin:0 0 6px}
.ap3-glance{min-width:210px}
.ap3-glance .g3{display:grid;grid-template-columns:repeat(3,auto);gap:4px 14px;margin-top:6px}
.ap3-glance .g3 span{font-size:12px;color:var(--muted)}
.ap3-glance .g3 b{display:block;font-size:16px;color:var(--ink);font-variant-numeric:tabular-nums}
.ap3-glance .g3 small{display:block;font-size:12px;color:var(--faint)}
.ap3-glance .hint{margin-top:7px;font-size:12px;color:var(--faint)}
@media (max-width:1100px){.ap3-mapgrid{grid-template-columns:1fr}.ap3-list{height:520px;min-height:0}.ap3-det{height:auto;min-height:0}
  .ap3-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (max-width:560px){.ap3-kpi b{font-size:20px}.ap3-mapgrid .ap2-mapbox{min-height:420px;height:60vh}
  .ap3-list .cols,.ap3-list .r{grid-template-columns:22px minmax(0,1fr) 46px 40px 64px}}
/* the fleet, as chips: a number, what it is, and the one line that qualifies it */
.ap2-chips3{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 10px}
.ap2-chips3 .ap2-chip3{display:flex;flex-direction:column;gap:1px;padding:7px 12px;border:1px solid var(--ap-rule);
  border-radius:var(--ap-r2);background:var(--ap-sub);min-width:112px;cursor:help}
.ap2-chips3 .ap2-chip3 b{font-size:20px;font-weight:600;line-height:1.05;letter-spacing:-.01em}
.ap2-chips3 .ap2-chip3 span{font-size:12px;font-weight:600;color:var(--muted)}
.ap2-chips3 .ap2-chip3 small{font-size:12px;color:var(--muted)}
.ap2-chips3 .ap2-chip3:hover{border-color:var(--ink)}
/* the tooltip is Leaflet's, so it is styled through its own wrapper class */
/* WHITE-SPACE: NOWRAP IS LEAFLET'S OWN DEFAULT and it was never overridden -- which is why the
   long Census line ran straight out of the white box instead of wrapping inside it (his screenshot,
   2026-09-22: "the tooltip is a little damaged"). max-width could not bite while nowrap held. The
   wrapper is the element Leaflet sizes, so the width belongs here and not on .ap2-tip. */
.leaflet-tooltip.ap2-tipwrap{background:var(--ap-bay);color:var(--ink);border:1px solid var(--ap-rule-2);
  border-radius:var(--ap-r2);box-shadow:0 10px 30px rgba(0,0,0,.34);padding:13px 15px;font-family:inherit;
  white-space:normal;width:340px;max-width:min(340px,86vw);opacity:1}
.leaflet-tooltip.ap2-tipwrap:before{display:none}
/* sized for a projector, not a laptop: this is the one page that gets presented */
.ap2-tip{font-size:14px;line-height:1.5}
.ap2-tip b{font-size:16px;color:var(--ink)}
.ap2-tip .t{font-family:var(--ap-mono);font-size:12px;color:var(--ap-live);margin:2px 0 7px}
.ap2-tip .b{margin-top:7px;padding-top:7px;border-top:1px solid var(--ap-rule);color:var(--ink);font-weight:600}
.ap2-tip .c{color:var(--muted)}
.ap2-tip .w{margin-top:6px;color:var(--ap-neg-ink);font-weight:600}
.ap2-tip small{display:block;color:var(--muted);font-weight:400;font-size:12px;line-height:1.4}
.ap2-tip .big{font-size:20px;font-weight:600;color:var(--ink);font-variant-numeric:tabular-nums}
/* a fact grid, so a dozen numbers read as a table and not as a paragraph */
.ap2-tip .grid{display:grid;grid-template-columns:1fr auto;gap:3px 12px;margin-top:8px;
  padding-top:8px;border-top:1px solid var(--ap-rule);font-size:13px}
.ap2-tip .grid i{font-style:normal;color:var(--muted)}
.ap2-tip .grid u{text-decoration:none;text-align:right;font-weight:600;font-variant-numeric:tabular-nums}
.ap2-tip .hd{font-family:var(--ap-mono);font-size:12px;
  color:var(--faint);margin:10px 0 1px}

/* ═══════════════════════════════════════════════════════════════════════════════
   SEASONAL PLANNING — COMMAND SURFACE (visual layer, 2026-09-20)
   Appended after the ap2- block above. Nothing above is removed.

   THREE CONTEXTS, ONE SHEET. RSC.printView re-uses this stylesheet verbatim
   (area-plan.js:1177 passes pageCss:"ap-style") into a document whose tokens sit on
   :root and whose <body> has NO rs-app and NO light class (rs-components.js:904,:984).
   So the contract is:
     · a rule that restyles a KIT component (.panel .rs-table .rs-tab .rs-btn .rs-num
       .rs-seg .rs-pill) carries body.rs-app  -> screen only, paper keeps printView's
       own paper design for those components;
     · a rule on an ap2- class stays unprefixed -> it reaches screen AND paper, which
       is what the existing block already does;
     · body.rs-app.light  -> never matches on paper.

   NO GRADIENTS. His standing brief: solid filled, not partially; no gradients, no
   radial glows. Every fill here is a flat token, and since ZTZ-80 there is no CSS gradient
   at all: the "no lead yet" hatch in the map key is an inline SVG.

   INVARIANTS RESTATED SO A PASTE CANNOT LOSE THEM:
     · .ap2-tabs stays sticky top:-16px / z-index:28, and its box is EXACTLY
       54px (a fixed height since ZTZ-80), because three tables pin their header at
       top:54px (.ap2-below-tabs) and the jump row sits at top:38px under it.
     · NO display property on .ap2-pane - any display rule of ours defeats the bare
       [hidden] attribute.
     · .ap2-assume .ap2-dials keeps margin-top:0 / padding-top:0 / border-top:0.
     · .ap2-sech keeps scroll-margin-top:72px - 16 goto buttons land on it.
     · NEVER put white-space in the same rule as overflow-wrap:anywhere - it makes
       the wrap inert and the hero labels overprint.
     · NO overflow:hidden on a panel, a pane or .ap2-d - it re-anchors every sticky
       header and clips RSC.localSelect popovers.
   ═══════════════════════════════════════════════════════════════════════════════ */

/* ---------- 1 · TOKENS ------------------------------------------------------
   On the four roots this page owns. NOT on body.rs-app: a page that writes custom
   properties onto the shared shell node leaks them into the next report the reader
   opens (portal-design-system.md records cl-analysis.js doing exactly that). */
.ap2-tabs,.ap2-pane,.ap2-assume{
  --ap-mono:"Cascadia Mono","Segoe UI Mono","SF Mono",Consolas,ui-monospace,monospace;
  --ap-r1:10px; --ap-r2:7px; --ap-r3:4px;
  --ap-rule:var(--line); --ap-rule-2:var(--line-2);
  --ap-bay:var(--panel); --ap-sub:var(--panel-2);
  --ap-live:var(--brand);                 /* accent: live / typed / the outcome */
  --ap-fill:var(--brand);                 /* a lime FILL, always with --brand-ink */
  --ap-live-soft:color-mix(in srgb,var(--brand) 11%,transparent);
  --ap-wash:12%;
  --ap-tick:color-mix(in srgb,var(--ink) 12%,transparent);
  --ap-lip:color-mix(in srgb,var(--ink) 7%,transparent);
  /* INK-ON-WHITE IS THE DEFAULT, DARK STATES ITSELF (2026-09-20 review). These were gated on
     body.rs-app.light , which NEVER matches in the print document -- rs-components.js builds a
     page with no rs-app and no light class -- so the deck he presents from printed the dark-theme
     semantic inks on white paper. Light and paper want the same thing, so they are the base. */
  --ap-sink:inset 0 1px 2px rgba(16,32,48,.10);
  --ap-live:var(--brand-d);               /* --brand is 2.66:1 on white - invisible as a hairline */
  --ap-fill:var(--brand-d);               /* #fff on --brand is 2.93:1; on --brand-d it is 4.78:1 */
  --ap-live-soft:color-mix(in srgb,var(--brand) 15%,transparent);
  --ap-wash:8%;                           /* a white substrate needs less tint to hold 4.5:1 */
  --ap-lip:transparent;                   /* a dark inner lip on a white card reads as a shadow */
  --ap-pos-ink:color-mix(in srgb,var(--pos) 80%,var(--ink));
  --ap-warn-ink:color-mix(in srgb,var(--warn) 76%,var(--ink));   /* 82% cleared 4.5:1 on --panel only */
  --ap-neg-ink:color-mix(in srgb,var(--neg) 80%,var(--ink));
  /* THE RULER IS GONE (2026-09-20 review): a per-track graduation cannot be seen under a solid
     fill, and its pitch differed on every row, so it read as texture rather than a scale. Every
     bar already has its number spelled out beside it. Kept as a token so nothing downstream breaks. */
  --ap-ruler:none;
  --ap-t:.13s; --ap-ease:cubic-bezier(.2,.7,.3,1);
}
/* DARK is the variant now. :not(.light) so it cannot reach paper either. */
body.rs-app:not(.light) .ap2-tabs,body.rs-app:not(.light) .ap2-pane,
body.rs-app:not(.light) .ap2-assume{
  --ap-live:var(--brand); --ap-fill:var(--brand);
  --ap-live-soft:color-mix(in srgb,var(--brand) 11%,transparent);
  --ap-wash:12%;
  --ap-lip:color-mix(in srgb,var(--ink) 7%,transparent);
  --ap-sink:inset 0 2px 3px rgba(0,0,0,.45);
  --ap-pos-ink:var(--pos); --ap-warn-ink:var(--warn); --ap-neg-ink:var(--neg);
}

/* ---------- 2 · THE READOUT REGISTER ----------------------------------------
   Monospace where a number is a READING and where chrome is machine chrome.
   DELIBERATELY NOT on .rs-table td.num (120 cells, area-plan.js:700-708): mono digits
   run 5-8% wider than Inter's tnum and dark_plan/w1707_00.png shows the 14-column
   crews table already at full width at 1707px. Prose, table headers and .ap2-d .dh b
   ("23 foremen" is a phrase, not a readout) stay Inter. */
.ap2-assume .rs-num,.ap2-pane .rs-num,
.ap2-tt .n,.ap2-pager,.ap2-stamps,.ap2-q .qn,
.ap2-band .k,.ap2-eyebrow{   /* .ap2-d .dq and .ap2-dial .l left OUT: a sentence is not a readout */
  font-family:var(--ap-mono);font-variant-numeric:tabular-nums;
  font-feature-settings:"tnum" 1,"zero" 1}
/* THE TYPE SCALE (ZTZ-80): 12 / 13 / 14 / 16 / 20 / 28px, weights 400 / 600, sentence-case labels.
   Only the Leaflet map's own labels, the SVG chart text and the paper map (#apPrintRoot, pt) keep
   their sizes. */
.ap2-dt th{font-size:12px;color:var(--muted);padding:4px 4px;
  border-bottom:1px solid var(--ap-rule-2)}

.ap2-dial .l{font-size:12px;color:var(--muted);margin-bottom:6px}
.ap2-eyebrow{font-size:12px;color:var(--muted);margin-bottom:4px}
.ap2-next td small{font-size:12px}
/* --faint stops being a text colour on this page: 3.30:1 on --panel in dark,
   2.97:1 on white in light. Seventeen rules, all of them. */
.ap2-dial .m,.ap2-dem .n small,.ap2-leak .n small,.ap2-tie,.ap2-small,
.ap2-dim,.ap2-stamps,.ap2-pager,.ap2-tt .n,.ap2-next td small,.ap2-card .foot,
.ap2-dt th,details.ap2-ref>summary small,
.ap2-note,.ap2-say,.ap2-pane>.ap2-lede{color:var(--muted)}
.ap2-note,.ap2-say,.ap2-pane>.ap2-lede{text-wrap:pretty}

/* ---------- 3 · THE TAB RAIL ------------------------------------------------
   GEOMETRY IS FROZEN AT 54px (height on .ap2-tabs above): .ap2-below-tabs th{top:54px} and the
   jump row's top:38px both assume it. Since ZTZ-80 the rail holds the kit's underline tabs
   (.rs-utabs, ~38px) bottom-aligned in that box, and the Download menu lives in the page head. */
.ap2-tabs:not(:has(.rs-utab)){display:none}   /* printView removes #apTabs and every button
                                                (rs-components.js:852) but keeps this div -
                                                an empty strip would print */

/* ---------- 4 · THE CONSOLE (assumptions + dials) --------------------------- */
.ap2-assume{position:relative;display:flex;align-items:flex-start;gap:20px;flex-wrap:wrap;
  background:var(--ap-sub);border:1px solid var(--ap-rule);border-radius:var(--ap-r1);
  padding:13px 16px;margin:0 0 14px}
.ap2-assume>.h{flex:1 1 210px;min-width:180px;font-size:12px;color:var(--muted);line-height:1.55}
.ap2-assume .ap2-dials{display:flex;flex-wrap:wrap;gap:0;margin-top:0;padding-top:0;border-top:0}
.ap2-assume .ap2-dial{margin:0;padding:0 22px}
.ap2-assume .ap2-dial:first-child{padding-left:0}
.ap2-assume .ap2-dial+.ap2-dial{border-left:1px solid var(--ap-rule)}
@media (max-width:1180px){                   /* a wrapped dial must not start a line with a divider */
  .ap2-assume .ap2-dial+.ap2-dial{border-left:0}
  .ap2-assume .ap2-dial{padding:0 20px 0 0}}
.ap2-dial .m{font-size:12px;margin-top:6px;max-width:260px;line-height:1.5}
/* INPUTS SINK, RESULTS RISE. The z-axis says what a number IS before a word is read:
   a hole you typed into, or a face the data computed. Panels and cards are the raised
   bay; every .rs-num on the page is a recess in it. */
body.rs-app .ap2-assume .rs-num,body.rs-app .ap2-pane .rs-num{
  background:var(--bg);color:var(--ink);border:1px solid var(--ap-rule-2);
  border-radius:var(--ap-r2);box-shadow:var(--ap-sink);
  font-family:var(--ap-mono);font-size:14px;font-weight:600;padding:7px 11px;
  transition:border-color var(--ap-t) var(--ap-ease),box-shadow var(--ap-t) var(--ap-ease)}
body.rs-app .ap2-pane .rs-num{font-size:13px;padding:6px 9px}
body.rs-app .ap2-assume .rs-num:hover,body.rs-app .ap2-pane .rs-num:hover{border-color:var(--ap-live)}
body.rs-app .ap2-assume .rs-num:focus,body.rs-app .ap2-pane .rs-num:focus{
  border-color:var(--ap-live);box-shadow:var(--ap-sink),0 0 0 3px var(--brand-glow)}
/* ---------- 5 · CHANNEL HEADS ----------------------------------------------
   THREE OF THE FOUR .ap2-band INSTANCES CARRY INLINE border-top:0;padding-top:0
   (area-plan.js:1626, :1841, :2088) and inline beats any stylesheet rule. So the marker
   is a FLEX ITEM, which inline style cannot reach. Never a border, never a :not([style]). */
.ap2-band{align-items:baseline;gap:0 14px;margin:26px 0 12px;padding-top:15px;
  border-top:1px solid var(--ap-rule)}
.ap2-band .k{font-size:12px;font-weight:600;
  color:var(--muted)}                        /* was var(--brand) at :118 - 2.66:1 in light */
.ap2-band h2{margin:0;font-size:16px;font-weight:600;letter-spacing:-.35px;color:var(--ink)}
.ap2-band .clock{margin-left:auto;font-size:12px;color:var(--muted);font-weight:600}
/* the section header as a channel: title - rule out to the content edge */
.ap2-sech{display:flex;align-items:center;gap:11px;font-size:16px;font-weight:600;
  letter-spacing:-.2px;color:var(--ink);margin:26px 0 8px;scroll-margin-top:72px}
.ap2-sech:first-child{margin-top:0}
.ap2-sech::after{content:"";flex:1 1 auto;height:1px;background:var(--ap-rule)}

/* ---------- 6 · THE DECISION BAYS ------------------------------------------
   The identical border-top:3px solid var(--brand) came off all three cards (:93) - three
   identical accents say nothing. .dq becomes a full-bleed recessed channel head with one
   lime tick (gone since ZTZ-80: no decoration). .dq is the card's label.
   The .dq negative margins are TIED to .ap2-d's padding: move one, move both. */
.ap2-dec{gap:14px;margin-top:12px}
.ap2-d{background:var(--ap-bay);border:1px solid var(--ap-rule);
  border-top:1px solid var(--ap-rule);border-radius:var(--ap-r1);padding:14px 16px}
.ap2-d .dq{display:flex;align-items:center;gap:9px;margin:-14px -16px 13px;padding:10px 16px;
  background:var(--ap-sub);border-bottom:1px solid var(--ap-rule);
  border-radius:var(--ap-r1) var(--ap-r1) 0 0;
  font-size:12px;font-weight:600;color:var(--muted)}
.ap2-d .dh{font-size:14px;color:var(--muted);line-height:1.55}
.ap2-d .dh b{font-size:28px;letter-spacing:-.5px;font-variant-numeric:tabular-nums}
.ap2-dt td:first-child{color:var(--ink);font-weight:600}
.ap2-dt td{border-bottom:1px solid color-mix(in srgb,var(--ap-rule) 60%,transparent)}

/* ---------- 7 · PANELS ------------------------------------------------------
   (The hero and the ledger are the kit's KPI rows since ZTZ-80.) body.rs-app IS REQUIRED: the
   kit's body.rs-app .panel is (0,2,1, rs.css:201). These tie body.rs-app.light .panel (0,3,1,
   rs.css:317) at (0,3,1) and win on source order, because injectStyle appends this
   <style> to <head> AFTER the rs.css link (area-plan.js:280). If that ever moves, every
   panel rule here silently loses in the light theme. */
body.rs-app .ap2-pane .panel{
  background:var(--ap-bay);                  /* flattens rs.css:201's hard-coded dark gradient */
  border:1px solid var(--ap-rule);border-radius:var(--ap-r1);box-shadow:none;padding:14px 16px}

body.rs-app .ap2-pane .rs-tablewrap{border-radius:var(--ap-r1);border-color:var(--ap-rule)}
/* DEPTH IS AN EDGE, NOT A GRADIENT - dark only; on white it would just grey every card top */
body.rs-app:not(.light) .ap2-pane .panel,
body.rs-app:not(.light) .ap2-d,body.rs-app:not(.light) .ap2-q,
body.rs-app:not(.light) .ap2-card{box-shadow:inset 0 1px 0 var(--ap-lip)}

/* ---------- 8 · TELEMETRY --------------------------------------------------
   Since ZTZ-80 the status tags (answered / partly / not yet, PASS / FAIL, "G $...") are the kit's
   .rs-pill and the Cities focus row is the kit's .rs-seg: both private .ap2-chip copies are gone. */
/* the question index is STAMPED into the card, not printed on it */
.ap2-q{background:var(--ap-bay);border:1px solid var(--ap-rule);border-radius:var(--ap-r1);padding:13px 15px}
.ap2-q .qh{gap:9px;margin-bottom:8px}
.ap2-q .qn{display:inline-flex;align-items:center;justify-content:center;min-width:22px;height:22px;
  padding:0 6px;font-size:12px;font-weight:600;color:var(--ink);
  background:var(--bg);border:1px solid var(--ap-rule-2);border-radius:var(--ap-r3);
  box-shadow:var(--ap-sink)}
.ap2-q .qa{margin-top:6px;line-height:1.6}
/* semantic small text, all of it on the darkened inks in light */
.ap2-ok{color:var(--ap-pos-ink);font-weight:600;font-size:12px;}
.ap2-hire{color:var(--ap-neg-ink);font-weight:600;font-variant-numeric:tabular-nums}
.ap2-warn{color:var(--ap-warn-ink);font-size:12px;font-weight:600}
.ap2-lost,.ap2-tension,.ap2-tie.bad{color:var(--ap-warn-ink);font-weight:600}
.ap2-yoy{font-weight:600;font-size:12px}
.ap2-yoy.up{color:var(--ap-pos-ink)} .ap2-yoy.dn{color:var(--ap-neg-ink)}

/* ---------- 9 · BARS: SOLID SLUGS IN A GRADUATED CHANNEL --------------------
   His rule: solid filled, not partially. The lead/booked seam is a 1px notch, not a fade.
   THE RULER answers a real defect: in dark_cities/w1707_00.png the distance ladder's
   15.1 / 15.0 / 14.0 / 13.5% render as four bars you cannot tell apart, so the chart adds
   nothing the numbers beside it already say. Bars are relative to the widest (area-plan.js
   :854), so the ticks are tenths OF THE WIDEST BAR - a comparison scale, not an axis.
   One static background-image on ~25 elements. Nothing repaints on scroll.
   box-shadow, not border, for the channel wall: a border would change the track height. */
.ap2-dem .t,.ap2-lad .t,.ap2-leak .t{position:relative;overflow:hidden;
  border-radius:var(--ap-r3);background-color:var(--ap-sub);
  box-shadow:inset 0 0 0 1px var(--ap-rule)}
.ap2-dem .t{height:15px} .ap2-lad .t{height:14px} .ap2-leak .t{height:11px}
.ap2-dem .t .lead{border-radius:2px 0 0 2px;background:color-mix(in srgb,var(--ink) 22%,var(--ap-sub))}
.ap2-dem .t .book{border-radius:2px 0 0 2px;background:var(--ap-fill);
  box-shadow:1px 0 0 var(--ap-sub)}          /* the 1px seam against the lead slug */
.ap2-lad .t i{border-radius:2px 0 0 2px;background:var(--ap-fill)}
.ap2-leak .t i{border-radius:2px 0 0 2px;background:var(--warn)}
.ap2-dem{padding:9px 8px;border-bottom:1px solid var(--ap-rule);border-radius:var(--ap-r3);
  transition:background-color var(--ap-t) var(--ap-ease),box-shadow var(--ap-t) var(--ap-ease)}
.ap2-dem .n{font-weight:600;font-size:14px;color:var(--ink)}
.ap2-dem .n small{font-size:12px;font-weight:600}
.ap2-dem:hover{background:var(--ap-sub)}
.ap2-dem.on{background:var(--ap-live-soft);box-shadow:inset 3px 0 0 var(--ap-live)}
.ap2-lad,.ap2-leak{border-bottom:1px solid var(--ap-rule)}
.ap2-leak .n{font-size:13px;color:var(--ink)}

/* ---------- 10 · THE DENSE TABLES ------------------------------------------
   .rs-table td PADDING IS DELIBERATELY NOT TOUCHED. His 2026-08-24 note ("it is very
   dense" -> room to breathe, VERTICALLY only) bought that 13px; rs.css:583-588 records it.
   Density here comes from type, labels and hairlines, never from taking his air back.

   EVERY STATE BELOW IS WRITTEN TO BEAT rs.css:602 .rs-table tbody tr:hover td, which is
   (0,2,3) and uses the 'background' SHORTHAND - so today it erases the shoulder wash, the
   total, the pool tint and the selected-row tint the moment the mouse crosses the row, and
   would wipe any background-image too. That is a pre-existing defect, fixed here. */
.ap2-pane .rs-table td.ap2-sh{color:var(--muted);
  background:color-mix(in srgb,var(--ap-rule) 40%,transparent);
  box-shadow:inset 1px 0 0 var(--ap-rule-2),inset -1px 0 0 var(--ap-rule-2)}
.ap2-pane .rs-table th.ap2-sh{color:var(--muted);
  background:color-mix(in srgb,var(--ap-rule) 40%,transparent);
  box-shadow:inset 1px 0 0 var(--ap-rule-2),inset -1px 0 0 var(--ap-rule-2),0 1px 0 var(--ap-rule-2)}
.ap2-pane .rs-table tbody tr.ap2-tot td{font-weight:600;color:var(--ink);background:var(--ap-sub);
  border-top:0;box-shadow:inset 0 2px 0 var(--ap-live)}   /* the sum is a LIT EDGE, not a slab */
.ap2-pane .rs-table tbody tr.ap2-pool td{background:var(--ap-live-soft);
  border-top:1px solid var(--ap-rule)}
.ap2-pane .rs-table tbody tr.ap2-pool td:first-child{box-shadow:inset 3px 0 0 var(--ap-live)}
/* A SUMMARY ROW MUST STILL SAY WHICH MONTHS ARE SHOULDERS (2026-09-20 review). tr.ap2-tot td and
   tr.ap2-pool td are (0,3,3) and beat td.ap2-sh at (0,3,1), so the totals row -- the one row where
   mistaking a shoulder for a season month changes the answer -- washed flat. These are (0,3,4). */
.ap2-pane .rs-table tbody tr.ap2-tot td.ap2-sh{
  background:color-mix(in srgb,var(--ap-rule) 40%,var(--ap-sub));
  box-shadow:inset 0 2px 0 var(--ap-live),inset 1px 0 0 var(--ap-rule-2),inset -1px 0 0 var(--ap-rule-2)}
.ap2-pane .rs-table tbody tr.ap2-pool td.ap2-sh{
  background:color-mix(in srgb,var(--ap-rule) 30%,var(--ap-live-soft))}
.ap2-pane .rs-table tbody tr.ap2-row.on td{background:var(--ap-live-soft)}
.ap2-pane .rs-table tbody tr.ap2-row.on td:first-child{box-shadow:inset 3px 0 0 var(--ap-live)}
.ap2-pane .rs-table tbody tr.ap2-sub td{background:var(--ap-sub);color:var(--muted);font-size:12px}
.ap2-pane .rs-table tbody tr.ap2-sub td:first-child{padding-left:26px}
/* A STICKY HEADER'S COLLAPSED BORDER DOES NOT TRAVEL WITH IT. rs.css:579 sets
   border-collapse:collapse, so a th pinned at top:0 or top:54px loses its rule as rows
   scroll under it. A box-shadow is painted by the cell and travels. */
body.rs-app .ap2-pane .rs-table th:not(.ap2-sh){border-bottom:0;box-shadow:0 1px 0 var(--ap-rule-2)}
/* the shoulder header keeps its side rails AND the travelling bottom rule */
body.rs-app .ap2-pane .rs-table th.ap2-sh{border-bottom:0;
  box-shadow:inset 1px 0 0 var(--ap-rule-2),inset -1px 0 0 var(--ap-rule-2),0 1px 0 var(--ap-rule-2)}
.ap2-next td small{display:block;font-weight:600}
.ap2-th{cursor:pointer;user-select:none;white-space:nowrap;transition:color var(--ap-t) var(--ap-ease)}
.ap2-th:hover,.ap2-th.on{color:var(--ap-live)}   /* was var(--brand) at :215 - 2.66:1 in light */
/* the CSV strip becomes the table's own header rail. position:sticky;left:0 MUST STAY -
   it is what keeps the bar in view inside a horizontally scrolling wrap. */
.ap2-tt{position:sticky;left:0;z-index:1;display:flex;align-items:center;gap:10px;
  justify-content:flex-end;margin:0 0 9px;padding-bottom:7px;border-bottom:1px solid var(--ap-rule)}
.ap2-tt .n{flex:1 1 auto;margin-right:0;font-size:12px;font-weight:600}
.ap2-pager{font-size:12px;}

/* ---------- 11 · CARDS, CALLOUT, CONTROLS, REFERENCE ----------------------- */
.ap2-cards,.ap2-grid{gap:14px}
.ap2-card{background:var(--ap-bay);border:1px solid var(--ap-rule);border-radius:var(--ap-r1);
  padding:14px 16px}
.ap2-card .foot{border-top:1px solid var(--ap-rule)}
.ap2-callout{background:var(--ap-live-soft);border:1px solid var(--ap-rule);
  border-left:3px solid var(--ap-live);
  border-radius:var(--ap-r3) var(--ap-r1) var(--ap-r1) var(--ap-r3);padding:14px 16px}
.ap2-in{border-radius:var(--ap-r2);border-color:var(--ap-rule-2)}
.ap2-in:focus{border-color:var(--ap-live)}
details.ap2-ref>summary{border:1px solid var(--ap-rule);border-radius:var(--ap-r1);
  background:var(--ap-sub);font-size:14px;
  transition:border-color var(--ap-t) var(--ap-ease),color var(--ap-t) var(--ap-ease)}
details.ap2-ref>summary:hover{border-color:var(--ap-rule-2)}
details.ap2-ref>summary::before{color:var(--ap-live)}   /* was var(--brand) at :275 */

/* ---------- 12 · FOCUS ------------------------------------------------------
   There are ZERO :focus-visible rules in area-plan.js and ZERO in rs.css. Chips, gotos,
   sort headers and method buttons all ride the UA default today. Element-type selectors,
   so a control added later is covered without editing this list. */
.ap2-pane button:focus-visible,.ap2-pane a:focus-visible,.ap2-pane input:focus-visible,
.ap2-pane summary:focus-visible,.ap2-pane [tabindex]:focus-visible,
.ap2-assume input:focus-visible,.ap2-assume a:focus-visible{outline:2px solid var(--ap-live);outline-offset:2px}

/* ---------- 13 · MOTION -----------------------------------------------------
   TRANSITIONS ONLY, and that is structural, not taste. paint() rewrites host.innerHTML
   (area-plan.js:2058) on every period, seed and focus change; an @keyframes entrance would
   replay on all of them and reproduce the 2026-08-24 flash rs.css cured by moving rsfade
   onto .rs-content (rs.css:166-178). A transition cannot fire on a freshly created node -
   only on a change to a live one, which is exactly a tab click, a hover, a focus. */
@media (prefers-reduced-motion:reduce){
  .ap2-dem,.ap2-th,details.ap2-ref>summary,
  body.rs-app .ap2-assume .rs-num,body.rs-app .ap2-pane .rs-num{transition:none}
}

/* ---------- 14 · DESIGN V2 "CALM FINANCE" (2026-10-06) ----------------------
   The approved standard look, light theme only (body.rs-app.light.v2) -- dark and paper keep
   everything above. Styles only: no box height changes on the sticky rail (still 54px), no
   display rule on .ap2-pane, no overflow on panels. The map's tier fills stay the deliberate
   good -> bad encoding (green, pale green, amber, red); only the chrome around them moves. */
body.rs-app.light.v2 :is(.ap2-tabs,.ap2-pane,.ap2-assume){
  --ap-mono:"IBM Plex Sans",-apple-system,"Segoe UI",Roboto,sans-serif;
  --ap-r1:10px; --ap-r2:8px; --ap-r3:6px;
  --ap-live:var(--brand-d); --ap-fill:var(--brand-d); --ap-live-soft:var(--blue-bg);
  --ap-sink:none;
  --ap-pos-ink:var(--pos); --ap-warn-ink:var(--warn); --ap-neg-ink:var(--neg)}
body.rs-app.light.v2 :is(.ap2-tt .n,.ap2-pager,.ap2-stamps,.ap2-q .qn,
  .ap2-band .k,.ap2-eyebrow,.ap2-assume .rs-num,.ap2-pane .rs-num){font-feature-settings:"tnum" 1}
body.rs-app.light.v2 .ap2-stlbl{font:600 12px/1 "IBM Plex Sans",sans-serif;letter-spacing:.12em;color:#475569;opacity:.75}
body.rs-app.light.v2 #apKwList{font-family:inherit !important}
/* sentence case, readable sizes: every micro-label on the page */
body.rs-app.light.v2 :is(.ap2-gt-h,.ap2-scnbox h4,.ap2-dt th,.ap2-band .k,.ap2-dial .l,.ap2-eyebrow,.ap3-kpi span,.ap3-todo li i,.ap3-bar label,.ap3-yrs th,.ap3-list .cols,
  .ap3-step span,.ap2-growth label,.ap3-nb .dials label,
  .ap3-nb .if,.ap3-nb li i,.ap3-det .sec,.ap2-chips3 .ap2-chip3 span,.ap2-tip .hd,.ap2-tt .n){
  text-transform:none;letter-spacing:0;font-family:inherit;font-size:13px;font-weight:400;color:var(--muted)}
body.rs-app.light.v2 :is(.ap2-gt-h,.ap2-scnbox h4,.ap2-band .k,.ap3-det .sec,.ap2-eyebrow){font-size:13px;font-weight:600}
body.rs-app.light.v2 .ap2-dt th,body.rs-app.light.v2 .ap3-yrs th,body.rs-app.light.v2 .ap3-list .cols{font-weight:600}
body.rs-app.light.v2 .ap3-list .cols small{font-size:12px;font-weight:400;color:var(--faint)}
body.rs-app.light.v2 :is(.ap2-fld small,.ap2-next td small,.ap3-glance .g3 small,.ap3-glance .g3 span,
  .ap3-glance .hint,.ap3-list .r .n small,.ap3-nb .dials small,.ap3-nb li small,
  .ap3-nb .nums small,.ap2-xps small,.ap2-dial .m,.ap2-tie,.ap2-small,.ap3-step small,.ap3-todo li small,
  .ap2-cname b,.ap2-dem .n small,.ap2-chips3 .ap2-chip3 small){font-size:12px}
body.rs-app.light.v2 .ap2-assume{background:var(--panel);border-color:var(--line)}
body.rs-app.light.v2 .ap2-band h2{font-size:16px;font-weight:600;letter-spacing:-.2px}
body.rs-app.light.v2 .ap2-sech{font-size:16px;font-weight:600;letter-spacing:0}
body.rs-app.light.v2 .ap2-d .dq{background:var(--panel);text-transform:none;letter-spacing:0;font-size:14px;font-weight:600;color:var(--ink)}
body.rs-app.light.v2 .ap2-d .dh b{font-weight:600}
body.rs-app.light.v2 .ap2-callout{background:var(--blue-bg);border-color:#DCEFB0;border-left-color:var(--brand)}
/* the Map and Tuji tiles */
body.rs-app.light.v2 .ap3-kpi{border-color:var(--line);border-radius:10px}
body.rs-app.light.v2 .ap3-kpi>b{letter-spacing:-.3px}
body.rs-app.light.v2 :is(.ap3-kpi .d,.ap3-kpi .was i,.ap3-kpi em){font-weight:600}
body.rs-app.light.v2 .ap3-nb .big b{font-weight:600}
body.rs-app.light.v2 :is(.ap3-todo .h b,.ap3-nb .h b,.ap3-det .dh b,.ap3-howcard .ap2-h3,details.ap3-how>summary,
  details.ap2-ref>summary){font-weight:600}
body.rs-app.light.v2 .ap2-q .qn{background:#F1F5F9;border-color:var(--line);color:var(--muted);font-size:12px}
body.rs-app.light.v2 .ap2-q .qq{font-weight:600}
body.rs-app.light.v2 .ap3-list .r:hover{background:var(--panel-2)}
body.rs-app.light.v2 .ap3-list .r.on{background:var(--blue-bg)}
body.rs-app.light.v2 :is(.ap3-step.drv,.ap3-nb.on){border-color:var(--brand-d);box-shadow:0 0 0 1px var(--brand-d)}
body.rs-app.light.v2 :is(.ap2-in,.ap2-growth input,.ap3-nb .dials input){border-radius:8px;border-color:var(--line-2)}
body.rs-app.light.v2 .ap2-assume .rs-num,body.rs-app.light.v2 .ap2-pane .rs-num{background:var(--panel);border-color:var(--line-2);
  border-radius:8px;box-shadow:none;font-weight:600}
body.rs-app.light.v2 .ap2-assume .rs-num:focus,body.rs-app.light.v2 .ap2-pane .rs-num:focus{box-shadow:0 0 0 3px rgba(63,125,32,.14)}
/* tables: the total is a plain #F8FAFC row, no lit edge; selections are the neutral-blue tint */
body.rs-app.light.v2 .ap2-pane .rs-table tbody tr.ap2-tot td{font-weight:600;background:var(--panel-2);box-shadow:inset 0 1px 0 var(--line)}
body.rs-app.light.v2 .ap2-pane .rs-table tbody tr.ap2-tot td.ap2-sh{box-shadow:inset 0 1px 0 var(--line),inset 1px 0 0 var(--line-2),inset -1px 0 0 var(--line-2)}
body.rs-app.light.v2 .ap2-dt td:first-child{font-weight:600}
body.rs-app.light.v2 .ap2-th:hover,body.rs-app.light.v2 .ap2-th.on{color:var(--brand-d)}
/* the map: readable tier key, calm controls, a tier chip whose text always reads on its fill */
body.rs-app.light.v2 .ap2-mapkey{font-size:13px;color:var(--muted);gap:10px 16px}
body.rs-app.light.v2 .ap2-mk b{font-weight:600}
body.rs-app.light.v2 .ap2-sw{width:13px;height:13px;border-radius:3px;border-color:rgba(15,23,42,.18)}
body.rs-app.light.v2 .ap2-sw.cover{border-radius:50%}
body.rs-app.light.v2 .ap2-headline{border-left-color:var(--brand);background:var(--panel)}
body.rs-app.light.v2 .ap2-headline .n{font-weight:600}
body.rs-app.light.v2 :is(.ap3-findres .tchip,.ap3-nb .tchip){font-size:12px;font-weight:600;border-radius:6px;padding:1px 7px}
body.rs-app.light.v2 :is(.ap3-findres,.ap3-nb) .tchip.t2{color:var(--ink)}
body.rs-app.light.v2 .ap3-list .r .tb{border-radius:6px;font-weight:600}
body.rs-app.light.v2 .ap2-flag b{font-weight:600;border-radius:6px;background:#FFFFFF;border-color:#CBD5E1;box-shadow:0 1px 2px rgba(15,23,42,.12)}
body.rs-app.light.v2 .leaflet-control a.ap2-mapbtn{border-radius:8px;box-shadow:0 1px 3px rgba(15,23,42,.18)}
body.rs-app.light.v2 .leaflet-control a.ap2-mapbtn.on{background:#14301F}
body.rs-app.light.v2 .leaflet-tooltip.ap2-tipwrap{border-color:var(--line);border-radius:10px;box-shadow:0 12px 32px rgba(15,23,42,.16)}
body.rs-app.light.v2 .ap2-tip .t{letter-spacing:0;color:var(--brand-d);font-weight:600}
body.rs-app.light.v2 .ap2-tip .big{font-weight:600}
/* the Maryland clock: categorical series from the v2 order, the target a slate dash (amber means warning now) */
body.rs-app.light.v2 .ap2-gt{--gt-t:var(--brand);--gt-c:#94A3B8;--gt-pos:#0F766E;--gt-md:var(--brand-d);--gt-ref:#334155;--gt-lvl:#7C3AED;
  --gt-grid:var(--line);--gt-axis:var(--muted);--gt-band:#F1F5F9}
body.rs-app.light.v2 .ap2-gt-svg text{font-size:12px}
body.rs-app.light.v2 .ap2-gt-leg{font-size:13px}
body.rs-app.light.v2 .ap2-gt-ln{stroke-width:2}
/* ---------- THE TUJI TAB (2026-10-09) -------------------------------------------
   ap-tj- only. It borrows the page's own map and sheet classes (ap2-mapbox, ap2-mapkey, ap2-tip,
   ap3-kpi, ap3-det, the kit .rs-seg) so it reads as the same page; what is new is the grid, the
   "needs attention" groups and the table chrome. Lives inside .ap2-pane, so the --ap- tokens apply. */
.ap-tj-head h2{margin:0 0 4px;font-size:20px;font-weight:600;letter-spacing:-.01em;color:var(--ink)}
.ap-tj-head p{margin:0 0 12px;font-size:13px;line-height:1.55;color:var(--muted);max-width:104ch}
.ap-tj-kpis{grid-template-columns:repeat(auto-fit,minmax(min(100%,150px),1fr))}
.ap-tj-mix span{margin:0 0 6px}
.ap-tj-mix div{display:flex;justify-content:space-between;gap:10px;font-size:14px;line-height:1.55;color:var(--ink)}
.ap-tj-mix div em{font-style:normal;color:var(--muted)}
.ap-tj-mix div b{display:inline;font-size:14px;font-weight:600;letter-spacing:0;line-height:1.55}
.ap-tj-grid{display:grid;grid-template-columns:minmax(0,1fr) 360px;gap:12px;align-items:stretch;margin:0 0 6px}
/* isolation: Leaflet's panes carry z-index 200-700, which would otherwise paint OVER the sticky tab
   bar (z-index 28) as the map scrolls under it -- found in the first render */
.ap-tj-grid .ap2-mapbox{height:min(72vh,780px);min-height:500px;isolation:isolate}
.ap-tj-grid .ap3-det{height:min(72vh,780px);min-height:500px}
.ap-tj-stat{font-size:12px;color:var(--muted)}
.ap-tj-sw-f{background:transparent !important;border:2.5px solid var(--warn);box-shadow:0 0 0 1.5px var(--bg)}
.ap-tj-sw-r{background:transparent !important;border:1.6px dashed var(--ink)}
.ap-tj-flag{margin:10px 0 0;padding:9px 11px;border:1px solid var(--ap-rule);border-radius:var(--ap-r2);background:var(--ap-sub)}
.ap-tj-flag b{display:block;font-size:13px;font-weight:600;color:var(--ap-warn-ink)}
.ap-tj-flag span{display:block;font-size:14px;line-height:1.45;color:var(--ink);margin-top:2px}
.ap-tj-flag small{display:block;font-size:12px;color:var(--muted);margin-top:4px}
.ap-tj-sech{display:flex;align-items:baseline;gap:12px;flex-wrap:wrap;margin:22px 0 10px;padding-top:14px;border-top:1px solid var(--ap-rule)}
.ap-tj-sech h3{margin:0;font-size:16px;font-weight:600;color:var(--ink)}
.ap-tj-sech span{font-size:13px;color:var(--muted)}
.ap-tj-need{border:1px solid var(--ap-rule);border-radius:var(--ap-r1);background:var(--ap-bay)}
.ap-tj-grp{padding:12px 16px;min-width:0}
.ap-tj-grp+.ap-tj-grp{border-top:1px solid var(--ap-rule)}
.ap-tj-grp>.h{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}
.ap-tj-grp>.h .cnt{font-size:20px;font-weight:600;color:var(--ink);font-variant-numeric:tabular-nums;min-width:32px}
.ap-tj-grp>.h b{font-size:16px;font-weight:600;color:var(--ink)}
.ap-tj-grp>.h span:last-child{font-size:13px;color:var(--muted);font-variant-numeric:tabular-nums}
.ap-tj-grp>.act{font-size:13px;color:var(--muted);margin:2px 0 4px 42px}
.ap-tj-grp .lv{margin:10px 0 2px 42px;font-size:12px;font-weight:600;color:var(--muted)}
.ap-tj-grp .rows{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,340px),1fr));gap:0 16px;margin-left:42px}
.ap-tj-grp .none{font-size:13px;color:var(--muted);padding:6px 0 2px 42px}
.ap-tj-grp .ap-tj-more{margin-left:42px}
.ap-tj-row{display:block;width:100%;text-align:left;font:inherit;color:var(--ink);background:none;border:0;border-bottom:1px solid var(--ap-rule);
  padding:8px 4px;cursor:pointer;border-radius:6px}
.ap-tj-row:hover{background:var(--ap-sub)}
.ap-tj-row:focus-visible{outline:2px solid var(--brand-d);outline-offset:-2px}
.ap-tj-row .n{display:block;font-size:14px;font-weight:600}
.ap-tj-row .n small{margin-left:6px;font-size:12px;font-weight:400;color:var(--muted)}
.ap-tj-row .r{display:block;font-size:13px;line-height:1.45;color:var(--ink);margin-top:2px}
@media (max-width:560px){.ap-tj-grp>.act,.ap-tj-grp .lv,.ap-tj-grp .rows,.ap-tj-grp .none,.ap-tj-grp .ap-tj-more{margin-left:0}}
.ap-tj-bar{display:flex;align-items:center;flex-wrap:wrap;gap:8px 10px;margin:0 0 10px}
.ap-tj-bar>.sp{flex:1 1 auto}
.ap-tj-tbl{margin:0 0 6px}
.ap-tj-tbl table{font-size:13px}
.ap-tj-tbl th{white-space:nowrap;padding:0}
.ap-tj-th{font:inherit;font-size:inherit;font-weight:inherit;text-transform:inherit;letter-spacing:inherit;color:inherit;background:none;border:0;
  padding:8px 10px;cursor:pointer;width:100%;text-align:inherit;white-space:nowrap}
.ap-tj-th:hover,.ap-tj-th.on{color:var(--ink)}
.ap-tj-th:focus-visible{outline:2px solid var(--brand-d);outline-offset:-2px}
.ap-tj-tbl tbody tr{cursor:pointer}
.ap-tj-tbl tbody tr:hover td{background:var(--ap-sub)}
.ap-tj-tbl td small{display:block;font-size:12px;color:var(--faint)}
.ap-tj-tchip{display:inline-block;min-width:26px;text-align:center;font-size:12px;font-weight:600;padding:1px 6px;border-radius:6px;color:#fff}
.ap-tj-tchip.t2,.ap-tj-tchip.t3{color:#0F172A}
.ap-tj-fchip{margin:1px 3px 1px 0}
.ap-tj-up{color:var(--ap-pos-ink);font-weight:600}
.ap-tj-dn{color:var(--ap-neg-ink);font-weight:600}
.ap-tj-how{margin:16px 0 0}
.ap-tj-how .panel{line-height:1.7}
.ap-tj-how h4{margin:12px 0 2px;font-size:13px;color:var(--ink)}
.ap-tj-how h4:first-child{margin-top:0}
.ap-tj-how ul{margin:2px 0 0 18px;padding:0}
@media (max-width:1100px){.ap-tj-grid{grid-template-columns:1fr}.ap-tj-grid .ap3-det{height:auto;min-height:0}}
@media (max-width:560px){.ap-tj-grid .ap2-mapbox{min-height:400px;height:62vh}}
    `;
    document.head.appendChild(st);
  }

  const LS_KEY = "ztzAreaPlan.v5";
  // the Target Map (LOCK) never reads or writes Seasonal Planning's settings: it keeps the market only
  const TM_KEY = "ztzTargetMap.v1";
  // HIS TABLE (2026-08-19), kept as a NAMED alternative seed. Rows are SERVICE AREAS, not
  // garages: NY is worked from the NJ base.
  /* MAIN BRANCH FIRST (ZTZ-180, the Season 2027 team plan he approved 27 Nov 2026): wherever states are listed --
     the market switch, the plan's tables, the download -- New Jersey, Pennsylvania, Delaware, New York, Maryland and
     Virginia come first, then the Kolbaia branch (Connecticut, Massachusetts, Rhode Island). */
  const HIS_TABLE = [
    { st: "NJ", cur: 11, add: 2, note: "also covers NY" },
    { st: "PA", cur: 8,  add: 2, note: "" },
    { st: "DE", cur: 3,  add: 3, note: "" },
    { st: "NY", cur: 3,  add: 3, note: "served from NJ" },
    { st: "MD", cur: 0,  add: 0, note: "Tuji + Zip in the aim" },
    { st: "VA", cur: 0,  add: 0, note: "a stated bet — no demand" },
    { st: "CT", cur: 5,  add: 2, note: "" },
    { st: "MA", cur: 0,  add: 0, note: "" },
    // RHODE ISLAND (ZP-21, his post 24 Nov 2026: "why is it gray? it should have its own statistics, and if from
    // Tolland we cant reach it ... make it red at least"). It was in none of the map's data, shapes or markets, so it
    // drew as a blank hole between CT and MA. A service area like MA: no crew of its own, the CT pool works it.
    { st: "RI", cur: 0,  add: 0, note: "served from CT" },
  ];
  const SERVICE_AREAS = HIS_TABLE.map(b => b.st);
  // "the nine states" in the page's sentences, whatever the list holds
  const N_STATES = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"][SERVICE_AREAS.length] || String(SERVICE_AREAS.length);
  const AIM_FALLBACK = { NJ: 10, PA: 8, MD: 3, CT: 4, MA: 2, VA: 1 };
  const DAYS_PER_MONTH_DEFAULT = 30;

  /* THE CAPTURE ARITHMETIC, PURE AND TESTED (2026-09-24 review). The units fix -- a capture point is
     a YEAR of leads per 10,000 movers, and the plan beside it is a May-Aug SEASON -- lived inline in
     scenarioCalc, xpFor and the expansion card, and the only test pinned the Python mirror
     (area_plan.season_leads) that the page never reads: a regression back to year-leads passed all
     45 tests. Every capture figure on the page now goes through these functions, and
     tests/test_area_plan.py runs them under Node.
       seasonLeads  points x movers / 10,000 = a year of leads; x the season's share = the season's
       row          one state's lever: from `now` to `want`, at its own leads per job, with no ad
                    cost when the capture arrives through a listing
       lpj          a state's OWN last-season leads per job once it ran 10+ jobs (Maryland 192 / 23
                    = 8.3, against the company's 5.61), else the plan's, else the company's
       counts       whether a scenario's capture enters the Season total: not when its targets are
                    CEILINGS (the expansion card, and the what-if opened from it) */
  const AP_CAPTURE = (function () {
    const SHARE_FALLBACK = 0.448;   // the critic's all-company Apr-Jul share, used only without the clock
    const seasonLeads = (pts, movers, share) => {
      const year = (+pts || 0) * (+movers || 0) / 10000;
      return { year, season: year * (+share || 0) };
    };
    const share = clk => (clk && +clk.season_share > 0) ? +clk.season_share : SHARE_FALLBACK;
    const lpj = (r, lpjAll) => {
      if (r && r.lpjOwn && r.leadsPerJob) return { lpj: r.leadsPerJobBuilt || r.leadsPerJob, own: true };
      if (r && r.jobsLast >= 10 && r.leadsLast > 0) return { lpj: r.leadsLast / r.jobsLast, own: true };
      return { lpj: (r && r.leadsPerJob) || lpjAll || null, own: false };
    };
    const row = o => {
      const r = { now: o.now, want: o.want, movers: o.movers, lpj: o.lpj, viaListing: !!o.viaListing,
                  cpl: o.viaListing ? 0 : o.cpl };
      if (o.want != null && o.now != null && o.lpj && o.movers && o.want > o.now) {
        const L = seasonLeads(o.want - o.now, o.movers, o.share);
        r.pts = o.want - o.now;
        r.addLeadsYear = L.year;
        r.addLeads = L.season;
        r.addJobs = L.season / o.lpj;
        r.addMkt = r.cpl != null ? L.season * r.cpl : 0;
      }
      return r;
    };
    const counts = (scn, opts) => (opts && opts.capture != null) ? !!opts.capture : !(scn && scn.ceiling);
    return { SHARE_FALLBACK, seasonLeads, share, lpj, row, counts };
  })();

const AREA_PLAN_PAGE = {
  id: "area-plan",
  group: "different",
  title: "Seasonal Planning",
  subtitle: "Hiring first, then marketing, then the base question — the state plan and the " +
            "per-city evidence on one page, seeded from what actually worked last season.",
  datasets: [],

  /* LOCK = { plan: "max" } renders the Target Map (see the registration at the end of this file) */
  render: function (host, LOCK) {
    const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g,
      c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
    const money = v => (v == null || isNaN(v)) ? "—" : RS.money(+v);
    const money2 = v => (v == null || isNaN(v)) ? "—" : "$" + Number(v).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const money0 = v => (v == null || isNaN(v)) ? "—" : "$" + Math.round(v).toLocaleString("en-US");
    const fmtN = v => (v == null || isNaN(v)) ? "—" : Math.round(+v).toLocaleString();
    const pct = v => (v == null || isNaN(v)) ? "—" : (Math.round(+v * 1000) / 10) + "%";
    const n1 = v => (v == null || isNaN(v)) ? "—" : (Math.round(+v * 10) / 10);
    const r1 = v => (v == null || isNaN(v)) ? "—" : (+v).toFixed(1);
    // jobs a foreman-day is the one figure on this page whose meaning is in its SECOND decimal:
    // 1.12 against 1.04 is the Delaware argument; "1.1 against 1.0" is noise.
    const r2 = v => (v == null || isNaN(v)) ? "—" : (+v).toFixed(2);
    const num = v => { const x = parseFloat(v); return isNaN(x) ? 0 : x; };
    /* THE MART STORES A BOOKING RATE ALREADY IN PERCENT (2026-09-20). pct() multiplies by 100, so the
       opportunity rank printed "2380%" and "3590%" - a number nobody could read past. */
    const bookPct = v => (v == null || v === "" || isNaN(parseFloat(v))) ? "—" : r1(parseFloat(v)) + "%";
    const MONTH_NAMES = ["", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep",
                         "Oct", "Nov", "Dec"];
    const ymLabel = ym => MONTH_NAMES[+ym.slice(5, 7)] + " " + ym.slice(0, 4);

    injectStyle();
    /* THE TARGET MAP COUNTS BY PICKUP OR BY DELIVERY (2026-11-10): remembered with the plan and market;
       the switch re-renders the page on the other tier table, so nothing else on it changes */
    const BASIS = !LOCK ? "pickup" : LOCK.basis ? LOCK.basis : (() => {
      try { return (JSON.parse(localStorage.getItem(TM_KEY) || "{}") || {}).basis === "delivery" ? "delivery" : "pickup"; }
      catch (e) { return "pickup"; } })();
    const PAGE_TITLE = LOCK ? "Target Map" : "Seasonal Planning", PAGE_KEY = LOCK ? "target-map" : "area-plan";
    host.innerHTML = RSC.loadingHtml(PAGE_TITLE, "Reading the plan, the model and every city…");

    return Promise.all([
      RS.load("area_plan"),
      ZTZ.api("/api/mart_area_plan_model?limit=1").then(
        j => JSON.parse(((j.rows || [])[0] || {}).payload || "null")).catch(() => null),
      RS.load("area_master").catch(e => ({ __err: e })),
      RS.load("area_whitespace").catch(() => null),
      RS.load("area_county").catch(() => null),
      RS.load("area_master_season").catch(() => null),
      ZTZ.api("/api/mart_postcard_month?limit=20000").then(j => j.rows || []).catch(() => []),
      RS.load(BASIS === "delivery" ? "area_tier_delivery" : "area_tier").catch(() => null),
      RS.load("area_year").catch(() => null),
      RS.load("base_fleet").catch(() => null),
      RS.load("storage_plan").catch(() => null),
      LOCK && !LOCK.headless ? RS.load("lead_route").catch(() => null) : Promise.resolve(null),
    ]).then(([rows, model, cityAll, wsAll, countyRows, cityAllSeason, pcm, tierRows, yearRows, fleetRows, storeRows, routeRows]) => {
      /* a year's results per area: level -> area key -> year -> row */
      const AY = { County: {}, City: {}, Zip: {} };
      (Array.isArray(yearRows) ? yearRows : []).forEach(r => { const L = AY[r.Level]; if (!L || r.Year == null) return;
        (L[r["Area Key"]] = L[r["Area Key"]] || {})[+r.Year] = r; });
      const YEARS = Array.from(new Set((Array.isArray(yearRows) ? yearRows : []).map(r => +r.Year))).filter(y => y > 2000).sort();
      const YEAR_BY = { jobs: ["Jobs", "Jobs"], leads: ["Leads", "Leads"], rev: ["Revenue", "Revenue"], avg: ["Avg Ticket", "Average job"] };
      const PCM = pcm || [];
      /* the four-tier areas, indexed per level by `Area Key` (zip / "ST|City" / "ST|County") */
      /* `let`: the new-base toggles swap in re-tiered copies (nbApplyAreas, below) */
      let AREA = Array.isArray(tierRows) ? tierRows : [];
      let AREA_IX = { County: {}, City: {}, Zip: {} };
      AREA.forEach(a => { if (AREA_IX[a.Level]) AREA_IX[a.Level][a["Area Key"]] = a; });
      // FOUR DISTINCT FAILURES, each named -- the old page blamed the mart for a model outage
      if (!rows || !rows.length) {
        host.innerHTML = RSC.pageHeadHtml({ title: PAGE_TITLE, key: PAGE_KEY }) + '<div class="panel">The state plan mart (mart_area_plan) is empty — run ' +
          '<b>sources=area-plan</b> and reload.</div>'; return;
      }
      if (!model) {
        host.innerHTML = RSC.pageHeadHtml({ title: PAGE_TITLE, key: PAGE_KEY }) + '<div class="panel">The plan model row (mart_area_plan_model) is missing — ' +
          'run <b>sources=area-plan</b> and reload.</div>'; return;
      }
      if (cityAll && cityAll.__err) {
        const msg = String(cityAll.__err && cityAll.__err.message || cityAll.__err || "");
        host.innerHTML = RSC.pageHeadHtml({ title: PAGE_TITLE, key: PAGE_KEY }) + '<div class="panel">' + (/403|permitted|forbidden/i.test(msg)
          ? 'Your access covers the old Area Master only. This page also carries the crew, ' +
            'truck and marketing plan — ask Tornike to grant <b>Seasonal Planning</b>.'
          : 'The per-city master (mart_area_master) could not be read: ' + esc(msg)) + '</div>';
        return;
      }
      const CITYYTD = cityAll || [];
      const COUNTY = (countyRows && !countyRows.__err) ? countyRows : [];
      /* CAPTURE IS A TRAILING YEAR (his call 2026-09-23). Leads per 10,000 movers used this
         year's leads over a whole year of movers, so it read low -- Pennsylvania 36.9 in September
         against ~46-48 on a full year. Every capture on the page (the survey card, the map, the
         flags, the what-if dial, the decided expansion) now reads `Leads 12m` through these
         helpers, so they cannot disagree. Until the county mart is rebuilt with that column they
         fall back to the year-to-date count and SAY so ("this year to date"), never mislabelled.
         `Leads` itself stays year-to-date: the tier, the budget share and "leads this year" use it. */
      const HAS_L12 = COUNTY.some(c => c["Leads 12m"] != null);
      const lead12 = c => num(HAS_L12 ? c["Leads 12m"] : c.Leads);
      const CAP_WIN = HAS_L12 ? "the last 12 months" : "this year to date";
      const CAP_WIN_SHORT = HAS_L12 ? "last 12 months" : "this year";
      /* capture per state off the county rows: {st: {leads, movers, cap}} -- the live numbers the
         page copy quotes instead of the "66 at home, 6 in Maryland, 0.6 in Virginia" it once hardcoded */
      const CAP_ST = (() => { const o = {};
        COUNTY.forEach(c => { if (!SERVICE_AREAS.includes(c.State)) return;
          const mv = num(c["Movers Per Year"]); if (!mv) return;
          const g = o[c.State] = o[c.State] || { st: c.State, leads: 0, movers: 0 };
          g.leads += lead12(c); g.movers += mv; });
        Object.values(o).forEach(g => { g.cap = g.movers ? 10000 * g.leads / g.movers : null; });
        return o; })();
      const capOfSt = st => (CAP_ST[st] && CAP_ST[st].cap != null) ? CAP_ST[st].cap : null;
      /* ONE DEFINITION, EVERY SENTENCE (2026-09-23 review): the dial, xpFor, the headline, the map
         and the flags each summed `Leads 12m` their own way -- some over every county in the state,
         some only where the survey has movers -- so a county with leads but no ACS match made the
         expansion card say "at or under today's X" beside "demand is proven at Y". All of them now
         read CAP_ST, which counts a county's leads only where it also counts its movers. */
      const capAll = sts => { let l = 0, m = 0;
        (sts || Object.keys(CAP_ST)).forEach(st => { const g = CAP_ST[st]; if (g) { l += g.leads; m += g.movers; } });
        return { leads: l, movers: m, cap: m ? 10000 * l / m : null }; };
      const CAP_HOME = Object.keys(CAP_ST).sort((a, b) => CAP_ST[b].leads - CAP_ST[a].leads)[0] || null;
      const ST_NAME = { NJ: "New Jersey", PA: "Pennsylvania", NY: "New York", DE: "Delaware", CT: "Connecticut",
                        MA: "Massachusetts", MD: "Maryland", VA: "Virginia", RI: "Rhode Island", NH: "New Hampshire" };
      /* "66.1 leads per 10,000 movers at home in New Jersey, 6.1 in Maryland and 0.6 in Virginia" -- live */
      const capSay = (others) => {
        if (!CAP_HOME || capOfSt(CAP_HOME) == null) return "";
        const rest = (others || ["MD", "VA"]).filter(st => st !== CAP_HOME && capOfSt(st) != null)
          .map(st => r1(capOfSt(st)) + " in " + (ST_NAME[st] || st));
        return r1(capOfSt(CAP_HOME)) + " leads per 10,000 movers at home in " + (ST_NAME[CAP_HOME] || CAP_HOME) +
          (rest.length ? ", " + (rest.length > 1 ? rest.slice(0, -1).join(", ") + " and " + rest[rest.length - 1] : rest[0]) : "") +
          " (" + CAP_WIN + ")";
      };
      /* LEADS WITH NO ADDRESS (2026-09-24). When a lead is created without an address Moveboard fills
         in our own office ('Tinton fall, NJ, 07753'), and fct_moveboard now leaves those leads out of
         every county: 568 in the last 12 months, all New Jersey. So Monmouth's leads, booking rate,
         capture and budget share drop them (Leads 12m 1,509 -> 910, capture 272.9 -> 164.6, share of
         the NJ budget 20.4% -> 13.1%), and so does home capture (86.1 -> 79.4); the state plan still
         counts them in New Jersey. The page says so where those figures are read. `State No Address
         Leads 12m` is a STATE figure repeated on each of the state's county rows: read it once per
         state, never sum it down the column. Before the county mart is rebuilt it is absent and the
         note stays silent. */
      const NOADDR_ST = (() => { const o = {};
        COUNTY.forEach(c => { if (!(c.State in o) && c["State No Address Leads 12m"] != null) o[c.State] = num(c["State No Address Leads 12m"]); });
        return o; })();
      const noAddrSay = () => {
        const sts = Object.keys(NOADDR_ST).filter(st => NOADDR_ST[st] > 0).sort((a, b) => NOADDR_ST[b] - NOADDR_ST[a]);
        if (!sts.length) return "";
        const n = sts.reduce((a, st) => a + NOADDR_ST[st], 0);
        const where = sts.length > 1 ? " (" + sts.map(st => fmtN(NOADDR_ST[st]) + " in " + (ST_NAME[st] || st)).join(", ") + ")" : "";
        const whose = sts.length > 1 ? "each state’s" : (ST_NAME[sts[0]] || sts[0]) + "’s";
        return "<b>" + fmtN(n) + " leads</b>" + where + " in the last 12 months came with no address — Moveboard fills in our own office — " +
          "so they are in no county: no county’s leads, capture or budget share count them, and " + whose +
          " capture leaves them out. The state plan still counts them.";
      };
      /* the same fact in a clause, for the places that already carry the sentence above nearby */
      const noAddrShort = () => {
        const n = Object.values(NOADDR_ST).reduce((a, v) => a + (v > 0 ? v : 0), 0);
        return n ? fmtN(n) + " leads with no address (Moveboard fills in our office) are in no county, so no capture here counts them" : "";
      };
      /* LONG ISLAND SOUND IS A BARRIER (2026-09-24): the rule of the county, city and white-space
         marts and of area_plan.py (_across_sound). No bridge or tunnel crosses the Sound, so a
         Connecticut base never reaches Nassau or Suffolk and a yard on either shore never reaches
         the other. The model tags its jobs, white-space zips and bases with their shore ('CT' / 'LI' /
         ''); a county row is tagged here. Without it the CT base's hover counted Suffolk's leads as
         within 35 miles while Suffolk's own row on the map said 50.9 miles to Brooklyn. */
      const sideOf = (st, county) => st === "CT" ? "CT"
        : (st === "NY" && (county === "Nassau" || county === "Suffolk")) ? "LI" : "";
      const acrossSound = (a, b) => (a === "CT" && b === "LI") || (a === "LI" && b === "CT");
      /* THE CAPTURE CLOCK (2026-09-24), from model.capture_clock (area_plan.build_capture_clock).
         `level` is Zip to Zip's latest three COMPLETE months, seasonally adjusted, per 10,000 movers
         a year -- his 16 Sep "focus only on ZIP". The 12-month figure above (CAP_ST) stays the
         page's dial and stays all-company, so the card says what the gap between them is: Tuji's
         leads (about 1.5 in Maryland) and the months before the Elkridge listing still in the window.
         No line is fitted and nothing is projected: a one-time jump read as a trend would have
         printed "Maryland reaches 15 in Jul 2027", which nothing measured. */
      const CLK = (model.capture_clock && model.capture_clock.states) ? model.capture_clock : null;
      const clkOf = st => (CLK && CLK.states[st]) || null;
      const runOf = st => { const c = clkOf(st); return c && c.level != null ? +c.level : null; };
      /* THE UNITS FIX (2026-09-24). A capture point is a YEAR of leads per 10,000 movers; the plan
         beside it is a May-Aug SEASON. The season's share is the Apr-Jul lead months' share of a
         year (the 1-month lead->move lag), from the same seasonal index as the clock: 45.1% on
         2023-2025, and falling about 3 points a year (47.7 / 45.4 / 42.1). Mirrors
         area_plan.season_leads(); the arithmetic itself is AP_CAPTURE's (tested under Node).
         0.448 (the critic's all-company figure) only if the clock is missing. */
      const SEASON_SHARE = AP_CAPTURE.share(CLK);
      const SHARE_BY_YEAR = (CLK && CLK.season_share_by_year) || {};
      const shareSay = () => {
        const ys = Object.keys(SHARE_BY_YEAR).sort();
        return Math.round(SEASON_SHARE * 1000) / 10 + "% of a year’s leads arrive in the Apr–Jul months that feed a May–Aug season" +
          (ys.length > 1 ? " (" + ys.map(y => y + " " + Math.round(SHARE_BY_YEAR[y] * 1000) / 10 + "%").join(", ") +
            (SHARE_BY_YEAR[ys[ys.length - 1]] < SHARE_BY_YEAR[ys[0]] ? " — falling about " +
              r1(100 * (SHARE_BY_YEAR[ys[0]] - SHARE_BY_YEAR[ys[ys.length - 1]]) / (ys.length - 1)) + " points a year" : "") + ")"
            : CLK ? "" : " (a fallback: the capture clock is missing from the model)");
      };
      /* the decided expansion's copy carries "{cap:PA}" / "{run:PA}" placeholders, filled here from the same rows */
      const fillCap = s => String(s || "").replace(/\{cap:([A-Z]{2})\}/g, (m, st) => capOfSt(st) != null ? r1(capOfSt(st)) : "—")
        .replace(/\{run:([A-Z]{2})\}/g, (m, st) => runOf(st) != null ? r1(runOf(st)) : "—");
      /* a step's `run` sentence (2026-09-24 review): kept out of `why`, which the page on main also
         reads, and printed only when the clock has every figure it names -- never a bare "—" */
      const runSay = s2 => { const t = String((s2 && s2.run) || ""); const sts = t.match(/\{run:([A-Z]{2})\}/g) || [];
        return t && sts.every(m => runOf(m.slice(5, 7)) != null) ? fillCap(t) : ""; };
      const CITYSEASON = (cityAllSeason && !cityAllSeason.__err) ? cityAllSeason : [];
      let CITYALL = CITYYTD;
      const WSALL = wsAll || [];
      // "Leads No Jobs" is the honest name of the old Untapped flag (the city sent leads, nothing booked)
      const lnj = r => num(r["Leads No Jobs"] != null ? r["Leads No Jobs"] : r.Untapped);
      const sgnPct = v => (v >= 0 ? "+" : "") + (+v).toFixed(1) + "%";

      const MS = model.monthly_states || {};
      const CAPM = model.capacity || {};
      const SALES = model.sales || {};
      const MKT = model.marketing || {};
      const SEASON = model.season || {};
      const SEED = model.base_seed || {};
      const OVR = model.overrides || {};
      const allYms = Object.keys(MS).sort();
      const lastSettled = allYms[allYms.length - 1];
      const DAYS_PER_MONTH = num(OVR.days_per_month) || DAYS_PER_MONTH_DEFAULT;

      /* ------- the seeds: measured (his call), his table, the aim ------------------------ */
      // which states get a row: the service areas, plus any state the measured seed
      // puts 3+ foremen in (so a real new market appears without anyone editing code)
      const seedStates = SERVICE_AREAS.slice();
      Object.entries(SEED).forEach(([st, d]) => {
        if (!seedStates.includes(st) && num((d || {})._all) >= 3) seedStates.push(st);
      });
      // companies that share a state -- a company sub-row appears only where both operate
      const companiesOf = st => Object.keys(SEED[st] || {}).filter(c => c !== "_all").sort();
      const measuredSeed = () => Object.fromEntries(seedStates.map(st => {
        const d = SEED[st] || {};
        const byCo = {};
        companiesOf(st).forEach(c => { byCo[c] = { cur: num(d[c]), add: 0 }; });
        return [st, { cur: num(d._all), add: 0, byCo }];
      }));
      const hisSeed = () => Object.fromEntries(seedStates.map(st => {
        const b = HIS_TABLE.find(x => x.st === st) || { cur: 0, add: 0 };
        return [st, { cur: b.cur, add: b.add, byCo: {} }];
      }));
      const aimSeed = () => {
        const aim = model.crew_aim || AIM_FALLBACK;
        return Object.fromEntries(seedStates.map(st => [st, { cur: num(aim[st]) || 0, add: 0, byCo: {} }]));
      };
      // THE PLANNING VARIABLES WIN. Whatever the seed, a cell the Variables page has set is
      // the cell -- that is what "let me change those stuff from a separate page" means.
      const applyOverrides = bases => {
        const ob = OVR.bases || {};
        Object.entries(ob).forEach(([st, d]) => {
          if (!bases[st]) bases[st] = { cur: 0, add: 0, byCo: {} };
          if (d && typeof d === "object") {
            if (d.cur != null) bases[st].cur = num(d.cur);
            if (d.add != null) bases[st].add = num(d.add);
            Object.entries(d.byCo || {}).forEach(([c, v]) => {
              bases[st].byCo[c] = { cur: num((v || {}).cur), add: num((v || {}).add) };
            });
          }
        });
        return bases;
      };

      const saved = (() => {
        try { return JSON.parse(localStorage.getItem(LOCK ? TM_KEY : LS_KEY) || "{}"); }
        catch (e) { return {}; }
      })();
      // DEFAULT PERIOD = NEXT SEASON'S MONTHS, seen through LAST season's same months (his
      // answer). The model says which months those are; if it cannot, last September.
      const seasonLast = SEASON.last && SEASON.last[0] ? SEASON.last : null;
      // #page=area-plan&tab=cities — read once at boot; the shell's own router stops at the & (index.html:1436)
      let bootTab = LOCK ? null : (location.hash.match(/tab=([\w-]+)/) || [])[1] || null;
      const inputs = Object.assign({
        from: seasonLast ? seasonLast[0] : "2025-09",
        to: seasonLast ? seasonLast[1] : "2025-09",
        seed: "measured",            // "measured" | "his" | "aim" | "custom"
        bases: applyOverrides(measuredSeed()),
        utilization: null, leadsPerRep: null, dollarsPerLead: null,
        tab: "map",                  // which pane is open (additive key: never bump LS_KEY for it)
        method: null,                // forecast method: growth | avg3 | flat (null = the model's)
        focus: "",                   // the state focus; "" = all
        city: { minLeads: 20, view: "all", q: "", sort: "Revenue", desc: true, page: 0, pageSize: 30 },
        scn: null, scnSaved: null,   // the What-if pane (additive keys: never bump LS_KEY for them)
        mapSts: [],                  // the market: several states at once (ZTZ-161); empty = the whole market
        listTiers: [],               // the ranked list's tier filter, several at once; empty = all
        // trucks & storage per base (2026-10-07; additive keys): null = the measured figure
        trkOwnYear: null, trkRentDay: null, storeCF: 2000, storeSet: {},
        // his "be more realistic" (2026-10-07): a rental is a trip, owning is worth something
        trkTrip: 120, trkBenefit: 3000, trkMonthly: null,
      }, saved);
      /* THE WHAT-IF'S OWN STATE. Every lever starts at "change nothing", so the pane opens showing
         the plan as it stands and every number he then sees is something he moved himself. */
      // `listing` (2026-09-24, additive): states whose capture arrives through a Business Profile, so no ad cost
      // `ceiling` (2026-09-24 review, additive): the typed targets are ceilings -- priced, but kept out
      // of the Season total, exactly as on the expansion card. Both show as controls on the pane.
      const SCN0 = { zip: "", picks: [], listing: [], ceiling: false, maturity: 0, capture: {}, budgetPct: 0, elast: 0, surgeDays: 0,
                     surgeCrews: 0, crews: 0, park: 800 };
      inputs.scn = Object.assign({}, SCN0, inputs.scn || {});
      inputs.scn.capture = Object.assign({}, (inputs.scn || {}).capture || {});
      inputs.scn.picks = Array.isArray(inputs.scn.picks) ? inputs.scn.picks : [];
      inputs.scn.listing = Array.isArray(inputs.scn.listing) ? inputs.scn.listing : [];
      /* ZIP CODES AND TIERS, NOTHING ELSE (ZTZ-161, his words 24 Nov 2026: "dont have results selector at all -
         TIERS is fine. only zip codes is also something that needs to be pre-selected and other options sohuld be
         removed fully"). The map's level, colour and year are fixed here, whatever an older visit saved: zip
         codes, the tiers, the last twelve months. The County and City rows still feed the search, the to-do
         cards and the print frame; they are never drawn. */
      Object.assign(inputs, { mapLevel: "Zip", mapColor: "tier", mapYear: 0 });
      ["mapYearBy", "mapSt"].forEach(k => {
        /* MARKET IS A MULTI-SELECT (ZTZ-161: "market should be multi selects"); a saved single state carries over */
        if (k === "mapSt" && typeof inputs.mapSt === "string" && inputs.mapSt && !(saved.mapSts || []).length) inputs.mapSts = [inputs.mapSt];
        delete inputs[k]; });
      inputs.mapSts = (Array.isArray(inputs.mapSts) ? inputs.mapSts : []).filter((s, i, a) => SERVICE_AREAS.indexOf(s) >= 0 && a.indexOf(s) === i)
        .sort((a, b) => SERVICE_AREAS.indexOf(a) - SERVICE_AREAS.indexOf(b));
      if (inputs.mapSts.length === SERVICE_AREAS.length) inputs.mapSts = [];        // every state ticked = the whole market
      if (LOCK) Object.assign(inputs, { tab: "map", listTiers: [], focus: "" });
      const yearNow = new Date().getFullYear();
      /* an area's years, for its sheet */
      function yearTableHtml(lvl, key) {
        const by = (AY[lvl] || {})[key]; if (!by || !YEARS.length) return "";
        return '<div class="sec">Year by year</div><table class="ap3-yrs"><thead><tr><th></th><th>Leads</th><th>Jobs</th><th>Revenue</th><th>Avg job</th></tr></thead><tbody>' +
          YEARS.map(y => { const r = by[y] || {};
            return '<tr class="' + (+inputs.mapYear === y ? "on" : "") + '"><td>' + y + (y === yearNow ? "<small> so far</small>" : "") + "</td><td>" + fmtN(num(r.Leads)) + "</td><td>" + fmtN(num(r.Jobs)) +
              "</td><td>" + (num(r.Revenue) ? money0(num(r.Revenue)) : "—") + "</td><td>" + (r["Avg Ticket"] != null ? money0(num(r["Avg Ticket"])) : "—") + "</td></tr>"; }).join("") +
          "</tbody></table>";
      }
      /* SEVERAL TIERS AT ONCE (his ask 2026-10-07: marketing takes "Tier 1 + 2" for a state); a saved
         single tier carries over */
      inputs.listTiers = Array.isArray(inputs.listTiers) ? inputs.listTiers.map(Number).filter(t => t >= 1 && t <= 4)
        : (+inputs.listTier >= 1 && +inputs.listTier <= 4 ? [+inputs.listTier] : []);
      delete inputs.listTier;
      const tierOk = r => !inputs.listTiers.length || inputs.listTiers.indexOf(r.tier) >= 0;
      /* ===================== NEW BASES: A YES / NO TEST SCENARIO (2026-09-29) =====================
         His ask: "if we open montgomery - how our marketing budgets and core areals should adjust ...
         sales quantity, foreman quantity on that base - total budget increase". Second pass the same
         day, after using it: "i got it now... its some kind of test scenario thing - if i refresh it,
         it should go back to no", "without this extra confirmations", "remove the bases from charles
         city and chesapeake - they are too far", and "after i enabled MONROE ... it still has all red
         ... what is our expectation, how many jobs will it generate".
         So:
           * YES / NO per base, held in memory only: every load starts at NO, nothing is saved.
           * The Virginia candidates are not offered (his call: too far to go now).
           * THE EXPECTATION IS MEASURED, NOT TYPED. For every county a base brings within 50 miles
             (whatever its tier -- Monroe's biggest ground, Lackawanna and Luzerne, is Tier 4 on its
             market and the first version gave it nothing), the leads a year are its movers x what
             counties OF THE SAME TIER already within reach of a base send us today, and the jobs are
             those leads x that tier's own jobs per lead. Established ground took years; Season 2027
             counts HALF of it (his pick), and the card also says the full rate "once established".
             Delaware is left out of the yardstick: Tuji's leads inflate it.
           * Those jobs go INTO nextCalc() as extra forecast for their states, so the crew pools, the
             sales desk, the trucks and the marketing (leads x cost per lead) all follow.
         The tiers move too: a new base changes every nearby area's distance, so distance is re-scored
         on the mart's own ladders (a measured area keeps its booking, ticket and CF points; a
         market-rated one falls under the 50-mile rule or out of it). */
      const AREA_BASE = AREA.slice();
      const NB_YEAR1 = 0.5;
      const NB_CUT = { t1: num(OVR.tier_cut_1) || 72, t2: num(OVR.tier_cut_2) || 64, t3: num(OVR.tier_cut_3) || 56 };
      const pDistOf = mi => mi <= 20 ? 30 : mi <= 30 ? 25 : mi <= 60 ? 20 : mi <= 90 ? 15 : mi <= 120 ? 10 : mi <= 150 ? 5 : 0;
      // his calls: Charles City and Chesapeake are too far (2026-09-29); Tolland is removed -- one CT base, moved to
      // New Haven, covers its ground (ZP-22, 2026-11-24); Monroe is removed too ("remove monroe", 2026-11-24)
      const NB_HIDE = (st, label) => st === "VA" || /^(Tolland|Monroe)\b/.test(label || "");
      const NB_CANDS = ((model.depots || {}).coverage || []).filter(c => c.lat && c.lon && c.label && !NB_HIDE(c.st, c.label))
        .map(c => ({ label: c.label, st: c.st, la: +c.lat, lo: +c.lon, county: c.county || "", side: sideOf(c.st, c.county),
                     step: c.step || null, zip: c.zip || "" }));
      /* the yardstick: leads a year per 10,000 movers and jobs per lead, by tier, over the counties
         already within 50 miles of a base (Delaware out) */
      const NB_RATE = (() => { const g = {};
        AREA_BASE.forEach(a => { if (a.Level !== "County" || !SERVICE_AREAS.includes(a.State) || a.State === "DE") return;
          if (num(a["Miles To Base"]) > 50 || !num(a["Movers Per Year"])) return;
          const t = num(a.Tier); if (!(t >= 1 && t <= 4)) return;
          const x = g[t] = g[t] || { leads: 0, movers: 0, jobs: 0 };
          x.leads += num(a["Leads 12m"]); x.movers += num(a["Movers Per Year"]); x.jobs += num(a["Jobs 12m"]); });
        const out = {};
        [1, 2, 3, 4].forEach(t => { const x = g[t];
          out[t] = x && x.movers && x.leads ? { cap: 10000 * x.leads / x.movers, jpl: x.jobs / x.leads } : { cap: 0, jpl: 0 }; });
        return out; })();
      /* the scenario: which bases are YES, in memory only (a refresh is back to NO) */
      const NB_ON = {};
      const TR_OWN = {};         // owned trucks at a base as he set them (blank = the register); memory only
      const trAny = () => Object.keys(TR_OWN).length > 0;
      const NB_FM = {};          // a YES base's crew as he set it (blank = suggested); memory only
      const nbOf = label => ({ on: !!NB_ON[label] });
      /* ANY POINT ON THE MAP AS A BASE (his ask 2026-09-30: "click any point on the map and see what
         it gives us - what coverage, average value and etc"). The point becomes one more candidate,
         named after the county it stands in, switched to Yes at once -- so it is measured by exactly
         the rules the three listed candidates are. One at a time, memory only: a new pick replaces
         the old one, Reset removes it. */
      /* ===================== THE NAMED PLAN: MAX =====================
         ONE PLAN ONLY (his word 2026-11-24: "remove the mid plan fully please we are not interested in it"). MID
         (25 foremen, 2026-09-30) is gone from Seasonal Planning and the Target Map; a Target Map that remembered
         MID opens on MAX. The plan switch still builds its buttons from PLANS.
         His table, 2026-09-30 ("create a new click for MAX PLAN where this bases and numbers will
         appear. then we will create MIN and MID as well"): every base he would run, existing and
         new, with the crews he would put there. His three answers:
           * CREWS DRIVE THE PLAN. A group's jobs are what its crews can carry. A new base that
             opens ground first takes the crews that ground needs (no more than it was given --
             Montgomery has 2 of the 4 its ground would want, so its jobs are cut to match,
             NB_CAP); whatever is left in the group works the ground we already cover, and that
             pool's jobs are scaled to it exactly as the What-if levers scale them.
           * NY IS ITS OWN CARD. NJ and NY are still one crew pool to the engine -- the same crews
             cross the river -- so the two cards add into one target.
           * THE TWO PLACES THAT ARE NOT LISTED CANDIDATES (corrected by him the same day):
             "Paterson" is Oakland NJ 07436, and "Middlesex" is Middlesex County MASSACHUSETTS,
             near 01801 -- not Connecticut. Each is measured as a base like any other. Oakland
             stands inside ground we already cover, opens next to nothing, and so is a pin and
             crews in its pool; Middlesex MA is 100 miles past the CT base and opens Boston's
             ground, so it is a real new base with its own jobs.
           * 29 FOREMEN IS THE PLAN ("it should be 29 foreman total"): a pool shows the crews he
             gave it even where the forecast would fill a few less -- a pool's need moves in steps.
           * THE SALES DESK IS SIZED AT 220 LEADS A PERSON in this plan ("make 220 total leads for
             sales"); the forecast keeps the Planning Variables figure.
         A plan is a test scenario like everything else on this tab: memory only, Reset ends it. */
      /* ONE CT BASE AND ONE MA BASE (ZP-22, his post 2026-11-24: "go from 2 base in CT to 1 base ... so we have 1 in
         CT and 1 in MA ... moving main CT base up - removing tolland base and moving middlesex base down and left", with
         the Business Profile listings in the analysis). Picked from three modelled pairs: NEW HAVEN + NORWOOD. On the
         CT pool's last 12 months that puts 98% of its jobs within 50 miles (Bridgeport alone 83%), Fairfield County --
         45% of the pool's revenue -- about 29 miles out (Cheshire would be 36), and as many good-income movers within
         reach as the old three-base MAX. Norwood's listing would reach 305k movers within 15 miles (Concord's 215k)
         and brings Providence within ~25 miles. Analysis: Vault "2026-11-24 – ZP-22 CT and MA bases".
         The CT base MOVES (main: true): it keeps the main base's owned trucks and storage, and its crews work the
         ground the move opens first, then the ground Bridgeport covers today. Tolland's crews join it; MAX stays 29.
         The register (ld_bases) still says Bridgeport and Concord: it decides which truck runs a long-distance job,
         so it changes when the trucks actually move, not before. */
      const PLANS = {
        /* HIS CREW SPLIT (2026-11-24, ZTZ-155: "make the 2 crew in bases to 1 crew ... 4 in CT and 2 in MA", keeping
           29): every new base that had 2 crews now has 1, CT 4 + MA 2, and the rest goes to the main bases */
        /* THE SALES DESK IS 18 SALESPEOPLE (ZTZ-180, his word 26 Nov 2026 ~23:45: "increase sales person quantities to
           18 and decrease how many leads they handle by that"). It replaces the "220 leads a person" of 30 Sep, which
           was never measured: the sales scorecard shows 254-267 a person in the busiest months and 302 in the record
           one. The page shows the leads each of the 18 works, month by month, against the people working leads today. */
        max: { label: "MAX", desk: 18, groups: [
          /* BRIDGEWATER, NOT OAKLAND (ZTZ-157, his words 2026-11-24: "the base in oakland should be removed we dont
             want it - instead of that add it in metuchen bridge water. 2 foreman and 2 trucks ar ethere - move it from
             NJ"; his pick Bridgewater 08807, I-287 / I-78 / Route 22, keeping 29). Oakland's 3 crews went back to the
             NJ base, then 2 crews AND 2 of the NJ base's own trucks moved to Bridgewater: `own` is a site's owned
             trucks when he gave them (NJ base 3 - 2 = 1).
             OAKLAND BACK, MONROE OUT (his word the same evening: "remove monroe and return oklande"; his pick "Oakland 3,
             as before"): Oakland returns with its 3 crews from the NJ base (9 -> 6), Bridgewater stays, and Monroe's crew
             goes to the PA base (9 -> 10). Still 29. */
          /* THE SEASON 2027 TEAM PLAN (ZTZ-180, his word 27 Nov 2026 ~00:00): Bridgewater 3 crews and Exton 9, so 9 bases,
             31 crews (CT + MA + RI 6, NJ + NY 15, PA + DE + MD + VA 10) and 13 own trucks. `place` is the name the plan
             gives a register base; `home` the states a site takes when a zip is more than 50 miles from every base. */
          { base: "NJ", pool: "NJ", states: ["NJ"], sites: [
            { name: "Existing base", place: "Tinton Falls", fm: 6, own: 1, home: ["NJ"] },
            { name: "Bridgewater · 08807", fm: 3, la: 40.5935, lo: -74.6182, own: 2 },
            { name: "Oakland · 07436", fm: 3, la: 41.029, lo: -74.2404 }] },
          /* NY: BROOKLYN STAYS, AND FARMINGDALE IS A SECOND NY BASE (ZTZ-171, his words 2026-11-25 ~21:00: "instead of
             having it as 3 crew in ny - lets add 1 more base close to brooklyn - which will have that 2 crews"; his pick:
             keep the Brooklyn base, Bath Beach 11214, with the 2 crews from the PA base, and Farmingdale 11735 a new
             1-crew base for Nassau and Suffolk). This undoes the 24 Nov move of the NY base to Farmingdale. PA 10 -> 8;
             still 29. Each base has one own truck (Brooklyn's on the register, Farmingdale's a new site's default), so
             own trucks go 12 -> 13, as in the Season 2027 documents. */
          { base: "NY", pool: "NJ", states: ["NY"], sites: [
            { name: "Existing base", place: "Brooklyn", fm: 2, home: ["NY"] },
            { name: "Farmingdale · 11735", fm: 1, la: 40.7326, lo: -73.4454, li: true }] },
          { base: "PA", pool: "PA", states: ["PA", "DE"], sites: [{ name: "Existing base", place: "Exton", fm: 9, home: ["PA", "DE"] }] },
          { base: "MD", pool: "PA", states: ["MD", "VA"], sites: [{ name: "Montgomery", place: "Montgomery Co.", fm: 1, cand: "Montgomery MD", home: ["MD", "VA"] }] },
          /* the Kolbaia branch last: Main Branch is listed first (ZTZ-180) */
          { base: "CT", pool: "CT", states: ["CT", "MA", "RI"], sites: [
            { name: "CT base → New Haven · 06511", place: "New Haven", fm: 4, la: 41.3083, lo: -72.9279, main: true, home: ["CT"] },
            { name: "Norwood MA · 02062", place: "Norwood", fm: 2, la: 42.1946, lo: -71.1995, home: ["MA", "RI"] }] },
        ] },
      };
      /* a plan's main base: the register's own ("Existing base"), or one the plan moves (main: true) */
      const isMainSite = x => !!x.main || (!x.cand && !x.la);
      /* A MOVED BASE REPLACES ITS REGISTER BASE (ZTZ-155, his screenshot 2026-11-24: "i see 2 CT bases - when we
         should have only 1 ... turn off the main base for MAX plan ... the inbetween space is fucked up"). The first
         cut only ADDED New Haven beside Bridgeport: Bridgeport stayed every area's distance origin with its flag and
         ring, and New Haven, opening ~5 jobs of ground Bridgeport did not already reach, was pinned and re-tiered
         nothing. Now a plan's main site with coordinates is the base: every area whose nearest base was the register
         one is measured again from the nearest of the moved site and the OTHER register bases -- farther as well as
         nearer -- and re-scored; the register base's flag and ring leave the map while the plan holds. Memory only:
         ld_bases still says Bridgeport until the trucks move. */
      const planMoves = () => !PLAN ? [] : PLAN.groups.reduce((a, g) => a.concat(g.sites
        .filter(x => x.main && x.la && x.cand).map(x => ({ base: g.base, label: x.cand, la: x.la, lo: x.lo,
          side: (NB_CANDS.find(c => c.label === x.cand) || {}).side || "" }))), []);
      const movedAway = name => !!PLAN && planMoves().some(m => m.base === name && !!NB_ON[m.label]);
      let PLAN = null;           // the active plan: an editable copy of one of PLANS, with its key
      const PLAN_KEY = Object.keys(PLANS)[0];   // "max" -- the only plan since ZTZ-161, applied on every visit
      const NB_CAP = {};         // a new base given fewer crews than its ground needs: the share of its jobs it can carry
      const planSite = label => { let hit = null;
        if (PLAN) PLAN.groups.forEach(g => g.sites.forEach(x => { if (x.cand === label) hit = x; })); return hit; };

      /* ===================== TRUCKS AND STORAGE, BASE BY BASE (his ask 2026-10-07) =====================
         "On each base that we planned in MAX and MID we need at least 1 truck ... a clear understanding
         of what's cheaper, renting a truck or owning one ... how many trucks on each base and how many
         we rent" -- and which bases are a parking spot, parking + storage, or where storage is needed
         with no base at all.
         TRUCKS: mart_base_fleet holds the trucks each base actually had out every day for a year
         (owned + rented, by the foreman's base). A site's day = its pool's day scaled to the site's
         crews (one truck a foreman at the peak). An owned truck pays its year only if it works more
         days than the year costs in rented days (owned $/yr / rented $/day -- both MEASURED: card
         spend / rented truck-days, fixed fleet cost / trucks paid for). So a site owns the 1 every
         base must have, plus each further truck that clears that line; the rest is rented --
         "standard" on a typical season day, "highest" on the busiest.
         STORAGE: mart_storage_plan's rented CF per zone. A zone that typically needs more than
         storeCF makes its existing base "Parking + Storage"; every other site is parking. He can flip
         a base; a zone needing storage with no storage base shows as "Storage only" on the map. */
      const FLEET = (() => {
        const rows = Array.isArray(fleetRows) ? fleetRows : [];
        const cost = rows.find(r => r.Kind === "cost") || {};
        const days = {}; let d0 = null, d1 = null;
        rows.forEach(r => { if (r.Kind !== "day") return; const d = String(r.Day).slice(0, 10);
          (days[r.Base] = days[r.Base] || {})[d] = num(r.Trucks); if (!d0 || d < d0) d0 = d; if (!d1 || d > d1) d1 = d; });
        const all = [];
        if (d0) for (let t = new Date(d0 + "T00:00:00Z"); t <= new Date(d1 + "T00:00:00Z"); t.setUTCDate(t.getUTCDate() + 1)) all.push(t.toISOString().slice(0, 10));
        const hist = {};
        Object.keys(days).forEach(b => { hist[b] = all.map(d => ({ d, n: days[b][d] || 0 })); });
        return { hist, has: all.length > 0, cost,
          rentDay: num(cost["Rental Days"]) ? num(cost["Rental USD"]) / num(cost["Rental Days"]) : 146,
          ownYear: num(cost["Fleet Paid"]) ? num(cost["Owned Fixed USD"]) / num(cost["Fleet Paid"]) : 23000 };
      })();
      const STORE = (() => {
        const rows = Array.isArray(storeRows) ? storeRows : [];
        const need = {}, pos = {};
        const cut = new Date(Date.now() - 365 * 864e5).toISOString().slice(0, 10);
        const n = {};
        rows.forEach(r => {
          if (r.Kind === "demand" && String(r.Day) >= cut) {
            need[r.Zone] = (need[r.Zone] || 0) + num(r["Customer Rented CF"]) + num(r["LD CF"]); n[r.Zone] = 1; }
          if (r.Kind === "zone" && r.Lat != null) pos[r.Zone] = { la: num(r.Lat), lo: num(r.Lng), rent: num(r["Rent USD"]) };
        });
        Object.keys(need).forEach(z => { need[z] = need[z] / 365; });       // the average day
        return { need, pos };
      })();
      const ownYear = () => num(inputs.trkOwnYear) || FLEET.ownYear;
      const rentDay = () => num(inputs.trkRentDay) || FLEET.rentDay;
      const breakEven = () => ownYear() / Math.max(1, rentDay());
      const tripCost = () => num(inputs.trkTrip);
      const ownBenefit = () => num(inputs.trkBenefit);
      const monthlyRate = () => num(inputs.trkMonthly) || num((FC.trucks || {}).enterprise_per_truck_month) || 3050;
      /* WHAT ONE TRUCK "SLOT" COSTS TO RENT FOR A YEAR (his "be more realistic", 2026-10-07): slot k
         is the k-th truck a base has out. Month by month it is rented the cheaper way -- by the day
         ($/day x days + one collect-and-return trip per rental streak) or for the whole month (the
         monthly rate + one trip). Owning it costs its year minus what owning is worth (branding,
         GPS, cameras, security, the right size, packing storage). */
      function slotRent(need, k, benefit) {
        const months = {};
        need.forEach(x => { const m = x.d.slice(0, 7); const o = months[m] = months[m] || { days: 0, runs: 0, last: null };
          if (x.n >= k) { if (o.last == null || (new Date(x.d) - new Date(o.last)) / 864e5 > 2) o.runs++; o.days++; o.last = x.d; } });
        let usd = 0, daysTot = 0, runsTot = 0, monthsMonthly = 0;
        Object.values(months).forEach(o => { if (!o.days) return;
          const daily = o.days * rentDay() + o.runs * tripCost(), whole = monthlyRate() + tripCost();
          if (whole < daily) { usd += whole; monthsMonthly++; } else usd += daily;
          daysTot += o.days; runsTot += o.runs; });
        return { usd, days: daysTot, runs: runsTot, monthsMonthly, ownNet: ownYear() - (benefit == null ? ownBenefit() : benefit) };
      }
      /* one site: its daily need, the owned count, the rentals and the year's cost both ways */
      /* OWNED TRUCKS ARE HIS NUMBERS (2026-10-07): "1 truck on EACH state - 2 truck in total in CT
         main base - 3 in PA and NJ Main bases". Every base owns 1 -- new ones and NY included -- the
         CT main base 2, the NJ and PA main bases 3. Everything above that is rented. The breakeven
         rule that used to pick the count is gone; renting is still priced the cheaper way per slot. */
      const OWN_MAIN = { NJ: 3, PA: 3, CT: 2 };
      const ownFor = (base, isMain) => isMain ? (OWN_MAIN[base] || 1) : 1;
      /* a POOL's own trucks = its main bases' (NJ pool = NJ 3 + NY 1). One rule for the forecast's pool
         cards, the Trucks tile and the budget -- the tile said 8 while the budget counted 9 (2026-10-09). */
      const poolOwn = pk => ["NJ", "NY", "PA", "CT"].reduce((a, b) => a + ((POOL_OF[b] || b) === pk ? ownFor(b, true) : 0), 0);
      function siteFleet(pool, crews, benefit, ownFix) {
        const H = FLEET.hist[pool] || [];
        const peak = H.reduce((a, x) => Math.max(a, x.n), 0);
        const own0 = crews ? (ownFix != null ? ownFix : 1) : 0;
        if (!crews || !peak) return { own: own0, std: 0, hi: crews || 0, rentStd: 0, rentHi: Math.max(0, (crews || 0) - own0), cost: own0 * ownYear(), allRent: 0, slots: [] };
        const need = H.map(x => ({ d: x.d, n: Math.round(x.n * crews / peak) }));
        const slots = [];
        for (let k = 1; k <= crews; k++) slots.push(Object.assign({ k }, slotRent(need, k, benefit)));
        // his count when given; otherwise the first truck is owned and each further one while owning beats renting
        let own = ownFix != null ? ownFix : 1;
        if (ownFix == null) for (let i = 1; i < slots.length; i++) { if (slots[i].usd > slots[i].ownNet) own = i + 1; else break; }
        slots.forEach((s, i) => { s.owned = i < own; });
        const season = need.filter(x => { const m = +x.d.slice(5, 7); return m >= 5 && m <= 9 && x.n > 0; }).map(x => x.n).sort((a, b) => a - b);
        const std = season.length ? season[Math.floor(season.length / 2)] : 0;
        const rentUsd = slots.slice(own).reduce((a, s) => a + s.usd, 0);
        return { own, std, hi: crews, rentStd: Math.max(0, std - own), rentHi: Math.max(0, crews - own), slots,
                 cost: own * ownYear() + rentUsd, allRent: slots.reduce((a, s) => a + s.usd, 0) };
      }
      const ZONE_OF_GROUP = { NJ: "NJ", NY: "NJ", PA: "PA", MD: "PA", VA: "PA", CT: "CT", MA: "CT", RI: "CT", DE: "DE" };
      const zoneOf = st => ZONE_OF_GROUP[st] || st;
      const storeCut = () => num(inputs.storeCF || 2000);
      const STORE_FAR = 25;            // miles: farther than this from every base, the units get a site of their own
      /* WHERE A ZONE'S STORAGE LIVES (his answers 2026-10-07): at the base nearest the units the zone
         rents today -- an existing base or a new one switched on -- unless every base in the zone is
         more than STORE_FAR miles from them; then the storage is proposed where the units are
         ("Storage only" on the map) and the base stays parking. */
      function storeFar(z) {
        const pos = STORE.pos[z]; if (!pos) return null;
        let mi = Infinity, who = null;
        ((model.depots || {}).bases || []).forEach(b => { if (!b.lat || zoneOf(b.name) !== z) return;
          const d = miBetween(pos.la, pos.lo, b.lat, b.lon); if (d < mi) { mi = d; who = b.name; } });
        NB_CANDS.forEach(c => { if (!NB_ON[c.label] || zoneOf(c.st) !== z) return;
          const d = miBetween(pos.la, pos.lo, c.la, c.lo); if (d < mi) { mi = d; who = c.label; } });
        return { mi, who, far: mi > STORE_FAR };
      }
      /* the storage label of an existing base: his pick, else the data's */
      function storeLabel(g) {
        const set = (inputs.storeSet || {})[g.base];
        if (set) return set;
        const z = zoneOf(g.base);
        // one storage base per zone: the group that IS the zone's state carries it (NY and MD do not)
        if (z !== g.base) return "P";
        if ((STORE.need[z] || 0) < storeCut()) return "P";
        const f = storeFar(z);
        return f && (f.far || (f.who && f.who !== g.base)) ? "P" : "PS";
      }
      /* storage per job: what the zone rents on a typical day for every job a year it does */
      function storeRate(N, z) {
        if (!N) return 0;
        const jobs = N.rows.filter(r => zoneOf(r.st) === z).reduce((a, r) => a + (r.jobs || 0) - (r.nbJobs || 0), 0);
        return jobs > 0 ? (STORE.need[z] || 0) / jobs : 0;
      }
      /* A NEW BASE has no storage history: it needs its zone's storage per job times its own jobs,
         and is Parking + Storage when that reaches storeCF -- or when it is the base nearest the
         units its zone rents today. home = it holds the zone's storage, not only its own. */
      function newStore(label, N, fm) {
        const o = N && (N.nb || []).find(x => x.label === label);
        const c = NB_CANDS.find(x => x.label === label);
        const st = o ? o.st : c ? c.st : null, z = st ? zoneOf(st) : null;
        /* its share: the larger of its new ground's jobs at the zone's storage per job, and its crews'
           share of what the zone rents today (a base that takes over existing work takes its storage) */
        const zfm = N && z ? N.rows.filter(r => zoneOf(r.st) === z).reduce((a, r) => a + (r.fmPeak || 0), 0) : 0;
        const cf = o && z ? Math.max((o.jobs || 0) * storeRate(N, z), zfm > 0 ? (STORE.need[z] || 0) * (fm != null ? fm : o.fm || 0) / zfm : 0) : 0;
        const f = z && (STORE.need[z] || 0) >= storeCut() ? storeFar(z) : null;
        const home = !!(f && !f.far && f.who === label);
        const set = (inputs.storeSet || {})[label];
        return { store: set || (cf >= storeCut() || home ? "PS" : "P"), cf, home, zone: z };
      }
      const STORE_TXT = { P: "Parking", PS: "Parking + Storage", S: "Storage only" };
      /* what the map's labels show (his picker, 2026-10-07); kept in the saved inputs like the map's other switches */
      const mapLbl = () => Object.assign({ n: 1, f: 1, t: 1, st: 0, nw: 1, pl: 1, zl: 1 }, inputs.mapLabels || {});
      /* every plan group: per site and summed */
      function planFleet(N) {
        if (!PLAN) return null;
        if (N === undefined) N = FC.year ? nextCalc() : null;
        return PLAN.groups.map(g => {
          const main = isMainSite;
          const ownOf = x => x.own != null ? x.own : ownFor(g.base, main(x));   // his count when the plan names it (ZTZ-157)
          const sites = g.sites.map(x => Object.assign({ x }, siteFleet(g.pool, x.fm, undefined, ownOf(x)),
            x.cand && !x.main ? { ns: newStore(x.cand, N, x.fm) } : {}));
          const ownAt = b => g.sites.reduce((a, x) => a + siteFleet(g.pool, x.fm, b, ownOf(x)).own, 0);
          const sum = k => sites.reduce((a, s) => a + (s[k] || 0), 0);
          const old = g.sites.some(isMainSite);
          const ns = old ? null : (sites.find(s => s.ns) || {}).ns;
          return { g, sites, ownAt, own: sum("own"), std: sum("std"), hi: sum("hi"), rentStd: sum("rentStd"), rentHi: sum("rentHi"),
                   cost: sum("cost"), allRent: sum("allRent"), store: ns ? ns.store : storeLabel(g),
                   storeKey: ns ? (sites.find(s => s.ns) || {}).x.cand : g.base, cf: ns ? ns.cf : null,
                   zone: ns ? ns.zone : zoneOf(g.base), zoneHome: ns ? ns.home : true };
        });
      }
      /* zones that need storage with no storage base in the plan: the map's "Storage only" */
      function storageOnly(PF) {
        if (!PF) return [];
        const home = z => PF.some(f => f.zone === z && f.store === "PS" && f.zoneHome !== false) ||
          PF.some(f => (f.sites || []).some(x => x.ns && x.ns.zone === z && x.ns.store === "PS" && x.ns.home));
        return Object.keys(STORE.need).filter(z => STORE.pos[z] && (STORE.need[z] || 0) >= storeCut() && !home(z))
          .map(z => ({ z, cf: STORE.need[z], pos: STORE.pos[z], far: storeFar(z) }));
      }
      /* THE FORECAST TOO (his ask 2026-10-07: "I don't see the trucks and storage on the map"): with
         no named plan, each pool card and each Yes base is sized from the forecast's own crews */
      function forecastFleet(N) {
        if (PLAN || !N || !FLEET.has) return null;
        const one = (base, pool, fm, isNew) => { const ns = isNew ? newStore(base, N) : null;
          return Object.assign({ base, fm, isNew, zone: ns ? ns.zone : zoneOf(base), zoneHome: ns ? ns.home : true, cf: ns ? ns.cf : null,
            store: ns ? ns.store : storeLabel({ base }), ownAt: b => siteFleet(pool, fm, b, isNew ? 1 : poolOwn(base)).own }, siteFleet(pool, fm, undefined, isNew ? 1 : poolOwn(base))); };
        return baseList(N).filter(b => b.fm > 0).map(b => one(b.key, b.key, b.fm))
          .concat((N.nb || []).filter(o => o.fm > 0).map(o => one(o.label, POOL_OF[o.st] || o.st, o.fm, true)));
      }
      /* WHAT A BASE IS, AS AN ICON (his ask 2026-10-07: "P + S is kinda odd -- icons instead of dark
         squares"; the label text stays): a parking sign, a warehouse for parking + storage, a box
         for storage with no base */
      const BASE_ICO = {
        P: '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="1" y="1" width="14" height="14" rx="3.5" fill="#3F7D20"/><path d="M5.6 12.6V3.6h3.1a2.7 2.7 0 0 1 0 5.4H5.6" fill="none" stroke="#fff" stroke-width="1.9" stroke-linejoin="round"/></svg>',
        PS: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M.8 6.4 8 1.6l7.2 4.8V15H.8z" fill="#14301F"/><rect x="4" y="8" width="8" height="7" fill="#fff"/><path d="M4 10.3h8M4 12.6h8" stroke="#14301F" stroke-width="1.1"/></svg>',
        S: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.2 14.8 4.4v7.2L8 14.8 1.2 11.6V4.4z" fill="#b45309"/><path d="M1.6 4.6 8 7.6l6.4-3M8 7.6v7" stroke="#fff" stroke-width="1.2" fill="none"/></svg>' };
      const icoHtml = k => BASE_ICO[k] ? '<i class="ico ico-' + k.toLowerCase() + '">' + BASE_ICO[k] + "</i>" : "<i></i>";
      /* " · P+S · 3 own + 2–4 rent" -- the flag's and the card's one line */
      const fleetLine = (f, store) => !f ? "" : " · " + (store === "PS" ? "P+S" : "P") + " · " + fmtN(f.own) + " own" +
        (f.rentHi ? " + " + fmtN(f.rentStd) + (f.rentHi !== f.rentStd ? "–" + fmtN(f.rentHi) : "") + " rent" : "");
      function planEnd() { PLAN = null; Object.keys(NB_CAP).forEach(k => delete NB_CAP[k]); }
      /* the plan's own places leave the candidate list only on Reset / Forecast: when another lever
         takes the plan over, "the bases stay" */
      function planCandsClear() {
        for (let i = NB_CANDS.length - 1; i >= 0; i--) if (NB_CANDS[i].plan) {
          const l = NB_CANDS[i].label; NB_CANDS.splice(i, 1); delete NB_ON[l]; delete NB_FM[l]; delete TR_OWN[l]; }
      }
      const nearCounty = (la, lo) => { let best = null, bd = Infinity;
        AREA_BASE.forEach(a => { if (a.Level !== "County" || !num(a.Latitude)) return;
          const d = miBetween(num(a.Latitude), num(a.Longitude), la, lo); if (d < bd) { bd = d; best = a; } });
        return best; };
      /* is this calculation the plan itself (not the forecast it is compared with, not a solver probe)? */
      const planLive = opts => (!opts || !opts.mult) && SC.kind === "plan" && !!PLAN;
      function planApply() {
        if (!PLAN) return;
        [NB_ON, NB_FM, NB_CAP, TR_OWN].forEach(o => Object.keys(o).forEach(k => delete o[k]));
        nbPickClear(); planCandsClear();
        /* a place given by coordinates becomes a candidate for as long as the plan holds */
        PLAN.groups.forEach(g => g.sites.forEach(x => { if (!x.la) return;
          const c = nearCounty(x.la, x.lo); if (!c) return;
          const nm = x.name.split(" · ")[0];             // "CT base → New Haven" is New Haven
          x.cand = (x.main && nm.indexOf("→") >= 0 ? nm.split("→").pop().trim() : nm).replace(/ [A-Z]{2}$/, "") + " " + c.State; x.pin = false;
          NB_CANDS.push({ label: x.cand, st: c.State, la: x.la, lo: x.lo, county: c.County, side: sideOf(c.State, c.County),
                          step: null, zip: "", plan: true }); }));
        PLAN.groups.forEach(g => g.sites.forEach(x => { if (x.cand && x.fm > 0 && NB_CANDS.some(c => c.label === x.cand)) NB_ON[x.cand] = true; }));
        nbApplyAreas();
        let N1 = nextCalc({ mult: {} });            // what each new base's own ground needs, uncapped
        /* a place that opens next to nothing (under ten jobs) is not a base with its own work: it is
           a pin, and its crews belong to the pool around it */
        let dropped = false;
        PLAN.groups.forEach(g => g.sites.forEach(x => { if (!x.la || !NB_ON[x.cand] || x.main) return;   // a moved base is the base, never a pin
          const o = (N1.nb || []).find(q => q.label === x.cand);
          if (!o || o.jobs < 10) { delete NB_ON[x.cand]; x.pin = true; dropped = true; } }));
        if (dropped) { nbApplyAreas(); N1 = nextCalc({ mult: {} }); }
        /* TRUCKS THE PLAN MOVES BETWEEN ITS SITES (ZTZ-157). A new base that stays a base owns the trucks he gave it,
           and its register base's pool owns that many fewer, so the Trucks tile and the budget agree with the plan's
           table. A site that became a pin works the pool's ground: its trucks are the pool's, nothing moves. */
        PLAN.groups.forEach(g => { let moved = 0;
          g.sites.forEach(x => { if (x.own == null || !x.cand || !NB_ON[x.cand]) return; TR_OWN[x.cand] = x.own; moved += x.own; });
          const reg = g.sites.find(x => !x.cand && !x.la && x.own != null);
          if (reg && moved) TR_OWN[g.pool] = Math.max(0, (TR_OWN[g.pool] != null ? TR_OWN[g.pool] : poolOwn(g.pool)) - (ownFor(g.base, true) - reg.own)); });
        const targets = {};
        PLAN.groups.forEach(g => { let crew = 0;
          g.sites.forEach(x => { crew += x.fm;
            if (!x.cand || !NB_ON[x.cand] || x.main) return;          // a moved base's crews stay the pool's
            const o = (N1.nb || []).find(q => q.label === x.cand), need = o ? o.fmSuggested : 1;
            const use = Math.max(1, Math.min(x.fm, need));
            NB_FM[x.cand] = use; if (use < need) NB_CAP[x.cand] = use / need;
            crew -= use; });
          targets[g.pool] = (targets[g.pool] || 0) + Math.max(0, crew); });
        const crews = {};
        PLAN.groups.forEach(g => { crews[g.pool] = (crews[g.pool] || 0) + g.sites.reduce((a, x) => a + (x.fm || 0), 0); });
        SC.kind = "plan"; SC.pool = null; SC.target = null; SC.targets = targets; SC.crews = crews;
      }
      let PICK = false;
      function nbPickClear() {
        const i = NB_CANDS.findIndex(c => c.custom); if (i < 0) return;
        const l = NB_CANDS[i].label; NB_CANDS.splice(i, 1);
        delete NB_ON[l]; delete NB_FM[l]; delete TR_OWN[l];
      }
      function nbPickAt(la, lo) {
        let best = null, bd = Infinity;
        AREA_BASE.forEach(a => { if (a.Level !== "County" || !num(a.Latitude)) return;
          const d = miBetween(num(a.Latitude), num(a.Longitude), la, lo); if (d < bd) { bd = d; best = a; } });
        if (!best) return null;
        nbPickClear();
        const label = "Picked point · " + best.County + " " + best.State;
        NB_CANDS.push({ label, st: best.State, la, lo, county: best.County, side: sideOf(best.State, best.County),
                        step: null, zip: "", custom: true });
        NB_ON[label] = true;
        return label;
      }
      /* re-tier one area against a set of new bases: null when no new base is nearer */
      function tierWith(a, bases) {
        const mi0 = num(a["Miles To Base"]);
        let mi = mi0, base = a["Nearest Base"];
        const side = sideOf(a.State, a.County || "");
        bases.forEach(b => { if (acrossSound(b.side, side)) return;
          const d = miBetween(num(a.Latitude), num(a.Longitude), b.la, b.lo);
          if (d < mi) { mi = d; base = b.label; } });
        if (!(mi < mi0 - 0.05)) return null;
        return retierAt(a, mi, base);
      }
      /* the register's bases, for a moved base's areas to fall back on (the mart keeps only the nearest) */
      const REG_BASES = ((model.depots || {}).bases || []).filter(b => b.lat && b.lon)
        .map(b => ({ label: b.name, la: +b.lat, lo: +b.lon, side: b.side || "" }));
      /* an area whose register base the plan moves: measured again from the moved site and the other register
         bases, nearer or FARTHER (ZTZ-155); null when its base does not move */
      function moveRow(a, moves) {
        const mv = moves.find(q => q.base === a["Nearest Base"]); if (!mv) return null;
        const side = sideOf(a.State, a.County || "");
        let mi = Infinity, base = null;
        [mv].concat(REG_BASES.filter(b => !moves.some(q => q.base === b.label))).forEach(b => {
          if (acrossSound(b.side, side)) return;
          const d = miBetween(num(a.Latitude), num(a.Longitude), b.la, b.lo);
          if (d < mi) { mi = d; base = b.label; } });
        if (!isFinite(mi)) return null;
        return retierAt(a, mi, base);
      }
      function retierAt(a, mi, base) {
        /* the parts of the score the new distance moves ride along (pd, score, mtier), so the Target
           Map's download can print the plan's own Score Distance / Data Score / Market Tier */
        const pd = pDistOf(mi), m = a["Market Score"] != null ? num(a["Market Score"]) : null;
        const mtier = mi > 50 ? 4 : m == null ? null : m >= 80 ? 1 : m >= 55 ? 2 : m >= 30 ? 3 : 4;
        let t, score = null;
        if (a["Tier Source"] === "Our data") {
          score = num(a["Data Score"]) - num(a["Score Distance"]) + pd;
          t = score >= NB_CUT.t1 ? (mi > 50 ? 2 : 1) : score >= NB_CUT.t2 ? 2 : score >= NB_CUT.t3 ? 3 : 4;
        } else if (m != null) {
          t = mtier;
        } else {
          /* NO CENSUS SCORE (ZTZ-155): the mart rates such an area by distance alone -- over 50 miles Tier 4,
             within 50 not rated -- and the first version left it red whatever base came nearer (06353 stayed
             "Over 50 mi" at 41.8 miles from New Haven) */
          t = mi > 50 ? 4 : 0;
          return { tier: t, mi, base, pd, score: null, mtier: t === 4 ? 4 : null,
                   reason: (t === 4 ? "Over 50 mi from a base" : "No leads and no Census data") + " · with " + base };
        }
        const reason = a["Tier Source"] === "Our data" ? "Scored on our leads and jobs"
          : mi > 50 ? "Over 50 mi from a base" : "Too few leads to measure - rated on its market";
        return { tier: t, mi, base, reason: reason + " · with " + base, pd, score, mtier };
      }
      const NB_CACHE = {};
      /* the whole effect of a set of new bases: re-tiered areas, and per base the ground it opens,
         the leads and jobs that ground is expected to send, and the counties it now serves nearest */
      function nbEffect(active) {
        // a move counts only while its site is in the calculation (so "without" it is the plan before the move)
        const moves = planMoves().filter(q => active.some(b => b.label === q.label));
        const key = active.map(b => b.label + (b.custom ? "@" + b.la.toFixed(3) + "," + b.lo.toFixed(3) : ""))
          .concat(moves.map(q => "move:" + q.base + ">" + q.label)).sort().join("|");
        if (NB_CACHE[key]) return NB_CACHE[key];
        const adj = {};
        if (active.length) AREA_BASE.forEach(a => { if (!SERVICE_AREAS.includes(a.State)) return;
          const mv = moves.length ? moveRow(a, moves) : null;
          const a1 = mv ? Object.assign({}, a, { "Miles To Base": mv.mi, "Nearest Base": mv.base, Tier: mv.tier,
            "Score Distance": mv.pd, "Data Score": mv.score != null ? mv.score : a["Data Score"] }) : a;
          const x = tierWith(a1, active) || mv; if (x) adj[a.Level + "|" + a["Area Key"]] = x; });
        /* a moved base is the old base in a new place, not a new one: it re-measures the map (above) but opens
           no ground of its own and asks no crew of its own -- its crews are the pool's, as Bridgeport's were */
        const per = active.filter(b => !moves.some(q => q.label === b.label)).map(b => {
          const opened = [], byState = {};
          let leadsYr = 0, jobsSeason = 0;
          AREA_BASE.forEach(a => {
            if (a.Level !== "County" || !SERVICE_AREAS.includes(a.State)) return;
            const x = adj["County|" + a["Area Key"]];
            if (!x || x.base !== b.label || !(num(a["Miles To Base"]) > 50 && x.mi <= 50)) return;
            const R = NB_RATE[x.tier] || { cap: 0, jpl: 0 };
            const yr = Math.max(0, num(a["Movers Per Year"]) * R.cap / 10000 - num(a["Leads 12m"]));   // what it would add a year, established
            const season = yr * SEASON_SHARE, jobs = season * R.jpl;
            opened.push({ a, tier: x.tier, mi: x.mi, leadsYr: yr, jobsFull: jobs });
            leadsYr += yr; jobsSeason += jobs;
            byState[a.State] = (byState[a.State] || 0) + jobs * NB_YEAR1;
          });
          opened.sort((p, q) => q.jobsFull - p.jobsFull);
          const served = AREA_BASE.filter(a => a.Level === "County" && SERVICE_AREAS.includes(a.State) &&
            ((adj["County|" + a["Area Key"]] || {}).base === b.label) && (adj["County|" + a["Area Key"]] || {}).mi <= 50);
          return { b, opened, leadsYr, jobsFull: jobsSeason, jobsYear1: jobsSeason * NB_YEAR1, byState, served };
        });
        return (NB_CACHE[key] = { adj, per });
      }
      /* which bases a calculation includes: "all" = the scenario, "none" = no new base, {with} adds one,
         {without} leaves one out (a base's own contribution is the plan with it against without it) */
      function nbActive(mode) {
        return NB_CANDS.filter(c => {
          const on = !!NB_ON[c.label];
          if (mode === "none") return false;
          if (mode && mode.without) return on && c.label !== mode.without;
          if (mode && mode.with) return on || c.label === mode.with;
          return on;
        });
      }
      /* THE AREAS EVERY OTHER PART OF THE PAGE READS follow the scenario: a re-tiered row is a copy
         with its tier, reason, distance and nearest base replaced, so the map, the list, the legend,
         the cards and the CSV change without knowing a base was opened */
      function nbApplyAreas() {
        const E = nbEffect(nbActive("all"));
        AREA = AREA_BASE.map(a => { const x = E.adj[a.Level + "|" + a["Area Key"]];
          return x ? Object.assign({}, a, { Tier: x.tier, "Tier Reason": x.reason, "Miles To Base": Math.round(x.mi * 10) / 10,
                                            "Nearest Base": x.base, _nbWas: num(a.Tier), _nb: x }) : a; });
        AREA_IX = { County: {}, City: {}, Zip: {} };
        AREA.forEach(a => { if (AREA_IX[a.Level]) AREA_IX[a.Level][a["Area Key"]] = a; });
      }
      nbApplyAreas();
      /* ===================== WHAT IF, ON THE MAP (2026-09-30) =====================
         His ask: "we write 18 sales person are required - what if we get 21? similarly, what if we can
         manage more crew in PA? ... once 1 more foreman is needed what will happen with budgets and
         sales persons ... similarly - budget increased - more leads - more sales - more foreman".
         ONE NUMBER IS THE DRIVER, THE REST FOLLOW. Whatever he changes -- the salespeople, one crew
         pool's foremen, the marketing budget -- the plan is scaled to the most work that resource can
         carry (the largest job multiplier at which the plan still needs no more of it than he set),
         and nextCalc() then re-derives everything else with the plan's own measured ratios: jobs a
         foreman, leads a job, dollars a lead, leads a salesperson. It is the plan run backwards --
         what that resource can carry -- not a claim that the jobs arrive; the strip says so.
         A foreman lever scales only its own pool's states; salespeople and budget scale every state.
         Memory only, like the bases: a refresh is back to the plan. */
      /* FOREMEN BY BASE, AND WHAT EACH BASE COVERS (his ask 2026-09-30: "split the bases on the foreman
         quantities, include which covers what - and ... a total"). A state with its own base on the
         register is its own card; a state without one rides the base its crew pool is run from
         (MD and VA from PA, MA from CT). A base's foremen = its states' share of the pool's peak. */
      /* THE CARD IS THE CREW POOL (his correction 2026-09-30: "NJ covers NY, and we had that earlier
         why did you remove it?"). NY and DE are on the register as parking bases with nobody on them;
         their work is run from NJ and PA, so a card each for them split crews that are one crew. */
      const baseOfState = st => POOL_OF[st] || st;
      const baseStates = (N, key) => N.rows.filter(r => baseOfState(r.st) === key).map(r => r.st);
      const baseFm = (N, key) => N.rows.filter(r => baseOfState(r.st) === key).reduce((a, r) => a + (r.fmPeak || 0), 0);
      const baseList = N => { const seen = [];
        N.rows.forEach(r => { const k = baseOfState(r.st); if (seen.indexOf(k) < 0) seen.push(k); });
        return seen.map(k => ({ key: k, states: baseStates(N, k), fm: baseFm(N, k),
          have: N.rows.filter(r => baseOfState(r.st) === k).reduce((a, r) => a + (r.have || 0), 0) })); };
      const SC = { kind: null, pool: null, target: null };
      let SC_MULT = {};
      let SC_SET = {};             // ZTZ-180: the plan's jobs per state and month, before the new bases' own (nextCalc adds those)
      const scAny = () => !!SC.kind;
      function scSolve() {
        if (!SC.kind) { SC_MULT = {}; SC_SET = {}; PLAN_CF = null; return; }
        SC_SET = {}; PLAN_CF = null;
        const P0 = nextCalc({ mult: {} });
        if (SC.kind === "plan") {            // a named plan: every pool scaled to its own crews, independently
          /* THE CREWS SET THE JOBS, MONTH BY MONTH (ZTZ-180, the Season 2027 team plan): planCrewsFirst. When the model
             has no 2026 month shape yet, the one-factor-a-pool rule below (ZTZ-174) still runs. */
          const CF = planCrewsFirst(P0);
          if (CF) { PLAN_CF = CF; SC_SET = CF.set; SC_MULT = {}; return; }
          const out = {};
          Object.keys(SC.targets || {}).forEach(pk => {
            const sts = baseStates(P0, pk), b = m => { const o = {}; sts.forEach(st => { o[st] = m; }); return o; };
            /* JOBS FOLLOW THE CREWS (ZTZ-174, his words 2026-11-25: "plan should account for crew size as well :) like
               we increase crew size, we increase marketing budgets - why average of prev period?"; his pick: each
               pool's own 2026 rate). The pool's May-Sep jobs = its plan crews x what one of its crews carried last
               season. States and months keep the forecast's shape (one factor per pool); leads, marketing, revenue
               and the desk follow the jobs, so more crews means more marketing. New bases' own jobs count inside. */
            const R = POOL_RATE[pk], crewsPk = (SC.crews || {})[pk];
            if (R && R.rate > 0 && crewsPk > 0) {
              const inSeason = ym => (R.months || [5, 6, 7, 8, 9]).indexOf(+String(ym).slice(5, 7)) >= 0;
              let base = 0, nb = 0;
              P0.rows.filter(r => sts.indexOf(r.st) >= 0).forEach(r => r.cells.forEach(c => { if (!inSeason(c.ym)) return;
                base += (c.jobs || 0) - (c.nbJobs || 0); nb += c.nbJobs || 0; }));
              const m = base > 0 ? Math.max(0, crewsPk * R.rate - nb) / base : 1;
              sts.forEach(st => { out[st] = m; });
              return;
            }
            let lo = 0.1, hi = 6, t = SC.targets[pk];
            const least = baseFm(nextCalc({ mult: b(lo) }), pk); if (t < least) t = least;
            for (let i = 0; i < 20; i++) { const mid = (lo + hi) / 2;
              if (baseFm(nextCalc({ mult: b(mid) }), pk) <= t) lo = mid; else hi = mid; }
            sts.forEach(st => { out[st] = lo; });
          });
          SC_MULT = out; return;
        }
        const states = SC.kind === "fm" ? baseStates(P0, SC.pool) : P0.rows.map(r => r.st);
        const build = m => { const o = {}; states.forEach(st => { o[st] = m; }); return o; };
        const metric = N => SC.kind === "fm" ? baseFm(N, SC.pool)
                          : SC.kind === "fmAll" ? N.tot.peak
                          : SC.kind === "sales" ? N.sales.peak : N.tot.mkt;
        let lo = 0.1, hi = 6;
        /* THE FLOOR (2026-09-30, "deducing foreman quantity resulted from 23 to 20"). A crew pool is
           never sized below the load it carried last season, so the foremen cannot go under the
           crews that ran it (20) however few jobs are forecast. A target under that had no answer,
           and the search fell to its lower bound: one more click took the plan from 1,783 jobs to
           204 with the foremen still at 20. The target now stops at the lowest number the plan can
           reach. (23 -> 20 itself is arithmetic, not a fault: each pool rounds its crews up, and at
           exactly last season's jobs all three pools shed their extra crew together.) */
        const least = metric(nextCalc({ mult: build(lo) }));
        if (SC.target < least) SC.target = least;
        /* AND THE WAY BACK UP: 21 and 22 foremen do not exist (the pools step together), so a "+"
           from 20 asked for 21, got the largest plan that fits in 21 -- which is 20 -- and the
           button did nothing. Going up, the target moves to the first number the plan can reach. */
        if (SC.dir > 0) { let a = lo, b = hi;
          for (let i = 0; i < 20; i++) { const mid = (a + b) / 2;
            if (metric(nextCalc({ mult: build(mid) })) >= SC.target) b = mid; else a = mid; }
          SC.target = Math.max(SC.target, metric(nextCalc({ mult: build(b) }))); }
        SC.dir = 0;
        for (let i = 0; i < 20; i++) { const mid = (lo + hi) / 2;
          if (metric(nextCalc({ mult: build(mid) })) <= SC.target) lo = mid; else hi = mid; }
        SC_MULT = build(lo);
      }
      inputs.scnSaved = Array.isArray(inputs.scnSaved) ? inputs.scnSaved : [];
      inputs.city = Object.assign({ minLeads: 20, view: "all", q: "", sort: "Revenue", desc: true,
                                    page: 0, pageSize: 30 }, inputs.city || {});
      /* A NAMED SEED IS RE-READ FROM THE MODEL ON EVERY LOAD (2026-09-19). The browser used to keep the
         foreman table it was first seeded with, so after the plan went Zip-to-Zip-only the live page
         still carried Delaware's five Tuji foremen from an old visit — "have 29" beside a model that
         counts 24. Only a table somebody typed into (seed "custom") is theirs to keep. */
      if (inputs.seed !== "custom")
        inputs.bases = applyOverrides(inputs.seed === "aim" ? aimSeed() : inputs.seed === "his" ? hisSeed() : measuredSeed());
      /* THE SAME FOR THE DIALS (2026-09-19). Every save() stored the seeded utilization, leads per rep and
         $ per lead, so a returning browser kept the OLD measurement forever — and what they measure just
         changed (a rep is now somebody who carried 50+ leads; the ledger is Zip to Zip only). The desk
         was being sized on a median taken over TEST TEST and Yelp Team. Only a dial somebody typed stays. */
      inputs.dialsTyped = inputs.dialsTyped || {};
      ["utilization", "leadsPerRep", "dollarsPerLead"].forEach(k => { if (!inputs.dialsTyped[k]) inputs[k] = null; });
      /* AND THE SAME FOR THE FORECAST METHOD, ONCE (2026-09-22). The default moved from "last season
         x growth" to the 3-season average, and a click on the method picker is saved per browser --
         so every browser that had ever touched it, including his and Giga's, would have gone on
         showing 1,998 jobs and a $402k budget while the model said 1,692 and $346k, and the change
         would have looked like it never shipped. The saved value is dropped ONCE, against a marker,
         so this never fights a choice made after today: click a method now and it sticks. */
      if (!inputs.methodReset0922) { inputs.method = null; inputs.methodReset0922 = 1; }
      /* the default moved again on 2026-09-30 (the marketing trend); same one-time drop, its own marker */
      if (!inputs.methodReset0930) { inputs.method = null; inputs.methodReset0930 = 1; }
      if ((inputs.city || {}).window === "season" && CITYSEASON.length) CITYALL = CITYSEASON;
      seedStates.forEach(st => { if (!inputs.bases[st]) inputs.bases[st] = { cur: 0, add: 0, byCo: {} }; });
      // the picker may hold months the mart does not (a fresh season): clamp to what exists
      if (!allYms.includes(inputs.from)) inputs.from = allYms.includes(inputs.to) ? inputs.to : lastSettled;
      if (!allYms.includes(inputs.to)) inputs.to = lastSettled;
      if (inputs.from > inputs.to) [inputs.from, inputs.to] = [inputs.to, inputs.from];

      /* ------- period machinery: the chosen months, and the same months a year before ---- */
      const monthsIn = (from, to) => allYms.filter(m => m >= from && m <= to);
      const yearBack = ym => (String(+ym.slice(0, 4) - 1)) + ym.slice(4);

      function aggStates(yms) {
        const out = {};
        yms.forEach(m => {
          Object.entries(MS[m] || {}).forEach(([st, a]) => {
            const o = out[st] = out[st] || { leads: 0, qualified: 0, booked: 0, lost: 0, byCo: {} };
            o.leads += a.leads || 0; o.qualified += a.qualified || 0;
            o.booked += a.booked || 0; o.lost += a.lost || 0;
            Object.entries(a.by_company || {}).forEach(([c, b]) => {
              const q = o.byCo[c] = o.byCo[c] || { leads: 0, qualified: 0, booked: 0, lost: 0 };
              q.leads += b.leads || 0; q.qualified += b.qualified || 0;
              q.booked += b.booked || 0; q.lost += b.lost || 0;
            });
          });
        });
        Object.values(out).forEach(o => {
          /* BOOKED OVER ALL LEADS, NOT OVER "QUALIFIED" (2026-09-19). The leads this rate sizes are then
             priced at a cost per ANY lead and handed to reps measured in ANY leads, so the rate has to be
             on the same footing — and "qualified" stopped being comparable in late 2025, when leads that
             used to be left to expire began to be archived (bad share 11% -> 34%). */
          o.conversion = o.leads ? o.booked / o.leads : null;
          Object.values(o.byCo).forEach(q => { q.conversion = q.leads ? q.booked / q.leads : null; });
        });
        return out;
      }
      function aggMeasured(yms) {
        let jobs = 0, spend = 0, leads = 0;
        const repMed = [], jpf = [], repsActive = [];
        yms.forEach(m => {
          jobs += ((CAPM[m] || {})._national || {}).jobs || 0;
          spend += (MKT[m] || {}).ad_spend || 0;
          leads += (MKT[m] || {}).leads || 0;
          const s = SALES[m] || {};
          if (s.leads_per_rep_median) repMed.push(s.leads_per_rep_median);
          if (s.reps_active) repsActive.push(s.reps_active);
          const j = ((CAPM[m] || {})._national || {}).jobs_per_foreman;
          if (j) jpf.push(j);
        });
        const med = a => { const v = a.slice().sort((x, y) => x - y);
          return v.length ? v[Math.floor(v.length / 2)] : null; };
        return { jobs, spend, leads,
                 dollarsPerLead: leads ? spend / leads : null,
                 leadsPerRep: med(repMed), jobsPerForeman: med(jpf), repsActive: med(repsActive),
                 doneByState: st => yms.reduce((a, m) => a + (((CAPM[m] || {})[st] || {}).jobs || 0), 0),
                 workedByState: st => {
                   // distinct across the months is not in the model; the max month is the
                   // honest floor and is labelled as such
                   return Math.max(0, ...yms.map(m => (((CAPM[m] || {})[st] || {}).foremen_worked || 0)));
                 },
                 doneByStateCo: (st, c) => yms.reduce((a, m) =>
                   a + ((((CAPM[m] || {})[st] || {}).by_company || {})[c] || {}).jobs || 0, 0) };
      }

      /* THE DESK RATE IS LAST SEASON'S, WHATEVER THE CAPACITY CHECK IS LOOKING AT (audit 2026-09-22).
         The leads-per-salesperson dial sizes the NEXT season's desk, but it was seeded from the
         Capacity check's PERIOD and re-seeded on every period change -- so picking "March" on a
         what-if about the past moved the 2027 salespeople, under a lede that says the period picker
         does not move these numbers. $ per lead was pinned for exactly this reason; this was not.
         Seeded from the months last season's leads arrived in (season months, a year and a lag back). */
      function seasonDesk() {
        const F0 = model.forecast || {}, lag = F0.lead_lag_months || 1;
        const first = Object.values(F0.states || {})[0] || { months: {} };
        const yms = (F0.months || []).map(m => F0.year + "-" + String(m).padStart(2, "0"))
          .filter(ym => !((first.months || {})[ym] || {}).shoulder)
          .map(ym => { const d = new Date(+ym.slice(0, 4), +ym.slice(5, 7) - 1 - 12 - lag, 1);
            return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0"); });
        return yms.length ? aggMeasured(yms) : {};
      }

      let P = {};
      function recalcPeriod() {
        const yms = monthsIn(inputs.from, inputs.to);
        const prevYms = yms.map(yearBack).filter(m => allYms.includes(m));
        const lbl = ms => ms.length === 1 ? ymLabel(ms[0])
          : ymLabel(ms[0]) + " – " + ymLabel(ms[ms.length - 1]);
        P = {
          yms, prevYms,
          label: lbl(yms), prevLabel: prevYms.length ? lbl(prevYms) : "no prior-year data",
          S: aggStates(yms), Sprev: aggStates(prevYms), M: aggMeasured(yms),
          provisional: yms.some(m => {
            const d = new Date();
            const cur = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
            const back2 = new Date(d.getFullYear(), d.getMonth() - 2, 1);
            const b2 = back2.getFullYear() + "-" + String(back2.getMonth() + 1).padStart(2, "0");
            return m >= b2 && m <= cur;
          }),
        };
        const natL = Object.values(P.S).reduce((a, s) => a + s.leads, 0);          // ALL leads, like the state rates
        const natB = Object.values(P.S).reduce((a, s) => a + s.booked, 0);
        P.natConv = natL ? natB / natL : 0.13;
        /* MEASURED means measured: the jobs done in the period were done by the crew that
           actually worked, so the denominator is the MEASURED foremen for those months --
           never the edited cells. */
        const worked = Math.max(0, ...P.yms.map(m => (((CAPM[m] || {})._national || {}).foremen_worked || 0)))
          || HIS_TABLE.reduce((a, b) => a + b.cur, 0);
        P.measuredForemen = worked;
        P.measuredUtil = (worked && P.yms.length)
          ? P.M.jobs / (worked * DAYS_PER_MONTH * P.yms.length) : 0.34;
        if (inputs.utilization == null)
          inputs.utilization = num(OVR.utilization) || Math.round(P.measuredUtil * 1000) / 10;
        if (inputs.leadsPerRep == null)
          inputs.leadsPerRep = num(OVR.leads_per_rep) || seasonDesk().leadsPerRep || P.M.leadsPerRep || 140;
        if (inputs.dollarsPerLead == null)
          inputs.dollarsPerLead = num(OVR.dollars_per_lead) || Math.round((P.M.dollarsPerLead || 42) * 100) / 100;
      }

      function calc() {
        const util = num(inputs.utilization) / 100;
        const months = Math.max(1, P.yms.length);
        const perBase = seedStates.map(st => {
          const s = inputs.bases[st];
          const foremen = num(s.cur) + num(s.add);
          const jobs = foremen * DAYS_PER_MONTH * months * util;
          const conv = (P.S[st] || {}).conversion || P.natConv;
          const leadsNeeded = conv ? jobs / conv : 0;
          const had = (P.S[st] || {}).leads || 0;
          const note = (HIS_TABLE.find(x => x.st === st) || {}).note || "";
          const cos = companiesOf(st);
          const byCo = cos.map(c => {
            const sc = (s.byCo || {})[c] || { cur: 0, add: 0 };
            const f = num(sc.cur) + num(sc.add);
            const j = f * DAYS_PER_MONTH * months * util;
            const cv = (((P.S[st] || {}).byCo || {})[c] || {}).conversion || conv;
            return { c, cur: num(sc.cur), add: num(sc.add), foremen: f, jobs: j, conv: cv,
                     leadsNeeded: cv ? j / cv : 0,
                     had: (((P.S[st] || {}).byCo || {})[c] || {}).leads || 0,
                     done: P.M.doneByStateCo(st, c) };
          });
          return { st, note, cur: num(s.cur), add: num(s.add), foremen, jobs, conv, leadsNeeded,
                   had, done: P.M.doneByState(st), worked: P.M.workedByState(st),
                   gap: had ? leadsNeeded / had - 1 : null, byCo };
        });
        const totCur = perBase.reduce((a, r) => a + r.cur, 0);
        const totForemen = perBase.reduce((a, r) => a + r.foremen, 0);
        const totJobs = perBase.reduce((a, r) => a + r.jobs, 0);
        const totLeads = perBase.reduce((a, r) => a + r.leadsNeeded, 0);
        return { perBase, totCur, totForemen, totJobs, totLeads, util, months,
                 salesNeeded: totLeads / months / Math.max(1, num(inputs.leadsPerRep)),
                 marketing: totLeads / months * num(inputs.dollarsPerLead) };
      }

      /* ================= BAND A ================= */

      function controlBar() {
        const chip = (label, from, to, title) =>
          '<button' + (inputs.from === from && inputs.to === to ? ' class="on"' : "") +
          ' data-from="' + from + '" data-to="' + to + '"' + (title ? ' title="' + esc(title) + '"' : "") +
          '>' + label + "</button>";
        const l3from = allYms[Math.max(0, allYms.indexOf(lastSettled) - 2)] || lastSettled;
        const seedChip = (key, label, title) =>
          '<button' + (inputs.seed === key ? ' class="on"' : "") +
          ' data-seed="' + key + '" title="' + esc(title) + '">' + label + "</button>";
        const sm = (SEASON.months || []).map(m => MONTH_NAMES[m]).join("–");
        const clamp = w => w && w[0] ? [allYms.includes(w[0]) ? w[0] : null, allYms.includes(w[1]) ? w[1] : null] : null;
        const last = clamp(SEASON.last), prior = clamp(SEASON.prior);
        return '<div class="ap2-ctl">' +
          '<div class="rs-fld"><span>Period</span><div class="rs-seg" id="apPeriod">' +
          (last && last[0] && last[1] ? chip("Last season", last[0], last[1],
            "the season's months (" + sm + ") a year ago — what next season is planned from") : "") +
          (prior && prior[0] && prior[1] ? chip("Season before", prior[0], prior[1], sm + " two years ago") : "") +
          chip("Last 3 months", l3from, lastSettled) +
          chip("This year", lastSettled.slice(0, 4) + "-01", lastSettled) +
          "</div></div>" +
          '<div id="apFrom"></div><div id="apTo"></div>' +
          '<div class="rs-fld"><span>Plan seeds from</span><div class="rs-seg" id="apSeed">' +
          seedChip("measured", "What worked", "distinct foremen who actually worked last season, per state and company") +
          seedChip("his", "His table", "the 19 August 2026 table") +
          seedChip("aim", "The 28-crew aim", "the brief's maximum") +
          (inputs.seed === "custom" ? seedChip("custom", "Edited", "hand-edited cells; click a seed to reset") : "") +
          "</div></div>" +
          '<div class="rs-spacer"></div>' +
          '<span class="ap2-note">vs <b>' + esc(P.prevLabel) + "</b>" +
          (inputs.focus ? ' · focus <b>' + esc(inputs.focus) + '</b> <a href="#" data-unfocus="1">all states</a>' : "") +
          (P.provisional ? ' · <span class="ap2-warn">recent months still settling — ' +
            "lost counts provisional</span>" : "") + "</span></div>";
      }

      /* THE HERO IS THE KIT'S KPI ROW (ZTZ-80): the same six numbers, label / value / the line under
         it; a truck shortfall is the one tile toned warn. The live input handler repaints #apHero. */
      function heroHtml(c) {
        const owned = (model.fleet || {}).owned_trucks || 0;
        const seedWord = { measured: "what worked", his: "his table", aim: "the aim", custom: "your edits" }[inputs.seed] || "";
        const sub = t => ({ sub: t, title: t });
        return RSC.kpisHtml([
          Object.assign({ label: "Foremen in this table", value: String(c.totForemen) },
            sub("+" + (c.totForemen - c.totCur) + " on top of " + c.totCur + " · seeded from " + seedWord)),
          /* THE PERIOD LEAVES THE LABELS (2026-09-20): it is stated once, on the band above, and a
             label carrying " · May 2026 – Aug 2026" overprinted its neighbour at every width he uses. */
          Object.assign({ label: "Jobs that table could run", value: fmtN(c.totJobs) },
            sub("at " + n1(c.util * 100) + "% of the " + DAYS_PER_MONTH + "/day ceiling" +
               (P.M.jobs ? " · they actually ran " + fmtN(P.M.jobs) : ""))),
          Object.assign({ label: "Leads it would need", value: fmtN(c.totLeads) }, sub("every lead, good or bad · at each area's own booking rate")),
          Object.assign({ label: "Salespeople", value: String(Math.ceil(c.salesNeeded || 0)) },
            sub("at " + fmtN(num(inputs.leadsPerRep)) + " leads a rep a month" +
               (P.M.repsActive ? " · " + fmtN(P.M.repsActive) + " carried a full load" : ""))),
          Object.assign({ label: "Marketing / month", value: esc(money(c.marketing)) }, sub("at " + money2(num(inputs.dollarsPerLead)) + " a lead")),
          Object.assign({ label: "Trucks", value: c.totForemen + " vs " + fmtN(owned), tone: c.totForemen > owned ? "warn" : "" },
            sub("one truck per foreman · " + fmtN(owned) + " on the vehicles register")),
        ]);
      }

      function dialsHtml() {
        const trail = MKT.trailing_12m_avg_monthly_spend;
        return [["utilization", "Utilization of the ceiling, %",
            "measured " + esc(P.label) + ": " + n1(P.measuredUtil * 100) + "% (" +
            fmtN(P.M.jobs) + " jobs vs " + fmtN(P.measuredForemen) + " distinct foremen in the busiest month × " + DAYS_PER_MONTH + " days × " + P.yms.length + " months)"],
           ["leadsPerRep", "Leads one salesperson handles / month",
            "measured " + esc(P.label) + ": " + (P.M.leadsPerRep || "—") + " median" +
            (() => { const d = deadRate(P.yms); return d
              ? " · <b>on TOTAL leads</b>, as marketing buys them — " + r1(d.pct) + "% of them were dead" : ""; })()],
           ["dollarsPerLead", "Marketing $ per lead",
            "measured " + esc(P.label) + ": " + (P.M.dollarsPerLead ? "$" + n1(P.M.dollarsPerLead) : "—") +
            (trail ? " · trailing 12-month spend " + money(trail) + "/month" : "")]]
          .map(([k, label, note]) =>
            '<div class="ap2-dial"><div class="l">' + label + "</div>" +
            '<input class="rs-num" style="width:92px" data-k="' + k + '" type="number" ' +
            'min="0" step="0.1" value="' + inputs[k] + '">' +
            '<div class="m" id="apDialNote-' + k + '">' + note + "</div></div>").join("");
      }

      function demandHtml() {
        const states = Object.keys(P.S)
          .sort((a, b) => (P.S[b].leads || 0) - (P.S[a].leads || 0))
          .filter(st => (P.S[st].leads || 0) + ((P.Sprev[st] || {}).leads || 0) >= 20);
        const max = Math.max(1, ...states.map(st => P.S[st].leads || 0));
        return states.map(st => {
          const a = P.Sprev[st] || {}, b = P.S[st] || {};
          const dl = (a.leads && b.leads) ? (b.leads - a.leads) / a.leads : null;
          return '<div class="ap2-dem' + (inputs.focus === st ? " on" : "") + '" data-focus="' + esc(st) + '">' +
            '<span class="n">' + esc(st) +
              "<small>" + pct(a.conversion) + " → " + pct(b.conversion) + " conv</small></span>" +
            '<span class="t">' +
              '<i class="lead" style="width:' + (b.leads / max * 100) + '%"></i>' +
              '<i class="book" style="width:' + (b.booked / max * 100) + '%"></i></span>' +
            '<span class="v"><b>' + fmtN(b.leads) + "</b> leads " +
              (dl == null ? "" : '<span class="ap2-yoy ' + (dl >= 0 ? "up" : "dn") + '">' +
                (dl >= 0 ? "+" : "") + Math.round(dl * 100) + "%</span> ") +
              "→ <b>" + fmtN(b.booked) + "</b> booked · " +
              '<span class="ap2-lost">' + fmtN(b.lost) + " lost</span></span></div>";
        }).join("");
      }

      const checkPill = (r) => r.gap == null
        ? '<span class="rs-pill bad">no measured demand</span>'
        : r.gap > 0.1
          ? '<span class="rs-pill warn">+' + Math.round(r.gap * 100) + "% vs " + esc(P.label) + "</span>"
          : '<span class="rs-pill ok">covered</span>';

      function planHtml(c) {
        const rowHtml = r => '<tr class="ap2-row' + (inputs.focus === r.st ? " on" : "") + '" data-focus="' + esc(r.st) + '">' +
          '<td class="strong">' + esc(r.st) +
            (r.note ? '<div class="ap2-note">' + esc(r.note) + "</div>" : "") + "</td>" +
          '<td class="num"><input class="rs-num" data-st="' + r.st + '" data-f="cur" ' +
            'type="number" min="0" step="1" value="' + r.cur + '"></td>' +
          '<td class="num"><input class="rs-num" data-st="' + r.st + '" data-f="add" ' +
            'type="number" min="0" step="1" value="' + r.add + '"></td>' +
          '<td class="num" data-c="planned"><b>' + r.foremen + "</b></td>" +
          '<td class="num muted">' + (r.worked || '<span class="ap2-small">—</span>') + "</td>" +
          '<td class="num muted">' + fmtN(r.done) + "</td>" +
          '<td class="num" data-c="jobsplan">' + fmtN(r.jobs) + "</td>" +
          '<td class="num">' + pct(r.conv) + ((P.S[r.st] || {}).conversion == null ?
            '<span class="ap2-note"> (national)</span>' : "") + "</td>" +
          '<td class="num" data-c="leadsneeded">' + fmtN(r.leadsNeeded) + "</td>" +
          '<td class="num">' + fmtN(r.had) + "</td>" +
          '<td class="num" data-c="check">' + checkPill(r) + "</td></tr>" +
          // COMPANY SUB-ROWS where both operate (his call). Editable per company; the state
          // row above is the pooled figure and stays the one the hero sums.
          r.byCo.map(q => '<tr class="ap2-sub" data-st="' + esc(r.st) + '" data-co="' + esc(q.c) + '">' +
            "<td>" + esc(q.c) + "</td>" +
            '<td class="num"><input class="rs-num" data-st="' + r.st + '" data-co="' + esc(q.c) + '" data-f="cur" ' +
              'type="number" min="0" step="1" value="' + q.cur + '" style="width:64px"></td>' +
            '<td class="num"><input class="rs-num" data-st="' + r.st + '" data-co="' + esc(q.c) + '" data-f="add" ' +
              'type="number" min="0" step="1" value="' + q.add + '" style="width:64px"></td>' +
            '<td class="num" data-c="planned">' + q.foremen + "</td>" +
            '<td class="num">' + (((SEED[r.st] || {})[q.c]) || '<span class="ap2-small">—</span>') + "</td>" +
            '<td class="num">' + fmtN(q.done) + "</td>" +
            '<td class="num" data-c="jobsplan">' + fmtN(q.jobs) + "</td>" +
            '<td class="num">' + pct(q.conv) + "</td>" +
            '<td class="num" data-c="leadsneeded">' + fmtN(q.leadsNeeded) + "</td>" +
            '<td class="num">' + fmtN(q.had) + "</td><td></td></tr>").join("");
        return '<div class="rs-tablewrap"><table data-name="Foreman table" class="rs-table"><thead><tr>' +
          '<th>Base / area</th><th class="num">Foreman quantity</th>' +
          '<th class="num">Additional</th><th class="num">Planned</th>' +
          '<th class="num" title="distinct foremen on closings in the period (max month)">Worked (measured)</th>' +
          '<th class="num">Jobs done (' + esc(P.label) + ')</th>' +
          '<th class="num">Jobs @ plan</th><th class="num" title="booked ÷ every lead, good or bad">Booking rate (of all leads)</th>' +
          '<th class="num">Leads needed</th>' +
          '<th class="num">Leads (' + esc(P.label) + ')</th>' +
          '<th class="num">Demand check</th>' +
          "</tr></thead><tbody>" + c.perBase.map(rowHtml).join("") + "</tbody></table></div>" +
          trucksByBase(c) + tieOut();
      }
      function trucksByBase(c) {
        const parts = c.perBase.filter(r => r.foremen > 0).map(r => esc(r.st) + " " + r.foremen).join(" / ");
        return '<div class="ap2-note" id="apTrucksNote" style="margin-top:10px">Trucks by base @ plan ' +
          "(a foreman needs a truck): <b>" + parts + " = " + c.totForemen + "</b> vs " +
          fmtN((model.fleet || {}).owned_trucks) + " in the whole vehicles register — the " +
          "paid-for operating fleet is smaller; Truck Economics has the working count.</div>";
      }
      // THE TIE-OUT: the state totals summed from the mart rows against the model. Equal by
      // construction today; if they ever diverge the strip says so and reconciles nothing.
      function tieOut() {
        let mq = 0, mb = 0;
        rows.forEach(r => { if (P.yms.includes(r.ym)) { mq += num(r.qualified); mb += num(r.booked); } });
        const sq = Object.values(P.S).reduce((a, s) => a + s.qualified, 0);
        const sb = Object.values(P.S).reduce((a, s) => a + s.booked, 0);
        const ok = mq === sq && mb === sb;
        return '<div class="ap2-tie' + (ok ? "" : " bad") + '">' + (ok
          ? "Tie-out: the state rows above sum to the mart's " + fmtN(mq) + " qualified and " + fmtN(mb) + " booked for " + esc(P.label) + "."
          : "TIE-OUT FAILED: the model says " + fmtN(sq) + " qualified / " + fmtN(sb) + " booked, the mart rows say " +
            fmtN(mq) + " / " + fmtN(mb) + " — the two were built at different times. Run sources=area-plan.") + "</div>";
      }

      function leakHtml() {
        const byCounty = {};
        rows.forEach(r => {
          if (!P.yms.includes(r.ym)) return;
          if (inputs.focus && r.state !== inputs.focus) return;
          const k = r.state + "|" + r.county;
          const v = byCounty[k] = byCounty[k] || { st: r.state, c: r.county, leads: 0, lost: 0, cf: 0 };
          v.leads += num(r.leads); v.lost += num(r.lost); v.cf += num(r.total_cf);
        });
        const top = Object.values(byCounty)
          .filter(v => v.lost >= 5 && String(v.c || "").trim() && v.c !== "—")
          .sort((a, b) => b.lost - a.lost).slice(0, 10);
        const max = Math.max(1, ...top.map(v => v.lost));
        return top.length ? top.map(v =>
          '<div class="ap2-leak"><span class="n">' + esc(v.c) + "<small>" + esc(v.st) + "</small></span>" +
          '<span class="t"><i style="width:' + (v.lost / max * 100) + '%"></i></span>' +
          '<span class="v"><b>' + fmtN(v.lost) + "</b> of " + fmtN(v.leads) + " leads lost" +
            (v.cf ? " · " + fmtN(v.cf) + " cf" : "") + "</span></div>").join("")
          : '<p class="rs-hint">No county-level losses in this window' + (inputs.focus ? " for " + esc(inputs.focus) : "") + ".</p>";
      }

      /* ================= BAND B: the evidence, per city ================= */
      const C = inputs.city;
      let qTimer = null;

      function cityRows() {
        const q = C.q.trim().toLowerCase();
        return CITYALL.filter(r => {
          if (inputs.focus && r.State !== inputs.focus) return false;
          if ((num(r.Leads) || 0) < C.minLeads) return false;
          if (C.view === "untapped" && lnj(r) !== 1) return false;
          if (C.view === "working" && lnj(r) === 1) return false;
          if (C.view === "far" && (num(r["Miles To Base"]) || 0) < 25) return false;
          if (q && !((r.City || "") + " " + (r.County || "") + " " + (r.State || "")).toLowerCase().includes(q)) return false;
          return true;
        });
      }

      function bandBHtml() {
        const rs = cityRows();
        const T = k => rs.reduce((a, r) => a + (num(r[k]) || 0), 0);
        const leads = T("Leads"), booked = T("Booked"), jobs = T("Jobs"), rev = T("Revenue");
        const untapped = rs.filter(r => lnj(r) === 1);
        const untappedLeads = untapped.reduce((a, r) => a + (num(r.Leads) || 0), 0);
        /* NOBODY WHO MAY WORK THERE (2026-09-20) — not merely nobody based there. Five of the six
           depots have no foreman living at them; what matters is whether anyone is allowed to be
           sent. Delaware reads as the hole: 0 based AND 0 permitted, against ~100 forecast jobs.
           CORRECTED LATER THE SAME DAY: the register is Zip to Zip's, and Delaware is worked by
           Tuji — 429 of its 548 jobs since 2024. The state is half-covered by a crew this page does
           not count, not uncovered. "No crew behind them" is still the right alarm for the PLAN,
           because Tuji's crews are not ours to dispatch, but it is not the right alarm for the
           business, so the tile says whose register it is. See the card "Beside the plan". */
        const noCrew = rs.filter(r => (num(r["Foremen Can Work"]) || 0) === 0);
        const noCrewLeads = noCrew.reduce((a, r) => a + (num(r.Leads) || 0), 0);
        const yr = new Date().getFullYear();
        // the coverage line: how much of the state's year-to-date leads the city rows carry
        const stateLeadsYtd = (() => {
          let n = 0;
          rows.forEach(r => { if (r.ym.slice(0, 4) === String(yr) && (!inputs.focus || r.state === inputs.focus)) n += num(r.leads); });
          return n;
        })();
        const allInFocus = CITYALL.filter(r => !inputs.focus || r.State === inputs.focus);
        const allLeads = allInFocus.reduce((a, r) => a + (num(r.Leads) || 0), 0);
        const belowFloor = allInFocus.filter(r => (num(r.Leads) || 0) < C.minLeads)
          .reduce((a, r) => a + (num(r.Leads) || 0), 0);
        const stateChips = [""].concat([...new Set(CITYALL.map(r => r.State).filter(Boolean))].sort())
          .map(st => '<button type="button"' + (inputs.focus === st ? ' class="on"' : "") + ' data-focus="' + esc(st) + '">' + (st || "All") + "</button>").join("");

        const bands = [["0–10 mi", 0, 10], ["10–20 mi", 10, 20], ["20–35 mi", 20, 35], ["35–60 mi", 35, 60], ["60+ mi", 60, 1e9]];
        const lad = bands.map(([label, lo, hi]) => {
          const g = rs.filter(r => { const m = num(r["Miles To Base"]); return r["Nearest Base"] && m >= lo && m < hi; });
          const l = g.reduce((a, r) => a + (num(r.Leads) || 0), 0);
          const b = g.reduce((a, r) => a + (num(r.Booked) || 0), 0);
          const v = g.reduce((a, r) => a + (num(r.Revenue) || 0), 0);
          return { label, cities: g.length, leads: l, booked: b, pct: l ? b / l * 100 : null, rpl: l ? v / l : null };
        }).filter(x => x.leads > 0);
        const maxPct = Math.max(1, ...lad.map(x => x.pct || 0));

        /* HOW THE CITIES ARE COUNTED (ZTZ-80): the five lines that sat above the data are the head's
           "How it's counted" panel now, word for word, refreshed with every repaint of this band */
        HOW_CITY = "Booked here means <b>a closing exists</b> — the same rule as the plan. Distance is <b>straight-line</b> to the nearest active base. Jobs are last-encounter closings placed by the lead's pickup city, so a state total in the plan will not equal the sum of its cities. " +
          (stateLeadsYtd ? "These " + fmtN(rs.length) + " cities carry <b>" + fmtN(leads) + "</b> of the <b>" + fmtN(stateLeadsYtd) + "</b> leads " + (inputs.focus ? esc(inputs.focus) : "all states") + " produced this year; the rest are cities under the " + C.minLeads + "-lead floor (" + fmtN(belowFloor) + " leads), under 5 leads, or with no city name. " : "") +
          (CITYALL.some(r => r["Home Value"] != null) ? "Home values are Zillow's typical value per zip (as of <b>" + esc(String((CITYALL.find(r => r["Home Value As Of"]) || {})["Home Value As Of"] || "").slice(0, 7)) + "</b>), weighted by where the city's leads came from. " : "") +
          "Switch the master to <b>Marketing</b> for lead sources and marketing cost per city. Google Ads spend is <b>measured</b> and shown as 'G $…'; the other channels are estimated from what each source costs per lead. Third-party search volume is not connected — the Keyword Planner upload under Reference is the route.";
        return '<div class="ap2-band"><span class="k">The evidence</span>' +
          '<h2>Which cities produce the work' + (inputs.focus ? " in " + esc(inputs.focus) : "") + "</h2>" +
          '<span class="clock">every city · <b>' + yr + ' year to date</b> · all companies · this pane does not follow the period picker on Capacity check</span></div>' +
          '<div class="ap2-note" style="margin:0 0 10px"><button type="button" class="ap2-golink" data-rs-how="' + PAGE_KEY + '">How the cities are counted</button> — booked means a closing exists; distance is straight-line.</div>' +
          '<div class="ap2-bar"><div class="rs-fld"><span>Focus</span><div class="rs-seg ap2-seg-s" role="group" aria-label="Focus">' + stateChips + "</div></div></div>" +

          /* THE LEDGER IS THE KIT'S KPI ROW (ZTZ-80). The Tuji clause rode the fourth tile's line and ran
             to three lines; it is the note under the row now, word for word. */
          RSC.kpisHtml([
            { label: "Cities", value: fmtN(rs.length),
              sub: fmtN(leads) + " leads · " + fmtN(booked) + " booked (" + (leads ? (booked / leads * 100).toFixed(1) : "—") + "%)" },
            { label: "Revenue", value: esc(money0(rev)), sub: fmtN(jobs) + " jobs · " + money0(leads ? rev / leads : 0) + " per lead" },
            { label: "Leads, no jobs", value: fmtN(untapped.length), tone: untapped.length ? "warn" : "",
              sub: "cities sent " + fmtN(untappedLeads) + " leads and produced no job" },
            { label: "No crew behind them", value: fmtN(noCrew.length), tone: noCrew.length ? "warn" : "",
              sub: fmtN(noCrewLeads) + " leads whose nearest base has nobody on " + (SIS.plan_company || "Zip to Zip") + "'s register" },
          ]) +
          (((SIS.companies || []).length) ? '<div class="ap2-note ap2-led-note">No crew behind them: Delaware\'s are worked by <b>Tuji</b>, which the plan does not dispatch.</div>' : "") +

          '<div class="ap2-grid">' +
          '<div class="panel"><div class="panel-head"><div class="panel-title">Distance, and how much of it is really distance</div></div>' +
            '<div class="ap2-say">Booking rate and revenue per lead by how far the city sits from its nearest base. The gap is real; <b>most of it is not the drive</b> — read the line under the ladder before using it to place a base.</div>' +
            lad.map(x => '<div class="ap2-lad"><span>' + esc(x.label) + '</span>' +
              '<span class="t"><i style="width:' + Math.max(3, (x.pct || 0) / maxPct * 100) + '%"></i></span>' +
              '<span class="v"><b>' + (x.pct == null ? "—" : x.pct.toFixed(1) + "%") + '</b> book</span>' +
              '<span class="v">' + money0(x.rpl) + " / lead</span></div>").join("") +
            '<div class="ap2-note" style="margin-top:8px">' + (lad.length >= 2 && lad[0].pct && lad[lad.length - 1].pct
              ? "A city next to a base books <b>" + (lad[0].pct / lad[lad.length - 1].pct).toFixed(1) + "×</b> better than one at the far end, and earns <b>" + money0(lad[0].rpl) +
                "</b> per lead against <b>" + money0(lad[lad.length - 1].rpl) + "</b>. <b>But that is mostly not the distance.</b> " +
                "Near and far cities are fed by different lead sources, and the sources book differently wherever they land: hold source and job size fixed and the slope falls from " +
                "<b>1.15</b> booking points per 10 miles to <b>0.15</b> — noise. Within any one source the rate is flat from 0 to 60 miles. " +
                "South Jersey sits <b>38.5</b> miles from a base and books <b>17.37%</b>, against <b>17.29%</b> for the rest of New Jersey at <b>18.0</b> miles. " +
                "<b>A nearer base does not win more work</b> — it buys a second job in the day. " + go("apSister", "What a nearer base actually buys")
              : "") + "</div></div>" +

          '<div class="panel"><div class="panel-head"><div class="panel-title">Where we convert badly</div></div>' +
            '<div class="ap2-say">Cities sending 100+ leads, lowest booking first — the places a crew or a campaign pays for itself before a base does.</div>' +
            '<div class="rs-tablewrap"><table data-name="Where we convert badly" class="rs-table"><thead><tr><th>City</th><th class="num">Leads</th><th class="num">Books</th><th class="num">Miles</th><th class="num">Foremen</th></tr></thead><tbody>' +
            rs.filter(r => (num(r.Leads) || 0) >= 100).sort((a, b) => (num(a["Booking Rate"]) || 0) - (num(b["Booking Rate"]) || 0)).slice(0, 8).map(r =>
              '<tr><td class="strong">' + esc(r.City) + ' <span class="ap2-small">' + esc(r.State) + "</span></td>" +
              '<td class="num">' + fmtN(num(r.Leads)) + "</td>" +
              '<td class="num"><b>' + r1(num(r["Booking Rate"])) + "%</b></td>" +
              '<td class="num">' + (r["Nearest Base"] ? r1(num(r["Miles To Base"])) : "—") + "</td>" +
              '<td class="num' + ((num(r["Foremen At Base"]) || 0) === 0 ? ' ap2-warn' : "") + '">' + ((num(r["Foremen At Base"]) || 0) || "none") + "</td></tr>").join("") +
            "</tbody></table></div></div>" +

          '<div class="panel"><div class="panel-head"><div class="panel-title">Where the claims come from</div></div>' +
            '<div class="ap2-say">Claims per 100 jobs done in that city, cities with 10+ jobs. Filed-this-year claims over done-this-year jobs — <a href="#page=claims-analysis">Claims Analysis</a> is the cross-check.</div>' +
            '<div class="rs-tablewrap"><table data-name="Where the claims come from" class="rs-table"><thead><tr><th>City</th><th class="num">Jobs</th><th class="num">Claims</th><th class="num">% of jobs</th><th>Top reason</th><th class="num">Refunded</th><th class="num">Public</th></tr></thead><tbody>' +
            rs.filter(r => (num(r.Jobs) || 0) >= 10).sort((a, b) => (num(b["Claims Per 100 Jobs"]) || 0) - (num(a["Claims Per 100 Jobs"]) || 0)).slice(0, 8).map(r =>
              '<tr><td class="strong">' + esc(r.City) + ' <span class="ap2-small">' + esc(r.State) + "</span></td>" +
              '<td class="num">' + fmtN(num(r.Jobs)) + "</td><td class=\"num\">" + fmtN(num(r.Claims)) + "</td>" +
              '<td class="num"><b>' + r1(num(r["Claims Per 100 Jobs"])) + "%</b></td>" +
              "<td>" + esc(r["Top Claim Reason"] || "—") + "</td>" +
              '<td class="num">' + ((num(r["Claim Refunds"]) || 0) ? money0(num(r["Claim Refunds"])) : '<span class="ap2-small">—</span>') + "</td>" +
              '<td class="num">' + ((num(r["Claims Gone Public"]) || 0) || '<span class="ap2-small">—</span>') + "</td></tr>").join("") +
            "</tbody></table></div></div>" +
          "</div>" +

          '<div class="panel" style="margin-top:12px"><div class="panel-head"><div class="panel-title">The master</div>' +
            '<div class="rs-spacer"></div><span class="rs-pill" id="apCityCount"></span>' +
            '<button class="rs-btn" id="apDl">Download CSV</button></div>' +
            '<div class="ap2-bar" id="apCityBar"></div>' +
            '<div id="apCityTable" data-noenh></div></div>' +
          '<div id="apWs">' + wsHtml() + "</div>";
      }

      /* THE WHITE SPACE (Giga, 2026-09-15): zips inside the territory that never sent a lead */
      function wsNever() {
        return WSALL.filter(r => (!inputs.focus || r.State === inputs.focus) && num(r["Never A Lead"]) === 1);
      }
      function wsSorted() {
        const k = C.wsSort || "Home Value";
        return wsNever().sort((a, b) => k === "Miles To Base" ? num(a[k]) - num(b[k]) : num(b[k]) - num(a[k]));
      }
      function wsHtml() {
        if (!WSALL.length) return '<div class="panel" style="margin-top:12px"><div class="panel-title">White space</div>' +
          '<div class="ap2-say">The territory table (mart_area_whitespace) has not been built yet — it arrives with the next data refresh.</div></div>';
        const inF = WSALL.filter(r => !inputs.focus || r.State === inputs.focus);
        const k = C.wsSort || "Home Value", rs = wsSorted();
        const hasAcs = WSALL.some(r => r["Movers Per Year"] != null), hasHv = WSALL.some(r => r["Home Value"] != null);
        const d = '<span class="ap2-small">—</span>';
        const btn = (key, label) => '<button class="' + (k === key ? "on" : "") + '" data-wssort="' + esc(key) + '">' + label + "</button>";
        return '<div class="panel" style="margin-top:12px"><div class="panel-head"><div class="panel-title">White space — within 35 miles of a depot, no lead in two years</div>' +
          '<div class="rs-spacer"></div><span class="rs-pill">' + fmtN(rs.length) + " of " + fmtN(inF.length) + ' zips</span>' +
          '<button class="rs-btn" id="apWsDl">Download CSV</button></div>' +
          '<div class="ap2-say">Every zip within <b>35 straight-line miles</b> of an active depot' + (inputs.focus ? " in " + esc(inputs.focus) : "") +
            " that has not sent a single lead in two years — where to start next season. " +
            (hasHv ? "Home value is Zillow's typical value for the zip. " : "") +
            (hasAcs ? "People moving per year = the Census population × the share of people (aged 1 and over) who moved in the last year — people, not households. " : "Census income and movers per year appear once a Census API key is connected. ") + "</div>" +
          '<div class="rs-seg" style="margin:0 0 10px">' + btn("Home Value", "Highest home value") + btn("Miles To Base", "Closest") +
            (hasAcs ? btn("Movers Per Year", "Most people moving") : "") + "</div>" +
          '<div class="rs-tablewrap" data-nocsv><table data-name="White space" class="rs-table"><thead><tr><th>Zip</th><th>Town</th><th>County</th><th>St</th><th>Base</th>' +
            '<th class="num">Miles</th><th class="num">Home value</th><th class="num">12 months</th>' +
            (hasAcs ? '<th class="num">Income</th><th class="num">People moving / yr</th>' : "") + "</tr></thead><tbody>" +
          rs.map(r => "<tr><td>" + esc(r.Zip) + '</td><td class="strong">' + esc(r.City || "—") + '</td><td class="muted">' + esc(r.County || "—") + "</td>" +
            "<td>" + esc(r.State) + "</td><td>" + esc(r["Nearest Base"] || "—") + '</td><td class="num">' + r1(num(r["Miles To Base"])) + "</td>" +
            '<td class="num">' + (r["Home Value"] != null ? money0(num(r["Home Value"])) : d) + "</td>" +
            '<td class="num">' + (r["Home Value Change Pct"] != null ? sgnPct(num(r["Home Value Change Pct"])) : d) + "</td>" +
            (hasAcs ? '<td class="num">' + (r["Median Income"] != null ? money0(num(r["Median Income"])) : d) + '</td><td class="num">' + (r["Movers Per Year"] != null ? fmtN(num(r["Movers Per Year"])) : d) + "</td>" : "") +
            "</tr>").join("") + "</tbody></table></div>" +
          (rs.length > 40 ? '<div class="ap2-note" style="margin-top:6px">The top 40 are shown — the CSV has all ' + fmtN(rs.length) + ".</div>" : "") + "</div>";
      }
      // the panel's own CSV carries every column of the territory table, not the rendered ones
      function wsCsv() {
        const cols = RS.DATASETS.area_whitespace.cols.slice();
        const cell = x => { let s = String(x == null ? "" : x); if (/^[=+\-@]/.test(s)) s = " " + s; return '"' + s.replace(/"/g, '""') + '"'; };
        const lines = [cols.map(cell).join(",")].concat(wsSorted().map(r => cols.map(c => cell(r[c])).join(",")));
        const blob = new Blob(["\ufeff" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
        const a = document.createElement("a"); a.href = URL.createObjectURL(blob);
        a.download = "Seasonal Planning - white space" + (inputs.focus ? " - " + inputs.focus : "") + ".csv"; a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      }
      function wireWs() {
        host.querySelectorAll("#apWs [data-wssort]").forEach(el => el.onclick = () => {
          C.wsSort = el.dataset.wssort; save(); const w = host.querySelector("#apWs"); if (w) { w.innerHTML = wsHtml(); wireWs(); } });
        const dl = host.querySelector("#apWsDl"); if (dl) dl.onclick = wsCsv;
        enhanceTables();
      }

      /* THE MARKETING VIEW of the same rows: where the leads come from, what they cost (estimated), the outside signals */
      function mktTableHtml(pageRows, th, pages) {
        const d = '<span class="ap2-small">—</span>';
        return '<div class="rs-tablewrap"><table data-name="Cities we convert badly" class="rs-table"><thead><tr>' +
          th("City", "City") + th("St", "State") + th("Leads", "Leads", "num") + th("Book %", "Booking Rate", "num") +
          th("Revenue", "Revenue", "num") + th("$/lead", "Revenue Per Lead", "num") + th("Lead sources", "Lead Source Mix") +
          th("Ad cost", "Est Ad Cost", "num") + th("Revenue / ad $", "Est Revenue Per Ad Dollar", "num") +
          th("Organic clicks", "Organic Clicks", "num") + th("Organic pos.", "Organic Position", "num") +
          th("Per 1,000 searches", "Organic Clicks Per 1000 Searches", "num") +
          th("Home value", "Home Value", "num") + th("12 months", "Home Value Change Pct", "num") +
          th("Income", "Median Income", "num") + th("People moved last yr", "Mover Rate", "num") + th("Wealth", "Wealth Tier") +
          "</tr></thead><tbody>" + pageRows.map(r => "<tr>" +
            '<td class="strong">' + esc(r.City) + (lnj(r) === 1 ? ' <span class="rs-pill warn">no jobs</span>' : "") + "</td><td>" + esc(r.State) + "</td>" +
            '<td class="num">' + fmtN(num(r.Leads)) + '</td><td class="num">' + r1(num(r["Booking Rate"])) + "%</td>" +
            '<td class="num">' + money0(num(r.Revenue)) + '</td><td class="num">' + money0(num(r["Revenue Per Lead"])) + "</td>" +
            '<td class="muted" style="white-space:nowrap">' + esc(r["Lead Source Mix"] || "—") + "</td>" +
            '<td class="num">' + (adCost(r) ? money0(adCost(r)) + adBadge(r) : d) + "</td>" +
            '<td class="num">' + (adPerDollar(r) != null ? "$" + adPerDollar(r).toFixed(1) : d) + "</td>" +
            // organic (2026-09-24): FLOORS -- only a search naming the city can be placed in it
            '<td class="num">' + (r["Organic Clicks"] != null ? fmtN(num(r["Organic Clicks"])) : d) + "</td>" +
            '<td class="num">' + (r["Organic Position"] != null ? r1(num(r["Organic Position"])) : d) + "</td>" +
            '<td class="num">' + (r["Organic Clicks Per 1000 Searches"] != null ? num(r["Organic Clicks Per 1000 Searches"]).toFixed(2) : d) + "</td>" +
            '<td class="num">' + (r["Home Value"] != null ? money0(num(r["Home Value"])) : d) + "</td>" +
            '<td class="num">' + (r["Home Value Change Pct"] != null ? sgnPct(num(r["Home Value Change Pct"])) : d) + "</td>" +
            '<td class="num">' + (r["Median Income"] != null ? money0(num(r["Median Income"])) : d) + "</td>" +
            '<td class="num">' + (r["Mover Rate"] != null ? (num(r["Mover Rate"]) * 100).toFixed(1) + "%" : d) + "</td>" +
            "<td>" + esc(r["Wealth Tier"] || "—") + "</td></tr>").join("") +
          "</tbody></table></div>" +
          '<div class="ap2-note" style="margin-top:6px">Estimated ad cost = the city\'s leads by source × that source\'s company-wide cost per lead over the last 12 months (card spend ÷ leads). No spend we hold has geography, so this is an estimate, not measured spend. Revenue per lead is a yield, not a return. Wealth tier = the city\'s home-value fifth among these cities.</div>' +
          '<div class="ap2-note" style="margin-top:6px"><b>Organic</b> = clicks from Google searches for movers that <b>name the city</b> (Search Console), their average position (blank under 100 impressions: too few searches to mean anything), and those clicks per 1,000 Keyword Planner searches in the same months. These are <b>floors</b>, not demand: Google hides about 45% of clicks and never says where the searcher was, so most cities read 0–5. Search volume stays the demand number; Organic Search (Marketing) has the detail.</div>' +
          '<div class="ap2-pager"><span>page ' + (C.page + 1) + " of " + pages + "</span>" +
          '<button class="rs-btn" data-pg="prev"' + (C.page <= 0 ? " disabled" : "") + '>‹ Prev</button>' +
          '<button class="rs-btn" data-pg="next"' + (C.page >= pages - 1 ? " disabled" : "") + '>Next ›</button></div>';
      }

      function cityTableHtml() {
        const rs = cityRows();
        const sorted = rs.slice().sort((a, b) => {
          const x = a[C.sort], y = b[C.sort];
          const nx = num(x), ny = num(y);
          const cmp = (x != null && y != null && !isNaN(parseFloat(x)) && !isNaN(parseFloat(y)))
            ? nx - ny : String(x || "").localeCompare(String(y || ""));
          return C.desc ? -cmp : cmp;
        });
        C.page = Math.min(C.page, Math.max(0, Math.ceil(sorted.length / C.pageSize) - 1));
        const pageRows = sorted.slice(C.page * C.pageSize, (C.page + 1) * C.pageSize);
        const pages = Math.max(1, Math.ceil(sorted.length / C.pageSize));
        const th = (label, key, cls) => '<th class="ap2-th ' + (cls || "") + (C.sort === key ? " on" : "") + '" data-sort="' + esc(key) + '">' +
          esc(label) + (C.sort === key ? (C.desc ? " ↓" : " ↑") : "") + "</th>";
        const cnt = host.querySelector("#apCityCount"); if (cnt) cnt.textContent = fmtN(sorted.length) + " cities";
        if (C.mode === "marketing") return mktTableHtml(pageRows, th, pages);
        return '<div class="rs-tablewrap"><table data-name="City master" class="rs-table"><thead><tr>' +
          th("City", "City") + th("St", "State") + th("County", "County") +
          th("Leads", "Leads", "num") + th("90d", "Leads 90d", "num") + th("Booked", "Booked", "num") + th("Book %", "Booking Rate", "num") +
          th("Jobs", "Jobs", "num") + th("Revenue", "Revenue", "num") + th("$/lead", "Revenue Per Lead", "num") +
          th("Ticket", "Avg Ticket", "num") + th("Quote", "Avg Quote", "num") + th("CF", "Avg CF", "num") +
          th("Base", "Nearest Base") + th("Miles", "Miles To Base", "num") + th('Foremen<small> based / can work</small>', "Foremen At Base", "num") +
          th("Claims", "Claims", "num") + th("% of jobs", "Claims Per 100 Jobs", "num") +
          "</tr></thead><tbody>" + pageRows.map(r => '<tr>' +
            '<td class="strong">' + esc(r.City) + (lnj(r) === 1 ? ' <span class="rs-pill warn">no jobs</span>' : "") + "</td>" +
            "<td>" + esc(r.State) + '</td><td class="muted">' + esc(r.County || "—") + "</td>" +
            '<td class="num">' + fmtN(num(r.Leads)) + '</td><td class="num">' + fmtN(num(r["Leads 90d"])) + "</td>" +
            '<td class="num">' + fmtN(num(r.Booked)) + '</td><td class="num">' + r1(num(r["Booking Rate"])) + "%</td>" +
            '<td class="num">' + fmtN(num(r.Jobs)) + '</td><td class="num">' + money0(num(r.Revenue)) + "</td>" +
            '<td class="num">' + money0(num(r["Revenue Per Lead"])) + '</td><td class="num">' + money0(num(r["Avg Ticket"])) + "</td>" +
            '<td class="num">' + (r["Avg Quote"] ? money0(num(r["Avg Quote"])) : '<span class="ap2-small">—</span>') + "</td>" +
            '<td class="num">' + (r["Avg CF"] ? fmtN(num(r["Avg CF"])) : '<span class="ap2-small">—</span>') + "</td>" +
            "<td>" + esc(r["Nearest Base"] || "—") + "</td>" +
            '<td class="num">' + (r["Nearest Base"] ? r1(num(r["Miles To Base"])) : '<span class="ap2-small">—</span>') + "</td>" +
            '<td class="num">' + ((num(r["Foremen At Base"]) || 0) || '<span class="ap2-small">0</span>') + ' <span class="ap2-small">/ ' + (num(r["Foremen Can Work"]) || 0) + "</span>" +
              (r["Foremen From"] && r["Foremen From"] !== r["Nearest Base"] ? ' <span class="ap2-small">· ' + esc(r["Foremen From"]) + "</span>" : "") + "</td>" +
            '<td class="num">' + ((num(r.Claims) || 0) || '<span class="ap2-small">—</span>') + "</td>" +
            '<td class="num">' + ((num(r.Claims) || 0) ? r1(num(r["Claims Per 100 Jobs"])) + "%" : '<span class="ap2-small">—</span>') + "</td></tr>").join("") +
          "</tbody></table></div>" +
          '<div class="ap2-pager"><span>page ' + (C.page + 1) + " of " + pages + "</span>" +
          '<button class="rs-btn" data-pg="prev"' + (C.page <= 0 ? " disabled" : "") + '>‹ Prev</button>' +
          '<button class="rs-btn" data-pg="next"' + (C.page >= pages - 1 ? " disabled" : "") + '>Next ›</button></div>';
      }

      function mountCityBar() {
        const bar = host.querySelector("#apCityBar"); if (!bar) return;
        bar.innerHTML = "";
        const fld = (label, el) => { const w = document.createElement("div"); w.className = "rs-fld";
          w.innerHTML = "<span>" + label + "</span>"; w.appendChild(el); return w; };
        const seg = (opts, cur, set) => {
          const s = document.createElement("div"); s.className = "rs-seg";
          opts.forEach(([v, label]) => {
            const b = document.createElement("button"); b.textContent = label;
            if (cur === v) b.className = "on";
            b.onclick = () => { set(v); C.page = 0; save(); repaintCity(); };
            s.appendChild(b);
          });
          return s;
        };
        bar.appendChild(fld("View", seg([["planning", "Planning"], ["marketing", "Marketing"]], C.mode || "planning", v => { C.mode = v; })));
        if (CITYSEASON.length) bar.appendChild(fld("Window", seg([["ytd", "Year to date"], ["season", "Season (May–Aug)"]], C.window || "ytd", v => { C.window = v; CITYALL = v === "season" ? CITYSEASON : CITYYTD; })));
        bar.appendChild(fld("Show", seg([["all", "All"], ["working", "We work there"], ["untapped", "Leads, no jobs"], ["far", "25+ miles out"]], C.view, v => { C.view = v; })));
        bar.appendChild(fld("Min leads", seg([[5, "5"], [20, "20"], [50, "50"], [100, "100"]], C.minLeads, v => { C.minLeads = v; })));
        const q = document.createElement("input");
        q.className = "ap2-in"; q.placeholder = "find a city or county…"; q.value = C.q; q.style.flex = "0 1 240px";
        q.oninput = () => { clearTimeout(qTimer); qTimer = setTimeout(() => { C.q = q.value; C.page = 0; C._focus = 1; save(); repaintCity(); }, 300); };
        bar.appendChild(q);
        if (C._focus) { C._focus = 0; q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
      }

      function dlCsv() {
        const cols = RS.DATASETS.area_master.cols.slice();
        const rs = cityRows().slice().sort((a, b) => {
          const x = a[C.sort], y = b[C.sort]; const nx = num(x), ny = num(y);
          const cmp = (!isNaN(parseFloat(x)) && !isNaN(parseFloat(y))) ? nx - ny : String(x || "").localeCompare(String(y || ""));
          return C.desc ? -cmp : cmp; });
        const cell = x => { let s = String(x == null ? "" : x); if (/^[=+\-@]/.test(s)) s = " " + s;
          return '"' + s.replace(/"/g, '""') + '"'; };
        const lines = [cols.map(cell).join(",")].concat(rs.map(r => cols.map(c => cell(r[c])).join(",")));
        const blob = new Blob(["﻿" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
        const a = document.createElement("a"); a.href = URL.createObjectURL(blob);
        a.download = "Seasonal Planning - cities" + (inputs.focus ? " - " + inputs.focus : "") + ".csv"; a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      }

      /* ================= BAND C ================= */
      const R = model.research || {};
      function researchHtml(c) {
        if (!R.states) return "";
        const planned = Object.fromEntries(c.perBase.map(r => [r.st, r.foremen]));
        return '<div class="ap2-cards">' +
          Object.entries(R.states).map(([st, v]) => {
            const comp = (R.competitors || {})[st];
            const hot = /unmined|strongest/i.test(String(v.case || "")) && !(planned[st] > 0);
            return '<div class="ap2-card' + (hot ? " hot" : "") + '"><h5>' + esc(st) +
              ' <span class="rs-pill">' + fmtN((P.S[st] || {}).qualified || 0) + " qualified · " + esc(P.label) + "</span></h5>" +
              '<div class="case">' + esc(v.case) + "</div>" + '<div class="towns">' + esc(v.towns) + "</div>" +
              (hot ? '<div class="ap2-tension">The plan sends this area 0 crews — the strongest outside case on the board is unstaffed.</div>' : "") +
              '<div class="foot"><span>yard ' + (((R.depots || {})[st]) ? money(R.depots[st]) + "/mo" : "—") + "</span>" +
              "<span>3BR move " + (comp ? money(comp[0]) : "—") + "</span>" +
              "<span>crew " + (comp ? money(comp[1]) + "/hr" : "—") + "</span></div></div>";
          }).join("") + "</div>" +
          '<div class="ap2-note" style="margin-top:10px">' + esc(R.vintage || "") + ". Licensing per state (a real gate on MD/VA/CT/MA expansion) is in the memo.</div>";
      }
      function trucksHtml() {
        const tc = model.truck_costs_by_year || {}; const t = R.trucks;
        return '<div class="rs-tablewrap"><table data-name="Trucks - rent vs buy" class="rs-table" style="max-width:560px"><thead><tr><th>Year</th><th class="num">Rental</th><th class="num">Financing</th><th class="num">Repair</th></tr></thead><tbody>' +
          Object.entries(tc).map(([y, b]) => '<tr><td class="strong">' + y + (y === String(new Date().getFullYear()) ? " (to date)" : "") + '</td><td class="num">' + money(b.rental) + '</td><td class="num">' + money(b.financing) + '</td><td class="num">' + money(b.repair) + "</td></tr>").join("") +
          "</tbody></table></div>" +
          '<div class="ap2-note" style="margin-top:10px">Owned fleet <b>' + fmtN((model.fleet || {}).owned_trucks) + "</b> · insurance <b>" + money((model.fleet || {}).insurance_yearly_total) + "/yr</b> · parking <b>" + money((model.fleet || {}).parking_monthly_total) + "/mo</b> — the whole vehicles register; the paid-for fleet and per-day economics live on Truck Economics.</div>" +
          (t ? '<div class="ap2-callout"><b>The +2 answer, priced from live market research:</b> a used 26-ft box truck runs <b>' + money(t.used_low) + "–" + money(t.used_high) + "</b> (typical " + money(t.used_typical) + "; fleet sell-offs ~" + money(t.selloff_typical) + "). All-in, one more owned truck ≈ <b>$" + t.owned_truck_year_allin + "/yr</b>. Against a ~$140k/yr rental run-rate, <b>two owned trucks displace renting at better than 2:1</b>.<br><b>Spec:</b> " + esc(t.gvwr_note) + "<br><b>Live candidate:</b> " + esc(t.local_candidate) + ".</div>" : "");
      }
      function seasonHtml() {
        const v = SEASON.votes || {}; const yrs = SEASON.years || {};
        const ynames = Object.keys(yrs).sort();
        return '<div class="ap2-say">The season is the set of months whose jobs reach <b>' + Math.round((SEASON.share || 0.65) * 100) + '%</b> of that year\'s peak month in at least <b>' + (SEASON.min_years || 2) + '</b> of the years that have data for the month. Today that is <b>' + (SEASON.months || []).map(m => MONTH_NAMES[m]).join(", ") + '</b>. The threshold is a Planning Variable.</div>' +
          '<div class="rs-tablewrap"><table data-name="How the season was decided" class="rs-table" style="max-width:720px"><thead><tr><th>Month</th>' + ynames.map(y => '<th class="num">' + y + " (of peak)</th>").join("") + '<th class="num">Votes</th><th>Season</th></tr></thead><tbody>' +
          Object.keys(v).sort((a, b) => a - b).map(m => '<tr><td class="strong">' + MONTH_NAMES[m] + "</td>" +
            ynames.map(y => { const s = ((yrs[y] || {}).share_of_peak || {})[m]; return '<td class="num">' + (s == null ? '<span class="ap2-small">—</span>' : Math.round(s * 100) + "%") + "</td>"; }).join("") +
            '<td class="num">' + v[m][0] + " of " + v[m][1] + "</td><td>" + ((SEASON.months || []).includes(+m) ? '<span class="rs-pill ok">in</span>' : '<span class="rs-pill mute">out</span>') + "</td></tr>").join("") +
          "</tbody></table></div>";
      }

      const card = (eyebrow, h, sub, body, id) =>
        '<div class="panel"' + (id ? ' id="' + id + '"' : "") + '><div class="ap2-eyebrow">' + eyebrow + "</div>" +
        '<div class="panel-title">' + h + "</div>" + (sub ? '<div class="ap2-say">' + sub + "</div>" : "") + body + "</div>";
      const ref = (title, small, body, open) =>
        '<details class="ap2-ref"' + (open ? " open" : "") + "><summary>" + title + (small ? "<small>" + small + "</small>" : "") + "</summary>" + body + "</details>";

      /* ===================== FIVE PANES, ONE CLOCK EACH =====================
         Until 2026-09-20 this page was a single 14,000-px scroll carrying five different jobs — the
         answer for next season, its working, the city evidence, a what-if on a PAST period, and the
         reference. They alternated time bases down the page (2027 → year to date → a past period →
         2027 again), both the plan and the what-if were titled "the plan", and the what-if's numbers
         were the loudest on the first screen: the author of this file misread them himself. Each job
         is now a pane with its period stated in its first line. Panes are rendered ONCE inside the
         same innerHTML string and switched by toggling `hidden`, so every id keeps its place and
         repaintPlan / repaintCity / repaintRank / enhanceTables / the delegated input handler all
         work untouched — a lazily-rendered pane would have meant teaching each of them to cope with
         a missing target. */
      /* HIS ORDER (2026-09-30): "1) Main Variables // the information that controls this analysis
         2) Map 3) the rest of the pages - i dont care about them, group em as you like" */
      /* THREE TABS (his call 2026-10-07: "1 settings for general variables, and the rest of the
         statistics combined in 1 thing" -> Map · Statistics · Settings). The seven old tabs are now
         SECTIONS of Statistics, each its own <details> with a jump bar on top. Their content and ids
         are untouched -- still rendered once, eagerly -- so every repaint, goto and deep link keeps
         working: an old key (tab=cities, showPane("whatif")) opens Statistics at that section. */
      /* TUJI (2026-10-09): its own tab between Statistics and Settings -- Tuji's areas within 100
         miles of Newark, DE. Drawn lazily on first show (tujiShow), never part of the Zip plan. */
      const PANES = [
        { k: "map", label: "Map" },
        { k: "stats", label: "Statistics" },
        { k: "tuji", label: "Tuji" },
        { k: "vars", label: "Settings" },
      ];
      const SECS = [
        { k: "decide", label: "Decisions" },
        { k: "plan", label: null },              // named at render time: FC is declared below this block
        { k: "cities", label: "Cities" },
        { k: "capacity", label: "Capacity check" },
        { k: "whatif", label: "What if" },
        // 2026-10-06: storage was the season's missing piece -- pages/storage-plan.js draws it
        { k: "storage", label: "Storage" },
        { k: "ref", label: "Reference" },
      ];
      const secLabel = x => x.label || ("The " + (FC.year || "next season") + " plan");
      const isSec = key => SECS.some(x => x.k === key);
      const paneOf = key => isSec(key) ? "stats" : PANES.some(x => x.k === key) ? key : "map";
      /* A SAVED OLD TAB (decide, cities...) would reopen on Statistics; the page now opens on the Map.
         One-time: what is saved from here on is "map" / "stats" / "vars". A deep link still wins. */
      if (isSec(inputs.tab)) inputs.tab = "map";
      /* open a Statistics section and bring it to the top of the scroller */
      function openSec(key, scroll) {
        const det = host.querySelector("#apSec-" + key); if (!det) return;
        det.open = true;
        if (!scroll) return;
        const sc = det.closest(".rs-content") || document.scrollingElement;
        const bar = host.querySelector(".ap4-jump");
        const off = (bar ? bar.getBoundingClientRect().height : 0) + 70;
        if (sc) sc.scrollTop = Math.max(0, det.getBoundingClientRect().top - sc.getBoundingClientRect().top + sc.scrollTop - off);
      }
      /* THE ASSUMPTIONS SIT ABOVE THE PANES (2026-09-20), because two of the three move the 2027
         answer — utilization sets how many jobs a foreman does in a month, and leads-per-salesperson
         sizes the desk. They used to live inside the hero of the past-period what-if, three thousand
         pixels below the cards they govern, so the decision cards pointed at "the dial in Band A".
         Never inside a pane, and never re-rendered by repaintPlan(): the cursor must survive typing. */
      function assumeHtml() {
        return '<div class="ap2-assume" id="apAssume">' +
          /* SAY WHICH NUMBER EACH ONE MOVES, and no more: the crew for next season is calibrated on
             the foremen who actually ran each pool (nextCalc, `worked * load / refLoad`), so
             utilization does NOT move it — it sizes the Capacity check. Only the middle dial reaches
             the plan above. */
          '<div class="h"><b>The assumptions this plan runs on</b><br><b>Leads per salesperson</b> sizes the ' +
          esc(String(FC.year || "")) + " sales desk. <b>Utilization</b> and <b>marketing $ per lead</b> size the <b>Capacity check</b> only: next season's crew is calibrated on the foremen who actually ran each depot, and its budget on what a lead really cost last season.</div>" +
          '<div class="ap2-dials" id="apDials">' + dialsHtml() + "</div></div>";
      }
      /* ONE WAY TO SAY "GO THERE" (2026-09-20). Twelve phrases pointed at places by position —
         "the dial in Band A", "the card below", "see the full plan above" — which stopped being true
         the moment anything moved. Every one is now a named jump to an id. */
      const go = (id, t) => '<button type="button" class="ap2-goto" data-goto="' + id + '">' + t + " ↓</button>";
      const note = t => '<div class="ap2-note" style="margin:6px 0 8px">' + t + "</div>";
      const goLink = (id, t) => '<button type="button" class="ap2-golink" data-goto="' + id + '">' + t + "</button>";
      const MON_SHORT = ["", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      // "2027-05-18" -> "18 May 2027": a date a dispatcher reads, not an ISO stamp
      function dayLabel(iso) {
        const m = String(iso || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
        return m ? (+m[3]) + " " + MON_SHORT[+m[2]] + " " + m[1] : String(iso || "");
      }
      /* THE VIEWS ARE THE KIT'S UNDERLINE TABS (ZTZ-80, 13 Nov 2026). Same ids, roles and data-k as the
         dark pills they replace, so showPane / wireTabs / the arrow keys / &tab= work unchanged. The
         rail keeps its sticky 54px box (see .ap2-tabs): three tables pin their header under it. */
      function tabsHtml() {
        const on = paneOf(inputs.tab);
        return '<div class="ap2-tabs">' +
          RSC.tabsHtml(PANES.map(x => ({ id: x.k, label: x.label })), on, "k")
            .replace('class="rs-utabs"', 'class="rs-utabs" id="apTabs" aria-label="Seasonal Planning sections"')
            .replace(/data-k="([\w-]+)"/g, (m, k) => 'id="apTab-' + k + '" aria-controls="apPane-' + k + '" tabindex="' + (k === on ? "0" : "-1") + '" ' + m) +
          "</div>";
      }
      /* ONE DOWNLOAD MENU (2026-10-07): it replaces the three "Download map" buttons (tab bar, plan
         row, map toolbar), "Download plan" and the toolbar's target-zips button. Since ZTZ-80 it is the
         page head's action, on the right of the title. */
      function dlMenuHtml() {
        return '<details class="ap4-dl"><summary class="rs-btn">Download ▾</summary><div class="ap4-dlm">' +
            '<button type="button" id="apPdfMap" title="The totals and the map at zip-code level, on one landscape page — choose Save as PDF">Map (PDF)</button>' +
            '<button type="button" id="apPdf" title="The whole plan as a document">Plan (PDF)</button>' +
            '<button type="button" id="apZipDl" title="The Tier 1 and Tier 2 zip codes of the market picked on the map, under the plan on screen (a new base&#39;s zips count while it is on) -- one zip per line, ready to paste into Google Ads or Meta">Target zips (Tier 1–2)</button>' +
          "</div></details>";
      }
      /* `quiet` is passed by a data-goto jump, which does its own scrolling */
      function showPane(key, quiet) {
        const sec = isSec(key) ? key : null;
        key = paneOf(key);
        host.querySelectorAll(".ap2-pane").forEach(pn => { pn.hidden = pn.dataset.apPane !== key; });
        host.querySelectorAll("#apTabs .rs-utab").forEach(b => { const on = b.dataset.k === key;
          b.classList.toggle("on", on); b.setAttribute("aria-selected", on ? "true" : "false"); b.tabIndex = on ? 0 : -1; });
        inputs.tab = key; save();
        try { history.replaceState(null, "", LOCK ? "#page=target-map" : "#page=area-plan&tab=" + key); } catch (e) {}
        if (!quiet) { const sc = host.closest(".rs-content"); if (sc) sc.scrollTop = 0; }
        /* the dials are for working the plan; the map tab is the one on the screen in the room,
           and a paragraph of assumptions above it is the first thing the eye landed on (2026-09-29) */
        /* LEAFLET SIZES ITSELF FROM THE CONTAINER, and a container in a hidden pane is 0x0 —
           the map draws one grey tile, AND fitBounds clamps to maxZoom, until it is told to
           measure again. Both have to be redone, not just the first. */
        if (key === "map") setTimeout(fitMap, 40);
        /* the Tuji tab reads its own mart the first time it is shown, and its map has the same
           0x0-while-hidden problem as the Map tab's: tujiShow re-measures it on every show */
        if (key === "tuji") tujiShow();
        if (sec) openSec(sec, !quiet);
      }
      /* THE PLAN ON PAPER (2026-09-20). He presents this; a deck needs the decisions and the working,
         not the city evidence or a what-if. printView clones again and never touches the live DOM, so
         the snapshot can be opened up and trimmed freely. */
      function wirePdf() {
        const bm = host.querySelector("#apPdfMap");
        if (bm) bm.onclick = () => { showPane("map"); setTimeout(printMap, 700); };
        const b = host.querySelector("#apPdf"); if (!b) return;
        /* THE PLAN AS A DOCUMENT (2026-10-07, live review: "download / print stuff is not doing its
           job"). It used to clone the whole page -- 73,000 characters, 28 tables, the Map tab's tiles
           with no map, closed sections printed as bare headings, Settings and all of Statistics. Now it
           is built for paper from the same functions the screen uses, four themed pages: the decisions;
           the plan by base with its trucks and storage; the season budget; crews, desk and marketing by
           month. The map is its own download (Map PDF). */
        b.onclick = () => {
          const N = FC.year ? nextCalc() : null;
          const label = PLANS[PLAN_KEY].label + " plan" + (PLAN_EDITED ? " (changed)" : "");
          const basesTbl = () => {
            if (!N) return "";
            if (PLAN) return namedPlanHtml(N);
            const FF = forecastFleet(N) || [];
            return '<table class="rs-table"><thead><tr><th>Base</th><th class="num">Foremen</th><th class="num">Own</th><th class="num">Rent std–busiest</th><th>Storage</th><th class="num">Trucks $/yr</th></tr></thead><tbody>' +
              FF.map(f => "<tr><td>" + esc(f.base) + (f.isNew ? " (new)" : "") + '</td><td class="num">' + fmtN(f.fm) + '</td><td class="num">' + fmtN(f.own) +
                '</td><td class="num">' + (f.rentHi ? fmtN(f.rentStd) + "–" + fmtN(f.rentHi) : "—") + "</td><td>" + esc(STORE_TXT[f.store] || "") + '</td><td class="num">' + money0(f.cost) + "</td></tr>").join("") +
              "</tbody></table>" + fleetNote(FF);
          };
          const doc = document.createElement("div");
          doc.innerHTML = '<div id="ppDecide">' + decisionsHtml() + "</div>" +
            '<div id="ppBases">' + basesTbl() + "</div>" +
            '<div id="ppBudget">' + budgetHtml() + "</div>" +
            '<div id="ppMonths">' + fullPlanHtml() + "</div>";
          /* paper has no buttons: a storage switch prints as its word, a stepper as its number, and the
             truck working that opens on click prints open */
          doc.querySelectorAll("button.ap3-store").forEach(x => { const sp = document.createElement("span"); sp.className = "ap4-pstore"; sp.textContent = x.textContent; x.replaceWith(sp); });
          doc.querySelectorAll("tr.ap4-det").forEach(t => { t.hidden = false; t.removeAttribute("hidden"); });
          doc.querySelectorAll("details").forEach(d => { d.open = true; d.setAttribute("open", ""); });
          RSC.printView({ host: doc, pageCss: "ap-style",
            title: "Seasonal Planning — Season " + (FC.year || "") + " · " + label,
            subtitle: (N ? fmtN(N.tot.jobs) + " jobs · " + fmtN(N.tot.peak) + " foremen · " + fmtN(N.sales.peak) + " salespeople · " + money0(N.tot.mkt) + " marketing · " : "") +
              (SEASON.next && SEASON.next[0] ? ymLabel(SEASON.next[0]) + " – " + ymLabel(SEASON.next[1]) : ""),
            pages: [
              { title: "The decisions — crews, the sales desk, marketing", sel: "#ppDecide" },
              { title: label + " — bases, trucks and storage", sel: "#ppBases" },
              { title: "Season budget", sel: "#ppBudget" },
              { title: "Crews, the desk and marketing, month by month", sel: "#ppMonths" },
            ],
            drop: [".ap2-tt", ".ap2-pager", ".ap2-goto", ".ap2-golink", ".ap2-mpick", ".ap3-fleetin", ".ap4-tg", ".ap4-stp button", "summary"] });
        };
      }
      function wireTabs() {
        const bar = host.querySelector("#apTabs"); if (!bar) return;
        const keys = PANES.map(x => x.k);
        bar.querySelectorAll(".rs-utab").forEach(b => { b.onclick = () => showPane(b.dataset.k); });
        host.querySelectorAll("[data-sec]").forEach(b => { b.onclick = () => openSec(b.dataset.sec, true); });
        host.querySelectorAll("[data-secall]").forEach(b => { b.onclick = () => host.querySelectorAll("details.ap4-sec").forEach(d => { d.open = false; }); });
        host.querySelectorAll(".ap4-dlm button").forEach(b => b.addEventListener("click", () => { const d = b.closest("details"); if (d) d.open = false; }));
        bar.onkeydown = ev => {
          if (!ev.target.classList || !ev.target.classList.contains("rs-utab")) return;
          const i = keys.indexOf(paneOf(inputs.tab)); let n = -1;
          if (ev.key === "ArrowRight") n = (i + 1) % keys.length;
          else if (ev.key === "ArrowLeft") n = (i - 1 + keys.length) % keys.length;
          else if (ev.key === "Home") n = 0;
          else if (ev.key === "End") n = keys.length - 1;
          if (n < 0) return;
          ev.preventDefault(); showPane(keys[n]);
          const btn = bar.querySelector('.rs-utab[data-k="' + keys[n] + '"]'); if (btn) btn.focus();
        };
      }

      /* ================= paint + wiring ================= */
      function stamps() {
        const built = model.built_at || "";
        return '<div class="ap2-stamps"><span>plan mart: ' + esc(rows[0] && rows[0].built_at ? String(rows[0].built_at).slice(0, 16) : "—") +
          "</span><span>model: " + esc(built ? String(built).slice(0, 16) : "same run") +
          "</span><span>city master: nightly</span><span>research: " + esc((R.vintage || "").slice(0, 22)) + "</span></div>";
      }


      /* ------- NEXT SEASON (his 2026-09-16 decisions): jobs by move month from last season x growth,
         foremen for the 90th-percentile day, hire-by two weeks ahead, a crew of foreman + driver +
         helper, one truck per foreman, leads needed a month earlier. Zip to Zip only. ------------ */
      const FC = model.forecast || {};
      const FCS = FC.states || {};
      /* JOBS FOLLOW THE CREWS (ZTZ-174): each pool's jobs per peak crew over the last full season (May-Sep), measured
         by the loader (src/area_plan.py pool_rates) -- {CT|NJ|PA: {year, jobs, peak_crews, rate, months}} */
      const POOL_RATE = model.pool_rate || {};
      // which depot's crews serve a state (his state->depot map 2026-09-15; MD and VA ride PA/DE)
      const POOL_OF = { NJ: "NJ", NY: "NJ", PA: "PA", DE: "PA", MD: "PA", VA: "PA", CT: "CT", MA: "CT", RI: "CT" };
      const POOL_ORDER = ["NJ", "PA", "CT"];
      /* ===================== THE SEASON 2027 TEAM PLAN (ZTZ-180) =====================
         His pick 27 Nov 2026 (~00:10 Tbilisi): "Portal page to match" -- the plan he approved that night (Vault:
         Reporting Portal/Notes/2026-11-25 – Season 2027 plan – team.pdf). His words while it was built:
         "based on crew we should plan number of jobs and then how many leads and then how many sales persons ... if i
         have 3 crew there, they need at least 21-23 jobs a month so they can make enough money to not run away";
         "in june and august - 1 crew may do 25-27 jobs"; "since we change the crew quantities - it should reflect on
         job quantities too - and on marketing expenditures". So, for the MAX plan:
           * THE SEASON IS MAY-SEP, as the plan's (April stays the ramp shoulder).
           * JOBS START FROM THE CREWS. Each pool-month is the lower of two: the crews' target, crews x 22 jobs (26 in
             June and August), never under the pool's own 2026 level a crew (PA 23.8); and 2026's month shape, the
             pool's 2026 May-Sep jobs scaled to the target's season total.
           * A BASE'S JOBS = its crews x its pool's plan per crew, spread over the states of its ground (the zip codes
             nearest to it), so every base runs 21-26 jobs a crew a month. A state's jobs are what the bases bring it.
           * MA, RI, MD AND VA had too few 2026 jobs (27, 2, 31, 6) for a month shape or a revenue per job: they take
             Connecticut's (MA, RI) and Pennsylvania's (MD, VA).
           * Leads and marketing follow the jobs at each state's own leads per job and cost per lead; each (state,
             base) budget is that base's jobs there x the state's marketing per job, and inside it the tiers re-split
             (zipPlan). The desk is 18 salespeople (PLANS.max.desk). */
      const PLAN_SEASON = [5, 6, 7, 8, 9];
      const CREW_MONTH = { 5: 22, 6: 26, 7: 22, 8: 26, 9: 22 };
      const THIN_SRC = { MA: "CT", RI: "CT", MD: "PA", VA: "PA" };
      const DESK_TODAY = model.desk_today || null;
      const planOn = () => SC.kind === "plan" && !!PLAN;
      const planShoulder = (ym, r0) => planOn() ? PLAN_SEASON.indexOf(+String(ym).slice(5, 7)) < 0 : !!(r0 && r0.shoulder);
      const BASE_MI = 50;               // a zip further than this from every base of its branch goes to its state's home base
      /* the plan's bases, with where they stand: a register base where the register has it, a placed site by its own
         coordinates, a candidate (Montgomery) by the candidate's */
      function planSites() {
        if (!PLAN) return [];
        const out = [];
        PLAN.groups.forEach(g => g.sites.forEach(x => {
          if (!(x.fm > 0)) return;
          let la = x.la, lo = x.lo;
          if (la == null && x.cand) { const c = NB_CANDS.find(q => q.label === x.cand); if (c) { la = c.la; lo = c.lo; } }
          if (la == null) { const r = REG_BASES.find(b => b.label === g.base); if (r) { la = r.la; lo = r.lo; } }
          if (la == null) return;
          out.push({ key: x.cand || g.base, x, g, pool: g.pool, fm: x.fm, la: +la, lo: +lo,
                     name: x.place || x.name.split(" · ")[0].replace(/ [A-Z]{2}$/, ""),
                     ny: g.states.indexOf("NY") >= 0, li: !!x.li, home: x.home || [] });
        }));
        return out;
      }
      const onLongIsland = a => a.State === "NY" && (a.County === "Nassau" || a.County === "Suffolk");
      /* each zip's base in the plan (the Season 2027 plan's rule): the nearest base of its own branch -- the CT pool's
         bases work CT, MA and RI and nothing else; Farmingdale takes Nassau and Suffolk, and only those; the NY bases
         work New York only (no crossing the harbor into New Jersey); past 50 miles the state's home base */
      function zipBases(sites) {
        const home = {}; sites.forEach(x => x.home.forEach(st => { if (!home[st]) home[st] = x.key; }));
        sites.forEach(x => x.g.states.forEach(st => { if (!home[st]) home[st] = x.key; }));
        const out = {};
        AREA.forEach(a => {
          if (a.Level !== "Zip" || !SERVICE_AREAS.includes(a.State)) return;
          const k = POOL_OF[a.State] === "CT";
          let cand = sites.filter(x => (x.pool === "CT") === k);
          if (a.State === "NY") { const li = onLongIsland(a);
            cand = li ? (cand.some(x => x.li) ? cand.filter(x => x.li) : cand.filter(x => x.ny)) : cand.filter(x => !x.li); }
          else cand = cand.filter(x => !x.ny);
          let best = null, bd = Infinity;
          if (num(a.Latitude)) cand.forEach(x => { const d = miBetween(num(a.Latitude), num(a.Longitude), x.la, x.lo); if (d < bd) { bd = d; best = x.key; } });
          out[a["Area Key"]] = best && bd <= BASE_MI ? best : (home[a.State] || best);
        });
        return { zip: out, home };
      }
      /* the crews set the jobs: the pool-month plan, the bases' months and each state's months. Null when the model has
         no 2026 month shape for a pool (then the plan keeps ZTZ-174's one factor a pool). */
      let PLAN_CF = null;
      function planCrewsFirst(P0) {
        const yr = +FC.year, crews = SC.crews || {};
        if (!yr) return null;
        const ymOf = m => yr + "-" + String(m).padStart(2, "0"), yms = PLAN_SEASON.map(ymOf);
        const pools = {};
        for (const pk of POOL_ORDER) {
          const R = POOL_RATE[pk], c = crews[pk];
          if (!R || !(R.rate > 0) || !(c > 0) || !R.jobs_by_month) return null;
          const floor = R.rate / ((R.months || PLAN_SEASON).length || 5);
          const per = PLAN_SEASON.map(m => Math.max(CREW_MONTH[m], floor));
          const target = per.map(v => Math.round(c * v));
          const shape = PLAN_SEASON.map(m => num(R.jobs_by_month[R.year + "-" + String(m).padStart(2, "0")]));
          const T = target.reduce((a, v) => a + v, 0), S = shape.reduce((a, v) => a + v, 0);
          const season = shape.map(v => S > 0 ? T * v / S : null);
          const plan = target.map((t, i) => season[i] != null ? Math.min(t, season[i]) : t);
          pools[pk] = { crews: c, per, target, season, plan, binds: plan.map((v, i) => v < target[i] - 1e-9 ? "season" : "crews"),
                        byYm: Object.fromEntries(yms.map((ym, i) => [ym, plan[i]])), floor };
        }
        // the forecast's cells (new bases' jobs inside), the thin states in their source's month shape
        const fc = {}, raw = {};
        P0.rows.forEach(r => { fc[r.st] = {}; raw[r.st] = {}; r.cells.forEach(c => { fc[r.st][c.ym] = c.jobs || 0; raw[r.st][c.ym] = c.jobs || 0; }); });
        const s5 = (o, st) => yms.reduce((a, ym) => a + (((o[st] || {})[ym]) || 0), 0);
        Object.keys(THIN_SRC).forEach(st => { const src = THIN_SRC[st]; if (!fc[st] || !raw[src]) return;
          const t = s5(raw, st), ts = s5(raw, src); if (ts > 0) yms.forEach(ym => { fc[st][ym] = t * raw[src][ym] / ts; }); });
        // each pool-month's plan split between its states as the forecast splits that month
        const s3 = {};
        P0.rows.forEach(r => { const pk = POOL_OF[r.st]; if (!pools[pk]) return;
          s3[r.st] = yms.reduce((a, ym) => { const pt = P0.rows.filter(x => POOL_OF[x.st] === pk).reduce((b, x) => b + (fc[x.st][ym] || 0), 0);
            return a + (pt > 0 ? pools[pk].byYm[ym] * (fc[r.st][ym] || 0) / pt : 0); }, 0); });
        // the ground: each state's jobs go to its zips' bases in the zips' job shares
        const sites = planSites(), ZB = zipBases(sites), shareG = {};
        AREA.forEach(a => { const k = a.Level === "Zip" ? ZB.zip[a["Area Key"]] : null; if (!k) return;
          const o = shareG[a.State] = shareG[a.State] || {}; o[k] = (o[k] || 0) + num(a["State Job Share"]); });
        Object.keys(shareG).forEach(st => { const t = Object.values(shareG[st]).reduce((a, v) => a + v, 0);
          Object.keys(shareG[st]).forEach(k => { shareG[st][k] = t > 0 ? shareG[st][k] / t : 0; }); });
        sites.forEach(x => {
          const w = {}; Object.keys(shareG).forEach(st => { const v = (shareG[st][x.key] || 0) * (s3[st] || 0); if (v > 0) w[st] = v; });
          const t = Object.values(w).reduce((a, v) => a + v, 0);
          x.ground = {}; Object.keys(w).forEach(st => { x.ground[st] = w[st] / t; });
          x.months = Object.fromEntries(yms.map(ym => [ym, x.fm * pools[x.pool].byYm[ym] / pools[x.pool].crews]));
          x.jobs = yms.reduce((a, ym) => a + x.months[ym], 0);
          x.perCrew = x.jobs / x.fm / yms.length;
        });
        // a state's months are what the bases bring it
        const F = {};
        sites.forEach(x => Object.keys(x.ground).forEach(st => { const o = F[st] = F[st] || {};
          yms.forEach(ym => { o[ym] = (o[ym] || 0) + x.months[ym] * x.ground[st]; }); }));
        /* the cells before the new bases' own jobs: nextCalc adds those on top, spread in the cells' own shape, so the
           season months are set to F x (season - their jobs) / season, and April keeps its forecast ratio to May */
        const set = {}, apr = yr + "-04";
        P0.rows.forEach(r => { const f = F[r.st]; if (!f) { if (pools[POOL_OF[r.st]]) set[r.st] = Object.fromEntries(r.cells.map(c => [c.ym, 0])); return; }
          const tot = yms.reduce((a, ym) => a + (f[ym] || 0), 0);
          const nb = r.cells.filter(c => !c.shoulder).reduce((a, c) => a + (c.nbJobs || 0), 0);
          const k = tot > 0 ? Math.max(0, tot - nb) / tot : 0, o = {};
          yms.forEach(ym => { o[ym] = (f[ym] || 0) * k; });
          const src = raw[THIN_SRC[r.st]] ? THIN_SRC[r.st] : r.st, may = yr + "-05";
          if (raw[src] && raw[src][apr] != null) o[apr] = raw[src][may] > 0 ? o[may] * raw[src][apr] / raw[src][may] : 0;
          set[r.st] = o; });
        return { pools, sites, zip: ZB.zip, home: ZB.home, shareG, s3, F, set, yms };
      }
      /* ZIP BY ZIP (ZTZ-180): the jobs and the marketing of every zip under the plan. A (state, base) cell's budget is
         that base's jobs in the state x the state's marketing per job; inside the cell the zips start from their share
         of the state's leads (the split the page used alone until now) and the tiers re-split it, the cell's money
         unchanged (his question 26 Nov: "why do we promote area 3 or 4? ... why dont we focus on lvl 1 and 2?"):
           Tier 4 gets no paid ads; Tier 3 keeps 60%; the freed money goes to Tier 1 up to +30%, then Tier 2 up to +30%,
           then to both pro rata -- unless the cell's Tier 1-2 zips had under 50 jobs in 12 months, when the rest is
           held as the base's reserve (released May-June where the leads come in). */
      const TIER_CUT3 = 0.40, TIER_CAP = 0.30, TIER_MIN_JOBS = 50;
      const planBaseName = k => { const x = PLAN_CF && PLAN_CF.sites.find(q => q.key === k); return x ? x.name : String(k || ""); };
      function zipPlan(N) {
        if (!N || !N.planned || !PLAN_CF) return null;
        if (N._zp) return N._zp;
        const C = PLAN_CF, out = { z: {}, reserve: {}, reserveTot: 0, moved: 0, cells: {} };
        const rowOf = {}; N.rows.forEach(r => { rowOf[r.st] = r; });
        const stB = {}; N.rows.forEach(r => { const c = N.mkt.cplOf(r.st); stB[r.st] = c != null ? r.leads * c : 0; });
        const zips = AREA.filter(a => a.Level === "Zip" && SERVICE_AREAS.includes(a.State) && C.zip[a["Area Key"]]);
        // the jobs: each cell's jobs over its zips by their job share
        const cellJ = {}, jsh = {};
        C.sites.forEach(x => Object.keys(x.ground).forEach(st => { cellJ[st + "|" + x.key] = x.jobs * x.ground[st]; }));
        zips.forEach(a => { const ck = a.State + "|" + C.zip[a["Area Key"]]; jsh[ck] = (jsh[ck] || 0) + num(a["State Job Share"]); });
        const zj = {}, zjs = {};
        zips.forEach(a => { const ck = a.State + "|" + C.zip[a["Area Key"]];
          const v = jsh[ck] > 0 ? (cellJ[ck] || 0) * num(a["State Job Share"]) / jsh[ck] : 0; zj[a["Area Key"]] = v; zjs[a.State] = (zjs[a.State] || 0) + v; });
        // the marketing: the zips' lead share, then each cell scaled to its base's jobs there, then each state to its budget
        const stJ = {}; Object.keys(cellJ).forEach(ck => { const st = ck.split("|")[0]; stJ[st] = (stJ[st] || 0) + cellJ[ck]; });
        const lsh = {}; zips.forEach(a => { const ck = a.State + "|" + C.zip[a["Area Key"]]; lsh[ck] = (lsh[ck] || 0) + num(a["State Lead Share"]); });
        // a base's sliver (under 0.5%) of another state's budget goes to that state's home base, so no figure is off by one
        const bOf = a => { const k = C.zip[a["Area Key"]], ck = a.State + "|" + k;
          return k !== C.home[a.State] && (lsh[ck] || 0) < 0.005 ? C.home[a.State] : k; };
        const b0 = {}, cb = {};
        zips.forEach(a => { const v = (stB[a.State] || 0) * num(a["State Lead Share"]); b0[a["Area Key"]] = v;
          const ck = a.State + "|" + bOf(a); cb[ck] = (cb[ck] || 0) + v; });
        const cf = {}; Object.keys(cb).forEach(ck => { const st = ck.split("|")[0], j = cellJ[ck];
          cf[ck] = j > 0 && cb[ck] > 0 && stJ[st] > 0 ? (j / stJ[st]) * (stB[st] || 0) / cb[ck] : 1; });
        const ss = {};
        zips.forEach(a => { const v = b0[a["Area Key"]] * cf[a.State + "|" + bOf(a)]; b0[a["Area Key"]] = v; ss[a.State] = (ss[a.State] || 0) + v; });
        zips.forEach(a => { if (ss[a.State] > 0) b0[a["Area Key"]] *= (stB[a.State] || 0) / ss[a.State]; });
        // the tiers inside every cell
        out.byBase = {};
        zips.forEach(a => { const k = bOf(a); out.byBase[k] = (out.byBase[k] || 0) + b0[a["Area Key"]]; });
        const cell = {};
        zips.forEach(a => { const ck = a.State + "|" + bOf(a), t = Math.max(0, Math.min(4, Math.round(num(a.Tier)))) || 0;
          const c = cell[ck] = cell[ck] || { t: [0, 0, 0, 0, 0], j12: 0 }; c.t[t] += b0[a["Area Key"]];
          if (t === 1 || t === 2) c.j12 += num(a["Jobs 12m"]); });
        const mult = {};
        Object.keys(cell).forEach(ck => { const c = cell[ck].t, k = ck.split("|")[1];
          let free = c[4] + TIER_CUT3 * c[3];
          let a1 = Math.min(free, TIER_CAP * c[1]); free -= a1;
          let a2 = Math.min(free, TIER_CAP * c[2]); free -= a2;
          if (free > 1e-6) {
            if (c[1] + c[2] > 0 && cell[ck].j12 >= TIER_MIN_JOBS) { a1 += free * c[1] / (c[1] + c[2]); a2 += free * c[2] / (c[1] + c[2]); }
            else { out.reserve[k] = (out.reserve[k] || 0) + free; out.reserveTot += free; }
          }
          out.moved += c[4] + TIER_CUT3 * c[3];
          mult[ck] = [1, c[1] ? (c[1] + a1) / c[1] : 1, c[2] ? (c[2] + a2) / c[2] : 1, 1 - TIER_CUT3, 0];
          out.cells[ck] = { before: c.slice(), after: c.map((v, t) => v * mult[ck][t]) }; });
        zips.forEach(a => { const key = a["Area Key"], ck = a.State + "|" + bOf(a), t = Math.max(0, Math.min(4, Math.round(num(a.Tier)))) || 0;
          const r = rowOf[a.State];
          out.z[key] = { base: C.zip[key], jobs: zjs[a.State] > 0 && r ? zj[key] * r.jobs / zjs[a.State] : 0,
                         budget0: b0[key], budget: b0[key] * mult[ck][t] }; });
        return (N._zp = out);
      }
      /* THE PLAN GROWS WITH THE LEADS MARKETING BRINGS (2026-09-30). His words: "i dont want less jobs
         then previous season - we need to plan for more", and, asked by how much: "you have to figure
         that out based on marketing". The 3-season average (the default since 22 Sep, because it
         replays closest) plans 1,692 jobs against the 1,783 Season 2026 ran. What marketing actually
         delivered is measurable: the leads that arrived in the season's lead months (the move months
         shifted back by the lead lag) against the same months a season earlier -- 10,014 against
         8,752, +14.4%, on +22% more advertising. So a fourth method, "mkt": every state's last-season
         month x (1 + that growth). ONE company rate, not per state: by state the same comparison
         reads NJ +41%, NY -27%, MA -60%, which is leads being attributed to a different neighbour,
         not markets moving. The rate is a dial on Main variables (blank = measured), because last
         season the jobs did NOT follow the leads (+14% leads, -1% jobs): the target assumes the
         conversion holds, and he should be able to say a different number. */
      const MKT_TREND = (() => {
        const lag = FC.lead_lag_months || 1, yr = +FC.year;
        const core = (FC.season_months || FC.months || []).filter(m => !(FC.shoulders || []).includes(m));
        if (!yr || !core.length) return null;
        const ymOf = (y, m) => { const d = new Date(y, m - 1 - lag, 1); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0"); };
        const sumL = y => core.reduce((a, m) => a + SERVICE_AREAS.reduce((b, st) => b + num(((MS[ymOf(y, m)] || {})[st] || {}).leads), 0), 0);
        const last = sumL(yr - 1), prior = sumL(yr - 2);
        return last > 0 && prior > 0 ? { last, prior, g: last / prior - 1, lastYear: yr - 1 } : null;
      })();
      const METHODS_ALL = (MKT_TREND ? ["mkt"] : []).concat(FC.methods || ["growth"]);
      /* a growth nobody typed is the measured one, never negative: "not less than previous season" */
      const mktGrowth = () => inputs.growthPct != null && isFinite(+inputs.growthPct) && String(inputs.growthPct) !== ""
        ? +inputs.growthPct / 100 : Math.max(0, MKT_TREND ? MKT_TREND.g : 0);
      function nextCalc(opts) {
        const util = (num(inputs.utilization) / 100) || 0.34;
        const perFm = Math.max(1, DAYS_PER_MONTH * util);              // jobs one foreman does in a month
        const crew = FC.crew_per_foreman || { helpers: 1, drivers: 1, trucks: 1 };
        const months = (FC.months || []).map(m => FC.year + "-" + String(m).padStart(2, "0"));
        // the season the plan counts: May-Sep under the MAX plan (ZTZ-180), the model's own season otherwise
        const core = months.filter(ym => !planShoulder(ym, (FCS[Object.keys(FCS)[0]] || { months: {} }).months[ym]));
        // the service areas, plus any other state with a real season (a one-off long-distance job is not a market)
        const sts = seedStates.filter(st => FCS[st]).concat(Object.keys(FCS).filter(st => !seedStates.includes(st) && (FCS[st].season_jobs_last || 0) >= 10).sort());
        const method = METHODS_ALL.includes(inputs.method) ? inputs.method : (MKT_TREND ? "mkt" : (FC.method || "growth"));
        const mktG = method === "mkt" ? mktGrowth() : 0;
        /* "HAVE" IS WHO IS ON THE REGISTER TODAY, NOT WHO RAN LAST SEASON (audit 2026-09-22).
           The hire was peak minus the foremen seen on last season's closings -- 20 -- and four of
           those are Cancelled or Potential on the crew register now. The register has 18 active, so
           the plan was telling dispatch "hire +3" when the gap is +5. He was asked 20 / 23 / 18 and
           answered "i have no idea, what you think?": a hire is measured against the people you can
           put on a truck in May, so it is the register. Last season's count stays where it belongs --
           it CALIBRATES the need (`worked`, below) -- and is printed beside the register figure.
           A typed foreman table, or a model override, still wins. */
        const REG = {}; ((model.depots || {}).bases || []).forEach(b => { REG[b.name] = num(b.foremen); });
        const regAny = Object.values(REG).some(v => v > 0);
        const haveOf = st => { const typed = num((inputs.bases[st] || {}).cur) + num((inputs.bases[st] || {}).add);
          return (regAny && inputs.seed === "measured" && (OVR.bases || {})[st] == null) ? (REG[st] || 0) : typed; };
        const rows = sts.map(st => {
          const s = FCS[st], have = haveOf(st);
          const scM = ((opts && opts.mult) || SC_MULT)[st];      // the What-if scenario's job multiplier (1 = the plan)
          const set = planLive(opts) ? SC_SET[st] : null;        // ZTZ-180: the jobs the plan's crews set, month by month
          const cells = months.map(ym => { const r0 = s.months[ym] || {}; const fc = (method === "mkt" ? (r0.last || 0) * (1 + mktG)
              : ((r0.methods && r0.methods[method] != null) ? r0.methods[method] : (r0.jobs || 0)));
            const jobs = set && set[ym] != null ? set[ym] : fc * (scM != null ? scM : 1);
            const conv = s.conversion; const need = jobs ? Math.ceil(jobs * (r0.headroom || 1) / perFm) : 0;
            return Object.assign({}, r0, { ym, need, jobs, shoulder: planShoulder(ym, r0), leads_needed: conv ? Math.round(jobs / conv) : null }); });
          const coreCells = cells.filter(c => !c.shoulder);
          const peak = Math.max(0, ...coreCells.map(c => c.need));
          const first = coreCells.find(c => c.need > have);
          const jobs = coreCells.reduce((a, c) => a + (c.jobs || 0), 0);
          const leads = coreCells.reduce((a, c) => a + (c.leads_needed || 0), 0);
          /* a state with too few 2026 jobs to measure (MA, RI, MD, VA) takes its source state's revenue a job (ZTZ-180) */
          const src = planOn() && THIN_SRC[st] && FCS[THIN_SRC[st]] ? FCS[THIN_SRC[st]] : s;
          const bill = src.avg_bill != null ? src.avg_bill : s.avg_bill, cost = src.avg_bill != null ? src.avg_expense : s.avg_expense;
          const revenue = bill != null ? jobs * bill : null, expense = cost != null ? jobs * cost : null;
          return { st, s, bill, cost, have, cells, peak, hire: Math.max(0, peak - have), hireBy: first ? first.hire_by : null, jobs, leads, revenue, expense,
                   helpers: Math.ceil(peak * (crew.helpers || 0)), drivers: Math.ceil(peak * (crew.drivers || 0)), trucks: Math.ceil(peak * (crew.trucks || 0)) };
        });
        /* LEADS AND MARKETING DOLLARS ON ONE BASIS, TIED TO THE LEDGER (2026-09-19).
           The first version took "leads needed" = jobs / (booked / QUALIFIED leads) and priced them at
           the Area Master's cost per ANY lead — a third of 2026's leads were marked bad, so it planned
           +12% jobs on 22% less advertising ($279k against $359k actually spent in the same four
           months), and nothing in four seasons of history supports that: advertising per season job
           was $199 / $183 / $186 / $200. His words: "i dont want us to plan on the lower budget".
           Now everything is ALL leads:
             leads needed  = forecast jobs x (all leads that arrived last season / the jobs they fed),
                             per state where the state ran 40+ jobs, the company ratio otherwise;
             $ per lead    = ALL advertising on the ledger in those lead months (Zip to Zip, post cards
                             included) / the leads our states sent in them — so leads x $ adds back to
                             the money that actually left the bank, scaled by the growth in jobs;
             state $/lead  = the Area Master's attributed figure (source mix) RESCALED by one factor so
                             the states add up to that ledger total. No ad spend carries geography, so
                             the split between states stays an attribution; the total is not.
           Post cards are INSIDE the advertising ledger, so they are inside this number: the separate
           post-card line is shown as "of which", never added on top again. */
        const lagM0 = FC.lead_lag_months || 1;
        const shiftYm = (ym, n) => { const d = new Date(+ym.slice(0, 4), +ym.slice(5, 7) - 1 + n, 1);
          return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0"); };
        const lastLeadYm = ym => shiftYm(ym, -12 - lagM0);              // the month last season's leads for this move month arrived
        /* WHAT THE RATIOS ARE MEASURED ON, AND WHAT THEY ARE COMPARED WITH (ZTZ-180). Leads a job, the ledger's $ a
           lead and the per-job floor are measured on the model's own season (May-Aug, `mCore`), as the Season 2027
           plan he approved took them from this page; the plan counts its season May-Sep (`core`), and "last season"
           beside it is the same May-Sep of 2026. Without the plan the two are the same months. */
        const mCore = months.filter(ym => !((((FCS[Object.keys(FCS)[0]] || { months: {} }).months[ym]) || {}).shoulder));
        const coreLeadYms = core.map(lastLeadYm), measLeadYms = mCore.map(lastLeadYm);
        const leadsIn = (st, yms) => yms.reduce((a, m) => a + (((MS[m] || {})[st] || {}).leads || 0), 0);
        const jobsIn = (r, yms) => r.cells.filter(c => yms.indexOf(c.ym) >= 0).reduce((a, c) => a + (c.last || 0), 0);
        const leadsMeasAll = rows.reduce((a, r) => a + leadsIn(r.st, measLeadYms), 0), jobsMeasAll = rows.reduce((a, r) => a + jobsIn(r, mCore), 0);
        const leadsLastAll = rows.reduce((a, r) => a + leadsIn(r.st, coreLeadYms), 0), jobsLastAll = rows.reduce((a, r) => a + jobsIn(r, core), 0);
        const lpjAll = jobsMeasAll ? leadsMeasAll / jobsMeasAll : null;
        rows.forEach(r => { const jm = jobsIn(r, mCore), lm = leadsIn(r.st, measLeadYms);
          r.lpjOwn = jm >= 40 && lm > 0; r.leadsPerJob = r.lpjOwn ? lm / jm : lpjAll; r.leadsMeas = lm;
          r.leadsLast = leadsIn(r.st, coreLeadYms); r.jobsLast = jobsIn(r, core);
          r.cells.forEach(c => { if (r.leadsPerJob != null) c.leads_needed = c.jobs ? Math.round(c.jobs * r.leadsPerJob) : 0; });
          r.leads = r.cells.filter(c => !c.shoulder).reduce((a, c) => a + (c.leads_needed || 0), 0); });
        const spendMeas = measLeadYms.reduce((a, m) => a + ((MKT[m] || {}).ad_spend || 0), 0);
        const spendLast = coreLeadYms.reduce((a, m) => a + ((MKT[m] || {}).ad_spend || 0), 0);
        const CPLA = stateCpl(CITYYTD);              // pinned: Band B's Window toggle is a display choice, never a plan input
        const attrOf = st => CPLA[st] != null ? CPLA[st] : CPLA._all;
        const blendAttr = leadsMeasAll ? rows.reduce((a, r) => a + r.leadsMeas * (attrOf(r.st) || 0), 0) / leadsMeasAll : null;
        const ledgerFull = measLeadYms.length > 0 && measLeadYms.every(m => ((MKT[m] || {}).ad_spend || 0) > 0);
        const cplActual = (ledgerFull && leadsMeasAll > 0) ? spendMeas / leadsMeasAll : null;   // a missing month must not shrink the budget
        const kCal = (cplActual != null && blendAttr) ? cplActual / blendAttr : 1;
        const mkt = { cplActual, spendLast, leadsLast: leadsLastAll, jobsLast: jobsLastAll, lpjAll, k: kCal, blendAttr, coreLeadYms,
                      measured: cplActual != null, cplOf: st => { const a = attrOf(st); return a != null ? a * kCal : cplActual; } };
        /* NEVER BELOW WHAT A JOB HAS COST (2026-09-19). Built state by state, the forecast's state mix
           alone made 2027 cheaper per job than 2026 ($194 against $200): the states forecast to grow
           fastest happen to be the ones whose ATTRIBUTED leads-per-job and cost-per-lead are lowest.
           That saving stands on an attribution — no ad dollar carries a state — while $200 a job is
           the ledger. His words: "we get even more jobs with this, what makes you believe in this".
           So the plan is held at last season's measured advertising per job: when the state build
           comes in under it, every state's leads are lifted by one factor until the season costs
           forecast jobs x last season's $ per job. It only ever lifts; both figures are kept. */
        const planJobsCore = rows.reduce((a, r) => a + r.jobs, 0);
        const builtMkt = rows.reduce((a, r) => a + r.leads * (mkt.cplOf(r.st) || 0), 0);
        /* over the jobs THE PLANNED STATES ran, not every closing: the forecast covers only them, so
           dividing by the national count (a handful of one-off jobs elsewhere) would hold the plan a
           shade UNDER last season's spend scaled by its own growth — the direction he objected to. */
        const perJobLast = (cplActual != null && jobsMeasAll > 0) ? spendMeas / jobsMeasAll : null;
        const floorF = (perJobLast != null && builtMkt > 0) ? Math.max(1, planJobsCore * perJobLast / builtMkt) : 1;
        if (floorF > 1) rows.forEach(r => { r.leadsPerJobBuilt = r.leadsPerJob; if (r.leadsPerJob != null) r.leadsPerJob *= floorF;
          r.cells.forEach(c => { if (c.leads_needed) c.leads_needed = Math.round(c.leads_needed * floorF); });
          r.leads = r.cells.filter(c => !c.shoulder).reduce((a, c) => a + (c.leads_needed || 0), 0); });
        Object.assign(mkt, { perJobLast, builtMkt, floorF, held: floorF > 1.0005 });
        /* NEW BASES GO IN AS EXTRA FORECAST (2026-09-29, see NEW BASES above). A base's launch leads
           become jobs at its state's own leads-per-job -- the rate the plan uses to turn jobs back into
           leads -- spread over the core months in the state's own shape, so the marketing, the desk,
           the pools and the trucks below all carry it. `opts.nb`: "all" (this browser), "confirmed"
           (the official plan), "none", or {without: label} for one base's own contribution.
           AFTER THE MARKETING FLOOR, ON PURPOSE (2026-09-30). It ran before it, so the base's jobs
           changed the one factor that lifts every state's leads -- and switching Montgomery to Yes
           took $2,600 off New Jersey's budget and $600 off Connecticut's ("it deduces the quantities,
           which is strange"). A base in Maryland must not move another state's numbers: the floor is
           now settled on the plan without it, and the base's leads ride on top at the same rate. */
        const nbOut = [];
        nbEffect(nbActive((opts && opts.nb) || "all")).per.forEach(p => {
          const cap = NB_CAP[p.b.label] != null ? NB_CAP[p.b.label] : 1;      // a plan that gives the base fewer crews than its ground needs
          const o = { label: p.b.label, st: p.b.st, opened: p.opened, served: p.served, leadsYr: p.leadsYr,
                      jobs: p.jobsYear1 * cap, jobsFull: p.jobsFull, unplanned: 0, cap };
          Object.entries(p.byState).forEach(([st, jobs0]) => { const jobs = jobs0 * cap;
            const r = rows.find(x => x.st === st);
            if (!r || !(jobs > 0)) { o.unplanned += jobs; return; }
            const cc = r.cells.filter(c => !c.shoulder), b0 = cc.reduce((a, c) => a + (c.jobs || 0), 0);
            cc.forEach(c => { const add = b0 > 0 ? jobs * (c.jobs || 0) / b0 : jobs / cc.length;
              c.jobs = (c.jobs || 0) + add; c.nbJobs = (c.nbJobs || 0) + add;
              if (r.leadsPerJob != null) c.leads_needed = Math.round(c.jobs * r.leadsPerJob); });
            r.jobs = cc.reduce((a, c) => a + (c.jobs || 0), 0);
            r.leads = cc.reduce((a, c) => a + (c.leads_needed || 0), 0);
            if (r.bill != null) r.revenue = r.jobs * r.bill;
            if (r.cost != null) r.expense = r.jobs * r.cost;
            r.nbJobs = (r.nbJobs || 0) + jobs;
          });
          nbOut.push(o);
        });
        /* THE CREW IS PLANNED PER DEPOT POOL, CALIBRATED ON WHAT WORKED (2026-09-19).
           The first version sized each state alone — jobs x busy-day factor / (30 days x utilization),
           rounded up — and asked for 48 foremen for a season forecast at +12% over the 1,795 jobs that
           about 20 regular foremen had just run. Three errors stacked: state peaks were summed though they fall in different months
           and the same crews cover neighbours; the busy-day cushion swung wildly on small states; and
           the utilization measured over WHOLE months (busy days included) was applied again on top of
           the busy-day factor, counting the same peakiness twice.
           Now: states pool on the depot that serves them (his map: NY with NJ, DE with PA, MA with CT;
           MD and VA ride the PA/DE depots), and a pool's need is what it ran last season scaled by its
           busy-day load:   need(month) = worked x load_next(month) / peak load last season,
           load = jobs x busy-day factor summed over the pool. Same jobs, same crews; +28% in NJ, about
           +28% more NJ foremen. `worked` is the measured once-only home count, not the typed cell. */
        const pools = POOL_ORDER.map(pk => {
          const prs = rows.filter(r => (POOL_OF[r.st] || r.st) === pk);
          if (!prs.length) return null;
          const worked = prs.reduce((a, r) => a + num((SEED[r.st] || {})._all), 0);
          const have = prs.reduce((a, r) => a + r.have, 0);
          /* a new base's jobs (c.nbJobs) are left out: that base carries its own crew (below), and
             letting them into the pool re-split the pool's foremen between its states -- which is
             how opening Montgomery took a foreman from Delaware */
          const loadAt = (ym, k) => prs.reduce((a, r) => { const c = r.cells.find(x => x.ym === ym) || {};
            return a + ((num(c[k]) || 0) - (k === "jobs" ? num(c.nbJobs) : 0)) * (c.headroom || 1); }, 0);
          const refLoad = Math.max(0, ...core.map(ym => loadAt(ym, "last")));
          /* THE CREW IS NEVER PLANNED BELOW THE WORK LAST SEASON ACTUALLY RAN (his call 2026-09-22).
             The forecast default moved to the 3-season average the same day, because it is the most
             accurate of the three replayed against 2026 -- but it is accurate in one direction: it
             predicted 1,631 jobs against the 1,779 that happened, and EVERY method came in under.
             Taken literally it plans 4.4% fewer jobs than last season ran, which quietly cut the
             hire from +5 to +2. Fewer crews than last year is the expensive way to be wrong: a
             missing foreman in July is work turned away, while a spare one is a month of wages.
             So the money follows the forecast and the CREW follows the higher of the forecast and
             last season's own month. Both numbers are kept and the page says which is which. */
          const loadFor = ym => Math.max(loadAt(ym, "jobs"), loadAt(ym, "last"));
          const cells = months.map(ym => { const jobs = prs.reduce((a, r) => { const c0 = r.cells.find(x => x.ym === ym) || {}; return a + (c0.jobs || 0) - (c0.nbJobs || 0); }, 0);
            const lastJobs = prs.reduce((a, r) => a + ((r.cells.find(x => x.ym === ym) || {}).last || 0), 0);
            const load = loadFor(ym), fcLoad = loadAt(ym, "jobs");
            const sized = Math.max(jobs, lastJobs);
            const needOf = L => !sized ? 0 : (worked > 0 && refLoad > 0) ? Math.ceil(worked * L / refLoad - 1e-9) : Math.ceil(L / perFm);
            const need = needOf(load), needFc = needOf(fcLoad);
            const any = prs.map(r => r.cells.find(x => x.ym === ym)).find(Boolean) || {};
            return { ym, jobs, lastJobs, need, needFc, floored: need > needFc, shoulder: !core.includes(ym), hire_by: any.hire_by }; });
          const coreCells = cells.filter(c => !c.shoulder);
          const peak0 = Math.max(0, ...coreCells.map(c => c.need));
          const fix = planLive(opts) && SC.targets && SC.targets[pk] != null ? SC.targets[pk] : null;
          const byRate = fix != null && POOL_RATE[pk] && POOL_RATE[pk].rate > 0;   // ZTZ-174: jobs follow the crews
          const peak = fix != null && (fix > peak0 || byRate) ? fix : peak0;       // a named plan: the crews he gave this pool
          const first = coreCells.find(c => c.need > have);
          return { pk, label: prs.map(r => r.st).join(" + "), states: prs.map(r => r.st), worked, have, cells, peak, calibrated: worked > 0 && refLoad > 0,
                   peakFc: Math.max(0, ...coreCells.map(c => c.needFc)), floored: coreCells.some(c => c.floored),
                   hire: Math.max(0, peak - have), hireBy: first ? first.hire_by : null,
                   helpers: Math.ceil(peak * (crew.helpers || 0)), drivers: Math.ceil(peak * (crew.drivers || 0)), trucks: Math.ceil(peak * (crew.trucks || 0)) };
        }).filter(Boolean);
        // trucks beyond the owned fleet are rented for the core months; the rent is shared by each state's trucks
        const T = FC.trucks || {};
        const perDay = T.rental_per_day || 0;
        /* THE POOL'S FOREMEN, PLACED BY STATE (his ask 2026-09-19: "the full plan by states — where, how
           many crews"). A pool's need for a month is shared between its states in proportion to their
           busy-day load, by largest remainder, so the states always add back up to the pool — never a
           rounded-up foreman per state (that is how MA, MD and VA each got a whole crew for five jobs).
           A state's headline number is its share in the POOL'S peak month, so the column sums to the
           pool's peak. MD and VA have no depot: their share is work done FROM the PA/DE depots. */
        const share = (need, loads) => { const tot = loads.reduce((a, x) => a + x, 0); if (!need || !tot) return loads.map(() => 0);
          const q = loads.map(x => need * x / tot), out = q.map(Math.floor); let left = need - out.reduce((a, x) => a + x, 0);
          q.map((x, i) => [x - out[i], i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (left > 0 && loads[i] > 0) { out[i]++; left--; } });
          return out; };
        pools.forEach(q => { const prs = rows.filter(r => q.states.includes(r.st));
          q.cells.forEach(pc => { const loads = prs.map(r => { const c = r.cells.find(x => x.ym === pc.ym) || {};
            return Math.max(num(c.jobs) - num(c.nbJobs), num(c.last)) * (c.headroom || 1); });     // the same basis the pool was sized on
            share(pc.need, loads).forEach((n, i) => { const c = prs[i].cells.find(x => x.ym === pc.ym); if (c) c.fm = n; }); });
          const peakCell = q.cells.filter(c => !c.shoulder).sort((a, b) => b.need - a.need)[0];
          q.peakYm = peakCell ? peakCell.ym : null;
          prs.forEach(r => { const c = r.cells.find(x => x.ym === q.peakYm) || {}; r.fmPeak = c.fm || 0; r.pool = q.label; r.poolKey = q.pk;
            r.fmHelpers = Math.ceil(r.fmPeak * (crew.helpers || 0)); r.fmDrivers = Math.ceil(r.fmPeak * (crew.drivers || 0)); r.fmTrucks = Math.ceil(r.fmPeak * (crew.trucks || 0)); }); });
        /* THE CREW AT EACH NEW BASE (2026-09-30): sized for the jobs the base ADDS, at the rate the
           existing pools run (their foremen at peak per season job), at least one -- and his to
           edit (NB_FM, the - / + on its card). Existing bases keep their plan to the foreman. */
        const poolJobs0 = rows.reduce((a, r) => a + r.jobs - (r.nbJobs || 0), 0), poolPeak0 = pools.reduce((a, q) => a + q.peak, 0);
        const fmPerJob = poolJobs0 > 0 ? poolPeak0 / poolJobs0 : 0;
        nbOut.forEach(o => {
          o.fmSuggested = Math.max(1, Math.ceil(o.jobs * fmPerJob - 1e-9));
          o.fm = NB_FM[o.label] > 0 ? Math.round(NB_FM[o.label]) : o.fmSuggested;
          o.states = o.opened.reduce((a, x) => (a.indexOf(x.a.State) < 0 ? a.concat([x.a.State]) : a), []);
        });
        const nbFm = nbOut.reduce((a, o) => a + o.fm, 0);
        const trucksTot = pools.reduce((a, q) => a + q.trucks, 0) + Math.ceil(nbFm * (crew.trucks || 0));
        /* OWNED AND RENTED, BASE BY BASE (his ask 2026-09-30: "project how many owned vehicles and
           rental vehicles we need per base"). Owned = the ACTIVE trucks on the vehicles register, by
           the state written on each (his pick over the 10 that "worked" last season, which carry no
           base): NJ + NY park at the NJ base, a new base starts with none. His - / + on a card
           (TR_OWN, memory only) moves or buys one. A base rents what its peak needs above what it
           owns -- a spare truck in one base does not cover another. A Planning Variables override
           of the owned count keeps the old company-wide sum. */
        const ownBy = (model.fleet || {}).active_by_state;
        const perBase = !!ownBy && T.owned_source !== "override";
        /* HIS OWNED COUNTS (2026-10-07), the same rule as the plan cards: a pool owns its main base's
           trucks (NJ 3, PA 3, CT 2) plus 1 for every other existing base it holds (NY); a new base
           owns 1. So the budget rents exactly what the cards rent, not "peak minus the register". */
        if (perBase) {
          pools.forEach(q => { q.owned = Math.max(0, TR_OWN[q.pk] != null ? TR_OWN[q.pk] : poolOwn(q.pk)); q.rent = Math.max(0, q.trucks - q.owned); });
          nbOut.forEach(o => { o.trucks = Math.ceil(o.fm * (crew.trucks || 0)); o.owned = Math.max(0, TR_OWN[o.label] != null ? TR_OWN[o.label] : (o.fm > 0 ? 1 : 0)); o.rent = Math.max(0, o.trucks - o.owned); });
        }
        const owned = perBase ? pools.reduce((a, q) => a + q.owned, 0) + nbOut.reduce((a, o) => a + o.owned, 0)
          : T.owned_working != null ? T.owned_working : ((model.fleet || {}).owned_trucks || 0);
        const rentTrucks = perBase ? pools.reduce((a, q) => a + q.rent, 0) + nbOut.reduce((a, o) => a + o.rent, 0)
          : Math.max(0, trucksTot - owned);
        const coreDays = core.reduce((a, ym) => a + new Date(+ym.slice(0, 4), +ym.slice(5, 7), 0).getDate(), 0);
        /* THREE PRICES FOR THE SAME TRUCKS, AND THE PLAN TAKES THE DEAREST (his call 2026-09-20:
           "whichever is the most expensive from this calculations - use that"). They disagree by a
           factor of two and a half, so the page prices all three and shows the two it did not pick:
             every-day    every rented truck held for every season day (what the plan always did)
             measured     last season's actual rental truck-days, scaled by the growth in jobs. It is
                          what the bank was actually charged: $125,400 over 813 truck-days
             monthly      season-long rentals at the depot's monthly rate, about $3,050 a truck
           Budgeting on the highest means the season can never be short of truck money. */
        const jobsPlanAll = rows.reduce((a, r) => a + r.jobs, 0);
        const grow = (jobsLastAll > 0) ? jobsPlanAll / jobsLastAll : 1;   // jobsLastAll: the marketing basis above
        const rentWays = [
          { k: "everyday", label: "every rented truck, every season day",
            usd: rentTrucks * coreDays * perDay,
            how: fmtN(rentTrucks) + " trucks × " + coreDays + " days × " + money0(perDay) },
          { k: "measured", label: "last season's rental days, scaled by the jobs",
            usd: (T.rental_usd_last_season || 0) * grow,
            how: money0(T.rental_usd_last_season || 0) + " over " + fmtN(T.rental_days_last_season || 0) + " truck-days, × " + r1(grow) },
          { k: "monthly", label: "season-long rentals at the monthly rate",
            usd: rentTrucks * (coreDays / 30.44) * (T.enterprise_per_truck_month || 3050),
            how: fmtN(rentTrucks) + " trucks × " + r1(coreDays / 30.44) + " months × " + money0(T.enterprise_per_truck_month || 3050) },
        ].filter(x => x.usd > 0);
        rentWays.sort((a, b) => b.usd - a.usd);
        const rentPick = rentWays[0] || { k: "everyday", usd: 0, label: "", how: "" };
        const rentTotal = rentPick.usd;
        const jobsAll = rows.reduce((a, r) => a + r.jobs, 0);      // rent follows the work, state by state
        /* SALES PAY IS ALREADY INSIDE JOB EXPENSE -- SHOWN, NEVER TAKEN OFF TWICE (his call 2026-09-22).
           On 2026-09-20 it was added as its own line ("add it - yet explain that it includes sales
           commissions and bonuses only"), 7.5% of revenue on top of avg_expense. Two independent
           re-derivations then showed avg_expense is the closing sheet's `Total Expense`, which carries
           the Sales 1/2/3 Salary lines: ops + sales + company tip reproduces it to a $1.19 average
           residual over 1,794 season closings, and the sales lines average $211.59 a job = 7.51% of
           bill. The season's net was understated by about $380k. The figure stays on the page as
           "of which", because he asked to see it -- it just does not leave the gross a second time. */
        const SALES_PCT = FC.sales_pay_pct || 0.075;
        rows.forEach(r => { r.rent = jobsAll ? rentTotal * r.jobs / jobsAll : 0;
          r.salesPay = r.revenue != null ? r.revenue * SALES_PCT : null;      // of which -- inside expense
          r.gross = (r.revenue != null && r.expense != null) ? r.revenue - r.expense - r.rent : null; });
        const sum = k => rows.reduce((a, r) => a + (r[k] || 0), 0);
        const psum = k => pools.reduce((a, q) => a + (q[k] || 0), 0);
        /* SALESPEOPLE, NEXT SEASON (2026-09-19). Leads arrive `lead_lag_months` before the move, so a
           month's desk load is the leads needed for the jobs that many months LATER. Reps = that load /
           the leads-per-rep dial. Sales is one desk, not a state thing, so this is company-wide. */
        const leadsFor = ym => rows.reduce((a, r) => a + (((r.cells.find(c => c.ym === ym) || {}).leads_needed) || 0), 0);
        /* THE PLAN'S DESK IS 18 (ZTZ-180): the MAX plan does not size the desk from a load a person; it has 18
           salespeople, and each month shows the leads each of them works (leads / 18). `lpr` is then their season
           average, so "salespeople = leads / leads a person" still reads 18. */
        const deskN = planLive(opts) && num(PLAN.desk) > 0 ? num(PLAN.desk) : 0;
        const seasonLeads = core.reduce((a, ym) => a + leadsFor(ym), 0);
        const lagM = FC.lead_lag_months || 1,
              lpr = deskN ? Math.max(1, seasonLeads / Math.max(1, core.length) / deskN) : Math.max(1, num(inputs.leadsPerRep) || 140);
        const desk = months.map(ym => { const d = new Date(+ym.slice(0, 4), +ym.slice(5, 7) - 1 - lagM, 1);
          const leads = leadsFor(ym), sh = !core.includes(ym);
          return { forYm: ym, shoulder: sh, when: MONTH_NAMES[d.getMonth() + 1] + " " + d.getFullYear(), leads,
                   reps: deskN && !sh ? deskN : Math.ceil(leads / lpr - 1e-9), perRep: deskN ? leads / deskN : null }; });
        const sales = { desk, lpr, plan: deskN || null, working: DESK_TODAY ? DESK_TODAY.working : null,
                        peak: deskN || Math.max(0, ...desk.filter(x => !x.shoulder).map(x => x.reps)),
                        peakWhen: (desk.filter(x => !x.shoulder).sort((a, b) => b.leads - a.leads)[0] || {}).when || "",
                        active: seasonDesk().repsActive || P.M.repsActive || null };   // last season's desk, not the what-if period's
        const ranLast = pools.reduce((a, q) => a + (q.worked || 0), 0);
        const peakFc = pools.reduce((a, q) => a + (q.peakFc || 0), 0);
        const tot = { jobs: sum("jobs"), peak: psum("peak") + nbFm, have: psum("have"), hire: psum("hire") + nbFm, trucks: trucksTot, leads: sum("leads"),
                      ranLast, haveIsRegister: regAny && inputs.seed === "measured",
                      peakFc, crewFloored: pools.reduce((a, q) => a + (q.peakFc || 0), 0) < psum("peak"),
                      mkt: rows.reduce((a, r) => a + r.leads * (mkt.cplOf(r.st) || 0), 0),
                      helpers: psum("helpers") + Math.ceil(nbFm * (crew.helpers || 0)), drivers: psum("drivers") + Math.ceil(nbFm * (crew.drivers || 0)), revenue: rows.some(r => r.revenue != null) ? sum("revenue") : null,
                      expense: rows.some(r => r.expense != null) ? sum("expense") : null, rent: rentTotal,
                      salesPay: rows.some(r => r.salesPay != null) ? sum("salesPay") : null, salesPct: SALES_PCT,
                      gross: rows.some(r => r.gross != null) ? sum("gross") : null };
        tot.parking = nbOut.length * 800 * (core.length || 4);        // a yard per base, the what-if's $800 a month
        return { months, core, rows, pools, sales, mkt, tot, perFm, util, crew, owned, perDay, rentTrucks, coreDays, method, rentWays, rentPick, nb: nbOut, perBase,
                 planned: planLive(opts) && !!PLAN_CF && Object.keys(SC_SET).length > 0 };
      }
      function nextHtml() {
        if (!FC.year) return '<div class="ap2-note">The forecast block is not in the model yet — it appears after the next plan rebuild (07:50 NJ, or run <b>sources=area-plan</b>).</div>';
        const N = nextCalc();
        const sgn = g => (g >= 0 ? "+" : "") + Math.round(g * 100) + "%";
        const mLbl = ym => MONTH_NAMES[+ym.slice(5, 7)];
        const th = (t, cls) => '<th class="' + (cls || "num") + '">' + t + "</th>";
        const tdc = (v, cls) => '<td class="' + (cls || "num") + '">' + v + "</td>";
        const METH = { mkt: "Marketing trend", growth: "Last season × growth", avg3: "3-season average", flat: "Flat (last season again)" };
        const BT = FC.backtest || {}, BTM = BT.methods || {};
        const errTxt = m => { const v = BTM[m]; return v && v.abs_err_pct != null ? "±" + Math.round(v.abs_err_pct * 100) + "%" : "—"; };
        const pick = '<div class="ap2-mpick"><span class="ap2-note" style="margin:0 8px 0 0"><b>Method</b></span><div class="rs-seg ap2-seg-s" role="group" aria-label="Forecast method">' + METHODS_ALL.map(m =>
          '<button type="button"' + (N.method === m ? ' class="on"' : "") + ' data-method="' + m + '" title="' + (BTM[m] ? "backtest " + BT.year + ": predicted " + fmtN(BTM[m].pred) + " vs " + fmtN(BTM[m].actual) + " actual season jobs" : "") + '">' + METH[m] +
          '<small>' + (m === "mkt" ? "last season " + sgn(mktGrowth()) : BT.year ? (() => { const v = BTM[m]; if (!v || !v.actual) return "backtest " + errTxt(m);
            const d = Math.round((v.pred / v.actual - 1) * 100);
            return "on " + BT.year + ": " + (d >= 0 ? "+" : "") + d + "%"; })() : "") + "</small></button>").join("") + "</div>" +
          /* SAY WHICH WAY IT WAS WRONG (2026-09-20). The picker showed |error| only, so it hid the one
             fact that decides the choice: replayed against last season EVERY method came in UNDER what
             actually happened. A method that under-predicts is the expensive kind of wrong here — too
             few crews in July is work turned away. */
          (() => { const ms = (FC.methods || []).map(m => BTM[m]).filter(v => v && v.actual);
            const allUnder = ms.length && ms.every(v => v.pred < v.actual);
            return ms.length ? '<span class="ap2-note" style="margin:0 0 0 10px">replayed against ' + BT.year +
              (allUnder ? ", <b>every method came in under</b> what the season actually did (" + fmtN(ms[0].actual) + " jobs) — so the closest one is still a floor, not a ceiling" : ", against " + fmtN(ms[0].actual) + " actual jobs") +
              "</span>" : ""; })() + "</div>";
        /* ONE TABLE, ONE SUBJECT (2026-09-20). This carried twenty columns and scrolled sideways past
           its own verdict: crew, hire dates, leads and four money columns that every one of them is
           also printed in the crew table, the marketing table and the budget. It keeps the forecast —
           jobs by state and month, and the method that produced them. */
        const head = "<tr>" + th("State", "") + th("Growth") + N.months.map(ym => { const sh = !N.core.includes(ym);
          return '<th class="num' + (sh ? " ap2-sh" : "") + '" title="' + (sh ? "shoulder month: shown, not planned" : "season month") + '">' + mLbl(ym) + "</th>"; }).join("") +
          th("Season jobs") + "</tr>";
        const stRow = r => "<tr>" + tdc("<b>" + esc(r.st) + "</b>", "strong") +
          tdc('<span title="' + (r.s.growth_source === "override" ? "set as an override" : "measured: " + fmtN(r.s.season_jobs_prior) + " → " + fmtN(r.s.season_jobs_last) + " season jobs, capped ±" + Math.round((FC.growth_cap || .3) * 100) + "%") + '">' + sgn(r.s.growth || 0) + "</span>") +
          r.cells.map(c => '<td class="num' + (c.shoulder ? " ap2-sh" : "") + '" title="last year ' + fmtN(c.last) + ' jobs · busy-day factor ' + r1(c.headroom) + '">' + (c.jobs ? fmtN(c.jobs) : '<span class="ap2-dim">—</span>') + "</td>").join("") +
          tdc("<b>" + fmtN(r.jobs) + "</b>") + "</tr>";
        const body = N.rows.map(stRow).join("");
        const foot = '<tr class="ap2-tot">' + tdc("<b>All states</b>", "strong") + tdc("") + N.months.map(ym => tdc("<b>" + fmtN(N.rows.reduce((a, r) => a + ((r.cells.find(c => c.ym === ym) || {}).jobs || 0), 0)) + "</b>", "num" + (N.core.includes(ym) ? "" : " ap2-sh"))).join("") +
          tdc("<b>" + fmtN(N.tot.jobs) + "</b>") + "</tr>";
        const lag = FC.lead_lag_months || 1;
        const ramp = N.core.map(ym => { const d = new Date(+ym.slice(0, 4), +ym.slice(5, 7) - 1 - lag, 1); const by = MONTH_NAMES[d.getMonth() + 1] + " " + d.getFullYear();
          const leads = N.rows.reduce((a, r) => a + (((r.cells.find(c => c.ym === ym) || {}).leads_needed) || 0), 0);
          return "<b>" + esc(by) + "</b> " + fmtN(leads) + " leads for " + mLbl(ym) + "'s jobs"; }).join(" · ");
        /* THE GROWTH DIAL, beside the method it belongs to. Blank = the measured lead growth. */
        const growDial = N.method === "mkt" && MKT_TREND ? '<div class="ap2-growth"><label>Growth on Season ' + esc(String(MKT_TREND.lastYear)) +
            ', %<input type="number" step="1" id="apGrowth" value="' + (inputs.growthPct != null && String(inputs.growthPct) !== "" ? esc(String(inputs.growthPct)) : "") +
            '" placeholder="' + Math.round(100 * Math.max(0, MKT_TREND.g)) + '"></label>' +
            '<span class="ap2-note" style="margin:0">Measured: <b>' + fmtN(MKT_TREND.last) + "</b> leads arrived in the season's lead months in " + esc(String(MKT_TREND.lastYear)) +
            " against <b>" + fmtN(MKT_TREND.prior) + "</b> a season earlier — <b>" + sgn(MKT_TREND.g) + "</b>. Blank uses that. " +
            "It assumes the jobs follow the leads; last season they did not (leads " + sgn(MKT_TREND.g) + ", jobs about flat), so this is a target, not a replay.</span></div>" : "";
        return pick + growDial + '<div class="ap2-note" style="margin-bottom:8px">Jobs by state and month, ' +
          (N.method === "mkt" ? "last season's same month × (1 + the growth above)" : N.method === "growth" ? "last season's same month × the state's growth" : N.method === "avg3" ? "the mean of the same month over the last three seasons" : "last season's same month, unchanged") +
          '. Greyed months are shoulders — shown so the ramp is visible, left out of the season total. ' + go("apMethod", "How this is calculated") + "</div>" +
          '<table data-name="Jobs forecast by state and month" class="rs-table ap2-next"><thead>' + head + "</thead><tbody>" + body + foot + "</tbody></table>" +
          '<div class="ap2-note" style="margin-top:8px"><b>Leads to bring in</b> (jobs × the leads each job took last season, every lead counted' + (N.mkt.held ? ", lifted so a job is not planned cheaper than it was" : "") + '; needed ' + lag + ' month ahead — the lead→move lag): ' + ramp + ".</div>";
      }


      /* ================= PHASE 3 (2026-09-16) ================= */
      /* ------- the season budget: the Next-season money plus marketing and postcards, per state ---- */
      // state cost per lead = the master's estimated ad cost over its leads, in the chosen window
      function stateCpl(cityRows) {
        const acc = {};
        (cityRows || CITYALL).forEach(r => { const st = r.State; if (!st) return; const a = acc[st] = acc[st] || { cost: 0, leads: 0 };
          a.cost += adCost(r); a.leads += num(r.Leads); });
        const out = {}; Object.entries(acc).forEach(([st, a]) => { out[st] = a.leads ? a.cost / a.leads : null; });
        const cost = Object.values(acc).reduce((t, a) => t + a.cost, 0), leads = Object.values(acc).reduce((t, a) => t + a.leads, 0);
        out._all = leads ? cost / leads : null;
        return out;
      }
      // last season's postcard cost per state (Post Card Expenditure), as the planning placeholder
      function postcardBy() {
        const out = {}; const lo = (SEASON.last || [])[0], hi = (SEASON.last || [])[1];
        (PCM || []).forEach(r => { const ym = String(r.Month); if (!lo || ym < lo || ym > hi) return;
          const st = r.State; const o = out[st] = out[st] || { cost: 0, unknown: false, cards: 0 };
          const c = num(r["Cards Mailed"]); o.cards += c; if (c && r.COGS == null) o.unknown = true; else o.cost += num(r.COGS); });
        return out;
      }
      function budgetHtml() {
        if (!FC.year) return "";
        const N = nextCalc(), PC = postcardBy();
        const tdc = (v, cls) => '<td class="' + (cls || "num") + '">' + v + "</td>";
        const th = (t, cls) => '<th class="' + (cls || "num") + '">' + t + "</th>";
        const rows = N.rows.map(r => { const cpl = N.mkt.cplOf(r.st); const mkt = cpl != null ? r.leads * cpl : null;
          const pc = PC[r.st]; const pcCost = pc && pc.cards ? (pc.unknown ? null : pc.cost) : 0;
          const net = (r.gross != null && mkt != null) ? r.gross - mkt : null;      // post cards are INSIDE marketing: never taken off twice
          return { st: r.st, jobs: r.jobs, revenue: r.revenue, expense: r.expense, rent: r.rent, salesPay: r.salesPay, gross: r.gross, leads: r.leads, cpl, mkt, pcCost, pcUnknown: !!(pc && pc.unknown), net }; });
        const sum = k => rows.reduce((a, r) => a + (r[k] || 0), 0);
        const some = k => rows.some(r => r[k] != null);
        const tot = { jobs: sum("jobs"), revenue: some("revenue") ? sum("revenue") : null, expense: some("expense") ? sum("expense") : null, rent: sum("rent"), salesPay: some("salesPay") ? sum("salesPay") : null, gross: some("gross") ? sum("gross") : null, leads: sum("leads"),
                      mkt: some("mkt") ? sum("mkt") : null, pcCost: sum("pcCost"), pcUnknown: rows.some(r => r.pcUnknown), net: some("net") ? sum("net") : null };
        const line = (name, r) => "<tr>" + tdc(name, "strong") + tdc(fmtN(r.jobs)) + tdc(r.revenue != null ? money0(r.revenue) : "—") + tdc(r.expense != null ? money0(r.expense) : "—") + tdc(r.rent ? money0(r.rent) : "—") + tdc(r.salesPay != null ? money0(r.salesPay) : "—") + tdc(r.gross != null ? money0(r.gross) : "—") +
          tdc(fmtN(r.leads)) + tdc(r.cpl != null ? money0(r.cpl) : "—") + tdc(r.mkt != null ? money0(r.mkt) : "—") + tdc(r.pcUnknown ? '<span class="ap2-dim" title="cards were mailed there but the purchase quantities are not typed yet">?</span>' : r.pcCost ? money0(r.pcCost) : "—") +
          tdc(r.net != null ? "<b>" + money0(r.net) + "</b>" : "—") + "</tr>";
        return '<div class="ap2-note" style="margin-bottom:8px">' +
          (N.rentPick && N.rentWays.length > 1 ? "<b>Truck rent</b> is priced three ways and the plan takes the dearest — " +
            N.rentWays.map((w, i) => (i ? "" : "<b>") + esc(w.label) + " " + money0(w.usd) + (i ? "" : "</b>")).join(" · ") +
            ". <b>Sales pay</b> (" + r1((N.tot.salesPct || 0) * 100) + "% of revenue, commission and bonus) is <b>already inside job expense</b> — the closing sheet’s Total Expense carries the salespeople’s salary lines — so it is shown as <i>of which</i> and never taken off twice. " : "") +
          "Revenue, job expense and truck rent come from the jobs forecast (same method, same dials). <b>Marketing</b> = every lead the jobs need × what a lead really cost last season, the whole advertising ledger with post cards inside it. <b>Post cards mailed there</b> is last season's actual mailing, shown beside the budget and not taken out of it. Net = gross − marketing, before overhead. " + go("apMethod", "How this is calculated") + "</div>" +
          '<table data-name="The season in money" class="rs-table ap2-next"><thead><tr>' + th("State", "") + th("Jobs") + th("Revenue") + th("Job expense") + th("Truck rent") + th('Sales pay<small title="commission and bonus, about 7.5% of revenue — already inside job expense (the closing sheet’s Total Expense carries the salespeople’s salary lines), so it is shown here and never taken off again"> of which, inside expense</small>') + th("Gross") + th("Leads needed") + th("$ / lead") + th("Marketing") + th('Post cards mailed there<small> 2026 actual</small>') + th("Net") + "</tr></thead><tbody>" +
          rows.map(r => line(esc(r.st), r)).join("") + '<tr class="ap2-tot">' + line("<b>All states</b>", tot).slice(4) + "</tbody></table>";
      }

      /* ------- push or cut: an opportunity rank over the cities, weights adjustable ------------------ */
      /* TWO DIFFERENT QUANTITIES — DO NOT SWAP ONE FOR THE OTHER (caught 2026-09-18, after the
         first version of this did exactly that). `Est Ad Cost` is EVERY channel: the city's leads
         by source times what that source costs us company-wide. `Ad Spend` is GOOGLE ADS ALONE,
         what Google actually charged for that city. Philadelphia: $38,141 estimated across Angi
         44% / Yelp 18% / Google 16%, against $11,440 measured on Google — substituting the second
         for the first cut the city's ad cost by two thirds and made its return look three times
         better. So the estimate stays the total, the measured Google figure rides beside it, and
         the reader can see how much of the total is now real money rather than attribution. */
      const adCost = r => num(r["Est Ad Cost"]) || 0;                 // every channel, attributed
      const adGoogle = r => num(r["Ad Spend"]) || 0;                  // Google Ads, charged
      const adIsMeasured = r => adGoogle(r) > 0;
      const adPerDollar = r => { const c = adCost(r); return c > 0 ? num(r.Revenue) / c : null; };
      const adBadge = r => adIsMeasured(r)
        ? '<span class="rs-pill ok ap2-meas" title="Google Ads charged ' + money0(adGoogle(r)) + ' for this city — part of the total beside it">G ' + money0(adGoogle(r)) + "</span>" : "";

      /* THE MART'S OWN LABELS (curated.py, ELT(NTILE(5)...)): Lowest / Lower / Middle / Upper / Top.
         The page scored against "Fourth fifth" and "Second fifth", which match nothing, so every city
         scored the same on wealth. */
      const WEALTH_RANK = { "Top fifth": 1, "Upper fifth": .75, "Middle fifth": .5, "Lower fifth": .25, "Lowest fifth": 0 };
      const RANK_DIMS = [["rpa", "Revenue per ad $", r => adPerDollar(r)],
                         ["mover", "Mover rate", r => r["Mover Rate"] != null ? num(r["Mover Rate"]) : null],
                         ["wealth", "Wealth tier", r => WEALTH_RANK[r["Wealth Tier"]] ?? null],
                         ["untapped", "Leads, no jobs (share)", r => num(r.Leads) ? lnj(r) / num(r.Leads) : null]];
      inputs.rankW = Object.assign({ rpa: 40, mover: 20, wealth: 20, untapped: 20 }, inputs.rankW || {});
      function rankRows() {
        // service-area states only: a long-distance destination with 20 leads is not a market to buy leads in
        const rows = CITYALL.filter(r => SERVICE_AREAS.includes(r.State) && num(r.Leads) >= (C.minLeads || 20) && (!inputs.focus || r.State === inputs.focus));
        const pr = {};   // percentile rank per dimension
        RANK_DIMS.forEach(([k, , f]) => { const vals = rows.map(f); const sorted = vals.filter(v => v != null).slice().sort((a, b) => a - b);
          pr[k] = vals.map(v => v == null ? null : sorted.length > 1 ? sorted.findIndex(x => x >= v) / (sorted.length - 1) : .5); });
        const W = inputs.rankW, wsum = RANK_DIMS.reduce((a, [k]) => a + (num(W[k]) || 0), 0) || 1;
        return rows.map((r, i) => { let s = 0, w = 0; RANK_DIMS.forEach(([k]) => { const v = pr[k][i]; if (v != null) { s += v * (num(W[k]) || 0); w += (num(W[k]) || 0); } });
          return { r, score: w ? s / w : null, parts: Object.fromEntries(RANK_DIMS.map(([k]) => [k, pr[k][i]])) }; }).filter(x => x.score != null).sort((a, b) => b.score - a.score);
      }
      function rankHtml() {
        const all = rankRows();
        const push = all.slice(0, 12), cut = all.filter(x => adCost(x.r) >= 1000).slice(-8).reverse();   // the estimate is the total, so the floor reads the total
        const tdc = (v, cls) => '<td class="' + (cls || "num") + '">' + v + "</td>";
        const line = x => { const r = x.r; return "<tr>" + tdc(esc(r.City) + ' <span class="ap2-dim">' + esc(r.State) + "</span>", "strong") + tdc(Math.round(x.score * 100)) + tdc(fmtN(r.Leads)) + tdc(bookPct(r["Booking Rate"])) +
          tdc(money0(adCost(r)) + adBadge(r)) + tdc(adPerDollar(r) != null ? "$" + r1(adPerDollar(r)) : "—") + tdc(r["Mover Rate"] != null ? pct(num(r["Mover Rate"])) : "—") + tdc(esc(r["Wealth Tier"] || "—"), "") + tdc(fmtN(lnj(r))) + "</tr>"; };
        const head = '<thead><tr><th>City</th><th class="num">Score</th><th class="num">Leads</th><th class="num">Booking %</th><th class="num">Est. ad cost</th><th class="num">Revenue per ad $</th><th class="num">Mover rate</th><th>Wealth</th><th class="num">Leads, no jobs</th></tr></thead>';
        return '<div class="ap2-rankw">' + RANK_DIMS.map(([k, label]) => '<label>' + esc(label) + ' <input class="rs-num ap2-in" type="number" min="0" max="100" step="5" data-rank="' + k + '" value="' + (num(inputs.rankW[k]) || 0) + '"></label>').join("") +
          '<span class="ap2-note" style="margin:0">weights · each dimension is a percentile rank among the cities shown (min leads and focus apply)</span></div>' +
          '<div class="ap2-rank2" data-nopage><div><div class="ap2-note"><b>Push</b> — the best-placed cities to add leads in</div><table data-name="Push - cities to add leads in" class="rs-table ap2-below-tabs ap2-next">' + head + "<tbody>" + push.map(line).join("") + "</tbody></table></div>" +
          '<div><div class="ap2-note"><b>Cut or fix</b> — the weakest of the cities we already pay $1,000+ for</div><table data-name="Cut or fix - the weakest cities" class="rs-table ap2-below-tabs ap2-next">' + head + "<tbody>" + cut.map(line).join("") + "</tbody></table></div></div>";
      }
      function repaintRank() { const el = host.querySelector("#apRank"); if (el) { el.innerHTML = rankHtml(); wireRank(); enhanceTables(); } }
      function wireRank() {
        host.querySelectorAll("#apRank [data-rank]").forEach(el => el.addEventListener("input", () => { inputs.rankW[el.dataset.rank] = parseFloat(el.value) || 0; save();
          const keep = el.dataset.rank; repaintRank(); const again = host.querySelector('#apRank [data-rank="' + keep + '"]'); if (again) { again.focus(); } }));
      }

      /* ------- what a base at a given zip would do, from the model's own zip maps ---------------------
         "CHEAPER TO SERVE" IS GONE (his ruling 2026-09-22): "this is kinda relocation, and i dont see
         that happening in reality -- since in NJ we have storage and so on, like its not just parking
         -- i would remove that part completely." The card, the dashed-square flags, the legend entry
         and the four presets went with it. depotTry() stays because it prices a NEW base at any zip. */
      const DEP = model.depots || {};
      const hav = (a, b, c, d) => { const R = 3958.7613, r = x => x * Math.PI / 180; const dp = r(c - a), dl = r(d - b);
        const h = Math.sin(dp / 2) ** 2 + Math.cos(r(a)) * Math.cos(r(c)) * Math.sin(dl / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
      /* PRICE A POINT, NOT ONLY A ZIP (2026-09-22). depotTry looked the zip up in the model's own
         compact maps -- jobs by zip, and white space within 35 miles of a base we already have --
         so any zip outside today's territory came back "not in the territory data". That is exactly
         where the expansion picks are: Rockville, 90 miles from the Delaware base, could not be
         priced at all, which made the what-if unable to cost the one base the map recommends. The
         maths never needed the zip, only a latitude and a longitude; the zip lookup is now just one
         way of getting them, and the map's own picks are another. */
      /* TWO YARDS ARE NOT TWICE ONE YARD (2026-09-22, for "i need to properly plan for new 2-3 base
         at max"). Priced one at a time, each is measured against today's base set, so a job that
         both of them would take over is counted as re-homed twice and the miles saved add up to
         more than exist. Every picked yard therefore enters the base set TOGETHER and the saving is
         computed once, against the network as it would actually be. */
      function depotAt(pts, label) {
        const P = Array.isArray(pts) ? pts : [pts];
        const J = DEP.jobs_by_zip || [], WS = DEP.ws_zips || [], B = DEP.bases || [];
        const total = J.reduce((a, j) => a + j[3], 0);
        /* never across Long Island Sound (2026-09-24, acrossSound): a job's shore is j[4], a white-space
           zip's w[5], a base's and a new yard's .side. A job no base on its own shore can serve is
           measured to all of them, as area_plan._nearest does, so it never drops out of the average. */
        const near = (la, lo, bs, sd) => {
          const pick = ok => bs.reduce((best, b) => { if (!ok(b)) return best; const d = hav(la, lo, b.lat, b.lon); return d < best[0] ? [d, b.name] : best; }, [Infinity, null]);
          const r = pick(b => !acrossSound(sd || "", b.side || ""));
          return r[1] != null ? r : pick(() => true); };
        const isNew = {}; P.forEach((q, i) => { isNew["new" + i] = 1; });
        const withC = B.concat(P.map((q, i) => ({ name: "new" + i, lat: q.lat, lon: q.lon, side: q.side || "" })));
        const anyWithin = (la, lo, mi, sd) => P.some(q => !acrossSound(sd || "", q.side || "") && hav(la, lo, q.lat, q.lon) <= mi);
        let mi = 0, base = 0, j15 = 0, j35 = 0, rehomed = 0;
        J.forEach(j => { if (anyWithin(j[1], j[2], DEP.near_mi || 15, j[4])) j15 += j[3];
          if (anyWithin(j[1], j[2], DEP.territory_mi || 35, j[4])) j35 += j[3];
          base += near(j[1], j[2], B, j[4])[0] * j[3]; const n = near(j[1], j[2], withC, j[4]); mi += n[0] * j[3]; if (isNew[n[1]]) rehomed += j[3]; });
        let ws35 = 0, never = 0, movers = 0;
        WS.forEach(w => { if (anyWithin(w[1], w[2], DEP.territory_mi || 35, w[5])) { ws35++; if (w[3]) { never++; movers += w[4]; } } });
        return { label, pts: P, n: P.length, mi_per_job: total ? mi / total : null, saved_mi_per_job: total ? (base - mi) / total : null,
                 jobs_15: j15, jobs_35: j35, rehomed, ws_zips_35: ws35, ws_never_35: never, movers_never_35: movers };
      }
      function depotTry(zip) {
        const J = DEP.jobs_by_zip || [], WS = DEP.ws_zips || [];
        const hj = J.find(x => x[0] === zip), hw = hj ? null : WS.find(x => x[0] === zip), hit = hj || hw;
        // the typed zip's own shore of the Sound (2026-09-24): j[4] on a job row, w[5] on a white-space row
        return hit ? depotAt([{ lat: hit[1], lon: hit[2], side: (hj ? hj[4] : hw[5]) || "" }], zip) : null;
      }
      function wireMethod() {
        const gd = host.querySelector("#apGrowth");
        if (gd) gd.onchange = () => { const v = String(gd.value).trim();
          inputs.growthPct = v === "" || !isFinite(+v) ? null : +v; save(); repaintPlan(); };
        host.querySelectorAll("#apNext [data-method]").forEach(b => b.onclick = () => {
          inputs.method = b.dataset.method; save();
          /* the decisions band and the full plan say they "move with its method" — until 2026-09-19
             they did not: only this card and the budget repainted, so the top of the page kept the
             old method's crews, desk and budget until a reload. */
          repaintPlan();
        });
      }



      /* ===================== THE FORMULA =====================
         Giga, 2026-09-20: "in the end i need a formula kind of thing, for location: if i have X
         foreman - how many sales and marketing budget i need." Every coefficient below is measured
         over May-Aug 2024/25/26, Zip to Zip, and the chain reproduces the live plan to within 3%
         on marketing. Research: docs/plans/2026-09-20-bases-expansion-and-the-formula.md.

         THE ONE CAVEAT THAT MATTERS, and it is on the card because it changes what he asks for:
         jobs-per-foreman-month is NOT a productivity constant. It is demand divided by headcount.
         In 2025 headcount rose 22% and jobs FELL 7% -- days worked per foreman collapsed while jobs
         per working DAY barely moved. A foreman does not create jobs; leads do. So the honest
         reading is "this is the sales and marketing it takes to keep X foremen busy". */
      const FORMULA = { daysPerMonth: 17.5, leadsPerJob: 5.85,
                        leadsPerRep: 281, perLead: 33.61, floorPerJob: 197, rampFirstSeason: 0.80 };
      /* A FOREMAN-DAY IS NOT ONE JOB (his correction 2026-09-20): "if there is a chaining - it
         means that foreman runs 2 jobs a day - yet its single foreman - and if we dont have it in
         analysis, we are screwed." Measured: 23.2% of foreman-days carry two jobs, 1.1% carry
         three or more, and 37% of all jobs happen on a chained day. It tracks job size, so the
         rate is LOCAL -- CT 1.296 jobs a foreman-day against Delaware's 1.055. */
      const CHAIN = model.chaining || {};
      const SIS = model.sister || {};
      /* the dead-lead rate, as its OWN number -- never folded into the desk sizing */
      function deadRate(yms) {
        let leads = 0, live = 0;
        (yms || []).forEach(m => Object.values(MS[m] || {}).forEach(a => {
          leads += a.leads || 0; live += a.qualified || 0; }));
        return leads ? { leads, dead: leads - live, pct: (leads - live) / leads * 100 } : null;
      }
      const chainOf = st => ((CHAIN[st] || {}).jobs_per_foreman_day)
                         || ((CHAIN._all || {}).jobs_per_foreman_day) || null;
      const haveChain = () => chainOf("_all") != null;
      /* THE CARD MUST NOT DISAGREE WITH THE PLAN ABOVE IT (audit 2026-09-22). It hard-coded 281
         leads a salesperson and $197 a job while the plan ran on the dial (about 250) and the
         ledger's $201; put 23 foremen through it and it said 10.6 salespeople where the decisions
         say 14. Three rates now come from nextCalc(); days worked and the first-season ramp stay
         measured constants. And it takes an X, which is what he asked for: "X foremen at a location". */
      function liveFormula(N) {
        return Object.assign({}, FORMULA, N ? {
          leadsPerRep: N.sales.lpr || FORMULA.leadsPerRep,
          floorPerJob: N.mkt.perJobLast || FORMULA.floorPerJob,
          leadsPerJob: N.tot.jobs ? N.tot.leads / N.tot.jobs : FORMULA.leadsPerJob } : {});
      }
      function formulaUnit(N) {
        const F = liveFormula(N), months = N ? N.core.length : 4, jpd = chainOf("_all");
        const X = Math.max(1, Math.round(num(inputs.formulaX) || (N ? N.tot.peak : 1)));
        const jobs = X * jpd * F.daysPerMonth * months, leads = jobs * F.leadsPerJob;
        const cpl = N && N.mkt.cplActual != null ? N.mkt.cplActual : F.perLead;
        const mkt = Math.max(leads * cpl, jobs * F.floorPerJob);
        /* the desk is sized on its PEAK month, and leads bunch: the season average understates it */
        const dl = N ? N.sales.desk.filter(x => !x.shoulder).map(x => x.leads) : [];
        const bunch = dl.length && dl.reduce((a, v) => a + v, 0) > 0 ? Math.max.apply(null, dl) / (dl.reduce((a, v) => a + v, 0) / dl.length) : 1;
        const repsAvg = leads / months / F.leadsPerRep;
        return "= <b>" + fmtN(jobs) + "</b> jobs, <b>" + fmtN(leads) + "</b> leads, <b>" + r1(repsAvg) + "</b> salespeople on average and <b>" +
          Math.ceil(repsAvg * bunch - 1e-9) + "</b> in the busiest month, <b>" + money0(mkt) + "</b> of marketing" +
          (N && X === N.tot.peak ? "<small> — the plan's own " + fmtN(N.tot.jobs) + " jobs, " + N.sales.peak + " salespeople and " + money0(N.tot.mkt) +
            " are built month by month and state by state, so they land close to this, not on it</small>" : "");
      }
      function wireFormula() {
        const x = host.querySelector("#apFormulaX"); if (!x) return;
        x.oninput = () => { inputs.formulaX = Math.max(1, parseFloat(x.value) || 1); save();
          const u = host.querySelector("#apFormulaUnit"); if (u) u.innerHTML = formulaUnit(FC.year ? nextCalc() : null); };
      }
      function formulaHtml() {
        const N = FC.year ? nextCalc() : null, F = liveFormula(N);
        const months = N ? N.core.length : 4;
        if (!haveChain()) return '<div class="panel">The plan model carries no <b>chaining</b> block ' +
          'yet, and every number on this card is built on jobs a foreman-day. Run ' +
          '<b>sources=area-plan</b> and reload — the card will not guess a rate.</div>';
        const jpd = chainOf("_all");
        const J = jpd * F.daysPerMonth;                               // jobs a foreman-month
        const st = N ? N.rows.filter(r => r.jobs >= 20) : [];
        const row = r => { const lpj = r.leadsPerJob != null ? r.leadsPerJob : F.leadsPerJob;
          const jobs = Math.round(chainOf(r.st) * F.daysPerMonth * months * F.rampFirstSeason);
          const leads = Math.round(jobs * lpj);
          const cpl = N.mkt.cplOf(r.st);
          const built = cpl != null ? leads * cpl : null;
          const floor = jobs * F.floorPerJob;
          const mkt = built == null ? floor : Math.max(built, floor);
          return "<tr>" + tdc("<b>" + esc(r.st) + "</b>", "strong") +
            tdc(fmtN(jobs) + '<small>at ' + r2(chainOf(r.st)) + " a foreman-day</small>") +
            tdc(fmtN(leads) + '<small> at ' + r1(lpj) + " / job</small>") +
            tdc(r1(leads / months / F.leadsPerRep)) +
            tdc(cpl != null ? money0(cpl) : "—") +
            tdc("<b>" + money0(mkt) + "</b>" + (built != null && floor > built ? '<small>floor</small>' : "")) + "</tr>"; };
        const tdc = (v, cls) => '<td class="' + (cls || "num") + '">' + v + "</td>";
        const th = (t, cls) => '<th class="' + (cls || "num") + '">' + t + "</th>";
        const one = { jobs: Math.round(J * months), leads: Math.round(J * months * F.leadsPerJob) };
        /* HIS INSTRUCTION, 2026-09-20: "i need you to tell us how many foreman we should have, not
           vise versa." So the demand side leads and the per-foreman unit follows as the check. */
        const inv = N ? N.rows.filter(r => r.jobs >= 20).map(r => {
          const rate = chainOf(r.st) * F.daysPerMonth;
          const peak = Math.max(0, ...r.cells.filter(c => !c.shoulder).map(c => c.jobs || 0));
          return { st: r.st, jobs: r.jobs, peakJobs: peak, rate,
                   fmSeason: r.jobs / (rate * months), fmPeak: peak / rate,
                   have: r.have, chain: chainOf(r.st),
                   share: (CHAIN[r.st] || {}).chained_day_share };
        }) : [];
        const invRow = x => "<tr>" + tdc("<b>" + esc(x.st) + "</b>", "strong") +
          tdc(fmtN(x.jobs)) + tdc(fmtN(x.peakJobs)) +
          tdc(r2(x.chain) + (x.share != null ? '<small>' + Math.round(x.share * 100) + "% of days chained</small>" : "")) +
          tdc("<b>" + Math.ceil(x.fmPeak) + "</b>") + tdc(fmtN(x.have)) +
          tdc(Math.ceil(x.fmPeak) - x.have > 0 ? '<b class="ap2-hire">+' + (Math.ceil(x.fmPeak) - x.have) + "</b>"
              : '<span class="ap2-ok">covered</span>') + "</tr>";
        return '<div class="ap2-formula">' +
          '<div class="f-lead"><b>How many foremen should we have?</b> Start from the work, not the crew. ' +
            'Each state\'s jobs in its busiest month, divided by what one foreman actually does in a day there.</div>' +
          (inv.length ? '<table data-name="How many foremen we should have" class="rs-table ap2-next" style="margin:0 0 16px"><thead><tr>' +
            th("State", "") + th("Season jobs") + th("Busiest month") + th("Jobs a foreman-day") +
            th("Foremen needed") + th("Have") + th("Hire") + "</tr></thead><tbody>" +
            inv.map(invRow).join("") + "</tbody></table>" : "") +
          /* THESE DO NOT ADD UP, AND SAYING SO IS THE POINT. Each row is that state's own busiest
             month, and the states peak in different months; the plan sizes the crew per depot pool,
             which is why its total is smaller than the column suggests. Same trap as the crew
             table's "29 at peak over months that never exceed 28". */
          (inv.length && N ? note("These are <b>per-state peaks in different months</b>, so they do not add up: the column totals <b>" +
            inv.reduce((a, x) => a + Math.ceil(x.fmPeak), 0) + "</b> where the plan sizes <b>" + N.tot.peak +
            "</b>. The plan pools states onto the depot that serves them and calibrates on the crews that actually ran it; " +
            "this table is the same question from first principles. Where a row is higher, that state ran hotter than its day-rate implies. " +
            goLink("apFullCrew", "the crew plan")) : "") +
          note("<b>A foreman-day is not one job.</b> Nearly a quarter of working days carry two jobs and a few carry three — " +
               "37% of all jobs happen on a chained day, and it tracks job size: a one-job day bills " + money0(3394) +
               ", a two-job day " + money0(2037) + " each. So the rate is measured per state, not assumed" +
               (() => { const pair = ["CT", "DE", "PA", "NJ"].filter(x => chainOf(x) != null).slice(0, 2);
                 return pair.length === 2
                   ? ": " + esc(pair[0]) + " runs " + r2(chainOf(pair[0])) + " jobs a foreman-day against " +
                     esc(pair[1]) + "'s " + r2(chainOf(pair[1])) + ". " : ". "; })() +
               go("apMethod", "How this is calculated")) +
          '<div class="f-lead" style="margin-top:18px"><b>And the other way round</b> — what one foreman needs behind them.</div>' +
          note("The company rate below (<b>" + r2(chainOf("_all")) + "</b>) is higher than any single state's, and that is the grain, not an error: " +
               "a state counts the days worked <b>in it</b>, so a crew that loads in New Jersey and unloads in Pennsylvania spends a day in each " +
               "state's column and one day in the company's. Size a state off its own rate; size a foreman off this one.") +
          '<div class="f-eq"><span class="n">1</span>jobs <em>=</em> foremen <em>x</em> <b>' + r1(J) + '</b>' +
            '<small>' + r2(jpd) + ' jobs a foreman-day (measured, chaining included) <em>x</em> ' + r1(F.daysPerMonth) + ' days worked a month</small></div>' +
          '<div class="f-eq"><span class="n">2</span>leads <em>=</em> jobs <em>x</em> <b>' + r1(F.leadsPerJob) + '</b>' +
            '<small>the state\'s own ratio where it has one</small></div>' +
          '<div class="f-eq"><span class="n">3</span>salespeople <em>=</em> leads <em>&divide;</em> <b>' + fmtN(F.leadsPerRep) + '</b>' +
            '<small>staffed one month before the move month</small></div>' +
          '<div class="f-eq"><span class="n">4</span>marketing <em>=</em> leads <em>x</em> <b>$/lead</b>' +
            '<small>but never below jobs <em>x</em> ' + money0(F.floorPerJob) + '</small></div>' +
          '<div class="f-unit"><b>One foreman, one season</b> = ' + fmtN(one.jobs) + ' jobs, ' + fmtN(one.leads) +
            ' leads, ' + r1(one.leads / months / F.leadsPerRep) + ' of a salesperson, ' +
            money0(one.jobs * F.floorPerJob) + ' of marketing. Equivalently <b>one salesperson per ' +
            r1(F.leadsPerRep * months / (J * months * F.leadsPerJob) * 1) + ' foremen</b>.</div>' +
          '<div class="f-unit"><label><b>X</b> = <input class="rs-num" data-own="1" id="apFormulaX" type="number" min="1" step="1" style="width:64px" value="' +
            Math.max(1, Math.round(num(inputs.formulaX) || (N ? N.tot.peak : 1))) + '"> foremen, one season</label> <span id="apFormulaUnit">' + formulaUnit(N) + "</span></div>" +
          (st.length ? '<table data-name="One extra crew by state" class="rs-table ap2-next" style="margin-top:12px"><thead><tr>' +
            th("Add one crew in", "") + th("Jobs a season") + th("Leads it needs") + th("Salespeople") +
            th("$ / lead") + th("Marketing") + "</tr></thead><tbody>" + st.map(row).join("") + "</tbody></table>" : "") +
          note("A new crew's first season carries a <b>" + Math.round(F.rampFirstSeason * 100) +
               "%</b> ramp — month one runs 12.3 jobs against 21.7 by month three. " +
               "<b>Jobs per foreman-month is the weak link</b>: it carries 89% of the budget error, because it is " +
               "demand divided by headcount, not a productivity constant. In 2025 headcount rose 22% and jobs fell 7%. " +
               "Read this as <b>the sales and marketing it takes to keep X foremen busy</b>, not as what they will produce. " +
               go("apMethod", "How this is calculated")) + "</div>";
      }


      /* ===================== TUJI, BESIDE THE PLAN =====================
         His instruction 2026-09-20: "i need it to be kinda separately but within plan."

         So: on the page, never in a total. Every crew, salesperson and marketing dollar this page
         sizes is Zip to Zip's, because Tuji hires, sells and advertises for itself. Folding it in
         would inflate the hire and the budget for people we do not pay.

         WHAT IT CHANGES IS DELAWARE. 429 of Tuji's 548 jobs since 2024 are Delaware jobs — the very
         state this page has been calling a coverage gap because nobody on the Zip crew register is
         permitted to work there. Delaware is not unserved; it is served by the sister company, and
         in 2026 the two ran it almost exactly half and half (134 Tuji, 135 Zip).

         That accident makes Delaware the only state in the eight where "based here" can be measured
         against "shipped in" with the state held constant — which is the question he actually asked
         when he said the margin is lower on the jobs we ship out of PA. */
      function sisterHtml() {
        const cos = (SIS.companies || []).filter(c => c.jobs >= 5);
        if (!cos.length) return "";
        const DE = SIS.de || {}, deRows = DE.rows || [];
        const T = cos.find(c => /tuji/i.test(c.company));
        const td = (v, cls) => '<td class="' + (cls || "num") + '">' + v + "</td>";
        const th = (t, cls) => '<th class="' + (cls || "num") + '">' + t + "</th>";
        const yr = String(new Date().getFullYear());
        const pctOf = (a, b) => b ? Math.round(a / b * 100) : 0;

        /* live or shut: a company whose last closing is months old is not a crew we can plan on */
        const lastOf = c => (c.by_month && c.by_month.length) ? c.by_month[c.by_month.length - 1].ym : c.last;
        const newest = cos.reduce((a, c) => (lastOf(c) > a ? lastOf(c) : a), "");
        const coRow = c => {
          const thisYr = (c.by_year || []).find(y => y.y === yr) || { jobs: 0, peak_foremen: 0 };
          /* the newest month in the warehouse is part-counted -- a roster read off it always shrinks */
          const whole = (c.by_month || []).slice(0, -1);
          const now = whole.length ? whole[whole.length - 1] : null;
          const live = lastOf(c) >= newest.slice(0, 4) + "-" + String(Math.max(1, +newest.slice(5, 7) - 2)).padStart(2, "0");
          return "<tr>" +
            td("<b>" + esc(c.company) + "</b>" + (live ? "" : '<small>last closing ' + esc(ymLabel(lastOf(c))) + "</small>"), "strong") +
            td(fmtN(thisYr.jobs)) +
            td((thisYr.peak_foremen || "—") + (now && now.foremen && now.foremen !== thisYr.peak_foremen
                ? "<small>" + now.foremen + " in " + esc(ymLabel(now.ym)) + "</small>" : "")) +
            td((c.states || []).slice(0, 3).map(x => esc(x.st) + " " + pctOf(x.jobs, c.jobs) + "%").join(" · "), "") +
            td(money0(c.avg_bill)) + td(r1(c.margin_pct) + "%") +
            td(c.jobs_per_foreman_day != null ? r2(c.jobs_per_foreman_day) : "—") + "</tr>";
        };

        /* Tuji's year has no shape. May-August is 33% of its year -- which is exactly four twelfths,
           a dead-flat calendar -- against 44% for Zip to Zip. So its crews are not a summer reserve:
           they are busy in December too, and cannot be leaned on for the peak. */
        const summer = T ? T.summer_share : null, planSummer = SIS.plan_summer_share;

        const deTable = deRows.length < 2 ? "" :
          '<table data-name="Delaware, based against shipped" class="rs-table ap2-next" style="margin:4px 0 10px"><thead><tr>' +
          th("Who runs the job", "") + th("Crew is based", "") + th("Jobs") + th("Foreman-days") +
          th("Jobs a foreman-day") + th("Days that carried two") + th("Avg bill") + th("Margin") +
          "</tr></thead><tbody>" + deRows.map(r => "<tr>" +
            td("<b>" + esc(r.company) + "</b>", "strong") +
            td(esc(r.based) + (/depot/i.test(r.based) ? '<small>shipped in</small>' : '<small>sleeps there</small>'), "") +
            td(fmtN(r.jobs)) + td(fmtN(r.foreman_days)) +
            td("<b>" + r2(r.jobs_per_foreman_day) + "</b>") +
            td(r.chained_day_share != null ? r1(r.chained_day_share * 100) + "%" : "—") +
            td(money0(r.avg_bill)) + td(r1(r.margin_pct) + "%") + "</tr>").join("") +
          (DE.zip_home ? '<tr><td class="strong">' + esc(SIS.plan_company || "Zip to Zip") +
             '</td><td>Pennsylvania<small>at home</small></td><td class="num">' + fmtN(DE.zip_home.jobs) +
             '</td><td class="num">' + fmtN(DE.zip_home.foreman_days) + '</td><td class="num"><b>' +
             r2(DE.zip_home.jobs_per_foreman_day) + '</b></td><td class="num">' +
             r1(DE.zip_home.chained_day_share * 100) + '%</td><td class="num">—</td><td class="num">—</td></tr>' : "") +
          "</tbody></table>";

        const bands = (DE.bands || []);
        const bandCos = bands.length ? Object.keys(bands[0]).filter(k => k !== "band") : [];
        const bandTable = bands.length < 2 || bandCos.length < 2 ? "" :
          '<table data-name="Delaware margin by ticket band" class="rs-table ap2-next" style="margin:4px 0 10px;max-width:820px"><thead><tr>' +
          th("Job size", "") + bandCos.map(c => th(esc(c) + " margin")).join("") + "</tr></thead><tbody>" +
          bands.map(b => "<tr>" + td("<b>" + esc(b.band) + "</b>", "strong") +
            bandCos.map(c => td(b[c] ? r1(b[c].margin_pct) + "%<small>" + fmtN(b[c].jobs) + " jobs</small>" : "—")).join("") +
            "</tr>").join("") + "</tbody></table>";

        const zd = DE.zip_de || {}, td_ = DE.tuji_de || {}, hm = DE.zip_home || {};
        const lift = (zd.jobs_per_foreman_day && td_.jobs_per_foreman_day)
          ? (td_.jobs_per_foreman_day / zd.jobs_per_foreman_day - 1) * 100 : null;

        return '<div class="ap2-say" style="margin-top:0">These numbers are <b>Tuji\'s, not the plan\'s</b>. ' +
            'Every crew, salesperson and marketing dollar on this page is <b>' + esc(SIS.plan_company || "Zip to Zip") +
            '\'s</b>, because the sister companies hire, sell and advertise for themselves — folding them in would ' +
            'have the plan hiring people we do not pay. Nothing below is added to any total on this page.</div>' +
          '<table data-name="The sister companies" class="rs-table ap2-next" style="margin:4px 0 14px"><thead><tr>' +
            th("Company", "") + th(yr + " jobs") + th("Crews at peak") + th("Where it works", "") +
            th("Avg bill") + th("Margin") + th("Jobs a foreman-day") + "</tr></thead><tbody>" +
            cos.map(coRow).join("") + "</tbody></table>" +
          (T ? note("<b>Tuji is Delaware.</b> " + fmtN((T.states.find(x => x.st === "DE") || {}).jobs) +
                 " of its " + fmtN(T.jobs) + " jobs since 2024 — " +
                 pctOf((T.states.find(x => x.st === "DE") || {}).jobs || 0, T.jobs) + "% — are Delaware jobs, and in " + yr +
                 " the two companies split the state almost in half. So the plan does not have a Delaware hole; " +
                 "it has a Delaware <b>half</b>, and the other half is run by a crew this page does not count." +
                 (summer != null ? " Tuji also has <b>no season</b>. Four months out of twelve is " +
                   r1(SIS.flat_year_share || 33.3) + "% of a year, and May–August is <b>" + r1(summer) +
                   "%</b> of Tuji's" + (planSummer != null ? " against <b>" + r1(planSummer) + "%</b> of " +
                   esc(SIS.plan_company || "Zip to Zip") + "'s" : "") + ". Its crews are as busy in December " +
                   "as in July, so they are not a summer reserve — they cannot flex into our peak, and a " +
                   "Delaware crew of our own would have to be hired for it." : "")) : "") +
          '<div class="ap2-band" style="margin-top:14px;border-top:0;padding-top:0"><span class="k">The Delaware question</span>' +
            "<h2>Based there, or shipped in from Pennsylvania</h2>" +
            '<span class="clock">2024 to date · the one state two companies work from different bases</span></div>' +
          '<div class="ap2-say">His reason for wanting a Delaware or Virginia crew, 2026-09-20: <i>"we cover DE\'s jobs from PA ' +
            'currently, like we ship the crew from PA."</i> Because Tuji is based in Delaware and Zip to Zip drives in ' +
            'from the PA depot, the state holds everything else constant — same customers, same season, same job types.</div>' +
          deTable +
          (lift != null ? note("<b>The crew that sleeps in Delaware gets " + r1(lift) + "% more out of a day.</b> " +
            "A crew shipped from Pennsylvania chains a second job on <b>" + r1(zd.chained_day_share * 100) +
            "%</b> of its Delaware days; the crew based there chains on <b>" + r1(td_.chained_day_share * 100) +
            "%</b>" + (hm.chained_day_share ? ", and the same Zip crews chain <b>" + r1(hm.chained_day_share * 100) +
            "%</b> of their days at home in Pennsylvania" : "") + ". The drive does not eat the job — it eats the " +
            "<b>second</b> job, and foreman-days are the scarce unit this whole page is sized on. " +
            go("apFormula", "The formula, and why a foreman-day is not one job")) : "") +
          (bandTable ? '<div class="ap2-say" style="margin-top:10px"><b>What it does not cost is margin, and the page will not claim it does.</b> ' +
            'Tuji earns more per dollar in Delaware than Zip to Zip does — but it earns more in <b>every</b> job size, ' +
            'including the small ones where a drive cannot matter, so that gap is Tuji\'s cost base rather than the distance. ' +
            'And Zip to Zip\'s own Delaware margin <b>beats</b> its Pennsylvania and New Jersey margin in every band. ' +
            'The case for a Delaware crew is the foreman-day, not the P&amp;L line.</div>' + bandTable : "");
      }

      /* ===================== THE MAP — TIER, BUDGET, AND WHO CAN REACH IT =====================
         Giga, 2026-09-20: the colour is the county's TIER; the tooltip carries the marketing
         BUDGET for that county and the MAX JOBS PER DAY it can take. His own Power BI already
         scored cities this way (City Target Score); the score is rebuilt on county aggregates in
         mart_area_county, with his four measurement bugs corrected -- see the mart's comment.

         THREE COLOURS, NOT FIVE. A five-tier assignment survives year to year only 33-40% of the
         time against 52-55% for three: tier bands 2-4 points wide cannot hold against a booking
         rate whose standard error is 7.6 points under 50 leads. T1/T2 = push, T3 = hold,
         T4/T5 = fix, plus grey for not-rated and a ring for no-crew-in-range. */
      let MAP_OUTSIDE = null;          // counties the mart holds that this map deliberately omits
      /* NEVER TRADED IS NOT A BAD TIER (2026-09-21). Tier -1 is a county that has never sent a
         single lead: on a targeting map that is white space, the most interesting thing on the
         screen, and it must not wear the same grey as a county we HAVE worked and found too small
         to rate. Virginia is 106 of 124 counties in this state. */
      /* FOUR TIERS, HIS NAMES (2026-09-29, "i dont see 4 tiers as well - i see only 3"). His Power BI
         graded 1 Core / 2 Good / 3 Normal / 4 Don't target; the three bands above merged 1+2 and 4+5.
         mart_area_tier now rates EVERY area (measured on our leads where there are enough, on its
         market where there are not), so "never sent a lead" is no longer a colour of its own -- it is
         a hatch laid over the tier its market earns. Tier 0 is only an area with no leads and no
         Census row at all. */
      const TIER_BAND = t => (t === -1 ? "none" : t === 0 ? "grey" : t === 1 ? "t1" : t === 2 ? "t2" : t === 3 ? "t3" : "t4");
      const TIER_NAME = { 1: "Core", 2: "Good", 3: "Normal", 4: "Don't target", 0: "Not rated" };
      /* Tier 4 for distance alone: over 50 miles from any base, rated on its market */
      const isFar = a => !!a && +a.Tier === 4 && /^Over 50 mi/.test(String(a["Tier Reason"] || ""));
      /* the county key, character for character what scripts/build_county_geojson.py wrote */
      const ckey = v => String(v == null ? "" : v).toLowerCase().trim()
        .replace(/saint /g, "st ").replace(/st\. /g, "st ")
        .replace(/\b(county|parish|city and borough|borough|census area|municipality)\b/g, "")
        .replace(/[^a-z0-9 ]/g, "").replace(/\s+/g, " ").trim();
      const TIER_LABEL = { t1: "Tier 1 · Core", t2: "Tier 2 · Good", t3: "Tier 3 · Normal",
                           t4: "Tier 4 · Don't target", grey: "Not rated", none: "Never sent a lead" };
      /* ONE PALETTE for the fills, the legend and the list, read off the portal's own tokens so it
         follows the theme: deep green, light green, amber, red. Mixed here rather than in CSS because
         Leaflet writes the fill as an SVG attribute. */
      const rgbOf = c => { c = String(c || "").trim();
        let m = c.match(/^#([0-9a-f]{6})$/i);
        if (m) return [0, 2, 4].map(i => parseInt(m[1].slice(i, i + 2), 16));
        m = c.match(/^#([0-9a-f]{3})$/i);
        if (m) return [0, 1, 2].map(i => parseInt(m[1][i] + m[1][i], 16));
        m = c.match(/rgba?\(([^)]+)\)/i);
        return m ? m[1].split(",").slice(0, 3).map(x => parseFloat(x)) : [128, 128, 128]; };
      const mixHex = (a, b, t) => { const A = rgbOf(a), B = rgbOf(b);
        return "#" + A.map((v, i) => Math.round(v * (1 - t) + B[i] * t).toString(16).padStart(2, "0")).join(""); };
      function tierColors() {
        const dark = !document.body.classList.contains("light");
        const pos = tok("--pos") || "#5f7c20", neg = tok("--neg") || "#d43d55";
        return { t1: dark ? mixHex(pos, "#000000", 0.05) : mixHex(pos, "#0b2a10", 0.30),
                 /* Tier 2 is the SAME green, quieter: paler on white, darker on the dark canvas --
                    in dark a paler green read brighter than Tier 1, i.e. better */
                 t2: dark ? mixHex(pos, "#0a0e14", 0.48) : mixHex(pos, "#ffffff", 0.45),
                 /* TIER 3 IS GOLDEN YELLOW (his pick 2026-10-07): the burnt-orange warn token sat too
                    close to Tier 4's red. Green - pale green - yellow - red still reads as a traffic light. */
                 t3: dark ? "#E8B23A" : "#E0A21B", t4: neg, grey: tok("--faint") || "#8a97a6", none: tok("--line") || "#c9d2dc" };
      }
      /* the company's MEASURED jobs-a-foreman-day, chaining included (see CHAIN below);
         1.24 only as a floor if the model has no chaining block yet */
      function ensureLeaflet(cb) {
        if (window.L && window.L.map) { cb(); return; }
        if (!document.getElementById("apLeafCss")) {
          const lc = document.createElement("link");
          lc.id = "apLeafCss"; lc.rel = "stylesheet"; lc.href = "assets/vendor/leaflet/leaflet.css";
          document.head.appendChild(lc);
        }
        let sc = document.getElementById("apLeafJs");
        if (sc) { sc.addEventListener("load", () => cb()); return; }
        sc = document.createElement("script");
        sc.id = "apLeafJs"; sc.src = "assets/vendor/leaflet/leaflet.js";
        sc.onload = () => cb();
        document.head.appendChild(sc);
      }
      const tok = n => (getComputedStyle(document.body).getPropertyValue(n) || "").trim() || "#888";
      /* THE GROUND, ONE WAY FOR EVERY MAP ON THE PAGE (the Map tab and the Tuji tab): Esri's Light /
         Dark Gray Canvas, with the place names on their own pane ABOVE the fills (see wireMap for why
         this basemap). Returns whether the dark one was drawn. */
      function baseTiles(m) {
        const darkMap = !document.body.classList.contains("light");
        const ESRI = "https://services.arcgisonline.com/ArcGIS/rest/services/Canvas/World_"
                   + (darkMap ? "Dark" : "Light") + "_Gray_";
        L.tileLayer(ESRI + "Base/MapServer/tile/{z}/{y}/{x}", { maxZoom: 14 }).addTo(m);
        const labelPane = m.createPane("apLabels");
        labelPane.style.zIndex = 460; labelPane.style.pointerEvents = "none";   // above the fills, under markers and tooltips
        L.tileLayer(ESRI + "Reference/MapServer/tile/{z}/{y}/{x}",
                    { maxZoom: 14, pane: "apLabels", opacity: darkMap ? .75 : .9 }).addTo(m);
        return darkMap;
      }

      /* COUNTY BOUNDARIES, VENDORED (2026-09-21). His words: "instead of bubbles, i prefer to have
         filled areas - for EVERY location, as i have in original Power BI." A circle at a county's
         centre overlaps its neighbours exactly where the work is densest, which is backwards for a
         map whose job is visibility. assets/vendor/geo/counties8.geojson is the eight states'
         327 shapes (195 KB), decoded from the public us-atlas TopoJSON by
         scripts/build_county_geojson.py -- no key, no vendor, no runtime dependency. */
      let GEO = null, GEO_ERR = null, GEO_WAIT = null;
      function ensureGeo(cb) {
        if (GEO || GEO_ERR) { cb(); return; }
        /* two maps can ask at once (a deep link to the Tuji tab builds both): one read, every caller told */
        if (GEO_WAIT) { GEO_WAIT.push(cb); return; }
        GEO_WAIT = [cb];
        const done = () => { const w = GEO_WAIT || []; GEO_WAIT = null;
          w.forEach(f => { try { f(); } catch (e) { console.error(e); } }); };   // one map failing never starves the other
        fetch("assets/vendor/geo/counties8.geojson")
          .then(r => r.ok ? r.json() : Promise.reject(new Error("HTTP " + r.status)))
          .then(j => { GEO = j;
            /* the state borders are decoration: if they fail the map still draws, without them */
            return fetch("assets/vendor/geo/states8.geojson").then(r => r.ok ? r.json() : null).catch(() => null); })
          .then(sj => { if (sj) host._apStates = sj; done(); })
          .catch(e => { GEO_ERR = e && e.message || "unreadable"; done(); });
      }

      /* every county, with the three things the tooltip says. The budget follows LEADS: a county
         takes its share of its own state's planned marketing, which is how the state number was
         derived in the first place. No ad dollar carries geography, so this is a planned share. */
      function countyRowsFor() {
        if (!COUNTY.length) return [];
        const N = FC.year ? nextCalc() : null;
        const stBudget = {}, stLeads = {};
        if (N) N.rows.forEach(r => { const cpl = N.mkt.cplOf(r.st);
          stBudget[r.st] = cpl != null ? r.leads * cpl : null; });
        COUNTY.forEach(c => { stLeads[c.State] = (stLeads[c.State] || 0) + num(c.Leads); });
        const fleet = num((COUNTY[0] || {})["Foremen Company"]) || 0;
        const planFm = N ? N.tot.peak : fleet;
        const outside = COUNTY.filter(c => !SERVICE_AREAS.includes(c.State));
        MAP_OUTSIDE = { counties: outside.length,
                        leads: outside.reduce((a, c) => a + num(c.Leads), 0) };
        return COUNTY.filter(c => SERVICE_AREAS.includes(c.State)).map(c => {
          const share = stLeads[c.State] ? num(c.Leads) / stLeads[c.State] : 0;
          const b = stBudget[c.State];
          const jpd = chainOf(c.State);      // chaining is local: CT 1.30 vs DE 1.06
          const ceil = num(c["Foremen Within 60mi"]) * jpd;
          const fair = num(c["Capacity Share"]) * planFm * jpd;
          /* the tier is the four-tier mart's when it has the county; the old five-tier column only
             as a fallback until mart_area_tier is built (mapped onto four: 5 joins 4) */
          const a = AREA_IX.County[c.State + "|" + c.County];
          const t4 = a ? num(a.Tier) : Math.min(4, num(c.Tier));
          return { st: c.State, county: c.County, la: num(c.Latitude), lo: num(c.Longitude),
                   leads: num(c.Leads), leads12: lead12(c), jobs: num(c.Jobs), book: num(c["Booking Rate"]),
                   mi: num(c["Miles To Base"]), score: a ? (a["Data Score"] == null ? null : num(a["Data Score"])) : (c.Score == null ? null : num(c.Score)),
                   tier: t4, band: TIER_BAND(t4), area: a || null,
                   never: a ? num(a["Never A Lead"]) === 1 : num(c.Tier) === -1,
                   budget: b != null ? b * share : null, share,
                   fm60: num(c["Foremen Within 60mi"]), ceil, fair,
                   uncovered: num(c.Uncovered) === 1,
                   pop: num(c.Population), movers: num(c["Movers Per Year"]),
                   income: num(c["Median Income"]), own: num(c["Owner Share Pct"]) };
        }).filter(r => r.la && r.lo);
      }


      /* ===================== THE BASES ON THE MAP =====================
         His ask 2026-09-21: two kinds of base flag -- the ones we have and the ones the analysis
         says to add -- each with a 100-mile reach that appears on hover, and a tooltip carrying
         the crew there now, the crew to add, the states it covers and the jobs a day it can run.

         WHY 100 MILES AND NOT THE 60 THE COUNTY LAYER USES: 60 is the radius inside which a crew
         can be DISPATCHED to a county and still chain a second job, which is what the county
         tooltip answers. 100 is how far a base can SERVE at all -- measured throughput is flat out
         past 100 miles (docs/plans/2026-09-20-bases-expansion-and-the-formula.md). They answer
         different questions and the map says which is which. */
      /* HIS RULING 2026-09-21: 35 miles, not the 100 he first asked for and I built without
         checking. At 100 miles 78% of every covered county was covered by two or more bases, so
         the circles were mostly overlap and the picture carried almost no information. At 35 the
         overlap is 34% and each base visibly owns its own ground -- and it still reaches 82.8% of
         all leads. The loader owns the number (DEPOT_WORK_MI); this is only the fallback. */
      const MI_PER_M = 1609.34;
      function miBetween(la1, lo1, la2, lo2) {
        const R = 3959, rad = Math.PI / 180;
        const dLa = (la2 - la1) * rad, dLo = (lo2 - lo1) * rad;
        const a = Math.sin(dLa / 2) * Math.sin(dLa / 2) +
                  Math.cos(la1 * rad) * Math.cos(la2 * rad) * Math.sin(dLo / 2) * Math.sin(dLo / 2);
        return 2 * R * Math.asin(Math.min(1, Math.sqrt(a)));
      }

      function basesFor() {
        const D = model.depots || {};
        const R = countyRowsFor();
        const N = FC.year ? nextCalc() : null;
        /* which depot pool a base draws its hire from -- his state->depot map, same as the plan */
        const poolOfBase = { NJ: "NJ", NY: "NJ", PA: "PA", DE: "PA", CT: "CT", MA: "CT", RI: "CT" };
        const hireOf = nm => {
          if (!N) return null;
          const q = N.pools.find(x => x.pk === poolOfBase[nm]);
          return q ? { hire: q.hire || 0, peak: q.peak, have: q.have, label: q.label } : null;
        };
        const WORK = +(D.work_mi || 35), SPACING = +(D.min_spacing_mi || 60);
        // `side`: the base's shore of Long Island Sound -- a CT base reaches no Nassau / Suffolk county (2026-09-24)
        const reach = (la, lo, side) => {
          const near = R.filter(r => r.la && r.lo && !acrossSound(side || "", sideOf(r.st, r.county)) &&
                                     miBetween(la, lo, r.la, r.lo) <= WORK);
          const sts = [...new Set(near.map(r => r.st))].sort();
          return { counties: near.length, states: sts,
                   leads: near.reduce((a, r) => a + r.leads, 0),
                   jobs: near.reduce((a, r) => a + r.jobs, 0) };
        };
        const have = (D.bases || []).filter(b => b.lat && b.lon).map(b => {
          const rr = reach(b.lat, b.lon, b.side);
          const h = hireOf(b.name);
          const rate = chainOf(b.name) || chainOf("_all");
          const red = (D.redundancy || []).find(x => x.name === b.name) || null;
          return { kind: "have", name: b.name, label: b.name + " — " + (b.zip || ""), red,
                   la: b.lat, lo: b.lon, zip: b.zip,
                   foremen: b.foremen || 0, helpers: b.helpers || 0, drivers: b.drivers || 0,
                   perDay: rate ? (b.foremen || 0) * rate : null, rate,
                   hire: h, reach: rr };
        });
        /* ONE QUESTION ON THE MAP NOW: where does a base open ground no existing base can reach?
           (The other one -- where would a yard cut the driving on work we already do -- was removed
           on his ruling 2026-09-22: a base is a warehouse with storage in it, not a truck park.) */
        /* MOVERS ARE A MARKET SIZE, NOT DEMAND WE CAPTURE. The ranking below is on movers a year,
           and I disowned it an hour after shipping it without ever saying so on the page: leads per
           10,000 movers run NJ 66.1, MD 6.1, VA 0.6. Every new-ground flag now carries its own
           state's capture beside home's, the crew the plan's aim gives it, and what that crew runs. */
        const capOf = capOfSt, homeSt = CAP_HOME;   // the shared CAP_ST (2026-09-23), not a second sum
        const AIM = model.crew_aim || {};
        /* what the DECIDED expansion implies for a state, so the flag for a base we have chosen
           says how many foremen its own jobs would need rather than only the standing aim */
        const XP = model.expansion || null;
        /* SEASON JOBS AT THE CEILING (2026-09-24). This put a YEAR of capture jobs into four season
           months, so the flag's foremen read ~2.2x. It now takes the season's share of the leads, the
           state's own leads per job (capLpj) and today's level from the clock -- the same basis as the
           expansion card's ceiling row -- and the flag says it is the target, not a forecast. */
        const xpFor = st => {
          if (!XP || !N || !(XP.capture || {})[st]) return null;
          const g = CAP_ST[st];                 // a year of leads over a year of movers (2026-09-23)
          const mv = g ? g.movers : 0;
          if (!mv) return null;
          const now = runOf(st) != null ? runOf(st) : g.cap, want = num(XP.capture[st]);
          if (!(want > now)) return null;
          const rr = N.rows.find(x => x.st === st);
          const jobs = AP_CAPTURE.row({ now, want, movers: mv, lpj: capLpj(rr, N).lpj || 6, share: SEASON_SHARE }).addJobs;
          const rate = chainOf(st) || chainOf("_all") || 1.27;
          return { jobs, fm: jobs / (rate * DAYS_PER_MONTH * (N.core.length || 4)) };
        };
        const coverage = (D.coverage || []).filter(c => !NB_HIDE(c.st, c.label)).map(c => { const rate = chainOf(c.st) || chainOf("_all"); const need = num(AIM[c.st]) || null;
          const xp = xpFor(c.st);
          return { kind: "cover", name: c.label, label: c.label, la: c.lat, lo: c.lon, st: c.st,
                   county: c.county, side: sideOf(c.st, c.county),
                   newMovers: c.new_movers, opens: c.counties_opened, fromBase: c.nearest_base_mi,
                   step: c.step || null, hopFrom: c.hop_from || null, hopMi: c.hop_mi,
                   xpFm: xp ? xp.fm : null, xpJobs: xp ? xp.jobs : null,
                   cap: capOf(c.st), capHome: capOf(homeSt), homeSt, need, rate, perDay: need && rate ? need * rate : null,
                   atHomeRate: capOf(homeSt) != null ? c.new_movers * capOf(homeSt) / 10000 : null,
                   atOwnRate: capOf(c.st) != null ? c.new_movers * capOf(c.st) / 10000 : null,
                   reach: reach(c.lat, c.lon, sideOf(c.st, c.county)) }; });
        return { have, coverage, work: WORK, spacing: SPACING,
                 baseline: D.baseline || null };
      }


      /* ===================== THE FLEET, AS CHIPS =====================
         His ask 2026-09-21: "display the total foreman quantity and truck quantity + rental
         quantity on chips as legends - and on hover display more data."

         Every figure here is nextCalc()'s own, so a chip can never disagree with the plan it sits
         above. The hover carries the working, because a bare number on a map is a number nobody
         can check: where the crews are today, what the peak needs, which bases are empty, and how
         the rental count falls out of owned-versus-needed rather than being a figure we chose. */
      function fleetChips() {
        if (!FC.year) return "";
        const N = nextCalc(), B = basesFor();
        const staffed = B.have.filter(b => b.foremen > 0);
        const empty = B.have.filter(b => !b.foremen);
        const T = (FC.trucks || {});
        const chip = (k, v, sub, tip) =>
          '<span class="ap2-chip3" title="' + esc(tip) + '"><b>' + v + "</b><span>" + k + "</span>" +
          (sub ? "<small>" + sub + "</small>" : "") + "</span>";
        const byBase = staffed.map(b => b.name + " " + b.foremen).join(", ");
        return '<div class="ap2-chips3">' +
          chip("jobs forecast", fmtN(N.tot.jobs), "season " + esc(String(FC.year)),
               "The season's jobs across every planned state, by the method chosen on the plan tab. Every other chip is sized from this.") +
          chip("foremen at peak", fmtN(N.tot.peak),
               (N.tot.haveIsRegister ? fmtN(N.tot.have) + " on the register" : "have " + fmtN(N.tot.have)) + (N.tot.hire ? " · hire +" + N.tot.hire : " · covered"),
               "Today: " + byBase + ". " + (N.tot.haveIsRegister && N.tot.ranLast !== N.tot.have ? fmtN(N.tot.ranLast) + " ran last season; the ones no longer active are not counted. " : "") + (empty.length
                 ? empty.map(b => b.name).join(", ") + " are registered bases with nobody stationed at them."
                 : "Every base is staffed.") +
               " The peak is the busiest single month, so it is not the sum of the year.") +
          chip("helpers", fmtN(N.tot.helpers), (N.crew.helpers || 0) + " per foreman",
               "Helpers ride with a foreman; the count follows the plan's crew shape — one helper and one driver per foreman.") +
          chip("drivers", fmtN(N.tot.drivers), (N.crew.drivers || 0) + " per foreman",
               "Drivers are counted on the closing sheet like foremen, not assumed.") +
          chip("trucks", fmtN(N.tot.trucks), "one per foreman at peak",
               "One truck per foreman working the peak month. " + fmtN(N.owned) +
               (N.perBase ? " of them owned (his count per base), the rest rented." : " are active on the vehicles register today.")) +
          chip("vehicles owned", fmtN((model.fleet || {}).owned_trucks || 0),
               fmtN(N.owned) + (N.perBase ? " planned" : " working the season"),
               "The vehicle register holds " + fmtN((model.fleet || {}).owned_trucks || 0) + " trucks; " + fmtN(N.owned) +
               (N.perBase ? " are owned in this plan: 1 at every base, 2 at the CT main base, 3 each at the NJ and PA main bases" : " of them are counted as working") + ". Insurance runs " + money0((model.fleet || {}).insurance_yearly_total || 0) +
               " a year and parking " + money0((model.fleet || {}).parking_monthly_total || 0) + " a month, company-wide.") +
          chip("rental, last season", fmtN(T.rental_days_last_season || 0) + " days",
               money0(T.rental_usd_last_season || 0) + " at " + money0(T.rental_per_day || 0) + " a day",
               "What the bank was actually charged for rented trucks last season, over " +
               fmtN(T.rental_days_last_season || 0) + " truck-days. It is the measured rate the plan prices the peak from.") +
          chip("rentals at peak", fmtN(N.rentTrucks),
               N.rentTrucks ? money0((N.tot.rent || 0)) + " for the season" : "none needed",
               N.rentTrucks
                 ? "Rentals are what the peak needs minus what we own: " + fmtN(N.tot.trucks) +
                   " needed against " + fmtN(N.owned) + " owned. Priced the dearest of the three " +
                   "quotes we hold, over " + N.coreDays + " season days."
                 : "We own more trucks than the peak needs, so nothing is rented.") +
          chip("salespeople at peak", fmtN(N.sales.peak), esc(String(N.sales.peakWhen || "").split(" ")[0]) + " · " + fmtN(N.sales.lpr) + " leads each",
               "The desk peaks a month ahead of the crews, because leads land about a month before the move." +
               (N.sales.active ? " " + fmtN(N.sales.active) + " carried a full load last season." : "")) +
          chip("marketing", money0(N.tot.mkt), fmtN(N.tot.leads) + " leads",
               "All advertising for the season, post cards included — never planned below what a job cost last season.") +
          "</div>";
      }

      /* ===================== THE CENSUS SURVEY, SHOWN =====================
         His ask 2026-09-21: "somewhere on that page display the SURVEY part which we took from
         that external source we connected." The American Community Survey (ext_acs_zcta) has fed
         the base ranking and the opportunity rank since 2026-09-15 and was never once SHOWN.
         It sits under the map because it is the map's missing half: the map says where our leads
         come from, the survey says how many people move there at all.

         LEADS PER 10,000 MOVERS IS THE LINE THAT MATTERS. Ranking new ground on movers alone --
         which is what the "opens new ground" flags do -- assumes a mover in Virginia is as likely
         to call us as one in New Jersey. Measured, they are two orders of magnitude apart, and a
         base does not close that gap: reviews, referrals and ad density do. The card says so in
         the data's own numbers instead of leaving the flags to imply otherwise. */
      function surveyHtml() {
        const rows = COUNTY.filter(c => SERVICE_AREAS.includes(c.State) && num(c.Population) > 0);
        if (!rows.length) return note("The Census survey columns are not on the county mart yet — they arrive with its next rebuild.");
        const by = {};
        rows.forEach(c => { const g = by[c.State] = by[c.State] || { st: c.State, n: 0, pop: 0, mov: 0, incW: 0, incP: 0, ownW: 0, ownP: 0, leads: 0, jobs: 0, blank: 0 };
          const pop = num(c.Population);
          g.n++; g.pop += pop; g.mov += num(c["Movers Per Year"]); g.leads += lead12(c); g.jobs += num(c.Jobs);
          if (c["Median Income"] != null) { g.incW += pop * num(c["Median Income"]); g.incP += pop; }
          if (c["Owner Share Pct"] != null) { g.ownW += pop * num(c["Owner Share Pct"]); g.ownP += pop; }
          if (!lead12(c)) g.blank++; });
        const S = Object.values(by).sort((a, b) => b.mov - a.mov);
        const T = S.reduce((a, g) => { Object.keys(a).forEach(k => { a[k] += g[k]; }); return a; },
                           { n: 0, pop: 0, mov: 0, incW: 0, incP: 0, ownW: 0, ownP: 0, leads: 0, jobs: 0, blank: 0 });
        const cap = g => g.mov ? 10000 * g.leads / g.mov : null;
        const home = S.slice().sort((a, b) => b.leads - a.leads)[0];
        const maxCap = Math.max.apply(null, S.map(g => cap(g) || 0)) || 1;
        const bar = v => '<span class="ap2-svbar"><i style="width:' + Math.max(1, Math.round(100 * (v || 0) / maxCap)) + '%"></i></span>';
        const line = (g, cls) => "<tr" + (cls ? ' class="' + cls + '"' : "") + "><td><b>" + esc(g.st) + "</b><small> " + fmtN(g.n) + " counties" +
            (g.blank ? ", " + fmtN(g.blank) + " with no lead " + (HAS_L12 ? "in 12 months" : "this year") : "") + '</small></td><td class="num">' + fmtN(g.pop) +
          '</td><td class="num"><b>' + fmtN(g.mov) + '</b></td><td class="num">' + r1(100 * g.mov / (g.pop || 1)) + '%</td><td class="num">' +
          (g.incP ? money0(g.incW / g.incP) : "—") + '</td><td class="num">' + (g.ownP ? r1(g.ownW / g.ownP) + "%" : "—") +
          '</td><td class="num">' + fmtN(g.leads) + '</td><td class="num">' + fmtN(g.jobs) +
          '</td><td class="num"><b>' + r1(cap(g)) + "</b>" + (cls ? "" : bar(cap(g))) + "</td></tr>";
        /* the sentence, from the data: the biggest moving market we barely touch, against home */
        const colds = S.filter(g => g !== home && cap(g) != null && cap(g) < 0.25 * cap(home));
        /* lead with the market that is BIGGER than home and barely touched; failing that, the least-touched */
        const cold = colds.filter(g => g.mov > home.mov).sort((a, b) => cap(a) - cap(b))[0] || colds.slice().sort((a, b) => cap(a) - cap(b))[0];
        const say = home ? '<div class="ap2-say" style="margin:0 0 10px"><b>What the survey says.</b> ' +
          fmtN(T.mov) + " people move house in these " + N_STATES + " states every year; in " + CAP_WIN + " " + fmtN(T.leads) + " of them became a lead — <b>" +
          r1(cap(T)) + " per 10,000 movers</b>. At home in " + esc(home.st) + " it is <b>" + r1(cap(home)) + "</b>." +
          /* the leads that sit in no county (2026-09-24, NOADDR_ST): said beside the capture they are missing from */
          (noAddrSay() ? " " + noAddrSay() : "") +
          (cold ? " In " + colds.map(g => "<b>" + esc(g.st) + "</b> (" + r1(cap(g)) + ")").join(", ") + " we reach less than a quarter of that. <b>" +
                  esc(cold.st) + "</b> moves " + fmtN(cold.mov) + " people a year — " +
                  (cold.mov > home.mov ? "more than " : r1(100 * cold.mov / home.mov) + "% of ") + esc(home.st) + "’s " + fmtN(home.mov) +
                  " — and sends us <b>" + r1(cap(cold)) + "</b>. The market is there; we are not known in it. " +
                  "A base puts a crew nearby, it does not make the phone ring: <b>capture is won by reviews, referrals and ad density</b>, " +
                  "so a new base there needs its own lead plan before it needs a truck." : "") + "</div>" : "";
        const top = rows.slice().sort((a, b) => num(b["Movers Per Year"]) - num(a["Movers Per Year"]));
        const vint = (rows.find(c => c["Survey Vintage"]) || {})["Survey Vintage"] || "ACS 5-year";
        /* A STATE WITH NO FLAG MUST SAY WHY. MA is the biggest market on this table after the
           four we work, and after the Concord base was switched off the coverage search ranked
           Boston the second best place in the country to open. That recommendation is suppressed
           by decision, so the card says it out loud rather than letting the reader conclude the
           numbers ruled it out. The market itself is never hidden -- it is in the table below. */
        const NOEXP = ((model.depots || {}).no_expansion || []).filter(st => by[st]);
        const ruled = NOEXP.length ? '<div class="ap2-note" style="margin:6px 0 10px"><b>' +
          NOEXP.map(st => esc(st)).join(", ") + '</b> ' + (NOEXP.length === 1 ? "carries" : "carry") +
          " no base flag on the map <b>by decision, not by these numbers</b> — " +
          NOEXP.map(st => esc(st) + " moves " + fmtN(by[st].mov) + " people a year and sends us " + r1(cap(by[st])) + " leads per 10,000").join("; ") +
          ". The market stays in this table so the cost of that decision is visible.</div>" : "";
        return say + ruled +
          '<div data-nopage><table data-name="Census survey by state" class="rs-table ap2-next"><thead><tr><th>State</th><th class="num">Population</th>' +
          '<th class="num">People moving a year</th><th class="num">Mover rate</th><th class="num">Median income</th><th class="num">Own their home</th>' +
          '<th class="num">Our leads<small> ' + CAP_WIN_SHORT + '</small></th><th class="num">Our jobs<small> this year</small></th><th class="num">Leads per 10,000 movers<small> ' + CAP_WIN_SHORT + '</small></th></tr></thead><tbody>' +
          S.map(g => line(g)).join("") + line(Object.assign({}, T, { st: "Eight states" }), "ap2-tot") + "</tbody></table></div>" +
          '<div class="ap2-note" style="margin:14px 0 6px"><b>County by county</b> — the biggest moving markets first. A big number on the left with a small one on the right is white space we could take.</div>' +
          '<div class="rs-tablewrap"><table data-name="Census survey by county" class="rs-table"><thead><tr><th>County</th><th>St</th><th class="num">Population</th>' +
          '<th class="num">People moving a year</th><th class="num">Median income</th><th class="num">Own</th><th class="num">Miles to base</th><th>Tier</th>' +
          '<th class="num">Leads<small> ' + CAP_WIN_SHORT + '</small></th><th class="num">Jobs<small> this year</small></th><th class="num">Leads per 10,000 movers<small> ' + CAP_WIN_SHORT + '</small></th></tr></thead><tbody>' +
          top.map(c => { const a4 = AREA_IX.County[c.State + "|" + c.County];
            const b = TIER_BAND(a4 ? num(a4.Tier) : Math.min(4, num(c.Tier)));
            return "<tr><td><b>" + esc(c.County) + "</b></td><td>" + esc(c.State) + '</td><td class="num">' + fmtN(num(c.Population)) +
              '</td><td class="num"><b>' + fmtN(num(c["Movers Per Year"])) + '</b></td><td class="num">' + (c["Median Income"] != null ? money0(num(c["Median Income"])) : "—") +
              '</td><td class="num">' + (c["Owner Share Pct"] != null ? r1(num(c["Owner Share Pct"])) + "%" : "—") + '</td><td class="num">' + r1(num(c["Miles To Base"])) +
              '</td><td><i class="ap2-sw ' + b + '"></i> ' + esc(TIER_LABEL[b]) + '</td><td class="num">' + fmtN(lead12(c)) + '</td><td class="num">' + fmtN(num(c.Jobs)) +
              '</td><td class="num">' + (c["Leads Per 10k Movers"] != null ? r1(num(c["Leads Per 10k Movers"])) : "—") + "</td></tr>"; }).join("") +
          "</tbody></table></div>" +
          note("Source: the U.S. Census Bureau’s American Community Survey (" + esc(vint) + "), by zip, rolled up to the county. <b>People moving a year</b> is population × the share of " +
               "<b>people</b> aged 1 and over who lived somewhere else a year ago — people, not households. " +
               "<b>Leads per 10,000 movers</b> sets " + CAP_WIN + " of leads against a year of movers" + (HAS_L12 ? ", so both halves cover a year" : "") +
               "; jobs are this year to date. <b>All companies</b> — Delaware’s figure includes Tuji’s own leads, " +
               "which is why it reads so high. Income and ownership are population-weighted." +
               /* beside the county table too (2026-09-24): Monmouth's row is the one they left */
               (noAddrShort() ? " " + noAddrShort() + " — Monmouth’s row is the one they used to sit in." : ""));
      }

      /* "IF WE IDENTIFY A BASE AS NEGATIVE, WHY DO WE PUSH MARKETING THERE?" (his question 2026-09-21).
         Because nothing pushes it: a county's budget is its share of its state's LEADS, and the tier
         never enters. That was called "a real hole" in chat and left live. The strip says where the
         money lands by colour, and why the red part cannot simply be switched off: measured
         2026-09-21, 43.7% of the leads in Fix counties come from pay-per-lead marketplaces (Angi,
         Thumbtack), which bill wherever the lead appears, so about a third of what lands in red --
         roughly $17k of $50.7k -- is money anyone can actually steer. Fix counties return $176 a
         lead against $418 in Push, so that third is worth moving. */
      /* ONE LINE THAT MAKES THE POINT BEFORE ANYONE READS THE COLOURS (his ask 2026-09-22: this is
         the only page that gets presented). Everything in it is counted off the same rows the map is
         drawn from, so the sentence can never disagree with the picture above it. */
      function headlineStrip(R) {
        const inArea = R.filter(r => SERVICE_AREAS.includes(r.st));
        const movers = inArea.reduce((a, r) => a + r.movers, 0);
        const covered = inArea.filter(r => r.fm60 > 0);
        const covMovers = covered.reduce((a, r) => a + r.movers, 0);
        // a year of leads over a year of movers, off the shared CAP_ST (2026-09-23); the blank count
        // is on the same trailing year, so the sentence does not mix windows
        const cap = capAll(SERVICE_AREAS).cap;
        const blank = inArea.filter(r => !r.leads12).length;
        if (!movers || cap == null) return "";
        /* THE BIGGEST MARKET NO CREW CAN REACH -- but never one in a state we have ruled out. The
           first version named Middlesex MA, which is the largest by movers and precisely the place he
           had just decided not to expand into; a headline that argues for the thing we rejected is
           worse than no headline. */
        const noGo = (model.depots || {}).no_expansion || [];
        const gap = inArea.filter(r => !r.fm60 && noGo.indexOf(r.st) < 0)
          .slice().sort((a, b) => b.movers - a.movers)[0];
        return '<div class="ap2-headline"><span class="n">' + fmtN(movers) + "</span> people move house a year across these " +
          fmtN(inArea.length) + " counties. <b>" + Math.round(100 * covMovers / movers) + "%</b> of them are within 60 miles of one of our crews, and we reach <b>" +
          r1(cap) + " in every 10,000</b> (leads in " + CAP_WIN + ")." +
          (gap ? " The largest market no crew can reach is <b>" + esc(gap.county) + " " + esc(gap.st) + "</b>, " + fmtN(gap.movers) + " movers a year." : "") +
          " <span class=\"q\">" + fmtN(blank) + " counties have sent us no lead " + (HAS_L12 ? "in the last 12 months" : "this year") + ".</span></div>";
      }

      function budgetByBand(R) {
        const by = {}; let tot = 0;
        R.forEach(r => { if (r.budget > 0) { by[r.band] = (by[r.band] || 0) + r.budget; tot += r.budget; } });
        if (!tot) return "";
        const seg = b => by[b] ? '<span class="ap2-mk"><i class="ap2-sw ' + b + '"></i>' + TIER_LABEL[b] + " <b>" + money0(by[b]) + "</b> · " + Math.round(100 * by[b] / tot) + "%</span>" : "";
        return '<div class="ap2-note" style="margin:2px 0 8px"><b>Where the marketing lands, by tier:</b> ' + ["t1", "t2", "t3", "t4", "grey"].map(seg).join(" ") +
          (by.t4 ? " — the budget follows <b>leads, not the tier</b>, so Tier 4 counties still draw money. Most of it cannot be switched off: about 44% of the leads in the weakest counties are " +
                    "pay-per-lead marketplaces (Angi, Thumbtack) that bill wherever the lead appears. <b>Roughly a third of the red share is steerable</b>, and it is worth steering — " +
                    "a lead in the weakest counties returned $176 against $418 in the strongest <small style=\"display:inline\">(measured 21 Sep 2026)</small>." : "") + "</div>";
      }

      /* ===================== THE WHAT-IF =====================
         His ask 2026-09-21: "i need to be able to do the adjustmnets live, like change the base
         location live, change budget, increase crew and so on -- how the changes will affect it?
         very functional analytical projection kind of thing."

         WHAT THIS TOOL REFUSES TO DO IS THE POINT OF IT. Four things were measured before a line of
         it was written (2026-09-22, each re-derived by a second pass told to refute the first), and
         three of them say a lever he named barely moves the answer:

           CREWS DO NOT BUY JOBS. Foremen reached 90% of the season's maximum on 7 days of 123 in
           2025 and 3 of 123 in 2026, and leads asking for those dates booked at the same rate as any
           other (16.2% against 16.1%). Capacity cost about 50 jobs in 2026 and nearer nothing in
           2025, on a handful of month-end dates. So a crew added here changes COST and not jobs, and
           the only job a crew can win back is bought with the surge lever, capped at what was lost.

           BUDGET DOES NOT BUY JOBS EITHER, at least not measurably: +22% of advertising bought +10
           jobs, the de-seasonalised elasticity is -0.06, and a third of the ledger is pay-per-lead,
           so spend FOLLOWS leads rather than causing them. The dial therefore defaults to ZERO
           response. He can type the elasticity he believes and argue from the difference -- that
           gap is the honest shape of the disagreement, and it is better on the screen than in a row.

           A BASE DOES NOT INSTANTLY RAISE BOOKING. It does raise it eventually: inside 15 miles of a
           STAFFED base New Jersey books 31.6% against 21.1% at 15-35 miles, Pennsylvania 35.6%
           against 18.0%, odds ratios 1.84 and 1.63 with lead source held equal, and nothing beyond
           about 25 miles. Whether that is the mileage or simply being known where you are known
           cannot be separated, so the ring is worth a slider that starts at nought and is labelled
           "how much of it has arrived", never a number that appears the day the lease is signed.

           WHAT A BASE BUYS TODAY IS DRIVING, and it is small: about $1.11 a road mile in fuel and
           tolls, roughly 1.4 road miles per straight-line mile as crews are actually dispatched, and
           crew pay does not move with distance at all until the travel passes ~120 road miles.

         So the lever that moves this plan is CAPTURE -- 66 leads per 10,000 movers at home against 6
         in Maryland and 0.6 in Virginia -- and the tool is built to make that obvious rather than to
         flatter the idea that another yard or another truck is what the season is short of. */
      const SCN = {
        ROAD_PER_STRAIGHT: 1.4,   // measured: 1.41 road mi on the to+from legs per straight-line mi
        ROAD_MI_USD: 1.11,        // fuel $0.79 (7 mpg x WEX) + tolls ~$0.22, +10% -- crew pay is flat
        RING_MI: 15, RING_PTS: 10,// +10.5 pts NJ / +17.6 PA inside 15 mi of a STAFFED base; nil past 25
        SURGE_CAP: 55,            // jobs lost to capacity in the worst measured season (2026)
        TRUCK_SEASON: 13400,      // one more crew, one season: 4.39 Enterprise cycles x $3,050
      };
      /* LEADS PER JOB FOR A CAPTURE STATE (2026-09-24): the state's OWN last-season ratio whenever it
         ran a season of jobs (10+), not only past the plan's 40-job gate. Maryland ran 23 jobs on 192
         Apr-Jul leads -- 8.3 a job, and the Elkridge listing's leads book about 10% -- so pricing its
         capture at the company's 5.61 counted about half as many jobs again as its own history
         supports. Raw ratio, before the budget floor: this converts leads into jobs, it buys nothing. */
      const capLpj = (r, N) => AP_CAPTURE.lpj(r, N.mkt.lpjAll);
      /* opts (2026-09-24), not part of the saved scenario:
           capture  false -- price every lever except capture; true -- count it even when the
                    scenario's targets are ceilings (what reaching them is worth). Left out, the
                    scenario's own `ceiling` decides (AP_CAPTURE.counts).
         ONE BASIS FOR "NOW" (2026-09-24 review). The card measured its ceilings from the clock's
         level (PA 43.6, MD 7.7) and priced Season 2027 without capture; one click on "Open it in the
         What-if" priced the SAME targets from the 12-month dial (PA 47.5, MD 7.3) and counted them:
         the card said -$580, the What-if +$187,718 for the same expansion (rendered on this model).
         The capture lever now measures every state from today's level -- Zip to Zip, latest three
         complete months, seasonally adjusted (model.capture_clock) -- and falls back to the 12-month
         dial only where the clock has no level; the flag's foremen (xpFor) already did. The dial is
         still shown beside it. Zip to Zip is also the plan's own company (his 16 Sep "only ZIP"),
         which the all-company dial is not: Delaware's 222.6 carries Tuji, its Zip to Zip level 85.6. */
      function scenarioCalc(override, opts) {
        opts = opts || {};
        const N = nextCalc(), c = override || inputs.scn;
        const base = { jobs: N.tot.jobs, revenue: N.tot.revenue || 0, expense: N.tot.expense || 0,
                       rent: N.tot.rent || 0, mkt: N.tot.mkt || 0 };
        base.net = base.revenue - base.expense - base.rent - base.mkt;
        const perJob = base.jobs ? base.revenue / base.jobs : 0;
        const moves = [];                       // every line the scenario changes, with its reason
        let dJobs = 0, dMkt = 0, dRent = 0, dCost = 0;

        /* ---- the capture dial, per state: the one lever the data says is large ----
           SEASON LEADS (2026-09-24). (want - now) x movers / 10,000 is a YEAR of extra leads; it used
           to be divided by leads per SEASON job and set beside a May-Aug plan, so every capture figure
           on this page -- the expansion card's "+$455,571 Season 2027" among them -- was about 2.2x the
           season. Now the points convert to the season's share of that year (SEASON_SHARE), and the
           calendar year is kept beside it (addLeadsYear). Everything downstream -- jobs, marketing, the
           truck over four months -- is then season-consistent without further edits.
           A state in c.listing reaches its capture through a Business Profile listing: those leads
           carry no advertising, so its cost per lead is nil (the critic's correction, 2026-09-24).
           The arithmetic is AP_CAPTURE.row's; a ceiling scenario keeps it out of the totals. */
        const capRows = [];
        const listing = Array.isArray(c.listing) ? c.listing : [];
        const counted = AP_CAPTURE.counts(c, opts);
        SERVICE_AREAS.forEach(st => {
          const g = CAP_ST[st];                 // trailing 12 months, the shared CAP_ST (2026-09-23)
          const movers = g ? g.movers : 0;
          if (!movers) return;
          const lv = runOf(st), now = lv != null ? lv : g.cap;
          const r = N.rows.find(x => x.st === st);
          const L = capLpj(r, N);
          const want = (c.capture || {})[st] == null ? null : +c.capture[st];
          const viaListing = listing.indexOf(st) >= 0;
          const row = Object.assign({ st, dial: g.cap, level: lv, lpjOwn: L.own, planLeads: r ? r.leads : 0 },
            AP_CAPTURE.row({ now, want, movers, lpj: L.lpj, cpl: N.mkt.cplOf(st), viaListing, share: SEASON_SHARE }));
          if (row.addJobs && counted) { dJobs += row.addJobs; dMkt += row.addMkt; }
          capRows.push(row);
        });
        const capJobs = counted ? capRows.reduce((a, r) => a + (r.addJobs || 0), 0) : 0;
        if (capJobs > 0) moves.push({ k: "capture", l: "Reaching more of the movers",
          why: capRows.filter(r => r.addJobs).map(r => esc(r.st) + " " + r1(r.now) + " \u2192 " + r1(r.want) + " per 10k: +" +
                 fmtN(r.addLeads) + " season leads (" + Math.round(SEASON_SHARE * 100) + "% of +" + fmtN(r.addLeadsYear) + " a year), " +
                 r1(r.lpj) + " a job" + (r.viaListing ? ", through a listing: no ad cost" : "")).join("; "),
          jobs: capJobs, usd: capJobs * perJob - capRows.reduce((a, r) => a + (r.addMkt || 0), 0) - capJobs * (base.jobs ? base.expense / base.jobs : 0) });

        /* ---- a new base at a zip ---- */
        let dep = null, ring = null;
        const picks = (basesFor().coverage || []);
        const chosen = (c.picks || []).map(l => picks.find(x => x.label === l)).filter(Boolean);
        if (chosen.length || (c.zip && /^\d{5}$/.test(c.zip))) {
          dep = chosen.length
            ? depotAt(chosen.map(x => ({ lat: x.la, lon: x.lo, side: x.side || "" })), chosen.map(x => x.label).join(" + "))
            : depotTry(c.zip);
          if (dep) {
            const savedMi = Math.max(0, num(dep.saved_mi_per_job));
            dep.driving = savedMi * base.jobs * SCN.ROAD_PER_STRAIGHT * SCN.ROAD_MI_USD;
            {
              /* a county in reach of TWO new yards is still one county */
              const near = COUNTY.filter(x => num(x.Latitude) &&
                dep.pts.some(q => !acrossSound(q.side || "", sideOf(x.State, x.County)) &&   // the Sound (2026-09-24)
                                 hav(num(x.Latitude), num(x.Longitude), q.lat, q.lon) <= SCN.RING_MI));
              const nearLeads = near.reduce((a, x) => a + num(x.Leads), 0);
              const allLeads = COUNTY.reduce((a, x) => a + num(x.Leads), 0);
              const share = allLeads ? nearLeads / allLeads : 0;
              const planLeads = share * N.tot.leads;              // this year's shape, next season's volume
              const lpjA = N.mkt.lpjAll || 6;
              ring = { counties: near.length, leads: planLeads,
                       jobs: planLeads * (SCN.RING_PTS / 100) * (num(c.maturity) / 100) / Math.max(1, lpjA / (lpjA)) };
              /* a booking-rate rise turns leads into jobs directly: +pts% of the leads in the ring */
              ring.jobs = planLeads * (SCN.RING_PTS / 100) * (num(c.maturity) / 100);
              dJobs += ring.jobs;
            }
            dCost += num(c.park) * (N.core.length || 4) * dep.n;  // parking, for the season, per yard
            dCost -= dep.driving;                                  // a saving is a negative cost
            moves.push({ k: "base", l: (dep.n > 1 ? dep.n + " bases: " : "A base at ") + esc(dep.label),
              why: (savedMi > 0 ? r2(savedMi) + " mi/job less driving" : "no driving saved") +
                   (ring && ring.jobs > 0 ? ", " + r1(ring.jobs) + " jobs from the home ring at " + Math.round(num(c.maturity)) + "% maturity" : "") +
                   ", " + money0(num(c.park) * dep.n) + " a month of parking",
              jobs: ring ? ring.jobs : 0,
              usd: dep.driving - num(c.park) * (N.core.length || 4) * dep.n +
                   (ring ? ring.jobs * (perJob - (base.jobs ? base.expense / base.jobs : 0)) : 0) });
          }
        }

        /* ---- the marketing budget, at whatever response he believes ---- */
        const bp = num(c.budgetPct) / 100, el = num(c.elast);
        if (bp) {
          const addMkt = base.mkt * bp, addJobs = base.jobs * bp * el;
          dMkt += addMkt; dJobs += addJobs;
          moves.push({ k: "budget", l: (bp > 0 ? "+" : "") + Math.round(bp * 100) + "% marketing",
            why: el ? "at the " + r2(el) + " response you typed" : "at the measured response, which is nil \u2014 +22% once bought +10 jobs",
            jobs: addJobs, usd: addJobs * (perJob - (base.jobs ? base.expense / base.jobs : 0)) - addMkt });
        }

        /* ---- surge crews on the month-end dates, capped at what capacity really cost ---- */
        const sd = Math.max(0, num(c.surgeDays)), sc = Math.max(0, num(c.surgeCrews));
        if (sd && sc) {
          const rate = chainOf("_all") || 1.27;
          const raw = sd * sc * rate;
          const got = Math.min(raw, SCN.SURGE_CAP);
          const cost = sd * sc * (N.perDay || 154);
          dJobs += got; dRent += cost;
          moves.push({ k: "surge", l: fmtN(sc) + " extra crew" + (sc === 1 ? "" : "s") + " on " + fmtN(sd) + " peak days",
            why: raw > got ? "capped at " + SCN.SURGE_CAP + " \u2014 that is all capacity cost the worst measured season"
                           : r2(rate) + " jobs a foreman-day, on days the work was actually turned away",
            jobs: got, usd: got * (perJob - (base.jobs ? base.expense / base.jobs : 0)) - cost });
        }

        /* ---- crews for the season: cost only, because capacity did not bind ---- */
        const cr = Math.round(num(c.crews));
        if (cr) {
          const cost = cr * SCN.TRUCK_SEASON;
          dRent += cost;
          moves.push({ k: "crews", l: (cr > 0 ? "+" : "") + cr + " crew" + (Math.abs(cr) === 1 ? "" : "s") + " for the season",
            why: "no jobs attached: crews did not cap the season. " + money0(SCN.TRUCK_SEASON) + " of truck each",
            jobs: 0, usd: -cost });
        }

        /* JOBS HAVE TO PAY FOR THE CREWS THAT RUN THEM (2026-09-22). Job expense scales with the
           jobs, so crew PAY was always in -- but the truck a new crew needs is a fixed cost that
           was not, and 400 extra Virginia jobs need about four more foremen. Surge crews are left
           out because they carry their own cost already. Crews do not CREATE jobs; jobs create the
           need for crews, which is the direction the measurement supports.
           SEASON JOBS OVER SEASON CAPACITY (2026-09-24): capture jobs used to be a YEAR's, crammed into
           the four core months here, so the truck line overstated by the same ~2.2x as the jobs. They
           are season jobs now (scenarioCalc's capture block), so this line needed no edit of its own. */
        const demandJobs = dJobs - (moves.filter(m => m.k === "surge").reduce((a, m) => a + m.jobs, 0));
        if (demandJobs > 0.05) {
          const rate = chainOf("_all") || 1.27;
          const perSeason = rate * DAYS_PER_MONTH * (N.core.length || 4);
          /* NOT ROUNDED UP. A whole truck for 1.9 extra jobs is a $13,400 cliff: it made a small
             scenario read as a loss and, beside it, a large one look cheap. The truck is RENTED --
             $3,050 a 28-day cycle, and the season's own rent line is already priced by the day --
             so marginal capacity really is close to linear and the fraction is the honest cost. */
          const need = demandJobs / perSeason;
          if (need > 0.004) { const cost = need * SCN.TRUCK_SEASON; dRent += cost;
            moves.push({ k: "needcrew", l: (need < 0.1 ? "Part of a crew" : r1(need) + " more crew" + (need >= 1.05 || need < 0.95 ? "s" : "")) + " to run the extra jobs",
              why: r1(demandJobs) + " jobs at " + r2(rate) + " a foreman-day over " + (N.core.length || 4) +
                   " season months \u2014 their pay is already inside job expense; this is the truck, rented by the day",
              jobs: 0, usd: -cost }); }
        }
        const jobs = base.jobs + dJobs;
        const k = base.jobs ? jobs / base.jobs : 1;
        const scn = { jobs, revenue: base.revenue * k, expense: base.expense * k,
                      rent: base.rent + dRent, mkt: base.mkt + dMkt, extra: dCost };
        scn.net = scn.revenue - scn.expense - scn.rent - scn.mkt - scn.extra;
        return { N, base, scn, moves, capRows, counted, dep, ring, perJob, picks };
      }

      /* ===================== THE EXPANSION HE DECIDED, BESIDE THE PLAN =====================
         2026-09-22: "ok lets go with MD and PA", after the what-if priced all five picks. He also
         chose to keep it OUT of the Season plan -- the plan stays the number the history supports,
         so nobody staffs for work that has not been won -- to plan on the conservative capture
         rather than the modelled one, and to open Pennsylvania first.

         It is priced here by exactly the engine the what-if uses, from the decision that travels in
         the model, so this card and that pane can never drift apart or be separately edited into
         disagreement. Nothing on it is added to a plan total anywhere on this page. */
      function expansionScn() {
        const X = model.expansion; if (!X) return null;
        const path = X.capture_path || {};
        // ceiling (2026-09-24 review): the What-if opened from the card prices it as the card does
        return Object.assign({}, SCN0, { picks: (X.steps || []).map(s2 => s2.base),
                                         capture: Object.assign({}, X.capture || {}),
                                         listing: Object.keys(path).filter(st => path[st] === "listing"),
                                         ceiling: X.ceiling !== false,
                                         maturity: num(X.maturity) });
      }
      /* THE CLOCK ON THE CARD (2026-09-24). The card printed "+$454,991, Season 2027" for the targets:
         a YEAR of leads priced as a season (~2.2x), measured from the 12-month dial, and credited to
         "the expansion" although Maryland's rise so far came from a listing with no yard. Now:
           \u00b7 Season 2027 counts NOTHING beyond today's level -- the targets are CEILINGS until a new
             step is real (3 months above the old level) -- so the plan-beside table moves only by
             the yards' own line;
           \u00b7 the ceilings (a season and a calendar year at target) are priced from today's level
             (the clock's Zip to Zip rate), at each state's own leads per job, with no ad cost where a
             listing is the path;
           \u00b7 what is ALREADY happening without a yard is said on its own line, and belongs to the
             plan, not to the expansion;
           \u00b7 "Open it in the What-if" loads the same scenario AS CEILINGS, from the same "now", so
             the pane's Season total is this card's -$580, not the +$187,718 the first build showed
             one click away (2026-09-24 review). */
      const mSgn =v => v < 0 ? "\u2212" + money0(-v) : money0(v);   // money0 prints "$-551"
      function ceilingOf(sc, st) {
        const X = model.expansion || {};
        const one = Object.assign({}, sc, { picks: [], zip: "", capture: { [st]: num((X.capture || {})[st]) } });
        const C = scenarioCalc(one, { capture: true });   // what reaching it is worth: counted here only
        const row = C.capRows.find(r => r.st === st) || {};
        const season = C.scn.net - C.base.net;
        return { st, row, season, year: SEASON_SHARE ? season / SEASON_SHARE : null,
                 jobs: C.scn.jobs - C.base.jobs };
      }
      function whenHtml(st, want) {
        const c = clkOf(st), nm = ST_NAME[st] || st;
        /* <strong>, never <b>, inside the box: `.ap2-xps b` is the box's block-level heading */
        const S_ = t => "<strong>" + t + "</strong>";
        if (!c || c.level == null) return '<div class="ap2-xps"><b>' + esc(nm) + "</b><span>no clock</span><small>The capture clock is missing from the model \u2014 run " + S_("sources=area-plan") + ".</small></div>";
        const t = c.target || {};
        const lm = (c.level_months || []);
        const win = lm.length ? ymLabel(lm[0]).slice(0, 3) + "\u2013" + ymLabel(lm[lm.length - 1]) : "the latest three months";
        const since = c.sa && c.sa[0] ? c.sa[0][0] : "";
        const steps = (c.steps || []).filter(s => (s.dir > 0 || s.status === "real") && s.ym >= since);
        const stepSay = steps.length ? steps.slice(-3).map(s => S_(esc(ymLabel(s.ym))) +
            (s.name ? " \u2014 " + esc(s.name) : " \u2014 cause not named") + " (" + r1(s.before) + " \u2192 " + r1(s.after) +
            (s.status === "provisional" ? ", " + S_("provisional") + ": " + s.months + " of " + ((CLK.rule || {}).confirm_months || 3) + " months" : "") + ")").join("; ")
          : "no step since " + esc(ymLabel((c.sa && c.sa[0] ? c.sa[0][0] : CLK.last_month)));
        const sister = c.sister_pts != null && c.sister_pts >= 0.3
          ? " The page\u2019s all-company 12-month " + r1(capOfSt(st)) + " includes about " + S_(r1(c.sister_pts)) + " of Tuji leads, which are going away." : "";
        const catchUp = c.dial_catches_up
          ? " The 12-month figure keeps moving on its own until about " + S_(esc(ymLabel(c.dial_catches_up))) + ", as the months before the last step leave its window \u2014 read the level, not the dial." : "";
        const ceil = !(want > c.level) ? "at or under today\u2019s level: nothing to count"
          : t.step_like && t.steps_needed != null
            ? "a " + S_("ceiling") + ": it needs about " + S_(r1(t.steps_needed)) + " more step" + (t.steps_needed >= 1.5 ? "s" : "") + " the size of " + esc(t.step_like.name || "the last one") + "\u2019s (+" + r1(t.step_like.size) + "). $0 counted for Season " + esc(String(FC.year)) + " beyond today\u2019s level."
            : t.was_at_target
              ? "a " + S_("return") + ", not growth: the 12-month figure sat at or above " + r1(want) + " from " + esc(ymLabel(t.was_at_target[0])) + " to " + esc(ymLabel(t.was_at_target[1])) +
                (t.peak_t12_all ? " (peak " + r1(t.peak_t12_all[1]) + ", " + esc(ymLabel(t.peak_t12_all[0])) + ")" : "") + ". Not at today\u2019s rate: $0 counted until it turns up."
              : "a " + S_("ceiling") + ": nothing measured says it arrives by itself. $0 counted for Season " + esc(String(FC.year)) + ".";
        return '<div class="ap2-xps"><b>' + esc(nm) + " \u2014 " + r1(c.level) + " today \u2192 " + r1(want) + "</b><span>" +
            (steps.some(s => s.status === "provisional" && s.dir > 0) ? "a new step is forming"
              : steps.length && steps[steps.length - 1].dir < 0 ? "stepped down"
              : c.t12 != null && c.level < 0.95 * c.t12 ? "running below its 12-month figure" : "holding at its level") + "</span>" +
          "<small>Zip to Zip, " + esc(win) + ", seasonally adjusted, per 10,000 movers a year (12 months: " + r1(c.t12) + "). Steps: " + stepSay + "." + sister + catchUp +
            " The target is " + ceil + "</small></div>";
      }
      function expansionHtml() {
        const X = model.expansion, sc = expansionScn();
        if (!X || !sc || !FC.year) return "";
        const Y = String(FC.year);
        const steps = (X.steps || []).slice().sort((a, b) => (a.order || 0) - (b.order || 0));
        const sts = steps.map(s2 => s2.state).filter((st, i, a) => st && a.indexOf(st) === i && (X.capture || {})[st] != null);
        // Season Y on the clock: every lever but capture -- the yards' own line
        const S = scenarioCalc(sc, { capture: false });
        const dJobs = S.scn.jobs - S.base.jobs, dNet = S.scn.net - S.base.net;
        const baseMove = S.moves.find(m => m.k === "base");
        // the ceilings, per state, measured from today's level (scenarioCalc's one basis)
        const ceil = sts.map(st => ceilingOf(sc, st)).filter(x => x.row && x.row.addJobs > 0);
        const cS = ceil.reduce((a, x) => a + x.season, 0), cY = ceil.reduce((a, x) => a + (x.year || 0), 0);
        const N = S.N;
        /* ALREADY HAPPENING WITHOUT A YARD: today's level for a season, against last season and
           against what the plan carries. It is the PLAN's (history catching up), never the expansion's. */
        const happening = sts.map(st => { const c = clkOf(st), g = CAP_ST[st], r = N.rows.find(x => x.st === st);
          if (!c || c.level == null || !g || !r) return null;
          const L = capLpj(r, N);
          const lead = AP_CAPTURE.seasonLeads(c.level, g.movers, SEASON_SHARE).season;
          return { st, level: c.level, lead, last: r.leadsLast, jobs: L.lpj ? lead / L.lpj : null, lpj: L.lpj,
                   plan: r.jobs, ran: r.jobsLast }; }).filter(Boolean);
        const hRow = h => { const gap = h.jobs != null ? h.jobs - h.plan : null;
          return "<tr><td><b>" + esc(ST_NAME[h.st] || h.st) + '</b></td><td class="num">' + r1(h.level) + '</td><td class="num">' + fmtN(h.lead) +
          '</td><td class="num">' + fmtN(h.last) + '</td><td class="num">' + fmtN(h.jobs) + "<small>at " + r1(h.lpj) + ' a job</small></td><td class="num">' + fmtN(h.ran) +
          '</td><td class="num">' + fmtN(h.plan) + '</td><td class="num"><b class="' + (gap >= 0.5 ? "ap2-ok" : gap <= -0.5 ? "ap2-hire" : "") + '">' +
            (gap == null ? "—" : (gap >= 0.5 ? "+" : gap <= -0.5 ? "−" : "") + fmtN(Math.abs(gap))) + "</b></td></tr>"; };
        const ahead = happening.filter(h => h.jobs != null && h.jobs - h.plan >= 0.5);
        const behind = happening.filter(h => h.jobs != null && h.jobs - h.plan <= -0.5);
        return '<div class="ap2-say" style="margin:0 0 10px"><b>Decided ' + esc(dayLabel(X.decided_on)) +
            ': Maryland and Pennsylvania.</b> Deliberately <b>not inside the ' + esc(Y) + ' plan above</b> \u2014 that number is what the history supports. ' +
            'Since 24 Sep 2026 the targets are <b>ceilings</b>: each state\u2019s capture is read as today\u2019s level and the steps that got it there, ' +
            'and Season ' + esc(Y) + ' counts <b>nothing beyond today\u2019s level</b> until a new step has run three months. ' +
            'Maryland\u2019s yard waits for the Montgomery listing test (below), which reads out in Sep 2027.</div>' +
          '<div class="ap2-xp">' + steps.map(st => '<div class="ap2-xps"><b>' + st.order + ". " + esc(st.base) + "</b>" +
            "<span>" + esc(st.when) + "</span><small>" + esc(fillCap(st.why)) + (runSay(st) ? ". " + esc(runSay(st)) : "") + "</small></div>").join("") + "</div>" +
          '<div class="ap2-xp" style="margin-top:10px">' + sts.map(st => whenHtml(st, num(X.capture[st]))).join("") + "</div>" +
          '<div class="ap2-gt-h" style="margin-top:14px">Season ' + esc(Y) + " on the clock \u2014 nothing counted beyond today\u2019s level</div>" +
          '<div class="rs-tablewrap"><table data-name="The expansion, beside the plan" class="rs-table ap2-next"><thead><tr>' +
            "<th>Season " + esc(Y) + '</th><th class="num">The plan</th><th class="num">With the expansion</th><th class="num">Difference</th></tr></thead><tbody>' +
            '<tr><td><b>Jobs</b><small>the yards\u2019 home ring only: capture beyond today\u2019s level counts nothing yet</small></td><td class="num">' + fmtN(S.base.jobs) + '</td><td class="num">' + fmtN(S.scn.jobs) +
              '</td><td class="num"><b>' + (dJobs >= 0.5 ? "+" : "") + fmtN(dJobs) + "</b></td></tr>" +
            '<tr><td>Marketing it needs</td><td class="num">' + money0(S.base.mkt) + '</td><td class="num">' + money0(S.scn.mkt) +
              '</td><td class="num">' + mSgn(S.scn.mkt - S.base.mkt) + "</td></tr>" +
            '<tr><td>Crews it needs<small>the truck; their pay is inside job expense</small></td><td class="num">\u2014</td><td class="num">' +
              (() => { const m = S.moves.find(x => x.k === "needcrew"); return m ? esc(m.l.replace(" to run the extra jobs", "")) : "\u2014"; })() +
              '</td><td class="num">' + mSgn(S.base.rent - S.scn.rent) + "</td></tr>" +
            '<tr><td>Parking, net of the driving saved</td><td class="num">\u2014</td><td class="num">' +
              mSgn(S.scn.extra) + '</td><td class="num">' + mSgn(-S.scn.extra) + "</td></tr>" +
            '<tr class="ap2-tot"><td><b>Net before overhead</b></td><td class="num">' + money0(S.base.net) + '</td><td class="num">' +
              money0(S.scn.net) + '</td><td class="num"><b class="' + (dNet >= 0 ? "ap2-ok" : "ap2-hire") + '">' + mSgn(dNet) + "</b></td></tr>" +
          "</tbody></table></div>" +
          (ceil.length ? '<div class="ap2-gt-h" style="margin-top:14px">The targets are ceilings \u2014 what reaching them would be worth, ' +
              (CLK ? "from today\u2019s level" : "from the 12-month figure (the capture clock is missing)") + "</div>" +
            '<div class="rs-tablewrap"><table data-name="The targets, as ceilings" class="rs-table ap2-next"><thead><tr>' +
            '<th>Ceiling</th><th class="num">Today</th><th class="num">Target</th><th class="num">Season leads</th>' +
            '<th class="num">Season jobs</th><th class="num">A season</th><th class="num">A year</th><th class="num">In ' + esc(Y) + "</th></tr></thead><tbody>" +
            ceil.map(x => "<tr><td><b>" + esc(ST_NAME[x.st] || x.st) + "</b><small>" + r1(x.row.lpj) + " leads a job" + (x.row.lpjOwn ? " (its own)" : " (the company\u2019s)") +
                (x.row.viaListing ? " \u00b7 through a listing: no ad cost" : " \u00b7 $" + r1(x.row.cpl) + " a lead") + '</small></td><td class="num">' + r1(x.row.now) +
              '</td><td class="num">' + r1(x.row.want) + '</td><td class="num">+' + fmtN(x.row.addLeads) + "<small>of +" + fmtN(x.row.addLeadsYear) + ' a year</small></td><td class="num">+' + r1(x.row.addJobs) +
              '</td><td class="num">' + mSgn(x.season) + '</td><td class="num">' + mSgn(x.year) + '</td><td class="num"><b>$0</b></td></tr>').join("") +
            '<tr class="ap2-tot"><td><b>Both</b></td><td></td><td></td><td class="num">+' + fmtN(ceil.reduce((a, x) => a + x.row.addLeads, 0)) +
              '</td><td class="num">+' + r1(ceil.reduce((a, x) => a + x.row.addJobs, 0)) + '</td><td class="num"><b>' + mSgn(cS) + '</b></td><td class="num">' + mSgn(cY) +
              '</td><td class="num"><b>$0</b></td></tr></tbody></table></div>' : "") +
          (happening.length ? '<div class="ap2-gt-h" style="margin-top:14px">Already happening without a yard \u2014 today\u2019s level held for a season, against the plan</div>' +
            '<div class="rs-tablewrap"><table data-name="Already happening, without a yard" class="rs-table ap2-next"><thead><tr>' +
            '<th>State</th><th class="num">Level</th><th class="num">Apr\u2013Jul leads</th><th class="num">Last season</th>' +
            '<th class="num">Season jobs</th><th class="num">Ran</th><th class="num">Plan</th><th class="num">Vs plan</th></tr></thead><tbody>' +
            happening.map(hRow).join("") + "</tbody></table></div>" : "") +
          note("<b>How to read it.</b> The first table is Season " + esc(Y) + " as the clock sees it: only the yards\u2019 own line moves (" +
               (baseMove ? mSgn(baseMove.usd) : "\u2014") + ": driving saved, parking, and the home ring at " + Math.round(num(X.maturity)) + "% maturity) \u2014 a base opens no market on its own. " +
               "The second is what the targets would be worth if they were reached, from today\u2019s level: a ceiling, and none of it is in any total. " +
               "The third is today\u2019s level held for a season, against the plan. " +
               (ahead.length ? ahead.map(h => esc(ST_NAME[h.st] || h.st) + "\u2019s <b>+" + fmtN(h.jobs - h.plan) + "</b>").join(" and ") +
                 " season jobs are <b>already happening without a yard</b>: they belong to the <b>plan</b> (its three-season average has not caught up with the step), not to the expansion, and nothing on this card adds them. " : "") +
               (behind.length ? behind.map(h => esc(ST_NAME[h.st] || h.st) + "\u2019s level supports <b>" + fmtN(h.plan - h.jobs) + "</b> fewer").join(" and ") +
                 " season jobs than the plan carries \u2014 the three-season average still remembers a higher year. " : "") +
               "Units: a capture point is a year of leads per 10,000 movers, and " + shareSay() + ". " +
               '<button type="button" class="ap2-goto" data-openxp="1">Open it in the What-if \u2193</button>');
      }

      /* ===================== MARYLAND: THE CLOCK AND THE TEST (2026-09-24) =====================
         One block under the expansion card, read from model.capture_clock.states.MD and
         model.geo_test (area_plan.build_capture_clock / build_geo_test). THE PAGE COMPUTES NOTHING
         HERE: zones, capture, guards, status and verdict all arrive built, so the card and the
         pre-registration (docs/plans/2026-09-24-maryland-geo-test.md) cannot disagree.
         Charts are hand-drawn SVG (the page loads no chart library), coloured from --gt-* tokens
         defined for light AND dark on .ap2-gt, and sized in a box that scrolls on its own at phone
         width so the page itself never scrolls sideways. */
      function gtChart(o) {
        const W = 720, H = 250, L = 46, R = 16, T = 20, B = 34;
        const yms = [...new Set([].concat(...o.lines.map(l => l.pts.map(p => p[0]))))].sort();
        if (yms.length < 2) return "";
        const X = i => L + i * (W - L - R) / (yms.length - 1);
        const ix = ym => yms.indexOf(ym);
        const vals = [].concat(...o.lines.map(l => l.pts.map(p => p[1]).filter(v => v != null)), (o.refs || []).map(r => r.v));
        const floor = o.floor || 0.3;
        let top = Math.max(...vals, o.minTop || 1);
        let Y, ticks;
        if (o.log) {
          const pw = [0.3, 1, 3, 10, 30, 100, 300];
          top = pw.find(p => p >= top * 1.05) || top * 1.2;
          const lf = Math.log10(floor), lt = Math.log10(top);
          Y = v => T + (H - T - B) * (1 - (Math.log10(Math.max(v, floor)) - lf) / (lt - lf));
          ticks = pw.filter(p => p >= floor && p <= top);
        } else {
          const step = top > 40 ? 20 : top > 20 ? 10 : top > 8 ? 5 : 2;
          top = Math.ceil(top * 1.08 / step) * step;
          Y = v => T + (H - T - B) * (1 - Math.max(0, v) / top);
          ticks = []; for (let v = 0; v <= top + 1e-9; v += step) ticks.push(v);
        }
        const fmtT = v => v < 1 ? String(v) : String(Math.round(v));
        let s = '<svg class="ap2-gt-svg" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + esc(o.aria || "") + '">';
        ticks.forEach(v => { const y = Y(v).toFixed(1);
          s += '<line class="ap2-gt-grid" x1="' + L + '" x2="' + (W - R) + '" y1="' + y + '" y2="' + y + '"/>' +
               '<text class="ap2-gt-ax" x="' + (L - 6) + '" y="' + (+y + 4) + '" text-anchor="end">' + fmtT(v) + "</text>"; });
        // quarter starts, plus the last month only when it has room of its own (Jul and Aug collided)
        const xl = yms.map((ym, i) => +ym.slice(5, 7) % 3 === 1 ? i : -1).filter(i => i >= 0);
        if (!xl.length || yms.length - 1 - xl[xl.length - 1] >= 2) xl.push(yms.length - 1);
        xl.forEach(i => { const ym = yms[i];
          s += '<text class="ap2-gt-ax" x="' + X(i).toFixed(1) + '" y="' + (H - B + 16) + '" text-anchor="middle">' + esc(MONTH_NAMES[+ym.slice(5, 7)] + " \u2019" + ym.slice(2, 4)) + "</text>"; });
        s += '<text class="ap2-gt-ax" x="' + L + '" y="' + (T - 7) + '">' + esc(o.yLabel || "") + "</text>";
        (o.band ? [o.band] : []).forEach(b => { const i0 = ix(b.from), i1 = ix(b.to); if (i0 < 0 || i1 < 0) return;
          s += '<rect class="ap2-gt-band" x="' + (X(i0) - 6).toFixed(1) + '" y="' + T + '" width="' + (X(i1) - X(i0) + 12).toFixed(1) + '" height="' + (H - T - B) + '"/>'; });
        // a marker label near the right edge reads leftwards, so it is never cut off
        (o.marks || []).forEach((m, k) => { const i = ix(m.ym); if (i < 0) return; const x = X(i); const left = x > W - R - 170;
          s += '<line class="ap2-gt-mark" x1="' + x.toFixed(1) + '" x2="' + x.toFixed(1) + '" y1="' + T + '" y2="' + (H - B) + '"/>' +
               '<text class="ap2-gt-mtx" x="' + (left ? x - 4 : x + 4).toFixed(1) + '" y="' + (T + 11 + 13 * (k % 2)) + '"' + (left ? ' text-anchor="end"' : "") + ">" + esc(m.label) + "</text>"; });
        // reference labels sit at the LEFT end: the recent months on the right are where the data is
        (o.refs || []).forEach(r => { const y = Y(r.v).toFixed(1);
          s += '<line class="ap2-gt-ref ap2-gt-' + r.k + '" x1="' + L + '" x2="' + (W - R) + '" y1="' + y + '" y2="' + y + '"/>' +
               '<text class="ap2-gt-rtx ap2-gt-' + r.k + '" x="' + (L + 6) + '" y="' + (+y - 5) + '">' + esc(r.label) + "</text>"; });
        o.lines.forEach(l => {
          const pts = l.pts.filter(p => p[1] != null && ix(p[0]) >= 0).map(p => [X(ix(p[0])), Y(p[1]), p[1]]);
          if (!pts.length) return;
          s += '<polyline class="ap2-gt-ln ap2-gt-' + l.k + '" points="' + pts.map(p => p[0].toFixed(1) + "," + p[1].toFixed(1)).join(" ") + '"/>';
          pts.forEach(p => { s += '<circle class="ap2-gt-pt ap2-gt-' + l.k + '" cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="2.6"><title>' + esc(l.label + ": " + r2(p[2])) + "</title></circle>"; });
        });
        s += "</svg>";
        return '<div class="ap2-gt-chart">' + s + '</div><div class="ap2-gt-leg">' +
          o.lines.map(l => '<span><i class="ap2-gt-sw ap2-gt-' + l.k + '"></i>' + esc(l.label) + "</span>").join("") +
          (o.refs || []).map(r => '<span><i class="ap2-gt-sw ap2-gt-dash ap2-gt-' + r.k + '"></i>' + esc(r.legend || r.label) + "</span>").join("") + "</div>";
      }
      // "scheduled" (2026-09-24 review): switch-on set, its first full month not complete yet
      const PILL = { y: "ok", p: "warn", n: "bad" };          // the y / p / n status letters as kit pill tones
      const GT_STATUS = {
        baseline: ["p", "Collecting the baseline"], late: ["n", "Not switched on in time"], scheduled: ["p", "Switch-on set"],
        running: ["p", "Switched on"],
        reading: ["p", "Reading"], pass: ["y", "PASS"], fail: ["n", "FAIL"], inconclusive: ["p", "Inconclusive"],
        extended: ["p", "Inconclusive \u2014 extended"] };
      function mdHtml() {
        const G = model.geo_test || null, c = clkOf("MD"), X = model.expansion || {};
        if (!G || !G.config) {
          return note("The Maryland test is not in the model yet \u2014 run <b>sources=area-plan</b>." +
            (c ? " Maryland runs at <b>" + r1(c.level) + "</b> today (Zip to Zip, seasonally adjusted)." : ""));
        }
        const C = G.config, Z = G.zones || {};
        const mdTarget = num((X.capture || {}).MD) || 15;
        // ---- 1. Maryland's clock, statewide
        let clock = "";
        if (c && c.sa && c.sa.length) {
          const marks = (c.steps || []).filter(s => s.dir > 0).map(s => ({ ym: s.ym, label: (s.name || "a step") + (s.status === "provisional" ? " (provisional)" : "") }));
          clock = '<div class="ap2-gt-h">Maryland\u2019s clock \u2014 Zip to Zip leads per 10,000 movers a year, seasonally adjusted, by month</div>' +
            gtChart({ lines: [{ k: "md", label: "Maryland, each month", pts: c.sa.map(p => [p[0], p[1]]) }],
                      refs: [{ v: mdTarget, k: "tgt", label: "target " + r1(mdTarget) + " (a ceiling)", legend: "the target, a ceiling" },
                             { v: c.level, k: "lvl", label: "today " + r1(c.level), legend: "today\u2019s level (latest 3 months)" }],
                      band: c.level_months && c.level_months.length ? { from: c.level_months[0], to: c.level_months[c.level_months.length - 1] } : null,
                      marks, minTop: mdTarget, yLabel: "per 10,000 movers a year",
                      aria: "Maryland capture by month, with the Elkridge and ChatGPT steps and the target of " + mdTarget }) +
            note("<b>A step counts as real</b> when " + ((CLK.rule || {}).confirm_months || 3) + " complete months in a row each sit above the old level by more than " +
                 Math.round(100 * ((CLK.rule || {}).min_rise || 0.25)) + "% and more than two Poisson standard deviations. " +
                 (c.steps || []).filter(s => s.dir > 0).map(s => "<b>" + esc(ymLabel(s.ym)) + "</b>: " + esc(s.what || "cause not named") +
                   " \u2014 " + r1(s.before) + " \u2192 " + r1(s.after) + (s.status === "provisional" ? " (<b>provisional</b>, " + s.months + " of " + ((CLK.rule || {}).confirm_months || 3) + " months)" : "") + ".").join(" ") +
                 " Today\u2019s all-company 12-month " + r1(capOfSt("MD")) + " includes about <b>" + r1(c.sister_pts) + "</b> of Tuji leads that are going away (his 16 Sep \u201cfocus only on ZIP\u201d).");
        }
        // ---- 2. the test
        const st = GT_STATUS[G.status] || ["p", G.status];
        const rdSay = esc(ymLabel(C.readout[0])) + "\u2013" + esc(ymLabel(C.readout[1]));
        const cy = G.verdict && G.verdict.canary;
        const statusSay = (G.status === "baseline" ? "switch-on not set: the Montgomery address is still to be chosen, and it must be live by " + esc(ymLabel(C.switch_on_by))
          : G.status === "late" ? (C.switch_on
              ? "switch-on set to " + esc(ymLabel(C.switch_on)) + ", after the " + esc(ymLabel(C.switch_on_by)) + " deadline: the " + rdSay + " read-out would sit on months before the listing, so no verdict is read"
              : "no switch-on by " + esc(ymLabel(C.switch_on_by)) + ": the " + rdSay + " read-out cannot be kept")
          : G.status === "scheduled" ? "switch-on set to " + esc(ymLabel(C.switch_on)) + ", its first full live month \u2014 not complete in the data yet; the read-out is " + rdSay
          : G.status === "running" ? "live since " + esc(ymLabel(C.switch_on)) + " \u2014 month " + (G.month_n || 0) + "; the read-out is " + rdSay
          : G.status === "reading" ? "month " + G.month_n + " of 4 of the read-out"
          : G.verdict ? "ratio of ratios \u00d7" + r2(G.verdict.ratio) + ", z " + r2(G.verdict.z) + ", treatment " + r2(G.verdict.cap_t) + " per 10k" +
              (cy && cy.flag ? " \u2014 <b>flag</b>: the Elkridge ring ran \u00d7" + r2(cy.ratio) + " its level at switch-on (seasonally adjusted), so a Google ranking change may be in it"
                : cy && cy.ratio == null && cy.why ? " \u2014 no canary: " + esc(cy.why) : "")
          : "") +
          /* the newest lead in the warehouse, so a month read early is visible (2026-09-24 review) */
          (G.data_through ? "; leads in the data through " + esc(dayLabel(G.data_through)) + ", so the latest whole month is " + esc(ymLabel(G.last_month)) : "");
        const zoneName = { T: "Treatment \u2014 within " + C.treat_mi + " mi of the Montgomery address", EDGE: "Edge \u2014 " + C.treat_mi + "\u2013" + C.edge_mi + " mi (reported, not scored)",
                           C1: "Control \u2014 " + C.control_mi[0] + "\u2013" + C.control_mi[1] + " mi out", POS: "Elkridge ring \u2014 within " + C.pos_mi + " mi of the listing (positive control)" };
        const B = G.baseline || {};
        const zoneRows = ["T", "EDGE", "C1", "POS"].map(k => { const ser = (G.series || {})[k] || [];
          const lo = B.from, hi = B.to; const inB = ser.filter(r => lo && r.ym >= lo && r.ym <= hi);
          const leads = inB.reduce((a, r) => a + r.leads, 0), mv = (Z[k] || {}).movers || 0;
          const cap = mv && inB.length ? leads * 12 / inB.length / mv * 10000 : null;
          return "<tr><td>" + esc(zoneName[k]) + '</td><td class="num">' + fmtN((Z[k] || {}).zips) + '</td><td class="num">' + fmtN(mv) +
            '</td><td class="num">' + fmtN(leads) + '</td><td class="num">' + r2(cap) + "</td></tr>"; }).join("");
        const lineOf = (k, label) => ({ k: k.toLowerCase(), label, pts: ((G.series || {})[k] || []).map(r => [r.ym, r.capture]) });
        const listingMarks = (G.listings || []).filter(l => l.live).map(l => ({ ym: l.live, label: l.label + " live" }))
          .concat([{ ym: "2026-06", label: "gbp_ tags begin" }])   // Arlington's own date is unknown: the caption says so
          .concat(C.switch_on ? [{ ym: C.switch_on, label: "Montgomery live" }] : []);
        const guards = G.guards || [];
        const bad = guards.filter(g => g.level !== "ok");
        const guardSay = bad.length
          ? bad.map(g => '<span class="rs-pill ' + (g.level === "red" ? "bad" : "warn") + '">' + esc(ymLabel(g.ym)) + ": " +
              [g.ads_in_zone ? money0(g.ads_in_zone) + " of Google Ads in a test zone" : g.ads ? money0(g.ads) + " of Google Ads in MD/DC/VA (outside the zones?)" : "",
               g.cards ? fmtN(g.cards) + " MD/DC/VA cards mailed (state-level record: confirm the zips)" : "",
               (g.new_listings || []).length ? "new listing " + g.new_listings.join(", ") : ""].filter(Boolean).join("; ") + "</span>").join(" ")
          : '<span class="rs-pill ok">held fixed since ' + esc(ymLabel(B.from || G.last_month)) + "</span> no Search or Performance Max money in MD/DC/VA, no MD/DC/VA cards recorded, no new MD/DC/VA listing in Search Console.";
        const sig = (G.signal || []).filter(s => ["MD", "VA", "DC"].includes(s.state) || s.tag === "page:elkridge" || s.tag === "gbp_kearny_nj");
        const lastYms = [...new Set([].concat(...sig.map(s => Object.keys(s.clicks || {}))))].sort().slice(-3);
        const sigRows = sig.map(s => "<tr><td>" + esc(s.tag) + '</td><td>' + esc(s.first_day ? dayLabel(s.first_day) : "\u2014") + "</td>" +
          lastYms.map(ym => '<td class="num">' + fmtN((s.clicks || {})[ym] || 0) + "</td>").join("") + '<td class="num">' + fmtN(s.total_clicks) + "</td></tr>").join("");
        const byMonth = ((G.series || {}).T || []).map((r, i) => { const c1 = ((G.series || {}).C1 || [])[i] || {}, p = ((G.series || {}).POS || [])[i] || {};
          const br = x => (x.booked || 0) + (x.leads ? " (" + Math.round(100 * x.booked / x.leads) + "%)" : "");
          return "<tr><td>" + esc(ymLabel(r.ym)) + '</td><td class="num">' + r.leads + '</td><td class="num">' + r2(r.capture) + '</td><td class="num">' + br(r) +
            '</td><td class="num">' + c1.leads + '</td><td class="num">' + r2(c1.capture) + '</td><td class="num">' + br(c1) +
            '</td><td class="num">' + p.leads + '</td><td class="num">' + r2(p.capture) + '</td><td class="num">' + br(p) + "</td></tr>"; }).reverse().join("");
        const kc = (G.counter_cases || [])[0];
        const ac = G.anchor_check || {};
        /* THE FORM EXPORT'S AGE, FROM DATA (2026-09-24 review). "Stale since 3 Sep" was typed into two
           sentences; his 24 Sep call puts the export into the Monday drop, after which both would have
           been false with nothing to refresh them. model.geo_test.form_export = the last drop's date
           (MAX `Update Date` of cms_leads) and "stale" past GEO_TEST.form_export_stale_days. */
        const FX = G.form_export || { stale: true };
        const fxSay = FX.last_drop ? "Last dropped " + esc(dayLabel(FX.last_drop)) + " (" + fmtN(FX.age_days) + " day" + (FX.age_days === 1 ? "" : "s") + " ago)"
                                   : "Its last drop is not known to the model";
        const facts = [
          "<b>Who created the Elkridge listing, and at what address.</b> The address is unknown (his answer, 24 Sep 2026), so nothing here calls it a bare listing: if it is a staffed unit or a storage site, a listing alone may not copy.",
          "<b>When the Arlington and Kearny listings went live.</b> Every gbp_ link first appears in Search Console on 21\u201322 Jun 2026, when the tagging began, so neither can be dated from our data.",
          "<b>Does Local Services Ads serve MD, DC or VA, and since when?</b> Its spend has no readable geography. If it switched on around Dec 2025, part of the Elkridge step is paid.",
          "<b>A Montgomery address that qualifies</b> for a Business Profile (no virtual office, mailbox or bare truck lot) and sits <b>at least " + C.anchor_min_listing_mi + " miles</b> from Elkridge and Arlington. The placeholder pick is " +
            Object.keys(ac.miles || {}).map(k => r1(ac.miles[k]) + " mi from " + esc(k[0].toUpperCase() + k.slice(1))).join(" and ") + (ac.ok ? " \u2014 it clears." : " \u2014 <b>it does not clear</b>; north Montgomery (Gaithersburg, Germantown) does."),
          "<b>The website-form export in the Monday drop</b> (his 24 Sep call): CMS Export/data.xls carries the UTM tags. " + fxSay +
            (FX.stale ? ", so lead-level listing attribution is blind until it lands weekly." : " — arriving, so the gbp_ lead tags can be read beside Search Console."),
        ];
        const pool = G.cards_pool || {};
        return '<div class="ap2-gt">' + clock +
          '<div class="ap2-gt-h" style="margin-top:18px">The Montgomery listing test \u2014 pre-registered ' + esc(dayLabel(C.registered_on)) + "</div>" +
          '<div class="ap2-say" style="margin:0 0 8px"><span class="rs-pill ' + (PILL[st[0]] || "mute") + '">' + esc(st[1]) + "</span> " + statusSay + ". " + esc(C.question) +
            " A Business Profile at a Montgomery address, and nothing else: Monroe PA stays the first yard, and the Montgomery yard waits for this read-out (his call, 24 Sep 2026).</div>" +
          '<div class="ap2-gt-h">The zones \u2014 Zip to Zip leads over the baseline so far, ' + esc(B.from ? ymLabel(B.from) + "\u2013" + ymLabel(B.to) : "") + "</div>" +
          '<div class="rs-tablewrap"><table data-name="Montgomery test zones" class="rs-table ap2-next"><thead><tr><th>Zone</th><th class="num">Zips</th><th class="num">Movers a year</th>' +
            '<th class="num">Leads</th><th class="num">Per 10k a year</th></tr></thead><tbody>' + zoneRows + "</tbody></table></div>" +
          '<div class="ap2-gt-h" style="margin-top:14px">Capture by zone, each month (log scale)</div>' +
          gtChart({ log: true, floor: 0.3, lines: [lineOf("T", "Treatment (Montgomery ring)"), lineOf("C1", "Control (15\u201335 mi)"), lineOf("POS", "Elkridge ring (positive control)")],
                    refs: [{ v: C.pass_capture, k: "tgt", label: "PASS needs \u2265 " + C.pass_capture, legend: "the PASS floor for the treatment zone" }],
                    marks: listingMarks, yLabel: "per 10,000 movers a year (0 plotted at 0.3)",
                    aria: "Monthly capture in the treatment, control and Elkridge zones on a log scale" }) +
          note("<b>The rule, fixed in advance.</b> Baseline: the " + C.baseline_months + " months before switch-on (live by " + esc(ymLabel(C.switch_on_by)) + "). Read-out: " + esc(ymLabel(C.readout[0])) + "\u2013" + esc(ymLabel(C.readout[1])) +
               ", an interim look at the end of " + esc(ymLabel(C.interim)) + ". <b>PASS</b> = the treatment zone\u2019s rise over its baseline beats the control\u2019s at one-sided 5% <b>and</b> it reads at least " + C.pass_capture +
               " per 10,000: keep Maryland\u2019s 15 and put the Montgomery yard on the 2028 plan. <b>FAIL</b> = the ratio of ratios is under \u00d7" + C.fail_ratio + " <b>and</b> the zone reads under " + C.fail_capture +
               ": re-set Maryland\u2019s target to its measured level and keep the yard parked. Anything between is <b>inconclusive</b> and the read runs through " + esc(ymLabel(C.extend_to)) +
               " \u2014 no reading by eye. Today\u2019s baseline: treatment " + r2((B.T || {}).capture) + ", control " + r2((B.C1 || {}).capture) + " per 10,000.") +
          '<div class="ap2-gt-h">Held fixed in the treatment, control and Elkridge zones</div><div class="ap2-gt-guard">' + guardSay + "</div>" +
          note("No Search or Performance Max money goes into these zones; <b>Local Services Ads is unknown</b> (no readable geography). The 2,500 MD and 4,500 VA cards bought in May 2026 can go to zips <b>outside all three zones</b> \u2014 beyond " +
               C.control_mi[1] + " miles of the address and " + C.listing_clear_control_mi + " of any listing: " + Object.keys(pool).filter(s => (pool[s] || {}).movers).map(s => fmtN(pool[s].zips) + " " + s + " zips (" + fmtN(pool[s].movers) + " movers a year)").join(", ") +
               ", e.g. Richmond or Hampton Roads.") +
          (sigRows ? '<div class="ap2-gt-h" style="margin-top:14px">Is the listing live? Search Console clicks on each Business Profile link' +
              (FX.stale ? " (not lead tags: the form export is " + (FX.last_drop ? "stale, last dropped " + esc(dayLabel(FX.last_drop)) : "of unknown age") + ")"
                        : " (the weekly form export’s lead tags are the second check)") + "</div>" +
            '<div class="rs-tablewrap"><table data-name="Listing signal (Search Console)" class="rs-table ap2-next"><thead><tr><th>Listing</th><th>First seen</th>' +
            lastYms.map(ym => '<th class="num">' + esc(ymLabel(ym)) + "</th>").join("") + '<th class="num">Since Nov 2025</th></tr></thead><tbody>' + sigRows + "</tbody></table></div>" : "") +
          ref("The evidence behind the test", "Elkridge, Arlington, Kearny, the county placebo, the error rates",
            '<div class="panel">' +
            note("<b>Elkridge</b> (live Dec 2025, address unknown): its ring went from about 0 to " + r1((((G.series || {}).POS || []).slice(-3).reduce((a, r) => a + (r.capture || 0), 0)) / 3) +
                 " per 10,000 in the latest three months, and capture falls off with distance (" + (C.elkridge_decay || []).map(d => esc(d[0]) + " " + r1(d[1])).join(", ") + ", Dec 2025\u2013Aug 2026). " +
                 "<b>Arlington</b>: " + esc((C.arlington_read || {}).note || "") + " (zone " + r2((C.arlington_read || {}).zone_before) + " \u2192 " + r2((C.arlington_read || {}).zone_after) +
                 ", control " + r2((C.arlington_read || {}).control_before) + " \u2192 " + r2((C.arlington_read || {}).control_after) + "). " +
                 (kc ? "<b>" + esc(kc.label) + "</b>, the counter-case \u2014 " + esc(kc.note) + ": Zip to Zip leads from " + esc(kc.zips.join(", ")) + " by half-year " +
                   kc.halves.map(h => esc(h[0]) + " " + h[1] + (h[2] ? " (partial)" : "")).join(", ") + ". " : "") +
                 "So far at most one of three listings away from a base (Elkridge, Arlington, Kearny) shows the effect. <b>The county test the 22 Sep memo sketched fails its own placebo</b>: " + esc((C.placebo || {}).note || "") + ".") +
            '<div class="rs-tablewrap"><table data-name="Error rates of the rule" class="rs-table ap2-next"><thead><tr><th>True lift</th><th class="num">Reads PASS</th><th>Note</th></tr></thead><tbody>' +
              (C.mde || []).map(m => "<tr><td>" + esc(m.lift) + '</td><td class="num">' + esc(m.pass) + "</td><td>" + esc(m.note || "") + "</td></tr>").join("") + "</tbody></table></div>" +
            note("40,000 simulated runs per cell: negative-binomial months, zone drift SD 0.3\u20130.5, " + C.baseline_months + " baseline and 4 read months, from the measured zone rates. The test tells a big effect from none; it cannot size a small one.") +
            '<div class="rs-tablewrap" style="margin-top:10px"><table data-name="Montgomery test by month" class="rs-table ap2-next"><thead><tr><th>Month</th><th class="num">Treatment</th><th class="num">per 10k</th><th class="num">booked</th>' +
              '<th class="num">Control</th><th class="num">per 10k</th><th class="num">booked</th><th class="num">Elkridge</th><th class="num">per 10k</th><th class="num">booked</th></tr></thead><tbody>' + byMonth + "</tbody></table></div></div>") +
          '<div class="ap2-gt-h" style="margin-top:14px">Facts to collect before switch-on</div><ol class="ap2-gt-facts">' + facts.map(f => "<li>" + f + "</li>").join("") + "</ol>" +
          "</div>";
      }

      function whatIfHtml() {
        if (!FC.year) return '<div class="ap2-note">The what-if needs the season forecast \u2014 run <b>sources=area-plan</b>.</div>';
        const S = scenarioCalc(), c = inputs.scn;
        const d = (a, b) => b - a;
        const money = v => v < 0 ? "−" + money0(-v) : money0(v);   // money0 would print "$-3,484"
        /* money0() renders a negative as "$-180,238"; a delta column has to read "-$180,238" */
        const sgn = v => Math.abs(v) < 1 ? '<span class="ap2-dim">—</span>'
          : (v > 0 ? '<span class="ap2-ok">+' + money0(v) : '<span class="ap2-hire">−' + money0(-v)) + "</span>";
        const num2 = (l, a, b, inv) => { const dd = d(a, b);
          return "<tr><td>" + l + '</td><td class="num">' + money(a) + '</td><td class="num">' + money(b) + '</td><td class="num">' +
            (Math.abs(dd) < 1 ? '<span class="ap2-dim">\u2014</span>' : (inv ? sgn(-dd) : sgn(dd))) + "</td></tr>"; };
        const fld = (k, l, sub, attrs) =>
          '<label class="ap2-fld"><span>' + l + "</span>" +
          '<input class="rs-num ap2-in" data-scn="' + k + '" type="number" ' + (attrs || "") + ' value="' + esc(String(c[k])) + '">' +
          (sub ? "<small>" + sub + "</small>" : "") + "</label>";
        /* THE CLOCK UNDER EACH TYPED STATE (2026-09-24): today's Zip to Zip level -- the lever's "now"
           since the 2026-09-24 review -- beside the 12-month dial, and the jobs as SEASON jobs with the
           year they come from.
           NO HIDDEN FLAGS (2026-09-24 review). "Open it in the What-if" loaded listing:["MD"] and kept it
           through every later edit, invisibly: a user who dropped the picks and typed MD 10 "via ads"
           was priced at $0 a lead. Every typed state now shows its path as a control (ads at the state's
           cost per lead / a listing at none), and clearing a state's target clears its path. */
        const capIn = S.capRows.filter(r => r.movers > 0).sort((a, b) => b.movers - a.movers).map(r => { const lv = r.level;
          const typed = c.capture[r.st] != null, cplAds = S.N.mkt.cplOf(r.st);
          // the label keeps its input alone (a button inside a <label> is a second labelable control)
          return '<div class="ap2-capcell"><label class="ap2-fld"><span>' + esc(r.st) + " \u2014 leads per 10k movers</span>" +
          '<input class="rs-num ap2-in" data-cap="' + esc(r.st) + '" type="number" step="1" min="0" placeholder="' + r1(r.now) + '" value="' +
            (typed ? esc(String(c.capture[r.st])) : "") + '">' +
          "<small>" + (lv != null ? "now <b>" + r1(lv) + "</b> (Zip to Zip, latest 3 months) \u00b7 " + r1(r.dial) + " over " + CAP_WIN_SHORT
                                   : "now <b>" + r1(r.now) + "</b> (" + CAP_WIN_SHORT + ")") +
            " \u00b7 " + fmtN(r.movers) + " move a year" +
            (r.addJobs ? " \u00b7 <b>+" + r1(r.addJobs) + " season jobs</b> (+" + fmtN(r.addLeads) + " of +" + fmtN(r.addLeadsYear) + " leads a year, " + r1(r.lpj) + " a job)" +
              (S.counted ? " \u00b7 above today\u2019s level: what reaching it is worth, not a date" : " \u00b7 a ceiling: not in the Season total") : "") + "</small></label>" +
          (typed ? '<div class="rs-seg ap2-seg-s" role="group" aria-label="How ' + esc(r.st) + ' reaches it">' +
              '<button type="button" data-listing="' + esc(r.st) + '" data-on="0" aria-pressed="' + (!r.viaListing) + '"' + (!r.viaListing ? ' class="on"' : "") + ">Ads" +
                (cplAds != null ? " $" + r1(cplAds) + " a lead" : "") + "</button>" +
              '<button type="button" data-listing="' + esc(r.st) + '" data-on="1" aria-pressed="' + (!!r.viaListing) + '"' + (r.viaListing ? ' class="on"' : "") + ">A listing: no ad cost</button></div>" : "") +
          "</div>"; }).join("");
        /* CEILINGS OR COUNTED (2026-09-24 review): a visible choice whenever a target is typed. The
           expansion card opens here as ceilings, so its Season total matches the card; "Count it"
           is the user saying so himself. */
        const anyTyped = Object.keys(c.capture || {}).some(st => c.capture[st] != null);
        const capMode = anyTyped ? '<div class="ap2-capmode"><div class="rs-seg ap2-seg-s" role="group" aria-label="Season ' + esc(String(FC.year)) + ' and the typed targets">' +
            '<button type="button" data-capmode="count" aria-pressed="' + (!c.ceiling) + '"' + (!c.ceiling ? ' class="on"' : "") + ">Count them in Season " + esc(String(FC.year)) + "</button>" +
            '<button type="button" data-capmode="ceiling" aria-pressed="' + (!!c.ceiling) + '"' + (c.ceiling ? ' class="on"' : "") + ">Ceilings: not counted</button></div></div>" : "";
        // what the typed targets are worth IF reached, when they are ceilings (outside every total below)
        const SC = !S.counted && S.capRows.some(r => r.addJobs) ? scenarioCalc(null, { capture: true }) : null;
        const ceilSay = SC ? '<div class="ap2-say" style="margin:10px 0 0"><b>The typed targets are ceilings</b> \u2014 kept out of Season ' + esc(String(FC.year)) +
            " below, as on the expansion card. If they were reached: <b>" + (SC.scn.jobs - S.scn.jobs >= 0 ? "+" : "") + r1(SC.scn.jobs - S.scn.jobs) + "</b> season jobs and <b>" +
            ((SC.scn.net - S.scn.net) < 0 ? "\u2212" + money0(S.scn.net - SC.scn.net) : "+" + money0(SC.scn.net - S.scn.net)) + "</b> net, from today\u2019s level (" +
            S.capRows.filter(r => r.addJobs).map(r => esc(r.st) + " " + r1(r.now) + " \u2192 " + r1(r.want)).join(", ") + "). Nothing measured says when.</div>" : "";
        /* SAVED SCENARIOS ARE PRICED WHEN SHOWN (2026-09-24): a net frozen at save time carried the old
           year-as-season units forever. The saved levers are re-run through today's engine. */
        const savedNet = x => { try { const s0 = x.scn || {};
            const S2 = scenarioCalc(Object.assign({}, SCN0, s0, { capture: Object.assign({}, s0.capture || {}),
              picks: Array.isArray(s0.picks) ? s0.picks : [], listing: Array.isArray(s0.listing) ? s0.listing : [] }));
            return S2.scn.net - S2.base.net; } catch (e) { return x.net; } };
        const saved = (inputs.scnSaved || []).map((x, i) => { const nt = savedNet(x);
          return '<button type="button" class="rs-btn" data-load="' + i + '">' + esc(x.name) +
          '<small>' + (nt != null ? sgn(nt) + " net today" : "") + "</small></button>"; }).join("");

        /* WHAT THIS TOOL WILL AND WILL NOT TELL YOU (ZTZ-80): the head's "How it's counted" panel, word for
           word; one line here opens it */
        HOW_WHATIF = 'Three of the four levers you asked for were measured first, and the measurements are built into them. ' +
            '<b>Crews do not buy jobs</b> \u2014 foremen hit 90% of the season\u2019s maximum on 3 days of 123 last year, and leads wanting those dates ' +
            'booked no worse than any other. <b>Marketing does not buy jobs measurably</b> \u2014 +22% of spend once bought +10 jobs, so that dial ' +
            'starts at nil response and you can type what you believe instead. <b>A new base does not raise booking on the day it opens</b>, ' +
            'though inside 15 miles of a staffed one we book 31.6% against 17.0% further out, so the ring has a slider for how much of it has arrived. ' +
            'The lever that does move this plan is <b>capture</b>' + (capSay() ? ": " + capSay() : "") + '.' +
            /* the dials below start from that capture, which leaves out the no-address leads (2026-09-24) */
            (noAddrShort() ? " " + noAddrShort() + "." : "");
        return '<div class="ap2-note" style="margin:0 0 12px"><button type="button" class="ap2-golink" data-rs-how="' + PAGE_KEY + '">What this tool will and will not tell you</button> — ' +
            "crews and marketing do not buy jobs measurably; the lever that moves this plan is <b>capture</b>.</div>" +
          '<div class="ap2-scn">' +
            '<div class="ap2-scnbox"><h4>Reach more of the movers</h4>' + capMode + '<div class="ap2-capgrid">' + capIn + "</div>" +
              note("Type the leads per 10,000 movers you think a state could reach. <b>This is the lever the data says is large</b> — and the one a base cannot move on its own. " +
                   "It is measured from <b>today’s level</b> (Zip to Zip, the latest three complete months, seasonally adjusted), the same basis as the expansion card. " +
                   "A point is a year of leads per 10,000 movers; the Season " + esc(String(FC.year)) + " column takes the season’s share of it: " + shareSay() + ".") + "</div>" +
            '<div class="ap2-scnbox"><h4>Bases somewhere new</h4>' +
              /* THE MAP'S OWN PICKS, one click each. A zip outside today's territory is not in the
                 model's compact maps, so typing Rockville got "not in the territory data" -- and the
                 picks are all outside it, by construction. They carry their own coordinates. */
              '<div class="ap2-picks">' + (S.picks || []).map(x =>
                '<button type="button" class="rs-tog' + ((c.picks || []).indexOf(x.label) >= 0 ? " on" : "") + '" data-pick="' + esc(x.label) + '"><i></i>' +
                esc(x.label) + "<small>" + fmtN(x.newMovers) + " movers in range</small></button>").join("") +
              ((c.picks || []).length || c.zip ? '<button type="button" class="rs-btn" data-pick="">clear</button>' : "") + "</div>" +
              ((c.picks || []).length > 1 ? note("The " + (c.picks || []).length + " yards are priced <b>together</b>, so a job both of them would take over is not counted twice.") : "") +
              '<label class="ap2-fld"><span>\u2026 or any zip we already work</span><input class="ap2-in" data-scn="zip" maxlength="5" placeholder="e.g. 08102" value="' + esc(c.zip) + '"' + ((c.picks || []).length ? " disabled" : "") + ">" +
              "<small>" + (S.dep ? r2(S.dep.saved_mi_per_job) + " mi/job saved \u00b7 " + fmtN(S.dep.jobs_35) + " jobs within 35 mi \u00b7 " + fmtN(S.dep.ws_never_35) + " zips in reach have never sent a lead"
                                 : c.zip ? "not in the territory data \u2014 the zip maps only cover ground within 35 miles of a base we have, so use a pick above for new ground"
                                         : "any zip with jobs or white space near it") + "</small></label>" +
              fld("maturity", "How much of the home ring has arrived, %", "0 on day one. At 100% it is the full +" + SCN.RING_PTS + " booking points inside " + SCN.RING_MI + " miles", 'min="0" max="100" step="5"') +
              fld("park", "Parking, $ a month", "we pay $440\u2013$1,200 today", 'min="0" step="50"') + "</div>" +
            '<div class="ap2-scnbox"><h4>Money and crews</h4>' +
              fld("budgetPct", "Marketing, % more or less", "on " + money0(S.base.mkt), 'step="5"') +
              fld("elast", "Jobs response to it", "measured \u22120.06, i.e. nil. 1.0 would mean 10% more money = 10% more jobs", 'step="0.1"') +
              fld("surgeDays", "Peak days to surge", "about 15 month-end dates are where work was turned away", 'min="0" step="1"') +
              fld("surgeCrews", "Extra crews on those days", "capped at " + SCN.SURGE_CAP + " jobs a season", 'min="0" step="1"') +
              fld("crews", "Crews for the whole season", money0(SCN.TRUCK_SEASON) + " of truck each, no jobs attached", 'step="1"') + "</div>" +
          "</div>" +
          '<div class="ap2-scnbar"><button type="button" class="rs-btn" id="apScnReset">Reset every lever</button>' +
            '<input class="ap2-in" id="apScnName" placeholder="name this scenario" style="width:170px">' +
            '<button type="button" class="rs-btn pri" id="apScnSave">Save</button>' +
            (saved ? '<span class="ap2-note" style="margin:0 0 0 6px">saved:</span>' + saved : "") + "</div>" +
          '<table data-name="What if" class="rs-table ap2-next" style="margin-top:14px"><thead><tr><th>Season ' + esc(String(FC.year)) +
            '</th><th class="num">The plan</th><th class="num">This scenario</th><th class="num">Difference</th></tr></thead><tbody>' +
            "<tr><td><b>Jobs</b></td><td class=\"num\">" + fmtN(S.base.jobs) + '</td><td class="num">' + fmtN(S.scn.jobs) + '</td><td class="num">' +
              (Math.abs(S.scn.jobs - S.base.jobs) < 0.5 ? '<span class="ap2-dim">\u2014</span>' : '<b>' + (S.scn.jobs > S.base.jobs ? "+" : "") + fmtN(S.scn.jobs - S.base.jobs) + "</b>") + "</td></tr>" +
            num2("Revenue", S.base.revenue, S.scn.revenue) +
            num2("Job expense", S.base.expense, S.scn.expense, 1) +
            num2("Truck", S.base.rent, S.scn.rent, 1) +
            num2("Marketing", S.base.mkt, S.scn.mkt, 1) +
            (Math.abs(S.scn.extra) > 1 ? num2("Parking for the new base, net of the driving it saves", 0, S.scn.extra, 1) : "") +
            '<tr class="ap2-tot"><td><b>Net before overhead</b></td><td class="num">' + money0(S.base.net) + '</td><td class="num">' + money0(S.scn.net) +
              '</td><td class="num">' + sgn(S.scn.net - S.base.net) + "</td></tr>" +
          "</tbody></table>" + ceilSay +
          (S.moves.length
            ? '<table data-name="What moved it" class="rs-table ap2-next" style="margin-top:12px"><thead><tr><th>What you changed</th><th>What the data says about it</th><th class="num">Jobs</th><th class="num">Net</th></tr></thead><tbody>' +
              S.moves.map(m => "<tr><td><b>" + m.l + "</b></td><td>" + m.why + '</td><td class="num">' +
                (Math.abs(m.jobs) < 0.05 ? '<span class="ap2-dim">none</span>' : (m.jobs > 0 ? "+" : "") + r1(m.jobs)) +
                '</td><td class="num">' + sgn(m.usd) + "</td></tr>").join("") + "</tbody></table>"
            : note("Nothing is changed yet \u2014 every lever is at the plan as it stands. Move one and this table says what the measurement behind it was.")) +
          note("Revenue and job expense follow the jobs at the plan\u2019s own average, so a scenario cannot quietly change what a job is worth. " +
               "Driving is priced at <b>" + SCN.ROAD_MI_USD + " a road mile</b> (fuel at 7 mpg on the WEX price, tolls, +10%) over <b>" + SCN.ROAD_PER_STRAIGHT +
               "</b> road miles per straight-line mile, which is how crews are actually dispatched today; crew pay does not move with distance until the travel passes about 120 road miles. " +
               "A crew costs " + money0(SCN.TRUCK_SEASON) + " of truck for the season. Nothing here is saved to the warehouse.");
      }

      function repaintScn() {
        const el = host.querySelector("#apWhatIf"); if (!el) return;
        const a = document.activeElement, k = a && (a.dataset.scn || a.dataset.cap), pos = a && a.selectionStart;
        el.innerHTML = whatIfHtml(); wireWhatIf(); enhanceTables();
        if (k) { const n = el.querySelector('[data-scn="' + k + '"],[data-cap="' + k + '"]');
          if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) {} } }
      }
      function wireXp() {
        const b = host.querySelector("[data-openxp]"); if (!b) return;
        b.onclick = () => { const sc = expansionScn(); if (!sc) return;
          inputs.scn = sc; save(); repaintScn(); showPane("whatif"); };
      }
      function wireWhatIf() {
        const el = host.querySelector("#apWhatIf"); if (!el) return;
        el.querySelectorAll("[data-pick]").forEach(b => { b.onclick = () => {
          const l = b.dataset.pick;
          if (!l) { inputs.scn.picks = []; }
          else { const cur = inputs.scn.picks || [];
            inputs.scn.picks = cur.indexOf(l) >= 0 ? cur.filter(x => x !== l) : cur.concat([l]);
            inputs.scn.zip = ""; }
          save(); repaintScn(); }; });
        el.querySelectorAll("[data-scn]").forEach(i => { i.onchange = () => {
          const k = i.dataset.scn;
          inputs.scn[k] = k === "zip" ? (i.value || "").replace(/\D/g, "").slice(0, 5) : (i.value === "" ? 0 : +i.value);
          save(); repaintScn(); }; });
        el.querySelectorAll("[data-cap]").forEach(i => { i.onchange = () => {
          const st = i.dataset.cap;
          if (i.value === "") {
            delete inputs.scn.capture[st];
            // a path cannot outlive its target (2026-09-24 review)
            inputs.scn.listing = (inputs.scn.listing || []).filter(x => x !== st);
          } else inputs.scn.capture[st] = +i.value;
          save(); repaintScn(); }; });
        el.querySelectorAll("[data-listing]").forEach(b => { b.onclick = () => {
          const st = b.dataset.listing, on = b.dataset.on === "1";
          const cur = (inputs.scn.listing || []).filter(x => x !== st);
          inputs.scn.listing = on ? cur.concat([st]) : cur;
          save(); repaintScn(); }; });
        el.querySelectorAll("[data-capmode]").forEach(b => { b.onclick = () => {
          inputs.scn.ceiling = b.dataset.capmode === "ceiling";
          save(); repaintScn(); }; });
        const rst = el.querySelector("#apScnReset");
        if (rst) rst.onclick = () => { inputs.scn = Object.assign({}, SCN0, { capture: {}, picks: [], listing: [], ceiling: false }); save(); repaintScn(); };
        const sv = el.querySelector("#apScnSave");
        if (sv) sv.onclick = () => { const nm = (el.querySelector("#apScnName") || {}).value;
          if (!nm || !nm.trim()) return;
          const S = scenarioCalc();
          inputs.scnSaved = (inputs.scnSaved || []).filter(x => x.name !== nm.trim()).concat(
            [{ name: nm.trim(), scn: JSON.parse(JSON.stringify(inputs.scn)), net: S.scn.net - S.base.net }]).slice(-6);
          save(); repaintScn(); };
        el.querySelectorAll("[data-load]").forEach(b => { b.onclick = () => {
          const x = (inputs.scnSaved || [])[+b.dataset.load]; if (!x) return;
          inputs.scn = Object.assign({}, SCN0, x.scn); inputs.scn.capture = Object.assign({}, x.scn.capture || {});
          inputs.scn.picks = Array.isArray(x.scn.picks) ? x.scn.picks.slice() : [];
          inputs.scn.listing = Array.isArray(x.scn.listing) ? x.scn.listing.slice() : [];
          save(); repaintScn(); }; });
      }

      /* ===================== THE MAP TAB, FOR THE ROOM (2026-09-29, second pass) =====================
         The only tab he presents. His second-pass brief: "i need this thing to be easier ... i need to
         view the whole market and 1 by 1 states too", "once i select that montgomery ... YES or NO
         - without this extra confirmations, i should see the results", "the tooltips ... contains a
         lot of information and some of them is not visible when i hover over it. i would love if on
         user click - on the right panel i can see all the information. and reduce the data on the
         hover and leave only important ones". So, top to bottom:
           1. MARKET -- Whole market or one state; it drives every number, card, list and the frame
           2. the plan in four numbers for that market, with what the YES bases add
           3. NEW BASES -- NO / YES, the expectation always printed (a NO card says what YES would do)
           4. what to do, per crew pool (only the market's own pool when a state is picked)
           5. the map (level + colour) beside ONE panel: the ranked list, or the full sheet of
              whatever was clicked -- county, city, zip or base
           6. everything that explains, in one closed section.
         Every number is nextCalc()'s, the engine the other tabs print. */
      /* THE MARKET IS SEVERAL STATES AT ONCE (ZTZ-161, his words 24 Nov 2026: "market should be multi selects"):
         CT + MA + RI is one pick. Every number, list, frame and download reads the picked states through
         these three; an empty pick is the whole market. */
      const mapSts = () => inputs.mapSts;
      const stIn = st => !inputs.mapSts.length || inputs.mapSts.indexOf(st) >= 0;
      const mktLabel = () => inputs.mapSts.length ? inputs.mapSts.join(" + ") : "whole market";
      const sgN = v => (v > 0.5 ? "+" : v < -0.5 ? "−" : "±") + fmtN(Math.abs(v));
      const sgM = v => (v > 0.5 ? "+" : v < -0.5 ? "−" : "±") + money0(Math.abs(v));
      const nbAny = () => NB_CANDS.some(c => NB_ON[c.label]);

      /* the four numbers for the picked market (one state, several, or the whole market) */
      function planStripHtml(N, N0) {
        if (!N) return "";
        const sts = mapSts(), st = sts.length ? mktLabel() : "";
        const inMkt = r => sts.indexOf(r.st) >= 0;
        const sum = (rs, k) => rs.reduce((a, r) => a + (r[k] || 0), 0);
        const pick = M => {
          if (!st) return { jobs: M.tot.jobs, fm: M.tot.peak, have: M.tot.have, hire: M.tot.hire,
                            sales: M.sales.peak, mkt: M.tot.mkt, leads: M.tot.leads,
                            rev: M.tot.revenue, avg: M.tot.revenue != null && M.tot.jobs ? M.tot.revenue / M.tot.jobs : null };
          const rs = M.rows.filter(inMkt);
          if (!rs.length) return null;
          /* a crew pool is counted once, however many of its states are picked (CT + MA + RI is the CT pool) */
          const qs = M.pools.filter(p => (p.states || []).some(s => sts.indexOf(s) >= 0));
          const nbHere = (M.nb || []).filter(o => sts.indexOf(o.st) >= 0).reduce((a, o) => a + o.fm, 0);
          const jobs = sum(rs, "jobs"), leads = sum(rs, "leads"), withRev = rs.filter(r => r.revenue != null);
          const rev = withRev.length ? sum(withRev, "revenue") : null;
          return { jobs, fm: sum(rs, "fmPeak") + nbHere, have: sum(rs, "have"), hire: sum(qs, "hire") + nbHere, pool: qs.map(q => q.label).join(" + "),
                   sales: M.tot.leads ? M.sales.peak * leads / M.tot.leads : 0,
                   mkt: rs.reduce((a, r) => a + r.leads * (M.mkt.cplOf(r.st) || 0), 0), leads,
                   rev, avg: rev != null && jobs ? rev / jobs : null };
        };
        /* WHERE WE STAND (his ask 2026-09-30: "add current situation as well - like what was 2026
           season like"). The season just run, from the same model the plan is built on: the jobs
           closed, the foremen who ran them, the desk that carried a full load, and the advertising
           that left the bank in the months its leads arrived. One state's spend is its share by the
           plan's own cost per lead (no ad dollar carries a state); its desk is its share of leads. */
        const lastOf = M => {
          const act = M.sales.active;
          /* last season's income = its jobs at the average bill the model measured on them */
          const revL = rs => rs.reduce((a, r) => a + (r.s && r.s.avg_bill != null ? (r.jobsLast || 0) * r.s.avg_bill : 0), 0);
          if (!st) { const rv = revL(M.rows);
            return { jobs: M.mkt.jobsLast, fm: M.tot.ranLast, sales: act, mkt: M.mkt.spendLast, leads: M.mkt.leadsLast,
                     rev: rv || null, avg: rv && M.mkt.jobsLast ? rv / M.mkt.jobsLast : null }; }
          const rs = M.rows.filter(inMkt);
          if (!rs.length) return null;
          const jl = sum(rs, "jobsLast"), ll = sum(rs, "leadsLast"), rv = revL(rs);
          return { jobs: jl, fm: sts.reduce((a, s) => a + num((SEED[s] || {})._all), 0),
                   sales: act != null && M.mkt.leadsLast ? act * ll / M.mkt.leadsLast : null,
                   mkt: rs.reduce((a, r) => a + (r.leadsLast || 0) * (M.mkt.cplOf(r.st) || 0), 0), leads: ll,
                   rev: rv || null, avg: rv && jl ? rv / jl : null };
        };
        const L = lastOf(N0 || N) || {}, LY = FC.year ? String(FC.year - 1) : "last season";
        const was = (k, f) => { const v = L[k];
          if (v == null || !(v > 0)) return "";
          const now = pick(N)[k], pc = 100 * (now - v) / v;
          return '<div class="was">Season ' + esc(LY) + " <b>" + f(v) + "</b>" +
            (isFinite(pc) && Math.abs(pc) >= 0.5 ? '<i class="' + (pc < 0 ? "dn" : "up") + '">' + (pc > 0 ? "+" : "−") + Math.abs(pc).toFixed(0) + "%</i>" : "") + "</div>"; };
        const A = pick(N), B = N0 ? pick(N0) : null;
        if (!A) return '<div class="ap3-kpis"><div class="ap2-note">No ' + esc(st) + " row in the " + esc(String(FC.year)) + " plan.</div></div>";
        /* THE CHANGE IS AGAINST TODAY, NOT THE FORECAST (his call 2026-09-30: "the comparison is VS
           Forecast - when it should be VS today"). Today = what we run now: the foremen on the
           register, and for everything else the season just run (the "Season 2026" line under it). */
        const NOW = { jobs: L.jobs, fm: A.have, sales: L.sales, mkt: L.mkt, avg: L.avg, rev: L.rev };
        const dl = (k, f) => { const v = NOW[k];
          if (v == null || !(v > 0) || A[k] == null) return "";
          const d0 = A[k] - v; if (Math.abs(d0) < (k === "sales" && st ? 0.05 : 0.5)) return "";
          return '<em class="d' + (d0 < 0 ? " dn" : "") + '">' + f(d0) + " vs today</em>"; };
        /* NO LEVERS ON THE TILES (ZTZ-161): the Salespeople, Marketing and Foremen − / + took the MAX plan off
           the page ("another driver takes over"), and MAX is now the only plan. The value stays the tile's own
           <b> -- the print sheet reads it from there. */
        const tile = (v, k, sub, d, w) => '<div class="ap3-kpi"><b>' + v + "</b><span>" + k + "</span><small>" + sub + "</small>" + (d || "") + (w || "") + "</div>";
        /* THE PLAN'S DESK (ZTZ-180): 18 salespeople, the leads each works month by month (the month the leads are
           worked, for the jobs a month later), against the people working leads today. No hiring ramp: hiring is
           ongoing, and 18 is the target (his word, 26 Nov 2026: "we need to find sp periodically - we started it already"). */
        const deskTile = () => { const S = N.sales, d = S.desk.filter(x => !x.shoulder && x.perRep != null);
          const lo = Math.min(...d.map(x => x.perRep)), hi = Math.max(...d.map(x => x.perRep));
          const w = S.working, gap = w != null ? S.plan - w : null;
          return tile(fmtN(S.plan), "Salespeople", "the plan's desk · " + (d.length ? fmtN(Math.round(lo)) + "–" + fmtN(Math.round(hi)) + " leads each a month" : ""),
            gap != null && gap > 0 ? '<em class="d">+' + fmtN(gap) + " vs today</em>" : "",
            w != null ? '<div class="was">Working leads today <b>' + fmtN(w) + "</b></div>" : ""); };
        /* the marketing held back by the tier re-split where a base's Tier 1-2 ground is too thin to take it (ZTZ-180) */
        const reserveSub = () => { if (st) return ""; const Z = zipPlan(N); return Z && Z.reserveTot >= 1 ? " · " + money0(Z.reserveTot) + " held as base reserve" : ""; };
        /* the fifth tile: trucks, owned by his counts and rented the rest, against what we pay for today */
        const truckTile = () => { if (st || !N || !N.perBase) return "";
          const PF = planFleet(N) || forecastFleet(N); if (!PF) return "";
          const T = k => PF.reduce((a, f) => a + (f[k] || 0), 0), C = FLEET.cost || {};
          const paid = num(C["Units Active"]) + num(C["Units Damaged"]), own = T("own"), d0 = own - paid;
          return tile(fmtN(own) + " own", "Trucks", "+ " + fmtN(T("rentStd")) + "–" + fmtN(T("rentHi")) + " rented · standard–busiest day",
            paid ? '<em class="d' + (d0 < 0 ? " dn" : "") + '">' + (d0 > 0 ? "buy " + fmtN(d0) : d0 < 0 ? fmtN(-d0) + " fewer" : "same as today") + "</em>" : "",
            paid ? '<div class="was">Today <b>' + fmtN(paid) + " trucks</b></div>" : ""); };
        return '<div class="ap3-kpis">' +
          /* FOUR TILES (his pick 2026-10-07, "compact header"): jobs and the three decisions -- crews,
             the desk, marketing. Income and the average job ride on the jobs tile instead of two more. */
          tile(fmtN(A.jobs), "Jobs " + esc(String(FC.year)), (N.planned ? (st ? esc(st) + ", " : "") + "May–Sep, from the crews" : st ? esc(st) + " forecast" : "whole market forecast") +
               (A.rev != null ? " · " + money0(A.rev) + " income at " + money0(A.avg) + " a job" : ""), dl("jobs", sgN), was("jobs", fmtN)) +
          tile(fmtN(A.fm), "Foremen at peak", fmtN(A.have) + " today" + (A.hire ? " · <em>hire +" + fmtN(A.hire) + "</em>" + (st ? " in " + esc(A.pool || "") : "") : " · covered"), dl("fm", sgN), was("fm", v => fmtN(v) + " ran jobs")) +
          (N.sales.plan && !st ? deskTile() :
          tile(st ? r1(A.sales) : fmtN(A.sales), "Salespeople at peak", st ? (sts.length > 1 ? "their" : "its") + " share of the one sales desk" : esc(String(N.sales.peakWhen || "").split(" ")[0]) + " · " + fmtN(N.sales.lpr) + " leads each", dl("sales", v => (v > 0 ? "+" : "−") + (st ? r1(Math.abs(v)) : fmtN(Math.abs(v)))), was("sales", v => (st ? r1(v) : fmtN(v)) + " on the desk"))) +
          tile(money0(A.mkt), "Marketing", fmtN(A.leads) + " leads · post cards inside" + reserveSub(), dl("mkt", sgM), was("mkt", v => money0(v) + (L.leads ? " · " + fmtN(L.leads) + " leads" : ""))) +
          truckTile() +
          "</div>" + crewsPlanHtml(N);
      }
      /* THE PLAN UNDER THE TILES (ZTZ-180): the rule in two lines, each month's two numbers, and the nine bases -- crews,
         own trucks, rented a day, their jobs and their budget. Main Branch first. No truck costs, expenses or profit here
         (his rule for the Season 2027 plan). */
      function crewsPlanHtml(N) {
        const C = PLAN_CF; if (!C || !N || !N.planned) return rateNote();
        const yms = C.yms, mL = ym => MONTH_NAMES[+ym.slice(5, 7)].slice(0, 3);
        const tot = k => yms.map((ym, i) => POOL_ORDER.reduce((a, pk) => a + (C.pools[pk] ? C.pools[pk][k][i] || 0 : 0), 0));
        const tgt = tot("target"), sea = tot("season"), pl = tot("plan"), crews = POOL_ORDER.reduce((a, pk) => a + (C.pools[pk] ? C.pools[pk].crews : 0), 0);
        const pa = C.pools.PA, paFloor = pa && pa.floor > Math.min(...PLAN_SEASON.map(m => CREW_MONTH[m])) ? pa.floor : null;
        const yr = POOL_RATE[POOL_ORDER[0]] ? POOL_RATE[POOL_ORDER[0]].year : FC.year - 1;
        const th = (t, c) => '<th class="' + (c || "num") + '">' + t + "</th>", td = (t, c) => '<td class="' + (c || "num") + '">' + t + "</td>";
        const months = '<table class="rs-table ap3-crewtab" data-name="Each month: the lower of two"><thead><tr>' + th("Jobs, all bases", "") +
          yms.map(ym => th(esc(mL(ym)))).join("") + th("May–Sep") + "</tr></thead><tbody>" +
          "<tr>" + td("Crews' target <small>" + fmtN(crews) + " crews × 22, × 26 in Jun and Aug" + (paFloor ? "; PA's at least its " + esc(String(yr)) + " " + r1(paFloor) : "") + "</small>", "") +
            tgt.map(v => td(fmtN(Math.round(v)))).join("") + td(fmtN(Math.round(tgt.reduce((a, v) => a + v, 0)))) + "</tr>" +
          "<tr>" + td(esc(String(yr)) + "'s month shape <small>each pool's " + esc(String(yr)) + " May–Sep, at the target's season total</small>", "") +
            sea.map(v => td(fmtN(Math.round(v)))).join("") + td("") + "</tr>" +
          '<tr class="ap2-tot">' + td("<b>Plan: the lower</b>", "") + pl.map(v => td("<b>" + fmtN(Math.round(v)) + "</b>")).join("") +
            td("<b>" + fmtN(Math.round(pl.reduce((a, v) => a + v, 0))) + "</b>") + "</tr>" +
          "<tr>" + td("A crew a month", "") + pl.map(v => td(r1(v / crews))).join("") + td(r1(pl.reduce((a, v) => a + v, 0) / crews / yms.length)) + "</tr>" +
          "</tbody></table>";
        const PF = planFleet(N) || [], fl = x => { let hit = null; PF.forEach(f => f.sites.forEach(q => { if ((q.x.cand || f.g.base) === x.key) hit = q; })); return hit; };
        const Z = zipPlan(N) || { byBase: {}, reserve: {} };
        const stOf = x => (x.key.match(/ ([A-Z]{2})$/) || [])[1] || x.g.base;
        const order = C.sites.slice().sort((a, b) => SERVICE_AREAS.indexOf(stOf(a)) - SERVICE_AREAS.indexOf(stOf(b)));
        let tc = 0, to = 0, tj = 0, tb = 0, rs = 0, rh = 0;
        const rows = order.map(x => { const f = fl(x), own = f ? f.own : null, b = Z.byBase[x.key] || 0, res = Z.reserve[x.key] || 0;
          const sts = Object.entries(x.ground).sort((p, q) => q[1] - p[1]).filter(e => e[1] >= 0.005).map(e => esc(e[0])).join(", ");
          tc += x.fm; to += own || 0; tj += x.jobs; tb += b; if (f) { rs += f.rentStd; rh += f.rentHi; }
          return "<tr>" + td("<b>" + esc(x.name) + "</b> <small>" + esc(stOf(x)) + " · works " + sts + "</small>", "") + td(fmtN(x.fm)) +
            td(own != null ? fmtN(own) : "—") + td(f ? (f.rentHi ? fmtN(f.rentStd) + "–" + fmtN(f.rentHi) : "none") : "—") +
            td(fmtN(Math.round(x.jobs))) + td(r1(x.perCrew)) + td(money0(b) + (res >= 1 ? " <small>" + money0(res) + " reserve</small>" : "")) + "</tr>"; }).join("");
        const bases = '<table class="rs-table ap3-crewtab" data-name="The bases in the plan"><thead><tr>' + th("Base", "") + th("Crews") + th("Own trucks") +
          th("Rented a day<small> normal–busiest</small>") + th("Season jobs<small> May–Sep</small>") + th("A crew a month") + th("Marketing") + "</tr></thead><tbody>" + rows +
          '<tr class="ap2-tot">' + td("<b>" + fmtN(order.length) + " bases</b>", "") + td("<b>" + fmtN(tc) + "</b>") + td("<b>" + fmtN(to) + "</b>") +
            td("<b>" + fmtN(rs) + "–" + fmtN(rh) + "</b>") + td("<b>" + fmtN(Math.round(tj)) + "</b>") + td("<b>" + r1(tj / tc / yms.length) + "</b>") + td("<b>" + money0(tb) + "</b>") + "</tr></tbody></table>";
        return '<div class="ap2-note ap3-ratenote"><b>Jobs start from the crews.</b> A crew needs 21–23 jobs a month to stay and can do 25–27 in June and ' +
          "August, so every month is planned at 22 jobs a crew and June and August at 26" + (paFloor ? " (Pennsylvania's crews at least their " + esc(String(yr)) + " " + r1(paFloor) + ")" : "") +
          ", lower only where " + esc(String(yr)) + "'s month shape can't give that many. A base's jobs are its crews × its pool's plan for a crew, spread over the states " +
          "of its own ground (the zip codes nearest to it). Leads and marketing follow the jobs at each state's own leads a job and cost a lead; Massachusetts, " +
          "Rhode Island, Maryland and Virginia had too few jobs in " + esc(String(yr)) + " and take Connecticut's and Pennsylvania's month shape and revenue a job. " +
          "Inside each base's budget the tiers re-split: Tier 4 no paid ads, Tier 3 keeps 60%, Tier 1 and 2 take the rest.</div>" +
          '<div class="ap3-crewwrap">' + months + bases + "</div>";
      }
      /* the rule in one line, under the tiles (ZTZ-174) */
      function rateNote() {
        const ks = POOL_ORDER.filter(pk => POOL_RATE[pk] && POOL_RATE[pk].rate > 0);
        if (!ks.length || !PLAN || !SC.crews) return "";
        const name = { NJ: "NJ + NY", PA: "PA + DE + MD + VA", CT: "CT + MA + RI" };
        return '<div class="ap2-note ap3-ratenote"><b>Jobs follow the crews.</b> Each pool\'s May–Sep jobs are its MAX crews × what one of '
          + "its crews carried in " + esc(String(POOL_RATE[ks[0]].year)) + ": " + ks.map(pk => esc(name[pk] || pk) + " " + fmtN(SC.crews[pk] || 0)
          + " × " + r1(POOL_RATE[pk].rate)).join(", ") + ". States and months keep the forecast's shape; leads, marketing, "
          + "income and the sales desk follow the jobs, so more crews means more marketing.</div>";
      }

      /* MAX IS THE ONLY PLAN (ZTZ-161, his words 24 Nov 2026: "seasonal planning is once and for all finalized
         adn done. now i need you to make it only MAX - forecast thing is soething i need you to remove"). The
         Forecast / MAX switch is gone: the plan is applied on every visit (planMax) and nothing on the page takes
         it off. The bar only appears after a crew was changed in the plan table, to put MAX back. */
      let PLAN_EDITED = false;
      function planMax() { PLAN = JSON.parse(JSON.stringify(PLANS[PLAN_KEY])); PLAN.key = PLAN_KEY; PLAN_EDITED = false; planApply(); }
      function planBarHtml() {
        if (!PLAN_EDITED) return "";
        return '<div class="ap4-planbar"><b>' + esc(PLANS[PLAN_KEY].label) + " plan, changed here</b>" +
          "<span>a crew was changed in the plan table; a refresh puts it back</span>" +
          '<button type="button" class="rs-btn ap3-reset" data-screset>Back to the ' + esc(PLANS[PLAN_KEY].label) + " plan</button></div>";
      }

      /* ---- what if: one driver, the rest follows ---- */
      function scHtml(N, N0) {
        if (!N) return "";
        const P = N0 || N;                       // the plan the steppers are read against
        /* the trucks line of a base card: needed at peak, owned (his to change), and the rest rented */
        const trk = (key, o) => !N.perBase || !o ? "" :
          '<div class="trk"><i>Trucks <b>' + fmtN(o.trucks) + "</b></i><i>owned" +
          (key == null ? " <b>" + fmtN(o.owned) + "</b>" :
            '<button type="button" aria-label="one owned truck less" data-tro="' + esc(key) + '" data-d="-1">−</button><b>' + fmtN(o.owned) +
            '</b><button type="button" aria-label="one owned truck more" data-tro="' + esc(key) + '" data-d="1">+</button>') +
          '</i><i class="' + (o.rent ? "rent" : "") + '">rent <b>' + fmtN(o.rent) + "</b></i></div>";
        const FF = forecastFleet(N);
        const fl = key => { const f = FF && FF.find(x => x.base === key); if (!f) return "";
          return '<div class="ap3-fleet"><div class="r st">' +
            '<button type="button" class="ap3-store ' + f.store.toLowerCase() + '" data-store="' + esc(f.base) + '" title="' +
              (f.isNew ? "its jobs need ~" + fmtN(Math.round(f.cf || 0)) + " CF of storage on a typical day · " : "") + 'Click to switch Parking / Parking + Storage">' + STORE_TXT[f.store] + "</button>" +
            "<span title=\"what the year's truck-days say to own, and to rent on a standard season day – the busiest (see All bases below)\">suggested <b>" + fmtN(f.own) + " own</b> · rent " + fmtN(f.rentStd) + (f.rentHi !== f.rentStd ? "–" + fmtN(f.rentHi) : "") + "</span></div></div>"; };
        const step = (kind, pool, label, shown, plan, cls, extra) => {
          const drv = SC.kind === kind && (kind !== "fm" || SC.pool === pool);
          return '<div class="ap3-step' + (drv ? " drv" : "") + (cls ? " " + cls : "") + '"><span>' + label + (drv ? "<em>you set this</em>" : "") + "</span>" +
            '<div class="ctl"><button type="button" aria-label="less" data-sc="' + kind + '" data-pool="' + esc(pool || "") + '" data-d="-1">−</button>' +
            "<b>" + shown + '</b><button type="button" aria-label="more" data-sc="' + kind + '" data-pool="' + esc(pool || "") + '" data-d="1">+</button></div>' +
            "<small>" + plan + "</small>" + (extra || "") + "</div>"; };
        /* ONE RESET, NO BANNERS (his call 2026-09-30: both "Scenario on ..." strips were "extra" --
           the four numbers already say "vs the plan", and a base flips back on its own card). It shows
           only while something is changed, and puts the levers AND the bases back. */
        return '<div class="ap3-sc">' +
          '<div class="ap3-steps" style="display:none">' +
            step("sales", null, "Salespeople", fmtN(N.sales.peak), "plan " + fmtN(P.sales.peak)) +
            step("mkt", null, "Marketing budget", money0(N.tot.mkt), "plan " + money0(P.tot.mkt)) +
            step("fmAll", null, "Foremen · all bases", fmtN(N.tot.peak), "plan " + fmtN(P.tot.peak) + " · " + fmtN(N.tot.have) + " today", "tot",
              trk(null, { trucks: N.tot.trucks, owned: N.owned, rent: N.rentTrucks })) +
          "</div>" +
          /* one card per base: its foremen at peak, the states it covers, and who is there today */
          (PLAN ? namedPlanHtml(N) : "") +
          '<div class="ap3-steps bases"' + (PLAN ? ' style="display:none"' : "") + '>' +
            baseList(N).map(b => { const b0 = baseList(P).find(x => x.key === b.key) || b;
              return step("fm", b.key, esc(b.key) + " base", fmtN(b.fm),
                "covers " + esc(b.states.join(" + ")) + " · plan " + fmtN(b0.fm) + " · " + fmtN(b.have) + " today", "",
                trk(b.key, N.pools.find(q => q.pk === b.key)) + fl(b.key)); }).join("") +
            /* a base switched to Yes is a base: its own card, its own crew, his to change */
            (N.nb || []).map(o => step("nbfm", o.label, esc(o.label) + " · new base", fmtN(o.fm),
              (o.states.length ? "covers " + esc(o.states.join(" + ")) + " · " : "") + "suggested " + fmtN(o.fmSuggested) + " for " + sgN(o.jobs) + " jobs · 0 today", "nb", trk(o.label, o) + fl(o.label))).join("") +
          "</div>" + (PLAN ? "" : fleetNote(FF)) + "</div>";
      }

      /* the named plan, base by base: his table, with each crew his to change */
      /* a plan group's trucks and storage, under its sites */
      function fleetCard(f, ownToday) {
        const s = f.store;
        /* the existing site's truck slots, so the reason is on the card: "#3 201 days - own" */
        const s0 = f.sites.find(x => isMainSite(x.x)) || f.sites[0];
        const slotTxt = (s0 && s0.slots || []).map(s => "#" + s.k + " " + fmtN(s.days) + "d" + (s.owned ? " own" : "")).join(" · ");
        return '<div class="ap3-fleet">' +
          '<div class="r"><span>Trucks</span><b>' + fmtN(f.own) + " own</b>" +
            (ownToday != null ? '<span class="rs-pill mute">' + fmtN(ownToday) + " active here today</span>" : "") +
            '<b class="rent">rent ' + fmtN(f.rentStd) + (f.rentHi !== f.rentStd ? "–" + fmtN(f.rentHi) : "") + "</b></div>" +
          (slotTxt ? '<div class="r sub"><span title="days each truck slot works a year at this base (scaled to the plan\'s crews)">' + slotTxt + "</span></div>" : "") +
          '<div class="r sub"><span>' + f.sites.map(x => esc(x.x.name.split(" ·")[0]) + " " + fmtN(x.own)).join(" · ") + " owned</span>" +
            "<span>standard day " + fmtN(f.std) + " out · busiest " + fmtN(f.hi) + "</span></div>" +
          '<div class="r sub"><span>' + money0(f.cost) + "/yr own + rent</span><span>all rented " + money0(f.allRent) + "</span></div>" +
          '<div class="r st"><button type="button" class="ap3-store ' + s.toLowerCase() + '" data-store="' + esc(f.storeKey || f.g.base) + '" title="Click to switch Parking / Parking + Storage">' +
            STORE_TXT[s] + "</button>" +
            (s === "PS" ? "<span>~" + fmtN(Math.round(f.cf != null ? f.cf : STORE.need[f.zone] || 0)) + (f.cf != null ? " CF its jobs need on a typical day" : " CF rented on a typical day") + "</span>" :
             f.cf != null ? "<span>its jobs need ~" + fmtN(Math.round(f.cf)) + " CF</span>" :
             (STORE.need[f.zone] || 0) >= storeCut() && f.zone === f.g.base ? "<span>storage goes where the units are — see Storage only</span>" : "") + "</div>" +
            f.sites.filter(x => x.ns && x.x.cand !== f.storeKey).map(x => '<div class="r st"><button type="button" class="ap3-store ' + x.ns.store.toLowerCase() + '" data-store="' + esc(x.x.cand) +
              '" title="Click to switch Parking / Parking + Storage">' + esc(x.x.name.split(" ·")[0]) + ": " + STORE_TXT[x.ns.store] + "</button><span>its jobs need ~" + fmtN(Math.round(x.ns.cf)) + " CF</span></div>").join("") + "</div>";
      }
      function fleetNote(PF) {
        if (!PF) return "";
        const so = storageOnly(PF);
        const T = k => PF.reduce((a, f) => a + (f[k] || 0), 0);
        const C = FLEET.cost || {};
        /* WE PAY FOR = the register's active + damaged TRUCKS (2026-10-07: the cost table's average
           fleet size, 14, counted the van and the trailer too). Fleet Paid still prices a truck-year. */
        const act = num(C["Units Active"]), dmg = num(C["Units Damaged"]);
        const paid = act + dmg || Math.round(num(C["Fleet Paid"]));
        const own = T("own");
        const diff = own - paid;
        const inp = (k, v, w) => '<input type="number" class="ap3-fin" data-fk="' + k + '" value="' + esc(String(v)) + '" style="width:' + (w || 70) + 'px">';
        return '<div class="ap3-fleettot"><b>All bases</b><span><b>' + fmtN(own) + " owned trucks</b> · we pay for " + fmtN(paid) +
          " trucks today (" + fmtN(act) + " active + " + fmtN(dmg) + " marked damaged" + (C["Damaged List"] ? ": " + esc(C["Damaged List"]) : "") + ")" +
          (paid ? " → " + (diff > 0 ? "<b>add " + fmtN(diff) + "</b>" : diff < 0 ? "<b>" + fmtN(-diff) + " fewer</b>" : "<b>the same number</b>") : "") +
          "</span><span>rent " + fmtN(T("rentStd")) + " on a standard day – " + fmtN(T("rentHi")) + " on the busiest</span><span><b>" + money0(T("cost")) +
          "/yr</b> own + rent · all rented " + money0(T("allRent")) + "</span></div>" +
          '<div class="ap3-fleettot ap3-fleetin"><b>Settings</b><span>rental trip $' + inp("trkTrip", tripCost()) + " per rental</span><span>monthly rental $" +
          inp("trkMonthly", monthlyRate(), 80) + "</span></div>" +
          '<div class="ap2-note ap3-fleetnote"><b>Owned trucks are set per base:</b> one at every base, new ones included; two at the CT main base; three each at the NJ and PA main bases. ' +
          "Every other truck a day needs is rented. An owned truck costs " + money0(ownYear()) + " a year (what we paid). " +
          "Renting is priced month by month the cheaper way: " + money0(rentDay()) + " a day (what we paid) plus " + money0(tripCost()) +
          " for every collect-and-return trip (<b>an assumption</b>), or " + money0(monthlyRate()) + " for the whole month. " +
          "The #1 · #2 · #3 line is how many days each truck at that base worked over the last year, scaled to the plan's crews. " +
          "<b>Rent</b> = trucks rented on a standard season day – on the busiest day. " +
          "<b>Parking + Storage</b> where the zone typically needs more than " + fmtN(storeCut()) + " CF of rented space (Storage tab), at the base nearest the units it rents today; " +
          "a new base gets storage when its own jobs need that much (its zone's storage per job × its jobs). When every base is more than " + STORE_FAR +
          " miles from the zone's units, the storage is proposed where they are (<b>Storage only</b>) and the base stays parking. Click a label to change it." +
          (so.length ? " <b>Storage only:</b> " + so.map(x => esc(x.z) + " (~" + fmtN(Math.round(x.cf)) + " CF)").join(", ") + " — needs room and has no storage base; shown on the map." : "") + "</div>";
      }
      function namedPlanHtml(N) {
        const PF = planFleet(N);
        const ownBy = N.perBase ? ((model.fleet || {}).active_by_state || {}) : null;
        const all = PLAN.groups.reduce((a, g) => a + g.sites.reduce((b, x) => b + x.fm, 0), 0);
        const short = N.tot.peak < all;
        const shortNote = short ? '<div class="ap2-note" style="margin:0 0 10px">The table holds ' + fmtN(all) + " foremen; the plan above works " + fmtN(N.tot.peak) +
            " of them — a pool's crews move in steps, and the rest have no work in this forecast.</div>" : "";
        /* THE PLAN AS ONE TABLE (his pick 2026-10-07, replacing a card per base): a row per base group
           with its totals, a row per site with its EXISTING / NEW chip, the foremen stepper, owned and
           rented trucks, storage and the year's truck cost. The truck-slot working opens under the
           group on demand. Same data-plansite / data-store buttons, so the wiring is unchanged. */
        if (PF) {
          const rentTxt = f => f.rentHi ? fmtN(f.rentStd) + (f.rentHi !== f.rentStd ? "–" + fmtN(f.rentHi) : "") : "—";
          const storeBtn = (key, st) => '<button type="button" class="ap3-store ' + st.toLowerCase() + '" data-store="' + esc(key) +
            '" title="Click to switch Parking / Parking + Storage">' + STORE_TXT[st] + "</button>";
          const T = k => PF.reduce((a, f) => a + (f[k] || 0), 0);
          const td = (v, c) => '<td class="' + (c == null ? "num" : c) + '">' + v + "</td>";
          const body = PLAN.groups.map((g, gi) => {
            const f = PF[gi], crew = g.sites.reduce((a, x) => a + x.fm, 0);
            const today = ownBy ? g.states.reduce((a, st) => a + num(ownBy[st]), 0) : null;
            const s0 = f.sites.find(x => isMainSite(x.x)) || f.sites[0];
            const slots = (s0 && s0.slots || []).map(q => "#" + q.k + " " + fmtN(q.days) + "d" + (q.owned ? " own" : "")).join(" · ");
            const cf = f.store === "PS" ? "~" + fmtN(Math.round(f.cf != null ? f.cf : STORE.need[f.zone] || 0)) + " CF of storage on a typical day" : "";
            return '<tr class="ap4-grp"><td colspan="2"><button type="button" class="ap4-tg" data-grptg="' + gi + '" aria-expanded="false" title="Show the truck working">▸</button>' +
                "<b>" + esc(g.base) + " base</b><small>covers " + esc(g.states.join(" + ")) + (today != null ? " · " + fmtN(today) + " truck" + (today === 1 ? "" : "s") + " here today" : "") + "</small></td>" +
                td(fmtN(crew)) + td(fmtN(f.own)) + td(rentTxt(f)) + td("", "") + td(money0(f.cost)) + "</tr>" +
              g.sites.map((x, si) => { const o = x.cand ? (N.nb || []).find(q => q.label === x.cand) : null, sf = f.sites[si] || {};
                const st = sf.ns ? storeBtn(x.cand, sf.ns.store) : (isMainSite(x) ? storeBtn(f.storeKey || g.base, f.store) : STORE_TXT.P);
                return '<tr class="ap4-site"><td><span class="nm">' + esc(x.name) + "</span>" +
                    (x.pin ? "<small>inside ground we cover</small>" : "") +
                    (o && o.cap < 1 ? '<small class="w">its ground wants ' + fmtN(Math.round(o.fm / o.cap)) + "</small>" : "") + "</td>" +
                  td(x.main ? '<span class="rs-pill warn" title="The existing base, moved here by the plan">Moved</span>'
                     : x.cand || x.la ? '<span class="rs-pill info">New</span>' : '<span class="rs-pill mute">Existing</span>', "") +
                  td('<span class="ap4-stp"><button type="button" aria-label="one less" data-plansite="' + gi + ":" + si + '" data-d="-1">−</button><b>' + fmtN(x.fm) +
                     '</b><button type="button" aria-label="one more" data-plansite="' + gi + ":" + si + '" data-d="1">+</button></span>') +
                  td(fmtN(sf.own || 0)) + td(rentTxt(sf)) + td(st, "") + td(money0(sf.cost || 0)) + "</tr>"; }).join("") +
              '<tr class="ap4-det" data-grpd="' + gi + '" hidden><td colspan="7">' +
                (slots ? "<b>Days each truck works a year</b> (scaled to the plan's crews): " + slots + "<br>" : "") +
                "Standard season day " + fmtN(f.std) + " out · busiest " + fmtN(f.hi) + " · all rented would cost " + money0(f.allRent) + " a year" +
                (cf ? " · " + cf : "") + "</td></tr>"; }).join("");
          return '<div class="rs-tablewrap ap4-plantbl"><table class="rs-table" data-name="Plan by base"><thead><tr>' +
              '<th>Base</th><th></th><th class="num">Foremen</th><th class="num">Own</th><th class="num" title="rented on a standard season day – on the busiest">Rent std–busiest</th><th>Storage</th><th class="num">Trucks $/yr</th>' +
            '</tr></thead><tbody>' + body + '</tbody><tfoot><tr class="ap2-tot"><td colspan="2"><b>All bases</b></td>' +
              td("<b>" + fmtN(all) + "</b>") + td("<b>" + fmtN(T("own")) + "</b>") + td("<b>" + fmtN(T("rentStd")) + "–" + fmtN(T("rentHi")) + "</b>") + td("", "") + td("<b>" + money0(T("cost")) + "</b>") +
            "</tr></tfoot></table></div>" + fleetNote(PF) + shortNote;
        }
        return '<div class="ap3-plan">' + PLAN.groups.map((g, gi) => {
          const crew = g.sites.reduce((a, x) => a + x.fm, 0);
          const own = ownBy ? g.states.reduce((a, st) => a + num(ownBy[st]), 0) : null;
          return '<div class="ap3-step plan"><span>' + esc(g.base) + " base<em>" + fmtN(crew) + (crew === 1 ? " foreman" : " foremen") + "</em></span>" +
            g.sites.map((x, si) => { const o = x.cand ? (N.nb || []).find(q => q.label === x.cand) : null;
              return '<div class="site"><i>' + esc(x.name) + (x.cand || x.la ? '<span class="rs-pill info">new</span>' : '<span class="rs-pill mute">existing</span>') +
                (x.pin ? "<small style=\"color:var(--faint)\">inside ground we cover</small>" : "") +
                (o && o.cap < 1 ? "<small>its ground wants " + fmtN(Math.round(o.fm / o.cap)) + "</small>" : "") + "</i>" +
                '<button type="button" aria-label="one less" data-plansite="' + gi + ":" + si + '" data-d="-1">−</button><b>' + fmtN(x.fm) +
                '</b><button type="button" aria-label="one more" data-plansite="' + gi + ":" + si + '" data-d="1">+</button></div>'; }).join("") +
            "<small>covers " + esc(g.states.join(" + ")) + "</small>" +
            (PF && PF[gi] ? fleetCard(PF[gi], own) :
             own != null ? '<div class="trk"><i>Trucks <b>' + fmtN(crew) + "</b></i><i>owned <b>" + fmtN(own) + '</b></i><i class="' + (crew > own ? "rent" : "") + '">rent <b>' + fmtN(Math.max(0, crew - own)) + "</b></i></div>" : "") +
            "</div>"; }).join("") + "</div>" + fleetNote(PF) + shortNote;
      }

      /* ---- new bases ---- */
      function nbDelta(withN, withoutN) {
        const g = M => (M.tot.gross != null ? M.tot.gross : 0) - (M.tot.mkt || 0) - (M.tot.parking || 0);
        return { jobs: withN.tot.jobs - withoutN.tot.jobs, mkt: withN.tot.mkt - withoutN.tot.mkt,
                 hire: withN.tot.hire - withoutN.tot.hire, sales: withN.sales.peak - withoutN.sales.peak,
                 net: g(withN) - g(withoutN), leads: withN.tot.leads - withoutN.tot.leads,
                 rev: (withN.tot.revenue || 0) - (withoutN.tot.revenue || 0) };
      }
      function nbHtml(N) {
        if (!NB_CANDS.length || !N) return "";
        const cards = NB_CANDS.map(c => nbCard(c, N, false)).join("");
        return '<div class="ap3-nbwrap"><div class="ap3-nbh"><b>New bases</b><span>' +
          (PICK ? "<em>now click the map where the base would stand</em>" : "a test scenario — flip one to Yes and every number on this tab follows; a refresh puts them back to No") + "</span>" +
          '<button type="button" class="rs-tog ap3-pick' + (PICK ? " on" : "") + '" data-nbpick><i></i>' + (PICK ? "Cancel" : "Try any point on the map") + "</button></div>" +
          '<div class="ap3-nbs">' + cards + "</div></div>";
      }
      function nbCard(c, N, full) {
          const TC = tierColors();
          const on = !!NB_ON[c.label];
          const withN = on ? N : nextCalc({ nb: { with: c.label } });
          const withoutN = on ? nextCalc({ nb: { without: c.label } }) : N;
          const d = nbDelta(withN, withoutN);
          const o = (withN.nb || []).find(x => x.label === c.label) || {};
          const tiers = [1, 2, 3, 4].map(t => [t, (o.opened || []).filter(x => x.tier === t).length]).filter(x => x[1]);
          const top = (o.opened || []).slice(0, 3);
          return '<div class="ap3-nb' + (on ? " on" : "") + '" data-nb="' + esc(c.label) + '">' +
            '<div class="h"><b>' + esc(c.label) + '</b><div class="rs-seg" role="group" aria-label="Open ' + esc(c.label) + '">' +
              '<button type="button" data-nbon="0" class="' + (on ? "" : "on") + '">No</button>' +
              '<button type="button" data-nbon="1" class="' + (on ? "on" : "") + '">Yes</button></div></div>' +
            (on ? "" : '<div class="if">If yes</div>') +
            '<div class="big"><b>' + sgN(d.jobs) + '</b> jobs in ' + esc(String(FC.year)) +
              '<small>' + sgN(o.jobsFull || 0) + " a season once established</small></div>" +
            '<div class="nums">' +
              (() => { const ps = on ? planSite(c.label) : null, f = ps ? ps.fm : (o.fm || 1);
                return "<span><b>" + fmtN(f) + "</b>" + (f === 1 ? " foreman" : " foremen") + " at the base<small>" +
                  (ps ? esc(PLAN.label) + " plan" : "company hire " + sgN(d.hire)) + "</small></span>"; })() +
              "<span><b>" + sgM(d.mkt) + "</b> marketing<small>" + sgN(d.leads) + " leads</small></span>" +
              "<span><b>" + sgN(d.sales) + "</b> sales<small>at peak</small></span>" +
              "<span><b>" + sgM(d.net) + "</b> net<small>season, after all costs</small></span>" +
              "<span><b>" + sgM(d.rev) + "</b> income<small>" + (d.jobs > 0.5 ? money0(d.rev / d.jobs) + " average job" : "no jobs added") + "</small></span>" +
              "<span><b>" + fmtN((o.served || []).length) + "</b> counties nearest to it<small>within 50 miles</small></span>" +
            "</div>" +
            (() => { /* SAY WHAT IT ASSUMES: the capture the new ground would have to reach in year one,
                         beside what its state runs today -- Montgomery reads ~35 against Maryland's 7.5 */
              const op = o.opened || [], mv = op.reduce((a, x) => a + num(x.a["Movers Per Year"]), 0);
              if (!mv) return "";
              const now = op.reduce((a, x) => a + num(x.a["Leads 12m"]), 0);
              const need = 10000 * (now + op.reduce((a, x) => a + x.leadsYr, 0) * NB_YEAR1) / mv;
              const stNow = capOfSt(c.st);
              return '<div class="assume">Assumes its new ground reaches <b>' + r1(need) + "</b> leads per 10k movers in " + esc(String(FC.year)) +
                (stNow != null ? " — " + esc(c.st) + " runs " + r1(stNow) + " today" : "") + "</div>"; })() +
            '<div class="ground">Opens <b>' + fmtN((o.opened || []).length) + "</b> counties " +
              tiers.map(([t, n]) => '<i class="tchip t' + t + '" style="background:' + TC["t" + t] + '">T' + t + " · " + n + "</i>").join("") +
              (top.length && !full ? "<small>biggest: " + top.map(x => esc(x.a.County) + " " + esc(x.a.State)).join(", ") + "</small>" : "") + "</div>" +
            /* the side panel's version lists the ground it opens, county by county */
            (full && (o.opened || []).length ? '<div class="opened">' + o.opened.slice(0, 12).map(x =>
              '<div><i class="tchip t' + x.tier + '" style="background:' + TC["t" + x.tier] + '">T' + x.tier + "</i><span>" + esc(x.a.County) + " " + esc(x.a.State) +
              "</span><small>" + r1(x.mi) + " mi · " + sgN(x.jobsFull * NB_YEAR1) + " jobs</small></div>").join("") +
              (o.opened.length > 12 ? "<small>and " + fmtN(o.opened.length - 12) + " more</small>" : "") + "</div>" : "") +
            (full && !(o.opened || []).length ? '<div class="assume">No county comes into reach from here: everything within 50 miles is already within 50 miles of a base we have.</div>' : "") +
            "</div>";
      }

      /* the county names a pool should push, and the weak ones that still carry real leads */
      function poolAreas(states) {
        const cty = AREA.filter(a => a.Level === "County" && states.includes(a.State) && num(a["Leads 12m"]) > 0);
        const by = t => cty.filter(a => num(a.Tier) === t).sort((x, y) => num(y["Leads 12m"]) - num(x["Leads 12m"]));
        return { t1: by(1), t2: by(2),
                 weak: by(4).filter(a => num(a["Leads 12m"]) >= 30 && num(a["Miles To Base"]) <= 50) };
      }
      function todoHtml(N) {
        if (!N) return "";
        const names = (xs, n, multi) => xs.slice(0, n).map(a => esc(a.County) + (multi ? " " + esc(a.State) : "")).join(", ") +
          (xs.length > n ? ' <span class="more">+' + (xs.length - n) + "</span>" : "");
        const cards = N.pools.filter(q => (q.states || []).length && q.states.some(stIn)).map(q => {
          const rs = N.rows.filter(r => q.states.includes(r.st));
          const jobs = rs.reduce((a, r) => a + (r.jobs || 0), 0);
          if (!jobs) return "";
          const leads = rs.reduce((a, r) => a + (r.leads || 0), 0);
          const mkt = rs.reduce((a, r) => a + (r.leads || 0) * (N.mkt.cplOf(r.st) || 0), 0);
          const P = poolAreas(q.states), multi = q.states.length > 1;
          const act = (cls, k, v) => '<li class="' + cls + '"><i>' + k + "</i><span>" + v + "</span></li>";
          return '<div class="ap3-todo">' +
            '<div class="h"><b>' + esc(q.label) + '</b><span>' + fmtN(jobs) + " jobs</span></div><ul>" +
            act(q.hire ? "hire" : "ok", "Crew", q.hire
              ? "<b>Hire " + fmtN(q.hire) + "</b> foremen · " + fmtN(q.peak) + " at peak, " + fmtN(q.have) + " today"
              : "Covered · " + fmtN(q.peak) + " at peak, " + fmtN(q.have) + " today") +
            act("mkt", "Marketing", "<b>" + money0(mkt) + "</b> for " + fmtN(leads) + " leads") +
            (P.t1.length ? act("push", "Push", names(P.t1, 3, multi))
                         : P.t2.length ? act("push", "Grow", names(P.t2, 3, multi)) : "") +
            (P.weak.length ? act("weak", "Weak", names(P.weak, 2, multi) + " <small>Tier 4 with real leads</small>") : "") +
            "</ul></div>";
        }).join("");
        return '<div class="ap3-todos">' + cards + "</div>";
      }

      /* one row per area at the chosen level: the mart row plus this plan's money and jobs. A
         state's budget and jobs are split by the area's share of the state's leads and jobs in the
         last 12 months -- the same rule the county sheet always used. */
      /* a zip's plan: under the MAX plan from zipPlan (its base's jobs there, the tier re-split -- ZTZ-180); otherwise
         its state's jobs and marketing by the zip's share of the state's jobs and leads */
      function areaRows(N, level) {
        const stB = {}, stJ = {}, ZP = level === "Zip" ? zipPlan(N) : null;
        if (N) N.rows.forEach(r => { const c = N.mkt.cplOf(r.st); stB[r.st] = c != null ? r.leads * c : null; stJ[r.st] = r.jobs; });
        return AREA.filter(a => a.Level === level && SERVICE_AREAS.includes(a.State) && stIn(a.State)).map(a => {
          const zp = ZP ? ZP.z[a["Area Key"]] || { jobs: 0, budget: 0 } : null;
          return {
          a, key: a["Area Key"], st: a.State, name: a.Name || a["Area Key"], tier: num(a.Tier), band: TIER_BAND(num(a.Tier)),
          never: num(a["Never A Lead"]) === 1, leads: num(a["Leads 12m"]), jobs: num(a["Jobs 12m"]),
          share: num(a["State Lead Share"]),
          budget: zp ? zp.budget : stB[a.State] != null ? stB[a.State] * num(a["State Lead Share"]) : null,
          planJobs: zp ? zp.jobs : stJ[a.State] != null ? stJ[a.State] * num(a["State Job Share"]) : null }; });
      }
      const planOfArea = (N, a) => {
        if (!N || !a) return { budget: null, jobs: null };
        const r = N.rows.find(x => x.st === a.State); if (!r) return { budget: null, jobs: null };
        const ZP = a.Level === "Zip" ? zipPlan(N) : null, zp = ZP ? ZP.z[a["Area Key"]] : null;
        if (ZP) return { budget: zp ? zp.budget : 0, jobs: zp ? zp.jobs : 0, budget0: zp ? zp.budget0 : 0, base: zp ? zp.base : null };
        const cpl = N.mkt.cplOf(r.st);
        return { budget: cpl != null ? r.leads * cpl * num(a["State Lead Share"]) : null, jobs: r.jobs * num(a["State Job Share"]) };
      };

      /* ONE TOOLBAR ON BOTH PAGES (ZTZ-161): the market -- one state, several, or the whole market -- and the search.
         No plan switch (MAX only), no level (zip codes only), no colour or results switch (tiers only). The
         Target Map keeps its Pickup / Delivery count. The states are toggles with a tick box, so it reads as
         "pick one or more" rather than a one-of switch. */
      function mapBarHtml() {
        const sts = mapSts();
        const seg = (attr, items, on) => '<div class="rs-seg ap2-seg-s">' + items.map(([k, l]) =>
          '<button type="button" data-' + attr + '="' + esc(k) + '" class="' + (k === on ? "on" : "") + '">' + esc(l) + "</button>").join("") + "</div>";
        const chip = (k, l, on, title) => '<button type="button" class="rs-tog ap3-st' + (on ? " on" : "") + '" data-mapst="' + esc(k) +
          '" aria-pressed="' + (on ? "true" : "false") + '" title="' + esc(title) + '">' + (k ? "<i></i>" : "") + esc(l) + "</button>";
        return '<div class="ap3-bar"><label>Market<small>one or more</small></label>' +
          '<div class="ap3-mkt" role="group" aria-label="Market: pick one or more states">' +
            chip("", "Whole market", !sts.length, "All " + N_STATES + " states") +
            SERVICE_AREAS.map(x => chip(x, x, sts.indexOf(x) >= 0, sts.indexOf(x) >= 0 ? "Take " + x + " out of the market" : "Add " + x + " to the market")).join("") +
          "</div>" +
          (LOCK ? "<label>Counted by</label>" + seg("basis", [["pickup", "Pickup"], ["delivery", "Delivery"]], BASIS) : "") +
          /* FIND A PLACE AND LIGHT IT UP (his ask 2026-09-30: "add search so it can highlight"); since ZTZ-161 on the
             Target Map too, and a town or a county lights up its own zip codes */
          '<div class="ap3-find"><input id="apFind" class="rs-inp" type="search" autocomplete="off" spellcheck="false" ' +
            'placeholder="Find a zip code, town or county…" aria-label="Find a zip code, town or county on the map" value="' + esc(FINDQ) + '">' +
            '<div id="apFindRes" class="ap3-findres" style="display:none"></div></div>' +
          "</div>" +
          (LOCK && BASIS === "delivery" ? '<div class="ap2-note ap3-basisnote">By delivery: a zip counts the leads, bookings and jobs <b>delivered</b> ' +
            "there (the lead's Moving To). Distance to a base, the market score and the tier rules are the pickup map's. " +
            "Leads with no delivery address (labor help, storage, blank) are not counted.</div>" : "");
      }
      /* the search: a zip by its digits, anything else by name -- names that START with the text first, towns
         before counties before zips (the map is zip codes, so a town or a county lights up its own zips), the
         areas with leads ahead of the empty ones. Every state is searched: a place outside the picked market
         adds its state to it. */
      let FINDQ = "";
      function findAreas(q) {
        q = String(q || "").trim().toLowerCase();
        if (q.length < 2) return [];
        const digits = /^\d+$/.test(q), LV = { City: 0, County: 1, Zip: 2 };
        const out = [];
        AREA.forEach(a => {
          if (!num(a.Latitude) || !SERVICE_AREAS.includes(a.State)) return;
          let rank;
          if (digits) { if (a.Level !== "Zip" || String(a.Zip || "").indexOf(q) !== 0) return; rank = 0; }
          else { const nm = String(a.Level === "Zip" ? a.City || "" : a.Name || "").toLowerCase(), full = nm + " " + String(a.State || "").toLowerCase();
            const i = full.indexOf(q); if (i < 0) return; rank = i === 0 ? 0 : 1; }
          out.push({ a, rank });
        });
        out.sort((x, y) => x.rank - y.rank || LV[x.a.Level] - LV[y.a.Level] || num(y.a["Leads 12m"]) - num(x.a["Leads 12m"]));
        return out.slice(0, 10).map(x => x.a);
      }
      /* the zip codes of a found place: the zip itself, a town's zips, or a county's */
      const zipsOfPlace = a => !a ? [] : a.Level === "Zip" ? [a["Area Key"]]
        : Object.keys(AREA_IX.Zip).filter(k => { const z = AREA_IX.Zip[k];
            return z.State === a.State && (a.Level === "City" ? z.City === a.City : z.County === a.County); });

      /* ===================== WHY THIS COLOUR (ZTZ-156) =====================
         His ask (2026-11-24): "can we show how we got the color we got? like why green, or why yellow and etc."
         The click sheet shows the rule that decided the area -- first match wins, as in mart_area_tier -- with
         every part and its points; the hover carries one line; the key has a short "How colours are decided".
         Under a plan, a re-tiered area shows the plan's own distance and score (its _nb). The market
         percentiles are not stored in the mart, so they are worked out here exactly as its mk CTE does
         (PERCENT_RANK within the level, nulls ranking first) and only shown when they rebuild the stored
         Market Score. */
      const WHY_CO = (() => {        // the company yardsticks the ticket and CF points are measured against
        let rev = 0, jobs = 0; AREA_BASE.forEach(a => { if (a.Level === "Zip") { rev += num(a["Revenue 12m"]); jobs += num(a["Jobs 12m"]); } });
        return { ticket: jobs ? rev / jobs : null };
      })();
      const MKT_PR = (() => {
        const out = {};
        ["Zip", "City", "County"].forEach(lv => {
          const rows = AREA_BASE.filter(a => a.Level === lv && num(a.Population) > 0 && a["Median Income"] != null);
          const n = rows.length; if (n < 2) return;
          const col = k => { const v = [], nulls = rows.filter(a => a[k] == null).length;
            rows.forEach(a => { if (a[k] != null) v.push(num(a[k])); }); v.sort((x, y) => x - y);
            return x => { let lo = 0, hi = v.length; while (lo < hi) { const m = (lo + hi) >> 1; if (v[m] < x) lo = m + 1; else hi = m; }
              return (nulls + lo) / (n - 1); }; };
          out[lv] = { inc: col("Median Income"), home: col("Home Value"), own: col("Owner Share Pct") };
        });
        return out;
      })();
      const ordN = v => { const n = Math.round(v), t = n % 100;
        return n + (t >= 11 && t <= 13 ? "th" : n % 10 === 1 ? "st" : n % 10 === 2 ? "nd" : n % 10 === 3 ? "rd" : "th"); };
      /* the market's three parts, or null when they do not rebuild the stored score */
      function marketParts(a) {
        const P = MKT_PR[a.Level]; if (!P || a["Median Income"] == null || !num(a.Population)) return null;
        const pi = P.inc(num(a["Median Income"]));
        const ph = a["Home Value"] != null ? P.home(num(a["Home Value"])) : null;
        const po = a["Owner Share Pct"] != null ? P.own(num(a["Owner Share Pct"])) : null;
        const score = 100 * (0.45 * pi + 0.35 * (ph != null ? ph : pi) + 0.20 * (po != null ? po : pi));
        if (a["Market Score"] != null && Math.abs(score - num(a["Market Score"])) > 0.6) return null;
        return { pi, ph, po, score };
      }
      /* the facts the colour was decided on: the plan's own when a new or moved base re-tiered it */
      function whyFacts(a) {
        const x = a._nb || null, mi = num(a["Miles To Base"]), cut = NB_CUT;
        const measured = a["Tier Source"] === "Our data";
        const pd = x && x.pd != null ? x.pd : num(a["Score Distance"]);
        const score = measured ? (x && x.score != null ? x.score : num(a["Data Score"])) : null;
        const mtier = x ? x.mtier : (a["Market Tier"] != null ? num(a["Market Tier"]) : null);
        const m = a["Market Score"] != null ? num(a["Market Score"]) : null;
        const nb = a["Nearest Base"] || "";
        // a register base is named by its state ("CT"): say "the CT base"; a plan's site keeps its own name
        return { mi, base: !nb ? "a base" : /^[A-Z]{2}$/.test(nb) ? "the " + nb + " base" : nb, tier: num(a.Tier), measured, pd, score, mtier, m, cut,
                 floor: num(a["Leads To Measure"]) || (a.Level === "County" ? 30 : a.Level === "City" ? 20 : 15),
                 leads: num(a["Leads 12m"]), never: num(a["Never A Lead"]) === 1 };
      }
      const nextUp = (v, t, cuts) => {   // how far a score is from the tier above it
        const need = t === 4 ? cuts[2] : t === 3 ? cuts[1] : t === 2 ? cuts[0] : null;
        return need == null ? "" : r1(need - v) + " short of Tier " + (t - 1) + " (" + need + ")";
      };
      /* one line for the hover */
      function whyShort(a) {
        if (!a) return "";
        const f = whyFacts(a);
        if (f.tier === 0) return "Not rated · no leads to measure and no Census data";
        if (f.measured) return "Measured on our leads · " + r1(f.score) + " pts · Tier " + f.tier +
          (f.tier === 2 && f.score >= f.cut.t1 && f.mi > 50 ? " (Tier 1 score, over 50 mi)" : f.tier > 1 ? " (Tier " + (f.tier - 1) + " at " + [0, 0, f.cut.t1, f.cut.t2, f.cut.t3][f.tier] + ")" : "");
        if (f.mi > 50) return "Over 50 mi · " + r1(f.mi) + " mi to " + f.base + " · Tier 4";
        return "Rated on its market (" + fmtN(f.leads) + " of " + f.floor + " leads) · " + (f.m != null ? r1(f.m) : "—") + " · Tier " + f.tier +
          (f.tier > 1 ? " (Tier " + (f.tier - 1) + " at " + [0, 0, 80, 55, 30][f.tier] + ")" : "");
      }
      /* the full breakdown for the click sheet */
      function whyHtml(a) {
        const f = whyFacts(a), T = (n, rows) => "<table>" + rows.join("") + "</table>";
        const tr = (l, sub, v, cls) => '<tr' + (cls ? ' class="' + cls + '"' : "") + "><td>" + l + (sub ? "<small>" + sub + "</small>" : "") + '</td><td class="n">' + v + "</td></tr>";
        const L = h => '<div class="wl">' + h + "</div>";
        const plan = a._nb ? " (with the plan's bases)" : "";
        let body = "";
        if (f.tier === 0) {
          body = L("It has no leads to measure and no Census row for its market (a PO box, a single building), so nothing can rate it.");
        } else if (f.measured) {
          const shrunk = num(a["Score Booking"]) < 30 ? num(a["Score Booking"]) / 30 * 22 : null;
          const tBand = { 25: "140%+ of the company's", 20: "110–140% of the company's", 15: "90–110% of the company's", 10: "70–90% of the company's", 5: "50–70% of the company's", 0: "under 50% of the company's" };
          const cBand = { 15: "135%+ of the company's", 10: "105–135% of the company's", 5: "75–105% of the company's", 0: "under 75% of the company's" };
          body = L("<b>" + fmtN(f.leads) + "</b> leads in 12 months — enough to measure (it takes " + f.floor + "), so it is scored on our own work" + plan + ":") +
            T(0, [
              tr("Distance", r1(f.mi) + " mi to " + esc(f.base) + " · 30 within 20 mi, 25 within 30, 20 within 60", fmtN(f.pd) + " / 30"),
              tr("Booking", (a["Booking Rate"] != null ? r1(num(a["Booking Rate"])) + "% booked" : "—") +
                 (shrunk != null ? ", counted as " + r1(shrunk) + "% once evened out with the company's rate" : "") + " · 30 at 22%", r1(num(a["Score Booking"])) + " / 30"),
              tr("Average ticket", (a["Avg Ticket"] != null ? money0(num(a["Avg Ticket"])) : "—") + (WHY_CO.ticket ? " vs company " + money0(WHY_CO.ticket) : "") +
                 " · " + (tBand[num(a["Score Estimate"])] || "") + " (evened out over 5 jobs)", fmtN(num(a["Score Estimate"])) + " / 25"),
              tr("Cubic feet", (a["Avg CF"] != null ? fmtN(num(a["Avg CF"])) + " CF a job" : "—") + " · " + (cBand[num(a["Score CF"])] || "") + " (evened out over 5 jobs)", fmtN(num(a["Score CF"])) + " / 15"),
              tr("Score", "", r1(f.score) + " / 100", "tot")]) +
            L("Tier 1 at <b>" + f.cut.t1 + "</b>+, Tier 2 at <b>" + f.cut.t2 + "</b>+, Tier 3 at <b>" + f.cut.t3 + "</b>+, below that Tier 4." +
              (f.tier === 2 && f.score >= f.cut.t1 && f.mi > 50 ? " It scores Tier 1, but a Tier 1 over 50 mi from a base is held at Tier 2." : f.tier > 1 ? " It is " + nextUp(f.score, f.tier, [f.cut.t1, f.cut.t2, f.cut.t3]) + "." : "")) +
            (f.mtier != null && f.mtier !== f.tier ? L("Its market alone would make it Tier " + f.mtier + "; our own leads and jobs count first.") : "");
        } else {
          const mp = marketParts(a);
          const pct = v => v == null ? "" : " · " + ordN(100 * v) + " percentile";
          body = (f.mi > 50
              ? L("<b>" + r1(f.mi) + " mi</b> from " + esc(f.base) + plan + " — over 50 mi, so Tier 4 whatever its market." +
                  (f.leads < f.floor ? " (" + fmtN(f.leads) + " of the " + f.floor + " leads it takes to measure it on our own work.)" : ""))
              : L("Too few leads to measure it on our own work (<b>" + fmtN(f.leads) + "</b> of " + f.floor + "), so it is rated on its market" + plan +
                  ", against every " + esc(a.Level === "Zip" ? "zip code" : a.Level.toLowerCase()) + " in our states:") +
                (f.m != null ? T(0, [
                  tr("Median income", (a["Median Income"] != null ? money0(num(a["Median Income"])) : "—") + (mp ? pct(mp.pi) : ""), "45%"),
                  tr("Home value", (a["Home Value"] != null ? money0(num(a["Home Value"])) : "— (income counts for it)") + (mp && mp.ph != null ? pct(mp.ph) : ""), "35%"),
                  tr("Own their home", (a["Owner Share Pct"] != null ? r1(num(a["Owner Share Pct"])) + "%" : "— (income counts for it)") + (mp && mp.po != null ? pct(mp.po) : ""), "20%"),
                  tr("Market score", "the weighted percentiles", r1(f.m) + " / 100", "tot")]) +
                  L("Tier 1 at <b>80</b>+, Tier 2 at <b>55</b>+, Tier 3 at <b>30</b>+, below that Tier 4." +
                    (f.tier > 1 && f.tier <= 4 ? " It is " + nextUp(f.m, f.tier, [80, 55, 30]) + "." : ""))
                  : L("No Census row for its market, so within 50 mi it is not rated.")));
        }
        if (f.never) body += L("It has never sent a lead (two years), so it is <b>hatched</b> over the colour its rating gives.");
        return '<div class="ap3-why"><div class="wh">Why this colour</div>' + body + "</div>";
      }
      /* the key's short note: the rules in plain words */
      const HOW_COLOURS = '<details class="ap2-mkhow"><summary>How colours are decided</summary><div class="bd">' +
        "<p><b>1. Over 50 mi from a base</b> — Tier 4 (pale red), whatever else.</p>" +
        "<p><b>2. Enough of our own leads</b> (zip 15, city 20, county 30 in 12 months) — scored on our work: distance (30), booking rate (30), average ticket (25), cubic feet (15). Tier 1 at 72+, Tier 2 at 64+, Tier 3 at 56+, else Tier 4.</p>" +
        "<p><b>3. Too few leads</b> — rated on its market: income 45%, home value 35%, home ownership 20%, as percentiles among all our areas. Tier 1 at 80+, Tier 2 at 55+, Tier 3 at 30+, else Tier 4.</p>" +
        "<p><b>Hatched</b> — never sent a lead; the colour is still its rating. <b>Not rated</b> (grey) — no leads and no Census data.</p>" +
        "<p>Click an area on Seasonal Planning for its own breakdown.</p></div></details>";
      /* THE KEY IS ALSO THE FILTER (ZTZ-161, "a better map"): a click on a tier shows only that tier -- several at
         once, as marketing takes "Tier 1 + 2" -- on the map and in the list beside it; the other zips fade. The
         same pick as the list's own tier buttons (inputs.listTiers). */
      function tierKeyHtml(rows) {
        const TC = tierColors(), sel = inputs.listTiers;
        const cnt = {}; rows.forEach(r => { cnt[r.band] = (cnt[r.band] || 0) + 1; });
        const far = rows.filter(r => isFar(r.a)).length;
        const never = rows.filter(r => r.never && !isFar(r.a)).length;
        const box = host.querySelector("#apMapBox"), canvas = !!(box && box._zipCanvas);
        const tierBtn = (b, t) => { const on = sel.indexOf(t) >= 0;
          return '<button type="button" class="ap2-mk ap3-tk' + (on ? " on" : sel.length ? " off" : "") + '" data-listtier="' + t + '" aria-pressed="' + on +
            '" title="' + (on ? "Show every tier again" : "Show only " + TIER_LABEL[b].replace(/ · .*/, "") + (sel.length ? " too" : "")) + '"><i class="ap2-sw" style="background:' + TC[b] + '"></i>' +
            TIER_LABEL[b] + " <b>" + fmtN((cnt[b] || 0) - (b === "t4" ? far : 0)) + "</b></button>"; };
        return '<span class="ap3-tks" role="group" aria-label="Tiers: click to show only those">' + ["t1", "t2", "t3", "t4"].map((b, i) => tierBtn(b, i + 1)).join("") +
            (sel.length ? '<button type="button" class="ap2-mk ap3-tk all" data-listtier="0">Show all tiers</button>' : "") + "</span>" +
          (far ? '<span class="ap2-mk"><i class="ap2-sw" style="background:' + TC.t4 + ';opacity:.28"></i>Over 50 mi from a base <b>' + fmtN(far) + "</b></span>" : "") +
          (cnt.grey ? '<span class="ap2-mk"><i class="ap2-sw grey"></i>Not rated <b>' + fmtN(cnt.grey) + "</b></span>" : "") +
          (never ? '<span class="ap2-mk"><i class="ap2-sw none"><svg viewBox="0 0 14 14" aria-hidden="true"><path d="M0 4 4 0M0 8 8 0M0 12 12 0M2 14 14 2M6 14 14 6M10 14 14 10" stroke="currentColor" stroke-width="1.5" fill="none"/></svg></i>' + (canvas ? "Paler" : "Hatched") +
                   ": no lead yet <b>" + fmtN(never) + "</b></span>" : "") + HOW_COLOURS;
      }

      function mapKeyHtml(N) {
        const key = tierKeyHtml(areaRows(N, "Zip"));
        const label = PLANS[PLAN_KEY].label;
        return '<div class="ap2-mapkey" id="apMapKey">' + key +
          '<span class="ap2-mk ap3-kbases"><i class="ap2-sw have"></i>our bases <i class="ap2-sw cover"></i>new in the ' + esc(label) + " plan</span>" +
          (!LOCK && FLEET.has ? '<span class="ap2-mk ap2-mkfleet">' + icoHtml("P") + "<b>P</b> parking &nbsp; " + icoHtml("PS") + "<b>P+S</b> parking + storage &nbsp; " + icoHtml("S") + "<b>Storage only</b> room needed, no base · " +
            "<b>3 own + 2–4 rent</b> trucks owned + rented on a standard–busiest day</span>" : "") +
          "</div>";
      }

      /* ---- the right panel: the ranked list, or the full sheet of whatever was clicked ---- */
      let SIDE = null;               // null = the list; { kind: "area", level, key } | { kind: "base", label } | { kind: "pick" }
      function areaListHtml(N) {
        const R = areaRows(N, "Zip"), mk = esc(mktLabel());
        if (!R.length) return '<div class="ap2-note" style="padding:12px">No zip code rows yet — the tier mart (mart_area_tier) builds with the next refresh.</div>';
        const TC = tierColors();
        const cnt = { 0: R.length }; R.forEach(r => { if (r.tier > 0) cnt[r.tier] = (cnt[r.tier] || 0) + 1; });
        const shown = R.filter(tierOk)
          .sort((x, y) => ((x.tier || 9) - (y.tier || 9)) || (y.leads - x.leads) || String(x.name).localeCompare(String(y.name)));
        const CAP = 250;
        const tabs = [0, 1, 2, 3, 4].map(t => '<button type="button" data-listtier="' + t + '" class="rs-tog' + ((t ? inputs.listTiers.indexOf(t) >= 0 : !inputs.listTiers.length) ? " on" : "") + '">' +
          (t ? '<i style="background:' + TC["t" + t] + '"></i>' + t : "All") + "<small>" + fmtN(cnt[t] || 0) + "</small></button>").join("");
        const place = r => esc(r.a.County || "") + " County" + (mapSts().length === 1 ? "" : ", " + esc(r.st));
        const plan = PLANS[PLAN_KEY].label + " plan";
        /* THE TARGET MAP'S LIST: Tier 1-3 unless tiers are picked on the key; a row frames its zip on the map */
        if (LOCK) { const T = inputs.listTiers.length ? shown : shown.filter(r => r.tier >= 1 && r.tier <= 3);
          const tiers = inputs.listTiers.length ? "Tier " + inputs.listTiers.join(" + ") : "Tier 1–3";
          return '<div class="ap3-list ap3-lock">' +
            '<div class="lh"><b>' + fmtN(T.length) + " target zip codes</b><span>" + mk + " · " + tiers + " · " + esc(plan) + " · by " + BASIS + "</span>" +
              '<button type="button" class="rs-btn" id="apTmDl" title="Every zip code in ' + mk + " under the " + esc(plan) +
                ' — zip, state and tier — as one CSV for Google Ads, Meta and the other tools">Download</button></div>' +
            '<div class="cols"><span>Zip code</span><span>Leads<small>12 mo</small></span></div>' +
            '<div class="rows">' + T.slice(0, CAP).map(r =>
              '<button type="button" class="r" data-area="' + esc(r.key) + '" title="Show it on the map"><i class="tb ' + r.band + '" style="background:' + (TC[r.band] || TC.grey) + '">' + r.tier + "</i>" +
                '<span class="n"><b>' + esc(r.name) + "</b><small>" + place(r) + "</small></span>" +
                '<span class="v">' + (r.leads ? fmtN(r.leads) : "—") + "</span></button>").join("") +
              (T.length > CAP ? '<div class="ap2-note" style="padding:8px 10px">The first ' + CAP + " of " + fmtN(T.length) + " — the download has them all.</div>" : "") +
            "</div></div>"; }
        return '<div class="ap3-list">' +
          '<div class="lh"><b>' + fmtN(R.length) + " zip codes</b><span>" + mk + ' · click one for its full sheet</span><button type="button" class="rs-btn" id="apAreaCsv">CSV</button></div>' +
          '<div class="tt">' + tabs + "</div>" +
          '<div class="cols"><span>Zip code</span><span>Leads<small>12 mo</small></span><span>Jobs<small>plan</small></span><span>Marketing<small>plan</small></span></div>' +
          '<div class="rows">' + shown.slice(0, CAP).map(r =>
            '<button type="button" class="r" data-area="' + esc(r.key) + '">' +
              '<i class="tb ' + r.band + '" style="background:' + (TC[r.band] || TC.grey) + '">' + (r.tier || "–") + "</i>" +
              '<span class="n"><b>' + esc(r.name) + "</b><small>" + place(r) + (r.never ? " · no lead yet" : "") + "</small></span>" +
              '<span class="v">' + (r.leads ? fmtN(r.leads) : "—") + "</span>" +
              '<span class="v">' + (r.planJobs >= 0.5 ? fmtN(r.planJobs) : "—") + "</span>" +
              '<span class="v">' + (r.budget >= 1 ? money0(r.budget) : "—") + "</span></button>").join("") +
            (shown.length > CAP ? '<div class="ap2-note" style="padding:8px 10px">The first ' + CAP + " of " + fmtN(shown.length) + " — the CSV has them all.</div>" : "") +
          "</div></div>";
      }
      /* THE FULL SHEET (his ask: "on user click - on the right panel i can see all the information").
         Everything the old hover tooltip carried, in a panel that cannot run off the screen. */
      function areaDetailHtml(N, level, key) {
        const a = (AREA_IX[level] || {})[key];
        if (!a) return '<div class="ap2-note" style="padding:12px">No data for this area.</div>';
        const TC = tierColors(), band = TIER_BAND(num(a.Tier)), P = planOfArea(N, a);
        const row = (k, v, sub) => "<div class=\"kv\"><span>" + k + (sub ? "<small>" + sub + "</small>" : "") + "</span><b>" + v + "</b></div>";
        const EMD = "—";
        const cty = level === "County" ? countyRowsFor().find(r => r.st === a.State && ckey(r.county) === ckey(a.County)) : null;
        const title = level === "Zip" ? a.Zip + " " + (a.City || "") : a.Name;
        const where = level === "County" ? esc(a.State) : level === "City" ? esc(a.County || "") + " County, " + esc(a.State) + " · " + fmtN(num(a.Zips)) + (num(a.Zips) === 1 ? " zip code" : " zip codes")
                    : esc(a.County || "") + " County, " + esc(a.State);
        const was = a._nbWas != null && a._nbWas !== num(a.Tier) ? '<div class="was">Tier ' + a._nbWas + " → " + num(a.Tier) + " with the new base</div>" : "";
        return '<div class="ap3-det">' +
          '<button type="button" class="ap3-back" data-sideback>← All zip codes</button>' +
          '<div class="dh"><b>' + esc(title) + '</b><span>' + where + "</span></div>" +
          '<div class="tierline"><i style="background:' + (TC[band] || TC.grey) + '"></i>' + TIER_LABEL[band] + "</div>" +
          '<div class="why">' + esc(a["Tier Reason"] || "") + "</div>" + was + whyHtml(a) +
          '<div class="sec">The ' + esc(String(FC.year || "")) + " plan here</div>" +
            (P.base != null ? (() => {      // the MAX plan (ZTZ-180): its base's cell, re-split by tier
              const b = planBaseName(P.base), t = Math.round(num(a.Tier));
              const how = t === 4 ? "Tier 4: no paid ads" : t === 3 ? "Tier 3 keeps 60%" : t === 1 || t === 2 ? "Tier " + t + ", topped up from Tier 3–4" : "not rated: as split";
              const bs = esc(b) + (/s$/.test(b) ? "'" : "'s");      // Tinton Falls' budget
              return row("Marketing", P.budget >= 1 ? money0(P.budget) : EMD, bs + " budget in " + esc(a.State) + " · " + how +
                  (Math.abs(P.budget - P.budget0) >= 1 ? " (" + money0(P.budget0) + " by its leads)" : "")) +
                row("Jobs", P.jobs >= 0.05 ? r1(P.jobs) : EMD, "its share of " + bs + " jobs in " + esc(a.State)); })()
            : row("Marketing", P.budget != null && P.budget >= 1 ? money0(P.budget) : EMD, r1(100 * num(a["State Lead Share"])) + "% of " + esc(a.State) + "'s leads") +
              row("Jobs", P.jobs != null && P.jobs >= 0.05 ? r1(P.jobs) : EMD, "its share of " + esc(a.State) + "'s forecast")) +
          '<div class="sec">Our work, last 12 months</div>' +
            row("Leads", fmtN(num(a["Leads 12m"]))) +
            row("Booked", num(a["Leads 12m"]) ? r1(num(a["Booking Rate"])) + "%" : EMD) +
            row("Jobs", fmtN(num(a["Jobs 12m"]))) +
            row("Average ticket", a["Avg Ticket"] != null ? money0(num(a["Avg Ticket"])) : EMD) +
            (a["Data Score"] != null && a["Tier Source"] === "Our data" ? row("Score", r1(num(a["Data Score"])), "distance, booking, ticket, cubic feet") : "") +
          yearTableHtml(level, key) +
          '<div class="sec">Who can serve it</div>' +
            row("Nearest base", esc(a["Nearest Base"] || EMD), r1(num(a["Miles To Base"])) + " mi") +
            row("Foremen within 60 mi", fmtN(num(a["Foremen Within 60mi"]))) +
            (cty ? row("Max jobs a day", r1(cty.ceil), "if every crew in range came here") + row("Fair share", r1(cty.fair), "jobs a day at today's dispatch pattern") : "") +
          (num(a.Population) ? '<div class="sec">The market</div>' +
            row("People", fmtN(num(a.Population))) +
            row("Move a year", fmtN(num(a["Movers Per Year"]))) +
            row("Leads per 10k movers", a["Leads Per 10k Movers"] != null ? r1(num(a["Leads Per 10k Movers"])) : EMD, "last 12 months") +
            row("Median income", a["Median Income"] != null ? money0(num(a["Median Income"])) : EMD) +
            row("Home value", a["Home Value"] != null ? money0(num(a["Home Value"])) : EMD) +
            row("Own their home", a["Owner Share Pct"] != null ? r1(num(a["Owner Share Pct"])) + "%" : EMD) : "") +
          "</div>";
      }
      function sideHtml(N) {
        const box = host.querySelector("#apMapBox");
        if (SIDE && SIDE.kind === "area") return areaDetailHtml(N, SIDE.level, SIDE.key);
        if (SIDE && SIDE.kind === "pick") { const c = NB_CANDS.find(x => x.custom);
          if (c && N) return '<div class="ap3-det"><button type="button" class="ap3-back" data-sideback>← Back to the list</button>' + nbCard(c, N, true) + "</div>"; }
        if (SIDE && SIDE.kind === "base" && box && box._baseSheet) return '<div class="ap3-det"><button type="button" class="ap3-back" data-sideback>← Back to the list</button>' + box._baseSheet(SIDE.label) + "</div>";
        return areaListHtml(N);
      }
      function showSide(s) {
        if (LOCK && s) return;
        SIDE = s;
        const el = host.querySelector("#apAreaList");
        if (el) { el.innerHTML = sideHtml(FC.year ? nextCalc() : null); el.scrollTop = 0; }
        wireMapColor();
      }

      /* THE TARGET MAP'S DOWNLOAD (his ask 2026-10-19: "we will upload it later on marketing tools"). Every zip
         code of the picked market (ZTZ-161: the download follows the picked states; the whole market = all
         nine), every tier, rated or not -- as Zip, State and the plan's Tier, and nothing else. 2026-10-20, his
         words: "marketing managers should not see this much of a data ... it should only provide tier and zip
         and state" (the 47-column file carried revenue, tickets and the plan's marketing dollars, and went to
         Angi). Tier 1-3 first, then 4 (don't target) and 0 (not rated); within a tier by state, then zip. */
      function targetRows(N) {
        const plan = PLANS[PLAN_KEY].label + " plan";
        const rank = t => (t >= 1 && t <= 4 ? t : 5);
        const rows = areaRows(N, "Zip")
          .map(r => [String(r.a.Zip != null ? r.a.Zip : r.key).replace(/\D/g, "").padStart(5, "0"), r.st, r.tier || 0])
          .sort((x, y) => (rank(x[2]) - rank(y[2])) || String(x[1]).localeCompare(String(y[1])) || x[0].localeCompare(y[0]));
        return { plan, head: ["Zip", "State", "Tier"], rows };
      }
      function targetCsv(N) {
        const T = targetRows(N);
        const q = v => { const s = v == null ? "" : String(v); return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
        const lines = [T.head.map(q).join(",")].concat(T.rows.map(r => r.map(q).join(",")));
        const blob = new Blob(["\ufeff" + lines.join("\r\n") + "\r\n"], { type: "text/csv;charset=utf-8" });
        const a = document.createElement("a"); a.href = URL.createObjectURL(blob);
        a.download = "Target Map - " + T.plan + " - " + (mapSts().length ? mapSts().join(" ") : "all states") + " - zip codes by " + BASIS + " - " + new Date().toISOString().slice(0, 10) + ".csv";
        document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
      }
      function areaCsv(N) {
        const R = areaRows(N, "Zip").filter(tierOk);
        const cols = ["Level", "State", "County", "City", "Zip", "Name", "Tier", "Tier Source", "Tier Reason", "Leads 12m", "Booked 12m",
                      "Jobs 12m", "Booking Rate", "Avg Ticket", "Miles To Base", "Nearest Base", "Foremen Within 60mi", "Data Score",
                      "Market Score", "Population", "Movers Per Year", "Median Income", "Home Value", "Owner Share Pct"];
        const q = v => { const s = v == null ? "" : String(v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
        const lines = [cols.concat(["Tier Name", "Plan Jobs", "Plan Marketing"]).join(",")].concat(R.map(r =>
          cols.map(c => q(r.a[c])).concat([q(TIER_NAME[r.tier]), q(r.planJobs != null ? Math.round(r.planJobs * 10) / 10 : ""),
                                          q(r.budget != null ? Math.round(r.budget) : "")]).join(",")));
        const blob = new Blob([lines.join("\n")], { type: "text/csv" });
        const a = document.createElement("a"); a.href = URL.createObjectURL(blob);
        a.download = "seasonal-plan-zips" + (mapSts().length ? "-" + mapSts().join("-") : "") + "-" + PLANS[PLAN_KEY].label +
          (inputs.listTiers.length ? "-tier-" + inputs.listTiers.join("-") : "") + ".csv";
        document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
      }

      /* TARGET ZIPS, ONE CLICK (his ask 2026-10-07: "marketing wants to start promotions on VA -- select
         VA for our MAX or MID plan and just download the 1-2 zip codes and implement them"): the
         market's Tier 1 and 2 zips as the page tiers them right now -- so a plan's new base counts --
         best first, one per line */
      function zipTargets(btn) {
        const N = FC.year ? nextCalc() : null, st = mapSts().join(" + ");
        const R = areaRows(N, "Zip").filter(r => r.tier === 1 || r.tier === 2)
          .sort((x, y) => (x.tier - y.tier) || (num(y.a["Market Score"]) - num(x.a["Market Score"])) || (y.leads - x.leads));
        if (!R.length) { const t = btn.textContent; btn.textContent = "No Tier 1–2 zips " + (st ? "in " + st : "") + " under this plan";
          setTimeout(() => { btn.textContent = t; }, 3500); return; }
        const zips = R.map(r => String(r.a.Zip || r.key).replace(/\D/g, "").padStart(5, "0"));
        const blob = new Blob([zips.join("\r\n") + "\r\n"], { type: "text/plain;charset=utf-8" });
        const a = document.createElement("a"); a.href = URL.createObjectURL(blob);
        a.download = "target zips - " + (st || "all states") + " - " + PLANS[PLAN_KEY].label + " plan" +
          " - " + R.filter(r => r.tier === 1).length + " T1 + " + R.filter(r => r.tier === 2).length + " T2.txt";
        document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
      }

      /* EVERYTHING THAT EXPLAINS, IN ONE PLACE, SHUT */
      function tierHowText() {
        return "His Power BI's four grades: <b>1 Core, 2 Good, 3 Normal, 4 Don't target</b>. " +
            "An area with enough leads to measure (a county 30, a city 20, a zip 15, over the last 12 months) is scored on " +
            "distance to a base, booking rate, average ticket and cubic feet. Tier 1 more than 50 miles from a base drops to Tier 2. " +
            "An area with too few leads is rated on its <b>market</b> instead, standing in for last year's hand survey: " +
            "median income, home value and home ownership against the other areas; anything over 50 miles from a base is Tier 4.";
      }
      function howHtml() {
        const R = countyRowsFor();
        const unc = R.filter(r => r.uncovered);
        const B = basesFor();
        const rt = t => NB_RATE[t] ? r1(NB_RATE[t].cap) + " leads per 10k movers, " + r1(100 * NB_RATE[t].jpl) + "% become jobs" : "—";
        return '<details class="ap3-how" id="apHow"><summary>How this is calculated<small>tiers, new bases, the budget split, the fleet and the Census survey</small></summary>' +
          '<div class="ap2-say" style="margin:10px 0">' + "<b>The tier.</b> " + tierHowText() + "</div>" +
          '<div class="ap2-say" style="margin:0 0 10px"><b>A new base</b> brings the counties within 50 miles of it into reach and re-scores their distance. ' +
            "What they are expected to send is what counties of the same tier ALREADY within reach of a base send us today " +
            "(Tier 1 " + rt(1) + "; Tier 2 " + rt(2) + "; Tier 3 " + rt(3) + "; Tier 4 " + rt(4) + "; Delaware left out, Tuji inflates it). " +
            "That took years; Season " + esc(String(FC.year || "")) + " counts <b>half</b>. Those jobs are added to the plan, so crew, sales and marketing follow. " +
            "Its crew = the jobs it adds at the rate the existing bases run, at least one, and can be changed on its card; existing bases keep their plan. Parking $800 a month.</div>" +
          '<div class="ap2-say" style="margin:0 0 10px"><b>The money and the jobs per area.</b> Each state\'s planned marketing and jobs, ' +
            "split by the area's share of the state's leads and jobs over the last 12 months. No ad dollar carries geography, so this is a " +
            "planned share, never measured spend. <b>The flags</b> are the bases: solid for the " + fmtN(B.have.length) + " we have, dashed for a possible new one. " +
            (unc.length ? fmtN(unc.length) + " counties with jobs have no foreman within 60 miles. " : "") + "</div>" +
          '<div id="apChips">' + fleetChips() + "</div>" +
          headlineStrip(R) +
          budgetByBand(R) +
          '<div class="ap3-howcard"><div class="ap2-h3">The Census survey</div>' +
            '<div class="ap2-note" style="margin:0 0 8px">How many people move there at all — and how many of them we reach.</div>' +
            '<div id="apSurvey">' + surveyHtml() + "</div></div>" +
          "</details>";
      }

      /* LEAD ROUTES (2026-11-10, Giga, tracker ZTZ-48): which way our leads move -- pickup state to
         delivery state, leads created in the trailing twelve months (mart_lead_route) -- so a route with a
         decent share can get its own campaign. The market switch narrows it to routes that start or end
         in that state; "Between states" (the default) hides the moves that stay inside one state. */
      const RT = { cross: true };
      const ROUTES = (Array.isArray(routeRows) ? routeRows : []).map(r => ({ from: r["Pickup State"] || "Unknown",
        to: r["Delivery State"] || "Unknown", leads: num(r["Leads 12m"]), booked: num(r["Booked 12m"]), ld: num(r["Long Distance Leads 12m"]) }));
      function routesHtml() {
        if (!LOCK) return "";
        if (!ROUTES.length) return '<div class="ap2-note">The lead routes (mart_lead_route) build with the next hourly refresh.</div>';
        const sts = mapSts(), st = mktLabel(), agg = {}, touch = a => !sts.length || stIn(a.from) || stIn(a.to);
        ROUTES.forEach(r => { const a = agg[r.from + ">" + r.to] = agg[r.from + ">" + r.to] || { from: r.from, to: r.to, leads: 0, booked: 0, ld: 0 };
          a.leads += r.leads; a.booked += r.booked; a.ld += r.ld; });
        const all = Object.values(agg), known = a => a.from !== "Unknown" && a.to !== "Unknown";
        const mine = all.filter(a => known(a) && touch(a));
        const base = mine.reduce((t, a) => t + a.leads, 0);
        const unknown = all.filter(a => !known(a) && touch(a)).reduce((t, a) => t + a.leads, 0);
        const list = mine.filter(a => !RT.cross || a.from !== a.to).sort((x, y) => y.leads - x.leads);
        const rows = list.slice(0, 30).map(a => "<tr><td><b>" + esc(a.from) + " → " + esc(a.to) + "</b>" +
            (a.from === a.to ? ' <span class="ap3-rtin">in-state</span>' : "") + "</td>" +
          '<td class="num">' + fmtN(a.leads) + '</td><td class="num">' + pct(base ? a.leads / base : null) + '</td><td class="num">' + fmtN(a.booked) +
          '</td><td class="num">' + pct(a.leads ? a.booked / a.leads : null) + '</td><td class="num">' + pct(a.leads ? a.ld / a.leads : null) + "</td></tr>").join("");
        return '<div class="ap3-routes"><div class="lh"><b>Lead routes</b><span>pickup state → delivery state · leads created in the last 12 months · ' +
            (sts.length ? "routes that start or end in " + esc(st) : "whole market") + "</span>" +
          '<div class="rs-seg ap2-seg-s"><button type="button" data-rtcross="1" class="' + (RT.cross ? "on" : "") + '">Between states</button>' +
            '<button type="button" data-rtcross="0" class="' + (RT.cross ? "" : "on") + '">All routes</button></div></div>' +
          '<div class="rs-tablewrap"><table class="rs-table"><thead><tr><th>Route</th><th class="num">Leads</th>' +
            '<th class="num" title="the route\'s leads ÷ every lead with a known pickup and delivery state in this view">Share</th>' +
            '<th class="num">Booked</th><th class="num">Booking rate</th><th class="num" title="leads quoted as Long Distance">Long distance</th></tr></thead><tbody>' +
            (rows || '<tr><td colspan="6">No route in this view.</td></tr>') + "</tbody></table></div>" +
          '<div class="ap2-note">Share is of every lead with a known pickup and delivery state' + (sts.length ? " that starts or ends in " + esc(st) : "") +
            " (" + fmtN(base) + " leads)" + (list.length > 30 ? "; the 30 biggest routes of " + fmtN(list.length) : "") + ". " + fmtN(unknown) +
            " more have no pickup or delivery state (labor help, storage, a blank address) and are left out.</div></div>";
      }
      function wireRoutes() {
        host.querySelectorAll("#apRoutes [data-rtcross]").forEach(b => { b.onclick = () => {
          const v = b.dataset.rtcross === "1"; if (RT.cross === v) return; RT.cross = v;
          const el = host.querySelector("#apRoutes"); if (el) el.innerHTML = routesHtml();
          wireRoutes(); }; });
      }

      function mapHtml() {
        if (!COUNTY.length && !AREA.length) return '<div class="panel">The county marts (mart_area_county, mart_area_tier) are not ' +
          'built yet — run <b>sources=mart_area_county</b> and reload.</div>';
        const N = FC.year ? nextCalc() : null;
        const N0 = FC.year && (nbAny() || scAny()) ? nextCalc({ nb: "none", mult: {} }) : null;
        /* MAP FIRST (his pick 2026-10-07, after the live critique: the map began 2,836px down, under
           the tiles, three steppers that repeated them, the plan table and the new-bases panel). Now:
           the plan switch, five tiles carrying the levers, the toolbar and the map -- then the working,
           each part a section that opens on demand (the plan table open). */
        const msec = (id, title, body, open) => '<details class="ap4-sec ap4-msec"' + (open ? " open" : "") + ' id="' + id + '"><summary><b>' + title + "</b></summary>" +
          '<div class="ap4-secb">' + body + "</div></details>";
        return '<div id="apPlanBar">' + planBarHtml() + "</div>" +
          '<div id="apKpis">' + planStripHtml(N, N0) + "</div>" +
          '<div id="apMapBar">' + mapBarHtml() + "</div>" +
          '<div id="apMapKeyWrap">' + mapKeyHtml(N) + "</div>" +
          '<div class="ap3-mapgrid"><div id="apMapBox" class="ap2-mapbox"></div>' +
            '<div id="apAreaList" class="ap3-side">' + sideHtml(N) + "</div></div>" +
          (LOCK ? '<div id="apRoutes">' + routesHtml() + "</div>" : "") +
          msec("apMsPlan", "Plan by base — foremen, trucks and storage", '<div id="apScn">' + scHtml(N, N0) + "</div>", true) +
          msec("apMsTodo", "What to do next", '<div id="apTodos">' + todoHtml(N) + "</div>") +
          howHtml();
      }

      /* ONE REPAINT FOR THE TAB. Market, level, colour and the base toggles only restyle or swap map
         LAYERS -- the Leaflet map is built once, so pan, zoom and a pinned ring survive every click. */
      function repaintMapTab(opts) {
        const N = FC.year ? nextCalc() : null;
        const N0 = FC.year && (nbAny() || scAny()) ? nextCalc({ nb: "none", mult: {} }) : null;
        const put = (id, html) => { const el = host.querySelector(id); if (el) el.innerHTML = html; };
        put("#apPlanBar", planBarHtml());
        put("#apKpis", planStripHtml(N, N0));
        put("#apScn", scHtml(N, N0));
        if (!opts || opts.bases !== false) put("#apNewBases", nbHtml(N));
        put("#apTodos", todoHtml(N));
        put("#apMapBar", mapBarHtml());
        put("#apMapKeyWrap", mapKeyHtml(N));
        put("#apAreaList", sideHtml(N));
        put("#apRoutes", routesHtml());
        wireMapColor();
        const bx = host.querySelector("#apMapBox"); if (bx && bx._flags) bx._flags();
      }
      /* kept for callers from the earlier pass */
      function repaintMapChrome() { repaintMapTab(); }
      function nbRepaint() {
        nbApplyAreas();
        repaintPlan();                 // re-solves the What-if, repaints every tab and the Map tab
        const box = host.querySelector("#apMapBox"); if (box && box._restyle) box._restyle();
      }
      function wireNewBases() { wireMapColor(); }
      /* the market, set from its toggles or from the search: in SERVICE_AREAS order, all nine ticked = the whole market */
      function setMarket(next) {
        next = SERVICE_AREAS.filter(x => next.indexOf(x) >= 0);
        if (next.length === SERVICE_AREAS.length) next = [];
        if (next.join() === inputs.mapSts.join()) return false;
        inputs.mapSts = next; SIDE = null; save();
        repaintMapTab({ bases: false });
        const box = host.querySelector("#apMapBox"); if (box && box._applyLevel) box._applyLevel(true);
        return true;
      }
      function wireMapColor() {
        const box = host.querySelector("#apMapBox");
        host.querySelectorAll("#apMapBar [data-basis]").forEach(b => { b.onclick = () => {
          if (b.dataset.basis === BASIS) return;
          save();
          try { const t = JSON.parse(localStorage.getItem(TM_KEY) || "{}") || {}; t.basis = b.dataset.basis; localStorage.setItem(TM_KEY, JSON.stringify(t)); } catch (e) {}
          AREA_PLAN_PAGE.render(host, Object.assign({}, LOCK, { basis: b.dataset.basis }));
        }; });
        wireRoutes();
        /* a state toggles in and out of the market; "Whole market" clears the pick */
        host.querySelectorAll("#apMapBar [data-mapst]").forEach(b => { b.onclick = () => {
          const k = b.dataset.mapst, cur = inputs.mapSts;
          setMarket(!k ? [] : cur.indexOf(k) >= 0 ? cur.filter(x => x !== k) : cur.concat([k]));
        }; });
        /* the tiers: the list's buttons and the key's swatches are one pick; the map fades the rest */
        host.querySelectorAll(":is(#apAreaList,#apMapKeyWrap) [data-listtier]").forEach(b => { b.onclick = () => {
          const t = +b.dataset.listtier, cur = inputs.listTiers;
          inputs.listTiers = !t ? [] : cur.indexOf(t) >= 0 ? cur.filter(x => x !== t) : cur.concat([t]).sort();
          save();
          const kw = host.querySelector("#apMapKeyWrap"); if (kw) kw.innerHTML = mapKeyHtml(FC.year ? nextCalc() : null);
          if (box && box._restyle) box._restyle();
          showSide(null); }; });
        host.querySelectorAll("#apAreaList [data-area]").forEach(b => { b.onclick = () => {
          const key = b.dataset.area;
          showSide({ kind: "area", level: "Zip", key });
          if (box && box._focusArea) box._focusArea(key);
        }; });
        host.querySelectorAll("#apAreaList [data-sideback]").forEach(b => { b.onclick = () => showSide(null); });
        const csv = host.querySelector("#apAreaCsv"); if (csv) csv.onclick = () => areaCsv(FC.year ? nextCalc() : null);
        const tdl = host.querySelector("#apTmDl"); if (tdl) tdl.onclick = () => targetCsv(FC.year ? nextCalc() : null);
        const pm = host.querySelector("#apPrintMap"); if (pm) pm.onclick = printMap;
        const zd = host.querySelector("#apZipDl"); if (zd) zd.onclick = () => zipTargets(zd);
        host.querySelectorAll("[data-dlmap]").forEach(b => { b.onclick = printMap; });
        const fi = host.querySelector("#apFind"), fr = host.querySelector("#apFindRes");
        if (fi && fr) {
          const TC = tierColors();
          const kind = a => a.Level === "Zip" ? "zip · " + a.State : a.Level === "City" ? "town · " + (a.County || "") + " County" : "county · " + a.State;
          const go = a => { fr.style.display = "none"; FINDQ = a.Level === "Zip" ? a.Name : a.Name + ", " + a.State;
            /* a place outside the picked market brings its state in, then lights up once its zips are drawn */
            if (box) box._pendingHl = a;
            if (!stIn(a.State)) setMarket(inputs.mapSts.concat([a.State]));
            /* zip codes only: a zip opens its sheet; a town or a county is outlined over its zips, the list stays */
            showSide(a.Level === "Zip" ? { kind: "area", level: "Zip", key: a["Area Key"] } : null);
            const f2 = host.querySelector("#apFind"); if (f2) f2.value = FINDQ;
            if (box && box._highlight && box._zipReady && box._zipReady()) { box._pendingHl = null; box._highlight(a); } };
          const list = () => { FINDQ = fi.value;
            const hits = findAreas(fi.value); fr._hits = hits;
            if (!fi.value.trim()) { if (box && box._highlight) box._highlight(null); }
            fr.innerHTML = hits.length ? hits.map((a, i) => '<button type="button" data-find="' + i + '"><i class="tchip t' + num(a.Tier) + '" style="background:' +
                (TC["t" + num(a.Tier)] || "var(--faint)") + '">' + (num(a.Tier) >= 1 ? "T" + num(a.Tier) : "–") + "</i><span>" + esc(a.Name) +
                (a.Level === "Zip" ? "" : ", " + esc(a.State)) + "</span><small>" + esc(kind(a)) + "</small></button>").join("")
              : fi.value.trim().length >= 2 ? '<div class="none">Nothing by that name in our ' + N_STATES + " states.</div>" : "";
            fr.style.display = fr.innerHTML ? "" : "none";
            fr.querySelectorAll("[data-find]").forEach(b => { b.onmousedown = e => { e.preventDefault(); go(hits[+b.dataset.find]); }; }); };
          fi.oninput = list;
          fi.onfocus = () => { if (fi.value.trim().length >= 2) list(); };
          fi.onblur = () => setTimeout(() => { fr.style.display = "none"; }, 150);
          fi.onkeydown = e => { if (e.key === "Enter" && fr._hits && fr._hits.length) { e.preventDefault(); go(fr._hits[0]); fi.blur(); }
            else if (e.key === "Escape") { fr.style.display = "none"; } };
        }
        host.querySelectorAll("#apScn [data-grptg]").forEach(b => { b.onclick = () => {
          const d = host.querySelector('#apScn [data-grpd="' + b.dataset.grptg + '"]'); if (!d) return;
          d.hidden = !d.hidden; b.setAttribute("aria-expanded", String(!d.hidden)); b.classList.toggle("on", !d.hidden); }; });
        /* a crew changed in the MAX table stays MAX: the plan is edited, never switched off */
        host.querySelectorAll("#apScn [data-plansite]").forEach(b => { b.onclick = () => {
          if (!PLAN) return;
          const [gi, si] = b.dataset.plansite.split(":").map(Number), x = PLAN.groups[gi].sites[si];
          x.fm = Math.max(0, x.fm + (+b.dataset.d)); PLAN_EDITED = true;
          planApply(); nbRepaint();
        }; });
        host.querySelectorAll("#apScn [data-fk]").forEach(inp => { inp.onchange = () => {
          inputs[inp.dataset.fk] = inp.value === "" ? null : +inp.value; save(); repaintPlan();
          const mb = host.querySelector("#apMapBox"); if (mb && mb._flags) mb._flags(); }; });
        host.querySelectorAll("#apScn [data-store]").forEach(b => { b.onclick = () => {
          const key = b.dataset.store; if (!key) return;
          const cur = NB_CANDS.some(c => c.label === key) ? newStore(key, nextCalc(), (planSite(key) || {}).fm).store : storeLabel({ base: key });
          inputs.storeSet = Object.assign({}, inputs.storeSet || {}, { [key]: cur === "PS" ? "P" : "PS" });
          save(); repaintPlan(); const mb = host.querySelector("#apMapBox");
          if (mb && mb._flags) mb._flags(); if (mb && mb._nbRings) mb._nbRings();
        }; });
        host.querySelectorAll("#apScn [data-tro]").forEach(b => { b.onclick = () => {
          const key = b.dataset.tro, N = nextCalc();
          const o = N.pools.find(q => q.pk === key) || (N.nb || []).find(x => x.label === key);
          if (o) { TR_OWN[key] = Math.max(0, (o.owned || 0) + (+b.dataset.d)); PLAN_EDITED = true; repaintPlan(); }
        }; });
        /* back to the MAX plan as written -- never to the forecast or today's bases */
        const scr = host.querySelector("[data-screset]");
        if (scr) scr.onclick = () => { SC.kind = null; SC.pool = null; SC.target = null; SC.targets = null;
          [NB_ON, NB_FM, TR_OWN].forEach(o => Object.keys(o).forEach(k => delete o[k]));
          planEnd(); planCandsClear(); nbPickClear(); SIDE = null;
          planMax(); nbRepaint(); };
      }

      /* ONLY THE MAP, ON ONE SHEET (his ask 2026-09-30: "i want only MAP to be printed - without list
         of zip codes on the right panel - just total numbers / chips on top + the map fully visible
         on Zip Code Level"). A Leaflet map cannot be cloned into the kit's print document -- a copied
         canvas is blank -- so the LIVE tiles, legend and map are moved into a page-sized root that
         is the only thing on the body, printed, and moved back where they were. The map is put on
         zip codes first, whatever it was showing, and re-framed to the sheet. */
      function printMap() {
        const box = host.querySelector("#apMapBox");
        if (!box || !box._map || document.getElementById("apPrintRoot")) return;
        if (box._highlight) box._highlight(null);
        const N = FC.year ? nextCalc() : null;
        const root = document.createElement("div"); root.id = "apPrintRoot"; root.className = "ap2-pane";
        root.innerHTML = '<div class="ap3-print-h"><b>Seasonal Planning — Season ' + esc(String(FC.year || "")) + "</b><span>" +
          esc(PLANS[PLAN_KEY].label + " plan" + (PLAN_EDITED ? ", changed" : "") + " (± vs today)" + " · " + mktLabel() + " · zip codes · tiers" +
              (N ? " · " + fmtN(N.tot.peak) + " foremen" : "") + " · " + new Date().toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" })) + "</span></div>";
        /* THE SHEET'S TILES ARE ITS OWN (his design review of the first print, 2026-09-30: "margins on
           top, wrap texts to be similar"). The screen tiles wrap each line where it happens to fall,
           so on paper the six came out three to five lines tall. The sheet reads the same numbers off
           the screen tiles and sets every tile the same four lines: value, label, one short note, and
           "2026" with its change -- none of them allowed to wrap. */
        const tmp = document.createElement("div");
        tmp.innerHTML = planStripHtml(N, FC.year && (nbAny() || scAny()) ? nextCalc({ nb: "none", mult: {} }) : null);
        /* a dollar change beside a dollar total is said short (+$61k), or it pushes the total off the tile */
        const shortDelta = t => { const m1 = String(t).match(/^([−+-])\$([\d,]+)$/); if (!m1) return t;
          const v = +m1[2].replace(/,/g, "");
          return m1[1] + "$" + (v >= 1e6 ? (v / 1e6).toFixed(2).replace(/0$/, "") + "M" : v >= 1e3 ? Math.round(v / 1e3) + "k" : String(v)); };
        const firstNum = t => { const m0 = String(t || "").match(/[−+-]?\$?[\d,.]+/); return m0 ? m0[0] : ""; };
        const tiles = [...tmp.querySelectorAll(".ap3-kpi")].map((k, i) => {
          const val = (k.querySelector(":scope > b") || {}).textContent || "";
          const lab = (k.querySelector(":scope > span") || {}).textContent || "";
          const sub = (k.querySelector(":scope > small") || {}).textContent || "";
          const was = k.querySelector(".was"), d = k.querySelector("em.d");
          const wNum = was ? firstNum((was.querySelector("b") || {}).textContent) : "", wPc = was ? ((was.querySelector("i") || {}).textContent || "") : "";
          const up = was && was.querySelector("i") && !was.querySelector("i").classList.contains("dn");
          const note = i === 0 ? (PLAN ? PLAN.label + " plan" : "whole market") : i === 1 ? sub.replace(/\s+/g, " ").trim()
                     : i === 2 ? sub.replace(/^.*·\s*/, "") : i === 3 ? sub.split("·")[0].trim() : sub.replace(/\s+/g, " ").trim();
          /* the change against the forecast rides beside the value, so the note line never has to carry it */
          return '<div class="ap3-ptile"><b>' + esc(val) + (d ? '<em class="' + (/^[−-]/.test(d.textContent) ? "dn" : "") + '">' + esc(shortDelta(d.textContent.replace(" vs today", ""))) + "</em>" : "") +
            "</b><span>" + esc(lab) + "</span><small>" + esc(note) + "</small>" +
            (wNum ? '<i>' + esc(String((FC.year || 0) - 1)) + " " + esc(wNum) + (wPc ? ' <u class="' + (up ? "up" : "dn") + '">' + esc(wPc) + "</u>" : "") + "</i>" : "<i>&nbsp;</i>") + "</div>"; });
        const tilesEl = document.createElement("div"); tilesEl.className = "ap3-ptiles"; tilesEl.innerHTML = tiles.join("");
        root.appendChild(tilesEl);
        const marks = ["#apMapKeyWrap", "#apMapBox"].map(sel => { const el = host.querySelector(sel); if (!el) return null;
          const ph = document.createComment("ap-print"); el.parentNode.insertBefore(ph, el); root.appendChild(el); return [ph, el]; }).filter(Boolean);
        const pg = document.createElement("style"); pg.textContent = "@page{size:A4 landscape;margin:11mm 10mm 9mm}"; document.head.appendChild(pg);
        document.body.appendChild(root); document.body.classList.add("ap3-printing");
        const m = box._map;
        /* "THE MAP FULLY VISIBLE": the sheet is wider and shorter than the screen's box, and the
           screen's frame cut Maryland and Boston off it. Paper is framed on the ground the plan
           works -- every county within 50 miles of a base or of a base switched on, and every
           flag -- or on the whole state when one is picked. */
        /* whole zoom levels waste the sheet (the plan's ground came out a third of the width at
           level 6 and cut off at 7), so the frame is fitted to a tenth of a level while it prints */
        const snap0 = m.options.zoomSnap; m.options.zoomSnap = 0.1;
        const frame = () => { m.invalidateSize(false);
          const st = mapSts().length, pts = [];
          AREA.forEach(a => { if (a.Level !== "County" || !num(a.Latitude)) return;
            /* a county with NO distance on file read as 0 miles and pulled all of western PA into the
               frame (live print, 2026-10-07): only a measured distance counts */
            const mi = a["Miles To Base"];
            if (st ? stIn(a.State) : (SERVICE_AREAS.includes(a.State) && mi != null && mi !== "" && num(mi) <= 50)) pts.push([num(a.Latitude), num(a.Longitude)]); });
          if (!st) { NB_CANDS.forEach(c => { if (NB_ON[c.label]) pts.push([c.la, c.lo]); });
            if (PLAN) PLAN.groups.forEach(g => g.sites.forEach(x => { if (x.la) pts.push([x.la, x.lo]); })); }
          /* a label runs right of its base, so the frame leaves room on the right for it */
          if (pts.length > 1) m.fitBounds(L.latLngBounds(pts), { paddingTopLeft: [30, 30], paddingBottomRight: [210, 30], animate: false }); else fitMap(); };
        frame();
        let ended = false;
        const done = () => { if (ended) return; ended = true;
          window.removeEventListener("afterprint", done);
          marks.forEach(([ph, el]) => { ph.parentNode.insertBefore(el, ph); ph.remove(); });
          root.remove(); pg.remove(); document.body.classList.remove("ap3-printing");
          m.options.zoomSnap = snap0;
          setTimeout(fitMap, 40); };
        let n = 0;
        const go = () => {
          if (box._zipReady && !box._zipReady() && n++ < 40) return setTimeout(go, 400);
          frame();
          setTimeout(() => { window.addEventListener("afterprint", done); try { window.print(); } catch (e) { done(); } }, 1800);   // the tiles of the new frame
        };
        go();
      }

      /* Size and frame the map against the container it actually has. Safe to call at any time:
         it does nothing until the box has been laid out, so the first real call is the pane show. */
      function fitMap() {
        const box = host.querySelector("#apMapBox");
        if (!box || !box._map || !box.clientWidth || !box.clientHeight) return;
        const m = box._map;
        m.invalidateSize();
        /* PICKED STATES ARE FRAMED ON THEIR OWN ZIPS (ZTZ-161, "framing on the picked states") */
        if (mapSts().length && box._mktBounds) { const mb = box._mktBounds();
          if (mb && mb.isValid()) { m.fitBounds(mb, { padding: [14, 14], animate: false }); return; } }
        if (!(box._fit && box._fit.length)) return;
        /* WHOLE ZOOM LEVELS COST HALF THE PICTURE. fitBounds at zoomSnap 1 rounds DOWN to the
           level that certainly fits, which put Cleveland and West Virginia on a map about New
           Jersey. The frame is therefore fitted to the ground that matters -- the counties big
           enough to be rated and every flag -- with a small pad, and then the map is allowed one
           step in if that step still holds the bases and the decided picks. */
        m.fitBounds(box._fit, { padding: [10, 10], animate: false });
        if (box._core && box._core.length) {
          const cb = L.latLngBounds(box._core);
          const z = Math.min(m.getBoundsZoom(cb, false), m.getZoom() + 1);
          if (z > m.getZoom()) { m.fitBounds(cb, { padding: [34, 34], maxZoom: z, animate: false }); }
        }
        /* NO CAGE (his call 2026-09-22: "i dont like this MAP restriction kind of thing - it
           confuses user"). A map that refuses to move is a map the reader thinks is broken. The
           OPENING frame is still chosen -- it lands on the ground the page argues about -- but
           after that it pans and zooms anywhere, and the reset control brings it home. */
      }

      function wireMap() {
        const box = host.querySelector("#apMapBox"); if (!box || box._ap) return;
        box._ap = 1;
        ensureLeaflet(() => ensureGeo(() => {
          // CLAIM THE BOX BEFORE ANY AWAITABLE WORK. `box._map` is only assigned at the end
          // of this callback, so testing it lets a racing second callback straight through and
          // the map ends up with two identical 327-shape layers, every fill at double opacity.
          if (box._built) return;
          box._built = 1;
          const R = countyRowsFor(); if (!R.length) return;
          const B = basesFor();                 // declared here: the opening frame uses it too
          /* ZOOM SNAPS TO WHOLE LEVELS (2026-09-22). At zoomSnap 0.25 the map settles between two
             tile levels, so Leaflet scales one level's tiles and keeps the level below showing
             through wherever the top one has not covered -- which drew a crisp rectangle of slightly
             different grey across the Atlantic on every render. Both geojson files were checked and
             are clean; it was never vector geometry. Whole levels cost nothing here and the seam goes. */
          const m = L.map(box, { scrollWheelZoom: true, zoomSnap: 1, zoomDelta: 1,
                                 wheelPxPerZoomLevel: 110, zoomControl: true,
                                 attributionControl: false });
          m.setView([40.3, -75.6], 7);          // must precede any layer: polygons project on add
          /* FULL SCREEN + MOVE ONLY (his ask 2026-10-07: "full screen map ... only moving without
             hover doing anything, its kinda hard to observe"). Hover is OFF by default and the choice
             is remembered in this browser; a real mouse-over is ignored, the search's own highlight
             is not (it fires mouseover with no originalEvent). */
          const grid = box.closest(".ap3-mapgrid");
          /* THE TARGET MAP HOVERS BY DEFAULT (ZTZ-161): it has no side sheet, so a quiet map there showed nothing at all
             until clicked. It keeps its own remembered choice; Seasonal Planning keeps his "off". */
          const HV_KEY = LOCK ? "ap_tm_hover" : "ap_map_hover";
          let quiet = !LOCK; try { const v = localStorage.getItem(HV_KEY); if (v) quiet = v !== "on"; } catch (e) { /* storage blocked: keep the default */ }
          box.classList.toggle("ap-quiet", quiet);
          const hush = e => quiet && !!(e && e.originalEvent);
          const applyLbl = () => { const on = mapLbl(); box.classList.toggle("ap-nopl", !on.pl); if (box._zipLabels) box._zipLabels(); };
          applyLbl();
          const MapCtl = L.Control.extend({ options: { position: "topright" }, onAdd() {
            const d = L.DomUtil.create("div", "leaflet-bar ap3-mapctl");
            /* the Target Map's bases carry their names only, so its labels are the map's own two */
            const LBL_ITEMS = (LOCK ? [] : [["n", "Base name"], ["f", "Foremen"], ["t", "Trucks"], ["st", "Storage"], ["nw", "New chip"], null])
              .concat([["pl", "Place names"], ["zl", "Zip codes, close up"]]);
            const on0 = mapLbl();
            d.innerHTML = '<button type="button" data-mc="fs"></button><button type="button" data-mc="hv"></button>' +
              '<button type="button" data-mc="lb" title="Pick what the labels on the map show">Labels ▾</button>' +
              '<div class="ap3-lblp">' + LBL_ITEMS.map(x => x ? '<label><input type="checkbox" data-lbl="' + x[0] + '"' + (on0[x[0]] ? " checked" : "") + ">" + x[1] + "</label>" : "<hr>").join("") + "</div>";
            d.querySelector('[data-mc="lb"]').onclick = () => d.classList.toggle("open");
            d.querySelectorAll("[data-lbl]").forEach(cb => { cb.onchange = () => {
              inputs.mapLabels = Object.assign(mapLbl(), { [cb.dataset.lbl]: cb.checked ? 1 : 0 }); save();
              applyLbl(); if (box._flags) box._flags(); if (box._nbRings) box._nbRings(); }; });
            L.DomEvent.disableClickPropagation(d); L.DomEvent.disableScrollPropagation(d);
            const fs = d.querySelector('[data-mc="fs"]'), hv = d.querySelector('[data-mc="hv"]');
            const paint = () => { const on = !!(grid && grid.classList.contains("ap3-fs"));
              fs.textContent = on ? "✕ Exit full screen" : "⛶ Full screen"; fs.title = on ? "Back to the page (Esc)" : "The map and its side panel fill the window";
              hv.textContent = quiet ? "Hover off" : "Hover on"; hv.classList.toggle("on", !quiet);
              hv.title = quiet ? "Moving the mouse only moves the map. Click an area or base for its details. Click here to show details on hover again."
                               : "Details show on hover. Click here to just move the map."; };
            /* THE BROWSER'S OWN FULL SCREEN (2026-10-07, live bug: "full screen is also not working").
               The CSS overlay was position:fixed, and the portal's #content keeps the transform of its
               entrance animation (rsfade, fill-mode both) -- which makes #content, not the window, the
               box a fixed element fills: the map landed 2,000px above the screen. requestFullscreen puts
               the grid in the top layer, which no ancestor can contain. The class stays for the sizing
               rules; a browser without the API falls back to the overlay. */
            /* TWO LAYERS, so it works whether or not the browser grants real full screen (an embedded
               view can refuse it silently): the overlay fills the window -- with #content's leftover
               animation transform switched off while it is up, so "fixed" means the window again --
               and requestFullscreen is asked for on top. Esc, the button, or leaving browser full
               screen all close both. */
            const setFs = on => { if (!grid) return;
              const c = grid.closest(".rs-content");
              if (c) c.classList.toggle("ap-fsfix", on);
              grid.classList.toggle("ap3-fs", on); document.documentElement.classList.toggle("ap3-fs-on", on);
              if (on && grid.requestFullscreen && document.fullscreenElement !== grid) grid.requestFullscreen().catch(() => {});
              if (!on && document.fullscreenElement) document.exitFullscreen().catch(() => {});
              paint(); setTimeout(() => { m.invalidateSize(); if (box._declutter) box._declutter(); }, 80); };
            /* the browser's own full screen ended (Esc, F11): close the overlay too */
            const fsSync = () => { if (grid && !document.fullscreenElement && grid.classList.contains("ap3-fs")) setFs(false);
              else setTimeout(() => { m.invalidateSize(); if (box._declutter) box._declutter(); }, 80); };
            if (grid) { grid._fsOff = () => setFs(false); grid._fsSync = fsSync; }
            fs.onclick = () => setFs(!(grid && grid.classList.contains("ap3-fs")));
            hv.onclick = () => { quiet = !quiet; box.classList.toggle("ap-quiet", quiet);
              try { localStorage.setItem(HV_KEY, quiet ? "off" : "on"); } catch (e) { /* not remembered */ }
              m.eachLayer(l => { if (l.closeTooltip) l.closeTooltip(); }); paint(); };
            paint(); return d; } });
          new MapCtl().addTo(m);
          if (!window.__apFsChg) { window.__apFsChg = 1;   // ONE listener for the life of the tab, whatever re-renders
            document.addEventListener("fullscreenchange", () => { const g = document.querySelector(".ap3-mapgrid"); if (g && g._fsSync) g._fsSync(); }); }
          if (!window.__apFsEsc) { window.__apFsEsc = 1;   // ONE listener for the life of the tab, whatever re-renders
            document.addEventListener("keydown", e => { if (e.key !== "Escape") return;
              const g = document.querySelector(".ap3-mapgrid.ap3-fs"); if (g && g._fsOff) g._fsOff(); }); }
          /* CARTO NOW KEYS EVERY BASEMAP (2026-09-20) — voyager, light_all and dark_all all come
             back stamped "API KEY REQUIRED" across the tile. OpenStreetMap's own tiles need no key.
             They are busier than a data map wants, so the layer is dimmed and, in the dark theme,
             inverted: the ground goes quiet and the circles carry the meaning.
             cleanup.js and ld-planning.js were moved off voyager the same day. */
          /* A BASEMAP MADE FOR DATA (his call 2026-09-22: "i want a better map visual itself").
             OpenStreetMap's own tiles are a NAVIGATION map -- every road, every label, full colour --
             and dimming them with a CSS filter only makes a busy map grey and busy. Esri's Light Gray
             Canvas is built for this job: pale land, quiet water, no road clutter, and the place
             names on a SEPARATE layer so they can ride ON TOP of the county fills instead of being
             buried under them. No key, no quota. Dark Gray Canvas is its twin for the dark theme, so
             the map is designed in both rather than inverted into one. */
          const darkMap = baseTiles(m);      // the Tuji tab's map draws the same ground (baseTiles)
          /* the four tiers' palette (tierColors), plus the two old names the rings and the
             no-crew outline still use: push = Tier 1's green, fix = Tier 4's red */
          const TC4 = tierColors();
          const col = Object.assign({}, TC4, { push: TC4.t1, hold: TC4.t3, fix: TC4.t4 });
          const MID = "·", EM = "—";   // the tooltips read as sentences; these are their punctuation
          /* the legend's hatch, as an SVG pattern inside Leaflet's own overlay <svg> */
          const HATCH = "ap2Hatch" + (darkMap ? "D" : "L");
          function ensureHatch() {
            const svg = m.getPane("overlayPane") && m.getPane("overlayPane").querySelector("svg");
            if (!svg || svg.querySelector("#" + HATCH)) return;
            const NS = "http://www.w3.org/2000/svg";
            const defs = document.createElementNS(NS, "defs");
            const pat = document.createElementNS(NS, "pattern");
            pat.setAttribute("id", HATCH); pat.setAttribute("width", "7"); pat.setAttribute("height", "7");
            pat.setAttribute("patternUnits", "userSpaceOnUse"); pat.setAttribute("patternTransform", "rotate(45)");
            const bg = document.createElementNS(NS, "rect");
            bg.setAttribute("width", "7"); bg.setAttribute("height", "7");
            bg.setAttribute("fill", darkMap ? "#1b2430" : "#ffffff"); bg.setAttribute("fill-opacity", ".5");
            const ln = document.createElementNS(NS, "line");
            ln.setAttribute("x1", "0"); ln.setAttribute("y1", "0"); ln.setAttribute("x2", "0"); ln.setAttribute("y2", "7");
            ln.setAttribute("stroke", col.none); ln.setAttribute("stroke-width", "2"); ln.setAttribute("stroke-opacity", ".85");
            pat.appendChild(bg); pat.appendChild(ln); defs.appendChild(pat);
            /* NEVER SENT A LEAD, BUT RATED (2026-09-29): the market grade still colours it, so the
               hatch is drawn IN the tier's colour -- "Tier 1 market, no lead yet" is the white space
               worth chasing, and it must not look like "Tier 4 market, no lead yet" */
            ["t1", "t2", "t3", "t4"].forEach(b => {
              const p2 = pat.cloneNode(true); p2.setAttribute("id", HATCH + b);
              p2.querySelector("line").setAttribute("stroke", col[b]);
              p2.querySelector("line").setAttribute("stroke-width", "2.6");
              p2.querySelector("line").setAttribute("stroke-opacity", ".95");
              defs.appendChild(p2); });
            svg.insertBefore(defs, svg.firstChild);
          }
          /* FAR IS QUIET (2026-09-29, first render): 258 of 322 counties are Tier 4 only because they
             sit over 50 miles from any base, and at full strength they turned the map into a sheet of
             red that buried the forty areas the plan is actually about. They keep Tier 4's hue, pale,
             with no hatch; full red is kept for weak ground we DO serve. */
          const fillOf = (band, never, far) => far
            ? { fillColor: col.t4, fillOpacity: .13 }
            : never && col[band] && band !== "grey" && band !== "none"
            ? { fillColor: "url(#" + HATCH + band + ")", fillOpacity: 1 }
            : band === "none" ? { fillColor: "url(#" + HATCH + ")", fillOpacity: 1 }
            : { fillColor: col[band] || col.grey, fillOpacity: band === "grey" ? .28 : band === "t2" ? .72 : .66 };
          const coCap = capAll(SERVICE_AREAS).cap;   // the eight states together, off CAP_ST (2026-09-23)
          const njCap = capOfSt("NJ");
          /* THE COUNTY SHEET (his ask 2026-09-22: "i need on tooltip to see MORE DATA - and BIGGER
             font sizes"). It was a paragraph of sentences; twelve numbers read as a paragraph are
             not read at all. Three labelled blocks now: what we DO here, who can SERVE it, and what
             the MARKET is. The headline is the market and our share of it, because that is the one
             pair the map exists to argue about. */
          const gRow = (l, v, sub) => "<i>" + l + (sub ? "<small>" + sub + "</small>" : "") + "</i><u>" + v + "</u>";
          /* THE HOVER IS A GLANCE (2026-09-29, his ask: "reduce the data on the hover and leave only
             important ones"). Name, tier and the three planning numbers; the click opens the full
             sheet in the right panel, which cannot run off the screen the way a tall tooltip did. */
          const glance = (title, band, a) => {
            if (LOCK) return '<div class="ap2-tip ap3-glance"><b>' + esc(title) + '</b><div class="t">' + TIER_LABEL[band] + "</div>" +
              '<div class="g3"><span>Leads<b>' + fmtN(num(a && a["Leads 12m"])) + "</b><small>12 mo</small></span></div>" +
              (a ? '<div class="why2">' + esc(whyShort(a)) + "</div>" : "") + "</div>";
            const P = planOfArea(FC.year ? nextCalc() : null, a);
            return '<div class="ap2-tip ap3-glance"><b>' + esc(title) + '</b><div class="t">' + TIER_LABEL[band] + "</div>" +
              '<div class="g3"><span>Leads<b>' + fmtN(num(a && a["Leads 12m"])) + "</b><small>12 mo</small></span>" +
              "<span>Jobs<b>" + (P.jobs != null && P.jobs >= 0.5 ? fmtN(P.jobs) : "—") + "</b><small>" + esc(String(FC.year || "")) + " plan</small></span>" +
              "<span>Marketing<b>" + (P.budget != null && P.budget >= 1 ? money0(P.budget) : "—") + "</b><small>plan</small></span></div>" +
              (a ? '<div class="why2">' + esc(whyShort(a)) + "</div>" : "") +
              '<div class="hint">Click for the full sheet and why it has this colour</div></div>'; };
          const tipOf = r =>
            '<div class="ap2-tip"><b>' + esc(r.county) + " " + esc(r.st) + "</b>" +
            '<div class="t">' + TIER_LABEL[r.band] +
              (r.score != null && r.area && r.area["Tier Source"] === "Our data" ? " " + MID + " score " + r1(r.score) : "") +
              " " + MID + " " + r1(r.mi) + " mi to the nearest base</div>" +
            (r.area && r.area["Tier Reason"] ? '<div class="c">' + esc(r.area["Tier Reason"]) + "</div>" : "") +
            (r.movers
              ? '<div class="big">' + fmtN(r.movers) + " move a year</div>" +
                '<div class="c"><b>' + r1(10000 * r.leads12 / (r.movers || 1)) + "</b> of every 10,000 become a lead in " + CAP_WIN +
                  "<small>the " + N_STATES + " states run " + r1(coCap) + ", New Jersey " + r1(njCap) + "</small></div>"
              : '<div class="big">' + fmtN(r.leads) + " leads this year</div>") +
            '<div class="hd">Our work here</div><div class="grid">' +
              gRow("Leads this year", fmtN(r.leads)) +
              gRow("Booked", r.leads ? r1(r.book) + "%" : EM) +
              gRow("Jobs", fmtN(r.jobs)) +
              (r.budget != null && r.budget > 0
                ? gRow("Marketing", money0(r.budget), r1(r.share * 100) + "% of the state" +
                    (r.band === "t4" ? ", and it follows leads, not the tier" : ""))
                : "") +
            "</div>" +
            '<div class="hd">Who can serve it</div><div class="grid">' +
              gRow("Foremen within 60 mi", fmtN(r.fm60), "shared with its neighbours") +
              gRow("Max jobs a day", r1(r.ceil), "if every crew in range came here") +
              gRow("Fair share", r1(r.fair), "at today's dispatch pattern") +
            "</div>" +
            (r.pop
              ? '<div class="hd">The market</div><div class="grid">' +
                  gRow("People", fmtN(r.pop)) +
                  gRow("Median income", money0(r.income)) +
                  gRow("Own their home", r1(r.own) + "%") +
                "</div>" : "") +
            (r.uncovered ? '<div class="w">No foreman is based within 60 miles of here</div>' : "") +
            "</div>";

          const byKey = {};
          R.forEach(r => { byKey[r.st + "|" + ckey(r.county)] = r; });
          const pts = [];
          if (GEO && GEO.features) {
            /* ZIP CODES ONLY, TIERS ONLY (ZTZ-161). The county fills and their three other colourings -- market
               size, our capture, the marketing circles -- left with the Show and Colour switches. The county
               shapes stay as the thin lines over the zips (cntyLines) and as the frame's fallback. */
            const layer = L.geoJSON(GEO, { interactive: false, style: { stroke: false, fill: false } });
            box._geo = layer;
            /* STATE BORDERS OVER THE FILLS (his note 2026-09-21: "the forms, layout, roads, countries").
               327 county fills with no state line run Pennsylvania into New Jersey. Their own pane,
               above the fills and under the flags, and deaf to the mouse so the county tooltips
               underneath keep working. */
            if (host._apStates) {
              const sp = m.createPane("apStates"); sp.style.zIndex = 450; sp.style.pointerEvents = "none";
              L.geoJSON(host._apStates, { pane: "apStates", interactive: false,
                style: { color: tok("--ink") || "#22303f", weight: 1.7, opacity: .62, lineJoin: "round", fill: false } }).addTo(m);
              /* Rhode Island had no label (ZTZ-161); the picked states' labels read stronger (box._stLabels) */
              const stl = box._stLbl = {};
              [["NJ", 40.02, -74.62], ["PA", 41.05, -77.65], ["NY", 42.85, -75.4], ["CT", 41.62, -72.72], ["MA", 42.36, -71.95],
               ["RI", 41.68, -71.53], ["MD", 39.42, -77.05], ["VA", 37.55, -78.7], ["DE", 38.95, -75.47]].forEach(([st, la, lo]) =>
                (stl[st] = L.marker([la, lo], { pane: "apStates", interactive: false, keyboard: false,
                  icon: L.divIcon({ className: "", iconSize: [0, 0], html: '<span class="ap2-stlbl">' + st + "</span>" }) })).addTo(m));
              box._stLabels = () => Object.keys(stl).forEach(st => { const el = stl[st].getElement && stl[st].getElement();
                const sp = el && el.querySelector(".ap2-stlbl"); if (sp) sp.classList.toggle("off", mapSts().length > 0 && !stIn(st)); });
              box._stLabels();
            }
            ensureHatch();
            /* THE OPENING FRAME is the ground the page argues about: every county big enough to be
               rated, and every flag. It used to take any county with one lead, so a single long-haul
               pickup in the far corner of Virginia set the zoom for the whole company. */
            const framed = R.filter(r => r.leads >= 30 && r.la && r.lo).map(r => [r.la, r.lo]);
            /* the bases we have and the MAX plan's own places -- not every candidate (ZTZ-161: they are off the map) */
            (B.have || []).forEach(x => framed.push([x.la, x.lo]));
            PLANS[PLAN_KEY].groups.forEach(g => g.sites.forEach(x => { if (x.la) framed.push([x.la, x.lo]); }));
            /* the ground that must never leave the frame: the bases we run and the picks we chose */
            const core = (B.have || []).map(x => [x.la, x.lo]);
            ((model.expansion || {}).steps || []).forEach(st => {
              const q = (B.coverage || []).find(c => c.label === st.base);
              if (q) core.push([q.la, q.lo]); });
            R.filter(r => r.leads >= 100 && r.la && r.lo).forEach(r => core.push([r.la, r.lo]));
            box._core = core;
            if (framed.length) {
              const fb = L.latLngBounds(framed);
              if (fb.isValid()) pts.push(fb.getSouthWest(), fb.getNorthEast());
            }
            if (!pts.length) {
              const b = layer.getBounds();
              if (b && b.isValid()) pts.push(b.getSouthWest(), b.getNorthEast());
            }
          } else {
            /* the shapes could not be read: fall back to the old circles rather than a blank map */
            const maxLeads = Math.max(1, ...R.map(r => r.leads));
            R.forEach(r => {
              if (!r.la || !r.lo) return;
              L.circleMarker([r.la, r.lo], {
                radius: 6 + 18 * Math.sqrt(r.leads / maxLeads),
                color: col[r.band], weight: 1.4, fillColor: col[r.band], fillOpacity: .45,
              }).bindTooltip(tipOf(r), { sticky: true, className: "ap2-tipwrap", opacity: 1 }).addTo(m);
              pts.push([r.la, r.lo]);
            });
          }

          /* ---- the bases, over the counties ---------------------------------------------- */
          /* TWO-LINE LABELS, PARTS PICKED BY HIM (2026-10-07: "display that labels a little better ...
             add a selector so i can select what labels i want to show"). Line 1 = the base's name and
             its NEW chip; line 2 = foremen · trucks · storage, each part only when it is ticked in the
             map's Labels panel. A plain string (Storage only) is always shown whole. */
          const flag = (kind, txt, ico, isNew) => {
            const o = txt && typeof txt === "object" ? txt : { name: String(txt || ""), always: true };
            const on = mapLbl();
            const l1 = ((o.always || on.n) && o.name ? esc(o.name) : "") + (isNew && on.nw ? '<em class="ap2-new">' + (isNew === "moved" ? "Moved" : "New") + "</em>" : "");
            const l2 = (o.parts || []).filter(x => x.v && on[x.k]).map(x => esc(x.v)).join(" · ");
            const body = (l1 ? '<span class="l1">' + l1 + "</span>" : "") + (l2 ? '<span class="l2">' + l2 + "</span>" : "");
            return L.divIcon({ className: "", iconSize: [0, 0],
              html: '<span class="ap2-flag ' + kind + '">' + icoHtml(ico) + (body ? "<b>" + body + "</b>" : "") + "</span>" }); };
          const trkTxt = f => !f ? "" : fmtN(f.own) + " own" + (f.rentHi ? " + " + fmtN(f.rentStd) + (f.rentHi !== f.rentStd ? "–" + fmtN(f.rentHi) : "") + " rent" : "");
          const storeTxt = st => st === "PS" ? "Parking + Storage" : st === "S" ? "Storage only" : st ? "Parking" : "";
          /* a planned new base under MAX wears the NEW chip, as on the plan cards */
          const flagNew = (b, N) => !!PLAN && b.kind !== "have" && planCrew(b, N) != null;
          let hoverRing = null;
          const ring = (la, lo, kind) => L.circle([la, lo], {
            radius: B.work * MI_PER_M, interactive: false,
            color: kind === "have" ? tok("--ink") || "#22303f" : col.push,
            weight: 1.6, dashArray: kind === "have" ? null : "6 4",
            fillColor: kind === "have" ? tok("--ink") || "#22303f" : col.push, fillOpacity: .09 });

          const baseTip = b => {
            const cov = b.reach.states.length
              ? b.reach.states.join(" · ") + '<small>' + fmtN(b.reach.counties) + " counties · " +
                fmtN(b.reach.leads) + " leads and " + fmtN(b.reach.jobs) + " jobs this year within " +
                B.work + " miles</small>"
              : "nothing within " + B.work + " miles";
            const gRow2 = (l, v, sub) => "<i>" + l + (sub ? "<small>" + sub + "</small>" : "") + "</i><u>" + v + "</u>";
            /* TRUCKS = the plan cards' count: owned + rented on a standard season day - the busiest */
            const bf = baseFleetOf(b, FC.year ? nextCalc() : null);
            const trkRow = bf
              ? gRow2("Trucks · " + (PLAN ? esc(PLAN.label) + " plan" : "forecast"), fmtN(bf.own) + " own" + (bf.rentHi ? " + " + fmtN(bf.rentStd) + (bf.rentHi !== bf.rentStd ? "–" + fmtN(bf.rentHi) : "") + " rent" : ""),
                      "rent on a standard season day – the busiest · " + fmtN(bf.std) + "–" + fmtN(bf.hi) + " out")
              : "";
            if (b.kind === "cover") {
              return '<div class="ap2-tip"><b>' + esc(b.label) + '</b><div class="t">' +
                '<b>opens new ground</b> — nothing we have can reach it</div>' +
                '<div class="c"><b>' + fmtN(b.newMovers) + " movers a year</b> come into range" +
                  "<small>people who move house here annually, from the Census — the only demand " +
                  "measure that exists for a county we have never sold in</small></div>" +
                (b.cap != null ? '<div class="w"><b>' + r1(b.cap) + " leads per 10,000 movers</b> in " + esc(b.st) + " (" + CAP_WIN_SHORT + "), against " + r1(b.capHome) + " at home in " + esc(b.homeSt) +
                  "<small>at " + esc(b.st) + "’s own rate those movers are about " + fmtN(b.atOwnRate) + " leads a year; at " + esc(b.homeSt) + "’s, " + fmtN(b.atHomeRate) +
                  ". A base does not move that rate — reviews, referrals and ad density do</small></div>" : "") +
                /* HIS ASK 2026-09-22: "i also want to see how many foreman should be available on
                   this new bases." Two answers, because they are two questions: the standing crew AIM
                   for the state, and what the expansion we actually decided implies at its target. */
                '<div class="hd">Foremen it should have</div><div class="grid">' +
                  gRow2("The crew aim for " + esc(b.st), b.need != null ? fmtN(b.need) : EM, "the standing target for the state") +
                  (b.xpFm != null ? gRow2("The expansion implies, at its target", r1(b.xpFm), fmtN(b.xpJobs) + " season jobs at " + r2(b.rate || 1.27) + " a foreman-day — a ceiling, $0 of it counted for next season") : "") +
                  (trkRow || '<i>Trucks<small>switch the base on (Yes) to size its trucks</small></i><u>' + EM + "</u>") +
                  gRow2("Jobs a day", b.perDay != null ? r1(b.perDay) : EM, "once it is staffed") +
                "</div>" +
                '<div class="c">Opens <b>' + fmtN(b.opens) + "</b> counties no base covers today</div>" +
                "<div>" + (b.step ? "Step " + b.step + " of the chain — " : "") + (b.hopFrom ? r1(b.hopMi) + " mi from " + esc(b.hopFrom) + "; " : "") +
                  r1(b.fromBase) + " mi from the nearest base we have today</div>" +
                "<div>Would cover " + cov + "</div></div>";
            }
            if (b.kind === "have") {
              const h = b.hire;
              return '<div class="ap2-tip"><b>' + esc(b.name) + " base</b><div class=\"t\">" +
                esc(b.zip || "") + " · we have this one</div>" +
                '<div class="big">' + fmtN(b.foremen) + (b.foremen === 1 ? " foreman" : " foremen") +
                  (b.foremen ? "" : " \u2014 a parking base with nobody on it") + "</div>" +
                '<div class="hd">The crew here</div><div class="grid">' +
                  gRow2("Foremen", fmtN(b.foremen)) + gRow2("Helpers", fmtN(b.helpers)) +
                  gRow2("Drivers", fmtN(b.drivers)) +
                  gRow2("Trucks owned today", fmtN(num(((model.fleet || {}).active_by_state || {})[b.name])), "active on the vehicles register") +
                  trkRow +
                "</div>" +
                (h ? '<div class="' + (h.hire ? "w" : "c") + '">' + (h.hire
                      ? "<b>Hire " + h.hire + "</b> more into the " + esc(h.label) + " pool"
                      : "Its pool is covered — " + h.have + " for a peak of " + h.peak) + "</div>" : "") +
                '<div class="c">' + (b.perDay != null ? "<b>" + r1(b.perDay) + " jobs a day</b> at " +
                  r2(b.rate) + " a foreman-day" : "No capacity until somebody is based here") + "</div>" +
                (b.red ? (b.red.redundant
                  ? '<div class="w"><b>Reaches nothing on its own.</b> Every county inside ' + B.work +
                    " miles is already inside another base's " + B.work + " — the nearest is " +
                    r1(b.red.nearest_other_mi) + " mi away.<small>Coverage is not the whole story: " +
                    "parking, the lease and the labour pool are not in this data</small></div>"
                  : '<div class="c">Uniquely reaches <b>' + fmtN(b.red.unique_movers) +
                    " movers a year</b> across " + fmtN(b.red.unique_counties) +
                    " counties<small>nothing else covers them</small></div>") : "") +
                "<div>Covers " + cov + "</div></div>";
            }
            return "";
          };

          /* THE REACH IS THE POINT, so it is drawn rather than hidden behind a hover (his call
             2026-09-22). A faint ring per base we have, always on: coverage and the holes in it are
             then visible on a projected slide without anyone touching the mouse. The hover ring
             still fires on top, brighter, for the one being read. */
          const ringPane = m.createPane("apRings");
          ringPane.style.zIndex = 390; ringPane.style.pointerEvents = "none";
          const haveRings = {};
          B.have.forEach(b => { haveRings[b.name] = L.circle([b.la, b.lo], { pane: "apRings", radius: B.work * MI_PER_M,
            interactive: false, color: tok("--ink") || "#22303f", weight: 1, opacity: .28,
            dashArray: "3 5", fillColor: tok("--ink") || "#22303f", fillOpacity: .04 });
            if (!movedAway(b.name)) haveRings[b.name].addTo(m); });
          const baseLayer = L.layerGroup().addTo(m);
          /* Bases inside ~40 miles of one already placed get their label flipped to the other
             side, and every third one nudged up or down. Purely cosmetic, entirely deterministic:
             the same base lands in the same place on every repaint. */
          const placed = [];
          const offsetFor = b => {
            const near = placed.filter(q => miBetween(q.la, q.lo, b.la, b.lo) <= 40).length;
            placed.push(b);
            return near === 0 ? "" : near === 1 ? " flip" : near === 2 ? " up" : " flip down";
          };
          /* THE FLAG SAYS TODAY AND THE PLAN (his ask 2026-09-30: "on the map we have current crew
             size next to base - write the plan for crew size"): "NJ · 9 → 12". The plan figure is
             the crews the scenario on screen puts there -- under a named plan his own number for
             that base; otherwise the base's share of its pool (the states with no base of their
             own, MD and VA, MA, count at the pool's head base). A candidate switched to Yes carries
             its crew too. Re-read on every repaint of the tab. */
          const haveNames = new Set(B.have.map(b => b.name));
          const flagOwner = st => haveNames.has(st) ? st : (POOL_OF[st] || st);
          const planCrew = (b, N) => {
            if (!N) return null;
            if (b.kind !== "have") { if (!NB_ON[b.label]) return null;
              const ps = planSite(b.label), o = (N.nb || []).find(x => x.label === b.label);
              return ps ? ps.fm : o ? o.fm : null; }
            if (PLAN) { const g = PLAN.groups.find(x => x.base === b.name);
              return g ? g.sites.filter(x => !x.cand && !x.la).reduce((a, x) => a + x.fm, 0) : 0; }
            return N.rows.filter(r => flagOwner(r.st) === b.name).reduce((a, r) => a + (r.fmPeak || 0), 0);
          };
          /* under a named plan the flag also says what the base IS (P / P+S) and its trucks:
             owned + rented on a standard day – the busiest (2026-10-07) */
          /* ONE ANSWER FOR A BASE'S TRUCKS -- the site's own + rented, as the plan cards count them.
             The flag and the base sheet both read this (2026-10-07: the sheet still said "one truck
             per foreman" while the flag and the cards said 3 own + 2-4 rent). */
          const baseFleetOf = (b, N) => {
            if (!N) return null;
            if (!PLAN) { if (!forecastFleet(N)) return null;
              const pc = planCrew(b, N); if (!pc) return null;
              if (b.kind === "have") return Object.assign({ store: storeLabel({ base: b.name }) }, siteFleet(POOL_OF[b.name] || b.name, pc, undefined, ownFor(b.name, true)));
              const o = (N.nb || []).find(x => x.label === b.label);
              return o ? Object.assign({ store: newStore(b.label, N, pc).store }, siteFleet(POOL_OF[o.st] || o.st, pc, undefined, 1)) : null; }
            const PF = planFleet(N); if (!PF) return null;
            if (b.kind === "have") { const f = PF.find(x => x.g.base === b.name); if (!f) return null;
              const reg = f.sites.find(x => !x.x.cand && !x.x.la);
              if (!reg && f.sites.some(x => x.x.main)) return null;      // the plan moves this base (ZP-22): the new flag carries it
              return Object.assign({}, reg || f.sites[0], { store: f.store }); }
            // a candidate base by its label; a placed site (Oakland, Middlesex) by its name
            let hit = null; PF.forEach(f => f.sites.forEach(x => { if (x.x.cand === b.label ||
              (x.x.la && b.label && b.label.indexOf(x.x.name.split(" ·")[0]) === 0)) hit = x; }));
            return hit ? Object.assign({}, hit, { store: hit.ns ? hit.ns.store : "P" }) : null;
          };
          const flagFleet = (b, N) => { const f = baseFleetOf(b, N); return f ? fleetLine(f, f.store) : ""; };
          const flagIco = (b, N) => { if (LOCK || !flagFleet(b, N)) return null;
            if (b.kind !== "have") return newStore(b.label, N, planCrew(b, N)).store;
            if (PLAN) { const f = (planFleet(N) || []).find(x => x.g.base === b.name); return f ? f.store : null; }
            return storeLabel({ base: b.name }); };
          const flagText = (b, N) => { if (LOCK) return { name: b.kind === "have" ? b.name + " base" : b.label.replace(/ [A-Z]{2}$/, ""), parts: [] };
            const pc = planCrew(b, N), f = baseFleetOf(b, N);
            /* ZTZ-180: under the plan a base also carries its season jobs (its crews x its pool's plan for a crew), and a
               register base the plan's own name for it (Tinton Falls, Brooklyn, Exton) */
            const ps = PLAN_CF && N && N.planned ? PLAN_CF.sites.find(x => b.kind === "have" ? x.key === b.name
              : x.key === b.label || (x.x.la && b.label && b.label.indexOf(x.x.name.split(" ·")[0]) === 0)) : null;
            const jb = ps ? " · " + fmtN(Math.round(ps.jobs)) + " jobs" : "";
            const fm = (b.kind === "have" ? fmtN(b.foremen) + (pc != null && pc !== b.foremen ? " → " + fmtN(pc) : "") + " foremen"
                                         : pc != null ? fmtN(pc) + (pc === 1 ? " foreman" : " foremen") : "") + jb;
            return { name: ps && ps.x.place ? ps.x.place : b.kind === "have" ? b.name + " base" : b.label.replace(/ [A-Z]{2}$/, ""),
                     parts: [{ k: "f", v: fm }, { k: "t", v: trkTxt(f) }, { k: "st", v: f ? storeTxt(f.store) : "" }] }; };
          const flagMks = [];
          /* "STORAGE ONLY" (2026-10-07): a zone that needs rented room with no storage base in the
             plan, drawn where its units sit today */
          const soLayer = L.layerGroup().addTo(m);
          const paintSO = N => { soLayer.clearLayers(); if (LOCK) return;
            storageOnly(planFleet(N) || forecastFleet(N)).forEach(x => L.marker([x.pos.la, x.pos.lo], {
                icon: flag("cover", "Storage only · ~" + fmtN(Math.round(x.cf)) + " CF", "S"), zIndexOffset: 450 })
              .bindTooltip('<div class="ap2-tip"><b>Storage only — proposed</b><div class="t">' + esc(x.z) + " zone rents ~" +
                fmtN(Math.round(x.cf)) + " CF on a typical day (" + money0(x.pos.rent) + " paid in 12 months), centred here" +
                (x.far && isFinite(x.far.mi) ? " — " + fmtN(Math.round(x.far.mi)) + " mi from the nearest base (" + esc(x.far.who) + "), more than " + STORE_FAR + " mi" : "") +
                ". Rent one facility here, or click a base's label to make it Parking + Storage instead.</div></div>",
                { className: "ap2-tipwrap", direction: "top", opacity: 1 }).addTo(soLayer)); };
          /* BOTH PAGES DRAW ONLY THE PLAN'S OWN NEW BASES (the Target Map since 2026-10-19, Seasonal Planning since
             ZTZ-161): a candidate outside MAX leaves the map instead of standing there as a dashed flag */
          /* a base the plan moves (ZTZ-155) leaves the map, ring and flag, until the plan is switched off */
          const moveShow = x => { if (x.b.kind !== "have") return;
            const gone = movedAway(x.b.name), r = haveRings[x.b.name];
            if (gone && baseLayer.hasLayer(x.mk)) baseLayer.removeLayer(x.mk); else if (!gone && !baseLayer.hasLayer(x.mk)) x.mk.addTo(baseLayer);
            if (r) { if (gone && m.hasLayer(r)) m.removeLayer(r); else if (!gone && !m.hasLayer(r)) r.addTo(m); } };
          const lockShow = x => { moveShow(x); if (x.b.kind === "have") return;
            const on = !!NB_ON[x.b.label];
            if (on && !baseLayer.hasLayer(x.mk)) x.mk.addTo(baseLayer); else if (!on && baseLayer.hasLayer(x.mk)) baseLayer.removeLayer(x.mk); };
          box._flags = () => { const N = FC.year ? nextCalc() : null;
            flagMks.forEach(x => { x.mk.setIcon(flag(x.cls, flagText(x.b, N), flagIco(x.b, N), flagNew(x.b, N))); lockShow(x); }); paintSO(N); };
          const N_FLAG = FC.year ? nextCalc() : null;
          paintSO(N_FLAG);
          B.have.concat(B.coverage).forEach(b => {
            const flagCls = b.kind + offsetFor(b);
            const mk = L.marker([b.la, b.lo], {
              icon: flag(flagCls, flagText(b, N_FLAG), flagIco(b, N_FLAG), flagNew(b, N_FLAG)),
              riseOnHover: true,
              zIndexOffset: b.kind === "have" ? 600 : b.kind === "cover" ? 500 : 400 });
            if (LOCK) mk.bindTooltip(() => '<div class="ap2-tip ap3-glance"><b>' + esc(b.kind === "have" ? b.name + " base" : b.label) + '</b><div class="t">' +
              (b.kind === "have" ? "our base today" : "new base in the " + esc(PLANS[PLAN_KEY].label) + " plan") + "</div></div>",
              { sticky: true, className: "ap2-tipwrap", direction: "top", opacity: 1 });
            else mk.bindTooltip(() => '<div class="ap2-tip ap3-glance"><b>' + esc(b.kind === "have" ? b.name + " base" : b.label) + '</b><div class="t">' +
              (b.kind === "have" ? fmtN(b.foremen) + (b.foremen === 1 ? " foreman" : " foremen") + " today" +
                  (() => { const pc = planCrew(b, FC.year ? nextCalc() : null); return pc != null ? " · plan " + fmtN(pc) : ""; })()
                                 : "new base in the " + esc(PLANS[PLAN_KEY].label) + " plan" + (() => { const pc = planCrew(b, FC.year ? nextCalc() : null); return pc != null ? " · " + fmtN(pc) + (pc === 1 ? " foreman" : " foremen") : ""; })()) +
              '</div><div class="hint">Click for the full sheet</div></div>',
              { sticky: true, className: "ap2-tipwrap", direction: "top", opacity: 1 });
            /* ONE CIRCLE PER BASE (his call 2026-10-07: "i see 2 circles when i hover over a base ... i
               dont need 2 areas"). The always-on 35-mile working radius is the only circle; hover and
               click no longer draw a second, brighter one on top. A click opens the base's sheet. */
            flagMks.push({ b, cls: flagCls, mk });
            mk.on("click", () => showSide({ kind: "base", label: b.kind === "have" ? b.name : b.label }));
            mk.addTo(baseLayer); lockShow({ b, mk });
          });

          /* reset the frame -- a map you can zoom is a map you can get lost in */
          const Reset = L.Control.extend({
            options: { position: "topleft" },
            onAdd: function () {
              const a = L.DomUtil.create("a", "ap2-mapbtn");
              a.href = "#"; a.title = "Frame the picked market again"; a.setAttribute("aria-label", "Frame the picked market again"); a.innerHTML = "&#10227;";
              L.DomEvent.on(a, "click", L.DomEvent.stop).on(a, "click", () => fitMap());
              return a;
            },
          });
          m.addControl(new Reset());
          const Toggle = L.Control.extend({
            options: { position: "topleft" },
            onAdd: function () {
              const a = L.DomUtil.create("a", "ap2-mapbtn on");
              a.href = "#"; a.title = "Show or hide the base flags"; a.innerHTML = "&#9873;";
              L.DomEvent.on(a, "click", L.DomEvent.stop).on(a, "click", () => {
                if (m.hasLayer(baseLayer)) { m.removeLayer(baseLayer); a.classList.remove("on");
                  if (hoverRing) { m.removeLayer(hoverRing); hoverRing = null; }
                  if (baseLayer._pinned) { m.removeLayer(baseLayer._pinned.ring); baseLayer._pinned = null; }
                } else { baseLayer.addTo(m); a.classList.add("on"); }
              });
              return a;
            },
          });
          m.addControl(new Toggle());

          /* ---- ZIP CODES (2026-09-29; the only level since ZTZ-161) -----------------------------
             His ask: "i may even want to go as down as zip ... zip polygons - and it must be ready". The shapes
             are the Census 2020 ZCTAs, one file per state (scripts/build_zip_geojson.py, run in Cloud Build
             because the Census blocks Georgia), fetched for the picked states only. Up to ZIP_SVG_MAX shapes
             are drawn as SVG, so "no lead yet" can be hatched; the whole market (~6,600 shapes) goes on a
             canvas, which cannot hatch, so those read paler instead (the key says which). */
          const ZIPGEO = host._apZipGeo = host._apZipGeo || {};
          const ZIP_SVG_MAX = 2000;
          let zipLayer = null, zipWant = null, cntyLines = null, zipCanvas = false, pinned = null;
          const zipArea = z => AREA_IX.Zip[z] || null;
          const wantKey = () => (mapSts().length ? mapSts() : SERVICE_AREAS).join(",");
          const INK = tok("--ink") || "#22303f";
          const tierPicked = a => !inputs.listTiers.length || (!!a && inputs.listTiers.indexOf(num(a.Tier)) >= 0);
          const zipStyle = f => {
            const a = zipArea(f.properties.z), band = a ? TIER_BAND(num(a.Tier)) : "grey";
            const fill = fillOf(band, a && num(a["Never A Lead"]) === 1, isFar(a));
            /* a canvas cannot paint an SVG pattern: "no lead yet" reads as a paler tier colour there */
            if (zipCanvas && /^url\(/.test(String(fill.fillColor))) { fill.fillColor = col[band] || col.grey; fill.fillOpacity = .34; }
            /* THE KEY'S TIER PICK: the zips outside it fade to a whisper, so "Tier 1 + 2" stands out alone */
            const on = tierPicked(a);
            if (!on) { fill.fillColor = col[band] || col.grey; fill.fillOpacity = .06; }
            /* A CALMER MAP (ZTZ-161, "map visual ... needs a touch"): the zips we can reach are tiles split by white
               hairlines; the far-away ones and the faded ones are a flat wash with no border at all, so the 3,800
               zips over 50 miles out stop drawing a grey mesh over half the map */
            if (!on || isFar(a)) return Object.assign({ stroke: false }, fill);
            return Object.assign({ stroke: true, color: "#ffffff", weight: zipCanvas ? 0.5 : 0.7, opacity: .85, lineJoin: "round" }, fill);
          };
          const HOVER = { stroke: true, weight: 2.4, color: INK, opacity: 1 };
          const tipZip = z => { const az = zipArea(z);
            return az ? glance(az.Zip + " " + (az.City || ""), TIER_BAND(num(az.Tier)), az)
              : '<div class="ap2-tip"><b>' + esc(z || "") + '</b><div class="t">No leads and no Census data</div></div>'; };
          const ctyPane = m.createPane("apCtyLines");
          ctyPane.style.zIndex = 445; ctyPane.style.pointerEvents = "none";
          const hlPane = m.createPane("apHl");
          hlPane.style.zIndex = 455; hlPane.style.pointerEvents = "none";
          /* THE CLICKED ZIP STAYS LIT (ZTZ-161, "hover and click"): its outline holds until the next click or Esc,
             and on the Target Map -- which has no side sheet -- its card opens on the map */
          const pinLayer = L.layerGroup().addTo(m);
          let pinPop = null, pinClick = false;
          const unpin = () => { pinned = null; pinLayer.clearLayers(); if (pinPop) { m.closePopup(pinPop); pinPop = null; } };
          const pinZip = (z, ll) => { unpin(); if (!zipLayer || !zipLayer._byKey[z]) return;
            pinned = z;
            zipLayer._byKey[z].forEach(l => L.geoJSON(l.feature, { pane: "apHl", interactive: false,
              style: { color: INK, weight: 3, opacity: 1, fill: false, className: "ap3-pinz" } }).addTo(pinLayer));
            if (LOCK) pinPop = L.popup({ className: "ap3-pinpop", closeButton: true, autoPan: true, autoPanPadding: [20, 20], maxWidth: 300, offset: [0, -4] })
              .setLatLng(ll || zipLayer._byKey[z][0].getBounds().getCenter()).setContent(tipZip(z)).openOn(m); };
          m.on("click", () => { if (pinClick) { pinClick = false; return; } unpin(); });
          if (!window.__apPinEsc) { window.__apPinEsc = 1;
            document.addEventListener("keydown", e => { if (e.key === "Escape") { const bx = document.querySelector("#apMapBox"); if (bx && bx._unpin) bx._unpin(); } }); }
          box._unpin = unpin;
          function showZips(refit) {
            const sts = mapSts().length ? mapSts().slice() : SERVICE_AREAS.slice(), want = sts.join(",");
            box.classList.add("ap3-busy");
            const one = code => ZIPGEO[code] ? Promise.resolve(ZIPGEO[code])
              : fetch("assets/vendor/geo/zips-" + code + ".json")
                  .then(r => r.ok ? r.json() : Promise.reject(new Error(code + " HTTP " + r.status)))
                  .then(j => (ZIPGEO[code] = j));
            Promise.all(sts.map(one)).then(all => {
              if (wantKey() !== want) return;                        // the reader has moved on
              const feats = [].concat.apply([], all.map(j => j.features || []));
              if (zipLayer) { m.removeLayer(zipLayer); zipLayer = null; }
              unpin();
              zipCanvas = box._zipCanvas = feats.length > ZIP_SVG_MAX;
              const byKey = {};
              zipLayer = L.geoJSON({ type: "FeatureCollection", features: feats }, { style: zipStyle,
                renderer: zipCanvas ? L.canvas({ padding: 0.4 }) : undefined, onEachFeature: (f, lyr) => {
                const k = f.properties.z;
                (byKey[k] = byKey[k] || []).push(lyr);
                lyr.bindTooltip(() => tipZip(k), { sticky: true, className: "ap2-tipwrap", opacity: 1 });
                lyr.on("click", e => { pinClick = true; pinZip(k, e.latlng); if (LOCK) lyr.closeTooltip();
                  const az = zipArea(k); if (az) showSide({ kind: "area", level: "Zip", key: az["Area Key"] }); });
                lyr.on("mouseover", e => { if (!hush(e)) byKey[k].forEach(x => x.setStyle(HOVER)); });
                lyr.on("mouseout", () => byKey[k].forEach(x => zipLayer && zipLayer.resetStyle(x)));
              } }).addTo(m);
              zipLayer._byKey = byKey; zipWant = want;
              box._zipReady = () => !!(zipLayer && zipLayer._byKey) && zipWant === wantKey();
              box._mktBounds = () => zipLayer ? zipLayer.getBounds() : null;
              ensureHatch();
              if (refit) fitMap();
              /* the key says "Hatched" or "Paler" by the renderer just chosen */
              const kw = host.querySelector("#apMapKeyWrap");
              if (kw) { kw.innerHTML = mapKeyHtml(FC.year ? nextCalc() : null); wireMapColor(); }
              if (box._zipLabels) box._zipLabels();
              if (box._pendingFocus) { const k = box._pendingFocus; box._pendingFocus = null; box._focusArea(k); }
              if (box._pendingHl) { const a = box._pendingHl; box._pendingHl = null; box._highlight(a); }
            }).catch(e => {
              const ls = host.querySelector("#apAreaList");
              if (ls) ls.insertAdjacentHTML("afterbegin", '<div class="ap2-note" style="color:var(--neg)">The ' + esc(mktLabel()) +
                " zip shapes could not be read (" + esc(e && e.message || "error") + ").</div>");
            }).then(() => box.classList.remove("ap3-busy"));
          }
          /* the market changed (or the first paint): the county lines over the zips, the state labels, the zips */
          box._applyLevel = refit => {
            if (!cntyLines && GEO) cntyLines = L.geoJSON(GEO, { pane: "apCtyLines", interactive: false,
              style: { color: INK, weight: .8, opacity: .28, fill: false } });
            if (cntyLines && !m.hasLayer(cntyLines)) cntyLines.addTo(m);
            if (box._stLabels) box._stLabels();
            if (zipLayer && zipWant === wantKey()) { if (refit) fitMap(); return; }
            showZips(refit !== false);
          };
          /* a re-tier under the plan or a tier pick: restyle the zips in place */
          box._restyle = () => {
            if (zipLayer) zipLayer.setStyle(zipStyle);
            if (box._nbRings) box._nbRings();
          };
          /* ZIP CODES WRITTEN ON THE MAP once it is close enough to read them (zoom 11+), only those in view */
          const zlPane = m.createPane("apZipLbl");
          zlPane.style.zIndex = 452; zlPane.style.pointerEvents = "none";
          const zipLbls = L.layerGroup().addTo(m);
          box._zipLabels = () => { zipLbls.clearLayers();
            if (!zipLayer || m.getZoom() < 11 || !mapLbl().zl) return;
            const vb = m.getBounds().pad(0.05); let n = 0;
            Object.keys(zipLayer._byKey).some(z => { const a = zipArea(z);
              if (!a || !num(a.Latitude)) return false;
              const ll = [num(a.Latitude), num(a.Longitude)]; if (!vb.contains(ll)) return false;
              L.marker(ll, { pane: "apZipLbl", interactive: false, keyboard: false,
                icon: L.divIcon({ className: "", iconSize: [0, 0], html: '<span class="ap3-zl' + (tierPicked(a) ? "" : " off") + '">' + esc(z) + "</span>" }) }).addTo(zipLbls);
              return ++n >= 500; }); };
          m.on("moveend", () => box._zipLabels());
          /* the list's click: frame the zip, outline it, and say what it is */
          box._focusArea = key => {
            if (!(box._zipReady && box._zipReady())) { box._pendingFocus = key; return; }
            const lyrs = zipLayer._byKey[key] || []; if (!lyrs.length) return;
            let b = null;
            lyrs.forEach(l => { const lb = l.getBounds(); b = b ? b.extend(lb) : L.latLngBounds(lb.getSouthWest(), lb.getNorthEast()); });
            m.fitBounds(b, { padding: [60, 60], maxZoom: 12, animate: false });
            pinZip(key, b.getCenter());
            if (!LOCK) { box.classList.add("ap-showtip");      // the card shows even with hover off
              lyrs[0].openTooltip(b.getCenter());
              setTimeout(() => { lyrs[0].closeTooltip(); box.classList.remove("ap-showtip"); }, 2600); }
          };
          box._applyLevel(true);

          /* the base's full sheet for the right panel (the hover is only a glance) */
          box._baseSheet = lbl => { const b = B.have.concat(B.coverage).find(x => (x.kind === "have" ? x.name : x.label) === lbl);
            return b ? baseTip(b) : ""; };
          /* A YES BASE SHOWS ITS REACH: the 50-mile ring inside which it brings counties into reach */
          const nbRings = L.layerGroup().addTo(m);
          box._nbRings = () => { nbRings.clearLayers();
            /* a Yes base gets the SAME circle as a base we have: the 35-mile working radius the coverage
               numbers use (it used to be a green 50-mile ring, so a new base showed two circles) */
            NB_CANDS.filter(c => NB_ON[c.label]).forEach(c => L.circle([c.la, c.lo], { pane: "apRings", radius: B.work * MI_PER_M,
              interactive: false, color: tok("--ink") || "#22303f", weight: 1, opacity: .28,
              dashArray: "3 5", fillColor: tok("--ink") || "#22303f", fillOpacity: .04 }).addTo(nbRings));
            const PF = planFleet(), NP = !LOCK && PLAN_CF && FC.year ? nextCalc() : null;
            if (PLAN) PLAN.groups.forEach((g, gi) => g.sites.forEach(x => { if (x.la && x.fm > 0) {
              const sf = PF && PF[gi] ? PF[gi].sites.find(q => q.x === x) : null,
                    st = sf && sf.ns ? sf.ns.store : x.main && PF && PF[gi] ? PF[gi].store : "P";   // a moved base keeps its storage
              // the Target Map names its bases and nothing else (his pick 2026-10-19)
              /* ZTZ-180: under the plan its season jobs ride with the crews, and it wears the plan's own name for it */
              const ps = NP && NP.planned ? PLAN_CF.sites.find(q => q.x === x || q.key === x.cand) : null;
              L.marker([x.la, x.lo], { icon: flag("cover", { name: x.place || x.name.split(" · ")[0], parts: LOCK ? [] : [{ k: "f", v: fmtN(x.fm) + (x.fm === 1 ? " foreman" : " foremen") + (ps ? " · " + fmtN(Math.round(ps.jobs)) + " jobs" : "") },
                { k: "t", v: trkTxt(sf) }, { k: "st", v: sf ? storeTxt(st) : "" }] }, sf && !LOCK ? st : null, x.main ? "moved" : true), zIndexOffset: 450 })
                /* the plan's own bases answer a hover too (ZTZ-161): what the place is and its crew */
                .bindTooltip('<div class="ap2-tip ap3-glance"><b>' + esc(x.name.split(" · ")[0]) + '</b><div class="t">' +
                  (x.main ? "our " + esc(g.base) + " base, moved here in the " : "new base in the ") + esc(PLANS[PLAN_KEY].label) + " plan" +
                  (LOCK ? "" : " · " + fmtN(x.fm) + (x.fm === 1 ? " foreman" : " foremen")) + "</div></div>",
                  { sticky: true, className: "ap2-tipwrap", direction: "top", opacity: 1 })
                .addTo(nbRings); } })); 
            /* the picked point keeps its pin whether it is Yes or No */
            NB_CANDS.filter(c => c.custom).forEach(c => L.circleMarker([c.la, c.lo], { radius: 8, interactive: false,
              color: "#fff", weight: 3, fillColor: tok("--ink") || "#22303f", fillOpacity: 1 }).addTo(nbRings)); };
          /* LABELS THAT DO NOT SIT ON EACH OTHER (2026-10-07, with the two-line labels). Bases a few
             miles apart (NJ / NY, CT / Oakland) printed one label over another. After every redraw and
             zoom, each label's text box -- never its icon, which stays on the base -- is slid up or down
             by its own height until it clears the labels and icons already placed: bases we have first,
             new ones after. If nothing clears, it stays where it was. */
          const declutter = () => {
            const els = [...box.querySelectorAll(".ap2-flag")].filter(e => e.offsetParent && e.querySelector("b"));
            els.forEach(e => { const lb = e.querySelector("b"); lb.style.transform = ""; lb.removeAttribute("data-ld"); lb.style.removeProperty("--ld"); });
            const placed = [...box.querySelectorAll(".ap2-flag i")].map(i => i.getBoundingClientRect());
            const hit = r => placed.some(q => r.left < q.right + 3 && r.right > q.left - 3 && r.top < q.bottom + 2 && r.bottom > q.top - 2);
            els.sort((a, b) => (a.classList.contains("cover") ? 1 : 0) - (b.classList.contains("cover") ? 1 : 0));
            els.forEach(e => { const lb = e.querySelector("b"), h = lb.getBoundingClientRect().height + 3;
              let ok = false;
              for (const dy of [0, -h, h, -2 * h, 2 * h, -3 * h, 3 * h]) {
                lb.style.transform = dy ? "translateY(" + Math.round(dy) + "px)" : "";
                if (!hit(lb.getBoundingClientRect())) { ok = true; break; } }
              if (!ok) lb.style.transform = "";
              /* a moved label keeps a thin leader back to its own base */
              const dy = ok ? parseFloat((lb.style.transform.match(/-?[\d.]+/) || ["0"])[0]) : 0;
              if (dy) { lb.dataset.ld = dy < 0 ? "up" : "down"; lb.style.setProperty("--ld", Math.abs(dy) - h / 2 + 4 + "px"); }
              placed.push(lb.getBoundingClientRect()); });
          };
          box._declutter = declutter;
          { const f0 = box._flags, n0 = box._nbRings;
            box._flags = () => { f0(); declutter(); };
            box._nbRings = () => { n0(); declutter(); }; }
          m.on("zoomend resize", () => setTimeout(declutter, 30));
          /* THE FOUND PLACE, LIT UP (ZTZ-161): a zip, a town or a county is framed with its own zip codes outlined,
             until the next search or the box is cleared */
          const hlLayer = L.layerGroup().addTo(m);
          box._highlight = a => { hlLayer.clearLayers(); if (!a) return;
            const keys = zipLayer ? zipsOfPlace(a).filter(k => zipLayer._byKey[k]) : [];
            if (!keys.length) { const ll = [num(a.Latitude), num(a.Longitude)];
              m.setView(ll, a.Level === "County" ? 9 : a.Level === "City" ? 11 : 12, { animate: false });
              L.circleMarker(ll, { radius: 16, interactive: false, className: "ap3-hl", color: INK, weight: 3, fill: false }).addTo(hlLayer); return; }
            let b = null;
            keys.forEach(k => zipLayer._byKey[k].forEach(l => { const lb = l.getBounds(); b = b ? b.extend(lb) : L.latLngBounds(lb.getSouthWest(), lb.getNorthEast());
              L.geoJSON(l.feature, { pane: "apHl", interactive: false, style: { color: INK, weight: 3, opacity: 1, fill: false, className: "ap3-hlz" } }).addTo(hlLayer); }));
            m.fitBounds(b, { padding: [50, 50], maxZoom: a.Level === "Zip" ? 12 : 11, animate: false });
            if (a.Level === "Zip") pinZip(keys[0], b.getCenter()); };
          box._nbRings();
          box._fit = pts;
          box._map = m;
          fitMap();                       // a no-op while the pane is hidden; showPane calls it again
        }));
      }

      /* ===================== THE QUESTIONS, ANSWERED =====================
         His ask 2026-09-18: "i need the TOP of that seasonal planning to be the questions -
         and answers - and below to have the logic of how we got to this numbers." The nine
         questions are Giga's own (2026-09-09, docs/plans/2026-09-09-area-master-plan.md);
         every answer is computed from the same data the panels below are drawn from, and
         each carries the button that jumps to the panel showing how. A question the data
         cannot answer says so — an honest "not yet" beats a number nobody can stand behind. */
      /* ===================== THE DECISIONS, FIRST =====================
         His words 2026-09-19: "the main question in the end is how many crew we need in each
         state, how many sales, what marketing budget". Giga's nine are the evidence; these three
         are the decisions, so they open the page. Every number here is the Next-season card's
         own (same method picker, same dials) — this band computes nothing of its own, it only
         puts the answer where the eye lands, with the jump to the table that carries the working. */
      const METH_SHORT = m => ({ mkt: "marketing trend", growth: "last season × growth", avg3: "3-season average", flat: "flat" })[m] || String(m || "");
      function decisionsHtml() {
        if (!FC.year) return "";
        const N = nextCalc(), PC = postcardBy();
        const mkt = N.rows.map(r => { const cpl = N.mkt.cplOf(r.st); const pc = PC[r.st];
          return { st: r.st, leads: r.leads, cpl, mkt: cpl != null ? r.leads * cpl : null, pc: pc && pc.cards && !pc.unknown ? pc.cost : 0 }; });
        const HS = mktHistory(N), lastS = HS.rows[HS.rows.length - 1];
        const mktTot = mkt.reduce((a, x) => a + (x.mkt || 0), 0), pcTot = mkt.reduce((a, x) => a + (x.pc || 0), 0);
        /* a pool's line counts its new bases' crews too (ZTZ-180: NJ + NY 15, PA + DE + MD + VA 10, CT + MA + RI 6), so the
           lines add up to the foremen at the peak; nobody works at a new base today, so all of them are hires */
        const nbIn = q => (N.nb || []).filter(o => (POOL_OF[o.st] || o.st) === q.pk).reduce((a, o) => a + (o.fm || 0), 0);
        const crewLines = N.pools.map(q => { const nq = nbIn(q), hire = q.hire + nq;
          return "<tr><td><b>" + esc(q.label) + "</b></td><td class=\"num\"><b>" + (q.peak + nq) + "</b></td><td class=\"num\">" + fmtN(q.have) +
          "</td><td class=\"num\">" + (hire ? '<b class="ap2-hire">+' + hire + "</b>" : '<span class="ap2-ok">covered</span>') + "</td><td>" + (hire && q.hireBy ? esc(dayLabel(q.hireBy)) : "—") + "</td></tr>"; }).join("");
        const topM = mkt.filter(x => x.mkt).sort((a, b) => b.mkt - a.mkt);
        const mktLines = topM.slice(0, 5).map(x => "<tr><td><b>" + esc(x.st) + "</b></td><td class=\"num\">" + fmtN(x.leads) + "</td><td class=\"num\">" + money0(x.cpl) + "</td><td class=\"num\"><b>" + money0(x.mkt) + "</b></td></tr>").join("") +
          (topM.length > 5 ? "<tr><td>" + (topM.length - 5) + " more</td><td class=\"num\">" + fmtN(topM.slice(5).reduce((a, x) => a + x.leads, 0)) + "</td><td></td><td class=\"num\"><b>" + money0(topM.slice(5).reduce((a, x) => a + x.mkt, 0)) + "</b></td></tr>" : "");
        const S = N.sales;
        return '<div class="ap2-band" style="margin-top:6px;border-top:0;padding-top:0"><span class="k">The decisions</span>' +
          "<h2>Season " + esc(String(FC.year)) + " — crew, sales and marketing</h2>" +
          '<span class="clock">' + fmtN(N.tot.jobs) + " jobs forecast" +
          (N.tot.gross != null ? " · " + money0(N.tot.gross - mktTot) + " net before overhead" : "") + "</span></div>" +
          '<div class="ap2-dec">' +
            '<div class="ap2-d"><div class="dq">How many crews, and where?</div><div class="dh"><b>' + N.tot.peak + " foremen</b> at the peak · " +
              (N.tot.haveIsRegister ? '<span title="Active foremen on the crew register today. ' + fmtN(N.tot.ranLast) + ' ran last season; the ones since cancelled are not counted as people you have.">' + fmtN(N.tot.have) + " on the register today</span>"
                                    : "have " + fmtN(N.tot.have)) +
              (N.tot.hire ? ' · <span class="ap2-hire">hire +' + N.tot.hire + "</span>" : ' · <span class="ap2-ok">covered</span>') +
              (() => { const spare = N.pools.filter(q => q.have > q.peak); return N.tot.hire && spare.length
                ? ' <span style="font-size:12px">· ' + spare.map(q => (q.have - q.peak) + " spare in " + esc(q.label)).join(", ") + " — a pool's spare crews do not cover another depot</span>" : ""; })() + "</div>" +
              '<table class="ap2-dt"><thead><tr><th>Depot pool</th><th class="num">Need</th><th class="num">Have</th><th class="num">Hire</th><th>By</th></tr></thead><tbody>' + crewLines + "</tbody></table>" +
              (N.tot.crewFloored ? '<div class="dx"><b>The crew is not planned below last season.</b> On the ' + esc(METH_SHORT(N.method)) +
                " forecast alone the peak would need <b>" + fmtN(N.tot.peakFc) + "</b> foremen, fewer than the month itself ran last year. Every forecast method came in under what last season actually did, so the money follows the forecast and the crew follows the busier of the two.</div>" : "") +
              (N.tot.haveIsRegister && N.tot.ranLast !== N.tot.have ? '<div class="dx"><b>Have</b> is the crew register today (' + fmtN(N.tot.have) + " active foremen). " +
                fmtN(N.tot.ranLast) + " ran last season — that figure sizes the need, but the ones no longer active are not people you can put on a truck in May.</div>" : "") +
              '<div class="dx">Each foreman runs with ' + (N.crew.helpers || 0) + " helper and " + (N.crew.drivers || 0) + " driver: <b>" + fmtN(N.tot.helpers) + "</b> helpers, <b>" + fmtN(N.tot.drivers) + "</b> drivers, <b>" + fmtN(N.tot.trucks) + "</b> trucks" +
              (N.rentTrucks ? " (" + fmtN(N.owned) + " owned, <b>" + fmtN(N.rentTrucks) + " rented</b>)" : "") + ".</div>" + go("apFullCrew", "Crews state by state") + "</div>" +
            (S.plan ? '<div class="ap2-d"><div class="dq">How many salespeople, and when?</div><div class="dh"><b>' + fmtN(S.plan) + " salespeople</b>, the plan's desk" +
              (S.working != null ? " · " + fmtN(S.working) + " working leads today" : "") + "</div>" +
              /* ZTZ-180: the desk is the plan's 18; each month shows the leads each of them works (no hiring ramp) */
              '<table class="ap2-dt"><thead><tr><th>Month worked</th><th class="num">Leads to work</th><th class="num">Each of ' + fmtN(S.plan) + "</th>" +
              (S.working != null ? '<th class="num">Still to add</th>' : "") + "</tr></thead><tbody>" +
              S.desk.filter(x => !x.shoulder).map(x => "<tr><td><b>" + esc(x.when) + "</b></td><td class=\"num\">" + fmtN(x.leads) +
                "</td><td class=\"num\"><b>" + fmtN(Math.round(x.perRep)) + "</b></td>" +
                (S.working != null ? '<td class="num">' + (S.plan > S.working ? '<span class="ap2-hire">+' + fmtN(S.plan - S.working) + "</span>" : '<span class="ap2-ok">ok</span>') + "</td>" : "") + "</tr>").join("") +
              "</tbody></table>" +
              (DESK_TODAY ? '<div class="dx">Working today = on the sales team list with a month of ' + fmtN(DESK_TODAY.min_leads) + "+ leads since " +
                esc(ymLabel(DESK_TODAY.since)) + " (" + fmtN(DESK_TODAY.working) + " of " + fmtN(DESK_TODAY.on_roster) + " on the list). Hiring is ongoing; 18 is the target, not a ramp.</div>" : "")
            : '<div class="ap2-d"><div class="dq">How many salespeople, and when?</div><div class="dh"><b>' + S.peak + " salespeople</b> at the peak in " + esc(String(S.peakWhen || "").split(" ")[0]) +
              (S.active ? " · " + fmtN(S.active) + " carried a full load last season" : "") + "</div>" +
              /* this card used to carry one line and 45% white space (w1264_00.png); the desk it is
                 answering for is four rows, so it shows them */
              '<table class="ap2-dt"><thead><tr><th>Month worked</th><th class="num">Leads to work</th><th class="num">People</th><th class="num">vs last</th></tr></thead><tbody>' +
              S.desk.filter(x => !x.shoulder).map(x => "<tr><td><b>" + esc(x.when) + "</b></td><td class=\"num\">" + fmtN(x.leads) +
                "</td><td class=\"num\"><b>" + x.reps + "</b></td><td class=\"num\">" +
                (S.active && x.reps > S.active ? '<span class="ap2-hire">+' + (x.reps - S.active) + "</span>" : '<span class="ap2-ok">ok</span>') + "</td></tr>").join("") +
              "</tbody></table>") +
              '<div class="dx">Leads land about ' + (FC.lead_lag_months || 1) + " month before the move, so the desk peaks ahead of the crews. " + (S.plan ? "The plan's " + fmtN(S.plan) + " work <b>" + fmtN(Math.round(S.lpr)) + "</b> leads each a month on average" : "Sized at <b>" + fmtN(S.lpr) + "</b> leads per salesperson a month") + ", counted on <b>every lead marketing buys</b>" +
              (() => { const d = deadRate(N.mkt.coreLeadYms); return d
                ? " — " + r1(d.pct) + "% of which were dead on arrival last season (" + fmtN(d.dead) + " of " + fmtN(d.leads) + "). That share tripled in 2026, so it is tracked beside the load, never inside it" : ""; })() +
              ".</div>" + go("apFullSales", "The desk month by month") + "</div>" +
            '<div class="ap2-d"><div class="dq">What is the marketing budget?</div><div class="dh"><b>' + money0(mktTot) + "</b> for " + fmtN(N.tot.leads) + " leads" +
              (lastS ? " · " + (mktTot >= lastS.spend ? "+" : "") + Math.round((mktTot / lastS.spend - 1) * 100) + "% on " + lastS.y + "'s " + money0(lastS.spend) : "") + "</div>" +
              '<table class="ap2-dt"><thead><tr><th>State</th><th class="num">Leads</th><th class="num">$ / lead</th><th class="num">Budget</th></tr></thead><tbody>' + mktLines + "</tbody></table>" +
              '<div class="dx">All advertising, <b>post cards included</b>' + (pcTot ? " — about " + money0(pcTot) + " of it, at last season's usage" : "") + ". " +
              (N.mkt.perJobLast ? "<b>" + money0(mktTot / Math.max(1, N.tot.jobs)) + " a job</b>: what a job cost last season in the states the plan covers."
                                : (N.mkt.measured ? "Priced at the <b>$" + r1(N.mkt.cplActual) + "</b> a lead really cost last season." : "")) +
              "</div>" + go("apFullMkt", "Budget, leads and history") + "</div>" +
          "</div>";
      }

      /* ===================== THE FULL PLAN, STATE BY STATE =====================
         His ask 2026-09-19: "do the full plan by states for foreman - where how many crews we should
         have - then do the plan for sales, and marketing budgets and leads by states". Three tables, all
         read off nextCalc() so they can never disagree with the decisions band or the Next-season card:
         crews by state and month; the sales desk by month with each state's share of its work; leads and
         marketing dollars by state and month (in the month the money is SPENT — leads land a lag-month
         before the move). Every table gets the page's CSV button. */
      function fullPlanHtml() {
        if (!FC.year) return "";
        const N = nextCalc(), PC = postcardBy();
        const mL = ym => MONTH_NAMES[+ym.slice(5, 7)].slice(0, 3);
        const th = (t, cls) => '<th class="' + (cls || "num") + '">' + t + "</th>", td = (v, cls) => '<td class="' + (cls || "num") + '">' + v + "</td>";
        /* MA showed "MA depot" beside 0 foremen and 21 jobs: it has no crew of its own, its pool's
           do the work. A state that carries no foreman at peak names the state that runs it. */
        const POOL_HOME = { NJ: "NJ", NY: "NJ", PA: "PA", DE: "DE", CT: "CT", MA: "CT", RI: "CT", MD: "DE / PA", VA: "DE / PA" };
        const baseOf = r => (r.fmPeak > 0 && POOL_HOME[r.st] === r.st) ? r.st + " depot"
          : "from " + (POOL_HOME[r.st] || "—");
        const dim = '<span class="ap2-dim">—</span>';
        // ---- crews
        const crewRows = N.pools.map(q => N.rows.filter(r => q.states.includes(r.st)).map(r => { const gap = r.fmPeak - r.have;
            return "<tr>" + td("<b>" + esc(r.st) + "</b>", "strong") + td(esc(baseOf(r)), "") +
              N.months.map(ym => { const c = r.cells.find(x => x.ym === ym) || {}; return '<td class="num' + (c.shoulder ? " ap2-sh" : "") + '" title="' + fmtN(c.jobs || 0) + ' jobs">' +
                  (c.jobs ? "<b>" + (c.fm ? c.fm : "&lt;1") + "</b>" : dim) + "</td>"; }).join("") +
              td(r.fmPeak ? "<b>" + r.fmPeak + "</b>" : '<span class="ap2-dim" title="its pool\'s crews run these jobs">run from ' + esc(POOL_HOME[r.st] || "the pool") + "</span>") +
              td(fmtN(r.have)) + td(!r.fmPeak && r.jobs ? '<span class="ap2-dim">—</span>' : gap > 0 ? '<b class="ap2-hire">+' + gap + "</b>" : gap < 0 ? '<span class="ap2-dim">' + gap + " spare</span>" : '<span class="ap2-ok">ok</span>') +
              td(fmtN(r.fmHelpers)) + td(fmtN(r.fmDrivers)) + td(fmtN(r.fmTrucks)) + td(fmtN(r.jobs)) + "</tr>"; }).join("") +
          '<tr class="ap2-pool">' + td("<b>" + esc(q.label) + "</b>", "strong") + td('<span class="ap2-dim">pool · peaks in ' + (q.peakYm ? MONTH_NAMES[+q.peakYm.slice(5, 7)] : "—") + "</span>", "") +
            q.cells.map(c => '<td class="num' + (c.shoulder ? " ap2-sh" : "") + '">' + (c.jobs ? "<b>" + c.need + "</b>" : dim) + "</td>").join("") +
            td("<b>" + q.peak + "</b>") + td(fmtN(q.have) + (q.worked && q.worked !== q.have ? '<small title="foremen whose home was this pool last season, counted once"> · ran ' + fmtN(q.worked) + "</small>" : "")) +
            td((q.hire ? '<b class="ap2-hire">+' + q.hire + "</b>" : '<span class="ap2-ok">covered</span>') +
               (q.hire && q.hireBy ? '<small> by ' + esc(dayLabel(q.hireBy)) + "</small>" : "")) +
            td(fmtN(q.helpers)) + td(fmtN(q.drivers)) + td(fmtN(q.trucks)) + td("") + "</tr>").join("");
        const crewT = '<table data-name="Crews by state and month" class="rs-table ap2-next"><thead><tr>' + th("State", "") + th("Crews run from", "") + N.months.map(ym => th(mL(ym), "num" + (N.core.includes(ym) ? "" : " ap2-sh"))).join("") +
          th("Foremen at peak") + th('Have<small title="foremen who ran jobs here last season"> · ran last season</small>') + th("Hire / spare · by") + th("Helpers") + th("Drivers") + th("Trucks") + th("Season jobs") + "</tr></thead><tbody>" + crewRows +
          '<tr class="ap2-tot">' + td("<b>All states</b>", "strong") + td("", "") + N.months.map(ym => td("<b>" + N.pools.reduce((a, q) => a + ((q.cells.find(c => c.ym === ym) || {}).need || 0), 0) + "</b>", "num" + (N.core.includes(ym) ? "" : " ap2-sh"))).join("") +
          td("<b>" + N.tot.peak + "</b>" + (() => { const busiest = Math.max(0, ...N.core.map(ym => N.pools.reduce((a, q) => a + ((q.cells.find(c => c.ym === ym) || {}).need || 0), 0)));
            return busiest && busiest !== N.tot.peak ? '<small title="each pool peaks in a different month, so the hire total is the sum of those peaks"> · busiest single month ' + busiest + "</small>" : ""; })()) +
          td(fmtN(N.tot.have)) + td(N.tot.hire ? '<b class="ap2-hire">+' + N.tot.hire + "</b>" : "—") + td(fmtN(N.tot.helpers)) + td(fmtN(N.tot.drivers)) + td(fmtN(N.tot.trucks)) + td("<b>" + fmtN(N.tot.jobs) + "</b>") + "</tr></tbody></table>";
        // ---- sales: the desk by month, and whose leads it is working
        const S = N.sales, stLeads = (r, ym) => ((r.cells.find(c => c.ym === ym) || {}).leads_needed) || 0;
        const salesT = '<table data-name="The sales desk by month" class="rs-table ap2-next"><thead><tr>' + th("Leads worked for", "") + S.desk.map(x => th(esc(x.when.slice(0, 3)) + "<small> → " + mL(x.forYm) + " jobs</small>", "num" + (x.shoulder ? " ap2-sh" : ""))).join("") + th("Season leads") + th("Share of the desk") + "</tr></thead><tbody>" +
          N.rows.filter(r => r.leads).map(r => "<tr>" + td("<b>" + esc(r.st) + "</b>", "strong") + S.desk.map(x => '<td class="num' + (x.shoulder ? " ap2-sh" : "") + '">' + (stLeads(r, x.forYm) ? fmtN(stLeads(r, x.forYm)) : dim) + "</td>").join("") +
            td(fmtN(r.leads)) + td(N.tot.leads ? pct(r.leads / N.tot.leads) : "—") + "</tr>").join("") +
          '<tr class="ap2-tot">' + td("<b>All leads</b>", "strong") + S.desk.map(x => td("<b>" + fmtN(x.leads) + "</b>", "num" + (x.shoulder ? " ap2-sh" : ""))).join("") + td("<b>" + fmtN(N.tot.leads) + "</b>") + td("100%") + "</tr>" +
          (S.plan   // ZTZ-180: the plan's desk is 18; the row is the leads each of them works
            ? '<tr class="ap2-pool">' + td("<b>Leads a salesperson</b><small> the plan's desk of " + fmtN(S.plan) + "</small>", "strong") + S.desk.map(x => '<td class="num' + (x.shoulder ? " ap2-sh" : "") + '"><b>' + fmtN(Math.round(x.perRep)) + "</b></td>").join("") +
              td("<b>" + fmtN(S.plan) + " salespeople</b>") + td(S.working != null ? fmtN(S.working) + " working today" : "") + "</tr></tbody></table>"
            : '<tr class="ap2-pool">' + td("<b>Salespeople needed</b>", "strong") + S.desk.map(x => '<td class="num' + (x.shoulder ? " ap2-sh" : "") + '"><b>' + x.reps + "</b></td>").join("") + td("<b>peak " + S.peak + "</b>") + td(fmtN(S.lpr) + " / rep") + "</tr></tbody></table>");
        // ---- marketing: leads to buy and dollars, by state and the month the money is spent
        const cplOf = r => N.mkt.cplOf(r.st);
        const mkT = '<table data-name="Marketing budget by state" class="rs-table ap2-next"><thead><tr>' + th("State", "") + th("$ / lead") + S.desk.map(x => th(esc(x.when.slice(0, 3)), "num" + (x.shoulder ? " ap2-sh" : ""))).join("") + th("Season leads") + th("Leads / job") + th("Marketing") + th('Post cards mailed there<small> 2026 actual</small>') + "</tr></thead><tbody>" +
          N.rows.filter(r => r.leads).map(r => { const cpl = cplOf(r), pc = PC[r.st], pcCost = pc && pc.cards && !pc.unknown ? pc.cost : 0, mk = cpl != null ? r.leads * cpl : null;
            return "<tr>" + td("<b>" + esc(r.st) + "</b>", "strong") + td(cpl != null ? money0(cpl) : "—") +
              S.desk.map(x => { const l = stLeads(r, x.forYm); return '<td class="num' + (x.shoulder ? " ap2-sh" : "") + '" title="' + fmtN(l) + ' leads">' + (l && cpl != null ? money0(l * cpl) : dim) + "</td>"; }).join("") +
              td(fmtN(r.leads)) + td(r.leadsPerJob != null ? '<span title="' + (r.lpjOwn ? "this state's own ratio last season" : "too few jobs here — the company ratio") + '">' + r1(r.leadsPerJob) + (r.lpjOwn ? "" : "*") + "</span>" : "—") +
              td(mk != null ? "<b>" + money0(mk) + "</b>" : "—") + td(pcCost ? '<span class="ap2-dim">' + money0(pcCost) + "</span>" : dim) + "</tr>"; }).join("") +
          (() => { const rowsL = N.rows.filter(r => r.leads), tot = ym => rowsL.reduce((a, r) => a + (cplOf(r) != null ? stLeads(r, ym) * cplOf(r) : 0), 0);
            const mkAll = rowsL.reduce((a, r) => a + (cplOf(r) != null ? r.leads * cplOf(r) : 0), 0), pcAll = rowsL.reduce((a, r) => { const pc = PC[r.st]; return a + (pc && pc.cards && !pc.unknown ? pc.cost : 0); }, 0);
            return '<tr class="ap2-tot">' + td("<b>All states</b>", "strong") + td(N.tot.leads && mkAll ? "$" + r1(mkAll / N.tot.leads) : "") + S.desk.map(x => td("<b>" + money0(tot(x.forYm)) + "</b>", "num" + (x.shoulder ? " ap2-sh" : ""))).join("") + td("<b>" + fmtN(N.tot.leads) + "</b>") + td(N.tot.jobs ? r1(N.tot.leads / N.tot.jobs) : "") + td("<b>" + money0(mkAll) + "</b>") + td('<span class="ap2-dim">' + money0(pcAll) + "</span>") + "</tr>"; })() +
          "</tbody></table>";
        return '<div id="apFull">' +
          '<h3 class="ap2-sech" id="apFullCrew">1 · Crews — where, and how many</h3>' +
          note("Foremen per state and month. The shaded pool rows are what you hire against; the states add up to them. Each foreman carries " + (N.crew.helpers || 0) + " helper, " + (N.crew.drivers || 0) + " driver and " + (N.crew.trucks || 0) + " truck. <b>Have</b> is typed on the " + goLink("apBase", "foreman table") + ". " + go("apMethod", "How this is calculated")) +
          '<div style="overflow-x:auto">' + crewT + "</div>" +
          '<h3 class="ap2-sech" id="apFullSales">2 · Sales — the desk, month by month</h3>' +
          note("Each column is the month the leads are <b>worked</b>, for the jobs a month later. Sales is one desk, so a state is a share of its work, not a team. Shaded columns are the shoulders, outside the season totals. " + go("apMethod", "How this is calculated")) +
          '<div style="overflow-x:auto">' + salesT + "</div>" +
          '<h3 class="ap2-sech" id="apFullMkt">3 · Marketing — leads to buy and the budget, by state</h3>' +
          mktHistoryHtml(N) +
          note("Dollars in the month they are <b>spent</b> (hover a cell for the leads). <b>Leads</b> are every lead, good or bad: forecast jobs × the leads each job took last season (a * marks a state too small for its own ratio)" + (N.mkt.held ? ", lifted " + (Math.round((N.mkt.floorF - 1) * 1000) / 10) + "% so the season is not planned cheaper per job than the last one was" : "") + ". <b>$ / lead</b> is the whole advertising ledger over those leads, so the total is what was really spent, scaled to the jobs; the split between states follows each state's source mix, because no ad spend is recorded by state. <b>Post cards are inside the budget</b> — the last column only shows how much of it they were. <b>Shaded months are the shoulders</b> (" + (planOn() ? "April jobs; the MAX plan's season is May–Sep" : "April and September jobs") + "): shown so the ramp is visible, left out of the season totals on the right.") +
          '<div style="overflow-x:auto">' + mkT + "</div></div>";
      }

      /* WHAT THE SEASON COST BEFORE — the plan beside the ledger (his question 2026-09-19: "compare the
         budgets with previous years budgets, are we decreasing it?"). Same months every year: the months
         the season's leads are bought in. Advertising is the whole ledger (Zip to Zip, post cards
         included); leads are every lead created in those months; jobs are the season's closings. */
      function mktHistory(N) {
        const lag = FC.lead_lag_months || 1, moveM = N.core.map(ym => +ym.slice(5, 7));
        const yrs = []; for (let y = FC.year - 3; y < FC.year; y++) yrs.push(y);
        const pad2 = n => String(n).padStart(2, "0");
        const out = yrs.map(y => { let spend = 0, leads = 0, jobs = 0, seen = 0;
          moveM.forEach(m => { const d = new Date(y, m - 1 - lag, 1), lm = d.getFullYear() + "-" + pad2(d.getMonth() + 1), mm = y + "-" + pad2(m);
            if ((MKT[lm] || {}).ad_spend) seen++;
            spend += (MKT[lm] || {}).ad_spend || 0; leads += (MKT[lm] || {}).leads || 0; jobs += ((CAPM[mm] || {})._national || {}).jobs || 0; });
          return { y, spend, leads, jobs, full: seen === moveM.length }; }).filter(r => r.spend > 0 && r.jobs > 0);
        const planMkt = N.rows.reduce((a, r) => a + (N.mkt.cplOf(r.st) != null ? r.leads * N.mkt.cplOf(r.st) : 0), 0);
        return { rows: out, plan: { y: FC.year, spend: planMkt, leads: N.tot.leads, jobs: N.tot.jobs } };
      }
      function mktHistoryHtml(N) {
        const H = mktHistory(N); if (!H.rows.length) return "";
        const last = H.rows[H.rows.length - 1], P2 = H.plan;
        const chg = (a, b) => (b ? '<span class="' + (a >= b ? "ap2-ok" : "ap2-hire") + '">' + (a >= b ? "+" : "") + Math.round((a / b - 1) * 100) + "%</span>" : "—");
        const td = (v, cls) => '<td class="' + (cls || "num") + '">' + v + "</td>";
        const line = (r, plan) => "<tr" + (plan ? ' class="ap2-pool"' : "") + ">" + td((plan ? "<b>" + r.y + " plan</b>" : String(r.y)) + (r.full === false ? ' <span class="ap2-dim" title="the ledger does not cover every month of this window">partial</span>' : ""), "strong") +
          td(plan ? "<b>" + money0(r.spend) + "</b>" : money0(r.spend)) + td(fmtN(r.leads)) + td(r.leads ? "$" + r1(r.spend / r.leads) : "—") + td(fmtN(r.jobs)) + td(r.jobs ? "<b>" + money0(r.spend / r.jobs) + "</b>" : "—") +
          td(plan ? chg(r.spend, last.spend) : "") + td(plan ? chg(r.jobs, N.mkt.jobsLast || last.jobs) : "") + "</tr>";
        const mo = N.mkt.coreLeadYms.map(m => MONTH_NAMES[+m.slice(5, 7)].slice(0, 3));
        return '<div class="ap2-note" style="margin:0 0 6px"><b>The plan beside what was actually spent.</b> Advertising in the months the season\'s leads are bought (' + esc(mo[0] + "–" + mo[mo.length - 1]) +
          "), the whole ledger, post cards included; leads are every lead created in those months; jobs are that season's closings. " +
          (N.mkt.measured ? "The " + FC.year + " budget is last season's spend carried forward for the forecast jobs — so it moves with the jobs, never below what a job has cost." +
                            (N.mkt.held ? " Built state by state it came to " + money0(N.mkt.builtMkt) + " (" + money0(N.mkt.builtMkt / Math.max(1, N.tot.jobs)) + " a job), only because the states forecast to grow fastest are the ones the attribution calls cheap; that saving is not measured anywhere, so every state's leads are lifted by " + (Math.round((N.mkt.floorF - 1) * 1000) / 10) + "% and the season is held at last season's " + money0(N.mkt.perJobLast) + " of advertising per job." : "")
                          : "The advertising ledger has no spend for last season's lead months, so the budget falls back to the Area Master's attributed cost per lead.") + "</div>" +
          (N.mkt.jobsLast && last.jobs && N.mkt.jobsLast !== last.jobs ? '<div class="ap2-note" style="margin:0 0 6px">The seasons count every closing; the plan covers the states it forecasts, which ran <b>' + fmtN(N.mkt.jobsLast) + "</b> of " + last.y + "'s " + fmtN(last.jobs) + " jobs — <i>Jobs vs last</i> and the per-job floor are measured against those, like for like.</div>" : "") +
          '<table data-name="Advertising, season by season" class="rs-table ap2-next ap2-below-tabs" style="max-width:860px"><thead><tr><th>Season</th><th class="num">Advertising</th><th class="num">Leads</th><th class="num">$ / lead</th><th class="num">Season jobs</th><th class="num">$ per job</th><th class="num">Budget vs last</th><th class="num">Jobs vs last</th></tr></thead><tbody>' +
          H.rows.map(r => line(r, false)).join("") + line(P2, true) + "</tbody></table>";
      }

      function asksHtml() {
        const C2 = inputs.city || {};
        const cityRows = CITYALL || [];
        const nCity = cityRows.length;
        const has = (col) => cityRows.filter(r => r[col] != null && r[col] !== "").length;
        const sum = (col) => cityRows.reduce((a, r) => a + num(r[col]), 0);
        const leadsTot = sum("Leads"), revTot = sum("Revenue");
        const adTot = cityRows.reduce((a, r) => a + adCost(r), 0);
        const adMeas = cityRows.reduce((a, r) => a + adGoogle(r), 0);
        const nMeas = cityRows.filter(adIsMeasured).length;
        const win = C2.window === "season" ? "the last season" : "this year to date";
        const wsAll = (WSALL || []).length;
        const wsNever = (WSALL || []).filter(r => +r["Never A Lead"] === 1).length;
        const baseMiles = (() => { const v = cityRows.map(r => num(r["Miles To Base"])).filter(x => x > 0); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; })();
        const fmAtBase = has("Foremen At Base");
        const chip = (k, t) => '<span class="rs-pill ' + ({ y: "ok", p: "warn", n: "bad" }[k] || "mute") + '">' + t + "</span>";
        const Q = [
          { n: 1, q: "City — one row per area, for planning and for marketing",
            st: ["y", "answered"],
            a: "<b>" + fmtN(nCity) + "</b> cities carry leads in " + win + ", each with its county, its nearest base and its own demand. The plan above decides by state; this table is the detail underneath it.",
            go: "apCityTable" },
          { n: 2, q: "ROI per area",
            st: nMeas ? ["y", "measured"] : adTot > 0 ? ["p", "estimated"] : ["n", "not yet"],
            a: revTot ? "<b>$" + r1(leadsTot ? revTot / leadsTot : 0) + "</b> of revenue per lead across " + fmtN(has("Revenue")) + " cities" +
                 (adTot > 0 ? ", and <b>$" + r1(adTot ? revTot / adTot : 0) + "</b> of revenue per ad dollar across every channel. " +
                   (nMeas ? "Of that spend, <b>" + money0(adMeas) + "</b> on <b>" + fmtN(nMeas) + "</b> cities is what Google Ads charged us; the rest — Angi, Yelp, post cards — is attributed from what each source costs per lead." : "The ad dollar is <b>attributed</b>, not measured.") : ".")
               : "No revenue in this window.",
            go: "apRank" },
          { n: 3, q: "Incoming leads, and which source we are on in that area",
            st: ["y", "answered"],
            a: "<b>" + fmtN(leadsTot) + "</b> leads in " + win + "; the top three sources are named per city on <b>" + fmtN(has("Lead Source Mix")) + "</b> of them.",
            go: "apCityTable" },
          { n: 4, q: "Allocated ad budget per area",
            st: nMeas ? ["y", "measured"] : adTot > 0 ? ["p", "estimated"] : ["n", "not yet"],
            a: "<b>" + money0(adTot) + "</b> for " + win + " across every channel, of which <b>" + money0(adMeas) + "</b> is <b>measured</b> — Google Ads' own charge for " + fmtN(nMeas) + " cities, now 13 months deep. The rest is attributed (leads × the source's cost per lead): Meta reports by region only, and Angi and Yelp price per lead.",
            go: "apBudget" },
          { n: 5, q: "Where the richer areas are, the big houses, where the market is heading",
            st: has("Median Income") ? ["y", "answered"] : ["n", "not yet"],
            a: "Census and Zillow, per city: income on <b>" + fmtN(has("Median Income")) + "</b>, home value on <b>" + fmtN(has("Home Value")) + "</b>, and the share of people who moved in the last year on <b>" + fmtN(has("Mover Rate")) + "</b>. Wealth tier ranks every city into fifths. Not an opinion from a chatbot — published statistics.",
            go: "apCityTable" },
          { n: 6, q: "SEO — where the demand is on the web, and in what volume",
            st: has("Search Volume") ? ["y", "answered"] : ["n", "not yet"],
            a: has("Search Volume") ? "Search volume on <b>" + fmtN(has("Search Volume")) + "</b> cities, summed over the moving phrases that name the city."
                 : "<b>Not answered yet.</b> Google will not run Keyword Planner through our API connection, so the volumes come in as a file from the Planner itself — the upload is at the bottom of this page. Search Console is connected, but it has no city in it: it says what people type to find <i>us</i>, not where the demand is.",
            go: "apKw" },
          { n: 7, q: "Distance from the nearest base",
            st: ["y", "answered"],
            a: baseMiles == null ? "No distances in this window." :
               "Average <b>" + r1(baseMiles) + " miles</b> from a city to its nearest base, straight-line. Today the jobs run <b>" + (DEP.baseline ? r1(DEP.baseline.mi_per_job) + " miles per job" : "—") + "</b> from " + ((DEP.baseline || {}).bases || []).length + " bases" +
               ". The bases are warehouses with storage in them, so the question is where to ADD one, not where to move one — the map carries that.",
            go: "apMap" },
          /* ANSWERED 2026-09-20. The crew sheet always held two bases — the one state a person is
             based in, and the list of states they may be sent to — and only the first was carried
             into the warehouse. The page then ran a borrowing map on top (NY from NJ, DE from PA,
             MA from CT), which showed the same eighteen foremen as thirty-six. Both columns are now
             read: based there, and allowed to work there. */
          { n: 8, q: "How many foremen sit at the nearest base, and who can be sent there",
            st: fmAtBase ? ["y", "answered"] : ["n", "not yet"],
            a: (() => { const byBase = {};
              cityRows.forEach(r => { const b = r["Nearest Base"]; if (!b || byBase[b]) return;
                byBase[b] = { based: num(r["Foremen At Base"]) || 0, can: num(r["Foremen Can Work"]) || 0 }; });
              const ks = Object.keys(byBase).sort((a, b) => byBase[b].can - byBase[a].can);
              const gap = ks.filter(k => byBase[k].can === 0);
              return "Counted for <b>" + fmtN(fmAtBase) + "</b> cities, on both bases the crew sheet keeps: " +
                ks.map(k => "<b>" + esc(k) + "</b> " + byBase[k].based + " based, " + byBase[k].can + " may work").join(" · ") + ". " +
                (gap.length ? "<b>" + gap.map(esc).join(", ") + "</b> has nobody permitted to work there at all. " +
                     "That is a real gap in <b>" + esc(SIS.plan_company || "Zip to Zip") + "</b>'s register and not a reporting one — " +
                     "but it is not a gap in the business: Tuji works Delaware and ran it half-and-half with us this year. " +
                     "What a crew of our own there would buy is the second job of the day, not the first. " + goLink("apSister", "Beside the plan")
                            : "Every base has somebody permitted to work it."); })(),
            go: "apBase" },
          { n: 9, q: "The areas inside our territory where we have done nothing",
            st: wsAll ? ["y", "answered"] : ["n", "not yet"],
            a: wsAll ? "<b>" + fmtN(wsAll) + "</b> zips sit within 35 miles of a base, and <b>" + fmtN(wsNever) + "</b> of them have never sent us a single lead. They are ranked by home value, movers per year and distance."
                     : "The territory list is not built in this window.",
            go: "apWs" },
        ];
        return '<div class="ap2-band" style="margin-top:6px;border-top:0;padding-top:0"><span class="k">The questions</span>'
          + "<h2>What was asked, and what the data answers</h2>"
          + '<span class="clock">Giga\'s nine, 9 September · everything below this is how each number was reached</span></div>'
          + '<div class="ap2-qa">' + Q.map(x =>
              '<div class="ap2-q"><div class="qh"><span class="qn">' + x.n + "</span>" + chip(x.st[0], x.st[1]) + "</div>"
              + '<div class="qq">' + esc(x.q) + '</div><div class="qa">' + x.a + "</div>"
              + '<button type="button" class="ap2-goto" data-goto="' + x.go + '">Show me how ↓</button></div>').join("")
          + "</div>";
      }

      function wireAsks() {
        host.querySelectorAll("button[data-goto]").forEach(b => {
          b.onclick = () => { const el = host.querySelector("#" + b.dataset.goto);
            if (!el) return;
            for (let det = el.closest("details"); det; det = det.parentElement && det.parentElement.closest("details")) det.open = true;   // a section and a reference block inside it are closed until asked for
            /* THE TARGET MAY LIVE IN ANOTHER PANE (2026-09-20). getBoundingClientRect() on a hidden
               element is all zeroes, so the pane is shown BEFORE anything is measured. */
            const pn = el.closest("[data-ap-pane]");
            if (pn && pn.hidden) showPane(pn.dataset.apPane, true);
            /* THE PORTAL SCROLLS AN INNER CONTAINER (.rs-content), and scrollIntoView does not move
               it when the target sits inside a panel that has its own overflow — verified live on
               2026-09-18: the highlight fired, the page stayed put. So the offset is computed and
               that container is scrolled directly; scrollIntoView stays as the fallback. */
            const sc = el.closest(".rs-content") || document.scrollingElement;
            if (sc && sc.scrollHeight > sc.clientHeight + 4) {
              /* AND `scrollTo({behavior:"smooth"})` on that container does nothing either (verified
                 live: the position never moved, while assigning scrollTop jumped straight there).
                 So the glide is animated by hand — one rAF loop, 420ms, ease-out. */
              const from = sc.scrollTop;
              const to = Math.max(0, Math.min(sc.scrollHeight - sc.clientHeight,
                el.getBoundingClientRect().top - sc.getBoundingClientRect().top + from - 90));
              const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
              const t0 = performance.now(), dur = 420;
              let stepped = false;
              const step = now => { stepped = true; const k = still ? 1 : Math.min(1, (now - t0) / dur);
                sc.scrollTop = from + (to - from) * (1 - Math.pow(1 - k, 3));
                if (k < 1) requestAnimationFrame(step); };
              requestAnimationFrame(step);
              // a hidden or throttled tab never runs a frame — land on the target anyway
              setTimeout(() => { if (!stepped) sc.scrollTop = to; }, 250);
            } else el.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
            try { el.setAttribute("tabindex", "-1"); el.focus({ preventScroll: true }); } catch (e) {}
            if (!matchMedia("(prefers-reduced-motion: reduce)").matches) el.style.transition = "box-shadow .4s";
            el.style.boxShadow = "0 0 0 3px var(--brand-glow)"; setTimeout(() => { el.style.boxShadow = ""; }, 1600); };
        });
      }


      /* ===================== EVERY TABLE: PAGED, AND DOWNLOADABLE =====================
         His rule 2026-09-18: "if we have tables - make sure its damn paginated with download
         options". One treatment for the whole page instead of nine hand-built ones: after each
         paint, every `.rs-table` gets a CSV button built from its own rendered rows, and any
         table longer than the page size gets a pager. Rows are HIDDEN, never dropped, so the
         CSV is always the whole table and a re-sort cannot fall out of step with it.
         Opt out where a panel already owns both: `data-noenh` (the city table's own pager and
         full-dataset CSV), `data-nocsv`, `data-nopage` (a deliberate top-N list). */
      const ENH_PAGE = 25;
      function csvCell(x) { let v = String(x == null ? "" : x).replace(/\s+/g, " ").trim();
        if (/^[=+\-@]/.test(v)) v = " " + v; return '"' + v.replace(/"/g, '""') + '"'; }
      function tableCsv(tbl, name) {
        const head = [...tbl.querySelectorAll("thead tr")].slice(-1)[0];
        const cols = head ? [...head.children].map(th => csvCell(th.innerText)) : [];
        const body = [...tbl.querySelectorAll("tbody tr")].filter(tr => !tr.classList.contains("ap2-nodata"))
          .map(tr => [...tr.children].map(td => csvCell(td.innerText)).join(","));
        const blob = new Blob(["\ufeff" + [cols.join(",")].concat(body).join("\r\n")], { type: "text/csv;charset=utf-8" });
        const a = document.createElement("a"); a.href = URL.createObjectURL(blob);
        a.download = ("Seasonal Planning - " + (name || "table") + (inputs.focus ? " - " + inputs.focus : "")).slice(0, 90) + ".csv";
        a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      }
      /* A TABLE NAMES ITS OWN DOWNLOAD (2026-09-20). The name used to be scraped from the nearest
         panel title, so the four tables of the full plan all downloaded under one twelve-word filename
         and any heading renamed tonight would silently rename a file somebody files every season. */
      function tableName(tbl) {
        if (tbl.dataset.name) return tbl.dataset.name;
        const card = tbl.closest(".panel") || tbl.parentElement;
        const det = tbl.closest("details"), sum = det && det.querySelector("summary");
        const t = (card && (card.querySelector(".panel-title") || card.querySelector("h3"))) || sum;
        return (t ? t.innerText : "table").replace(/[\\/:*?"<>|]/g, " ").replace(/\s+/g, " ").trim().slice(0, 60);
      }
      /* THE BAR BELONGS TO ITS TABLE, NOT TO THE BLOCK AROUND IT (2026-09-20).
         `tbl.parentElement` is the right anchor only when the table is the single child of a wrapper.
         Inside #apFull it is the whole section, so the history table's "4 rows · Download CSV" was
         emitted at the TOP of the block, above "1 · Crews" — a bar that names a table nine hundred
         pixels below it. Inside #apRank's grid the bar became a grid ITEM, which is the empty half of
         that panel. And a bar placed outside a node that repaints survives the repaint: every dial
         keystroke rebuilds #apNext and left another bar behind. Now: the closest real wrapper, else a
         lone parent, else the table itself — always inside what repaints — and a sweep removes any bar
         whose table is gone. `_tbl` is what distinguishes our bars from the hand-built pagers. */
      function enhanceTables() {
        host.querySelectorAll(".ap2-tt,.ap2-pager").forEach(n => { if (n._tbl && !n._tbl.isConnected) n.remove(); });
        host.querySelectorAll("table.rs-table").forEach(tbl => {
          if (tbl.closest("[data-noenh]") || tbl.dataset.enh) return;
          tbl.dataset.enh = "1";
          const wrap = tbl.closest(".rs-tablewrap")
            || (tbl.parentElement && tbl.parentElement.children.length === 1 ? tbl.parentElement : tbl);
          const rows = [...tbl.querySelectorAll("tbody tr")].filter(tr => !tr.classList.contains("ap2-nodata"));
          const noCsv = !!tbl.closest("[data-nocsv]"), noPage = !!tbl.closest("[data-nopage]");
          const pages = noPage ? 1 : Math.max(1, Math.ceil(rows.length / ENH_PAGE));
          if (noCsv && pages < 2) return;
          const bar = document.createElement("div"); bar.className = "ap2-tt";
          bar.innerHTML = '<span class="n">' + RS.fmtN(rows.length) + (rows.length === 1 ? " row" : " rows") + "</span>";
          if (!noCsv) { const b = document.createElement("button"); b.className = "rs-btn"; b.type = "button";
            b.textContent = "Download CSV"; b.onclick = () => tableCsv(tbl, tableName(tbl)); bar.appendChild(b); }
          bar._tbl = tbl;
          wrap.parentNode.insertBefore(bar, wrap);
          if (pages < 2) return;
          let page = 0;
          const pager = document.createElement("div"); pager.className = "ap2-pager";
          const draw = () => {
            rows.forEach((tr, i) => { tr.style.display = (i >= page * ENH_PAGE && i < (page + 1) * ENH_PAGE) ? "" : "none"; });
            pager.innerHTML = "<span>page " + (page + 1) + " of " + pages + "</span>"
              + '<button type="button" class="rs-btn" data-pg="prev"' + (page <= 0 ? " disabled" : "") + ">‹ Prev</button>"
              + '<button type="button" class="rs-btn" data-pg="next"' + (page >= pages - 1 ? " disabled" : "") + ">Next ›</button>";
            pager.querySelectorAll("[data-pg]").forEach(b => b.onclick = () => { page += b.dataset.pg === "next" ? 1 : -1; draw(); });
          };
          draw();
          pager._tbl = tbl;
          wrap.parentNode.insertBefore(pager, wrap.nextSibling);
        });
      }

      /* ===================== SEARCH VOLUME — THE KEYWORD PLANNER UPLOAD =====================
         Giga's sixth question, the route that is open to us (2026-09-19). The Ads API will not run
         Keyword Planner for us — the connection is on Explorer access, which has no planning
         services — but the Planner works in the browser for an account admin. So: this panel writes
         the keyword list (four phrases per city, the cities our leads come from), the admin pastes it
         into Keyword Planner and downloads "Plan historical metrics", and the file comes back here.
         Every phrase maps to exactly one city because WE generated it; a keyword that is not ours is
         ignored and counted, never guessed at. Volumes are summed per city and posted to `_kwupload`. */
      const KW_CITIES = 60;
      const kwNorm = t => String(t || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
      /* A city name that repeats inside our own list (Newark NJ and Newark DE) carries its state in EVERY
         phrase — otherwise "movers newark" would be credited to whichever came last. The rest stay as
         people type them, and the Planner's location is set to the eight service states, so
         "movers wilmington" is Delaware's and not North Carolina's. */
      const kwPhrases = (city, st, dup) => dup
        ? ["movers " + city + " " + st, "moving company " + city + " " + st, "moving companies " + city + " " + st, city + " " + st + " movers"]
        : ["movers " + city, "moving company " + city, "moving companies " + city + " " + st, city + " movers"];
      function kwTargets() {
        return CITYYTD.filter(r => r.City && r.State && SERVICE_AREAS.includes(r.State))
          .slice().sort((a, b) => num(b.Leads) - num(a.Leads)).slice(0, KW_CITIES).map(r => ({ city: String(r.City), st: String(r.State) }))
          .map((t, i, all) => Object.assign(t, { dup: all.filter(x => x.city.toLowerCase() === t.city.toLowerCase()).length > 1 }));
      }
      function kwMap() { const m = {}; kwTargets().forEach(t => kwPhrases(t.city, t.st, t.dup).forEach(ph => { m[kwNorm(ph)] = t; })); return m; }
      // "1K – 10K", "10 – 100", "2,400", "880" -> a number; a range takes its midpoint and is flagged
      function kwVolume(v) {
        const one = x => { const m = /([\d.,]+)\s*([KkMm]?)/.exec(String(x)); if (!m) return null;
          const n = parseFloat(m[1].replace(/,/g, "")); return isNaN(n) ? null : n * (/k/i.test(m[2]) ? 1e3 : /m/i.test(m[2]) ? 1e6 : 1); };
        const parts = String(v == null ? "" : v).split(/\s*[–—-]\s*/).map(one).filter(x => x != null);
        if (!parts.length) return null;
        return { n: parts.length > 1 ? Math.round((parts[0] + parts[1]) / 2) : Math.round(parts[0]), range: parts.length > 1 };
      }
      function kwParse(textIn) {
        const lines = String(textIn || "").replace(/^﻿/, "").split(/\r?\n/).filter(l => l.trim());
        const split = l => { if (l.includes("\t")) return l.split("\t"); const out = []; let cur = "", q = false;
          for (const ch of l) { if (ch === '"') q = !q; else if (ch === "," && !q) { out.push(cur); cur = ""; } else cur += ch; } out.push(cur); return out; };
        let kCol = 0, vCol = -1, start = 0;
        for (let i = 0; i < Math.min(lines.length, 12); i++) { const cells = split(lines[i]).map(c => c.trim().toLowerCase());
          const k = cells.findIndex(c => c === "keyword" || c === "keywords"), v = cells.findIndex(c => /avg\.? monthly searches/.test(c));
          if (k >= 0 && v >= 0) { kCol = k; vCol = v; start = i + 1; break; } }
        const map = kwMap(), acc = {}; let used = 0, ignored = 0, ranges = 0;
        lines.slice(start).forEach(l => { const cells = split(l); const t = map[kwNorm(cells[kCol])];
          const vol = kwVolume(vCol >= 0 ? cells[vCol] : cells[cells.length - 1]);
          if (!t || !vol) { ignored++; return; }
          used++; if (vol.range) ranges++;
          const a = acc[t.st + "|" + t.city] = acc[t.st + "|" + t.city] || { state: t.st, city: t.city, volume: 0, kws: [] };
          a.volume += vol.n; a.kws.push(kwNorm(cells[kCol]) + "=" + vol.n); });
        const rows = Object.values(acc).map(a => ({ state: a.state, city: a.city, volume: a.volume, keywords: a.kws.join(", ") })).sort((a, b) => b.volume - a.volume);
        return { rows, used, ignored, ranges, headerFound: vCol >= 0 };
      }
      function kwHtml() {
        const n = CITYYTD.filter(r => r["Search Volume"] != null && r["Search Volume"] !== "").length;
        const list = kwTargets().flatMap(t => kwPhrases(t.city, t.st, t.dup)).join("\n");
        return '<div class="ap2-note" style="line-height:1.75"><b>' + (n ? fmtN(n) + " cities carry a search volume today." : "No search volume on file yet.") + "</b> " +
          "Google will not run Keyword Planner through our API connection, but it works in the browser for an account admin, so the volumes come in as a file, once a season:" +
          "<ol style=\"margin:6px 0 8px 18px;padding:0\"><li>Copy the keyword list below — four phrases for each of the " + KW_CITIES + " cities our leads come from.</li>" +
          "<li>In Google Ads: <b>Tools → Keyword Planner → Get search volume and forecasts</b>, paste. Set <b>Locations</b> to the " + N_STATES + " states we serve (" + SERVICE_AREAS.join(", ") + ") — not the whole country, or Wilmington NC answers for Wilmington DE.</li>" +
          "<li>Open <b>Saved keywords</b>, then download <b>Plan historical metrics</b> (.csv).</li><li>Choose that file here.</li></ol></div>" +
          '<div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:8px">' +
          '<button class="rs-btn" id="apKwCopy" type="button">Copy the ' + fmtN(kwTargets().length * 4) + " keywords</button>" +
          '<label class="rs-btn" style="cursor:pointer">Choose the Keyword Planner file<input type="file" id="apKwFile" accept=".csv,.tsv,.txt" style="display:none"></label>' +
          '<span class="ap2-note" id="apKwMsg" style="margin:0"></span></div>' +
          '<textarea id="apKwList" readonly style="width:100%;height:90px;font:12px/1.5 var(--mono,monospace);border:1px solid var(--line);border-radius:8px;padding:8px;background:var(--panel-2);color:var(--muted)">' + esc(list) + "</textarea>" +
          '<div id="apKwPrev"></div>';
      }
      function wireKw() {
        const msg = host.querySelector("#apKwMsg"), say = (t, bad) => { if (msg) { msg.textContent = t; msg.style.color = bad ? "var(--neg)" : ""; } };
        const cp = host.querySelector("#apKwCopy");
        if (cp) cp.onclick = async () => { const ta = host.querySelector("#apKwList");
          try { await navigator.clipboard.writeText(ta.value); say("copied"); } catch (e) { ta.select(); document.execCommand("copy"); say("copied"); } };
        const fi = host.querySelector("#apKwFile");
        if (fi) fi.onchange = async () => { const f = fi.files && fi.files[0]; if (!f) return;
          const buf = await f.arrayBuffer(), u8 = new Uint8Array(buf);
          // Keyword Planner exports UTF-16 (tab-separated); a re-saved file is usually UTF-8
          const enc = (u8[0] === 0xFF && u8[1] === 0xFE) ? "utf-16le" : (u8[0] === 0xFE && u8[1] === 0xFF) ? "utf-16be" : "utf-8";
          const P2 = kwParse(new TextDecoder(enc).decode(buf)), prev = host.querySelector("#apKwPrev");
          if (!P2.rows.length) { say(P2.headerFound ? "none of our keywords are in that file" : "this does not look like a Keyword Planner export (no “Avg. monthly searches” column)", true); return; }
          prev.innerHTML = '<div class="ap2-note" style="margin:10px 0 6px"><b>' + fmtN(P2.rows.length) + " cities</b> from " + fmtN(P2.used) + " keywords" + (P2.ignored ? " · " + fmtN(P2.ignored) + " lines ignored (not ours, or no volume)" : "") +
            (P2.ranges ? " · <b>" + fmtN(P2.ranges) + " came as a range</b> and took its midpoint — Google shows exact numbers only to accounts that spend" : "") + '.</div>' +
            '<div class="rs-tablewrap"><table data-name="Search volume by city" class="rs-table"><thead><tr><th>City</th><th>St</th><th class="num">Searches / month</th></tr></thead><tbody>' +
            P2.rows.map(r => "<tr><td>" + esc(r.city) + "</td><td>" + esc(r.state) + '</td><td class="num">' + fmtN(r.volume) + "</td></tr>").join("") + "</tbody></table></div>" +
            '<button class="rs-btn" id="apKwSave" type="button" style="margin-top:8px">Save these ' + fmtN(P2.rows.length) + " cities</button>";
          enhanceTables();
          host.querySelector("#apKwSave").onclick = async () => { say("saving…");
            try { const r = await fetch(ZTZ.API + "/api/_kwupload", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + ZTZ.getToken() }, body: JSON.stringify({ rows: P2.rows }) });
              const j = await r.json(); if (!r.ok || j.error) throw new Error(j.error || r.status);
              say("saved " + fmtN(j.written) + " cities — the city table picks them up at the next data refresh"); }
            catch (e) { say("not saved — " + String(e.message || e), true); } };
        };
      }

      /* ===================== THE TUJI TAB (2026-10-09) =====================
         His words: "the planning part for Tuji. we need just area - simple marketing planning part.
         tuji base 100 Miles Radius + our marketing data so if any area sucks right now within that
         area to let the user know. we dont have any planning part more that that for tuji".
         So: the areas within 100 miles of Newark, DE, how each is doing for Tuji, which need
         attention and why. NO crews, desk or budget, and nothing here reaches the Zip-to-Zip plan.
         DELAWARE ONLY since 2026-10-15 (his call: "focus only on single state - DE ... the 100 miles
         area stays but if the state is no longer DE - we are not interested in it") -- the mart keeps
         only DE (TUJI_STATES), so PA / NJ / MD inside the ring are simply not in the rows.
         LAZY: the pane is an empty shell in paint(); tujiShow() reads mart_tuji_area the first time the
         tab opens, so the Zip panes never wait on it. A paint() rebuilds the host and with it the
         shell, so the next show draws again from the rows already read (TJ) -- one read per visit. */
      /* THE RULES THE MART APPLIES, for the sentences that explain them. They MUST equal the TUJI_*
         constants in src/curated.py -- tests/test_tuji_area_mart.py reads both and fails if they drift. */
      const TJ_RULES = {
        radius: 100,
        fallPrior: { County: 8, Zip: 5 }, fallPct: -30,
        convLeads: { County: 20, Zip: 12 }, convShare: 0.6,
        untapShare: 0.25, untapMovers: { County: 2000, Zip: 1000 }, untapTier: { County: 2, Zip: 1 },
        measure: { County: 30, Zip: 15 },
      };
      const TJ_BASE = { name: "Newark, DE", zip: "19711", la: 39.713598, lo: -75.741073 };
      const TJ_FLAGS = [
        { k: "fall", label: "Falling", col: "Flag Falling", why: "Falling Reason",
          act: "Check whether its Angi/Thumbtack/Google targeting or budget changed", none: "No area is falling right now." },
        { k: "conv", label: "Not converting", col: "Flag Not Converting", why: "Not Converting Reason",
          act: "Listen to calls from this area and check pricing", none: "Every area with enough leads books near Tuji's rate." },
        { k: "untap", label: "Untapped", col: "Flag Untapped", why: "Untapped Reason",
          act: "Add it to ad targeting", none: "No strong market is being missed." },
      ];
      const TJ_LEVELS = [["County", "County"], ["Zip", "Zip code"]];
      const TJ_PAGE = 50, TJ_SHOW = 8;
      let TJ = null;                 // { rows, ix: {County, Zip}, geo, base } once the mart is read
      /* the tab's own state, this visit only (nothing persisted -- no localStorage shape to migrate) */
      const TJ_S = { mapLevel: "County", tblLevel: "County", sort: "Leads 12m", desc: true, page: 0, more: {}, pick: null };
      const TJ_COLS = [
        { k: "Name", l: "Area", f: "name" }, { k: "Miles From Base", l: "Miles", f: "n1" }, { k: "Tier", l: "Tier", f: "tier" },
        { k: "Leads 12m", l: "Leads 12 mo", f: "n" }, { k: "Booking Rate", l: "Booked", f: "pct" }, { k: "Jobs 12m", l: "Jobs", f: "n" },
        { k: "Avg Ticket", l: "Avg ticket", f: "$" }, { k: "Leads Last 3m", l: "Last 3 mo", f: "n" },
        { k: "Leads Same 3m Last Year", l: "Year before", f: "n" }, { k: "Leads Change Pct", l: "Change", f: "chg" },
        { k: "Movers Per Year", l: "Movers / yr", f: "n" }, { k: "Leads Per 10k Movers", l: "Leads / 10k movers", f: "n1" },
        { k: "Median Income", l: "Median income", f: "$" }, { k: "Top Source", l: "Top source", f: "t" },
        { k: "_flags", l: "Needs attention", f: "flags" },
      ];
      const tjFlagsOf = r => TJ_FLAGS.filter(f => num(r[f.col]) === 1);
      const tjName = r => r.Level === "Zip" ? r.Zip + " " + (r.City || "") + ", " + r.State : (r.Name || r.County || "") + ", " + r.State;
      const tjPct = v => (v == null || v === "") ? "—" : r1(num(v)) + "%";
      const tjChg = v => (v == null || v === "") ? "—"
        : '<span class="' + (num(v) < 0 ? "ap-tj-dn" : num(v) > 0 ? "ap-tj-up" : "") + '">' + (num(v) > 0 ? "+" : "") + Math.round(num(v)) + "%</span>";
      const tjMix = r => String(r["Source Mix"] || "").split("|").map(p => { const i = p.lastIndexOf("=");
        return i > 0 ? { k: p.slice(0, i), n: num(p.slice(i + 1)) } : null; }).filter(Boolean);
      const tjCount = (n, one, many) => fmtN(n) + " " + (n === 1 ? one : many);
      function tjSeg(attr, items, on) {
        return '<div class="rs-seg ap2-seg-s">' + items.map(([k, l]) => '<button type="button" data-' + attr + '="' + esc(k) + '" class="' + (k === on ? "on" : "") +
          '" aria-pressed="' + (k === on ? "true" : "false") + '">' + esc(l) + "</button>").join("") + "</div>";
      }
      function tjPut(sel, html) { const el = host.querySelector(sel); if (el) el.innerHTML = html; }
      function tjIndex(rows) {
        const ix = { County: {}, Zip: {} }, geo = {};
        rows.forEach(r => { if (!ix[r.Level]) return; ix[r.Level][r["Area Key"]] = r;
          if (r.Level === "County") geo[r.State + "|" + ckey(r.County)] = r; });
        const b = ix.Zip[TJ_BASE.zip];
        return { rows, ix, geo, base: b && num(b.Latitude) ? { la: num(b.Latitude), lo: num(b.Longitude) } : { la: TJ_BASE.la, lo: TJ_BASE.lo } };
      }
      /* Tuji across the 100 miles = its ZIP rows (a county row counts the whole county, so its edge
         counties would double the ring's border zips) -- the same basis the mart's own yardstick uses */
      function tjTotals() {
        const Z = TJ.rows.filter(r => r.Level === "Zip"), s = k => Z.reduce((a, r) => a + num(r[k]), 0);
        const mix = {};
        Z.forEach(r => tjMix(r).forEach(x => { mix[x.k] = (mix[x.k] || 0) + x.n; }));
        const mixN = Object.values(mix).reduce((a, n) => a + n, 0);
        const r0 = TJ.rows[0] || {};
        return { leads: s("Leads 12m"), booked: s("Booked 12m"), jobs: s("Jobs 12m"), rev: s("Revenue 12m"),
                 l3: s("Leads Last 3m"), p3: s("Leads Same 3m Last Year"), book: r0["Tuji Booking Rate"],
                 through: r0["Leads Through"], months: String(r0["Months Compared"] || ""),
                 top: Object.keys(mix).sort((a, b) => mix[b] - mix[a]).slice(0, 3).map(k => ({ k, p: mixN ? mix[k] / mixN : 0 })) };
      }

      function tujiShow() {
        const root = host.querySelector("#apTuji"); if (!root) return;
        if (root._tj) { setTimeout(tjFit, 40); return; }
        root._tj = 1;
        const draw = () => { if (root.isConnected) tjRender(root); };
        if (TJ) { draw(); return; }
        RS.load("tuji_area").then(rows => { TJ = tjIndex(Array.isArray(rows) ? rows : []); draw(); })
          .catch(e => {
            root._tj = 0;                   // a failed read is retried the next time the tab opens
            const msg = String(e && e.message || e || "");
            root.innerHTML = '<div class="panel">' + (/403|permitted|forbidden/i.test(msg)
              ? "Your access does not reach Tuji’s area table yet (mart_tuji_area) — ask Tornike to grant <b>Seasonal Planning</b> again."
              : /1146|doesn.t exist|not found|404/i.test(msg)
              ? "Tuji’s area table (mart_tuji_area) is not built yet — it builds with the next data refresh."
              : "Tuji’s areas (mart_tuji_area) could not be read: " + esc(msg)) + "</div>";
          });
      }
      function tjRender(root) {
        if (!TJ.rows.length) {
          root.innerHTML = '<div class="panel">Tuji’s area table (mart_tuji_area) is empty — it builds with the next data refresh.</div>';
          return;
        }
        root.innerHTML = tjHeadHtml() +
          '<div id="apTjBar">' + tjBarHtml() + "</div>" +
          '<div class="ap-tj-grid"><div id="apTjMap" class="ap2-mapbox"></div>' +
            '<div id="apTjSide" class="ap3-det" aria-live="polite">' + tjSideHtml() + "</div></div>" +
          '<div id="apTjNeed">' + tjNeedHtml() + "</div>" +
          '<div id="apTjAll">' + tjTableHtml() + "</div>" +
          tjHowHtml();
        tjWire(root);
        tjMap(root);
      }

      function tjHeadHtml() {
        const T = tjTotals();
        const kpi = (v, l, s) => '<div class="ap3-kpi"><b>' + v + "</b><span>" + l + "</span>" + (s ? "<small>" + s + "</small>" : "") + "</div>";
        const qtr = T.months.split(" vs ")[0];
        return '<div class="ap-tj-head"><h2>Tuji · marketing in Delaware, within 100 miles of Newark</h2>' +
          "<p>Every Delaware county and zip code within 100 miles of Tuji’s base, how each one did for Tuji over the last 12 months, " +
          "and which need attention now — and why. Tuji’s own leads and jobs; nothing on this tab is in the Zip to Zip plan.</p></div>" +
          '<div class="ap3-kpis ap-tj-kpis">' +
            kpi(fmtN(T.leads), "Leads · 12 months", "through " + esc(dayLabel(T.through)) +
              (qtr ? " · " + esc(qtr) + ": " + fmtN(T.l3) + " vs " + fmtN(T.p3) + " a year before" : "")) +
            kpi(tjPct(T.book), "Booking rate", fmtN(T.booked) + " leads confirmed") +
            kpi(fmtN(T.jobs), "Jobs · 12 months", money0(T.rev) + " billed") +
            kpi(T.jobs ? money0(T.rev / T.jobs) : "—", "Average ticket", "per job") +
            '<div class="ap3-kpi ap-tj-mix"><span>Where the leads come from</span>' +
              T.top.map(x => "<div><em>" + esc(x.k) + "</em><b>" + Math.round(100 * x.p) + "%</b></div>").join("") + "</div>" +
          "</div>";
      }
      function tjBarHtml() {
        const TC = tierColors();
        const sw = (band, label) => '<span class="ap2-mk"><span class="ap2-sw" style="background:' + (TC[band] || TC.grey) + '"></span>' + esc(label) + "</span>";
        return '<div class="ap3-bar"><label>Show</label>' + tjSeg("tjlvl", TJ_LEVELS, TJ_S.mapLevel) +
            '<span id="apTjStat" class="ap-tj-stat"></span></div>' +
          '<div class="ap2-mapkey">' + ["t1", "t2", "t3", "t4"].map(b => sw(b, TIER_LABEL[b])).join("") + sw("grey", "Not rated") +
            '<span class="ap2-mk"><span class="ap2-sw ap-tj-sw-f"></span>Needs attention</span>' +
            '<span class="ap2-mk"><span class="ap2-sw ap-tj-sw-r"></span>Tuji’s base · 100 miles</span></div>';
      }
      function tjSideHtml() {
        const TC = tierColors();
        const kv = (l, v, sub) => '<div class="kv"><span>' + l + (sub ? "<small>" + sub + "</small>" : "") + "</span><b>" + v + "</b></div>";
        const p = TJ_S.pick, r = p && TJ.ix[p.level] ? TJ.ix[p.level][p.key] : null;
        if (!r) {
          const lvl = TJ_S.mapLevel, R = TJ.rows.filter(x => x.Level === lvl);
          const by = t => R.filter(x => num(x.Tier) === t).length;
          return '<div class="dh"><b>Tuji’s Delaware</b><span>' + tjCount(TJ.rows.filter(x => x.Level === "County").length, "county", "counties") +
              " · " + tjCount(TJ.rows.filter(x => x.Level === "Zip").length, "zip code", "zip codes") + "</span></div>" +
            '<div class="why" style="margin-top:8px">Click an area on the map, or a row below, for its numbers and why it is flagged.</div>' +
            '<div class="sec">' + (lvl === "Zip" ? "Zip codes" : "Counties") + " by tier</div>" +
            [1, 2, 3, 4, 0].map(t => kv('<i class="ap-tj-tchip t' + t + '" style="background:' + (TC[TIER_BAND(t)] || TC.grey) + '">' + (t ? "T" + t : "–") + "</i> " +
              esc(t ? TIER_LABEL[TIER_BAND(t)].replace(/^Tier \d · /, "") : "Not rated"), fmtN(by(t)))).join("") +
            '<div class="sec">Needs attention</div>' +
            TJ_FLAGS.map(f => kv(esc(f.label), tjCount(R.filter(x => num(x[f.col]) === 1).length, lvl === "Zip" ? "zip" : "county", lvl === "Zip" ? "zips" : "counties"))).join("");
        }
        const band = TIER_BAND(num(r.Tier)), L12 = num(r["Leads 12m"]), mix = tjMix(r), mixN = mix.reduce((a, x) => a + x.n, 0);
        const fl = tjFlagsOf(r);
        const med = r["Measured Median Per 10k"];
        return '<button type="button" class="ap3-back" data-tjback="1">← All areas</button>' +
          '<div class="dh"><b>' + esc(tjName(r)) + "</b><span>" + (r.Level === "Zip" ? "Zip code · " + esc(r.County || "") + " County" : "County") +
            " · " + r1(num(r["Miles From Base"])) + " mi from Newark</span></div>" +
          '<div class="tierline"><i style="background:' + (TC[band] || TC.grey) + '"></i>' + esc(TIER_LABEL[band]) + "</div>" +
          '<div class="why">' + esc(r["Tier Reason"] || "") + "</div>" +
          fl.map(f => '<div class="ap-tj-flag"><b>' + esc(f.label) + "</b><span>" + esc(r[f.why] || "") + "</span><small>What to do: " + esc(f.act) + "</small></div>").join("") +
          '<div class="sec">Tuji here · last 12 months</div>' +
          kv("Leads", fmtN(L12)) +
          kv("Booked", L12 ? fmtN(num(r["Booked 12m"])) + " · " + tjPct(r["Booking Rate"]) : "—", "Tuji across Delaware: " + tjPct(r["Tuji Booking Rate"])) +
          kv("Jobs", fmtN(num(r["Jobs 12m"]))) +
          kv("Billed", money0(num(r["Revenue 12m"])), r["Avg Ticket"] != null ? money0(num(r["Avg Ticket"])) + " a job" : "") +
          (mix.length ? kv("Sources", mix.slice(0, 3).map(x => esc(x.k) + " " + Math.round(100 * x.n / (mixN || 1)) + "%").join(" · ")) : "") +
          '<div class="sec">' + esc(String(r["Months Compared"] || "Last 3 months vs a year before")) + "</div>" +
          kv("Leads, last 3 months", fmtN(num(r["Leads Last 3m"]))) +
          kv("Same months a year before", fmtN(num(r["Leads Same 3m Last Year"]))) +
          kv("Change", tjChg(r["Leads Change Pct"])) +
          '<div class="sec">The market</div>' +
          kv("People", r.Population != null ? fmtN(num(r.Population)) : "—") +
          kv("Move a year", r["Movers Per Year"] != null ? fmtN(num(r["Movers Per Year"])) : "—") +
          kv("Tuji leads per 10,000 movers", r["Leads Per 10k Movers"] != null ? r1(num(r["Leads Per 10k Movers"])) : "—",
             med != null ? "median where Tuji is measured: " + r1(num(med)) : "") +
          kv("Median income", r["Median Income"] != null ? money0(num(r["Median Income"])) : "—") +
          kv("Home value", r["Home Value"] != null ? money0(num(r["Home Value"])) : "—") +
          kv("Own their home", r["Owner Share Pct"] != null ? r1(num(r["Owner Share Pct"])) + "%" : "—") +
          '<div class="sec">Scores</div>' +
          kv("Market score", r["Market Score"] != null ? r1(num(r["Market Score"])) + " · Tier " + fmtN(num(r["Market Tier"])) : "—", "income, home value, ownership") +
          kv("Data score", r["Data Score"] != null && r["Data Tier"] != null ? r1(num(r["Data Score"])) + " · Tier " + fmtN(num(r["Data Tier"])) : "not measured",
             "distance, booking, ticket, cubic feet");
      }

      /* WHAT NEEDS ATTENTION, by reason: counties first, then zip codes, the biggest first -- the
         steepest fall, the most leads not booking, the most movers we never hear from */
      function tjNeedHtml() {
        const order = {
          fall: (a, b) => (num(b["Leads Same 3m Last Year"]) - num(b["Leads Last 3m"])) - (num(a["Leads Same 3m Last Year"]) - num(a["Leads Last 3m"])),
          conv: (a, b) => num(b["Leads 12m"]) - num(a["Leads 12m"]),
          untap: (a, b) => num(b["Movers Per Year"]) - num(a["Movers Per Year"]),
        };
        const row = (r, f) => '<button type="button" class="ap-tj-row" data-tjgo="' + esc(r.Level + "|" + r["Area Key"]) + '">' +
          '<span class="n">' + esc(tjName(r)) + "<small>" + (r.Level === "Zip" ? "zip" : "county") + "</small></span>" +
          '<span class="r">' + esc(r[f.why] || "") + "</span></button>";
        const more = (n, key) => n <= TJ_SHOW ? ""
          : '<button type="button" class="ap-tj-more" data-tjmore="' + key + '">' + (TJ_S.more[key] ? "Show the first " + TJ_SHOW : "Show all " + fmtN(n)) + "</button>";
        const part = (R, f, lvl, label) => { if (!R.length) return "";
          const key = f.k + lvl, shown = TJ_S.more[key] ? R : R.slice(0, TJ_SHOW);
          return '<div class="lv">' + label + '</div><div class="rows">' + shown.map(r => row(r, f)).join("") + "</div>" + more(R.length, key); };
        let nC = 0, nZ = 0;
        TJ.rows.forEach(r => { if (!tjFlagsOf(r).length) return; if (r.Level === "County") nC++; else nZ++; });
        const grp = f => {
          const C = TJ.rows.filter(r => r.Level === "County" && num(r[f.col]) === 1).sort(order[f.k]);
          const Z = TJ.rows.filter(r => r.Level === "Zip" && num(r[f.col]) === 1).sort(order[f.k]);
          /* a kind's row: how many, what it is, what to do about it -- then the areas it names */
          return '<section class="ap-tj-grp"><div class="h"><span class="cnt">' + fmtN(C.length + Z.length) + "</span><b>" + esc(f.label) + "</b><span>" +
              tjCount(C.length, "county", "counties") + " · " + tjCount(Z.length, "zip", "zips") + "</span></div>" +
            (!C.length && !Z.length ? '<div class="none">' + esc(f.none) + "</div>"
              : '<div class="act">What to do: ' + esc(f.act) + "</div>" + part(C, f, "C", "Counties") + part(Z, f, "Z", "Zip codes")) + "</section>";
        };
        return '<div class="ap-tj-sech"><h3>Needs attention</h3><span>' + tjCount(nC, "county", "counties") + " and " +
            tjCount(nZ, "zip code", "zip codes") + " are flagged for at least one reason. Click one to find it on the map.</span></div>" +
          '<div class="ap-tj-need">' + TJ_FLAGS.map(grp).join("") + "</div>";
      }

      /* ALL AREAS: one level at a time, sortable, 50 rows a page; the CSV carries every row and column */
      function tjSorted(lvl) {
        const k = TJ_S.sort, dir = TJ_S.desc ? -1 : 1;
        const val = r => k === "_flags" ? tjFlagsOf(r).length : r[k];
        return TJ.rows.filter(r => r.Level === lvl).slice().sort((a, b) => {
          const x = val(a), y = val(b), ex = x == null || x === "", ey = y == null || y === "";
          if (ex || ey) return ex === ey ? 0 : ex ? 1 : -1;           // blanks last, either direction
          const nx = parseFloat(x), ny = parseFloat(y);
          const c = (k !== "Name" && k !== "Top Source" && !isNaN(nx) && !isNaN(ny)) ? nx - ny : String(x).localeCompare(String(y));
          return c * dir || num(b["Leads 12m"]) - num(a["Leads 12m"]);
        });
      }
      function tjCell(c, r) {
        const v = r[c.k];
        if (c.f === "name") return "<td><b>" + esc(r.Level === "Zip" ? r.Zip + " " + (r.City || "") : r.Name) + "</b><small>" + esc(r.Level === "Zip" ? (r.County || "") + ", " + r.State : r.State) + "</small></td>";
        if (c.f === "tier") { const t = num(v), TC = tierColors();
          return '<td><i class="ap-tj-tchip t' + t + '" style="background:' + (TC[TIER_BAND(t)] || TC.grey) + '" title="' + esc(r["Tier Reason"] || "") + '">' + (t ? "T" + t : "–") + "</i>" +
            "<small>" + esc(r["Tier Source"] || "") + "</small></td>"; }
        if (c.f === "flags") return "<td>" + tjFlagsOf(r).map(f => '<span class="rs-pill warn ap-tj-fchip" title="' + esc(r[f.why] || "") + '">' + esc(f.label) + "</span>").join("") + "</td>";
        if (c.f === "t") return "<td>" + esc(v == null ? "—" : v) + "</td>";
        const out = v == null || v === "" ? "—" : c.f === "n" ? fmtN(num(v)) : c.f === "n1" ? r1(num(v)) : c.f === "pct" ? tjPct(v)
          : c.f === "$" ? money0(num(v)) : c.f === "chg" ? tjChg(v) : esc(v);
        return '<td class="num">' + out + "</td>";
      }
      function tjTableHtml() {
        const lvl = TJ_S.tblLevel, R = tjSorted(lvl), pages = Math.max(1, Math.ceil(R.length / TJ_PAGE));
        TJ_S.page = Math.min(Math.max(0, TJ_S.page), pages - 1);
        const P = R.slice(TJ_S.page * TJ_PAGE, (TJ_S.page + 1) * TJ_PAGE);
        const right = c => c.f !== "name" && c.f !== "tier" && c.f !== "flags" && c.f !== "t";
        return '<div class="ap-tj-sech"><h3>All areas</h3><span>' + tjCount(R.length, lvl === "Zip" ? "zip code" : "county", lvl === "Zip" ? "zip codes" : "counties") +
            " in Delaware within 100 miles · click a column to sort, a row to find it on the map</span></div>" +
          '<div class="ap-tj-bar"><div class="ap3-bar" style="margin:0"><label>Show</label>' + tjSeg("tjtlvl", TJ_LEVELS, lvl) + "</div>" +
            '<span class="sp"></span><button type="button" class="rs-btn" id="apTjCsv">Download CSV</button></div>' +
          '<div class="rs-tablewrap ap-tj-tbl" data-noenh="1"><table class="rs-table" data-name="Tuji areas"><thead><tr>' +
            TJ_COLS.map(c => { const on = TJ_S.sort === c.k;
              return '<th class="' + (right(c) ? "num" : "") + '" aria-sort="' + (on ? (TJ_S.desc ? "descending" : "ascending") : "none") + '">' +
                '<button type="button" class="ap-tj-th' + (on ? " on" : "") + '" data-tjsort="' + esc(c.k) + '">' + esc(c.l) + (on ? (TJ_S.desc ? " ↓" : " ↑") : "") + "</button></th>"; }).join("") +
          "</tr></thead><tbody>" +
            P.map(r => '<tr data-tjgo="' + esc(r.Level + "|" + r["Area Key"]) + '">' + TJ_COLS.map(c => tjCell(c, r)).join("") + "</tr>").join("") +
          "</tbody></table></div>" +
          (pages > 1 ? '<div class="ap2-pager"><span>page ' + (TJ_S.page + 1) + " of " + pages + "</span>" +
            '<button type="button" class="rs-btn" data-tjpg="prev"' + (TJ_S.page <= 0 ? " disabled" : "") + ">‹ Prev</button>" +
            '<button type="button" class="rs-btn" data-tjpg="next"' + (TJ_S.page >= pages - 1 ? " disabled" : "") + ">Next ›</button></div>" : "");
      }
      function tjCsv() {
        const cols = RS.DATASETS.tuji_area.cols.slice(), R = tjSorted(TJ_S.tblLevel);
        const cell = x => { let s = String(x == null ? "" : x); if (/^[=+\-@]/.test(s)) s = " " + s;
          return '"' + s.replace(/"/g, '""') + '"'; };
        const lines = [cols.map(cell).join(",")].concat(R.map(r => cols.map(c => cell(r[c])).join(",")));
        const blob = new Blob(["﻿" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
        const a = document.createElement("a"); a.href = URL.createObjectURL(blob);
        a.download = "Tuji Delaware areas - " + (TJ_S.tblLevel === "Zip" ? "zip codes" : "counties") + ".csv"; a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      }
      function tjHowHtml() {
        const r0 = TJ.rows[0] || {}, R = TJ_RULES;
        const med = lvl => { const r = TJ.rows.find(x => x.Level === lvl && x["Measured Median Per 10k"] != null); return r ? r1(num(r["Measured Median Per 10k"])) : "—"; };
        return '<details class="ap2-ref ap-tj-how"><summary>How this is calculated<small>windows, tiers, the three flags</small></summary><div class="panel ap2-note">' +
          "<h4>The area</h4>Every <b>Delaware</b> county and zip code whose centre is within <b>" + R.radius + " straight-line miles</b> of Tuji’s base, zip " +
            TJ_BASE.zip + " in Newark, DE. A county counts all of its zip codes and its centre is weighted by population. " +
            "Areas in other states are left out even inside the " + R.radius + " miles — Pennsylvania, New Jersey and Maryland are not looked at here, and every comparison below is against Delaware." +
          "<h4>The numbers</h4><ul><li><b>Leads</b>: Tuji leads by create date, by the move’s pickup zip, in the 12 months through " + esc(dayLabel(r0["Leads Through"])) +
            " (Tuji’s newest lead). Leads with no address are left out.</li>" +
            "<li><b>Booked</b>: the lead’s status is Confirmed. <b>Jobs</b> and <b>billed</b>: Tuji closings (last encounter) in the same 12 months, placed by the lead’s pickup zip.</li>" +
            "<li><b>Last 3 months</b>: the last three full calendar months, against the same three months a year before (" + esc(String(r0["Months Compared"] || "")) + ").</li>" +
            "<li><b>The market</b>: people, movers a year, income and home ownership from the Census (ACS), home value from Zillow.</li></ul>" +
          "<h4>The tier — the same method as the Zip to Zip map, on Tuji’s numbers</h4><ul>" +
            "<li><b>Measured</b> when the area has at least " + R.measure.County + " leads (county) or " + R.measure.Zip + " (zip) in 12 months: a 0–100 score from the distance to Newark (30), " +
              "the booking rate (30), the average ticket (25) and cubic feet (15), each pulled toward Tuji’s average where the evidence is thin. Tier 1 from 72, Tier 2 from 64, Tier 3 from 56, else Tier 4.</li>" +
            "<li><b>Market</b> otherwise: median income (45%), home value (35%) and home ownership (20%), each ranked against the other Delaware areas inside the 100 miles. Tier 1 from 80, Tier 2 from 55, Tier 3 from 30, else Tier 4.</li>" +
            "<li><b>Not rated</b>: too few leads and no Census figures (PO boxes, single buildings).</li></ul>" +
          "<h4>Needs attention — any of three reasons</h4><ul>" +
            "<li><b>Falling</b>: at least " + R.fallPrior.County + " leads (county) or " + R.fallPrior.Zip + " (zip) in those three months a year ago, and down " + Math.abs(R.fallPct) + "% or more.</li>" +
            "<li><b>Not converting</b>: at least " + R.convLeads.County + " leads (county) or " + R.convLeads.Zip + " (zip) in 12 months, booking under " + R.convShare +
              " × Tuji’s rate across Delaware (" + tjPct(r0["Tuji Booking Rate"]) + ").</li>" +
            "<li><b>Untapped</b>: a strong market — a Tier 1–" + R.untapTier.County + " county with at least " + fmtN(R.untapMovers.County) +
              " movers a year, or a Tier " + R.untapTier.Zip + " zip code with at least " + fmtN(R.untapMovers.Zip) + " — sending fewer than " + Math.round(100 * R.untapShare) + "% of the leads per 10,000 movers that Tuji’s measured areas get (their median: " +
              med("County") + " for counties, " + med("Zip") + " for zip codes).</li></ul>" +
          "</div></details>";
      }

      /* ONE DELEGATED HANDLER on the tab's own root, which paint() replaces wholesale -- so nothing
         accumulates on the shell's shared #content (the trap the input handler below documents) */
      function tjWire(root) {
        root.onclick = e => {
          const t = e.target.closest("[data-tjlvl],[data-tjtlvl],[data-tjsort],[data-tjpg],[data-tjmore],[data-tjgo],[data-tjback],#apTjCsv");
          if (!t || !root.contains(t)) return;
          const d = t.dataset;
          if (t.id === "apTjCsv") { tjCsv(); return; }
          if (d.tjlvl) { tjLevel(d.tjlvl); return; }
          if (d.tjtlvl) { if (TJ_S.tblLevel !== d.tjtlvl) { TJ_S.tblLevel = d.tjtlvl; TJ_S.page = 0; tjPut("#apTjAll", tjTableHtml()); } return; }
          if (d.tjsort) { if (TJ_S.sort === d.tjsort) TJ_S.desc = !TJ_S.desc; else { TJ_S.sort = d.tjsort; TJ_S.desc = d.tjsort !== "Name"; }
            TJ_S.page = 0; tjPut("#apTjAll", tjTableHtml()); const b = host.querySelector('#apTjAll [data-tjsort="' + CSS.escape(d.tjsort) + '"]'); if (b) b.focus(); return; }
          if (d.tjpg) { TJ_S.page += d.tjpg === "next" ? 1 : -1; tjPut("#apTjAll", tjTableHtml()); return; }
          if (d.tjmore) { TJ_S.more[d.tjmore] = !TJ_S.more[d.tjmore]; tjPut("#apTjNeed", tjNeedHtml()); return; }
          if (d.tjback) { TJ_S.pick = null; tjPut("#apTjSide", tjSideHtml()); const bx = host.querySelector("#apTjMap"); if (bx && bx._tjMark) bx._tjMark(); return; }
          if (d.tjgo) { const i = d.tjgo.indexOf("|"); tjPick(d.tjgo.slice(0, i), d.tjgo.slice(i + 1), true); }
        };
      }
      function tjLevel(lvl) {
        if (TJ_S.mapLevel === lvl) return;
        TJ_S.mapLevel = lvl;
        tjPut("#apTjBar", tjBarHtml());
        if (!TJ_S.pick) tjPut("#apTjSide", tjSideHtml());
        const box = host.querySelector("#apTjMap"); if (box && box._tjApply) box._tjApply();
      }
      /* a click on the map shows the area's sheet; a click in a list ALSO brings the map to it */
      function tjPick(level, key, fromList) {
        if (!TJ.ix[level] || !TJ.ix[level][key]) return;
        TJ_S.pick = { level, key };
        tjPut("#apTjSide", tjSideHtml());
        const box = host.querySelector("#apTjMap"); if (!box) return;
        if (fromList) {
          tjLevel(level);
          if (box._tjFocus) box._tjFocus(level, key);
          const grid = box.closest(".ap-tj-grid"), sc = host.closest(".rs-content") || document.scrollingElement;
          if (grid && sc) sc.scrollTop = Math.max(0, grid.getBoundingClientRect().top - (sc === document.scrollingElement ? 0 : sc.getBoundingClientRect().top) + sc.scrollTop - 70);
        }
        if (box._tjMark) box._tjMark();
      }
      /* Leaflet measured a 0x0 box if the pane was hidden when the map was built: measure again, and
         frame the areas (Delaware since 2026-10-15; the whole 100-mile ring before) -- on every show
         until the reader moves the map himself (a frame taken while the layout was still settling is
         corrected by the next call, never kept) */
      function tjFit() {
        const box = host.querySelector("#apTjMap");
        if (!box || !box._map || !box.clientWidth || !box.clientHeight) return;
        box._map.invalidateSize();
        if (box._tjMoved) return;
        box._tjFitting = 1;
        const pts = TJ.rows.filter(r => r.Level === "Zip" && num(r.Latitude) && num(r.Longitude)).map(r => [num(r.Latitude), num(r.Longitude)]);
        box._map.fitBounds(pts.length > 1 ? L.latLngBounds(pts).pad(0.08)
          : L.latLng(TJ.base.la, TJ.base.lo).toBounds(2 * TJ_RULES.radius * MI_PER_M), { padding: [6, 6], animate: false });
        box._tjFitting = 0;
      }
      /* THE MAP: the Map tab's ground (baseTiles), its county shapes (counties8.geojson via ensureGeo),
         its zip shapes (zips-<ST>.json, cached on the host and shared with the Map tab) and its tier
         palette (tierColors). Built once per render; the level switch only swaps layers. */
      function tjMap(root) {
        const box = root.querySelector("#apTjMap"); if (!box || box._tjb) return;
        box._tjb = 1;
        ensureLeaflet(() => ensureGeo(() => {
          if (!box.isConnected || box._map) return;
          const m = L.map(box, { scrollWheelZoom: true, zoomSnap: 1, zoomDelta: 1, wheelPxPerZoomLevel: 110, attributionControl: false });
          m.setView([TJ.base.la, TJ.base.lo], 8);        // must precede any layer: polygons project on add
          box._map = m;
          /* the reader moved it: from now on a show only re-measures, it never re-frames */
          m.on("dragstart", () => { box._tjMoved = 1; });
          m.on("zoomstart", () => { if (!box._tjFitting) box._tjMoved = 1; });
          baseTiles(m);
          const TC = tierColors(), INK = tok("--ink"), BG = tok("--bg"), WARN = tok("--warn"), RULE = tok("--line-2");
          const topPane = m.createPane("apTjTop"); topPane.style.zIndex = 450; topPane.style.pointerEvents = "none";
          const flagPane = m.createPane("apTjFlags"); flagPane.style.zIndex = 455; flagPane.style.pointerEvents = "none";
          const fillOf = r => { const band = TIER_BAND(num(r && r.Tier));
            return { fillColor: TC[band] || TC.grey, fillOpacity: band === "grey" ? .28 : band === "t2" ? .72 : .62 }; };
          const isPick = r => !!(TJ_S.pick && r && TJ_S.pick.level === r.Level && TJ_S.pick.key === r["Area Key"]);
          const glance = r => { const band = TIER_BAND(num(r.Tier)), fl = tjFlagsOf(r), L12 = num(r["Leads 12m"]);
            return '<div class="ap2-tip ap3-glance"><b>' + esc(tjName(r)) + '</b><div class="t">' + esc(TIER_LABEL[band]) + " · " + r1(num(r["Miles From Base"])) + " mi from Newark</div>" +
              '<div class="g3"><span>Leads<b>' + fmtN(L12) + "</b><small>12 mo</small></span><span>Booked<b>" + (L12 ? tjPct(r["Booking Rate"]) : "—") +
              "</b><small>of leads</small></span><span>Jobs<b>" + fmtN(num(r["Jobs 12m"])) + "</b><small>12 mo</small></span></div>" +
              (fl.length ? '<div class="w">Needs attention: ' + fl.map(f => esc(f.label.toLowerCase())).join(", ") + "</div>" : "") +
              '<div class="hint">Click for the full sheet</div></div>'; };
          /* a layer's look = its tier fill, plus an ink outline while its area is the one picked */
          const styleOf = r => Object.assign(
            isPick(r) ? { color: INK, weight: 3, opacity: 1 } : { color: RULE, weight: r && r.Level === "Zip" ? .4 : .7, opacity: .8 },
            { lineJoin: "round" }, fillOf(r));
          const wire = (lyr, r) => {
            lyr._tjRow = r;
            lyr.bindTooltip(() => glance(r), { sticky: true, className: "ap2-tipwrap", opacity: 1 });
            lyr.on("click", () => tjPick(r.Level, r["Area Key"], false));
            lyr.on("mouseover", () => lyr.setStyle({ weight: 2.4, color: INK, opacity: 1 }));
            lyr.on("mouseout", () => lyr.setStyle(styleOf(r)));
          };
          /* NEEDS ATTENTION = THE WARN COLOUR, ON A HALO. Tier 3's golden yellow sits close to the warn
             amber, so a bare amber line would vanish on it: a background-coloured halo goes under it. */
          /* A ZIP IS A FEW PIXELS WIDE ZOOMED OUT (first render: 400-odd flagged zips at full weight
             turned the ring into one amber scribble), so a zip's line follows the zoom; a county's does not */
          const flagW = (zipLvl, halo) => { const z = m.getZoom();
            const w = !zipLvl ? 2.8 : z <= 7 ? 0.9 : z <= 8 ? 1.3 : z <= 10 ? 2 : 2.6;
            return halo ? (zipLvl ? w + 1.8 : 6) : w; };
          const flagLines = (feats, renderer, zipLvl) => {
            const fc = { type: "FeatureCollection", features: feats };
            const halo = L.geoJSON(fc, { pane: "apTjFlags", renderer, interactive: false,
              style: { color: BG, weight: flagW(zipLvl, true), opacity: .9, fill: false, lineJoin: "round" } });
            const line = L.geoJSON(fc, { pane: "apTjFlags", renderer, interactive: false,
              style: { color: WARN, weight: flagW(zipLvl, false), opacity: 1, fill: false, lineJoin: "round" } });
            const g = L.layerGroup([halo, line]);
            g._reweigh = () => { halo.setStyle({ weight: flagW(zipLvl, true) }); line.setStyle({ weight: flagW(zipLvl, false) }); };
            return g; };

          /* ---- counties: the Map tab's 327 shapes, only those the mart has inside the ring ---- */
          const ckOf = f => f.properties.st + "|" + f.properties.key;
          const cFeats = ((GEO && GEO.features) || []).filter(f => TJ.geo[ckOf(f)]);
          const county = L.geoJSON({ type: "FeatureCollection", features: cFeats }, {
            style: f => styleOf(TJ.geo[ckOf(f)]), onEachFeature: (f, lyr) => wire(lyr, TJ.geo[ckOf(f)]) });
          const cFlags = flagLines(cFeats.filter(f => tjFlagsOf(TJ.geo[ckOf(f)]).length));
          const cLines = L.geoJSON({ type: "FeatureCollection", features: cFeats }, { pane: "apTjTop", interactive: false,
            style: { color: INK, weight: 1, opacity: .4, fill: false } });
          if (GEO_ERR) tjPut("#apTjStat", "The county shapes could not be read (" + esc(GEO_ERR) + ").");
          if (host._apStates) L.geoJSON(host._apStates, { pane: "apTjTop", interactive: false,
            style: { color: INK, weight: 1.7, opacity: .62, lineJoin: "round", fill: false } }).addTo(m);
          /* ---- the base and its reach ---- */
          L.circle([TJ.base.la, TJ.base.lo], { pane: "apTjTop", radius: TJ_RULES.radius * MI_PER_M, interactive: false,
            color: INK, weight: 1.8, opacity: .8, dashArray: "7 6", fill: false }).addTo(m);
          L.marker([TJ.base.la, TJ.base.lo], { interactive: false, keyboard: false, zIndexOffset: 600,
            icon: L.divIcon({ className: "", iconSize: [0, 0],
              html: '<span class="ap2-flag"><i></i><b><span class="l1">Tuji · ' + esc(TJ_BASE.name) + '</span><span class="l2">base · 100-mile reach</span></b></span>' }) }).addTo(m);

          /* ---- zip codes: fetched the first time the level is picked; ~1,500 shapes, so on a canvas ---- */
          let zips = null, zipsBusy = false;
          function loadZips() {
            if (zips || zipsBusy) return;
            zipsBusy = true; tjPut("#apTjStat", "Drawing the zip codes…");
            const ZG = host._apZipGeo = host._apZipGeo || {};
            const sts = Array.from(new Set(TJ.rows.filter(r => r.Level === "Zip").map(r => r.State)));
            const one = st => ZG[st] ? Promise.resolve(ZG[st]) : fetch("assets/vendor/geo/zips-" + st + ".json")
              .then(r => r.ok ? r.json() : Promise.reject(new Error(st + " HTTP " + r.status))).then(j => (ZG[st] = j));
            Promise.all(sts.map(st => one(st).catch(() => null))).then(all => {
              zipsBusy = false;
              if (!box.isConnected) return;
              const feats = [];
              all.forEach(j => ((j && j.features) || []).forEach(f => { if (TJ.ix.Zip[f.properties.z]) feats.push(f); }));
              const fillR = L.canvas({ padding: .4 }), lineR = L.canvas({ pane: "apTjFlags", padding: .4 });
              zips = {
                fill: L.geoJSON({ type: "FeatureCollection", features: feats }, { renderer: fillR,
                  style: f => styleOf(TJ.ix.Zip[f.properties.z]), onEachFeature: (f, lyr) => wire(lyr, TJ.ix.Zip[f.properties.z]) }),
                flags: flagLines(feats.filter(f => tjFlagsOf(TJ.ix.Zip[f.properties.z]).length), lineR, true),
              };
              m.on("zoomend", () => { if (zips) zips.flags._reweigh(); });
              const missing = sts.filter((st, i) => !all[i]);
              tjPut("#apTjStat", missing.length ? "The zip shapes for " + esc(missing.join(", ")) + " could not be read." : "");
              apply();
              if (box._pending) { const p = box._pending; box._pending = null; box._tjFocus(p.level, p.key); }
            });
          }
          function apply() {
            const zipLvl = TJ_S.mapLevel === "Zip";
            [county, cFlags].forEach(l => { if (zipLvl) m.removeLayer(l); else if (!m.hasLayer(l)) l.addTo(m); });
            if (zipLvl) { if (!m.hasLayer(cLines)) cLines.addTo(m);
              if (!zips) loadZips(); else [zips.fill, zips.flags].forEach(l => { if (!m.hasLayer(l)) l.addTo(m); }); }
            else { m.removeLayer(cLines); if (zips) { m.removeLayer(zips.fill); m.removeLayer(zips.flags); } }
          }
          box._tjApply = apply;
          box._tjMark = () => { county.setStyle(f => styleOf(TJ.geo[ckOf(f)]));
            if (zips) zips.fill.setStyle(f => styleOf(TJ.ix.Zip[f.properties.z])); };
          box._tjFocus = (level, key) => {
            const grp = level === "County" ? county : zips && zips.fill;
            if (!grp) { box._pending = { level, key }; return; }
            const lyrs = []; grp.eachLayer(l => { if (l._tjRow && l._tjRow["Area Key"] === key) lyrs.push(l); });
            const r = TJ.ix[level][key];
            if (!lyrs.length) { if (r && num(r.Latitude)) m.setView([num(r.Latitude), num(r.Longitude)], level === "Zip" ? 11 : 9, { animate: false }); return; }
            let b = null;
            lyrs.forEach(l => { const lb = l.getBounds(); b = b ? b.extend(lb) : L.latLngBounds(lb.getSouthWest(), lb.getNorthEast()); });
            m.fitBounds(b, { padding: [40, 40], maxZoom: level === "Zip" ? 12 : 10, animate: false });
            box._tjMoved = 1;                               // a found area stays framed
            box._tjMark();
          };
          apply();
          setTimeout(tjFit, 40);
          setTimeout(tjFit, 600);                           // once more, after the layout has settled
        }));
      }

      /* THE PAGE HEAD (ZTZ-80, 13 Nov 2026): the kit's head -- the name, one line on what the page
         answers, the season it plans as the chip, and the Download menu on the right. The long
         description and the method sit behind "How it's counted", word for word. */
      let HOW_CITY = "", HOW_WHATIF = "";        // filled by bandBHtml / whatIfHtml, read when the panel opens
      function headHtml() {
        const season = "Season " + String(FC.year || "") +
          (PLANS[PLAN_KEY] && FC.year ? " · " + ymLabel(FC.year + "-" + String(PLAN_SEASON[0]).padStart(2, "0")) + " – " + ymLabel(FC.year + "-" + String(PLAN_SEASON[PLAN_SEASON.length - 1]).padStart(2, "0"))
            : SEASON.next && SEASON.next[0] ? " · " + ymLabel(SEASON.next[0]) + " – " + ymLabel(SEASON.next[1]) : "") +
          " · " + PLANS[PLAN_KEY].label + " plan";
        return RSC.pageHeadHtml({
          title: PAGE_TITLE, key: PAGE_KEY,
          sub: LOCK ? "Where to advertise: every zip code by tier under the MAX plan, with a download for the ad tools."
            : "How many crews, how many salespeople and what marketing budget Season " + String(FC.year || "next") + " needs.",
          chip: FC.year ? season : "",
          actions: LOCK ? [] : [{ html: dlMenuHtml() }],
          how: pageHow,
        });
      }
      function pageHow() {
        if (LOCK) return "<h3>What this map shows</h3><p>Where to advertise: every zip code by tier under the MAX plan and its bases. " +
            "Pick one or more states as the market (or the whole market), and click a tier on the key to show only it. " +
            "The list and the download follow the picked states; the download holds every zip code there with its tier, for the ad tools.</p>" +
          "<h3>The tier</h3><p>" + tierHowText() + "</p>";
        return "<h3>What this page answers</h3><p>How many crews, how many salespeople and what marketing budget Season " + esc(String(FC.year || "next")) +
            " needs — state by state, month by month, with the working under every answer.</p>" +
          "<p>" + esc(AREA_PLAN_PAGE.subtitle) + "</p>" +
          "<h3>Method</h3><p>" + methodText() + "</p>" +
          (HOW_CITY ? "<h3>How the cities are counted</h3><p>" + HOW_CITY + "</p>" : "") +
          (HOW_WHATIF ? "<h3>What the what-if will and will not tell you</h3><p>" + HOW_WHATIF + "</p>" : "") +
          "<h3>The tier</h3><p>" + tierHowText() + "</p>";
      }
      function methodText() {
        return "Measured: everything except the foreman cells and any number you type. The plan seeds from the distinct foremen who worked last season per state and company (or his 19-August table, or the 28-crew aim). Utilization bridges foremen to a month of jobs against the " + DAYS_PER_MONTH + "-day ceiling and re-seeds when the period changes. <b>Booked = a closing exists</b> on both halves of the page (his call). Band A geography is where the move starts, in the closing's own state; Band B places a job by the lead's pickup city and counts last-encounter closings only — so the two job counts will not tie. Band A obeys the period picker; Band B is always this year to date. Miles are straight-line. Marketing $/lead is company-wide.";
      }

      /* TARGET MAP: everything but the map tab's map, legend, market switch and list stays drawn (the wiring
         expects it) and is hidden here. The style lives inside the page, so it leaves with it. */
      function lockCss() {
        return "<style>" +
          ".ap2-tabs,#apPlanBar,#apKpis,.ap4-msec,#apHow,.ap2-pane:not([data-ap-pane=map]),.ap4-dl{display:none!important}" +
          ".ap3-lock .cols,.ap3-lock .r{grid-template-columns:24px minmax(0,1fr) 64px}" +
          ".ap3-lock .lh .rs-btn{margin-left:auto}" +
          /* the market · tiers · plan line goes under the count and the button: beside them it was
             squeezed to a word a line */
          ".ap3-lock .lh{flex-wrap:wrap;row-gap:2px}.ap3-lock .lh span{order:3;flex-basis:100%}" +
          "</style>";
      }
      function paint() {
        recalcPeriod();
        const c = calc();
        const pane = (key, lede, body) =>
          '<div class="ap2-pane" id="apPane-' + key + '" data-ap-pane="' + key + '" role="tabpanel" aria-labelledby="apTab-' + key + '" hidden>' +
          (lede ? '<div class="ap2-lede">' + lede + "</div>" : "") + body + "</div>";
        /* a Statistics section: closed except Decisions, its old tab lede inside it */
        const sec = (key, lede, body) => { const x = SECS.find(q => q.k === key) || { k: key };
          return '<details class="ap4-sec" id="apSec-' + key + '" data-ap-sec="' + key + '"' + (key === "decide" ? " open" : "") + ">" +
            "<summary><b>" + esc(secLabel(x)) + "</b></summary>" +
            '<div class="ap4-secb">' + (lede ? '<div class="ap2-lede">' + lede + "</div>" : "") + body + "</div></details>"; };
        /* the "Go to" jump row: the kit's pills (rs-tog), not a button style of its own */
        const jump = '<nav class="ap4-jump" aria-label="Statistics sections"><span>Go to</span>' +
          SECS.map(x => '<button type="button" class="rs-tog" data-sec="' + x.k + '">' + esc(secLabel(x)) + "</button>").join("") +
          '<span class="sp"></span><button type="button" class="rs-btn" data-secall="0">Close all</button></nav>';
        host.innerHTML = (LOCK ? lockCss() : "") + headHtml() +
          tabsHtml() +
          /* THE MAP TAB IS THE ONE THAT GETS PRESENTED (2026-09-29): no lede, no cards of prose -- the
             plan, what to do, the map and its list; the working sits in one closed section inside. */
          pane("map", "", '<div id="apMap" class="ap3-map">' + mapHtml() + "</div>") +
          /* MAIN VARIABLES: what the analysis runs on -- the three dials and the forecast that every
             crew, desk and budget number is sized from. They used to sit above every tab and at the
             bottom of the plan tab; he asked for them first, in one place. */
          pane("vars", "What this analysis runs on. Change a number here and every tab follows, the Map included.",
            assumeHtml() +
            card("The jobs forecast — " + (FC.year || "the coming one"), "Jobs by state and month, and the method behind them",
               "Where the season's work is forecast to fall. The crew, the desk and the budget are all sized from these jobs — change the method here and they follow.",
               '<div id="apNext" style="overflow-x:auto">' + nextHtml() + "</div>")) +
          pane("stats", "", jump +
          sec("decide", "The three answers for Season " + esc(String(FC.year || "")) + ", and Giga's nine questions with what the data says today.",
            '<div id="apDecide">' + decisionsHtml() + "</div>" +
            (model.expansion ? card("Beside the plan \u2014 the expansion we decided",
               "Maryland and Pennsylvania: what it adds, what it needs, and what it is worth",
               "Kept out of every total above on purpose. The plan is what the history supports; this is what we have chosen to go and win.",
               '<div id="apXp">' + expansionHtml() + "</div>", "apXpCard") : "") +
            /* one Maryland block, right under the expansion card (2026-09-24): its clock and its test */
            (model.geo_test || CLK ? card("Maryland — the clock and the test",
               "Is Maryland’s 15 real? The Montgomery listing test",
               "Maryland’s capture already rose without a yard, in steps. This is where it stands, and the pre-registered test that decides the Montgomery yard.",
               '<div id="apMd">' + mdHtml() + "</div>", "apMdCard") : "") +
            asksHtml().replace('style="margin-top:6px;border-top:0;padding-top:0"', "")) +
          sec("plan", "Crews, the sales desk and the marketing budget: every state, every month. Season " + esc(String(FC.year || "")) + " — the period picker on <b>Capacity check</b> does not move these numbers.",
            card("The formula", "X foremen at a location — how many salespeople and what marketing budget",
                 "The arithmetic behind every number on this page, with each coefficient measured over the last three seasons.",
                 '<div id="apFormula">' + formulaHtml() + "</div>") +
            card("The full plan — " + (FC.year || "next season"), "Crews by state, the sales desk by month, leads and marketing budget by state",
               "The three decisions, opened out: every state, every month.",
               fullPlanHtml()) +
          card("Beside the plan", "Tuji and the sister companies — their own crews, their own money, and the Delaware question",
               "Kept apart from every total on this page, because they hire and advertise for themselves. Delaware is where they change the reading.",
               sisterHtml(), "apSister") +
          card("Season budget — " + (FC.year || "the coming one"), "Revenue, the job and truck cost, and marketing (post cards inside it), per state",
               "The whole season in one table: what the jobs bring, what they cost to run, what the leads cost to buy. Net is before overhead.",
               '<div id="apBudget" style="overflow-x:auto">' + budgetHtml() + "</div>")) +
          sec("cities", "Which cities produce the work, this year to date, all companies — this pane does not follow the period picker. Click a state anywhere to focus the page on it.",
            '<div id="apBandB">' + bandBHtml() + "</div>" +
            card("Push or cut — the opportunity rank", "Cities scored on return per ad dollar, movers, wealth and untapped leads — weights are yours",
               "Where to add leads, and where the money already spent works least. The rank follows the window, focus and minimum leads above.",
               '<div id="apRank">' + rankHtml() + "</div>")) +
          sec("capacity", "A what-if on a past period: what a foreman table of this size could have run, and where the demand was. <b>Not the " + esc(String(FC.year || "")) + " plan</b> — that one is priced on leads per job with the one-month lag; this one uses the period's own booking rates.",
          '<div class="ap2-band" style="margin-top:0;border-top:0;padding-top:0"><span class="k">Capacity check</span><h2>What ' + fmtN(c.totCur) + ' foremen could have run in ' + esc(P.label) + '</h2>' +
          '<span class="clock">a what-if on a past period — not the ' + esc(String(FC.year || "")) + ' plan</span></div>' +
          controlBar() +
          '<div id="apHero">' + heroHtml(c) + "</div>" +
          card("The demand", esc(P.label) + " by area",
               "The full bar is leads (counted where the move starts, on create date); the solid green inside it is what got booked — <b>a closing exists</b>. Lost = qualified, never booked. Click a state to focus the page on it.",
               '<div id="apDemand">' + demandHtml() + "</div>") +
          card("The plan", "Base capacity — foreman quantity, plus the additions",
               "Rows are service areas (NY is worked from the NJ base). <b>Worked (measured)</b> is the distinct foremen on closings in the period, so the typed cell has its measured counterpart on the same row. Where two companies run a state, each has its own editable line. Change any cell; the hero follows. Edits stay in this browser.",
               '<div id="apBase" style="overflow-x:auto">' + planHtml(c) + "</div>") +
          card("Where it leaks", "The counties that lose the most",
               "Top county losses in " + esc(P.label) + (inputs.focus ? " for " + esc(inputs.focus) : "") + " — where extra sales attention or pricing would bite first.",
               '<div id="apLeak">' + leakHtml() + "</div>")) +
          sec("whatif", "Move a base, buy more of the market, change the budget or the crew \u2014 and see Season " + esc(String(FC.year || "")) + "\u2019s net move. Every lever carries what was measured about it; nothing here is saved to the warehouse.",
            card("What if", "The plan against a scenario you build",
                 "The levers you asked for, with the measurement behind each one printed beside it.",
                 '<div id="apWhatIf">' + whatIfHtml() + "</div>")) +
          /* STORAGE (2026-10-06): its own module (pages/storage-plan.js) and its own table, mounted
             after wire() like every other pane's content is in place -- rendered eagerly, hidden
             by the same attribute, so showPane/goto/deep links need nothing new */
          sec("storage", "Where to keep goods and how much room to rent: what we held, what it cost, and the setups that would cost less. Last 12 months; this pane does not follow the period picker.",
            '<div id="apStorage"></div>') +
          sec("ref", "Read once a season: how the season was set, the outside research, search volume, rent vs buy, and the method behind every number.",
          ref("How the season was decided", (SEASON.months || []).map(m => MONTH_NAMES[m]).join("–"), card("The season", "Months that reach the threshold of the year's peak", "", seasonHtml())) +
          (R.states ? ref("The outside picture", "big houses and good areas, joined to our own demand",
             card("Research", "Compiled by us — the gap between the outside case and our own numbers is the expansion argument", "", researchHtml(c))) : "") +
          ref("Search volume — from Google's Keyword Planner", "where people search for a mover, city by city",
             card("Search demand", "Uploaded once a season — the API will not run Keyword Planner for us", "", '<div id="apKw">' + kwHtml() + "</div>")) +
          ref("Trucks — rent vs buy", "as the company already lives it",
             card("Trucks", "Both sides are real card history: the company rents AND finances purchases today", "", trucksHtml())) +
          ref("Method", "what is measured and what is assumed",
             card("Method", "Definitions and provenance", "",
               '<div class="ap2-note" style="line-height:1.75" id="apMethod">' + methodText() + "</div>")) +
          stamps())) +
          /* TUJI: an empty shell here; tujiShow() fills it from mart_tuji_area the first time the tab
             is opened (and again after a paint(), from the rows already read) */
          pane("tuji", "", '<div id="apTuji" class="ap-tj"><div class="rs-loading" style="padding:40px 0">Reading Tuji’s areas…</div></div>') +
          "";

        wire();
        if (window.AP_STORAGE) window.AP_STORAGE.mount(host.querySelector("#apStorage"));
      }

      function repaintCity() {
        const t = host.querySelector("#apCityTable"); if (t) t.innerHTML = cityTableHtml();
        mountCityBar(); wireCityTable(); repaintRank(); repaintBudget(); enhanceTables();
      }
      function repaintBandB() {
        const b = host.querySelector("#apBandB"); if (!b) return;
        b.innerHTML = bandBHtml(); repaintCity(); wireFocus(b); wireWs(); enhanceTables();
      }
      function wireCityTable() {
        host.querySelectorAll("#apCityTable [data-sort]").forEach(el => el.onclick = () => {
          const k = el.dataset.sort; if (C.sort === k) C.desc = !C.desc; else { C.sort = k; C.desc = true; }
          C.page = 0; save(); repaintCity(); });
        host.querySelectorAll("#apCityTable [data-pg]").forEach(el => el.onclick = () => { C.page += el.dataset.pg === "next" ? 1 : -1; save(); repaintCity(); });
        const dl = host.querySelector("#apDl"); if (dl) dl.onclick = dlCsv;
      }
      function setFocus(st) {
        inputs.focus = inputs.focus === st ? "" : st;
        save();
        host.querySelectorAll("[data-focus]").forEach(el => el.classList.toggle("on", !!inputs.focus && el.dataset.focus === inputs.focus));
        const lk = host.querySelector("#apLeak"); if (lk) lk.innerHTML = leakHtml();
        repaintBandB();
        const cb = host.querySelector(".ap2-ctl"); if (cb) cb.outerHTML = controlBar(); wireControls();
      }
      function wireFocus(root) {
        (root || host).querySelectorAll("[data-focus]").forEach(el => {
          el.addEventListener("click", ev => {
            if (ev.target.closest("input")) return;
            ev.preventDefault(); setFocus(el.dataset.focus);
          });
        });
      }
      function wireControls() {
        const f = document.getElementById("apFrom"), t = document.getElementById("apTo");
        if (f && t) {
          const ymVals = allYms.map(m => ({ v: m, l: ymLabel(m) }));
          let fSel, tSel;
          const onSel = () => {
            const fv = fSel.get(), tv = tSel.get();
            inputs.from = fv <= tv ? fv : tv; inputs.to = fv <= tv ? tv : fv;
            inputs.utilization = null; inputs.leadsPerRep = null; inputs.dollarsPerLead = null; inputs.dialsTyped = {};
            save(); paint();
          };
          fSel = RSC.localSelect(f, { label: "From", values: ymVals, value: inputs.from, required: true, onChange: onSel });
          tSel = RSC.localSelect(t, { label: "To", values: ymVals, value: inputs.to, required: true, onChange: onSel });
        }
        host.querySelectorAll("#apPeriod button").forEach(b => b.onclick = () => {
          inputs.from = b.dataset.from; inputs.to = b.dataset.to;
          inputs.utilization = null; inputs.leadsPerRep = null; inputs.dollarsPerLead = null; inputs.dialsTyped = {};
          save(); paint();
        });
        host.querySelectorAll("#apSeed button").forEach(b => b.onclick = () => {
          const k = b.dataset.seed; if (k === inputs.seed || k === "custom") return;
          inputs.bases = applyOverrides(k === "aim" ? aimSeed() : k === "his" ? hisSeed() : measuredSeed());
          inputs.seed = k; save(); paint();
        });
        const un = host.querySelector("[data-unfocus]"); if (un) un.onclick = ev => { ev.preventDefault(); inputs.focus = ""; setFocus(""); };
      }
      function wire() {
        wireControls(); wireFocus(); mountCityBar(); repaintCity(); wireWs(); wireMethod(); wireRank(); wireAsks(); wireKw(); wireFormula(); wireWhatIf(); wireXp(); wireMapColor(); wireNewBases(); enhanceTables(); wireMap();
        // last, because paint() re-runs on every period, seed and focus change and must not drop the reader
        wireTabs(); wirePdf(); showPane(bootTab || inputs.tab, true); bootTab = null;
      }
      function repaintBudget() { const el = host.querySelector("#apBudget"); if (el) { el.innerHTML = budgetHtml(); enhanceTables(); } }
      /* every card the next-season numbers feed, together — a method click, a dial and a foreman cell
         all go through here, so the decisions band can never disagree with the card it quotes. None of
         the typed inputs live inside these nodes, so the cursor keeps its place. */
      function repaintPlan() {
        /* the What-if multiplier is solved against the CURRENT dials, method and bases, so it is
           re-solved before anything below reads nextCalc() */
        scSolve();
        const dc = host.querySelector("#apDecide"); if (dc) dc.innerHTML = decisionsHtml();
        const fp = host.querySelector("#apFull"); if (fp) fp.outerHTML = fullPlanHtml();
        const nx = host.querySelector("#apNext"); if (nx) nx.innerHTML = nextHtml();
        /* the formula and the map's chips quote the same plan, so they move with it (they did not) */
        const fm = host.querySelector("#apFormula"); if (fm && !fm.contains(document.activeElement)) { fm.innerHTML = formulaHtml(); wireFormula(); }
        const ch = host.querySelector("#apChips"); if (ch) ch.innerHTML = fleetChips();
        const xp = host.querySelector("#apXp"); if (xp) { xp.innerHTML = expansionHtml(); wireXp(); }
        /* the Maryland block reads only the model, so a plan edit cannot change it; repainted anyway so
           its chip and tables can never lag the expansion card above it */
        const md = host.querySelector("#apMd"); if (md) md.innerHTML = mdHtml();
        repaintBudget(); wireMethod(); wireAsks(); enhanceTables();
        /* the Map tab quotes the same plan: a dial or a forecast method changed on Main variables
           has to reach its numbers too */
        if (host.querySelector("#apKpis")) repaintMapTab();
      }
      function save() { try {
        if (LOCK) localStorage.setItem(TM_KEY, JSON.stringify({ mapSts: inputs.mapSts, basis: BASIS, mapLabels: inputs.mapLabels || null }));
        else localStorage.setItem(LS_KEY, JSON.stringify(inputs)); } catch (e) {} }

      /* BOTH PAGES OPEN ON THE MAX PLAN, EVERY TIME (ZTZ-161: MAX is the only plan). Applied after the first paint,
         as the old "MAX plan" button did, so every number on the page is MAX's before anyone reads it. */
      /* HEADLESS (ZTZ-170, Area Review): the MAX plan for every zip, handed back without drawing anything or
         touching anyone's saved settings -- the Area Review page's "MAX plan" row reads Seasonal Planning's own plan */
      if (LOCK && LOCK.headless) {
        let out = null;
        try {
          inputs.mapSts = [];
          planMax();
          scSolve();          // the plan's per-pool scaling: on the page it runs with the repaint (repaintPlan)
          const N = FC.year ? nextCalc() : null;
          // the place too (7 Dec 2026): the Operating Plan puts each Tier 1-3 zip on its nearest base's account
          out = N ? areaRows(N, "Zip").map(r => ({ zip: String(r.key), st: r.st, tier: r.tier, planJobs: r.planJobs, budget: r.budget,
                                                  lat: num(r.a.Latitude), lon: num(r.a.Longitude), city: r.a.City || "", county: r.a.County || "" })) : null;
          // ...and the Target Map's own tier colours, so the two maps can't look different
          if (out) out.colors = tierColors();
          if (out) out.plan = { states: N.rows.map(r => ({ st: r.st, cells: r.cells.map(c => ({ ym: c.ym, jobs: c.jobs || 0, shoulder: !!c.shoulder })) })),
                                pools: (N.pools || []).map(p => ({ pk: p.pk, peak: p.peak })), crews: SC.crews || {}, rate: POOL_RATE,
                                tot: { jobs: N.tot.jobs, leads: N.tot.leads, mkt: N.tot.mkt, revenue: N.tot.revenue, peak: N.tot.peak },
                                // ZTZ-180: the bases' own jobs and the marketing held as their reserve
                                bases: PLAN_CF ? PLAN_CF.sites.map(x => ({ key: x.key, name: x.name, pool: x.pool, crews: x.fm, jobs: x.jobs,
                                  perCrew: x.perCrew, months: x.months, ground: x.ground })) : null,
                                reserve: (zipPlan(N) || {}).reserve || null,
                                desk: (N.sales.desk || []).map(d => ({ when: d.when, forYm: d.forYm, leads: d.leads, perRep: d.perRep, shoulder: d.shoulder })) };
        } catch (e) { out = null; }
        LOCK.headless(out);
        return;
      }
      paint();
      planMax(); nbRepaint();
      if (LOCK) save();

      /* live edits: the hero and the edited row repaint; the input keeps focus; the dials
         node is NEVER re-rendered here (the old page destroyed the input under the cursor) */
      /* THE HOST IS THE SHELL'S SHARED #content (index.html:1000), so a listener added here outlived
         the page: after visiting Seasonal Planning, typing into any .rs-num on another report reached
         this handler and threw on a missing #apHero. One handler, replaced on every render, and it
         returns immediately when its own page is no longer mounted. */
      if (host._apInput) host.removeEventListener("input", host._apInput);
      host._apInput = e => {
        if (!host.querySelector("#apHero")) return;
        const t = e.target;
        if (!t.classList || !t.classList.contains("rs-num")) return;
        if (t.dataset.rank || t.dataset.own) return;     // the opportunity-rank weights and the formula's X have their own handlers
        if (t.dataset.st) {
          const b = inputs.bases[t.dataset.st];
          if (t.dataset.co) { (b.byCo[t.dataset.co] = b.byCo[t.dataset.co] || { cur: 0, add: 0 })[t.dataset.f] = parseFloat(t.value) || 0; }
          else b[t.dataset.f] = parseFloat(t.value) || 0;
          if (inputs.seed !== "custom") {
            inputs.seed = "custom";
            const cb = host.querySelector(".ap2-ctl");
            if (cb) { cb.outerHTML = controlBar(); wireControls(); }
          }
        } else if (t.dataset.k) { inputs[t.dataset.k] = parseFloat(t.value) || 0; (inputs.dialsTyped = inputs.dialsTyped || {})[t.dataset.k] = 1; }
        save();
        const c = calc();
        document.getElementById("apHero").innerHTML = heroHtml(c);
        repaintPlan();
        const tbl = document.getElementById("apBase");
        c.perBase.forEach(r => {
          const row = tbl.querySelector('tr.ap2-row[data-focus="' + CSS.escape(r.st) + '"]'); if (!row) return;
          const set = (k, html) => { const cell = row.querySelector('[data-c="' + k + '"]'); if (cell) cell.innerHTML = html; };
          set("planned", "<b>" + r.foremen + "</b>"); set("jobsplan", fmtN(r.jobs));
          set("leadsneeded", fmtN(r.leadsNeeded)); set("check", checkPill(r));
          r.byCo.forEach(q => {
            const sr = tbl.querySelector('tr.ap2-sub[data-st="' + CSS.escape(r.st) + '"][data-co="' + CSS.escape(q.c) + '"]'); if (!sr) return;
            const s2 = (k, html) => { const cell = sr.querySelector('[data-c="' + k + '"]'); if (cell) cell.innerHTML = html; };
            s2("planned", String(q.foremen)); s2("jobsplan", fmtN(q.jobs)); s2("leadsneeded", fmtN(q.leadsNeeded));
          });
        });
        const note = document.getElementById("apTrucksNote"); if (note) note.outerHTML = trucksByBase(c);
      };
      host.addEventListener("input", host._apInput);
    });
  },
};
registerPage(AREA_PLAN_PAGE);

/* THE MAX PLAN WITHOUT THE PAGE (ZTZ-170): the Area Review page asks Seasonal Planning for its plan per zip
   (May-Sep jobs and marketing under MAX), drawn into a detached element and never painted. `cb` gets the rows,
   or null when the plan could not be read; it is called once. */
window.AREA_PLAN_HEADLESS = function (cb) {
  let done = false;
  const once = r => { if (!done) { done = true; try { cb(r); } catch (e) { /* the caller's own error */ } } };
  try {
    Promise.resolve(AREA_PLAN_PAGE.render.call({}, document.createElement("div"), { plan: "max", basis: "pickup", headless: once }))
      .then(() => once(null), () => once(null));
  } catch (e) { once(null); }
};

/* TARGET MAP (his ask 2026-10-19): "i need to show this map with targetings part on marketing section --
   only TIERS for MAX PLAN for ZIP CODE. i dont need them to able to select anything besides MARKET."
   Seasonal Planning itself, locked: the MAX plan applied at the first paint (memory only, exactly a
   click on "MAX plan"), zip codes, the tier colours, and the market switch as the only control. The
   bases are names only (his pick); the zip list is read-only with a download for the ad tools ("we
   will upload it later on marketing tools"). The same code draws both pages, so the two can never
   disagree on a zip's tier. Seasonal Planning's saved settings are never read or written here.
   MAX ONLY (ZTZ-161, 24 Nov 2026): the Current / MAX switch is gone, as Seasonal Planning's Forecast button is;
   both pages open on MAX every time. The market is a multi-select; the list and the download (Zip, State, Tier
   only -- targetRows, 2026-10-20) follow the picked states. */
registerPage({
  id: "target-map",
  group: "marketing",
  title: "Target Map",
  subtitle: "Where to advertise: every zip code by tier under the MAX plan, with a download for the ad tools.",
  datasets: [],
  render: function (host) { return AREA_PLAN_PAGE.render.call(this, host, { plan: "max" }); },
});
})();

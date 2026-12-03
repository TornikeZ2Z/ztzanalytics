/* SOURCE ON THE CALL — a Data Quality sub-view (tab), not a page of its own (2 Dec 2026).
 *
 * His ask: when a salesperson asked, the customer answered "Angi" and the lead says Google, the source is wrong —
 * correct it, and catch those cases. src/source_said.py reads each lead's first calls (the AI reader when it is
 * switched on, else keywords) and writes mart_source_said: what the customer named, whether it agrees with the
 * lead's source, and the corrected source where the call decided it. Source Analysis, Marketing Overview and the
 * planners then count the corrected source (mart_source_lead).
 *
 * This tab is for coaching: per salesperson, how often they asked how the customer found us and how often the
 * lead's source differs from what the customer said, then every difference with the customer's own words.
 * ADMINS ONLY: Data Quality lives in Administration, and the words come only through /api/_sourcesaid
 * (bridge/source_said_api.py), which refuses anyone else.
 */
(window.DQ_SUB = window.DQ_SUB || {}).srccall = async function (host) {
  var esc = RSC.esc;
  injectDqsStyle();
  var S = { range: "30", data: null, rep: null, show: "diff", open: null, lines: {} };

  var HOW = "<p>For every lead with a recorded call, the first three calls are read for how the customer found us: "
    + "the answer when the salesperson asks <i>how did you hear about us</i>, or a source the customer names on "
    + "their own (<i>I found you on Yelp</i>, <i>my neighbour used you</i>).</p>"
    + "<p><b>Who reads them.</b> A keyword filter picks the few lines where a source comes up; an AI reader "
    + "(Gemini, in our own Google Cloud) reads only those lines and names the source, how sure it is, and the "
    + "customer's words. Where the AI has not read a lead, keywords stand in: they show what they found but "
    + "never correct anything, because half of what they flag is a customer “googling” an address.</p>"
    + "<p><b>When the call corrects the source.</b> Only when a salesperson <b>typed</b> the source in Moveboard, "
    + "the customer clearly named a specific other one, and the AI is sure. It never overrules a lead a platform "
    + "delivered (Angi, Thumbtack, Yelp, the website form…) or a person a tracker matched (a CallRail number, a "
    + "Google Local lead, a UTM tag, the Angi or Thumbtack lead files, a Meta form). Your ladder holds: a typed "
    + "Returned Customer stays, a typed Recommended changes only to Returned Customer, a typed Post Card only to "
    + "either of those. “Google” fills only a missing source (Moveboard, Other, none), because people often google "
    + "a name they saw elsewhere. “Online”, “your website” and “saw your truck” are too vague to correct to.</p>"
    + "<p><b>Where the correction shows.</b> Source Analysis, Marketing Overview, Return on Investment, the "
    + "budget planners and GigAI (the operating plan) count the corrected source. Moveboard, Source Trace and the "
    + "Monthly Report still show the recorded one, with what the customer said beside it on Source Trace.</p>"
    + "<p><b>Salesperson</b> is the lead's assigned salesperson. <b>Typed differently</b> counts only leads whose "
    + "source that salesperson typed and the customer clearly contradicted (read by AI): the coaching number. "
    + "<b>Differs</b> also counts platform and tracker leads, where nobody typed anything wrong. Leads are counted by "
    + "the day they were created.</p>";

  var RANGES = [{ id: "30", label: "Last 30 days" }, { id: "lm", label: "Last month" },
    { id: "90", label: "Last 90 days" }, { id: "183", label: "Last 6 months" }];

  host.innerHTML = RSC.pageHeadHtml({ title: "Source on the call", key: "dq-srccall",
      sub: "What customers said about how they found us, against the source on the lead.",
      chip: "admins only", how: HOW })
    + '<div class="dqs-bar"><div class="rs-seg" id="dqsRange" role="tablist" aria-label="Leads created">'
    + RANGES.map(function (r) { return '<button type="button" role="tab" data-r="' + r.id + '">' + esc(r.label) + "</button>"; }).join("")
    + '</div></div><div id="dqsBody">' + RSC.loadingHtml("Source on the call", "Reading the calls…") + "</div>";
  var body = host.querySelector("#dqsBody");

  function iso(d) { return d.toISOString().slice(0, 10); }
  function window_() {
    var now = new Date(), to = iso(now), from;
    if (S.range === "lm") {
      var a = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
      var b = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 0));
      return { from: iso(a), to: iso(b) };
    }
    from = iso(new Date(now.getTime() - (+S.range - 1) * 864e5));   // the bridge allows 200 days
    return { from: from, to: to };
  }
  function api(qs) {
    return fetch(ZTZ.API + "/api/_sourcesaid?" + qs, {
      headers: { "Authorization": "Bearer " + ZTZ.getToken() }, cache: "no-store",
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (r.status === 403) throw new Error("This view is for portal admins.");
        if (!r.ok || j.error) throw new Error(j.error || ("HTTP " + r.status));
        return j;
      });
    });
  }
  function n(x) { return Number(x || 0).toLocaleString("en-US"); }
  function pct(a, b) { return b ? Math.round(100 * a / b) + "%" : "—"; }
  function fmtDay(s) {
    var p = String(s || "").slice(0, 10).split("-");
    if (p.length !== 3) return "—";
    return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2], 12)).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
  }
  /* why a difference was or was not corrected: mart_source_said `Kept Why`, the codes of src/source_said.py
     correction_why() (KEPT_WHY there holds the same words) */
  var WHY = {
    platform: ["info", "Kept — the platform sent this lead"], tracker: ["info", "Kept — a tracker matched this customer"],
    vague: ["mute", "Kept — no specific source named"], unsure: ["warn", "Kept — the AI wasn't sure"],
    both: ["mute", "Kept — they named the lead's source too"], google: ["mute", "Kept — “Google” replaces only a missing source"],
    ladder: ["info", "Kept — Returned Customer / Recommended / Post Card stays"],
    keywords: ["mute", "Keywords only — not corrected"],
  };
  function verdict(r) {
    if (r.fixed) return { cls: "ok", text: "Corrected to " + r.fixed };
    var w = WHY[r.why] || ["mute", "Kept"];
    return { cls: w[0], text: w[1] };
  }

  function load() {
    var w = window_();
    body.innerHTML = RSC.loadingHtml("Source on the call", "Reading the calls…");
    return api("view=leads&from=" + w.from + "&to=" + w.to).then(function (j) {
      S.data = j; S.open = null;
      paint();
    }).catch(function (e) { RSC.failed(body, { title: "Source on the call couldn't load", error: e.message, onRetry: load }); });
  }

  function paint() {
    host.querySelectorAll("#dqsRange [data-r]").forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-r") === S.range); });
    var rows = (S.data && S.data.rows) || [];
    if (!rows.length) { body.innerHTML = RSC.emptyHtml({ title: "No leads with a recorded call in these days" }); return; }
    var said = rows.filter(function (r) { return r.said; });
    var diff = said.filter(function (r) { return +r.agrees === 0; });
    var fixed = rows.filter(function (r) { return r.fixed; });
    var asked = rows.filter(function (r) { return +r.asked === 1; });
    var byAI = rows.filter(function (r) { return r.method === "AI"; }).length;
    var byKw = rows.filter(function (r) { return r.method === "keyword"; }).length;

    var note = byKw
      ? '<p class="dqs-note">' + (byAI ? n(byKw) + " leads where a source came up were read by keywords only (the AI reader hasn't reached them yet): they are shown but never corrected."
        : "The AI reader is off, so these come from keywords only: they show what the customer seems to have said, but nothing is corrected.") + "</p>"
      : "";

    /* per salesperson (the lead's assigned one) */
    var reps = {};
    rows.forEach(function (r) {
      var k = r.rep || "(no salesperson)";
      var x = reps[k] || (reps[k] = { rep: k, leads: 0, asked: 0, said: 0, diff: 0, own: 0, fixed: 0 });
      x.leads++; if (+r.asked === 1) x.asked++; if (r.said) x.said++;
      if (r.said && +r.agrees === 0) {
        x.diff++;
        if (r.decided === "typed" && r.method === "AI") x.own++;   // their own typing, contradicted (the coaching number)
      }
      if (r.fixed) x.fixed++;
    });
    var repRows = Object.keys(reps).map(function (k) { return reps[k]; })
      .sort(function (a, b) { return b.own - a.own || b.diff - a.diff || b.leads - a.leads; });

    /* recorded -> said, the differences only */
    var pairs = {};
    diff.forEach(function (r) {
      var k = (r.fam || "(no source)") + "\u0000" + r.said;
      pairs[k] = (pairs[k] || 0) + 1;
    });
    var pairRows = Object.keys(pairs).map(function (k) { var p = k.split("\u0000"); return { a: p[0], b: p[1], n: pairs[k] }; })
      .sort(function (x, y) { return y.n - x.n; }).slice(0, 15);

    var list = diff.filter(function (r) {
      if (S.rep && (r.rep || "(no salesperson)") !== S.rep) return false;
      return S.show === "fixed" ? !!r.fixed : S.show === "kept" ? !r.fixed : true;
    });

    body.innerHTML = RSC.kpisHtml([
      { label: "Leads with a recorded call", value: n(rows.length), sub: fmtDay(S.data.from) + " – " + fmtDay(S.data.to) },
      { label: "Asked how they found us", value: pct(asked.length, rows.length), sub: n(asked.length) + " leads" },
      { label: "Customer named a source", value: n(said.length), sub: pct(said.length, rows.length) + " of leads with a call" },
      { label: "Differs from the lead's source", value: n(diff.length), sub: pct(diff.length, said.length) + " of the named ones", tone: diff.length ? "warn" : "" },
      { label: "Corrected by the call", value: n(fixed.length), sub: "counted in the marketing numbers" },
    ])
      + note
      + '<div class="dqs-grid"><section><h3 class="dqs-h">By salesperson</h3>'
      + card('<th>Salesperson</th><th class="num">Leads with a call</th><th class="num">Asked how they found us</th>'
        + '<th class="num">Customer named it</th><th class="num">Differs</th>'
        + '<th class="num" title="The salesperson typed the source and the customer clearly said another (read by AI)">Typed differently</th>'
        + '<th class="num">Corrected</th>',
        repRows.map(function (x) {
          return '<tr class="dqs-row' + (S.rep === x.rep ? " on" : "") + '" data-rep="' + esc(x.rep) + '" tabindex="0"><td><b>' + esc(x.rep) + "</b></td>"
            + '<td class="num">' + n(x.leads) + '</td><td class="num">' + pct(x.asked, x.leads) + ' <span class="dqs-faint">' + n(x.asked) + "</span></td>"
            + '<td class="num">' + n(x.said) + '</td><td class="num">' + n(x.diff)
            + '</td><td class="num">' + (x.own ? "<b>" + n(x.own) + "</b>" : "0")
            + '</td><td class="num">' + n(x.fixed) + "</td></tr>";
        }).join(""))
      + '</section><section><h3 class="dqs-h">Recorded → what the customer said</h3>'
      + (pairRows.length ? card('<th>On the lead</th><th>Customer said</th><th class="num">Leads</th>',
          pairRows.map(function (p) {
            return "<tr><td>" + esc(p.a) + "</td><td><b>" + esc(p.b) + '</b></td><td class="num">' + n(p.n) + "</td></tr>";
          }).join(""))
        : '<p class="dqs-faint">No differences in these days.</p>')
      + "</section></div>"
      + '<div class="dqs-lh"><h3 class="dqs-h">Every difference' + (S.rep ? " · " + esc(S.rep) + ' <button type="button" class="dqs-x" id="dqsAll">show everyone</button>' : "") + "</h3>"
      + '<div class="rs-seg" id="dqsShow" role="tablist" aria-label="Show">'
      + [["diff", "All " + n(diff.length)], ["fixed", "Corrected " + n(fixed.length)], ["kept", "Kept " + n(diff.length - fixed.length)]]
        .map(function (b) { return '<button type="button" role="tab" data-s="' + b[0] + '" class="' + (S.show === b[0] ? "on" : "") + '">' + esc(b[1]) + "</button>"; }).join("")
      + "</div></div>"
      + (list.length ? card('<th>Created</th><th>Lead</th><th>Salesperson</th><th>On the lead</th><th>Customer said</th>'
          + "<th>Their words</th><th>What happened</th><th></th>",
          list.map(function (r, i) {
            var v = verdict(r), key = String(r.jk);
            var row = '<tr><td class="dqs-nw">' + esc(fmtDay(r.cr)) + '</td><td><span class="dqs-job">' + esc(r.job || "—") + "</span>"
              + (r.co && !/^zip/i.test(r.co) ? ' <span class="dqs-faint">' + esc(r.co) + "</span>" : "") + "</td>"
              + "<td>" + esc(r.rep || "—") + "</td><td>" + esc(r.src || "(no source)") + "</td>"
              + "<td><b>" + esc(r.said) + '</b><span class="dqs-sub">' + (r.basis === "asked" ? "answering the question" : "unprompted")
              + (r.method === "AI" ? (r.conf && r.conf !== "high" ? " · " + esc(r.conf) : "") : " · keywords") + "</span></td>"
              + '<td class="dqs-ev">' + (r.ev ? "“" + esc(r.ev) + "”" : '<span class="dqs-faint">—</span>') + "</td>"
              + '<td><span class="rs-pill ' + v.cls + '">' + esc(v.text) + "</span></td>"
              + '<td class="num"><button type="button" class="dqs-btn" data-open="' + i + '">' + (S.open === key ? "Hide" : "The call") + "</button></td></tr>";
            if (S.open === key) row += '<tr class="dqs-open"><td colspan="8">' + linesHtml(key) + "</td></tr>";
            return row;
          }).join(""))
        : RSC.emptyHtml({ title: "Nothing to show for this choice" }));

    body.querySelectorAll("tr.dqs-row").forEach(function (tr) {
      var go = function () { var k = tr.getAttribute("data-rep"); S.rep = S.rep === k ? null : k; paint(); };
      tr.onclick = go;
      tr.onkeydown = function (ev) { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); go(); } };
    });
    var all = body.querySelector("#dqsAll");
    if (all) all.onclick = function () { S.rep = null; paint(); };
    body.querySelectorAll("#dqsShow [data-s]").forEach(function (b) { b.onclick = function () { S.show = b.getAttribute("data-s"); paint(); }; });
    body.querySelectorAll("[data-open]").forEach(function (b) {
      b.onclick = function () {
        var r = list[+b.getAttribute("data-open")], key = String(r.jk);
        if (S.open === key) { S.open = null; paint(); return; }
        S.open = key; paint();
        if (!S.lines[key]) {
          api("view=lines&jk=" + encodeURIComponent(key)).then(function (j) { S.lines[key] = j.lines || []; },
            function (e) { S.lines[key] = { error: e.message }; }).then(function () { if (S.open === key) paint(); });
        }
      };
    });
  }

  function linesHtml(key) {
    var L = S.lines[key];
    if (!L) return '<span class="dqs-faint">Loading the call…</span>';
    if (L.error) return '<span class="dqs-faint">' + esc(L.error) + "</span>";
    if (!L.length) return '<span class="dqs-faint">No lines recorded for this lead.</span>';
    return '<div class="dqs-lines">' + L.map(function (u) {
      return '<div class="dqs-line' + (u.hit ? " hit" : "") + '"><b>' + esc(u.who) + "</b><span>" + esc(u.text) + "</span></div>";
    }).join("") + "</div>";
  }

  function card(head, rows) {
    return '<div class="dqs-card"><div class="dqs-scroll"><table class="dqs-t"><thead><tr>' + head + "</tr></thead><tbody>"
      + rows + "</tbody></table></div></div>";
  }

  host.querySelectorAll("#dqsRange [data-r]").forEach(function (b) {
    b.onclick = function () { S.range = b.getAttribute("data-r"); S.rep = null; load(); };
  });
  await load();

  function injectDqsStyle() {
    if (document.getElementById("dqs-style")) return;
    var st = document.createElement("style");
    st.id = "dqs-style";
    st.textContent = [
      ".dqs-bar{display:flex;justify-content:flex-end;margin:4px 0 14px}",
      ".dqs-note{margin:0 0 16px;padding:10px 14px;border-radius:10px;background:var(--panel-2);border:1px solid var(--line-2);color:var(--muted);font-size:13.5px}",
      ".dqs-grid{display:grid;grid-template-columns:minmax(0,3fr) minmax(0,2fr);gap:18px;margin:0 0 20px}",
      "@media (max-width:1000px){.dqs-grid{grid-template-columns:1fr}}",
      ".dqs-h{margin:0 0 10px;font-size:15px;color:var(--ink)}",
      ".dqs-lh{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin:0 0 10px}",
      ".dqs-lh .dqs-h{margin:0}",
      ".dqs-card{background:var(--panel);border:1px solid var(--line-2);border-radius:12px;overflow:hidden}",
      ".dqs-scroll{overflow:auto;max-width:100%}",
      ".dqs-t{width:100%;border-collapse:collapse;font-size:13.5px;font-variant-numeric:tabular-nums}",
      ".dqs-t th{text-align:left;white-space:nowrap;padding:10px 12px;font-size:12px;font-weight:700;color:var(--muted);background:var(--panel-2);border-bottom:1px solid var(--line-2)}",
      ".dqs-t td{padding:9px 12px;border-bottom:1px solid var(--line);vertical-align:top;color:var(--ink)}",
      ".dqs-t th.num,.dqs-t td.num{text-align:right}",
      ".dqs-t tr.dqs-row{cursor:pointer}",
      ".dqs-t tr.dqs-row:hover td,.dqs-t tr.dqs-row.on td{background:color-mix(in srgb,var(--brand) 7%,var(--panel))}",
      ".dqs-t tr.dqs-row:focus-visible{outline:2px solid var(--brand);outline-offset:-2px}",
      ".dqs-t tr.dqs-open td{background:var(--panel-2)}",
      ".dqs-faint{color:var(--faint);font-size:12.5px}",
      ".dqs-sub{display:block;color:var(--faint);font-size:12px;font-weight:400}",
      ".dqs-nw{white-space:nowrap}",
      ".dqs-ev{max-width:42ch;color:var(--muted);font-style:italic}",
      ".dqs-job{display:inline-block;padding:1px 7px;border-radius:6px;font:12.5px/1.4 ui-monospace,SFMono-Regular,Menlo,monospace;background:var(--panel-2);border:1px solid var(--line-2)}",
      ".dqs-btn,.dqs-x{font:inherit;font-size:12.5px;font-weight:700;padding:5px 10px;border-radius:8px;cursor:pointer;white-space:nowrap;background:var(--panel);color:var(--brand-d);border:1px solid color-mix(in srgb,var(--brand) 55%,var(--panel))}",
      ".dqs-btn:hover,.dqs-x:hover{background:var(--brand);color:var(--brand-ink);border-color:var(--brand)}",
      ".dqs-x{margin-left:8px;padding:3px 8px;font-size:12px}",
      ".dqs-lines{display:flex;flex-direction:column;gap:4px;max-width:900px}",
      ".dqs-line{display:grid;grid-template-columns:80px 1fr;gap:10px;font-size:13.5px;padding:4px 8px;border-radius:6px}",
      ".dqs-line b{color:var(--muted);font-size:12px;text-transform:uppercase;letter-spacing:.04em;padding-top:2px}",
      ".dqs-line.hit{background:color-mix(in srgb,var(--brand) 14%,var(--panel));border-left:3px solid var(--brand)}",
    ].join("\n");
    document.head.appendChild(st);
  }
};

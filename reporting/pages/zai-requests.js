/* ZIP AI REPORTING (11 Dec 2026) — what people asked the Slack bot, and what the Reporting Portal is missing.
   His words: "i need to save all their requests so we can find out what we are missing as a pattern in reporting
   portal".

   Three views: Requests (every message, newest first; a row opens its full answer), Patterns (what is asked most,
   and what no page shows yet: the bot files each request as covered by a page fully, partly or not at all) and
   Settings (who may ask: only Tornike while he tests, then the five, or nobody).

   Everything comes through /api/_zai (bridge/zai.py). ADMINS ONLY: the requests are staff's own words, so the page
   lives in Administration, the shell's ADMIN_ONLY set hides it and the bridge refuses anyone else. */

(function () {
registerPage({
  id: "zai-requests",
  group: "admin",
  title: "ZIP AI Reporting",
  async render(host) {
    var esc = RSC.esc;
    injectStyle();
    var S = { view: "requests", days: 30, rows: null, pat: null, set: null, open: null };

    var HOW = "<p><b>ZIP AI Reporting</b> is a Slack bot with its own Slack app, <b>ZIP AI Reporting</b>. A person "
      + "messages it (in the app's Chat, or @ZIP AI Reporting in a channel) in English or Georgian, for example "
      + "“Angi leads last month and how they did”. Each question is its own chat, listed in the app's History; a "
      + "reply in that chat asks a follow-up, and the bot reads its earlier answers there. It still answers in "
      + "<b>Slack Auto Messaging</b>, where it started. It answers "
      + "“on it” at once, reads the warehouse for a few minutes and posts a full report in the same thread: "
      + "headline numbers, the same days before and last year, a breakdown, how fresh the data is and links to the "
      + "portal pages.</p>"
      + "<p><b>Every message is kept here</b>, including those from people it isn't open to yet. Short replies such as "
      + "“ok” or “thanks” (the app also sends alerts by DM) are kept as <b>Not a request</b> and never answered. For each request the "
      + "bot also files what it was about and whether a portal page already answers it: <b>full</b> (a page shows "
      + "all of it), <b>partial</b> (a page has part) or <b>none</b>. The Patterns view adds those up: the "
      + "“none” and “partial” requests are what the portal is missing.</p>"
      + "<p><b>Safety.</b> The bot only reads, one query at a time, with a 30-second limit and at most 200 rows. "
      + "It never sees customers’ names, phones, emails or addresses, salaries, HR answers or call transcripts, "
      + "and it answers only the person who asked.</p>"
      + "<p><b>Cost</b> is the model’s estimated price for each answer (tokens × the list price).</p>";

    host.innerHTML = '<div class="zai">'
      + RSC.pageHeadHtml({ title: "ZIP AI Reporting", key: "zai-requests",
          sub: "What people ask the Slack bot, and which of those the Reporting Portal can't answer yet.",
          howTitle: "About this page", how: HOW })
      + '<div class="zai-bar"><div id="zaiTabs"></div>'
      + '<div class="rs-seg" id="zaiRange" role="tablist" aria-label="Days shown">'
      + '<button role="tab" data-r="30">30 days</button><button role="tab" data-r="90">90 days</button>'
      + '<button role="tab" data-r="365">1 year</button></div></div>'
      + '<div id="zaiBody">' + RSC.loadingHtml("ZIP AI Reporting", "Loading…") + "</div></div>";
    var body = host.querySelector("#zaiBody");

    function api(qs, post) {
      return fetch(ZTZ.API + "/api/_zai" + (qs ? "?" + qs : ""), {
        method: post ? "POST" : "GET",
        headers: Object.assign({ "Authorization": "Bearer " + ZTZ.getToken() },
          post ? { "Content-Type": "application/json" } : {}),
        body: post ? JSON.stringify(post) : undefined,
      }).then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) {
          if (r.status === 403) throw new Error("Your account has no access to ZIP AI Reporting.");
          if (!r.ok || j.error) throw new Error(j.error || ("HTTP " + r.status));
          return j;
        });
      });
    }
    function fail(e, retry) { RSC.failed(body, { title: "ZIP AI Reporting couldn't load", error: e.message, onRetry: retry }); }
    function n(v) { return v == null || v === "" ? "—" : Number(v).toLocaleString("en-US"); }
    function money(v) { return v == null || v === "" ? "—" : "$" + Number(v).toFixed(2); }
    function secs(v) {
      if (v == null || v === "") return "—";
      v = Math.round(+v);
      return v >= 60 ? Math.floor(v / 60) + "m " + String(v % 60).padStart(2, "0") + "s" : v + "s";
    }
    function when(iso) {
      if (!iso) return "—";
      var d = new Date(iso);
      return d.toLocaleString("en-US", { timeZone: "America/New_York", month: "short", day: "numeric",
        hour: "numeric", minute: "2-digit" });
    }
    function short(s, k) { s = String(s || ""); return s.length > k ? s.slice(0, k - 1) + "…" : s; }
    var STATUS = { done: "Answered", running: "Working", queued: "Queued", error: "Failed", refused: "Not open to them",
      limit: "Daily limit", help: "Empty message", chatter: "Not a request" };
    var COVER = { full: "A page has it", partial: "Partly on a page", none: "No page" };
    function statusTag(s) { return '<span class="zai-tag zai-s-' + esc(s || "") + '">' + esc(STATUS[s] || s || "—") + "</span>"; }
    function coverTag(c) { return c ? '<span class="zai-tag zai-c-' + esc(c) + '">' + esc(COVER[c] || c) + "</span>" : "—"; }
    function card(head, rows) {
      return '<div class="zai-card"><div class="zai-scroll"><table class="zai-t"><thead><tr>' + head
        + "</tr></thead><tbody>" + rows + "</tbody></table></div></div>";
    }

    function tabs() {
      host.querySelector("#zaiTabs").innerHTML = RSC.tabsHtml([
        { id: "requests", label: "Requests" }, { id: "patterns", label: "Patterns" }, { id: "settings", label: "Settings" },
      ], S.view);
      host.querySelectorAll("#zaiTabs [data-tab]").forEach(function (b) {
        b.onclick = function () { S.view = b.getAttribute("data-tab"); S.open = null; show(); };
      });
      host.querySelector("#zaiRange").style.visibility = S.view === "settings" ? "hidden" : "";
      host.querySelectorAll("#zaiRange button").forEach(function (b) {
        b.setAttribute("aria-selected", String(+b.getAttribute("data-r") === S.days));
      });
    }

    function show() {
      tabs();
      if (S.view === "patterns") return showPatterns();
      if (S.view === "settings") return showSettings();
      return showRequests();
    }

    /* ---- Requests */
    function showRequests() {
      if (!S.rows) {
        body.innerHTML = RSC.loadingHtml("ZIP AI Reporting", "Loading the requests…");
        return api("view=requests&days=" + S.days).then(function (j) { S.rows = j.rows || []; showRequests(); },
          function (e) { fail(e, showRequests); });
      }
      var r = S.rows;
      if (!r.length) {
        body.innerHTML = RSC.emptyHtml({ title: "No requests in these days",
          body: "Messages to the bot in Slack show up here as soon as they arrive." });
        return;
      }
      body.innerHTML = card('<th>When</th><th>Who</th><th class="zai-wide">Request</th><th>Topic</th><th>Portal</th>'
        + '<th>Status</th><th class="num">Took</th><th class="num">Cost</th>',
        r.map(function (x) {
          return '<tr class="zai-row' + (S.open === x.id ? " on" : "") + '" data-id="' + x.id + '" tabindex="0">'
            + "<td>" + esc(when(x.created_at)) + "</td><td>" + esc(x.user_name || x.slack_user || "—") + "</td>"
            + '<td class="zai-req">' + esc(short(x.request_text, 160))
            + (x.missing ? '<div class="zai-miss">Missing: ' + esc(short(x.missing, 160)) + "</div>" : "") + "</td>"
            + "<td>" + esc(x.category || "—") + (x.source ? '<div class="zai-sub">' + esc(x.source) + "</div>" : "") + "</td>"
            + "<td>" + coverTag(x.coverage) + "</td><td>" + statusTag(x.status) + "</td>"
            + '<td class="num">' + secs(x.run_seconds) + '</td><td class="num">' + money(x.cost_usd) + "</td></tr>"
            + (S.open === x.id ? '<tr class="zai-detail"><td colspan="8" id="zaiOpen">' + RSC.loadingHtml("", "Loading…") + "</td></tr>" : "");
        }).join(""));
      body.querySelectorAll("tr.zai-row").forEach(function (tr) {
        function go() { var id = +tr.getAttribute("data-id"); S.open = S.open === id ? null : id; showRequests(); }
        tr.onclick = go;
        tr.onkeydown = function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } };
      });
      if (S.open) openOne(S.open);
    }
    function openOne(id) {
      api("view=one&id=" + id).then(function (j) {
        var x = j.row || {}, box = body.querySelector("#zaiOpen");
        if (!box) return;
        var facts = [["Asked", when(x.created_at) + " · " + (x.channel_type === "im" ? "direct message" : "in a channel")],
          ["Language", x.lang === "ka" ? "Georgian" : "English"], ["Period", x.period], ["Area", x.area],
          ["Measures", x.metrics], ["Pages", x.pages], ["Tables read", x.tables_used],
          ["Work", x.queries != null ? x.queries + " queries · " + x.turns + " turns · " + secs(x.run_seconds) : ""],
          ["Model", x.model ? x.model + " · " + n(x.input_tokens) + " in, " + n(x.output_tokens) + " out, "
            + n(x.cache_read_tokens) + " cached · " + money(x.cost_usd) : ""]];
        box.innerHTML = '<div class="zai-one"><h3>Request</h3><p class="zai-q">' + esc(x.request_text || "") + "</p>"
          + (x.error ? '<p class="zai-err"><b>Error:</b> ' + esc(x.error) + "</p>" : "")
          + '<dl class="zai-facts">' + facts.filter(function (f) { return f[1]; }).map(function (f) {
            return "<dt>" + esc(f[0]) + "</dt><dd>" + esc(f[1]) + "</dd>"; }).join("") + "</dl>"
          + (x.missing ? '<p class="zai-miss"><b>What no page shows:</b> ' + esc(x.missing) + "</p>" : "")
          + (x.answer ? "<h3>The answer it posted</h3><pre class=\"zai-ans\">" + esc(x.answer) + "</pre>" : "")
          + "</div>";
      }, function (e) {
        var box = body.querySelector("#zaiOpen");
        if (box) box.innerHTML = '<p class="zai-err">' + esc(e.message) + "</p>";
      });
    }

    /* ---- Patterns */
    function showPatterns() {
      if (!S.pat) {
        body.innerHTML = RSC.loadingHtml("ZIP AI Reporting", "Adding up the requests…");
        return api("view=patterns&days=" + S.days).then(function (j) { S.pat = j; showPatterns(); },
          function (e) { fail(e, showPatterns); });
      }
      var p = S.pat, t = p.totals || {};
      if (!t.asked) {
        body.innerHTML = RSC.emptyHtml({ title: "No requests in these days" });
        return;
      }
      var cats = p.by_category || [], gaps = p.gaps || [];
      var html = RSC.kpisHtml([
        { label: "Requests", value: n(t.asked), sub: n(t.done) + " answered" },
        { label: "No page has it", value: n(cats.reduce(function (a, c) { return a + (+c.none_ || 0); }, 0)),
          sub: n(cats.reduce(function (a, c) { return a + (+c.partial_ || 0); }, 0)) + " more only partly" },
        { label: "Failed", value: n(t.errors), sub: n(t.refused) + " from people not on the list" },
        { label: "Typical answer", value: secs(t.avg_seconds), sub: money(t.cost) + " in all" },
      ]);
      html += '<h2 class="zai-h">By topic</h2>' + card('<th>Topic</th><th class="num">Asked</th><th class="num">No page</th>'
        + '<th class="num">Partly</th><th class="num">A page has it</th><th class="num">People</th>',
        cats.map(function (c) {
          return "<tr><td><b>" + esc(c.category) + '</b></td><td class="num">' + n(c.asked) + '</td><td class="num">'
            + n(c.none_) + '</td><td class="num">' + n(c.partial_) + '</td><td class="num">' + n(c.full_)
            + '</td><td class="num">' + n(c.people) + "</td></tr>";
        }).join(""));
      if ((p.by_source || []).length) {
        html += '<h2 class="zai-h">By source asked about</h2>' + card('<th>Source</th><th class="num">Asked</th><th class="num">Not fully on a page</th>',
          p.by_source.map(function (s) {
            return "<tr><td>" + esc(s.source) + '</td><td class="num">' + n(s.asked) + '</td><td class="num">' + n(s.gaps) + "</td></tr>";
          }).join(""));
      }
      html += '<h2 class="zai-h">What the portal is missing</h2>' + (gaps.length
        ? card('<th>When</th><th>Who</th><th>Topic</th><th>Portal</th><th class="zai-wide">Missing</th><th class="zai-wide">They asked</th>',
          gaps.map(function (g) {
            return "<tr><td>" + esc(when(g.created_at)) + "</td><td>" + esc(g.user_name || "—") + "</td><td>"
              + esc(g.category || "—") + "</td><td>" + coverTag(g.coverage) + '</td><td class="zai-req">' + esc(g.missing || "—")
              + '</td><td class="zai-req">' + esc(short(g.request_text, 200)) + "</td></tr>";
          }).join(""))
        : RSC.emptyHtml({ title: "Every request had a page", body: "Nothing missing in these days." }));
      if ((p.people || []).length) {
        html += '<h2 class="zai-h">Who asks</h2>' + card('<th>Person</th><th class="num">Asked</th><th class="num">Not open to them</th>'
          + '<th class="num">Failed</th><th class="num">Cost</th>',
          p.people.map(function (w) {
            return "<tr><td>" + esc(w.who) + '</td><td class="num">' + n(w.asked) + '</td><td class="num">' + n(w.refused)
              + '</td><td class="num">' + n(w.errors) + '</td><td class="num">' + money(w.cost) + "</td></tr>";
          }).join(""));
      }
      body.innerHTML = html;
    }

    /* ---- Settings */
    function showSettings() {
      if (!S.set) {
        body.innerHTML = RSC.loadingHtml("ZIP AI Reporting", "Loading the settings…");
        return api("view=settings").then(function (j) { S.set = j; showSettings(); }, function (e) { fail(e, showSettings); });
      }
      var s = S.set.settings || {}, people = S.set.people || [];
      var stages = [["owner", "Only Tornike", "While he tests it. Everyone else gets a polite “not yet”, and their request is still kept."],
        ["open", "Open to the list", "The people below (and any extra Slack ids). Everyone else gets the polite “not yet”."],
        ["off", "Off", "Nobody gets an answer; messages are still kept."]];
      body.innerHTML = '<div class="zai-set">'
        + '<h2 class="zai-h">Who may ask</h2><div class="zai-stages" role="radiogroup">'
        + stages.map(function (st) {
          return '<label class="zai-stage' + (s.stage === st[0] ? " on" : "") + '"><input type="radio" name="zaiStage" value="'
            + st[0] + '"' + (s.stage === st[0] ? " checked" : "") + "><b>" + esc(st[1]) + "</b><span>" + esc(st[2]) + "</span></label>";
        }).join("") + "</div>"
        + '<h2 class="zai-h">The list</h2>' + card("<th>Person</th><th>Role</th><th>Slack id</th>",
          people.map(function (p) {
            return "<tr><td><b>" + esc(p.full) + "</b></td><td>" + esc(p.role) + "</td><td><code>" + esc(p.id) + "</code></td></tr>";
          }).join(""))
        + '<label class="zai-extra"><b>Extra Slack ids</b> (one per line; they count only while the bot is open)'
        + '<textarea id="zaiExtra" rows="3" spellcheck="false">' + esc((s.extra || []).join("\n")) + "</textarea></label>"
        + '<p class="zai-sub">Model: ' + esc(s.model || "") + " · up to " + esc(s.max_minutes) + " minutes an answer · daily limit "
        + money(s.daily_cap_usd) + "</p>"
        + '<div class="zai-acts"><button type="button" class="rs-btn pri" id="zaiSave">Save</button><span id="zaiMsg"></span></div></div>';
      body.querySelectorAll("input[name=zaiStage]").forEach(function (r) {
        r.onchange = function () {
          body.querySelectorAll(".zai-stage").forEach(function (l) { l.classList.toggle("on", l.contains(r) && r.checked); });
        };
      });
      body.querySelector("#zaiSave").onclick = function () {
        var btn = this, msg = body.querySelector("#zaiMsg");
        var pick = body.querySelector("input[name=zaiStage]:checked");
        var extra = body.querySelector("#zaiExtra").value.split(/[\s,]+/).filter(Boolean);
        btn.disabled = true; msg.textContent = "Saving…";
        api("", { action: "settings", stage: pick ? pick.value : s.stage, extra: extra }).then(function (j) {
          S.set.settings = j.settings; btn.disabled = false; msg.textContent = "Saved.";
        }, function (e) { btn.disabled = false; msg.textContent = e.message; });
      };
    }

    host.querySelectorAll("#zaiRange button").forEach(function (b) {
      b.onclick = function () { S.days = +b.getAttribute("data-r"); S.rows = null; S.pat = null; S.open = null; show(); };
    });
    show();
  },
});

function injectStyle() {
  if (document.getElementById("zai-style")) return;
  var st = document.createElement("style");
  st.id = "zai-style";
  st.textContent = [
    ".zai{min-width:0}",
    ".zai-bar{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin:4px 0 14px}",
    ".zai-h{margin:22px 0 10px;font-size:17px;color:var(--ink)}",
    ".zai-card{background:var(--panel);border:1px solid var(--line-2);border-radius:14px;overflow:hidden;box-shadow:0 1px 2px rgba(15,23,42,.06),0 6px 18px rgba(15,23,42,.05)}",
    ".zai-scroll{overflow:auto;max-width:100%}",
    ".zai-t{width:100%;border-collapse:collapse;font-size:14px;font-variant-numeric:tabular-nums}",
    ".zai-t th{position:sticky;top:0;z-index:1;text-align:left;white-space:nowrap;padding:12px 14px;font-size:12px;font-weight:800;letter-spacing:.05em;text-transform:uppercase;color:var(--ink);background:color-mix(in srgb,var(--brand) 16%,var(--panel));border-bottom:2px solid var(--brand)}",
    ".zai-t td{padding:11px 14px;border-bottom:1px solid var(--line-2);vertical-align:top;color:var(--ink)}",
    ".zai-t th.num,.zai-t td.num{text-align:right;white-space:nowrap}",
    ".zai-t th.zai-wide{min-width:260px}",
    ".zai-t td.zai-req{min-width:260px;line-height:1.45}",
    ".zai-t tr.zai-row{cursor:pointer}",
    ".zai-t tr.zai-row:hover td,.zai-t tr.zai-row.on td{background:color-mix(in srgb,var(--brand) 7%,var(--panel))}",
    ".zai-t tr.zai-row:focus-visible{outline:2px solid var(--brand);outline-offset:-2px}",
    ".zai-t tr.zai-detail td{background:var(--panel-2)}",
    ".zai-sub{color:var(--muted);font-size:12.5px;margin-top:3px}",
    ".zai-miss{color:var(--muted);font-size:13px;margin-top:4px}",
    ".zai-tag{display:inline-block;padding:2px 9px;border-radius:999px;font-size:12px;font-weight:800;white-space:nowrap;background:var(--panel-2);color:var(--muted);border:1px solid var(--line-2)}",
    ".zai-s-done,.zai-c-full{background:color-mix(in srgb,var(--brand) 15%,var(--panel));color:var(--brand-d);border-color:color-mix(in srgb,var(--brand) 40%,var(--panel))}",
    ".zai-s-error,.zai-c-none{background:color-mix(in srgb,var(--red) 12%,var(--panel));color:var(--red);border-color:color-mix(in srgb,var(--red) 35%,var(--panel))}",
    ".zai-c-partial,.zai-s-running,.zai-s-queued{background:color-mix(in srgb,var(--blue) 13%,var(--panel));color:var(--blue);border-color:color-mix(in srgb,var(--blue) 35%,var(--panel))}",
    ".zai-one{padding:6px 4px;max-width:1100px}",
    ".zai-one h3{margin:12px 0 6px;font-size:15px}",
    ".zai-q{margin:0 0 8px;font-size:15px;white-space:pre-wrap}",
    ".zai-err{color:var(--red)}",
    ".zai-facts{display:grid;grid-template-columns:max-content 1fr;gap:4px 14px;margin:8px 0;font-size:13.5px}",
    ".zai-facts dt{color:var(--muted);font-weight:700}",
    ".zai-facts dd{margin:0;word-break:break-word}",
    ".zai-ans{white-space:pre-wrap;font:13px/1.5 ui-monospace,SFMono-Regular,Menlo,monospace;background:var(--panel);border:1px solid var(--line-2);border-radius:10px;padding:14px;max-height:620px;overflow:auto}",
    ".zai-stages{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:10px}",
    ".zai-stage{display:flex;flex-direction:column;gap:4px;padding:14px;border:1px solid var(--line-2);border-radius:12px;background:var(--panel);cursor:pointer}",
    ".zai-stage.on{border-color:var(--brand);box-shadow:inset 0 0 0 1px var(--brand)}",
    ".zai-stage input{position:absolute;opacity:0;pointer-events:none}",
    ".zai-stage span{color:var(--muted);font-size:13px;line-height:1.4}",
    ".zai-extra{display:flex;flex-direction:column;gap:6px;margin:18px 0 6px;font-size:14px}",
    ".zai-extra textarea{font:13px ui-monospace,SFMono-Regular,Menlo,monospace;padding:8px;border:1px solid var(--line-2);border-radius:8px;background:var(--panel);color:var(--ink);max-width:420px}",
    ".zai-acts{display:flex;align-items:center;gap:12px;margin-top:12px}",
  ].join("\n");
  document.head.appendChild(st);
}
})();

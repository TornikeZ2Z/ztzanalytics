/* CALL TRANSCRIPTS (ZTZ-201, 1 Dec 2026) — every recorded sales call as a text file, for Ruso to read and to
   analyse in her own Claude. His words: "a simple daily table which drill downs to sales person and then text
   file for each call made by each person".

   Three levels on one page: days -> the sales people on a day -> their calls, each one a .txt. A day or a person's
   day also downloads as a .zip (one .txt per call plus calls.csv), which is what she adds to a Claude Project.

   The words are RingSense's (already stored, nothing new is transcribed). They are customers' own, so they come
   only through /api/_transcripts (bridge/transcripts.py), one day at a time. ADMINS ONLY: the page lives in
   Administration, the shell's ADMIN_ONLY set hides it, and the bridge refuses anyone else. */

(function () {
registerPage({
  id: "transcripts",
  group: "admin",
  title: "Call Transcripts",
  async render(host) {
    var esc = RSC.esc;
    injectStyle();
    var S = { range: 30, days: null, day: null, people: null, person: null, calls: null, open: null, text: {} };

    var HOW = "<p>Every recorded call that RingSense transcribed, by New York day. Pick a day to see each sales "
      + "person, then a person to see their calls. Each call is one text file: when and who, RingSense's summary "
      + "and next steps, then the conversation line by line, marked <b>rep</b> or <b>customer</b>.</p>"
      + "<p><b>Using them in Claude.</b> Download a day (or one person's day) as a .zip and unzip it. In Claude, "
      + "open a Project (for example “Sales calls”), add the .txt files and <b>calls.csv</b> (the list of "
      + "every call in the download), then ask it things like “which calls never asked for the move date?” "
      + "or “compare how Alex and Eli handle price objections”.</p>"
      + "<p><b>Live in Claude.</b> <b>Connect to Claude</b> (top right) adds these calls to your own Claude as a "
      + "connector: Claude then reads days, people, calls and transcripts itself and can search what was said, "
      + "with no downloading. You sign in to it with your own Google account.</p>"
      + "<p><b>Careful:</b> these files hold customers’ names, numbers and words. Keep them in your own Claude "
      + "and your own computer; don’t forward them.</p>"
      + "<p>“Support Zip To Zip” is the shared support line, not one person. Calls without a recording or "
      + "with an empty transcript are not here. Transcripts start on 19 Jun 2026.</p>";

    host.innerHTML = '<div class="ctx">'
      + RSC.pageHeadHtml({ title: "Call Transcripts", key: "transcripts",
          sub: "Every recorded sales call as text: pick a day, then a sales person, then a call.",
          howTitle: "About this page", how: HOW,
          actions: [{ id: "ctxClaude", label: "Connect to Claude", primary: true }] })
      + '<div class="ctx-bar"><nav class="ctx-crumbs" id="ctxCrumbs" aria-label="Where you are"></nav>'
      + '<div class="rs-seg" id="ctxRange" role="tablist" aria-label="Days shown">'
      + '<button role="tab" data-r="7">7 days</button><button role="tab" data-r="30">30 days</button>'
      + '<button role="tab" data-r="90">90 days</button></div></div>'
      + claudeBox()
      + '<div id="ctxBody">' + RSC.loadingHtml("Call Transcripts", "Loading…") + "</div></div>";

    var body = host.querySelector("#ctxBody");

    /* THE CLAUDE CONNECTOR (1 Dec 2026, his ask: "russo wants to have live connection ... an integration kind of
       thing"). A remote MCP server on the bridge (bridge/claude_connector.py) that she adds to her own Claude and
       signs into with her own Google account; this panel is the how-to. */
    function claudeBox() {
      var url = ZTZ.API + "/mcp";
      return '<section class="ctx-claude" id="ctxClaudeBox" hidden aria-label="Connect to Claude">'
        + "<h3>Use these calls in your own Claude, live</h3>"
        + "<ol><li>In Claude, open <b>Settings \u2192 Connectors</b> and choose <b>Add custom connector</b>. "
        + "(On a Team plan an Owner adds it first, under Organization settings \u2192 Connectors; the Free plan "
        + "allows one custom connector.)</li>"
        + "<li>Name it <b>Zip To Zip Moving calls</b> and paste this address:"
        + '<div class="ctx-url"><code id="ctxUrl">' + esc(url) + '</code><button type="button" class="ctx-dl" id="ctxCopy">Copy</button></div></li>'
        + "<li>Press <b>Connect</b>. A Zip To Zip Moving page opens: sign in with your @ziptozipmoving.com Google "
        + "account and press <b>Allow</b>.</li>"
        + "<li>In a chat, switch the connector on from the <b>+</b> (tools) menu and ask, for example: "
        + "<i>\u201cRead Alex Koval\u2019s calls from yesterday and list the objections he struggled with\u201d</i>, "
        + "<i>\u201cWhich calls this week never asked for the move date?\u201d</i>, or "
        + "<i>\u201cCompare how Eli and Natalie open their calls.\u201d</i></li></ol>"
        + '<p class="ctx-note">Claude can only read, and it sees the same calls as this page: days, sales people, '
        + "each call\u2019s transcript, and a search of what was said. It works while your account is a portal admin; "
        + "remove it any time in Claude under Settings \u2192 Connectors.</p></section>";
    }
    host.querySelector("#ctxClaude").onclick = function () {
      var box = host.querySelector("#ctxClaudeBox");
      box.hidden = !box.hidden;
      this.textContent = box.hidden ? "Connect to Claude" : "Hide the Claude steps";
    };
    host.querySelector("#ctxCopy").onclick = function () {
      var b = this, t = host.querySelector("#ctxUrl").textContent;
      (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject(new Error("no clipboard")))
        .then(function () { b.textContent = "Copied"; }, function () { b.textContent = "Select and copy it"; })
        .then(function () { setTimeout(function () { b.textContent = "Copy"; }, 2500); });
    };

    function api(qs) {
      return fetch(ZTZ.API + "/api/_transcripts?" + qs, {
        headers: { "Authorization": "Bearer " + ZTZ.getToken() },
      }).then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) {
          if (r.status === 403) throw new Error("Your account has no access to Call Transcripts.");
          if (!r.ok || j.error) throw new Error(j.error || ("HTTP " + r.status));
          return j;
        });
      });
    }
    function download(qs, fallbackName, btn) {
      var was = btn ? btn.textContent : "";
      if (btn) { btn.disabled = true; btn.textContent = "Preparing…"; }
      return fetch(ZTZ.API + "/api/_transcripts?" + qs, {
        headers: { "Authorization": "Bearer " + ZTZ.getToken() },
      }).then(function (r) {
        if (!r.ok) return r.json().catch(function () { return {}; }).then(function (j) {
          throw new Error(j.error || ("HTTP " + r.status));
        });
        var cd = r.headers.get("Content-Disposition") || "";
        var m = /filename="([^"]+)"/.exec(cd);
        return r.blob().then(function (b) {
          var a = document.createElement("a");
          a.href = URL.createObjectURL(b);
          a.download = (m && m[1]) || fallbackName;
          document.body.appendChild(a);
          a.click();
          setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
        });
      }).then(function () {
        if (btn) { btn.disabled = false; btn.textContent = was; }
      }, function (e) {
        if (!btn) return;
        btn.disabled = false;
        btn.textContent = "Failed, try again";
        btn.title = e.message;
        setTimeout(function () { btn.textContent = was; btn.title = ""; }, 4000);
      });
    }

    function fmtDay(iso, long) {
      var p = String(iso || "").split("-");
      if (p.length !== 3) return esc(iso || "");
      var d = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2], 12));
      return d.toLocaleDateString("en-US", long
        ? { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }
        : { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
    }
    function n(x) { return Number(x || 0).toLocaleString("en-US"); }
    /* the bridge names each file, but a cross-origin page cannot read Content-Disposition, so the page
       names a person's zip itself (a .txt already carries its name from the call list) */
    function zipName(name) {
      var who = String(name || "").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
      return "transcripts_" + S.day + (who ? "_" + who : "") + ".zip";
    }
    /* THE TABLE LOOK (1 Dec 2026, his word on the first version: "no colors no borders no nothing - make it
       proper"): a bordered card, a brand-tinted header, ruled rows and columns, a bar behind every count,
       coloured direction tags and a total row. Text stays in the text colours; colour marks what a thing IS. */
    function bar(v, max) {
      var w = max > 0 ? Math.max(2, Math.round(100 * (v || 0) / max)) : 0;
      return '<div class="ctx-bc"><span class="ctx-bf" style="width:' + w + '%"></span><b>' + n(v) + "</b></div>";
    }
    function card(head, rows, foot) {
      return '<div class="ctx-card"><div class="ctx-scroll"><table class="ctx-t"><thead><tr>' + head + "</tr></thead><tbody>"
        + rows + "</tbody>" + (foot ? "<tfoot><tr>" + foot + "</tr></tfoot>" : "") + "</table></div></div>";
    }
    function initials(name) {
      var p = String(name || "").replace(/[^A-Za-z ]/g, " ").trim().split(/\s+/);
      return ((p[0] || "?").charAt(0) + (p.length > 1 ? p[p.length - 1].charAt(0) : "")).toUpperCase();
    }
    function dirTag(d) {
      return d === "Inbound" ? '<span class="ctx-tag ctx-in">↙ Inbound</span>'
        : d === "Outbound" ? '<span class="ctx-tag ctx-out">↗ Outbound</span>' : '<span class="ctx-tag">—</span>';
    }
    function todayNY() { return new Date().toLocaleDateString("en-CA", { timeZone: "America/New_York" }); }
    function fail(e, retry) { RSC.failed(body, { title: "Call Transcripts couldn't load", error: e.message, onRetry: retry }); }

    /* ------------------------------------------------------------- crumbs */
    function crumbs() {
      var c = ['<button type="button" data-go="days"' + (S.day ? "" : ' aria-current="page"') + ">All days</button>"];
      if (S.day) c.push('<span aria-hidden="true">›</span><button type="button" data-go="people"'
        + (S.person ? "" : ' aria-current="page"') + ">" + esc(fmtDay(S.day)) + "</button>");
      if (S.person) c.push('<span aria-hidden="true">›</span><button type="button" data-go="calls" aria-current="page">'
        + esc(S.person.name) + "</button>");
      var nav = host.querySelector("#ctxCrumbs");
      nav.innerHTML = c.join("");
      nav.querySelectorAll("[data-go]").forEach(function (b) {
        b.onclick = function () {
          var go = b.getAttribute("data-go");
          if (go === "days") { S.day = null; S.person = null; showDays(); }
          else if (go === "people") { S.person = null; showPeople(); }
        };
      });
      host.querySelectorAll("#ctxRange [data-r]").forEach(function (b) {
        b.classList.toggle("on", +b.getAttribute("data-r") === S.range);
      });
      host.querySelector("#ctxRange").hidden = !!S.day;
    }

    /* ------------------------------------------------------------- level 1: days */
    function loadDays() {
      body.innerHTML = RSC.loadingHtml("Call Transcripts", "Loading the days…");
      var to = new Date(), from = new Date(Date.now() - (S.range - 1) * 864e5);
      function iso(d) { return d.toLocaleDateString("en-CA", { timeZone: "America/New_York" }); }
      return api("view=days&from=" + iso(from) + "&to=" + iso(to)).then(function (j) {
        S.days = j.days || [];
        showDays();
      }).catch(function (e) { fail(e, loadDays); });
    }
    function showDays() {
      crumbs();
      if (!S.days) return loadDays();
      var d = S.days;
      if (!d.length) { body.innerHTML = RSC.emptyHtml({ title: "No transcripts in these days" }); return; }
      var calls = d.reduce(function (a, r) { return a + (r.calls || 0); }, 0);
      var mins = d.reduce(function (a, r) { return a + (r.minutes || 0); }, 0);
      var maxCalls = d.reduce(function (a, r) { return Math.max(a, r.calls || 0); }, 0);
      body.innerHTML = RSC.kpisHtml([
        { label: "Calls with a transcript", value: n(calls), sub: "last " + S.range + " days" },
        { label: "A day, on average", value: n(Math.round(calls / d.length)), sub: d.length + " days with calls" },
        { label: "Talk time", value: n(Math.round(mins / 60)) + " h", sub: n(mins) + " minutes recorded" },
      ])
        + card('<th>Day</th><th class="ctx-wide">Calls</th><th class="num">Sales people</th><th class="num">Minutes</th>'
          + '<th class="num">Min / call</th><th class="num">Download</th>',
          d.map(function (r) {
            var dow = new Date(r.day + "T12:00:00Z").getUTCDay(), wk = dow === 0 || dow === 6;
            return '<tr class="ctx-row" data-day="' + esc(r.day) + '" tabindex="0"><td><b>' + esc(fmtDay(r.day)) + "</b>"
              + (r.day === todayNY() ? ' <span class="ctx-tag ctx-today">Today</span>' : wk ? ' <span class="ctx-tag">Weekend</span>' : "")
              + "</td><td>" + bar(r.calls, maxCalls) + '</td><td class="num">' + n(r.people) + '</td><td class="num">' + n(r.minutes)
              + '</td><td class="num">' + (r.calls ? (r.minutes / r.calls).toFixed(1) : "—")
              + '</td><td class="num"><button type="button" class="ctx-dl" data-zip="' + esc(r.day) + '">⬇ Day .zip</button></td></tr>';
          }).join(""),
          '<td>Total · ' + d.length + ' days</td><td><b>' + n(calls) + '</b></td><td class="num">—</td><td class="num">' + n(mins)
            + '</td><td class="num">' + (calls ? (mins / calls).toFixed(1) : "—") + '</td><td></td>');
      wireRows(function (tr) { S.day = tr.getAttribute("data-day"); S.people = null; showPeople(); });
      body.querySelectorAll("[data-zip]").forEach(function (b) {
        b.onclick = function (ev) {
          ev.stopPropagation();
          download("view=zip&day=" + b.getAttribute("data-zip"), "transcripts_" + b.getAttribute("data-zip") + ".zip", b);
        };
      });
    }

    /* ------------------------------------------------------------- level 2: people on a day */
    function showPeople() {
      crumbs();
      if (!S.people || S.people.day !== S.day) {
        body.innerHTML = RSC.loadingHtml("Call Transcripts", "Loading " + fmtDay(S.day) + "…");
        return api("view=people&day=" + S.day).then(function (j) {
          S.people = { day: S.day, rows: j.people || [] };
          showPeople();
        }).catch(function (e) { fail(e, showPeople); });
      }
      var rows = S.people.rows;
      var pCalls = 0, pMins = 0, pMaxCalls = 0, pMaxMins = 0;
      rows.forEach(function (r) {
        pCalls += r.calls || 0; pMins += r.minutes || 0;
        pMaxCalls = Math.max(pMaxCalls, r.calls || 0); pMaxMins = Math.max(pMaxMins, r.minutes || 0);
      });
      body.innerHTML = '<div class="ctx-h"><h2>' + esc(fmtDay(S.day, true)) + "</h2>"
        + '<button type="button" class="rs-btn pri" id="ctxDayZip">Download the whole day (.zip)</button></div>'
        + (rows.length ? card('<th>Sales person</th><th class="ctx-wide">Calls</th><th class="ctx-wide">Minutes</th>'
            + '<th class="num">Min / call</th><th>On the phone</th><th class="num">Download</th>',
          rows.map(function (r, i) {
            var shared = /support zip to zip/i.test(r.name);
            return '<tr class="ctx-row" data-i="' + i + '" tabindex="0"><td><div class="ctx-who"><span class="ctx-av'
              + (shared ? " ctx-av-sh" : "") + '">' + esc(shared ? "SL" : initials(r.name)) + "</span><b>" + esc(r.name) + "</b>"
              + (shared ? ' <span class="ctx-tag">shared line</span>' : "") + "</div></td>"
              + "<td>" + bar(r.calls, pMaxCalls) + "</td><td>" + bar(r.minutes, pMaxMins).replace("ctx-bf", "ctx-bf ctx-bf2")
              + '</td><td class="num">' + (r.calls ? (r.minutes / r.calls).toFixed(1) : "—") + "</td><td>" + esc(r.first) + " – " + esc(r.last)
              + '</td><td class="num"><button type="button" class="ctx-dl" data-pz="' + i + '">⬇ .zip</button></td></tr>';
          }).join(""),
          "<td>Total · " + rows.length + " people</td><td><b>" + n(pCalls) + "</b></td><td><b>" + n(pMins) + '</b></td><td class="num">'
            + (pCalls ? (pMins / pCalls).toFixed(1) : "—") + "</td><td></td><td></td>")
          : RSC.emptyHtml({ title: "No transcripts that day" }));
      body.querySelector("#ctxDayZip").onclick = function () {
        download("view=zip&day=" + S.day, "transcripts_" + S.day + ".zip", this);
      };
      wireRows(function (tr) { S.person = rows[+tr.getAttribute("data-i")]; S.calls = null; S.open = null; showCalls(); });
      body.querySelectorAll("[data-pz]").forEach(function (b) {
        b.onclick = function (ev) {
          ev.stopPropagation();
          var p = rows[+b.getAttribute("data-pz")];
          download("view=zip&day=" + S.day + "&ext=" + encodeURIComponent(p.ext), zipName(p.name), b);
        };
      });
    }

    /* ------------------------------------------------------------- level 3: one person's calls */
    function showCalls() {
      crumbs();
      var key = S.day + "|" + S.person.ext;
      if (!S.calls || S.calls.key !== key) {
        body.innerHTML = RSC.loadingHtml("Call Transcripts", "Loading " + S.person.name + "'s calls…");
        return api("view=calls&day=" + S.day + "&ext=" + encodeURIComponent(S.person.ext)).then(function (j) {
          S.calls = { key: key, rows: j.calls || [] };
          showCalls();
        }).catch(function (e) { fail(e, showCalls); });
      }
      var rows = S.calls.rows;
      body.innerHTML = '<div class="ctx-h"><h2>' + esc(S.person.name) + " · " + esc(fmtDay(S.day)) + "</h2>"
        + '<button type="button" class="rs-btn pri" id="ctxPZip">Download these ' + rows.length + " calls (.zip)</button></div>"
        + card('<th>Time</th><th>Direction</th><th class="num">Min</th><th>Customer</th><th>Job</th>'
          + '<th class="ctx-sum">What it was about</th><th class="num">File</th>',
          rows.map(function (r, i) {
            var open = S.open === r.rid;
            return '<tr class="ctx-row' + (open ? " on" : "") + '" data-i="' + i + '" tabindex="0" aria-expanded="' + open + '">'
              + '<td><b>' + esc(r.time) + '</b> <span class="ctx-car">' + (open ? "▾" : "▸") + "</span></td><td>" + dirTag(r.direction)
              + '</td><td class="num">' + esc(r.minutes) + "</td><td>" + (r.customer ? "<b>" + esc(r.customer) + "</b>" : '<span class="ctx-faint">unknown</span>')
              + "</td><td>" + (r.job ? '<span class="ctx-job">' + esc(r.job) + "</span>" : '<span class="ctx-faint">no lead</span>')
              + '</td><td class="ctx-sum">' + esc(r.summary)
              + '</td><td class="num"><button type="button" class="ctx-dl" data-txt="' + i + '">⬇ .txt</button></td></tr>'
              + (open ? '<tr class="ctx-open"><td colspan="7"><pre class="ctx-pre" id="ctxPre">'
                + (S.text[r.rid] != null ? esc(S.text[r.rid]) : "Loading the transcript…") + "</pre></td></tr>" : "");
          }).join(""));
      body.querySelector("#ctxPZip").onclick = function () {
        download("view=zip&day=" + S.day + "&ext=" + encodeURIComponent(S.person.ext), zipName(S.person.name), this);
      };
      wireRows(function (tr) {
        var r = rows[+tr.getAttribute("data-i")];
        S.open = S.open === r.rid ? null : r.rid;
        showCalls();
        if (S.open && S.text[r.rid] == null) readText(r);
      });
      body.querySelectorAll("[data-txt]").forEach(function (b) {
        b.onclick = function (ev) {
          ev.stopPropagation();
          var r = rows[+b.getAttribute("data-txt")];
          download("view=txt&rid=" + encodeURIComponent(r.rid), r.file, b);
        };
      });
    }
    function readText(r) {
      fetch(ZTZ.API + "/api/_transcripts?view=txt&rid=" + encodeURIComponent(r.rid), {
        headers: { "Authorization": "Bearer " + ZTZ.getToken() },
      }).then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.text();
      }).then(function (t) { S.text[r.rid] = t; }, function (e) { S.text[r.rid] = "Couldn't load it: " + e.message; })
        .then(function () { if (S.open === r.rid) { var p = body.querySelector("#ctxPre"); if (p) p.textContent = S.text[r.rid]; } });
    }

    function wireRows(onOpen) {
      body.querySelectorAll("tr.ctx-row").forEach(function (tr) {
        tr.onclick = function () { onOpen(tr); };
        tr.onkeydown = function (ev) { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); onOpen(tr); } };
      });
    }

    host.querySelectorAll("#ctxRange [data-r]").forEach(function (b) {
      b.onclick = function () { S.range = +b.getAttribute("data-r"); S.days = null; S.day = null; S.person = null; showDays(); };
    });
    showDays();
  },
});

function injectStyle() {
  if (document.getElementById("ctx-style")) return;
  var st = document.createElement("style");
  st.id = "ctx-style";
  st.textContent = [
    ".ctx{min-width:0}",
    ".ctx-bar{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin:4px 0 14px}",
    ".ctx-crumbs{display:flex;align-items:center;gap:6px;flex-wrap:wrap;color:var(--faint);font-size:14px}",
    ".ctx-crumbs button{font:inherit;font-weight:700;background:none;border:0;padding:4px 2px;color:var(--brand);cursor:pointer}",
    ".ctx-crumbs button[aria-current]{color:var(--ink);cursor:default}",
    ".ctx-h{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin:0 0 12px}",
    ".ctx-h h2{margin:0;font-size:18px;color:var(--ink)}",
    ".ctx-card{background:var(--panel);border:1px solid var(--line-2);border-radius:14px;overflow:hidden;box-shadow:0 1px 2px rgba(15,23,42,.06),0 6px 18px rgba(15,23,42,.05)}",
    ".ctx-scroll{overflow:auto;max-width:100%}",
    ".ctx-t{width:100%;border-collapse:collapse;font-size:14px;font-variant-numeric:tabular-nums}",
    ".ctx-t th{position:sticky;top:0;z-index:1;text-align:left;white-space:nowrap;padding:12px 14px;font-size:12px;font-weight:800;letter-spacing:.05em;text-transform:uppercase;color:var(--ink);background:color-mix(in srgb,var(--brand) 16%,var(--panel));border-bottom:2px solid var(--brand);border-right:1px solid color-mix(in srgb,var(--brand) 22%,var(--panel))}",
    ".ctx-t td{padding:11px 14px;border-bottom:1px solid var(--line-2);border-right:1px solid var(--line);vertical-align:middle;color:var(--ink)}",
    ".ctx-t th:last-child,.ctx-t td:last-child{border-right:0}",
    ".ctx-t th.num,.ctx-t td.num{text-align:right}",
    ".ctx-t th.ctx-wide{min-width:170px}",
    ".ctx-t tr.ctx-row{cursor:pointer}",
    ".ctx-t tr.ctx-row td:first-child{box-shadow:inset 3px 0 0 transparent}",
    ".ctx-t tr.ctx-row:hover td:first-child,.ctx-t tr.ctx-row.on td:first-child{box-shadow:inset 3px 0 0 var(--brand)}",
    ".ctx-t tr.ctx-row:focus-visible{outline:2px solid var(--brand);outline-offset:-2px}",
    ".ctx-t tr.ctx-row.on td{background:color-mix(in srgb,var(--brand) 7%,var(--panel))}",
    ".ctx-t tfoot td{font-weight:800;background:var(--panel-2);border-top:2px solid var(--line-2);border-bottom:0}",
    ".ctx-bc{position:relative;display:flex;align-items:center;min-width:150px;height:24px;border-radius:6px;background:var(--panel-2);overflow:hidden}",
    ".ctx-bf{position:absolute;left:0;top:0;bottom:0;border-radius:6px;background:color-mix(in srgb,var(--brand) 55%,transparent)}",
    ".ctx-bf.ctx-bf2{background:color-mix(in srgb,var(--blue) 40%,transparent)}",
    ".ctx-bc b{position:relative;padding:0 9px;font-size:13px;color:var(--ink)}",
    ".ctx-tag{display:inline-block;margin-left:6px;padding:2px 9px;border-radius:999px;font-size:12px;font-weight:800;white-space:nowrap;background:var(--panel-2);color:var(--muted);border:1px solid var(--line-2)}",
    ".ctx-t td .ctx-tag:first-child{margin-left:0}",
    ".ctx-tag.ctx-today{background:var(--brand);color:var(--brand-ink);border-color:var(--brand)}",
    ".ctx-tag.ctx-in{background:color-mix(in srgb,var(--blue) 13%,var(--panel));color:var(--blue);border-color:color-mix(in srgb,var(--blue) 35%,var(--panel))}",
    ".ctx-tag.ctx-out{background:color-mix(in srgb,var(--brand) 15%,var(--panel));color:var(--brand-d);border-color:color-mix(in srgb,var(--brand) 40%,var(--panel))}",
    ".ctx-who{display:flex;align-items:center;gap:9px}",
    ".ctx-av{flex:none;width:30px;height:30px;border-radius:50%;display:grid;place-items:center;font-size:12px;font-weight:800;background:color-mix(in srgb,var(--brand) 20%,var(--panel));color:var(--brand-d);border:1px solid color-mix(in srgb,var(--brand) 45%,var(--panel))}",
    ".ctx-av.ctx-av-sh{background:var(--panel-2);color:var(--muted);border-color:var(--line-2)}",
    ".ctx-job{display:inline-block;padding:2px 8px;border-radius:6px;font:12.5px/1.4 ui-monospace,SFMono-Regular,Menlo,monospace;background:var(--panel-2);border:1px solid var(--line-2);color:var(--ink)}",
    ".ctx-faint{color:var(--faint);font-size:13px}",
    ".ctx-car{color:var(--faint);font-size:12px}",
    ".ctx-dl{font:inherit;font-size:12.5px;font-weight:700;padding:6px 12px;border-radius:8px;cursor:pointer;white-space:nowrap;background:var(--panel);color:var(--brand-d);border:1px solid color-mix(in srgb,var(--brand) 55%,var(--panel))}",
    ".ctx-dl:hover:not(:disabled){background:var(--brand);color:var(--brand-ink);border-color:var(--brand)}",
    ".ctx-dl:disabled{opacity:.6;cursor:default}",
    ".ctx-t td.ctx-sum{color:var(--muted);font-size:13px;max-width:46ch}",
    ".ctx-claude{background:var(--panel);border:1px solid color-mix(in srgb,var(--brand) 45%,var(--panel));border-left:4px solid var(--brand);border-radius:14px;padding:18px 22px;margin:0 0 16px}",
    ".ctx-claude h3{margin:0 0 10px;font-size:16px;color:var(--ink)}",
    ".ctx-claude ol{margin:0 0 10px 20px;padding:0;color:var(--ink);font-size:14px;line-height:1.65}",
    ".ctx-claude li{margin:0 0 8px}",
    ".ctx-url{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:8px 0 2px}",
    ".ctx-url code{padding:7px 10px;border-radius:8px;background:var(--panel-2);border:1px solid var(--line-2);font:13px ui-monospace,SFMono-Regular,Menlo,monospace;color:var(--ink);word-break:break-all}",
    ".ctx-note{margin:0;color:var(--muted);font-size:13px;line-height:1.55}",
    ".ctx-t tr.ctx-open td{background:var(--panel-2);border-left:3px solid var(--brand)}",
    ".ctx-pre{margin:0;white-space:pre-wrap;word-break:break-word;font:13px/1.55 ui-monospace,SFMono-Regular,Menlo,monospace;color:var(--ink);max-height:60vh;overflow:auto}",
    "@media (max-width:700px){.ctx-t .ctx-sum{display:none}.ctx-bc{min-width:90px}}",
  ].join("\n");
  document.head.appendChild(st);
}
})();

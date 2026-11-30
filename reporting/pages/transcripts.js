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
      + "<p><b>Careful:</b> these files hold customers’ names, numbers and words. Keep them in your own Claude "
      + "and your own computer; don’t forward them.</p>"
      + "<p>“Support Zip To Zip” is the shared support line, not one person. Calls without a recording or "
      + "with an empty transcript are not here. Transcripts start on 19 Jun 2026.</p>";

    host.innerHTML = '<div class="ctx">'
      + RSC.pageHeadHtml({ title: "Call Transcripts", key: "transcripts",
          sub: "Every recorded sales call as text: pick a day, then a sales person, then a call.",
          howTitle: "About this page", how: HOW })
      + '<div class="ctx-bar"><nav class="ctx-crumbs" id="ctxCrumbs" aria-label="Where you are"></nav>'
      + '<div class="rs-seg" id="ctxRange" role="tablist" aria-label="Days shown">'
      + '<button role="tab" data-r="7">7 days</button><button role="tab" data-r="30">30 days</button>'
      + '<button role="tab" data-r="90">90 days</button></div></div>'
      + '<div id="ctxBody">' + RSC.loadingHtml("Call Transcripts", "Loading…") + "</div></div>";

    var body = host.querySelector("#ctxBody");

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
      body.innerHTML = RSC.kpisHtml([
        { label: "Calls with a transcript", value: n(calls), sub: "last " + S.range + " days" },
        { label: "A day, on average", value: n(Math.round(calls / d.length)), sub: d.length + " days with calls" },
        { label: "Talk time", value: n(Math.round(mins / 60)) + " h", sub: n(mins) + " minutes recorded" },
      ])
        + '<div class="rs-tablewrap"><table class="rs-table ctx-t"><thead><tr><th>Day</th><th class="num">Calls</th>'
        + '<th class="num">Sales people</th><th class="num">Minutes</th><th class="num">Download</th></tr></thead><tbody>'
        + d.map(function (r) {
          return '<tr class="ctx-row" data-day="' + esc(r.day) + '" tabindex="0"><td><b>' + esc(fmtDay(r.day)) + "</b></td>"
            + '<td class="num">' + n(r.calls) + '</td><td class="num">' + n(r.people) + '</td><td class="num">' + n(r.minutes)
            + '</td><td class="num"><button type="button" class="rs-btn ctx-dl" data-zip="' + esc(r.day) + '">Day .zip</button></td></tr>';
        }).join("") + "</tbody></table></div>";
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
      body.innerHTML = '<div class="ctx-h"><h2>' + esc(fmtDay(S.day, true)) + "</h2>"
        + '<button type="button" class="rs-btn pri" id="ctxDayZip">Download the whole day (.zip)</button></div>'
        + (rows.length ? '<div class="rs-tablewrap"><table class="rs-table ctx-t"><thead><tr><th>Sales person</th>'
          + '<th class="num">Calls</th><th class="num">Minutes</th><th>First call</th><th>Last call</th>'
          + '<th class="num">Download</th></tr></thead><tbody>'
          + rows.map(function (r, i) {
            return '<tr class="ctx-row" data-i="' + i + '" tabindex="0"><td><b>' + esc(r.name) + "</b>"
              + (/support zip to zip/i.test(r.name) ? ' <span class="rs-pill mute">shared line</span>' : "") + "</td>"
              + '<td class="num">' + n(r.calls) + '</td><td class="num">' + n(r.minutes) + "</td><td>" + esc(r.first)
              + "</td><td>" + esc(r.last) + '</td><td class="num"><button type="button" class="rs-btn ctx-dl" data-pz="' + i
              + '">.zip</button></td></tr>';
          }).join("") + "</tbody></table></div>"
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
        + '<div class="rs-tablewrap"><table class="rs-table ctx-t"><thead><tr><th>Time</th><th>Direction</th>'
        + '<th class="num">Min</th><th>Customer</th><th>Job</th><th class="ctx-sum">What it was about</th><th class="num">File</th></tr></thead><tbody>'
        + rows.map(function (r, i) {
          var open = S.open === r.rid;
          return '<tr class="ctx-row' + (open ? " on" : "") + '" data-i="' + i + '" tabindex="0" aria-expanded="' + open + '">'
            + "<td><b>" + esc(r.time) + "</b></td><td>" + esc(r.direction) + '</td><td class="num">' + esc(r.minutes)
            + "</td><td>" + esc(r.customer) + "</td><td>" + esc(r.job) + '</td><td class="ctx-sum">' + esc(r.summary)
            + '</td><td class="num"><button type="button" class="rs-btn ctx-dl" data-txt="' + i + '">.txt</button></td></tr>'
            + (open ? '<tr class="ctx-open"><td colspan="7"><pre class="ctx-pre" id="ctxPre">'
              + (S.text[r.rid] != null ? esc(S.text[r.rid]) : "Loading the transcript…") + "</pre></td></tr>" : "");
        }).join("") + "</tbody></table></div>";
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
    ".ctx-t tr.ctx-row{cursor:pointer}",
    ".ctx-t tr.ctx-row:focus-visible{outline:2px solid var(--brand);outline-offset:-2px}",
    ".ctx-t tr.ctx-row.on td{background:var(--panel-2)}",
    ".ctx-t .ctx-dl{padding:5px 10px;font-size:12px}",
    ".ctx-t td.ctx-sum{color:var(--muted);font-size:13px;max-width:46ch}",
    ".ctx-t tr.ctx-open td{background:var(--panel-2)}",
    ".ctx-pre{margin:0;white-space:pre-wrap;word-break:break-word;font:13px/1.55 ui-monospace,SFMono-Regular,Menlo,monospace;color:var(--ink);max-height:60vh;overflow:auto}",
    "@media (max-width:700px){.ctx-t .ctx-sum{display:none}}",
  ].join("\n");
  document.head.appendChild(st);
}
})();

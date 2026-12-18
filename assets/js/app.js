/* PLACEMODS - navigasi, tema dan carian Modrinth */

(function () {
  "use strict";

  var API = "https://api.modrinth.com/v2/search";
  var PAGE_SIZE = 20;

  var splash = document.getElementById("splash");
  var menuBtn = document.getElementById("menuBtn");
  var scrim = document.getElementById("scrim");
  var sidebar = document.getElementById("sidebar");
  var themeBtn = document.getElementById("themeBtn");
  var themeIcon = document.getElementById("themeIcon");

  var form = document.getElementById("modForm");
  var queryInput = document.getElementById("modQuery");
  var typeSelect = document.getElementById("modType");
  var loaderSelect = document.getElementById("modLoader");
  var versionInput = document.getElementById("modVersion");
  var sortSelect = document.getElementById("modSort");
  var curseBtn = document.getElementById("curseBtn");
  var statusEl = document.getElementById("modStatus");
  var resultsEl = document.getElementById("modResults");
  var moreBtn = document.getElementById("modMore");

  var state = { query: "", offset: 0, total: 0, loading: false, seq: 0 };
  var debounceTimer = null;

  /* ===== Tema ===== */
  function applyTheme(mode) {
    document.documentElement.setAttribute("data-theme", mode);
    themeIcon.textContent = mode === "dark" ? "light_mode" : "dark_mode";
    try { localStorage.setItem("placemods-theme", mode); } catch (e) { /* simpanan tidak tersedia */ }
  }
  var saved = null;
  try { saved = localStorage.getItem("placemods-theme"); } catch (e) { /* simpanan tidak tersedia */ }
  applyTheme(saved || (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));
  themeBtn.addEventListener("click", function () {
    var current = document.documentElement.getAttribute("data-theme");
    applyTheme(current === "dark" ? "light" : "dark");
  });

  /* ===== Sidebar ===== */
  function setSidebar(open) {
    document.body.classList.toggle("sidebar-open", open);
    if (scrim) scrim.hidden = !open;
    menuBtn.setAttribute("aria-expanded", String(open));
    menuBtn.querySelector("span").textContent = open ? "close" : "menu";
    menuBtn.setAttribute("aria-label", open ? "Tutup menu navigasi" : "Buka menu navigasi");
  }
  menuBtn.addEventListener("click", function () {
    setSidebar(!document.body.classList.contains("sidebar-open"));
  });
  scrim.addEventListener("click", function () { setSidebar(false); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && document.body.classList.contains("sidebar-open")) setSidebar(false);
  });

  /* ===== Navigasi seksyen ===== */
  var SECTIONS = ["utama", "launcher", "mods", "panduan", "tentang"];

  function showSection(id) {
    if (SECTIONS.indexOf(id) === -1) id = "utama";
    SECTIONS.forEach(function (name) {
      var el = document.getElementById(name);
      if (el) {
        var visible = name === id;
        el.hidden = !visible;
        el.classList.toggle("is-visible", visible);
      }
    });
    document.querySelectorAll(".nav-item").forEach(function (item) {
      item.classList.toggle("is-active", item.getAttribute("data-nav") === id);
    });
    if (window.scrollY > 0) window.scrollTo({ top: 0, behavior: "auto" });
    if (document.body.classList.contains("sidebar-open")) setSidebar(false);
    if (id === "mods" && !state.loading && resultsEl.children.length === 0) runSearch(true);
  }

  function routeFromHash() {
    showSection(window.location.hash.replace("#", ""));
  }
  window.addEventListener("hashchange", routeFromHash);
  routeFromHash();

  document.querySelectorAll("[data-nav]").forEach(function (link) {
    link.addEventListener("click", function () {
      if (document.body.classList.contains("sidebar-open")) setSidebar(false);
    });
  });

  /* ===== Carian Modrinth ===== */
  function fmtCount(n) {
    if (n >= 1000000) return (n / 1000000).toFixed(1) + "M";
    if (n >= 1000) return (n / 1000).toFixed(1) + "K";
    return String(n);
  }

  function fmtDate(iso) {
    try { return new Date(iso).toLocaleDateString("ms-MY", { day: "numeric", month: "short", year: "numeric" }); }
    catch (e) { return ""; }
  }

  function esc(s) {
    var d = document.createElement("div");
    d.textContent = s == null ? "" : String(s);
    return d.innerHTML.replace(/"/g, "&quot;");
  }

  function buildFacets() {
    var facets = [];
    var type = typeSelect.value;
    if (type) facets.push(["project_type:" + type]);
    var loader = loaderSelect.value;
    if (loader) facets.push(["categories:" + loader]);
    var ver = versionInput.value.trim();
    if (/^\d+\.\d+(\.\d+)?$/.test(ver)) facets.push(["versions:" + ver]);
    return facets;
  }

  function skeletons(count) {
    var html = "";
    for (var i = 0; i < count; i++) {
      html += '<div class="mod-skeleton" aria-hidden="true">'
        + '<div class="skel-row"><div class="skel skel-icon"></div>'
        + '<div class="skel-lines"><div class="skel skel-line w60"></div><div class="skel skel-line w40"></div></div></div>'
        + '<div class="skel skel-line w90"></div>'
        + '<div class="skel skel-line w60"></div>'
        + '</div>';
    }
    return html;
  }

  function setStatus(msg, isError) {
    statusEl.textContent = msg || "";
    statusEl.classList.toggle("is-error", Boolean(isError));
  }

  function modCard(hit) {
    var icon = hit.icon_url
      ? '<img class="mod-icon" src="' + esc(hit.icon_url) + '" alt="" width="48" height="48" loading="lazy">'
      : '<span class="mod-icon" style="display:grid;place-items:center;color:var(--outline)"><span class="material-symbols-rounded">category</span></span>';
    var url = "https://modrinth.com/" + hit.project_type + "/" + hit.slug;
    var loaders = (hit.display_categories || [])
      .filter(function (c) {
        return ["fabric", "forge", "neoforge", "quilt"].indexOf(c) !== -1;
      })
      .map(function (c) { return '<span class="mod-tag">' + esc(c) + "</span>"; })
      .join("");
    return '<article class="mod-card">'
      + '<div class="mod-card-top">' + icon
      + '<div class="mod-titles"><h3>' + esc(hit.title) + "</h3>"
      + "<p>" + esc(hit.author) + "</p></div></div>"
      + '<p class="mod-desc">' + esc(hit.description) + "</p>"
      + '<div class="mod-tags">'
      + '<span class="mod-tag"><span class="material-symbols-rounded" aria-hidden="true">download</span>' + fmtCount(hit.downloads) + "</span>"
      + '<span class="mod-tag"><span class="material-symbols-rounded" aria-hidden="true">favorite</span>' + fmtCount(hit.follows) + "</span>"
      + '<span class="mod-tag">' + esc(fmtDate(hit.date_modified)) + "</span>"
      + loaders
      + "</div>"
      + '<a class="btn btn-filled" href="' + esc(url) + '" target="_blank" rel="noopener">Buka di Modrinth'
      + '<span class="material-symbols-rounded" aria-hidden="true">open_in_new</span></a>'
      + "</article>";
  }

  function runSearch(reset) {
    if (state.loading) return;
    state.loading = true;
    var seq = ++state.seq;
    var offset = reset ? 0 : state.offset;

    var params = new URLSearchParams();
    params.set("limit", String(PAGE_SIZE));
    params.set("offset", String(offset));
    params.set("index", sortSelect.value);
    var q = queryInput.value.trim();
    if (q) params.set("query", q);
    var facets = buildFacets();
    if (facets.length) params.set("facets", JSON.stringify(facets));

    if (reset) {
      resultsEl.innerHTML = skeletons(6);
      moreBtn.hidden = true;
      setStatus("Sedang mencari...");
    }

    fetch(API + "?" + params.toString(), { headers: { Accept: "application/json" } })
      .then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.json();
      })
      .then(function (data) {
        if (seq !== state.seq) return;
        state.loading = false;
        state.offset = offset + PAGE_SIZE;
        state.total = data.total_hits;

        var hits = data.hits || [];
        if (reset) resultsEl.innerHTML = "";

        if (!hits.length && reset) {
          resultsEl.innerHTML = '<div class="mod-empty">'
            + '<span class="material-symbols-rounded" aria-hidden="true">search_off</span>'
            + "<p>Tiada hasil untuk carian ini. Cuba istilah lain atau longgarkan penapis.</p></div>";
          setStatus("");
          return;
        }

        var html = hits.map(modCard).join("");
        if (reset) resultsEl.innerHTML = html;
        else resultsEl.insertAdjacentHTML("beforeend", html);

        var shown = resultsEl.querySelectorAll(".mod-card").length;
        var remaining = state.total - shown;
        if (remaining > 0) {
          moreBtn.hidden = false;
          moreBtn.textContent = "Muat Lebih Banyak (" + remaining + " lagi)";
        } else {
          moreBtn.hidden = true;
        }
        setStatus("Dijumpai " + state.total.toLocaleString("ms-MY") + " projek" + (q ? ' untuk "' + q + '"' : ""));
      })
      .catch(function () {
        if (seq !== state.seq) return;
        state.loading = false;
        if (reset) resultsEl.innerHTML = "";
        setStatus("Carian gagal. Semak sambungan internet anda dan cuba lagi.", true);
        moreBtn.hidden = true;
        var retry = document.createElement("button");
        retry.className = "btn btn-tonal";
        retry.textContent = "Cuba Lagi";
        retry.addEventListener("click", function () { runSearch(reset); });
        statusEl.appendChild(document.createElement("br"));
        statusEl.appendChild(retry);
      });
  }

  function scheduleSearch() {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(function () { runSearch(true); }, 450);
  }

  form.addEventListener("submit", function (e) { e.preventDefault(); runSearch(true); });
  queryInput.addEventListener("input", scheduleSearch);
  [typeSelect, loaderSelect, sortSelect].forEach(function (el) {
    el.addEventListener("change", function () { runSearch(true); });
  });
  versionInput.addEventListener("change", function () { runSearch(true); });
  moreBtn.addEventListener("click", function () { runSearch(false); });

  curseBtn.addEventListener("click", function () {
    var q = queryInput.value.trim() || "mods";
    var type = typeSelect.value;
    var cls = { mod: "mc-mods", modpack: "modpacks", resourcepack: "texture-packs", shader: "shaders" }[type] || "mc-mods";
    var url = "https://www.curseforge.com/minecraft/search?search=" + encodeURIComponent(q) + "&class=" + cls;
    window.open(url, "_blank", "noopener");
  });

  /* ===== Splash ===== */
  function hideSplash() {
    splash.classList.add("is-hidden");
    setTimeout(function () { splash.remove(); }, 500);
  }
  if (document.readyState === "complete") hideSplash();
  else window.addEventListener("load", function () { setTimeout(hideSplash, 600); });
})();

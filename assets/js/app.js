/* PLACEMODS - navigasi, tema dan carian Modrinth (gaya UI Modrinth) */

(function () {
  "use strict";

  var API = "https://api.modrinth.com/v2/search";
  var TAG = "https://api.modrinth.com/v2/tag/";

  var splash = document.getElementById("splash");
  var menuBtn = document.getElementById("menuBtn");
  var scrim = document.getElementById("scrim");
  var themeBtn = document.getElementById("themeBtn");
  var themeIcon = document.getElementById("themeIcon");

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
    themeIcon.classList.add("is-spinning");
    setTimeout(function () { themeIcon.classList.remove("is-spinning"); }, 500);
    applyTheme(document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark");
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
    if (id === "mods" && !state.loading && resultsEl.children.length === 0) {
      loadTags().then(function () { runSearch(); });
    }
  }

  function routeFromHash() {
    showSection(window.location.hash.replace("#", ""));
  }
  window.addEventListener("hashchange", routeFromHash);

  document.querySelectorAll("[data-nav]").forEach(function (link) {
    link.addEventListener("click", function () {
      if (document.body.classList.contains("sidebar-open")) setSidebar(false);
    });
  });

  /* ===== Butiran gerak (topbar) ===== */
  var topbar = document.querySelector(".topbar");
  window.addEventListener("scroll", function () {
    topbar.classList.toggle("is-scrolled", window.scrollY > 8);
  }, { passive: true });

  /* ===== Data penapis langsung dari API Modrinth ===== */
  var tags = { versions: [], loaders: [], categories: [], licenses: [], loaded: false, promise: null };

  function loadTags() {
    if (tags.loaded || tags.promise) return tags.promise || Promise.resolve();
    tags.promise = Promise.all([
      fetch(TAG + "game_version").then(function (r) { return r.json(); }),
      fetch(TAG + "loader").then(function (r) { return r.json(); }),
      fetch(TAG + "category").then(function (r) { return r.json(); }),
      fetch(TAG + "license").then(function (r) { return r.json(); })
    ]).then(function (res) {
      tags.versions = res[0] || [];
      tags.loaders = res[1] || [];
      tags.categories = res[2] || [];
      tags.licenses = res[3] || [];
      tags.loaded = true;
      renderFilterOptions();
    });
    return tags.promise;
  }

  /* ===== Elemen carian ===== */
  var queryInput = document.getElementById("modQuery");
  var sortSelect = document.getElementById("modSort");
  var limitSelect = document.getElementById("modLimit");
  var filterBtn = document.getElementById("filterBtn");
  var filterCount = document.getElementById("filterCount");
  var statusEl = document.getElementById("modStatus");
  var resultsEl = document.getElementById("modResults");
  var pagePrev = document.getElementById("pagePrev");
  var pageNext = document.getElementById("pageNext");
  var pageInfo = document.getElementById("pageInfo");
  var activeFiltersEl = document.getElementById("activeFilters");

  var modal = document.getElementById("filterModal");
  var modalClose = document.getElementById("modalClose");
  var modalDone = document.getElementById("modalDone");
  var verSearch = document.getElementById("verSearch");
  var verChips = document.getElementById("verChips");
  var loaderChips = document.getElementById("loaderChips");
  var catChips = document.getElementById("catChips");
  var envChips = document.getElementById("envChips");
  var licSelect = document.getElementById("licSelect");
  var clearBtn = document.getElementById("clearFilters");

  var state = {
    query: "", type: "mod", sort: "relevance", limit: 10, page: 1, total: 0,
    loading: false, seq: 0,
    filters: { versions: [], loaders: [], categories: [], env: [], license: "" }
  };

  var fetchTimer = null;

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

  /* ===== Modal penapis ===== */
  function openModal() {
    loadTags();
    modal.hidden = false;
    requestAnimationFrame(function () { modal.classList.add("is-open"); });
    modalClose.focus();
  }
  function closeModal() {
    modal.classList.remove("is-open");
    setTimeout(function () { modal.hidden = true; }, 250);
    filterBtn.focus();
  }
  filterBtn.addEventListener("click", openModal);
  modalClose.addEventListener("click", closeModal);
  modalDone.addEventListener("click", closeModal);
  modal.querySelector("[data-close-modal]").addEventListener("click", closeModal);
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      if (!modal.hidden) closeModal();
      if (document.body.classList.contains("sidebar-open")) setSidebar(false);
    }
  });

  /* ===== rendering cip penapis ===== */
  function svgIcon(svgStr) {
    if (svgStr && svgStr.indexOf("<svg") === 0) return '<span class="chip-icon">' + svgStr + "</span>";
    return "";
  }

  function loadersForType(type) {
    return tags.loaders.filter(function (l) {
      return (l.supported_project_types || []).indexOf(type) !== -1;
    });
  }

  function categoriesForType(type) {
    return tags.categories.filter(function (c) {
      return c.project_type === type && c.name !== "128x" && c.name !== "16x" && c.name !== "256x" && c.name !== "32x" && c.name !== "512x" && c.name !== "64x" && c.name !== "8x" && c.name !== "fontpacks" && c.name !== "audio";
    });
  }

  function renderFilterOptions() {
    var q = (verSearch.value || "").trim().toLowerCase();

    verChips.innerHTML = tags.versions
      .filter(function (v) { return !q || v.version.toLowerCase().indexOf(q) !== -1; })
      .slice(0, 120)
      .map(function (v) {
        var on = state.filters.versions.indexOf(v.version) !== -1;
        return '<button class="fchip vtype-' + esc(v.version_type) + '" data-ver="' + esc(v.version) + '" aria-pressed="' + on + '">'
          + '<span class="ver-dot" aria-hidden="true"></span>' + esc(v.version) + "</button>";
      }).join("") || '<p class="chip-empty">Tiada versi sepadan</p>';

    loaderChips.innerHTML = loadersForType(state.type).map(function (l) {
      var on = state.filters.loaders.indexOf(l.name) !== -1;
      return '<button class="fchip" data-loader="' + esc(l.name) + '" aria-pressed="' + on + '">'
        + svgIcon(l.icon) + esc(l.name) + "</button>";
    }).join("");

    catChips.innerHTML = categoriesForType(state.type).map(function (c) {
      var on = state.filters.categories.indexOf(c.name) !== -1;
      return '<button class="fchip" data-cat="' + esc(c.name) + '" aria-pressed="' + on + '">'
        + svgIcon(c.icon) + esc(c.name) + "</button>";
    }).join("");

    envChips.querySelectorAll(".fchip").forEach(function (btn) {
      btn.setAttribute("aria-pressed", String(state.filters.env.indexOf(btn.getAttribute("data-env")) !== -1));
    });

    if (licSelect.options.length <= 1) {
      tags.licenses.forEach(function (lic) {
        var opt = document.createElement("option");
        opt.value = lic.short;
        opt.textContent = lic.name + " (" + lic.short + ")";
        licSelect.appendChild(opt);
      });
    }
    licSelect.value = state.filters.license;

    var n = state.filters.versions.length + state.filters.loaders.length
      + state.filters.categories.length + state.filters.env.length + (state.filters.license ? 1 : 0);
    filterCount.textContent = n;
    filterCount.hidden = n === 0;
    renderActiveFilters();
  }

  function renderActiveFilters() {
    var chips = [];
    state.filters.versions.forEach(function (v) {
      chips.push({ kind: "ver", value: v, label: v });
    });
    state.filters.loaders.forEach(function (l) {
      chips.push({ kind: "loader", value: l, label: l });
    });
    state.filters.categories.forEach(function (c) {
      chips.push({ kind: "cat", value: c, label: c });
    });
    state.filters.env.forEach(function (e) {
      chips.push({ kind: "env", value: e, label: e === "client" ? "Pelanggan" : "Pelayan" });
    });
    if (state.filters.license) {
      chips.push({ kind: "lic", value: state.filters.license, label: state.filters.license });
    }

    if (!chips.length) { activeFiltersEl.innerHTML = ""; return; }

    activeFiltersEl.innerHTML = chips.map(function (c) {
      return '<button class="afchip" data-kind="' + c.kind + '" data-value="' + esc(c.value) + '" aria-label="Buang penapis ' + esc(c.label) + '">'
        + esc(c.label) + '<span class="material-symbols-rounded" aria-hidden="true">close</span></button>';
    }).join("") + '<button id="afClear" class="afchip afchip-clear">Kosongkan</button>';
  }

  function toggleFilter(kind, value, on) {
    var arr = null;
    if (kind === "ver") arr = state.filters.versions;
    else if (kind === "loader") arr = state.filters.loaders;
    else if (kind === "cat") arr = state.filters.categories;
    else if (kind === "env") arr = state.filters.env;

    if (kind === "lic") { state.filters.license = on ? value : ""; }
    else if (arr) {
      var i = arr.indexOf(value);
      if (on && i === -1) arr.push(value);
      if (!on && i !== -1) arr.splice(i, 1);
    }
    renderFilterOptions();
    scheduleSearch();
  }

  function clearAllFilters() {
    state.filters = { versions: [], loaders: [], categories: [], env: [], license: "" };
    renderFilterOptions();
    scheduleSearch();
  }

  function chipContainer(kind, container) {
    container.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-" + kind + "]");
      if (!btn) return;
      var on = btn.getAttribute("aria-pressed") !== "true";
      btn.setAttribute("aria-pressed", String(on));
      toggleFilter(kind, btn.getAttribute("data-" + kind), on);
    });
  }
  chipContainer("ver", verChips);
  chipContainer("loader", loaderChips);
  chipContainer("cat", catChips);
  chipContainer("env", envChips);

  activeFiltersEl.addEventListener("click", function (e) {
    var btn = e.target.closest(".afchip");
    if (!btn) return;
    if (btn.id === "afClear") { clearAllFilters(); return; }
    toggleFilter(btn.getAttribute("data-kind"), btn.getAttribute("data-value"), false);
  });

  licSelect.addEventListener("change", function () {
    state.filters.license = licSelect.value;
    renderFilterOptions();
    scheduleSearch();
  });
  clearBtn.addEventListener("click", clearAllFilters);
  verSearch.addEventListener("input", function () {
    clearTimeout(fetchTimer);
    fetchTimer = setTimeout(renderFilterOptions, 200);
  });

  /* ===== Jenis, susun, paparan ===== */
  document.querySelectorAll(".mod-tab").forEach(function (tab) {
    tab.addEventListener("click", function () {
      if (tab.getAttribute("data-type") === state.type) return;
      document.querySelectorAll(".mod-tab").forEach(function (t) {
        t.classList.remove("is-active");
        t.setAttribute("aria-selected", "false");
      });
      tab.classList.add("is-active");
      tab.setAttribute("aria-selected", "true");
      state.type = tab.getAttribute("data-type");
      state.filters.loaders = [];
      state.filters.categories = [];
      renderFilterOptions();
      scheduleSearch();
    });
  });
  sortSelect.addEventListener("change", function () {
    state.sort = sortSelect.value;
    scheduleSearch();
  });
  limitSelect.addEventListener("change", function () {
    state.limit = parseInt(limitSelect.value, 10) || 10;
    scheduleSearch();
  });
  queryInput.addEventListener("input", function () {
    state.query = queryInput.value.trim();
    clearTimeout(fetchTimer);
    fetchTimer = setTimeout(function () { runSearch(); }, 450);
  });

  function scheduleSearch() {
    clearTimeout(fetchTimer);
    fetchTimer = setTimeout(function () { runSearch(); }, 300);
  }

  /* ===== Facet ===== */
  function buildFacets() {
    var facets = [["project_type:" + state.type]];
    state.filters.versions.forEach(function (v) { facets.push(["versions:" + v]); });
    state.filters.loaders.forEach(function (l) { facets.push(["categories:" + l]); });
    state.filters.categories.forEach(function (c) { facets.push(["categories:" + c]); });
    if (state.filters.env.indexOf("client") !== -1) {
      facets.push(["client_side:required", "client_side:optional"]);
    }
    if (state.filters.env.indexOf("server") !== -1) {
      facets.push(["server_side:required", "server_side:optional"]);
    }
    if (state.filters.license) facets.push(["license:" + state.filters.license]);
    return facets;
  }

  /* ===== Carian & paginasi ===== */
  function skeletons(count) {
    var html = "";
    for (var i = 0; i < count; i++) {
      html += '<div class="mod-row mod-skeleton" aria-hidden="true">'
        + '<div class="skel skel-icon"></div>'
        + '<div class="skel-lines"><div class="skel skel-line w60"></div><div class="skel skel-line w90"></div><div class="skel skel-line w40"></div></div>'
        + "</div>";
    }
    return html;
  }

  function setStatus(msg, isError) {
    statusEl.textContent = msg || "";
    statusEl.classList.toggle("is-error", Boolean(isError));
  }

  function modRow(hit) {
    var icon = hit.icon_url
      ? '<img class="mod-icon" src="' + esc(hit.icon_url) + '" alt="" width="60" height="60" loading="lazy">'
      : '<span class="mod-icon mod-icon-blank" aria-hidden="true"><span class="material-symbols-rounded">category</span></span>';
    var url = "https://modrinth.com/" + hit.project_type + "/" + hit.slug;
    var tagsHtml = (hit.display_categories || []).slice(0, 4).map(function (c) {
      return '<span class="mod-tag">' + esc(c) + "</span>";
    }).join("");
    return '<article class="mod-row">'
      + icon
      + '<div class="mod-row-main">'
      + '<h3><a href="' + esc(url) + '" target="_blank" rel="noopener">' + esc(hit.title) + "</a>"
      + ' <span class="mod-author">oleh ' + esc(hit.author) + "</span></h3>"
      + '<p class="mod-desc">' + esc(hit.description) + "</p>"
      + '<div class="mod-tags">' + tagsHtml + "</div>"
      + "</div>"
      + '<div class="mod-row-stats">'
      + '<span class="stat"><span class="material-symbols-rounded" aria-hidden="true">download</span>' + fmtCount(hit.downloads) + "</span>"
      + '<span class="stat"><span class="material-symbols-rounded" aria-hidden="true">favorite</span>' + fmtCount(hit.follows) + "</span>"
      + '<span class="mod-date">' + esc(fmtDate(hit.date_modified)) + "</span>"
      + "</div>"
      + "</article>";
  }

  function runSearch() {
    if (state.loading) return;
    state.loading = true;
    var seq = ++state.seq;

    var params = new URLSearchParams();
    params.set("limit", String(state.limit));
    params.set("offset", String((state.page - 1) * state.limit));
    params.set("index", state.sort);
    if (state.query) params.set("query", state.query);
    params.set("facets", JSON.stringify(buildFacets()));

    resultsEl.innerHTML = skeletons(state.limit > 10 ? 10 : state.limit);
    pagePrev.disabled = true;
    pageNext.disabled = true;
    setStatus("Sedang mencari...");

    fetch(API + "?" + params.toString(), { headers: { Accept: "application/json" } })
      .then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.json();
      })
      .then(function (data) {
        if (seq !== state.seq) return;
        state.loading = false;
        state.total = data.total_hits;
        var hits = data.hits || [];

        if (!hits.length) {
          resultsEl.innerHTML = '<div class="mod-empty">'
            + '<span class="material-symbols-rounded" aria-hidden="true">search_off</span>'
            + "<p>Tiada hasil untuk carian ini. Cuba istilah lain atau longgarkan penapis.</p></div>";
          setStatus("");
          pageInfo.textContent = "";
          return;
        }

        resultsEl.innerHTML = hits.map(modRow).join("");
        var totalPages = Math.max(1, Math.ceil(state.total / state.limit));
        pageInfo.textContent = "Muka " + state.page + " daripada " + totalPages.toLocaleString("ms-MY");
        pagePrev.disabled = state.page <= 1;
        pageNext.disabled = state.page >= totalPages;
        setStatus(state.total.toLocaleString("ms-MY") + " projek dijumpai" + (state.query ? ' untuk "' + state.query + '"' : ""));
      })
      .catch(function () {
        if (seq !== state.seq) return;
        state.loading = false;
        resultsEl.innerHTML = "";
        setStatus("Carian gagal. Semak sambungan internet anda dan cuba lagi.", true);
        pageInfo.textContent = "";
        var retry = document.createElement("button");
        retry.className = "btn btn-tonal";
        retry.textContent = "Cuba Lagi";
        retry.addEventListener("click", function () { runSearch(); });
        statusEl.appendChild(document.createElement("br"));
        statusEl.appendChild(retry);
      });
  }

  pagePrev.addEventListener("click", function () {
    if (state.page > 1) { state.page--; runSearch(); }
  });
  pageNext.addEventListener("click", function () { state.page++; runSearch(); });

  /* ===== Splash (bebas dari event load, dengan fallback keras) ===== */
  function hideSplash() {
    if (!splash.parentNode) return;
    splash.classList.add("is-hidden");
    setTimeout(function () { if (splash.parentNode) splash.remove(); }, 500);
  }
  if (document.readyState !== "loading") setTimeout(hideSplash, 400);
  else document.addEventListener("DOMContentLoaded", function () { setTimeout(hideSplash, 400); });
  setTimeout(hideSplash, 3000);

  routeFromHash();
})();

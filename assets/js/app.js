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

  /* ===== Bahasa ===== */
  function T(s) { return window.PM2I18N ? window.PM2I18N.t(s) : s; }
  function TF(s, vars) { return window.PM2I18N ? window.PM2I18N.tf(s, vars) : s; }
  function LOCALE() { return window.PM2I18N ? window.PM2I18N.locale() : "ms-MY"; }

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
    menuBtn.setAttribute("aria-label", open ? T("Tutup menu navigasi") : T("Buka menu navigasi"));
  }
  menuBtn.addEventListener("click", function () {
    setSidebar(!document.body.classList.contains("sidebar-open"));
  });
  scrim.addEventListener("click", function () { setSidebar(false); });

  /* ===== Navigasi seksyen ===== */
  var SECTIONS = ["utama", "launcher", "mods", "create", "panduan", "tentang", "ai"];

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
    document.body.classList.toggle("page-ai", id === "ai");
    document.documentElement.classList.toggle("page-ai", id === "ai");
    document.body.classList.toggle("page-create", id === "create");
    document.documentElement.classList.toggle("page-create", id === "create");
    if (id === "ai" || id === "create" || window.scrollY > 0) window.scrollTo({ top: 0, behavior: "auto" });
    if (document.body.classList.contains("sidebar-open")) setSidebar(false);
    if (id === "mods" && !state.loading && resultsEl.children.length === 0) {
      loadTags().then(function () { runSearch(); });
    }
    if (id === "launcher") loadGitHubReleases();
    if (id === "ai") {
      if (aiSettings && !aiSettings.hidden) aiSettingsBtn.setAttribute("aria-expanded", "false");
      aiRefresh();
      setTimeout(function () { aiInput.focus(); }, 300);
    }
    if (id === "create" && window.PM2Create && window.PM2Create.show) window.PM2Create.show();
    if (id !== "create" && window.PM2Create && window.PM2Create.hide) window.PM2Create.hide();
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
  function syncTopbarH() {
    document.documentElement.style.setProperty("--topbar-h", topbar.offsetHeight + "px");
  }
  syncTopbarH();
  window.addEventListener("resize", syncTopbarH);
  window.addEventListener("load", syncTopbarH);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(syncTopbarH);
  window.addEventListener("scroll", function () {
    topbar.classList.toggle("is-scrolled", window.scrollY > 8);
  }, { passive: true });

  /* ===== Data penapis langsung dari API Modrinth ===== */
  var CACHE_PREFIX = "pm2-";
  var MIN = 60000, HOUR = 3600000, DAY = 86400000;

  function readCache(key) {
    try {
      var raw = localStorage.getItem(CACHE_PREFIX + key);
      if (!raw) return null;
      var obj = JSON.parse(raw);
      if (!obj || !obj.data) return null;
      return { t: obj.t || 0, data: obj.data };
    } catch (e) { return null; }
  }
  function writeCache(key, data) {
    try { localStorage.setItem(CACHE_PREFIX + key, JSON.stringify({ t: Date.now(), data: data })); } catch (e) {}
  }
  function cachedFetch(url, key, ttl, swr) {
    var cached = readCache(key);
    if (cached && Date.now() - cached.t < ttl) return Promise.resolve(cached.data);
    if (cached && swr) {
      fetch(url, { headers: { Accept: "application/json" } })
        .then(function (r) { return r.ok ? r.json() : Promise.reject(); })
        .then(function (data) { writeCache(key, data); })
        .catch(function () {});
      return Promise.resolve(cached.data);
    }
    return fetch(url, { headers: { Accept: "application/json" } })
      .then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json();
      })
      .then(function (data) { writeCache(key, data); return data; })
      .catch(function (err) {
        if (cached) return cached.data;
        throw err;
      });
  }

  var tags = { versions: [], loaders: [], categories: [], licenses: [], loaded: false, promise: null };

  function loadTags() {
    if (tags.loaded || tags.promise) return tags.promise || Promise.resolve();
    tags.promise = Promise.all([
      cachedFetch(TAG + "game_version", "tag-game_version", DAY),
      cachedFetch(TAG + "loader", "tag-loader", DAY),
      cachedFetch(TAG + "category", "tag-category", DAY),
      cachedFetch(TAG + "license", "tag-license", DAY)
    ]).then(function (res) {
      tags.versions = res[0] || [];
      tags.loaders = res[1] || [];
      tags.categories = res[2] || [];
      tags.licenses = res[3] || [];
      tags.loaded = true;
      renderFilterOptions();
    }).catch(function () {
      tags.promise = null;
    });
    return tags.promise;
  }

  /* ===== Elemen carian ===== */
  var queryInput = document.getElementById("modQuery");
  var filterBtn = document.getElementById("filterBtn");
  var sortViewBtn = document.getElementById("sortViewBtn");
  var sortViewLabel = document.getElementById("sortViewLabel");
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

  var svModal = document.getElementById("sortViewModal");
  var svClose = document.getElementById("svClose");
  var svDone = document.getElementById("svDone");
  var svReset = document.getElementById("svReset");
  var sortChips = document.getElementById("sortChips");
  var limitChips = document.getElementById("limitChips");

  var state = {
    query: "", type: "mod", sort: "relevance", limit: 10, page: 1, total: 0,
    loading: false, seq: 0, versionType: "semua",
    filters: { versions: [], loaders: [], categories: [], env: [], license: "" }
  };

  var fetchTimer = null;

  function fmtCount(n) {
    if (n >= 1000000) return (n / 1000000).toFixed(1) + "M";
    if (n >= 1000) return (n / 1000).toFixed(1) + "K";
    return String(n);
  }

  function fmtDate(iso) {
    try { return new Date(iso).toLocaleDateString(LOCALE(), { day: "numeric", month: "short", year: "numeric" }); }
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
      if (!svModal.hidden) closeSv();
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

  var CAT_HEADERS = {
    gameplay: "Permainan", optimization: "Pengoptimuman", adventure: "Pengembaraan",
    utility: "Utiliti", technology: "Teknologi", worldgen: "Penjanaan Dunia",
    library: "Perpustakaan", education: "Pendidikan", equipment: "Peralatan",
    food: "Makanan", storage: "Storan", social: "Sosial"
  };

  function groupCategories(type) {
    var order = [];
    var map = {};
    categoriesForType(type).forEach(function (c) {
      var h = c.header || "Lain-lain";
      if (!map[h]) { map[h] = []; order.push(h); }
      map[h].push(c);
    });
    return order.map(function (h) {
      return { label: T(CAT_HEADERS[h] || h), items: map[h] };
    });
  }

  function setCount(el, n) {
    el.textContent = n;
    el.hidden = n === 0;
  }

  function renderFilterOptions() {
    var q = (verSearch.value || "").trim().toLowerCase();

    verChips.innerHTML = tags.versions
      .filter(function (v) { return state.versionType === "semua" || v.version_type === state.versionType; })
      .filter(function (v) { return !q || v.version.toLowerCase().indexOf(q) !== -1; })
      .slice(0, 120)
      .map(function (v) {
        var on = state.filters.versions.indexOf(v.version) !== -1;
        return '<button class="fchip vtype-' + esc(v.version_type) + '" data-ver="' + esc(v.version) + '" aria-pressed="' + on + '">'
          + '<span class="ver-dot" aria-hidden="true"></span>' + esc(v.version) + "</button>";
      }).join("") || '<p class="chip-empty">' + T("Tiada versi sepadan") + "</p>";

    loaderChips.innerHTML = loadersForType(state.type).map(function (l) {
      var on = state.filters.loaders.indexOf(l.name) !== -1;
      return '<button class="fchip" data-loader="' + esc(l.name) + '" aria-pressed="' + on + '">'
        + svgIcon(l.icon) + esc(l.name) + "</button>";
    }).join("");

    catChips.innerHTML = groupCategories(state.type).map(function (g) {
      var chips = g.items.map(function (c) {
        var on = state.filters.categories.indexOf(c.name) !== -1;
        return '<button class="fchip" data-cat="' + esc(c.name) + '" aria-pressed="' + on + '">'
          + svgIcon(c.icon) + esc(c.name) + "</button>";
      }).join("");
      return '<div class="cat-sub"><h4 class="cat-sub-title">' + esc(g.label) + '</h4><div class="chip-cloud chip-cloud-flat">' + chips + "</div></div>";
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
    setCount(document.getElementById("cntVersi"), state.filters.versions.length);
    setCount(document.getElementById("cntLoader"), state.filters.loaders.length);
    setCount(document.getElementById("cntCat"), state.filters.categories.length);
    setCount(document.getElementById("cntEnv"), state.filters.env.length);
    setCount(document.getElementById("cntLic"), state.filters.license ? 1 : 0);
    modalDone.innerHTML = n
      ? T("Selesai") + '<span class="btn-count">' + n + "</span>"
      : T("Selesai");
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
      chips.push({ kind: "env", value: e, label: e === "client" ? T("Pelanggan") : T("Pelayan") });
    });
    if (state.filters.license) {
      chips.push({ kind: "lic", value: state.filters.license, label: state.filters.license });
    }

    if (!chips.length) { activeFiltersEl.innerHTML = ""; return; }

    activeFiltersEl.innerHTML = chips.map(function (c) {
      return '<button class="afchip" data-kind="' + c.kind + '" data-value="' + esc(c.value) + '" aria-label="' + TF("Buang penapis {label}", { label: esc(c.label) }) + '">'
        + esc(c.label) + '<span class="material-symbols-rounded" aria-hidden="true">close</span></button>';
    }).join("") + '<button id="afClear" class="afchip afchip-clear">' + T("Kosongkan") + "</button>";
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
    state.versionType = "semua";
    document.querySelectorAll(".tchip").forEach(function (b) {
      var on = b.getAttribute("data-vtype") === "semua";
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-pressed", String(on));
    });
    verSearch.value = "";
    licSelect.value = "";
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

  document.querySelectorAll("[data-fgroup-toggle]").forEach(function (head) {
    head.addEventListener("click", function () {
      var g = head.closest(".fgroup");
      var closed = g.classList.toggle("is-closed");
      head.setAttribute("aria-expanded", String(!closed));
    });
  });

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
  document.querySelectorAll(".tchip").forEach(function (btn) {
    btn.addEventListener("click", function () {
      document.querySelectorAll(".tchip").forEach(function (b) {
        b.classList.remove("is-active");
        b.setAttribute("aria-pressed", "false");
      });
      btn.classList.add("is-active");
      btn.setAttribute("aria-pressed", "true");
      state.versionType = btn.getAttribute("data-vtype");
      renderFilterOptions();
    });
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
  /* ===== Modal susun & paparan ===== */
  var SORT_NAMES = { relevance: "Relevan", downloads: "Muat turun", follows: "Ikutan", newest: "Terbaharu", updated: "Dikemas kini" };
  var svOpener = null;

  function renderSvChips() {
    sortChips.querySelectorAll(".fchip").forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.getAttribute("data-sort") === state.sort));
    });
    limitChips.querySelectorAll(".fchip").forEach(function (b) {
      b.setAttribute("aria-pressed", String(parseInt(b.getAttribute("data-limit"), 10) === state.limit));
    });
    sortViewLabel.textContent = TF("Susun: {sort} · {limit}", { sort: T(SORT_NAMES[state.sort] || state.sort), limit: state.limit });
  }

  function openSv() {
    svOpener = sortViewBtn;
    renderSvChips();
    svModal.hidden = false;
    requestAnimationFrame(function () { svModal.classList.add("is-open"); });
    svClose.focus();
  }
  function closeSv() {
    svModal.classList.remove("is-open");
    setTimeout(function () { svModal.hidden = true; }, 250);
    svOpener.focus();
  }

  sortViewBtn.addEventListener("click", function () { openSv(); });
  svClose.addEventListener("click", closeSv);
  svDone.addEventListener("click", closeSv);
  svModal.querySelector("[data-close-sv]").addEventListener("click", closeSv);

  function singleSelect(container, apply) {
    container.addEventListener("click", function (e) {
      var btn = e.target.closest(".fchip");
      if (!btn) return;
      container.querySelectorAll(".fchip").forEach(function (b) {
        b.setAttribute("aria-pressed", "false");
      });
      btn.setAttribute("aria-pressed", "true");
      apply(btn);
      renderSvChips();
      scheduleSearch();
    });
  }
  singleSelect(sortChips, function (btn) { state.sort = btn.getAttribute("data-sort"); state.page = 1; });
  singleSelect(limitChips, function (btn) { state.limit = parseInt(btn.getAttribute("data-limit"), 10) || 10; state.page = 1; });

  svReset.addEventListener("click", function () {
    state.sort = "relevance";
    state.limit = 10;
    state.page = 1;
    renderSvChips();
    scheduleSearch();
  });
  renderSvChips();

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
  var lastHits = null;

  function paintResults(hits, total) {
    lastHits = { hits: hits, total: total };
    if (!hits.length) {
      resultsEl.innerHTML = '<div class="mod-empty">'
        + '<span class="material-symbols-rounded" aria-hidden="true">search_off</span>'
        + "<p>" + T("Tiada hasil untuk carian ini. Cuba istilah lain atau longgarkan penapis.") + "</p></div>";
      setStatus("");
      pageInfo.textContent = "";
      pagePrev.disabled = true;
      pageNext.disabled = true;
      return;
    }
    resultsEl.innerHTML = hits.map(modRow).join("");
    var totalPages = Math.max(1, Math.ceil(total / state.limit));
    pageInfo.textContent = TF("Muka {page} daripada {total}", { page: state.page, total: totalPages.toLocaleString(LOCALE()) });
    pagePrev.disabled = state.page <= 1;
    pageNext.disabled = state.page >= totalPages;
    var n = total.toLocaleString(LOCALE());
    setStatus(state.query
      ? TF('{n} projek dijumpai untuk "{q}"', { n: n, q: state.query })
      : TF("{n} projek dijumpai", { n: n }));
  }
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
    var gal = hit.featured_gallery || (hit.gallery && hit.gallery[0]) || "";
    var galCount = (hit.gallery && hit.gallery.length) || 0;
    var galleryHtml = gal
      ? '<div class="mod-gallery">'
        + '<img src="' + esc(gal) + '" alt="' + TF("Tangkapan skrin {title}", { title: hit.title }) + '" loading="lazy" width="350" height="197">'
        + (galCount > 1 ? '<a class="mod-gallery-more" href="' + esc(url) + '/gallery" target="_blank" rel="noopener"><span class="material-symbols-rounded" aria-hidden="true">gallery_thumbnail</span>' + TF("{n} gambar", { n: galCount }) + "</a>" : "")
        + "</div>"
      : "";
    var tagsHtml = (hit.display_categories || []).slice(0, 4).map(function (c) {
      return '<span class="mod-tag">' + esc(c) + "</span>";
    }).join("");
    return '<article class="mod-row' + (gal ? " has-gallery" : "") + '">'
      + galleryHtml
      + icon
      + '<div class="mod-row-main">'
      + '<h3><a href="' + esc(url) + '" target="_blank" rel="noopener">' + esc(hit.title) + "</a>"
      + ' <span class="mod-author">' + TF("oleh {author}", { author: esc(hit.author) }) + "</span></h3>"
      + '<p class="mod-desc">' + esc(hit.description) + "</p>"
      + '<div class="mod-tags">' + tagsHtml + "</div>"
      + "</div>"
      + '<div class="mod-row-stats">'
      + '<span class="stat"><span class="material-symbols-rounded" aria-hidden="true">download</span>' + fmtCount(hit.downloads) + "</span>"
      + '<span class="stat"><span class="material-symbols-rounded" aria-hidden="true">favorite</span>' + fmtCount(hit.follows) + "</span>"
      + '<span class="mod-date">' + esc(fmtDate(hit.date_modified)) + "</span>"
      + '<div class="mod-btns">'
      + '<button class="btn btn-filled btn-sm" data-dl="' + esc(hit.slug) + '"><span class="material-symbols-rounded" aria-hidden="true">download</span>' + T("Muat Turun") + "</button>"
      + '<button class="btn btn-tonal btn-sm" data-versions="' + esc(hit.slug) + '" data-name="' + esc(hit.title) + '">' + T("Versi") + "</button>"
      + "</div>"
      + "</div>"
      + "</article>";
  }

  function runSearch() {
    if (state.loading) return;
    state.loading = true;
    lastHits = null;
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
    setStatus(T("Sedang mencari..."));

    fetch(API + "?" + params.toString(), { headers: { Accept: "application/json" } })
      .then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.json();
      })
      .then(function (data) {
        if (seq !== state.seq) return;
        state.loading = false;
        state.total = data.total_hits;
        paintResults(data.hits || [], data.total_hits);
      })
      .catch(function () {
        if (seq !== state.seq) return;
        state.loading = false;
        lastHits = null;
        resultsEl.innerHTML = "";
        setStatus(T("Carian gagal. Semak sambungan internet anda dan cuba lagi."), true);
        pageInfo.textContent = "";
        var retry = document.createElement("button");
        retry.className = "btn btn-tonal";
        retry.textContent = T("Cuba Lagi");
        retry.addEventListener("click", function () { runSearch(); });
        statusEl.appendChild(document.createElement("br"));
        statusEl.appendChild(retry);
      });
  }

  pagePrev.addEventListener("click", function () {
    if (state.page > 1) { state.page--; runSearch(); }
  });
  pageNext.addEventListener("click", function () { state.page++; runSearch(); });

  /* ===== Muat turun terus + senarai semua versi mod ===== */
  var PROJECT = "https://api.modrinth.com/v2/project/";
  var versionsModal = document.getElementById("versionsModal");
  var versionsClose = document.getElementById("versionsClose");

  function pickFile(ver) {
    var files = ver.files || [];
    return files.filter(function (f) { return f.primary; })[0] || files[0];
  }

  function saveBlob(blob, filename) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = filename || "";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 30000);
  }
  function saveDirect(file) {
    var a = document.createElement("a");
    a.href = file.url;
    a.download = file.filename || "";
    a.target = "_blank";
    a.rel = "noopener";
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  function downloadMod(slug, btn) {
    var old = btn.innerHTML;
    btn.disabled = true;
    btn.textContent = "...";
    cachedFetch(PROJECT + slug + "/version", "ver-" + slug, 5 * MIN)
      .then(function (list) {
        var latest = list && list[0];
        var file = latest && pickFile(latest);
        if (!file) throw new Error("tiada fail");
        return fetch(file.url)
          .then(function (r) {
            if (!r.ok) throw new Error("HTTP " + r.status);
            return r.blob();
          })
          .then(function (blob) { saveBlob(blob, file.filename); })
          .catch(function () { saveDirect(file); });
      })
      .then(function () {
        btn.textContent = T("Dimuat turun");
        setTimeout(function () { btn.innerHTML = old; btn.disabled = false; }, 1600);
      })
      .catch(function () {
        btn.textContent = T("Gagal");
        setTimeout(function () { btn.innerHTML = old; btn.disabled = false; }, 1600);
      });
  }

  var LOADER_MAIN = { fabric: 1, neoforge: 1, forge: 1, quilt: 1, rift: 1 };
  function loaderClass(l) { return "ld-" + (LOADER_MAIN[l] ? l : "other"); }
  var TYPE_LABEL = { release: "Release", beta: "Beta", alpha: "Alpha", snapshot: "Snapshot" };

  function relTime(iso) {
    var d = new Date(iso).getTime();
    if (!d || isNaN(d)) return "";
    var s = Math.max(1, Math.floor((Date.now() - d) / 1000));
    var m = Math.floor(s / 60), h = Math.floor(m / 60), dd = Math.floor(h / 24), mo = Math.floor(dd / 30), y = Math.floor(dd / 365);
    if (y > 0) return TF("{n} tahun lalu", { n: y });
    if (mo > 0) return TF("{n} bulan lalu", { n: mo });
    if (dd > 0) return TF("{n} hari lalu", { n: dd });
    if (h > 0) return TF("{n} jam lalu", { n: h });
    if (m > 0) return TF("{n} minit lalu", { n: m });
    return T("baru sahaja");
  }
  function fmtDl(n) {
    n = Number(n) || 0;
    if (n >= 1000000) return (n / 1000000).toFixed(1).replace(/\.0$/, "") + "M";
    if (n >= 1000) return Math.round(n / 1000) + "K";
    return String(n);
  }

  function verRowHtml(v) {
    var files = v.files || [];
    var loaders = v.loaders || [];
    var ld = loaders[0] || "";
    var typeLabel = TYPE_LABEL[v.version_type] || v.version_type;
    var when = v.date_published ? fmtDate(v.date_published) : "";
    var gv = gvKey(v);
    var art = gvArtUrl(gv);
    var artStyle = "--vh:" + gvHue(gv) + (art ? ";--art:url(" + gvArtAbs(art) + ")" : "");
    var rows = files.map(function (f) {
      var size = f.size ? (f.size / 1048576).toFixed(1) + " MB" : "";
      return '<span class="cfile">'
        + '<span class="cfile-dot" aria-hidden="true"></span>'
        + '<a class="cfile-card" href="' + esc(f.url) + '" download target="_blank" rel="noopener">'
        + '<span class="cfile-main">'
        + '<span class="cfile-name">' + esc(f.filename) + "</span>"
        + '<span class="cfile-meta">'
        + '<em class="cfile-type is-' + esc(v.version_type) + '">' + esc(typeLabel) + "</em>"
        + '<span class="cfile-stat"><span class="material-symbols-rounded" aria-hidden="true">download</span>' + fmtDl(v.downloads) + "</span>"
        + (when ? '<span class="cfile-stat"><span class="material-symbols-rounded" aria-hidden="true">schedule</span>' + esc(relTime(v.date_published)) + "</span>" : "")
        + (size ? '<span class="cfile-size">' + esc(size) + "</span>" : "")
        + "</span></span>"
        + '<span class="cfile-btn"><span class="material-symbols-rounded" aria-hidden="true">download</span></span>'
        + "</a></span>";
    }).join("");
    return '<div class="ver-row vtype-' + esc(v.version_type) + " " + loaderClass(ld) + '">'
      + '<button type="button" class="ver-exp-head" aria-expanded="false">'
      + '<span class="ver-art" style="' + artStyle + '" aria-hidden="true">'
      + '<span class="ver-art-num">' + esc(gv) + "</span></span>"
      + '<span class="ver-pill">' + esc(v.version_number) + "</span>"
      + '<span class="ver-info">'
      + '<span class="ver-loader"><i class="ver-ldot" aria-hidden="true"></i>' + esc(ld ? ld : "mod")
      + '<em class="ver-type">' + esc(typeLabel) + "</em></span>"
      + '<span class="ver-sub">' + TF("{n} fail", { n: files.length }) + (when ? " · " + esc(when) : "") + "</span>"
      + "</span>"
      + '<span class="ver-chev material-symbols-rounded" aria-hidden="true">expand_more</span>'
      + "</button>"
      + '<div class="ver-files">' + rows + "</div>"
      + "</div>";
  }

  var verAll = [];
  var verPage = 1;
  var verFilterType = "semua";
  var verFilterLoaders = [];
  var verGV = "semua";
  var verListEl = null;
  var verModName = "";
  var PAGE = 30;

  function gvCompareDesc(a, b) {
    var pa = String(a).split(".").map(Number), pb = String(b).split(".").map(Number);
    for (var i = 0; i < Math.max(pa.length, pb.length); i++) {
      var x = pa[i] || 0, y = pb[i] || 0;
      if (x !== y) return y - x;
    }
    return 0;
  }
  function gvNorm(gv) {
    return String(gv).replace(/[-_ ]?(pre|rc|snapshot|Pre-release)[-_ ]?\d*(\.\d+)*$/i, "");
  }
  function gvKey(v) {
    var gvs = (v.game_versions || []).slice().sort(gvCompareDesc);
    return gvNorm(gvs[0] || "lain");
  }
  function gvHasVer(v, gv) {
    return (v.game_versions || []).some(function (g) { return g === gv || gvNorm(g) === gv; });
  }
  function gvFamily(gv) {
    var m = String(gv).match(/^(\d+)\.(\d+)/);
    return m ? m[1] + "." + m[2] : String(gv);
  }
  var GV_HUES = {
    "1.21": 230, "1.20": 335, "1.19": 165, "1.18": 210, "1.17": 180, "1.16": 350,
    "1.15": 45, "1.14": 110, "1.13": 195, "1.12": 265, "1.11": 25, "1.10": 200,
    "1.9": 5, "1.8": 80, "26": 222
  };
  function gvHue(gv) {
    var fam = gvFamily(gv);
    if (GV_HUES[fam] !== undefined) return GV_HUES[fam];
    if (GV_HUES[String(gv).split(".")[0]] !== undefined) return GV_HUES[String(gv).split(".")[0]];
    return 95;
  }
  function gvEdition(gv) {
    var s = String(gv);
    var fam = gvFamily(s);
    if (!/^\d+\.\d+/.test(fam)) return "";
    if (/^26\./.test(fam)) {
      var f26 = parseFloat(fam);
      if (f26 >= 26.4) return "Deep Freeze";
      if (f26 >= 26.3) return "Wilderness Bound";
      if (f26 >= 26.2) return "Chaos Cubed";
      return "Tiny Takeover";
    }
    var f = parseFloat(fam);
    if (f >= 1.21) return "Tricky Trials";
    if (fam === "1.20") return "Trails & Tales";
    if (fam === "1.19") return "The Wild Update";
    if (fam === "1.17" || fam === "1.18") return "Caves & Cliffs";
    if (fam === "1.16") return "Nether Update";
    if (f <= 1.15) return T("Era Klasik");
    return "";
  }
  function gvArtUrl(gv) {
    var fam = gvFamily(String(gv));
    if (/^26\./.test(fam)) {
      var f26 = parseFloat(fam);
      if (f26 >= 26.4) return "assets/img/mc/net-26-4.png";
      if (f26 >= 26.3) return "assets/img/mc/net-26-3.jpg";
      if (f26 >= 26.2) return "assets/img/mc/net-26-2.jpg";
      return "assets/img/mc/net-26-1.png";
    }
    if (/^\d+\.\d+/.test(fam)) {
      var f = parseFloat(fam);
      if (f >= 1.21) return "assets/img/mc/net-1-21.jpg";
      if (fam === "1.20") return "assets/img/mc/net-1-20.jpg";
      if (fam === "1.19") return "assets/img/mc/net-1-19.jpg";
      if (fam === "1.18") return "assets/img/mc/net-1-18.jpg";
      if (fam === "1.17") return "assets/img/mc/net-1-17.jpg";
      if (fam === "1.16") return "assets/img/mc/net-1-16.jpg";
      if (f <= 1.15) return "assets/img/mc/net-classic.jpg";
    }
    return "assets/img/mc/net-creeper.jpg";
  }
  function gvArtAbs(p) {
    try { return new URL(p, document.baseURI).href; } catch (e) { return p; }
  }
  function verGrouped(skipGV) {
    var q = (document.getElementById("verQuickSearch").value || "").trim().toLowerCase();
    return verAll.filter(function (v) {
      if (verFilterType !== "semua" && v.version_type !== verFilterType) return false;
      if (verFilterLoaders.length) {
        var ls = v.loaders || [];
        var ok = verFilterLoaders.every(function (l) { return ls.indexOf(l) !== -1; });
        if (!ok) return false;
      }
      if (!skipGV && verGV !== "semua" && !gvHasVer(v, verGV)) return false;
      if (!q) return true;
      return ((v.version_number || "") + " " + (v.game_versions || []).join(" ") + " " + (v.loaders || []).join(" "))
        .toLowerCase().indexOf(q) !== -1;
    });
  }
  function verFiltered() { return verGrouped(false); }

  function renderVerGroups() {
    var strip = document.getElementById("verGVStrip");
    if (!strip) return;
    var map = {};
    verGrouped(true).forEach(function (v) {
      var k = gvKey(v);
      (map[k] = map[k] || []).push(v);
    });
    var keys = Object.keys(map).sort(gvCompareDesc);
    var typeLabel = TYPE_LABEL[verFilterType] || "Release";
    var html = '<button type="button" class="vgcard is-active" data-vg="semua" aria-pressed="true">'
      + '<span class="vgcard-art" style="--vh:150"><span class="vgcard-mc">MC // SEMUA</span>'
      + '<span class="vgcard-num">&infin;</span><span class="vgcard-ed">' + T("Semua versi") + '</span></span>'
      + '<span class="vgcard-info"><span class="vgcard-count">' + TF("{n} versi", { n: verAll.length }) + "</span></span></button>";
    var gvTypeMap = {};
    tags.versions.forEach(function (g) { if (g && g.version) gvTypeMap[g.version] = g.version_type; });
    keys.forEach(function (k) {
      var vs = map[k].sort(function (a, b) { return new Date(b.date_published) - new Date(a.date_published); });
      var newest = vs[0];
      var mcType = gvTypeMap[k];
      var t = (TYPE_LABEL[mcType] || TYPE_LABEL[newest.version_type] || newest.version_type).toUpperCase();
      var ed = gvEdition(k);
      var art = gvArtUrl(k);
      var style = '--vh:' + gvHue(k) + (art ? ';--art:url(' + gvArtAbs(art) + ')' : '');
      html += '<button type="button" class="vgcard" data-vg="' + esc(k) + '" aria-pressed="false">'
        + '<span class="vgcard-art" style="' + style + '">'
        + '<span class="vgcard-mc">MC // ' + esc(t) + "</span>"
        + '<span class="vgcard-num">' + esc(k) + "</span>"
        + (ed ? '<span class="vgcard-ed">' + esc(ed) + "</span>" : '<span class="vgcard-ed">' + esc(gvFamily(k)) + "</span>")
        + "</span>"
        + '<span class="vgcard-info"><span class="vgcard-count">' + TF("{n} versi", { n: vs.length }) + "</span>"
        + '<span class="vgcard-latest">' + TF("Terkini: {v}", { v: esc(newest.version_number) }) + "</span></span></button>";
    });
    strip.innerHTML = html;
    var active = strip.querySelector('[data-vg="' + (verGV === "semua" ? "semua" : verGV.replace(/"/g, '\\"')) + '"]');
    strip.querySelectorAll(".vgcard").forEach(function (c) {
      var on = c === active;
      c.classList.toggle("is-active", on);
      c.setAttribute("aria-pressed", String(on));
    });
  }

  function renderVerLoaders() {
    var seen = [];
    verAll.forEach(function (v) {
      (v.loaders || []).forEach(function (l) {
        if (seen.indexOf(l) === -1) seen.push(l);
      });
    });
    document.getElementById("verLoaderChips").innerHTML = seen.map(function (l) {
      var on = verFilterLoaders.indexOf(l) !== -1;
      return '<button class="fchip" data-vloader="' + esc(l) + '" aria-pressed="' + on + '">' + esc(l) + "</button>";
    }).join("");
  }

  function renderVersions() {
    var filtered = verFiltered();
    var counts = { release: 0, beta: 0, alpha: 0, snapshot: 0 };
    verAll.forEach(function (v) {
      if (counts[v.version_type] !== undefined) counts[v.version_type]++;
    });
    document.getElementById("verSummary").textContent =
      TF("{n} versi · {r} release", { n: verAll.length, r: counts.release })
      + (filtered.length !== verAll.length ? " · " + TF("{n} sepadan", { n: filtered.length }) : "");

    var totalPages = Math.max(1, Math.ceil(filtered.length / PAGE));
    if (verPage > totalPages) verPage = totalPages;
    var start = (verPage - 1) * PAGE;
    verListEl.innerHTML = filtered.slice(start, start + PAGE).map(verRowHtml).join("")
      || '<p class="chip-empty">' + T("Tiada versi sepadan.") + "</p>";
    renderVerGroups();
    var pager = document.getElementById("verPager");
    pager.hidden = filtered.length === 0;
    document.getElementById("verPageInfo").textContent = verPage + " / " + totalPages;
    document.getElementById("verPrev").disabled = verPage <= 1;
    document.getElementById("verNext").disabled = verPage >= totalPages;
    versionsModal.querySelector(".modal-body").scrollTop = 0;
  }

  function openVersions(slug, name) {
    verModName = name || T("Mod");
    document.getElementById("versionsName").textContent = name || T("Semua Versi");
    versionsModal.hidden = false;
    requestAnimationFrame(function () { versionsModal.classList.add("is-open"); });
    versionsClose.focus();
    verListEl = document.getElementById("versionsList");
    verAll = [];
    verPage = 1;
    verFilterType = "semua";
    verFilterLoaders = [];
    verGV = "semua";
    document.getElementById("verQuickSearch").value = "";
    document.querySelectorAll("#verTypeChips .fchip").forEach(function (b) {
      var on = b.getAttribute("data-vfilter") === "semua";
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-pressed", String(on));
    });
    document.getElementById("verLoaderChips").innerHTML = "";
    document.getElementById("verPager").hidden = true;
    verListEl.innerHTML = '<p class="chip-empty ver-loading"><span class="ver-spinner" aria-hidden="true"></span>' + T("Memuatkan senarai versi...") + "</p>";
    cachedFetch(PROJECT + slug + "/version", "ver-" + slug, 5 * MIN)
      .then(function (vers) {
        verAll = vers || [];
        renderVerLoaders();
        renderVersions();
      })
      .catch(function () {
        verListEl.innerHTML = '<p class="chip-empty">' + T("Gagal memuatkan versi. Semak sambungan internet anda.") + "</p>";
      });
  }

  function closeVersions() {
    versionsModal.classList.remove("is-open");
    setTimeout(function () { versionsModal.hidden = true; }, 250);
  }
  versionsClose.addEventListener("click", closeVersions);
  versionsModal.querySelector("[data-close-versions]").addEventListener("click", closeVersions);

  document.getElementById("verTypeChips").addEventListener("click", function (e) {
    var btn = e.target.closest(".fchip");
    if (!btn) return;
    document.querySelectorAll("#verTypeChips .fchip").forEach(function (b) {
      b.classList.remove("is-active");
      b.setAttribute("aria-pressed", "false");
    });
    btn.classList.add("is-active");
    btn.setAttribute("aria-pressed", "true");
    verFilterType = btn.getAttribute("data-vfilter");
    verPage = 1;
    renderVersions();
  });
  document.getElementById("verLoaderChips").addEventListener("click", function (e) {
    var btn = e.target.closest(".fchip");
    if (!btn) return;
    var l = btn.getAttribute("data-vloader");
    var on = btn.getAttribute("aria-pressed") !== "true";
    btn.setAttribute("aria-pressed", String(on));
    var i = verFilterLoaders.indexOf(l);
    if (on && i === -1) verFilterLoaders.push(l);
    if (!on && i !== -1) verFilterLoaders.splice(i, 1);
    verPage = 1;
    renderVersions();
  });
  var verQuickTimer;
  document.getElementById("verQuickSearch").addEventListener("input", function () {
    clearTimeout(verQuickTimer);
    verQuickTimer = setTimeout(function () {
      verPage = 1;
      renderVersions();
    }, 180);
  });
  document.getElementById("verPrev").addEventListener("click", function () {
    if (verPage > 1) { verPage--; renderVersions(); }
  });
  document.getElementById("verNext").addEventListener("click", function () {
    verPage++;
    renderVersions();
  });
  document.getElementById("verGVStrip").addEventListener("click", function (e) {
    var card = e.target.closest(".vgcard");
    if (!card) return;
    verGV = card.getAttribute("data-vg") || "semua";
    verPage = 1;
    renderVersions();
  });
  document.getElementById("versionsList").addEventListener("click", function (e) {
    var head = e.target.closest(".ver-exp-head");
    if (!head) return;
    if (e.target.closest("a")) return;
    var row = head.parentElement;
    var open = row.classList.toggle("is-open");
    head.setAttribute("aria-expanded", String(open));
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !versionsModal.hidden) closeVersions();
  });

  resultsEl.addEventListener("click", function (e) {
    var dl = e.target.closest("[data-dl]");
    if (dl) { downloadMod(dl.getAttribute("data-dl"), dl); return; }
    var vb = e.target.closest("[data-versions]");
    if (vb) openVersions(vb.getAttribute("data-versions"), vb.getAttribute("data-name"));
  });

  /* ===== Kesan peranti: telefon, cip/ARM, CPU, RAM, bateri, OS ===== */
  var device = { abi: null, label: "", model: "" };
  var ghLastMap = null;
  var batteryWired = false;
  var batteryPaint = null;

  function detectDevice() {
    var card = document.getElementById("deviceCard");
    if (!card) return;
    card.hidden = false;

    var ua = navigator.userAgent || "";
    var isAndroid = /Android/i.test(ua);
    var uaData = navigator.userAgentData || null;

    function finish(abi, model, osLine) {
      device.abi = abi;
      device.label = abi === "arm64" ? "ARM64 (arm64-v8a)" : abi === "arm32" ? "ARM32 (armeabi-v7a)" : abi === "x86_64" ? "x86_64" : T("Tidak dapat dikesan");
      device.model = model;
      document.getElementById("devArm").textContent = device.label;
      document.getElementById("deviceModel").textContent = model;
      document.getElementById("devOs").textContent = osLine || (isAndroid ? "Android" : /Win/i.test(ua) ? "Windows" : /Mac/i.test(ua) ? "macOS" : /Linux/i.test(ua) ? "Linux" : T("Lain-lain"));
      document.getElementById("devCpu").textContent = (navigator.hardwareConcurrency ? TF("{n} teras", { n: navigator.hardwareConcurrency }) : "—");
      var ram = navigator.deviceMemory ? (navigator.deviceMemory >= 8 ? "8 GB+" : navigator.deviceMemory + " GB") : "—";
      document.getElementById("devRam").textContent = ram;
      if (ghLastMap) ghApply(ghLastMap);
      var note = document.getElementById("deviceArmNote");
      if (abi === "arm64") {
        note.hidden = false;
        note.textContent = T("Telefon anda ARM64 — butang muat turun di bawah dipadankan automatik dengan fail arm64-v8a bila tersedia.");
      } else if (abi === "arm32") {
        note.hidden = false;
        note.textContent = T("Telefon anda ARM 32-bit — butang muat turun dipadankan dengan fail armeabi-v7a bila tersedia. PojavLauncher paling sesuai untuk telefon lama.");
      } else {
        note.hidden = false;
        note.textContent = T("Seni bina tidak dapat dikesan — versi Universal dipilih secara lalai.");
      }
    }

    if (uaData && uaData.getHighEntropyValues) {
      uaData.getHighEntropyValues(["architecture", "bitness", "model", "platformVersion", "platform"]).then(function (h) {
        var abi = "unknown";
        if ((h.architecture || "").indexOf("arm") === 0) abi = h.bitness === "64" ? "arm64" : "arm32";
        else if (h.architecture === "x86") abi = h.bitness === "64" ? "x86_64" : "x86";
        var model = h.model ? h.model : (isAndroid ? T("Telefon Android") : (h.platform || T("Peranti")));
        var osLine = (h.platform || "") + (h.platformVersion ? " " + h.platformVersion.split(".")[0] : "");
        finish(abi, model, osLine);
      }).catch(function () {
        finish(/aarch64|arm64/i.test(ua) ? "arm64" : isAndroid ? "unknown" : "unknown", isAndroid ? T("Telefon Android") : T("Peranti"), null);
      });
    } else {
      var abi = /aarch64|arm64/i.test(ua) ? "arm64" : /armv7|armeabi/i.test(ua) ? "arm32" : "unknown";
      finish(abi, isAndroid ? T("Telefon Android") : T("Peranti"), null);
    }

    if (navigator.getBattery && !batteryWired) {
      batteryWired = true;
      navigator.getBattery().then(function (b) {
        var el = document.getElementById("devBattery");
        batteryPaint = function () {
          el.textContent = Math.round(b.level * 100) + "%" + (b.charging ? " • " + T("mengecas") : "");
        };
        batteryPaint();
        b.addEventListener("levelchange", batteryPaint);
        b.addEventListener("chargingchange", batteryPaint);
      }).catch(function () {});
    } else if (!navigator.getBattery) {
      document.getElementById("devBattery").textContent = T("Tiada maklumat");
    }
  }

  /* ===== Pilih APK mengikut seni bina telefon ===== */
  function pickApk(apks, abi) {
    if (abi === "arm64") {
      return apks.filter(function (a) { return /arm64|v8a/i.test(a.name) && !/armeabi/i.test(a.name); })[0]
        || apks.filter(function (a) { return /universal/i.test(a.name); })[0]
        || apks.filter(function (a) { return !/arm|x86/i.test(a.name); })[0]
        || apks.sort(function (a, b) { return b.size - a.size; })[0];
    }
    if (abi === "arm32") {
      return apks.filter(function (a) { return /armeabi-v7a|arm32/i.test(a.name); })[0]
        || apks.filter(function (a) { return /universal/i.test(a.name); })[0]
        || apks.filter(function (a) { return /arm/i.test(a.name); })[0]
        || apks.sort(function (a, b) { return b.size - a.size; })[0];
    }
    return apks.filter(function (a) { return /universal/i.test(a.name); })[0]
      || apks.filter(function (a) { return /arm64|v8a/i.test(a.name) && !/armeabi/i.test(a.name); })[0]
      || apks.sort(function (a, b) { return b.size - a.size; })[0];
  }

  function timeAgo(iso) {
    if (!iso) return "";
    var diff = Date.now() - new Date(iso).getTime();
    if (isNaN(diff)) return "";
    var d = Math.floor(diff / DAY);
    if (d < 1) return T("hari ini");
    if (d === 1) return T("semalam");
    if (d < 30) return TF("{n} hari lalu", { n: d });
    var m = Math.floor(d / 30);
    if (m < 12) return TF("{n} bulan lalu", { n: m });
    return TF("{n} tahun lalu", { n: Math.floor(m / 12) });
  }

  function ghApply(map) {
    if (map && Object.keys(map).length) ghLastMap = map;
    document.querySelectorAll("[data-gh-release]").forEach(function (el) {
      var repo = el.getAttribute("data-gh-release");
      var rel = map && map[repo];
      if (!rel) return;
      var apks = (rel.assets || []).filter(function (a) { return /\.apk$/i.test(a.name); });
      if (!apks.length) return;
      var abi = device.abi || "unknown";
      var pick = pickApk(apks, abi);
      var tagText = rel.tag_name || "";
      var existing = el.querySelector(".dl-tag");
      if (el.getAttribute("href") !== pick.browser_download_url || !existing || existing.textContent !== tagText) {
        el.href = pick.browser_download_url;
        if (existing) existing.remove();
        var tag = document.createElement("span");
        tag.className = "dl-tag";
        tag.textContent = tagText;
        el.appendChild(tag);
      }

      var card = el.closest(".launcher-card");
      if (card) {
        var armLine = card.querySelector(".arm-match");
        if (!armLine) {
          armLine = document.createElement("p");
          armLine.className = "arm-match";
          var actions = card.querySelector(".launcher-actions");
          actions.parentNode.insertBefore(armLine, actions);
        }
        var armTxt = /arm64|v8a/i.test(pick.name) && !/armeabi/i.test(pick.name) ? "arm64-v8a"
          : /armeabi-v7a/i.test(pick.name) ? "armeabi-v7a"
          : /universal/i.test(pick.name) ? "universal" : "APK";
        var armText = TF("Fail dipilih untuk telefon anda: {arm}", { arm: armTxt });
        if (armLine.textContent !== armText) armLine.textContent = armText;
        if (armLine.hidden) armLine.hidden = false;
      }
    });
    renderUpdateList(map);
  }

  var ghNewRepos = {};
  var updateListSig = "";

  function renderUpdateList(map) {
    var panel = document.getElementById("updatePanel");
    var list = document.getElementById("updateList");
    if (!panel || !list) return;
    var rows = [];
    document.querySelectorAll("[data-gh-release]").forEach(function (el) {
      var repo = el.getAttribute("data-gh-release");
      var rel = map && map[repo];
      if (!rel) return;
      var card = el.closest(".launcher-card");
      var name = card ? card.querySelector("h3").textContent : repo;
      var icon = card ? card.querySelector(".launcher-icon") : null;
      var days = rel.published_at ? Math.floor((Date.now() - new Date(rel.published_at).getTime()) / DAY) : 9999;
      var url = el.getAttribute("href") || "";
      rows.push({
        name: name,
        icon: icon ? icon.getAttribute("src") : "",
        tag: rel.tag_name || "",
        when: timeAgo(rel.published_at),
        days: days,
        url: url,
        isApk: /\.apk($|\?)/i.test(url),
        isNew: days <= 30 || Boolean(ghNewRepos[repo])
      });
    });
    rows.sort(function (a, b) { return a.days - b.days; });
    if (!rows.length) {
      if (panel.dataset.shown !== "1") panel.hidden = true;
      return;
    }
    panel.hidden = false;
    panel.dataset.shown = "1";
    var cnt = document.getElementById("updateCount");
    if (cnt) { cnt.textContent = rows.length + " launcher"; cnt.hidden = false; }
    var html = rows.map(function (r) {
      var dl = r.url
        ? '<a class="btn btn-filled btn-sm update-dl" href="' + esc(r.url) + '" target="_blank" rel="noopener">'
          + T(r.isApk ? "Muat Turun" : "Release")
          + '<span class="material-symbols-rounded" aria-hidden="true">download</span></a>'
        : "";
      return '<li class="update-row' + (r.isNew ? " is-new" : "") + '">'
        + (r.icon ? '<img src="' + r.icon + '" alt="" width="28" height="28">' : '<span class="material-symbols-rounded" aria-hidden="true">apps</span>')
        + '<span class="update-name">' + esc(r.name) + '</span>'
        + '<span class="update-tag">' + esc(r.tag) + '</span>'
        + (r.isNew ? '<span class="update-badge">' + T("Baharu") + "</span>" : "")
        + '<span class="update-when">' + esc(r.when) + '</span>'
        + dl
        + "</li>";
    }).join("");
    if (updateListSig === html) return;
    updateListSig = html;
    list.innerHTML = html;
  }

  /* ===== Auto-Detect Update: simpan tag dilihat, kesan release baharu ===== */
  var SEEN_KEY = "pm2-seen-releases";
  var ghAutoWired = false;

  function readSeenReleases() {
    try { return JSON.parse(localStorage.getItem(SEEN_KEY)) || {}; } catch (e) { return {}; }
  }
  function writeSeenReleases(s) {
    try { localStorage.setItem(SEEN_KEY, JSON.stringify(s)); } catch (e) { /* simpanan tidak tersedia */ }
  }
  function repoDisplayName(repo) {
    var el = document.querySelector('[data-gh-release="' + repo + '"]');
    var card = el && el.closest(".launcher-card");
    return card ? card.querySelector("h3").textContent : repo;
  }
  function showUpdateToast(msg) {
    var region = document.getElementById("toastRegion");
    if (!region) return;
    var el = document.createElement("div");
    el.className = "toast";
    el.textContent = msg;
    region.appendChild(el);
    setTimeout(function () { el.classList.add("is-out"); }, 3600);
    setTimeout(function () { el.remove(); }, 4200);
  }
  function setUpdateStatus(text) {
    var el = document.getElementById("updateStatus");
    if (el) el.textContent = text;
  }

  function loadGitHubReleases(force) {
    var updateToggle = document.getElementById("updateToggle");
    if (updateToggle && !updateToggle.dataset.wired) {
      updateToggle.dataset.wired = "1";
      updateToggle.addEventListener("click", function () {
        var panel = document.getElementById("updatePanel");
        var open = panel.classList.toggle("is-open");
        updateToggle.setAttribute("aria-expanded", open ? "true" : "false");
      });
    }
    var updateRefresh = document.getElementById("updateRefresh");
    if (updateRefresh && !updateRefresh.dataset.wired) {
      updateRefresh.dataset.wired = "1";
      updateRefresh.addEventListener("click", function () {
        var ic = updateRefresh.querySelector(".material-symbols-rounded");
        if (ic) {
          ic.classList.add("is-spinning");
          setTimeout(function () { ic.classList.remove("is-spinning"); }, 600);
        }
        loadGitHubReleases(true);
      });
    }
    if (!ghAutoWired) {
      ghAutoWired = true;
      document.addEventListener("visibilitychange", function () {
        if (!document.hidden) loadGitHubReleases();
      });
      setInterval(function () { if (!document.hidden) loadGitHubReleases(); }, 30 * MIN);
    }
    var KEY = "gh-releases";
    var TTL = 30 * MIN;
    var els = Array.prototype.slice.call(document.querySelectorAll("[data-gh-release]"));
    var repos = [];
    els.forEach(function (el) {
      var repo = el.getAttribute("data-gh-release");
      if (repos.indexOf(repo) === -1) repos.push(repo);
    });
    if (!repos.length) return;

    var cached = readCache(KEY);
    if (cached) ghApply(cached.data);
    if (!force && cached && Date.now() - cached.t < TTL) return;

    Promise.all(repos.map(function (repo) {
      return fetch("https://api.github.com/repos/" + repo + "/releases/latest", { headers: { Accept: "application/vnd.github+json" } })
        .then(function (r) { return r.ok ? r.json() : Promise.reject(); })
        .then(function (rel) { return [repo, rel]; })
        .catch(function () { return [repo, null]; });
    })).then(function (pairs) {
      var map = {};
      var any = false;
      var seen = readSeenReleases();
      var detected = [];
      pairs.forEach(function (p) {
        map[p[0]] = p[1];
        if (p[1]) {
          any = true;
          var tag = p[1].tag_name || "";
          if (seen[p[0]] && seen[p[0]] !== tag) {
            detected.push(p[0]);
            ghNewRepos[p[0]] = true;
          }
          seen[p[0]] = tag;
        }
      });
      writeSeenReleases(seen);
      if (any) writeCache(KEY, map);
      ghApply(map);
      setUpdateStatus(TF("Disemak: {time}", { time: new Date().toLocaleTimeString(LOCALE(), { hour: "2-digit", minute: "2-digit" }) }));
      detected.slice(0, 2).forEach(function (repo) {
        showUpdateToast(TF("Kemas kini baharu dikesan: {name} {tag}", {
          name: repoDisplayName(repo),
          tag: (map[repo] && map[repo].tag_name) || ""
        }));
      });
    });
  }

  /* ===== Halaman utama: carian + Mod Terhangat (Carousel) ===== */
  var hotCarousel = document.getElementById("hotCarousel");
  var hotTrack = document.getElementById("hotTrack");
  var hotHits = [];
  var hotIndex = 0;
  var hotTimer = null;
  var hotHover = false;
  var hotTouchX = null;
  var hotSwiped = false;

  function hotCard(hit) {
    var icon = hit.icon_url
      ? '<img src="' + esc(hit.icon_url) + '" alt="" width="72" height="72" loading="lazy">'
      : '<span class="hot-icon-blank material-symbols-rounded" aria-hidden="true">category</span>';
    return '<a class="hot-card" draggable="false" href="https://modrinth.com/mod/' + esc(hit.slug) + '" target="_blank" rel="noopener">'
      + icon
      + "<h3>" + esc(hit.title) + "</h3>"
      + "<p>" + esc(hit.author) + "</p>"
      + '<div class="hot-stats">'
      + '<span><span class="material-symbols-rounded" aria-hidden="true">download</span>' + fmtCount(hit.downloads) + "</span>"
      + '<span><span class="material-symbols-rounded" aria-hidden="true">favorite</span>' + fmtCount(hit.follows) + "</span>"
      + "</div></a>";
  }

  function hotVisible() {
    var card = hotTrack.querySelector(".hot-card");
    if (!card) return 1;
    return Math.max(1, Math.floor((hotCarousel.clientWidth + 12) / (card.offsetWidth + 12)));
  }
  function hotMaxIndex() {
    return Math.max(0, hotHits.length - hotVisible());
  }
  function hotApply() {
    hotIndex = Math.max(0, Math.min(hotIndex, hotMaxIndex()));
    var card = hotTrack.querySelector(".hot-card");
    var step = card ? card.offsetWidth + 12 : 220;
    hotTrack.style.transform = "translateX(" + (-hotIndex * step) + "px)";
  }
  function hotNext() {
    if (!hotHits.length) return;
    hotIndex = hotIndex >= hotMaxIndex() ? 0 : hotIndex + 1;
    hotApply();
  }
  function hotPrev() {
    if (!hotHits.length) return;
    hotIndex = hotIndex <= 0 ? hotMaxIndex() : hotIndex - 1;
    hotApply();
  }
  function hotStop() {
    if (hotTimer) { clearInterval(hotTimer); hotTimer = null; }
  }
  function hotPlay() {
    hotStop();
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    hotTimer = setInterval(function () {
      if (!document.hidden && !hotHover) hotNext();
    }, 4000);
  }

  function renderHotCarousel(hits) {
    var fail = hotCarousel.querySelector(".hot-fail");
    if (fail) fail.remove();
    hotHits = hits;
    hotTrack.innerHTML = hits.map(hotCard).join("");
    hotApply();
  }

  function loadHot() {
    cachedFetch(API + "?limit=12&index=follows&facets=" + encodeURIComponent('[["project_type:mod"]]'), "hot-mods", 30 * MIN, true)
      .then(function (data) {
        var hits = (data && data.hits) || [];
        if (!hits.length) throw new Error("kosong");
        renderHotCarousel(hits.slice(0, 8));
      })
      .catch(function () {
        hotTrack.innerHTML = "";
        hotHits = [];
        var old = hotCarousel.querySelector(".hot-fail");
        if (old) old.remove();
        hotCarousel.insertAdjacentHTML("beforeend", '<div class="hot-fail"><p>' + T("Mod Terhangat gagal dimuatkan. Semak sambungan internet anda.") + '</p>'
          + '<button id="hotRetry" class="btn btn-tonal">' + T("Cuba Semula") + "</button></div>");
      });
  }
  hotCarousel.addEventListener("click", function (e) {
    if (hotSwiped) { hotSwiped = false; e.preventDefault(); e.stopPropagation(); return; }
    if (e.target.closest("#hotRetry")) loadHot();
  });
  document.getElementById("hotPrev").addEventListener("click", hotPrev);
  document.getElementById("hotNext").addEventListener("click", hotNext);
  hotCarousel.addEventListener("mouseenter", function () { hotHover = true; });
  hotCarousel.addEventListener("mouseleave", function () { hotHover = false; });
  hotCarousel.addEventListener("focusin", function () { hotHover = true; });
  hotCarousel.addEventListener("focusout", function () { hotHover = false; });
  hotCarousel.addEventListener("pointerdown", function (e) { hotTouchX = e.clientX; });
  hotCarousel.addEventListener("pointercancel", function () { hotTouchX = null; });
  hotCarousel.addEventListener("pointerup", function (e) {
    if (hotTouchX == null) return;
    var dx = e.clientX - hotTouchX;
    hotTouchX = null;
    if (dx > 40) { hotSwiped = true; hotPrev(); }
    else if (dx < -40) { hotSwiped = true; hotNext(); }
    setTimeout(function () { hotSwiped = false; }, 400);
  });
  window.addEventListener("resize", hotApply);
  hotPlay();

  document.getElementById("homeSearch").addEventListener("submit", function (e) {
    e.preventDefault();
    state.query = document.getElementById("homeQuery").value.trim();
    queryInput.value = state.query;
    if (window.location.hash === "#mods") runSearch();
    else window.location.hash = "mods";
  });

  loadHot();
  detectDevice();
  loadGitHubReleases();

  /* ===== Splash: Material Morph + langkah teliti, tanpa text error ===== */
  var stepEls = document.querySelectorAll("#splashSteps li");
  var splashDone = false;

  function wait(ms) {
    return new Promise(function (res) { setTimeout(res, ms); });
  }

  function setStep(i, st) {
    var li = stepEls[i];
    if (!li) return;
    var ic = li.querySelector(".step-ic");
    li.classList.remove("is-checking", "is-ok", "is-fail");
    if (st === "checking") { li.classList.add("is-checking"); ic.textContent = "progress_activity"; }
    else if (st === "ok") { li.classList.add("is-ok"); ic.textContent = "check_circle"; }
    else if (st === "fail") { li.classList.add("is-fail"); ic.textContent = "cloud_off"; }
  }

  function hideSplash() {
    if (!splash.parentNode) return;
    splash.classList.add("is-hidden");
    setTimeout(function () { if (splash.parentNode) splash.remove(); }, 500);
  }

  function finishSplash() {
    if (splashDone) return;
    splashDone = true;
    hideSplash();
  }

  function runSplash() {
    setStep(0, "checking");
    wait(400).then(function () {
      setStep(0, navigator.onLine ? "ok" : "fail");
      setStep(1, "checking");
      var ctrl = new AbortController();
      var timer = setTimeout(function () { ctrl.abort(); }, 4000);
      return fetch(TAG + "game_version", { signal: ctrl.signal, headers: { Accept: "application/json" } })
        .then(function (r) { clearTimeout(timer); if (!r.ok) throw new Error("HTTP"); return r.json(); })
        .then(function (list) {
          if (list && list.length) { writeCache("tag-game_version", list); tags.versions = list; }
          setStep(1, "ok");
        })
        .catch(function () {
          clearTimeout(timer);
          setStep(1, "fail");
        });
    }).then(function () {
      setStep(2, "checking");
      return wait(400);
    }).then(function () {
      setStep(2, "ok");
      return wait(400);
    }).then(finishSplash);
  }

  if (document.readyState !== "loading") setTimeout(runSplash, 200);
  else document.addEventListener("DOMContentLoaded", function () { setTimeout(runSplash, 200); });
  setTimeout(finishSplash, 6000);

  /* ===== Pause animasi hero apabila di luar viewport (elak lag) ===== */
  var heroEl = document.querySelector(".hero");
  if (heroEl && "IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        heroEl.classList.toggle("is-offscreen", !entry.isIntersecting);
      });
    }, { threshold: 0.05 }).observe(heroEl);
  }


  /* ===== AI Analisis (Groq + senarai pembekal AI) ===== */
  var AI_PROVIDERS = {
    groq: { name: "Groq", url: "https://api.groq.com/openai/v1/chat/completions", model: "llama-3.3-70b-versatile", keyUrl: "https://console.groq.com/keys", keyName: "console.groq.com/keys" },
    openrouter: { name: "OpenRouter", url: "https://openrouter.ai/api/v1/chat/completions", model: "meta-llama/llama-3.3-70b-instruct", keyUrl: "https://openrouter.ai/keys", keyName: "openrouter.ai/keys" },
    gemini: { name: "Google Gemini", url: "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions", model: "gemini-2.0-flash", keyUrl: "https://aistudio.google.com/apikey", keyName: "aistudio.google.com/apikey" },
    mistral: { name: "Mistral AI", url: "https://api.mistral.ai/v1/chat/completions", model: "mistral-large-latest", keyUrl: "https://console.mistral.ai/api-keys", keyName: "console.mistral.ai" },
    cerebras: { name: "Cerebras", url: "https://api.cerebras.ai/v1/chat/completions", model: "llama-3.3-70b", keyUrl: "https://cloud.cerebras.ai", keyName: "cloud.cerebras.ai" },
    openai: { name: "OpenAI", url: "https://api.openai.com/v1/chat/completions", model: "gpt-4o-mini", keyUrl: "https://platform.openai.com/api-keys", keyName: "platform.openai.com" },
    custom: { name: "Custom", url: "", model: "", keyUrl: "", keyName: "pembekal anda" }
  };
  var aiStage = document.getElementById("aiStage");
  var aiSettingsBtn = document.getElementById("aiSettingsBtn");
  var aiSettings = document.getElementById("aiSettings");
  var aiProvider = document.getElementById("aiProvider");
  var aiModel = document.getElementById("aiModel");
  var aiKey = document.getElementById("aiKey");
  var aiKeyLink = document.getElementById("aiKeyLink");
  var aiChat = document.getElementById("aiStage");
  var aiWelcome = document.getElementById("aiWelcome");
  var aiMessages = document.getElementById("aiMessages");
  var aiInput = document.getElementById("aiInput");
  var aiSend = document.getElementById("aiSend");
  var aiStatus = document.getElementById("aiStatus");
  var aiOpener = null;
  var aiMsgs = [];
  var aiBusy = false;
  var aiMode = "analisis";

  function aiLoadCfg() {
    var c = (readCache("ai-cfg") || {}).data || {};
    return { provider: AI_PROVIDERS[c.provider] ? c.provider : "groq", key: c.key || "", model: c.model || "" };
  }
  function aiSaveCfg() {
    writeCache("ai-cfg", { provider: aiProvider.value, key: aiKey.value.trim(), model: aiModel.value.trim() });
  }
  function aiLoadMsgs() {
    var c = readCache("ai-chat");
    return c && c.data && c.data.length ? c.data : [];
  }
  function aiSaveMsgs() {
    writeCache("ai-chat", aiMsgs.slice(-40));
  }

  function aiMd(t) {
    var e = esc(t);
    e = e.replace(/```[a-zA-Z0-9]*\n?([\s\S]*?)```/g, function (_, c) {
      return '<pre class="ai-code"><code>' + c.replace(/\n$/, "") + "</code></pre>";
    });
    e = e.replace(/`([^`\n]+)`/g, '<code class="ai-inline">$1</code>');
    e = e.replace(/\*\*([^*\n]+)\*\*/g, "<strong>$1</strong>");
    e = e.replace(/^#{1,4} (.+)$/gm, "<h4>$1</h4>");
    e = e.replace(/^[-*] (.+)$/gm, "<li>$1</li>");
    e = e.replace(/^\d+[.)] (.+)$/gm, "<li>$1</li>");
    e = e.replace(/(<li>[\s\S]*?<\/li>)(?!\s*<li>)/g, "<ul>$1</ul>");
    e = e.split(/\n{2,}/).map(function (p) {
      var t2 = p.trim();
      if (!t2) return "";
      if (/^<(pre|ul|h4)/.test(t2)) return t2;
      return "<p>" + p.replace(/\n/g, "<br>") + "</p>";
    }).join("");
    return e || "<p></p>";
  }

  function aiRenderMsg(m) {
    var side = m.role === "user" ? "user" : "bot";
    return '<div class="ai-msg ai-msg-' + side + '"><div class="ai-bubble">' + aiMd(m.content) + "</div></div>";
  }

  function aiRefresh() {
    if (!aiMsgs.length) {
      aiWelcome.hidden = false;
      aiMessages.hidden = true;
      aiMessages.innerHTML = "";
      return;
    }
    aiWelcome.hidden = true;
    aiMessages.hidden = false;
    aiMessages.innerHTML = aiMsgs.map(aiRenderMsg).join("");
    aiChat.scrollTop = aiChat.scrollHeight;
  }

  function aiTyping(on) {
    var t = aiMessages.querySelector(".ai-typing");
    if (on && !t) {
      var d = document.createElement("div");
      d.className = "ai-msg ai-msg-bot ai-typing";
      d.innerHTML = '<div class="ai-bubble"><span class="ai-dot"></span><span class="ai-dot"></span><span class="ai-dot"></span></div>';
      aiMessages.appendChild(d);
      aiChat.scrollTop = aiChat.scrollHeight;
    }
    if (!on && t) t.remove();
  }

  function aiCfgReady() {
    var cfg = aiLoadCfg();
    var p = AI_PROVIDERS[cfg.provider];
    var url = cfg.provider === "custom" ? (cfg.model.split("|")[0] || "") : p.url;
    return { ok: !!(cfg.key && url), cfg: cfg, url: url };
  }

  function aiSendMsg() {
    var text = aiInput.value.trim();
    if (!text || aiBusy) return;
    var ready = aiCfgReady();
    if (!ready.ok) {
      aiStatus.textContent = ready.cfg.provider === "custom"
        ? T("Sila masukkan kunci API dan URL endpoint dalam tetapan.")
        : TF("Sila masukkan kunci API {key} dalam tetapan (ikon gear).", { key: T(AI_PROVIDERS[ready.cfg.provider].keyName) });
      aiSettingsBtn.click();
      return;
    }
    var full = text;
    if (aiFileText != null) {
      var content = aiFileText;
      if (content.length > AI_FILE_MAX_CHARS) {
        content = content.slice(0, AI_FILE_MAX_CHARS) + "\n\n" + TF("[...log dipotong, {n} aksara keseluruhan]", { n: aiFileText.length });
      }
      full = text + "\n\n" + TF("=== Fail dilampir: {name} ===", { name: aiFile.files && aiFile.files[0] ? aiFile.files[0].name : "log" }) + "\n" + content;
      aiClearFile();
    }
    aiInput.value = "";
    aiInput.style.height = "auto";
    aiMsgs.push({ role: "user", content: full });
    aiSaveMsgs();
    aiRefresh();
    aiRun(ready);
  }

  function aiRun(ready) {
    var p = AI_PROVIDERS[ready.cfg.provider];
    var model = ready.cfg.provider === "custom"
      ? (ready.cfg.model.split("|")[1] || "default")
      : (ready.cfg.model || p.model);
    var url = ready.url;
    aiBusy = true;
    aiSend.disabled = true;
    aiStatus.textContent = T("Menganalisis...");
    aiTyping(true);
    var sys = window.PM2I18N ? window.PM2I18N.aiPrompt(aiMode) : "";
    var body = {
      model: model,
      messages: [{ role: "system", content: sys }].concat(aiMsgs.slice(-12).map(function (m) {
        return { role: m.role, content: m.content };
      })),
      temperature: 0.4
    };
    fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": "Bearer " + ready.cfg.key },
      body: JSON.stringify(body)
    })
      .then(function (r) {
        if (!r.ok) return r.text().then(function (t) {
          throw new Error(r.status === 401 ? T("Kunci API tidak sah.") : r.status === 429 ? T("Had kadar dicapai — cuba sebentar lagi.") : TF("Ralat pembekal ({status}). {msg}", { status: r.status, msg: t.slice(0, 120) }));
        });
        return r.json();
      })
      .then(function (data) {
        var content = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
        if (!content) throw new Error(T("Jawapan kosong dari pembekal."));
        aiMsgs.push({ role: "assistant", content: content });
        aiSaveMsgs();
        aiTyping(false);
        aiRefresh();
        aiStatus.textContent = "";
      })
      .catch(function (err) {
        aiTyping(false);
        aiMsgs.push({ role: "assistant", content: TF("Ralat: {msg}", { msg: err && err.message ? err.message : T("sambungan gagal.") }) + "\n\n" + T("Semak kunci API, sambungan internet, atau cuba pembekal lain dalam tetapan.") });
        aiSaveMsgs();
        aiRefresh();
        aiStatus.textContent = "";
      })
      .then(function () {
        aiBusy = false;
        aiSend.disabled = false;
        aiInput.focus();
      });
  }

  function aiSyncSettings() {
    var cfg = aiLoadCfg();
    aiProvider.value = cfg.provider;
    aiModel.value = cfg.model;
    aiKey.value = cfg.key;
    var p = AI_PROVIDERS[cfg.provider];
    aiModel.placeholder = p.model || TF("cth. {model}", { model: "https://api.contoh.com/v1/chat/completions|model" });
    aiKeyLink.href = p.keyUrl || "#";
    aiKeyLink.textContent = T(p.keyName);
  }
  aiSyncSettings();

  aiSettingsBtn.addEventListener("click", function () {
    var open = aiSettings.hidden;
    aiSettings.hidden = !open;
    aiSettingsBtn.setAttribute("aria-expanded", String(open));
  });
  aiProvider.addEventListener("change", function () {
    aiSaveCfg();
    var p = AI_PROVIDERS[aiProvider.value];
    aiModel.placeholder = p.model || TF("cth. {model}", { model: "https://api.contoh.com/v1/chat/completions|model" });
    aiKeyLink.href = p.keyUrl || "#";
    aiKeyLink.textContent = T(p.keyName);
  });
  aiKey.addEventListener("change", aiSaveCfg);
  aiModel.addEventListener("change", aiSaveCfg);

  document.querySelectorAll("[data-aimode]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      document.querySelectorAll("[data-aimode]").forEach(function (b) {
        b.classList.remove("is-active");
        b.setAttribute("aria-pressed", "false");
      });
      btn.classList.add("is-active");
      btn.setAttribute("aria-pressed", "true");
      aiMode = btn.getAttribute("data-aimode");
    });
  });
  document.querySelectorAll("[data-ai-suggest]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      aiInput.value = btn.getAttribute("data-ai-suggest");
      aiInput.focus();
      aiInput.style.height = "auto";
      aiInput.style.height = Math.min(aiInput.scrollHeight, 140) + "px";
    });
  });

  aiInput.addEventListener("input", function () {
    aiInput.style.height = "auto";
    aiInput.style.height = Math.min(aiInput.scrollHeight, 140) + "px";
  });
  aiInput.addEventListener("keydown", function (e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      aiSendMsg();
    }
  });
  aiSend.addEventListener("click", aiSendMsg);

  /* ===== Lampiran fail log (.txt / .log) ===== */
  var aiAttach = document.getElementById("aiAttach");
  var aiFile = document.getElementById("aiFile");
  var aiFileChip = document.getElementById("aiFileChip");
  var aiFileName = document.getElementById("aiFileName");
  var AI_FILE_MAX = 300 * 1024;
  var AI_FILE_MAX_CHARS = 15000;
  var aiFileText = null;

  function aiClearFile() {
    aiFileText = null;
    aiFile.value = "";
    aiFileChip.hidden = true;
  }
  aiAttach.addEventListener("click", function () { aiFile.click(); });
  aiFile.addEventListener("change", function () {
    var f = aiFile.files && aiFile.files[0];
    if (!f) return;
    var name = f.name.toLowerCase();
    if (!/\.(txt|log)$/.test(name) && f.type !== "text/plain") {
      aiStatus.textContent = T("Hanya fail .txt dan .log (log crash launcher) dibenarkan.");
      aiFile.value = "";
      return;
    }
    if (f.size > AI_FILE_MAX) {
      aiStatus.textContent = TF("Fail terlalu besar ({n} KB). Had ialah 300 KB — salin bahagian penting log sahaja.", { n: Math.round(f.size / 1024) });
      aiFile.value = "";
      return;
    }
    var reader = new FileReader();
    reader.onload = function () {
      aiFileText = String(reader.result || "");
      aiFileName.textContent = f.name + " (" + Math.round(f.size / 1024) + " KB)";
      aiFileChip.hidden = false;
      aiStatus.textContent = "";
      aiInput.focus();
    };
    reader.onerror = function () {
      aiStatus.textContent = T("Gagal membaca fail. Cuba lagi.");
    };
    reader.readAsText(f);
  });
  document.getElementById("aiFileRemove").addEventListener("click", aiClearFile);

  /* ===== PWA: service worker + butang pasang ===== */
  var installBtn = document.getElementById("installBtn");
  var deferredPrompt = null;
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("sw.js").catch(function () {});
    });
  }
  window.addEventListener("beforeinstallprompt", function (e) {
    e.preventDefault();
    deferredPrompt = e;
    installBtn.hidden = false;
  });
  installBtn.addEventListener("click", function () {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      deferredPrompt.userChoice.then(function () { deferredPrompt = null; });
    } else if (/iphone|ipad|ipod/i.test(navigator.userAgent) && !window.matchMedia("(display-mode: standalone)").matches) {
      installBtn.hidden = true;
      var note = document.createElement("p");
      note.className = "install-note";
      note.setAttribute("role", "status");
      note.textContent = T("iOS: tekan butang Kongsi dalam Safari, kemudian \"Tambah ke Skrin Utama\".");
      installBtn.parentNode.insertBefore(note, installBtn);
      setTimeout(function () { note.remove(); installBtn.hidden = false; }, 6000);
    }
  });
  window.addEventListener("appinstalled", function () {
    installBtn.hidden = true;
    deferredPrompt = null;
  });

  /* ===== Render semula kandungan dinamik apabila bahasa bertukar ===== */
  if (window.PM2I18N) {
    window.PM2I18N.onChange(function () {
      renderSvChips();
      if (tags.loaded) renderFilterOptions();
      if (ghLastMap) ghApply(ghLastMap);
      if (lastHits && resultsEl.children.length) paintResults(lastHits.hits, lastHits.total);
      if (verAll.length && !versionsModal.hidden) renderVersions();
      if (hotTrack.querySelector(".hot-card")) loadHot();
      detectDevice();
      if (batteryPaint) batteryPaint();
      aiSyncSettings();
    });
  }

  /* ===== Hero: effect typing smooth (huruf fade-slide, kelajuan eased) ===== */
  var TYPING_WORDS = {
    ms: ["Mod", "Shader", "Resource Pack", "Modpack"],
    id: ["Mod", "Shader", "Resource Pack", "Modpack"],
    en: ["Mods", "Shaders", "Resource Packs", "Modpacks"]
  };
  var typingEl = document.getElementById("typingWord");
  var typingTimer = null;

  function initTyping() {
    if (!typingEl) return;
    clearTimeout(typingTimer);
    var lang = window.PM2I18N ? window.PM2I18N.getLang() : "ms";
    var words = TYPING_WORDS[lang] || TYPING_WORDS.ms;
    typingEl.textContent = "";
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      typingEl.textContent = words[0];
      return;
    }
    var wi = 0, ci = 0, deleting = false;
    function typeChar(ch) {
      var s = document.createElement("span");
      s.className = "tw-ch";
      s.textContent = ch === " " ? "\u00A0" : ch;
      typingEl.appendChild(s);
    }
    function tick() {
      if (deleting) {
        if (ci > 0) {
          typingEl.removeChild(typingEl.lastChild);
          ci--;
          typingTimer = setTimeout(tick, 35);
          return;
        }
        deleting = false;
        wi = (wi + 1) % words.length;
        typingTimer = setTimeout(tick, 450);
        return;
      }
      var word = words[wi];
      if (ci < word.length) {
        typeChar(word[ci]);
        ci++;
        typingTimer = setTimeout(tick, 55 + 55 * (ci / word.length));
        return;
      }
      deleting = true;
      typingTimer = setTimeout(tick, 1800);
    }
    typingTimer = setTimeout(tick, 600);
  }
  initTyping();
  if (window.PM2I18N) window.PM2I18N.onChange(initTyping);

  routeFromHash();
})();

/* PLACEMODS - Sistem notifikasi owner (~Israa): gerbang PIN, panel notifikasi,
   toast, dan automasi kad Nux Launcher 2 (label Coming Soon hilang, kad kembali normal). */

(function () {
  "use strict";

  /* TODO: tukar PIN owner ini sebelum deployment awam */
  var OWNER_PIN = "123456";
  var STATE_KEY = "pm2-owner";

  function T(s) { return window.PM2I18N ? window.PM2I18N.t(s) : s; }

  var NUX_NOTE = "Nux Launcher masih dalam pembangunan, dan akan dikeluarkan oleh ~Israa(Owner) pada Mac, Februari atau Januari. Nombor Telefon Owner: +62 878-1583-2805";
  var NUX_DESC = "Launcher Minecraft Java untuk Android dengan ciri lengkap, diedarkan melalui laman rasminya.";

  var card = document.getElementById("nuxCard");
  var ownerBtn = document.getElementById("ownerBtn");
  var pinModal = document.getElementById("ownerPinModal");
  var pinInput = document.getElementById("ownerPinInput");
  var pinError = document.getElementById("ownerPinError");
  var panelModal = document.getElementById("ownerPanelModal");
  var notifList = document.getElementById("ownerNotifList");

  function readState() {
    try { return JSON.parse(localStorage.getItem(STATE_KEY)) || {}; } catch (e) { return {}; }
  }
  function writeState(s) {
    try { localStorage.setItem(STATE_KEY, JSON.stringify(s)); } catch (e) { /* simpanan tidak tersedia */ }
  }
  var state = readState();

  function isReleased() {
    return state.nuxReleased === true || Boolean(card && card.getAttribute("data-nux-released") === "true");
  }

  function nuxTitle() {
    return '<div class="launcher-title">'
      + '<img class="launcher-icon" src="assets/img/nux.jpg" alt="' + T("Logo Nux Launcher 2") + '" width="1005" height="1024">'
      + "<h3>Nux Launcher 2</h3></div>";
  }

  function renderNux(released) {
    if (!card) return;
    card.classList.toggle("is-soon", !released);
    card.setAttribute("data-nux-released", String(released));
    var head = released
      ? '<div class="launcher-head"><span class="chip chip-tonal">Android</span></div>'
      : '<div class="launcher-head"><span class="chip chip-outline">Coming Soon</span></div>';
    var body = released
      ? "<p>" + T(NUX_DESC) + "</p>"
        + '<div class="launcher-actions">'
        + '<a href="https://www.nuxlauncher.site/" target="_blank" rel="noopener" class="btn btn-filled">'
        + T("Laman Rasmi") + '<span class="material-symbols-rounded" aria-hidden="true">open_in_new</span></a></div>'
      : "<p>" + T(NUX_NOTE) + "</p>"
        + '<div class="launcher-actions"><button class="btn btn-tonal" disabled>Coming Soon</button></div>';
    card.innerHTML = head + nuxTitle() + body;
  }

  function showToast(msg) {
    var region = document.getElementById("toastRegion");
    if (!region) return;
    var el = document.createElement("div");
    el.className = "toast";
    el.textContent = msg;
    region.appendChild(el);
    setTimeout(function () { el.classList.add("is-out"); }, 3600);
    setTimeout(function () { el.remove(); }, 4200);
  }

  function renderNotifList() {
    if (!notifList) return;
    var released = isReleased();
    notifList.innerHTML = '<div class="owner-notif">'
      + '<div class="owner-notif-head"><span class="owner-notif-title">Nux Launcher 2</span>'
      + '<span class="owner-notif-status' + (released ? " is-released" : "") + '">'
      + (released ? T("Telah Dikeluarkan") : "Coming Soon") + "</span></div>"
      + '<p class="owner-notif-body">' + (released ? T(NUX_DESC) : T(NUX_NOTE)) + "</p>"
      + '<div class="owner-notif-actions">'
      + (released
        ? '<button type="button" class="btn btn-tonal btn-sm" id="nuxRestore">' + T("Kembalikan Coming Soon") + "</button>"
        : '<button type="button" class="btn btn-filled btn-sm" id="nuxRelease">' + T("Keluarkan Sekarang") + "</button>")
      + "</div></div>";
  }

  function setReleased(released) {
    state.nuxReleased = released;
    writeState(state);
    renderNux(released);
    renderNotifList();
    showToast(released
      ? T("Nux Launcher 2 kini telah dikeluarkan!")
      : T("Status Nux Launcher 2 dikembalikan kepada Coming Soon."));
  }

  function openModal(m) {
    m.hidden = false;
    requestAnimationFrame(function () { m.classList.add("is-open"); });
  }
  function closeModal(m) {
    m.classList.remove("is-open");
    setTimeout(function () { m.hidden = true; }, 250);
  }

  function openPanel() {
    renderNotifList();
    openModal(panelModal);
  }

  function tryPin() {
    if (pinInput.value === OWNER_PIN) {
      pinError.hidden = true;
      pinInput.value = "";
      closeModal(pinModal);
      openPanel();
    } else {
      pinError.textContent = T("PIN salah. Cuba lagi.");
      pinError.hidden = false;
      pinInput.value = "";
      pinInput.focus();
    }
  }

  if (ownerBtn) {
    ownerBtn.addEventListener("click", function () {
      pinError.hidden = true;
      pinInput.value = "";
      openModal(pinModal);
      setTimeout(function () { pinInput.focus(); }, 60);
    });
  }
  document.getElementById("ownerPinOk").addEventListener("click", tryPin);
  document.getElementById("ownerPinCancel").addEventListener("click", function () { closeModal(pinModal); });
  document.getElementById("ownerPinClose").addEventListener("click", function () { closeModal(pinModal); });
  pinModal.querySelector("[data-owner-close-pin]").addEventListener("click", function () { closeModal(pinModal); });
  pinInput.addEventListener("keydown", function (e) {
    if (e.key === "Enter") { e.preventDefault(); tryPin(); }
  });

  document.getElementById("ownerPanelClose").addEventListener("click", function () { closeModal(panelModal); });
  document.getElementById("ownerPanelDone").addEventListener("click", function () { closeModal(panelModal); });
  panelModal.querySelector("[data-owner-close-panel]").addEventListener("click", function () { closeModal(panelModal); });

  notifList.addEventListener("click", function (e) {
    if (e.target.closest("#nuxRelease")) setReleased(true);
    if (e.target.closest("#nuxRestore")) setReleased(false);
  });

  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    if (pinModal && !pinModal.hidden) closeModal(pinModal);
    if (panelModal && !panelModal.hidden) closeModal(panelModal);
  });

  if (isReleased()) renderNux(true);

  if (window.PM2I18N) {
    window.PM2I18N.onChange(function () {
      renderNux(isReleased());
      if (panelModal && !panelModal.hidden) renderNotifList();
    });
  }

  window.PM2Owner = {
    setReleased: setReleased,
    isReleased: isReleased,
    showToast: showToast
  };
})();

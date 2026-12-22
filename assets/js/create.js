(function () {
  "use strict";

  function T(s) { return window.PM2I18N ? window.PM2I18N.t(s) : s; }

  var section = document.getElementById("create");
  if (!section) return;

  var STUDIO_HTML = [
    '<div class="create-top">',
    '  <div class="create-brand">',
    '    <span class="create-logo material-symbols-rounded" aria-hidden="true">palette</span>',
    '    <div>',
    '      <p class="create-brand-title">Studio Create Skin</p>',
    '      <p class="create-brand-sub">Skinview3D \u00b7 Editor 64\u00d764 &amp; 128\u00d7128 \u00b7 Material You</p>',
    '    </div>',
    '  </div>',
    '  <div class="create-top-actions">',
    '    <span class="create-landscape-chip"><span class="material-symbols-rounded" aria-hidden="true">screen_rotation</span>Landscape</span>',
    '    <button type="button" id="createOrientationBtn" class="icon-btn" aria-label="Kunci skrin kepada landscape" title="Kunci skrin kepada landscape">',
    '      <span class="material-symbols-rounded" aria-hidden="true">screen_rotation</span>',
    '    </button>',
    '  </div>',
    '</div>',
    '<div class="create-layout">',
    '  <aside class="create-rail" aria-label="Alat editor">',
    '    <h3 class="create-rail-title">Alat</h3>',
    '    <div class="create-tools" role="group" aria-label="Alat lukis">',
    '      <button type="button" class="create-tool is-on" data-tool="pencil" aria-pressed="true" title="Pensel"><span class="material-symbols-rounded" aria-hidden="true">edit</span><span>Pensel</span></button>',
    '      <button type="button" class="create-tool" data-tool="eraser" aria-pressed="false" title="Pemadam"><span class="material-symbols-rounded" aria-hidden="true">ink_eraser</span><span>Pemadam</span></button>',
    '      <button type="button" class="create-tool" data-tool="fill" aria-pressed="false" title="Isi kawasan"><span class="material-symbols-rounded" aria-hidden="true">format_color_fill</span><span>Isi</span></button>',
    '      <button type="button" class="create-tool" data-tool="pick" aria-pressed="false" title="Pipet warna"><span class="material-symbols-rounded" aria-hidden="true">colorize</span><span>Pipet</span></button>',
    '    </div>',
    '    <h3 class="create-rail-title">Berus</h3>',
    '    <div class="create-sizes" role="group" aria-label="Saiz berus">',
    '      <button type="button" class="create-size is-on" data-size="1" aria-pressed="true">1</button>',
    '      <button type="button" class="create-size" data-size="2" aria-pressed="false">2</button>',
    '      <button type="button" class="create-size" data-size="4" aria-pressed="false">4</button>',
    '      <button type="button" class="create-size" data-size="8" aria-pressed="false">8</button>',
    '    </div>',
    '    <h3 class="create-rail-title">Zum</h3>',
    '    <div class="create-zoom">',
    '      <button type="button" class="create-size" id="createZoomOut" aria-label="Kecilkan editor">\u2212</button>',
    '      <span id="createZoomLabel" aria-live="polite">4\u00d7</span>',
    '      <button type="button" class="create-size" id="createZoomIn" aria-label="Besarkan editor">+</button>',
    '    </div>',
    '    <div class="create-rail-spacer"></div>',
    '    <button type="button" class="btn btn-tonal create-rail-btn" id="createUndo">Batal</button>',
    '    <button type="button" class="btn btn-tonal create-rail-btn" id="createRedo">Ulang</button>',
    '  </aside>',
    '  <div class="create-stage">',
    '    <div class="create-stage-top">',
    '      <div class="create-seg" role="group" aria-label="Model badan">',
    '        <button type="button" class="create-seg-btn is-on" data-model="classic" aria-pressed="true">Classic</button>',
    '        <button type="button" class="create-seg-btn" data-model="slim" aria-pressed="false">Slim</button>',
    '      </div>',
    '      <div class="create-toggles">',
    '        <button type="button" class="create-pill is-on" id="createToggleOuter" aria-pressed="true">Lapisan luar</button>',
    '        <button type="button" class="create-pill is-on" id="createToggleRotate" aria-pressed="true">Putar auto</button>',
    '      </div>',
    '    </div>',
    '    <div class="create-preview">',
    '      <canvas id="createCanvas" aria-label="Pratonton 3D skin Steve"></canvas>',
    '      <div id="createPreviewFallback" class="create-preview-fallback" hidden>',
    '        <span class="material-symbols-rounded" aria-hidden="true">web_asset_off</span>',
    '        <p>Skinview3D tidak dapat dimuatkan pada peranti ini.</p>',
    '      </div>',
    '      <span class="create-preview-badge">Skinview3D</span>',
    '    </div>',
    '    <div class="create-anims" role="group" aria-label="Animasi">',
    '      <button type="button" class="create-anim is-on" data-anim="stand" aria-pressed="true">Stand</button>',
    '      <button type="button" class="create-anim" data-anim="dynamic" aria-pressed="false">Dynamic</button>',
    '      <button type="button" class="create-anim" data-anim="walk" aria-pressed="false">Walk</button>',
    '      <button type="button" class="create-anim" data-anim="run" aria-pressed="false">Run</button>',
    '      <button type="button" class="create-anim" data-anim="crouch" aria-pressed="false">Crouch</button>',
    '      <button type="button" class="create-anim" data-anim="swimming" aria-pressed="false">Swimming</button>',
    '    </div>',
    '    <div class="create-stage-bar">',
    '      <button type="button" class="btn btn-tonal" id="createReset">Putar semula</button>',
    '      <button type="button" class="btn btn-filled" id="createExportBtn"><span class="material-symbols-rounded" aria-hidden="true">download</span>Muat turun PNG</button>',
    '    </div>',
    '  </div>',
    '  <aside class="create-side">',
    '    <div class="create-card">',
    '      <h3 class="create-card-title">Muat skin</h3>',
    '      <div class="create-row">',
    '        <label class="sr-only" for="createUser">Nama pengguna Minecraft</label>',
    '        <input id="createUser" type="text" placeholder="Nama pengguna, cth. Notch" autocomplete="off">',
    '        <button type="button" class="btn btn-filled" id="createLoadUser">Muat</button>',
    '      </div>',
    '      <p class="create-hint" id="createUserMsg" role="status">Skin diambil dari minotar.net. Nama yang tidak wujud akan memaparkan skin lalai.</p>',
    '      <div class="create-row">',
    '        <label class="btn btn-tonal create-file-btn" for="createFile">Pilih fail PNG</label>',
    '        <input id="createFile" class="sr-only" type="file" accept="image/png">',
    '        <button type="button" class="btn btn-tonal" id="createSteve">Steve asal</button>',
    '      </div>',
    '    </div>',
    '    <div class="create-card">',
    '      <div class="create-card-head">',
    '        <h3 class="create-card-title">Editor piksel</h3>',
    '        <button type="button" class="create-badge" id="createSizeBadge" title="Tukar saiz editor 64 atau 128">64\u00d764</button>',
    '      </div>',
    '      <p class="create-hint">Klik atau seret pada kanvas untuk melukis. Pilih alat di kiri, warna di bawah.</p>',
    '      <div class="create-editor-scroll" id="createEditorScroll">',
    '        <div class="create-editor-wrap" id="createEditorWrap">',
    '          <canvas id="createEditor" width="64" height="64" aria-label="Editor skin 64 kali 64 piksel"></canvas>',
    '        </div>',
    '      </div>',
    '      <div class="create-row">',
    '        <label class="sr-only" for="createColor">Warna</label>',
    '        <input id="createColor" type="color" value="#a5d395">',
    '        <div class="create-swatches" id="createSwatches" role="group" aria-label="Warna pantas"></div>',
    '      </div>',
    '      <p class="create-hint" id="createStatus" role="status" aria-live="polite">Editor memaparkan lapisan penuh. Bahagian lutsinar kekal lutsinar.</p>',
    '    </div>',
    '  </aside>',
    '</div>'
  ].join("\n");

  function ensureStudioMarkup() {
    if (section.querySelector(".create-rail")) return;
    section.innerHTML = STUDIO_HTML;
  }

  function ensureStudioCss() {
    if (document.querySelector('link[href*="studio.css"]')) return;
    var l = document.createElement("link");
    l.rel = "stylesheet";
    l.href = "assets/css/studio.css?v=20261222a";
    document.head.appendChild(l);
  }

  var $ = function (sel) { return section.querySelector(sel); };
  var $$ = function (sel) { return Array.prototype.slice.call(section.querySelectorAll(sel)); };

  ensureStudioCss();
  ensureStudioMarkup();

  var canvas = document.getElementById("createCanvas");
  var fallback = document.getElementById("createPreviewFallback");
  var statusEl = document.getElementById("createStatus");
  var userMsgEl = document.getElementById("createUserMsg");
  var editorCanvas = document.getElementById("createEditor");
  var editorScroll = document.getElementById("createEditorScroll");
  var editorWrap = document.getElementById("createEditorWrap");
  var colorInput = document.getElementById("createColor");
  var swatchesEl = document.getElementById("createSwatches");
  var sizeBadge = document.getElementById("createSizeBadge");
  var zoomLabel = document.getElementById("createZoomLabel");
  var userInput = document.getElementById("createUser");
  var fileInput = document.getElementById("createFile");
  var exportBtn = document.getElementById("createExportBtn");
  var steveBtn = document.getElementById("createSteve");
  var loadUserBtn = document.getElementById("createLoadUser");
  var resetBtn = document.getElementById("createReset");
  var undoBtn = document.getElementById("createUndo");
  var redoBtn = document.getElementById("createRedo");
  var zoomInBtn = document.getElementById("createZoomIn");
  var zoomOutBtn = document.getElementById("createZoomOut");
  var toggleOuter = document.getElementById("createToggleOuter");
  var toggleRotate = document.getElementById("createToggleRotate");
  var orientationBtn = document.getElementById("createOrientationBtn");

  var viewer = null;
  var initialized = false;
  var orientationLocked = false;
  var skinImage = null;
  var skinSize = 64;
  var modelType = "classic";
  var outerOn = true;
  var rotateOn = true;
  var currentAnim = "stand";
  var tool = "pencil";
  var brush = 1;
  var zoom = 4;
  var undoStack = [];
  var redoStack = [];
  var drawing = false;
  var lastPaint = null;
  var steveImg = null;

  function setStatus(msg) {
    if (statusEl) statusEl.textContent = msg || "";
  }

  function setUserMsg(msg) {
    if (userMsgEl) userMsgEl.textContent = msg || "";
  }

  function makeCanvas(w, h) {
    var c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return c;
  }

  function loadImage(src) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = function () { resolve(img); };
      img.onerror = function () { reject(new Error("img")); };
      img.src = src;
    });
  }

  function themeColor() {
    return document.documentElement.getAttribute("data-theme") === "dark" ? 0x10140f : 0xe9efe5;
  }

  function resizeViewer() {
    if (!viewer || !canvas || !canvas.parentElement) return;
    var rect = canvas.parentElement.getBoundingClientRect();
    var w = Math.max(200, Math.floor(rect.width));
    var h = Math.max(240, Math.floor(rect.height));
    viewer.width = w;
    viewer.height = h;
  }

  function initViewer() {
    if (initialized) return true;
    if (!window.skinview3d || !canvas) {
      if (fallback) fallback.hidden = false;
      return false;
    }
    try {
      viewer = new window.skinview3d.SkinViewer({
        canvas: canvas,
        width: 420,
        height: 420,
        background: themeColor()
      });
      viewer.autoRotate = rotateOn;
      viewer.autoRotateSpeed = 0.6;
      viewer.zoom = 0.92;
      viewer.fov = 45;
      viewer.animation = new window.skinview3d.IdleAnimation();
      initialized = true;
      resizeViewer();
      if (window.ResizeObserver && canvas.parentElement) {
        new ResizeObserver(resizeViewer).observe(canvas.parentElement);
      }
      window.addEventListener("resize", resizeViewer);
      if (window.MutationObserver) {
        new MutationObserver(function () {
          if (viewer) viewer.background = themeColor();
        }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
      }
      return true;
    } catch (e) {
      if (fallback) fallback.hidden = false;
      setStatus(T("Skinview3D tidak dapat dimuatkan pada peranti ini."));
      return false;
    }
  }

  /* ---------- editor state ---------- */

  function snapshot() {
    var c = makeCanvas(skinSize, skinSize);
    c.getContext("2d").drawImage(skinImage, 0, 0);
    return c;
  }

  function pushUndo() {
    if (!skinImage) return;
    undoStack.push(snapshot());
    if (undoStack.length > 30) undoStack.shift();
    redoStack.length = 0;
  }

  function syncEditor() {
    if (!editorCanvas || !skinImage) return;
    editorCanvas.width = skinSize;
    editorCanvas.height = skinSize;
    var ctx = editorCanvas.getContext("2d", { willReadFrequently: true });
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, skinSize, skinSize);
    ctx.drawImage(skinImage, 0, 0);
    editorCanvas.style.width = (skinSize * zoom) + "px";
    editorCanvas.style.height = (skinSize * zoom) + "px";
    if (zoomLabel) zoomLabel.textContent = zoom + "\u00d7";
    if (sizeBadge) sizeBadge.textContent = skinSize + "\u00d7" + skinSize;
  }

  function pushViewer() {
    if (!viewer || !skinImage) return;
    try {
      viewer.loadSkin(skinImage.toDataURL("image/png"), { model: modelType === "slim" ? "slim" : "default" });
      if (viewer.playerObject && viewer.playerObject.skin) {
        viewer.playerObject.skin.setOuterLayerVisible(outerOn);
      }
    } catch (e) {}
  }

  function setSkinFromCanvas(c) {
    var out = makeCanvas(skinSize, skinSize);
    var ctx = out.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(c, 0, 0, skinSize, skinSize);
    skinImage = out;
    syncEditor();
    pushViewer();
  }

  function setSkinFromImage(img) {
    var out = makeCanvas(skinSize, skinSize);
    var ctx = out.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, 0, 0, skinSize, skinSize);
    skinImage = out;
    syncEditor();
    pushViewer();
  }

  /* ---------- animations ---------- */

  function resetPose() {
    if (!viewer || !viewer.playerObject) return;
    var p = viewer.playerObject;
    p.rotation.set(0, 0, 0);
    p.skin.position.y = 8;
    p.skin.rotation.set(0, 0, 0);
    p.skin.resetJoints();
  }

  function makeAnim(name) {
    var sv = window.skinview3d;
    if (!sv) return null;
    if (name === "stand") return new sv.IdleAnimation();
    if (name === "walk") return new sv.WalkingAnimation();
    if (name === "run") return new sv.RunningAnimation();
    if (name === "dynamic") {
      return new sv.FunctionAnimation(function (p, prog) {
        var t = prog * 2.2;
        p.skin.resetJoints();
        p.skin.position.y = 8 + Math.sin(t * 2) * 0.25;
        p.skin.head.rotation.y = Math.sin(t) * 0.35;
        p.skin.head.rotation.x = Math.sin(t * 0.7) * 0.08;
        p.skin.leftArm.rotation.z = 0.06 + Math.sin(t) * 0.05;
        p.skin.rightArm.rotation.z = -0.06 - Math.sin(t) * 0.05;
        p.skin.leftArm.rotation.x = Math.sin(t * 0.8) * 0.12;
        p.skin.rightArm.rotation.x = -Math.sin(t * 0.8) * 0.12;
        p.skin.body.rotation.y = Math.sin(t * 0.5) * 0.06;
      });
    }
    if (name === "crouch") {
      return new sv.FunctionAnimation(function (p, prog) {
        var t = prog * 1.6;
        p.skin.resetJoints();
        p.skin.position.y = 5.4;
        p.skin.rotation.x = 0.22;
        p.skin.head.rotation.x = -0.18;
        p.skin.leftLeg.rotation.x = -0.55;
        p.skin.rightLeg.rotation.x = -0.55;
        p.skin.leftArm.rotation.x = -0.35 + Math.sin(t) * 0.04;
        p.skin.rightArm.rotation.x = -0.35 - Math.sin(t) * 0.04;
      });
    }
    if (name === "swimming") {
      return new sv.FunctionAnimation(function (p, prog) {
        var t = prog * 3.2;
        p.skin.resetJoints();
        p.rotation.x = Math.PI / 2 * 0.92;
        p.skin.position.y = 8;
        p.skin.head.rotation.x = -0.5;
        p.skin.leftArm.rotation.x = Math.sin(t) * 0.9;
        p.skin.rightArm.rotation.x = -Math.sin(t) * 0.9;
        p.skin.leftArm.rotation.z = 0.25;
        p.skin.rightArm.rotation.z = -0.25;
        p.skin.leftLeg.rotation.x = Math.sin(t + Math.PI) * 0.5;
        p.skin.rightLeg.rotation.x = Math.sin(t) * 0.5;
      });
    }
    return new sv.IdleAnimation();
  }

  function applyAnim(name) {
    currentAnim = name;
    if (!viewer || !window.skinview3d) return;
    resetPose();
    viewer.animation = makeAnim(name);
    if (viewer.animation) viewer.animation.speed = 1;
  }

  /* ---------- default Steve ---------- */

  function loadSteve() {
    if (steveImg) {
      setSkinFromImage(steveImg);
      return Promise.resolve();
    }
    return loadImage("assets/img/steve.png").then(function (img) {
      steveImg = img;
      setSkinFromImage(img);
    }).catch(function () {
      setStatus(T("Skin Steve tempatan tidak dapat dimuatkan."));
    });
  }

  /* ---------- tools ---------- */

  function setTool(t) {
    tool = t;
    $$("[data-tool]").forEach(function (b) {
      var on = b.getAttribute("data-tool") === t;
      b.classList.toggle("is-on", on);
      b.setAttribute("aria-pressed", String(on));
    });
  }

  function setZoom(z) {
    zoom = Math.max(2, Math.min(10, z));
    syncEditor();
  }

  function floodFill(ctx, sx, sy, hex) {
    var img = ctx.getImageData(0, 0, skinSize, skinSize);
    var data = img.data;
    var idx = (sy * skinSize + sx) * 4;
    var target = [data[idx], data[idx + 1], data[idx + 2], data[idx + 3]];
    var m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
    if (!m) return;
    var fill = [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16), 255];
    if (target[0] === fill[0] && target[1] === fill[1] && target[2] === fill[2] && target[3] === fill[3]) return;
    var stack = [[sx, sy]];
    while (stack.length) {
      var pt = stack.pop(), x = pt[0], y = pt[1];
      if (x < 0 || y < 0 || x >= skinSize || y >= skinSize) continue;
      var i = (y * skinSize + x) * 4;
      if (data[i] !== target[0] || data[i + 1] !== target[1] || data[i + 2] !== target[2] || data[i + 3] !== target[3]) continue;
      data[i] = fill[0]; data[i + 1] = fill[1]; data[i + 2] = fill[2]; data[i + 3] = fill[3];
      stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
    }
    ctx.putImageData(img, 0, 0);
  }

  function pixelAt(ev) {
    var r = editorCanvas.getBoundingClientRect();
    var x = Math.floor((ev.clientX - r.left) / r.width * skinSize);
    var y = Math.floor((ev.clientY - r.top) / r.height * skinSize);
    if (x < 0 || y < 0 || x >= skinSize || y >= skinSize) return null;
    return { x: x, y: y };
  }

  function paintAt(p) {
    if (!skinImage || !p) return;
    var ctx = skinImage.getContext("2d", { willReadFrequently: true });
    var col = colorInput ? colorInput.value : "#a5d395";
    if (tool === "pick") {
      var d = ctx.getImageData(p.x, p.y, 1, 1).data;
      if (d[3] > 0) {
        var hex = "#" + [d[0], d[1], d[2]].map(function (v) { return ("0" + v.toString(16)).slice(-2); }).join("");
        if (colorInput) colorInput.value = hex;
      }
      setTool("pencil");
      return;
    }
    if (tool === "fill") {
      floodFill(ctx, p.x, p.y, col);
      syncEditor();
      pushViewer();
      return;
    }
    var half = Math.floor(brush / 2);
    for (var dy = 0; dy < brush; dy++) {
      for (var dx = 0; dx < brush; dx++) {
        var px = p.x - half + dx, py = p.y - half + dy;
        if (px < 0 || py < 0 || px >= skinSize || py >= skinSize) continue;
        if (tool === "eraser") ctx.clearRect(px, py, 1, 1);
        else { ctx.fillStyle = col; ctx.fillRect(px, py, 1, 1); }
      }
    }
    syncEditor();
    pushViewer();
  }

  /* ---------- skin loading ---------- */

  function loadSkinByUser() {
    var name = userInput ? userInput.value.trim() : "";
    if (!name) { setUserMsg("Masukkan nama pengguna dahulu."); return; }
    setUserMsg("Memuatkan skin untuk " + name + "\u2026");
    var img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = function () {
      var w = img.naturalWidth || img.width;
      if (w === 128) skinSize = 128;
      else if (w === 64) skinSize = 64;
      setSkinFromImage(img);
      setUserMsg("Skin " + name + " dimuatkan dari minotar.net.");
    };
    img.onerror = function () {
      setUserMsg("Skin untuk " + name + " tidak dapat dimuatkan. Nama itu mungkin tidak wujud.");
    };
    img.src = "https://minotar.net/skin/" + encodeURIComponent(name) + ".png";
  }

  function downloadPNG() {
    if (!skinImage) return;
    var a = document.createElement("a");
    a.href = skinImage.toDataURL("image/png");
    a.download = "skin-placemods-" + skinSize + ".png";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setStatus("Skin PNG " + skinSize + "\u00d7" + skinSize + " dieksport.");
  }

  /* ---------- init ---------- */

  function initStudio() {
    if (initialized) return;
    initViewer();

    if (swatchesEl) {
      ["#a5d395", "#3f6837", "#f0c36a", "#d22c40", "#35dbcb", "#eef6ee", "#1b1b1b", "#7a4a2b", "#8c1d33", "#4a6fa5"].forEach(function (col) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "create-swatch";
        b.style.background = col;
        b.setAttribute("aria-label", "Warna " + col);
        b.addEventListener("click", function () {
          if (colorInput) colorInput.value = col;
          setTool("pencil");
        });
        swatchesEl.appendChild(b);
      });
    }

    $$("[data-tool]").forEach(function (b) {
      b.addEventListener("click", function () { setTool(b.getAttribute("data-tool")); });
    });

    $$("[data-size]").forEach(function (b) {
      b.addEventListener("click", function () {
        brush = parseInt(b.getAttribute("data-size"), 10) || 1;
        $$("[data-size]").forEach(function (x) {
          var on = x === b;
          x.classList.toggle("is-on", on);
          x.setAttribute("aria-pressed", String(on));
        });
      });
    });

    if (zoomInBtn) zoomInBtn.addEventListener("click", function () { setZoom(zoom + 1); });
    if (zoomOutBtn) zoomOutBtn.addEventListener("click", function () { setZoom(zoom - 1); });

    if (sizeBadge) sizeBadge.addEventListener("click", function () {
      var next = skinSize === 64 ? 128 : 64;
      var c = makeCanvas(next, next);
      var ctx = c.getContext("2d");
      ctx.imageSmoothingEnabled = false;
      if (skinImage) ctx.drawImage(skinImage, 0, 0, next, next);
      skinSize = next;
      skinImage = c;
      undoStack.length = 0;
      redoStack.length = 0;
      syncEditor();
      pushViewer();
      setStatus("Saiz editor ditukar ke " + next + "\u00d7" + next + ".");
    });

    $$("[data-model]").forEach(function (b) {
      b.addEventListener("click", function () {
        modelType = b.getAttribute("data-model");
        $$("[data-model]").forEach(function (x) {
          var on = x === b;
          x.classList.toggle("is-on", on);
          x.setAttribute("aria-pressed", String(on));
        });
        pushViewer();
      });
    });

    if (toggleOuter) toggleOuter.addEventListener("click", function () {
      outerOn = !outerOn;
      this.classList.toggle("is-on", outerOn);
      this.setAttribute("aria-pressed", String(outerOn));
      if (viewer && viewer.playerObject && viewer.playerObject.skin) {
        viewer.playerObject.skin.setOuterLayerVisible(outerOn);
      }
    });

    if (toggleRotate) toggleRotate.addEventListener("click", function () {
      rotateOn = !rotateOn;
      this.classList.toggle("is-on", rotateOn);
      this.setAttribute("aria-pressed", String(rotateOn));
      if (viewer) viewer.autoRotate = rotateOn;
    });

    $$("[data-anim]").forEach(function (b) {
      b.addEventListener("click", function () {
        $$("[data-anim]").forEach(function (x) {
          var on = x === b;
          x.classList.toggle("is-on", on);
          x.setAttribute("aria-pressed", String(on));
        });
        applyAnim(b.getAttribute("data-anim"));
      });
    });

    if (resetBtn) resetBtn.addEventListener("click", function () {
      if (!viewer) return;
      viewer.autoRotate = rotateOn;
      viewer.camera.position.set(0, 0, 60);
      viewer.camera.lookAt(0, 0, 0);
      viewer.zoom = 0.92;
    });

    if (loadUserBtn) loadUserBtn.addEventListener("click", loadSkinByUser);
    if (userInput) userInput.addEventListener("keydown", function (e) {
      if (e.key === "Enter") { e.preventDefault(); loadSkinByUser(); }
    });

    if (fileInput) fileInput.addEventListener("change", function (e) {
      var f = e.target.files && e.target.files[0];
      if (!f) return;
      var img = new Image();
      img.onload = function () {
        var w = img.naturalWidth || img.width;
        if (w === 128) skinSize = 128;
        else if (w === 64) skinSize = 64;
        setSkinFromImage(img);
        setUserMsg("Fail " + f.name + " dimuatkan (" + w + "px).");
      };
      img.onerror = function () { setUserMsg("Fail itu bukan PNG yang sah."); };
      img.src = URL.createObjectURL(f);
    });

    if (steveBtn) steveBtn.addEventListener("click", function () {
      loadSteve().then(function () { setUserMsg("Skin Steve asal dimuatkan."); });
    });

    if (exportBtn) exportBtn.addEventListener("click", downloadPNG);

    if (undoBtn) undoBtn.addEventListener("click", function () {
      if (!undoStack.length || !skinImage) return;
      redoStack.push(snapshot());
      var prev = undoStack.pop();
      var ctx = skinImage.getContext("2d");
      ctx.clearRect(0, 0, skinSize, skinSize);
      ctx.drawImage(prev, 0, 0);
      syncEditor();
      pushViewer();
    });

    if (redoBtn) redoBtn.addEventListener("click", function () {
      if (!redoStack.length || !skinImage) return;
      undoStack.push(snapshot());
      var next = redoStack.pop();
      var ctx = skinImage.getContext("2d");
      ctx.clearRect(0, 0, skinSize, skinSize);
      ctx.drawImage(next, 0, 0);
      syncEditor();
      pushViewer();
    });

    if (editorCanvas) {
      editorCanvas.addEventListener("pointerdown", function (ev) {
        if (!skinImage) return;
        ev.preventDefault();
        drawing = true;
        editorCanvas.setPointerCapture(ev.pointerId);
        pushUndo();
        lastPaint = null;
        paintAt(pixelAt(ev));
      });
      editorCanvas.addEventListener("pointermove", function (ev) {
        if (!drawing) return;
        var p = pixelAt(ev);
        if (!p) return;
        if (lastPaint && lastPaint.x === p.x && lastPaint.y === p.y) return;
        lastPaint = p;
        paintAt(p);
      });
      var endDraw = function () { drawing = false; lastPaint = null; };
      editorCanvas.addEventListener("pointerup", endDraw);
      editorCanvas.addEventListener("pointercancel", endDraw);
    }

    if (orientationBtn) orientationBtn.addEventListener("click", function () {
      lockLandscape();
      setStatus("Mod landscape diminta.");
    });

    loadSteve().then(function () {
      applyAnim("stand");
      setStatus("Skin Steve asal dimuatkan. Editor sedia.");
    });
  }

  function lockLandscape() {
    if (!screen.orientation || !screen.orientation.lock) return;
    try {
      var p = screen.orientation.lock("landscape");
      if (p && p.then) {
        p.then(function () { orientationLocked = true; }).catch(function () { orientationLocked = false; });
      } else {
        orientationLocked = true;
      }
    } catch (e) {
      orientationLocked = false;
    }
  }

  function unlockLandscape() {
    if (orientationLocked && screen.orientation && screen.orientation.unlock) {
      try { screen.orientation.unlock(); } catch (e) {}
      orientationLocked = false;
    }
  }

  function show() {
    initStudio();
    lockLandscape();
    resizeViewer();
  }

  function hide() {
    unlockLandscape();
  }

  window.PM2Create = { show: show, hide: hide };
})();

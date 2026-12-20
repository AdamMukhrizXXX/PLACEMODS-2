(function () {
  "use strict";

  function T(s) { return window.PM2I18N ? window.PM2I18N.t(s) : s; }
  function TF(s, vars) { return window.PM2I18N ? window.PM2I18N.tf(s, vars) : s; }

  var section = document.getElementById("create");
  if (!section) return;

  var canvas = document.getElementById("createCanvas");
  var fallback = document.getElementById("createPreviewFallback");
  var statusEl = document.getElementById("createStatus");
  var fileInput = document.getElementById("createFile");
  var fileChip = document.getElementById("createFileChip");
  var fileNameEl = document.getElementById("createFileName");
  var fileRemoveBtn = document.getElementById("createFileRemove");
  var nameInput = document.getElementById("createName");
  var exportType = document.getElementById("createExportType");
  var newBtn = document.getElementById("createNewBtn");
  var importBtn = document.getElementById("createImportBtn");
  var exportBtn = document.getElementById("createExportBtn");
  var orientationBtn = document.getElementById("createOrientationBtn");

  var viewer = null;
  var initialized = false;
  var orientationLocked = false;
  var currentSkin = null;
  var currentName = "Cosmetic";

  function setStatus(msg) {
    if (statusEl) statusEl.textContent = msg || "";
  }

  function hsl(h, s, l) {
    return "hsl(" + h + ", " + s + "%, " + l + "%)";
  }

  function paint(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }

  function makeDefaultSkin(seed) {
    var c = document.createElement("canvas");
    c.width = 64;
    c.height = 64;
    var ctx = c.getContext("2d");
    ctx.clearRect(0, 0, 64, 64);

    var h = Math.floor((seed || Date.now()) % 360);
    var skin = hsl(h, 45, 65);
    var skinDark = hsl(h, 40, 50);
    var skinLight = hsl(h, 50, 75);
    var hair = hsl((h + 180) % 360, 35, 25);
    var hairLight = hsl((h + 180) % 360, 35, 35);
    var shirt = hsl((h + 90) % 360, 45, 45);
    var shirtDark = hsl((h + 90) % 360, 40, 32);
    var shirtLight = hsl((h + 90) % 360, 50, 58);
    var pants = hsl((h + 270) % 360, 35, 35);
    var pantsDark = hsl((h + 270) % 360, 30, 25);
    var pantsLight = hsl((h + 270) % 360, 40, 45);

    paint(ctx, 8, 8, 8, 8, skin);
    paint(ctx, 0, 8, 8, 8, skinDark);
    paint(ctx, 16, 8, 8, 8, skinDark);
    paint(ctx, 24, 8, 8, 8, hair);
    paint(ctx, 8, 0, 8, 8, hairLight);
    paint(ctx, 16, 0, 8, 8, hair);

    ctx.fillStyle = "#1b1b1b";
    ctx.fillRect(10, 11, 1, 1);
    ctx.fillRect(13, 11, 1, 1);
    ctx.fillStyle = skinDark;
    ctx.fillRect(11, 12, 2, 1);
    ctx.fillStyle = "#7a4a2b";
    ctx.fillRect(10, 14, 4, 1);

    paint(ctx, 20, 20, 8, 12, shirt);
    paint(ctx, 16, 20, 4, 12, shirtDark);
    paint(ctx, 28, 20, 4, 12, shirtDark);
    paint(ctx, 32, 20, 8, 12, shirtDark);
    paint(ctx, 20, 16, 8, 4, shirtLight);
    paint(ctx, 28, 16, 8, 4, shirtDark);

    paint(ctx, 44, 20, 4, 12, skin);
    paint(ctx, 40, 20, 4, 12, skinDark);
    paint(ctx, 48, 20, 4, 12, skinDark);
    paint(ctx, 52, 20, 4, 12, skinDark);
    paint(ctx, 44, 16, 4, 4, skinLight);
    paint(ctx, 48, 16, 4, 4, skinDark);

    paint(ctx, 4, 20, 4, 12, pants);
    paint(ctx, 0, 20, 4, 12, pantsDark);
    paint(ctx, 8, 20, 4, 12, pantsDark);
    paint(ctx, 12, 20, 4, 12, pantsDark);
    paint(ctx, 4, 16, 4, 4, pantsLight);
    paint(ctx, 8, 16, 4, 4, pantsDark);

    paint(ctx, 20, 52, 4, 12, pants);
    paint(ctx, 16, 52, 4, 12, pantsDark);
    paint(ctx, 24, 52, 4, 12, pantsDark);
    paint(ctx, 28, 52, 4, 12, pantsDark);
    paint(ctx, 20, 48, 4, 4, pantsLight);
    paint(ctx, 24, 48, 4, 4, pantsDark);

    paint(ctx, 36, 52, 4, 12, skin);
    paint(ctx, 32, 52, 4, 12, skinDark);
    paint(ctx, 40, 52, 4, 12, skinDark);
    paint(ctx, 44, 52, 4, 12, skinDark);
    paint(ctx, 36, 48, 4, 4, skinLight);
    paint(ctx, 40, 48, 4, 4, skinDark);

    return c.toDataURL("image/png");
  }

  function themeColor() {
    return document.documentElement.getAttribute("data-theme") === "dark" ? 0x10140f : 0xe9efe5;
  }

  function resizeViewer() {
    if (!viewer || !canvas || !canvas.parentElement) return;
    var rect = canvas.parentElement.getBoundingClientRect();
    var w = Math.max(200, Math.floor(rect.width));
    var h = Math.max(280, Math.floor(rect.height));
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
        width: 320,
        height: 420,
        skin: currentSkin || makeDefaultSkin(Date.now()),
        background: themeColor()
      });
      viewer.autoRotate = true;
      viewer.zoom = 0.9;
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

  function saveSkin(dataURL) {
    try { localStorage.setItem("placemods-cosmetic-skin", dataURL); } catch (e) {}
  }

  function loadSavedSkin() {
    try { return localStorage.getItem("placemods-cosmetic-skin"); } catch (e) { return null; }
  }

  function loadSkin(dataURL, name) {
    currentSkin = dataURL;
    if (name) {
      currentName = name;
      if (nameInput) nameInput.value = name;
    }
    if (!initViewer()) return;
    try {
      viewer.loadSkin(dataURL);
      saveSkin(dataURL);
      setStatus(T("Skin dimuatkan."));
    } catch (e) {
      setStatus(T("Gagal memuatkan skin."));
    }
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

  function dataURLToUint8Array(dataURL) {
    var parts = String(dataURL).split(",");
    var binary = atob(parts[1] || "");
    var bytes = new Uint8Array(binary.length);
    for (var i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
  }

  function downloadBlob(blob, filename) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function downloadDataURL(dataURL, filename) {
    var a = document.createElement("a");
    a.href = dataURL;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  function baseName() {
    return (currentName || "cosmetic").replace(/[^a-z0-9_-]+/gi, "-").toLowerCase() || "cosmetic";
  }

  function exportCurrent() {
    if (!currentSkin) {
      setStatus(T("Tiada skin untuk dieksport. Jana atau import skin dahulu."));
      return;
    }
    var type = exportType ? exportType.value : "zip";
    var name = baseName();

    if (type === "png") {
      downloadDataURL(currentSkin, name + ".png");
      setStatus(T("Skin PNG dieksport."));
      return;
    }

    if (type === "txt") {
      var txt = [
        "PLACEMODS Studio Create Cosmetic",
        "Name: " + currentName,
        "Exported: " + new Date().toISOString(),
        "Skin data:",
        currentSkin
      ].join("\n");
      downloadBlob(new Blob([txt], { type: "text/plain" }), name + ".txt");
      setStatus(T("Metadata TXT dieksport."));
      return;
    }

    if (!window.JSZip) {
      setStatus(T("JSZip tidak dimuatkan — eksport archive tidak tersedia."));
      return;
    }

    var zip = new JSZip();
    var bytes = dataURLToUint8Array(currentSkin);

    if (type === "zip") {
      zip.file("assets/minecraft/textures/entity/player/skin.png", bytes);
      zip.file("pack.mcmeta", JSON.stringify({ pack: { pack_format: 48, description: "PLACEMODS cosmetic texture pack" } }, null, 2));
      zip.file("assets/placemods/cosmetic/name.txt", currentName + "\n");
      zip.generateAsync({ type: "blob" }).then(function (blob) {
        downloadBlob(blob, name + "-texture-pack.zip");
        setStatus(T("Texture Pack ZIP dieksport."));
      });
      return;
    }

    zip.file("META-INF/MANIFEST.MF", "Manifest-Version: 1.0\r\nCreated-By: PLACEMODS Studio\r\n\r\n");
    zip.file("assets/placemods/cosmetic/skin.png", bytes);
    zip.file("assets/placemods/cosmetic/name.txt", currentName + "\n");
    zip.generateAsync({ type: "blob" }).then(function (blob) {
      downloadBlob(blob, name + ".jar");
      setStatus(T("Mod JAR dieksport."));
    });
  }

  function importArchive(file) {
    if (!window.JSZip) {
      setStatus(T("JSZip tidak dimuatkan — import archive tidak tersedia."));
      return;
    }
    setStatus(T("Membaca archive..."));
    JSZip.loadAsync(file).then(function (zip) {
      var candidates = [];
      zip.forEach(function (relativePath, entry) {
        if (entry.dir) return;
        var p = relativePath.toLowerCase();
        if (/\.png$/.test(p) && /skin|player|entity/.test(p)) candidates.push(relativePath);
      });

      var priority = [
        "assets/minecraft/textures/entity/player/skin.png",
        "assets/minecraft/textures/entity/skin.png",
        "assets/minecraft/textures/entity/player/slim/skin.png"
      ];
      var chosen = null;
      for (var i = 0; i < priority.length; i++) {
        if (zip.file(priority[i])) { chosen = priority[i]; break; }
      }
      if (!chosen && candidates.length) chosen = candidates[0];
      if (!chosen) throw new Error("no-skin");

      return zip.file(chosen).async("base64").then(function (b64) {
        loadSkin("data:image/png;base64," + b64, file.name.replace(/\.(jar|zip)$/i, ""));
        setStatus(TF("Skin diekstrak dari {name}.", { name: chosen }));
      });
    }).catch(function (err) {
      setStatus(err && err.message === "no-skin" ? T("Tiada fail skin PNG dijumpai dalam archive.") : T("Gagal membaca archive."));
    });
  }

  function show() {
    initViewer();
    lockLandscape();
    resizeViewer();
  }

  function hide() {
    unlockLandscape();
  }

  if (newBtn) newBtn.addEventListener("click", function () {
    var skin = makeDefaultSkin(Date.now() + Math.random() * 100000);
    var name = "Cosmetic " + (Math.floor(Math.random() * 900) + 100);
    loadSkin(skin, name);
    setStatus(T("Cosmetic baharu dijana."));
  });

  if (importBtn) importBtn.addEventListener("click", function () { if (fileInput) fileInput.click(); });
  if (exportBtn) exportBtn.addEventListener("click", exportCurrent);
  if (orientationBtn) orientationBtn.addEventListener("click", function () {
    lockLandscape();
    setStatus(T("Mod landscape diminta."));
  });

  if (nameInput) nameInput.addEventListener("input", function () {
    currentName = nameInput.value.trim() || "Cosmetic";
  });

  if (fileRemoveBtn) fileRemoveBtn.addEventListener("click", function () {
    if (fileInput) fileInput.value = "";
    if (fileChip) fileChip.hidden = true;
  });

  if (fileInput) fileInput.addEventListener("change", function () {
    var file = fileInput.files && fileInput.files[0];
    if (!file) return;
    var name = file.name.toLowerCase();
    if (!/\.(jar|zip|txt|png)$/.test(name)) {
      setStatus(T("Format tidak disokong. Guna .jar, .zip, .txt atau .png."));
      fileInput.value = "";
      return;
    }
    if (fileNameEl) fileNameEl.textContent = file.name + " (" + Math.round(file.size / 1024) + " KB)";
    if (fileChip) fileChip.hidden = false;

    if (/\.png$/.test(name)) {
      var pngReader = new FileReader();
      pngReader.onload = function () {
        loadSkin(String(pngReader.result || ""), file.name.replace(/\.png$/i, ""));
        setStatus(T("Skin PNG diimport."));
      };
      pngReader.onerror = function () { setStatus(T("Gagal membaca fail PNG.")); };
      pngReader.readAsDataURL(file);
      return;
    }

    if (/\.txt$/.test(name)) {
      var txtReader = new FileReader();
      txtReader.onload = function () {
        var text = String(txtReader.result || "");
        var match = text.match(/data:image\/png;base64,[A-Za-z0-9+/=]+/);
        if (match) {
          loadSkin(match[0], file.name.replace(/\.txt$/i, ""));
          setStatus(T("Skin dijumpai dalam fail TXT."));
        } else {
          setStatus(T("Fail TXT dibaca — tiada data skin dijumpai."));
        }
      };
      txtReader.onerror = function () { setStatus(T("Gagal membaca fail TXT.")); };
      txtReader.readAsText(file);
      return;
    }

    importArchive(file);
  });

  var saved = loadSavedSkin();
  if (saved) currentSkin = saved;
  if (nameInput) nameInput.value = currentName;

  window.PM2Create = { show: show, hide: hide };
})();

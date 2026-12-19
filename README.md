# PLACEMODS-2

Tempat mod untuk launcher Minecraft: Zalith Launcher 1/2, Zalith Launcher 2 Plus, Cryogenic Launcher, Nux Launcher 2, dan launcher PC (akan datang).

Link laman: https://adammukhrizxxx.github.io/PLACEMODS-2/

## Ciri

- **Senarai launcher** dengan pautan muat turun rasmi (GitHub releases / laman rasmi):
  - [Zalith Launcher 2](https://github.com/ZalithLauncher/ZalithLauncher2)
  - [Zalith Launcher 2 Plus](https://github.com/Star1xr/ZalithLauncher2Plus)
  - [Cryogenic Launcher](https://github.com/RussoViller/Cryogenic-Launcher)
  - **Nux Launcher 2**: status *Coming Soon* (nota owner ~Israa)
  - [Zalith Launcher 1](https://github.com/ZalithLauncher/ZalithLauncher) (arkib)
  - [Zeryth Launcher](https://github.com/ZerythLauncher/Zeryth-Launcher), [ZL2 Offline](https://github.com/maulana-id/ZalithLauncher2_Offline), [FuryMC Launcher](https://github.com/FuryMCLauncher/FuryMCLauncher)
  - Launcher PC: coming soon
- **Muat turun terus launcher**: butang Muat Turun mengambil APK terkini secara langsung dari GitHub Releases (versi dipaparkan pada butang); Nux Launcher kekal ke laman rasminya
- **Halaman utama gaya Modrinth**: carian besar, baris **Mod Terhangat** mendatar (data langsung, boleh tatal dengan butang anak panah)
- **Muat turun terus mod**: butang Muat Turun pada setiap hasil mengambil fail terkini terus dari CDN Modrinth; butang **Versi** membuka senarai semua versi mod dengan muat turun terus setiap satu
- **Carian mod gaya UI Modrinth**: tab jenis (Mod / Modpack / Resource Pack / Shader), susun (relevan, muat turun, ikutan, terbaharu, dikemas kini), paparan 6 hingga 100 hasil dan paginasi penuh
- **Panel penapis dalam pop-up M3** dengan data langsung dari API Modrinth (real-time, automatik): cip jenis versi **Release / Beta / Snapshot / Alpha**, versi Minecraft 1.0 hingga terkini (boleh dicari), loader (Fabric hingga Rift), kategori (Adventure hingga World Generation), persekitaran (pelanggan/pelayan) dan lesen
- **Splash loading Material You dengan langkah**: menyemak sambungan peranti, auto-detect sambungan internet (uji sebenar ke API Modrinth), menyiapkan antara muka
- **Tema Material You (Material Design 3 Expressive)**: palet tonal hijau, mod gelap/terang, ikon Material Symbols Rounded, font Fredoka + Roboto Flex, elevation berperingkat dan gerakan spring yang hidup
- **Sidebar menu** berinspirasikan corak animasi ReactBits (item masuk berperingkat, drawer gelongsor dengan scrim)
- **Sistem loading**: splash screen, skeleton shimmer semasa carian, keadaan kosong dan ralat dengan butang cuba lagi
- **Sistem bahasa**: Bahasa Melayu, Indonesia dan English melalui pemilih bahasa pada bar atas; pilihan disimpan dalam pelayar dan kandungan dinamik dirender semula apabila bahasa bertukar
- **Sistem notifikasi owner**: butang Owner dalam sidebar membuka gerbang PIN dan Panel Owner; owner (~Israa) boleh menandakan Nux Launcher 2 telah dikeluarkan supaya label Coming Soon hilang automatik dan kad kembali normal, dengan toast pengesahan. Keadaan disimpan dalam pelayar, dan atribut `data-nux-released="true"` pada `index.html` menjadikan kad normal untuk semua pelawat

## Struktur

```
index.html          halaman utama (satu fail, 5 seksyen)
assets/css/style.css  tema Material You
assets/js/app.js      navigasi, tema, carian Modrinth
assets/js/i18n.js     sistem bahasa (ms/id/en) dan penterjemahan
```

## Jalankan tempatan

```bash
python3 -m http.server 8080
```

Buka http://localhost:8080

## Deploy

Laman statik, dihoskan melalui GitHub Pages pada branch `main`.

## Kredit

- Data mod: [Modrinth API](https://docs.modrinth.com/)
- Inspirasikan animasi menu: [ReactBits](https://reactbits.dev)
- Ikon launcher: diambil dari repo rasmi setiap launcher (`assets/img/`), kecuali logo Nux Launcher 2 yang dibekalkan pemilik laman
- Semua launcher dan mod adalah hak milik pembangun masing-masing. Projek ini tidak berafiliasi dengan Mojang Studios.

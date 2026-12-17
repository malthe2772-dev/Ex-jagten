// =============================================================
//  VERDENEN: 3x3 områder (et pr. findested), forhåndstegnet
// =============================================================
(function () {
  const ZW = 17, ZH = 15;        // områdets størrelse i felter
  const MW = ZW * 3, MH = ZH * 3; // hele kortet
  const T = 32;                   // pixels pr. felt i forhåndstegningen

  // felttyper
  const G = 0, TALL = 1, TREE = 2, PATH = 3, WATER = 4, SAND = 5, SOLID = 6, PLAZA = 7, FLOWER = 8, DANCE = 9, DARKG = 10, PINKG = 11, ASPH = 12;
  const SOLIDS = new Set([TREE, WATER, SOLID]);

  const tiles = [];
  for (let y = 0; y < MH; y++) tiles.push(new Array(MW).fill(G));
  const objects = []; // tegnes ovenpå
  const cellLoc = (gx, gy) => EXJ.LOCATIONS.find((l) => l.gx === gx && l.gy === gy) || null;
  const zoneOf = (tx, ty) => cellLoc(Math.floor(tx / ZW), Math.floor(ty / ZH));

  function rng(seed) {
    let s = seed >>> 0;
    return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
  }
  const R = rng(20262027);

  const setT = (x, y, v) => { if (x >= 0 && y >= 0 && x < MW && y < MH) tiles[y][x] = v; };
  const fill = (x, y, w, h, v) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) setT(x + i, y + j, v); };

  // ---------- byg områderne ----------
  for (let zy = 0; zy < 3; zy++)
    for (let zx = 0; zx < 3; zx++) {
      const L0 = cellLoc(zx, zy);
      const ox = zx * ZW, oy = zy * ZH;
      const L = (lx, ly, v) => setT(ox + lx, oy + ly, v);
      const LF = (lx, ly, w, h, v) => fill(ox + lx, oy + ly, w, h, v);
      const obj = (type, lx, ly, w, h, extra) => {
        objects.push(Object.assign({ type, x: ox + lx, y: oy + ly, w, h }, extra || {}));
        LF(lx, ly, w, h, SOLID);
      };
      const deco = (type, lx, ly, w, h, extra) => objects.push(Object.assign({ type, x: ox + lx, y: oy + ly, w, h }, extra || {}));

      // tomme felter i gitteret: sø eller tæt skov
      if (!L0) {
        LF(0, 0, ZW, ZH, TREE);
        if (zy === 0) LF(2, 2, ZW - 4, ZH - 4, WATER);
        continue;
      }
      const loc = L0.id;

      // grund
      const ground = loc === "app" ? DARKG : loc === "insta" ? PINKG : loc === "bar" || loc === "dans" ? ASPH : G;
      LF(0, 0, ZW, ZH, ground);
      // kant af træer
      for (let i = 0; i < ZW; i++) { L(i, 0, TREE); L(i, ZH - 1, TREE); }
      for (let j = 0; j < ZH; j++) { L(0, j, TREE); L(ZW - 1, j, TREE); }
      // åbninger + veje (kun mod naboområder)
      const hasUp = !!cellLoc(zx, zy - 1), hasDown = !!cellLoc(zx, zy + 1), hasLeft = !!cellLoc(zx - 1, zy), hasRight = !!cellLoc(zx + 1, zy);
      const road = loc === "bar" || loc === "dans" || loc === "aarhus" ? PLAZA : PATH;
      LF(6, 6, 5, 3, road);
      LF(7, 5, 3, 5, road);
      if (hasUp) LF(7, 0, 3, 7, road);
      if (hasDown) LF(7, 7, 3, ZH - 7, road);
      if (hasLeft) LF(0, 6, 9, 3, road);
      if (hasRight) LF(8, 6, ZW - 8, 3, road);

      // højt græs (to felter nederst)
      LF(2, 10, 5, 4, TALL);
      LF(10, 10, 5, 4, TALL);

      // særpræg pr. område
      switch (loc) {
        case "festival":
          obj("tent", 1, 2, 3, 2, { color: "#ff4d6d" });
          obj("tent", 4, 3, 2, 2, { color: "#ffd60a" });
          obj("stage", 10, 1, 6, 3);
          deco("label", 10, 4, 6, 1, { text: "MAIN STAGE", color: "#ffd60a" });
          break;
        case "bar":
          obj("building", 1, 1, 6, 4, { wall: "#4a2c2a", roof: "#2b1a19", sign: "BAR", signColor: "#ff4dc4", lights: true });
          obj("table", 11, 2, 1, 1); obj("table", 14, 2, 1, 1); obj("table", 12, 4, 1, 1);
          deco("label", 10, 1, 6, 1, { text: "EAST END", color: "#ff4dc4" });
          break;
        case "dans":
          obj("building", 1, 1, 6, 4, { wall: "#3c096c", roof: "#240046", sign: "CLUB", signColor: "#06d6a0", lights: true });
          LF(10, 1, 6, 4, DANCE);
          deco("disco", 12, 1, 1, 1);
          deco("disco", 14, 3, 1, 1);
          obj("speaker", 9, 1, 1, 2); obj("speaker", 9, 3, 1, 2);
          break;
        case "skole":
          obj("building", 1, 1, 6, 4, { wall: "#b5523b", roof: "#6b2e23", sign: "SKOLE", signColor: "#ffffff" });
          obj("swings", 10, 2, 3, 2);
          obj("goal", 14, 2, 2, 1);
          obj("flag", 13, 1, 1, 1);
          LF(10, 4, 3, 1, SAND);
          break;
        case "aarhus":
          obj("building", 1, 2, 6, 3, { wall: "#c1440e", roof: "#7a2a08", sign: "AARHUS", signColor: "#ffffff", rainbow: true });
          LF(10, 1, 6, 3, WATER);
          deco("boat", 11, 1, 2, 1);
          deco("label", 10, 4, 6, 1, { text: "HAVNEN", color: "#ffffff" });
          break;
        case "insta":
          obj("camera", 2, 1, 3, 3);
          obj("ringlight", 10, 1, 1, 2); obj("ringlight", 15, 1, 1, 2);
          obj("selfiewall", 11, 1, 4, 2);
          deco("label", 1, 4, 6, 1, { text: "#NOFILTER", color: "#ff4d8d" });
          deco("flowers", 11, 3, 4, 1);
          LF(11, 3, 4, 1, FLOWER);
          break;
        case "app":
          obj("phone", 2, 1, 3, 4);
          for (const [x, y] of [[11, 2], [14, 1], [13, 4], [1, 9], [15, 9], [10, 5]]) L(x, y, TREE);
          deco("hearts", 10, 1, 6, 4);
          break;
      }
    }

  // ---------- tegn kortet ----------
  const canvas = document.createElement("canvas");
  canvas.width = MW * T;
  canvas.height = MH * T;
  const ctx = canvas.getContext("2d");
  const P = 2; // "pixel" størrelse i forhåndstegningen
  const px = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };

  function drawGrass(x0, y0, base, blade) {
    px(x0, y0, T, T, base);
    for (let i = 0; i < 4; i++) {
      const bx = x0 + Math.floor(R() * (T / P - 2)) * P, by = y0 + Math.floor(R() * (T / P - 2)) * P;
      px(bx, by, P, P * 2, blade);
    }
  }
  function drawTile(t, x, y) {
    const x0 = x * T, y0 = y * T;
    switch (t) {
      case G: drawGrass(x0, y0, "#62c552", "#4ea93f"); break;
      case DARKG: drawGrass(x0, y0, "#3f8f4a", "#337a3d"); break;
      case PINKG: drawGrass(x0, y0, "#f7b2d0", "#ef8fbb"); break;
      case ASPH:
        px(x0, y0, T, T, "#4a4e69");
        if (R() < 0.3) px(x0 + 6 + Math.floor(R() * 10) * 2, y0 + 6 + Math.floor(R() * 10) * 2, 2, 2, "#5c6180");
        break;
      case FLOWER:
        drawGrass(x0, y0, "#62c552", "#4ea93f");
        for (let i = 0; i < 3; i++) {
          const fx = x0 + 4 + Math.floor(R() * 12) * 2, fy = y0 + 4 + Math.floor(R() * 12) * 2;
          px(fx, fy, 4, 4, ["#ff8fab", "#ffd60a", "#ffffff"][i]); px(fx + 1, fy + 1, 2, 2, "#ff9f1c");
        }
        break;
      case TALL: {
        px(x0, y0, T, T, "#3d9a3a");
        for (let i = 0; i < 4; i++)
          for (let j = 0; j < 2; j++) {
            const bx = x0 + i * 8 + (j ? 4 : 0), by = y0 + j * 16;
            px(bx + 2, by + 4, 2, 10, "#2c7a2e"); px(bx, by + 8, 2, 6, "#2c7a2e"); px(bx + 4, by + 6, 2, 8, "#2c7a2e");
            px(bx + 2, by + 4, 2, 2, "#7ddc5e");
          }
        break;
      }
      case TREE: {
        const zone = zoneOf(x, y);
        const g = zone && zone.id === "app" ? "#3f8f4a" : zone && zone.id === "insta" ? "#f7b2d0" : zone && (zone.id === "bar" || zone.id === "dans") ? "#4a4e69" : "#62c552";
        px(x0, y0, T, T, g);
        px(x0 + 13, y0 + 20, 6, 10, "#6b4423");
        px(x0 + 4, y0 + 4, 24, 18, "#2d7a2d");
        px(x0 + 2, y0 + 8, 28, 10, "#2d7a2d");
        px(x0 + 8, y0 + 2, 16, 4, "#2d7a2d");
        px(x0 + 8, y0 + 6, 8, 6, "#46a046");
        px(x0 + 6, y0 + 18, 20, 4, "#1f5e22");
        break;
      }
      case PATH:
        px(x0, y0, T, T, "#e3c58a");
        if (R() < 0.5) px(x0 + 6 + Math.floor(R() * 10) * 2, y0 + 6 + Math.floor(R() * 10) * 2, 4, 2, "#c9a96a");
        break;
      case PLAZA:
        px(x0, y0, T, T, "#cfc8bf");
        px(x0, y0, T, 2, "#b5ada3"); px(x0, y0, 2, T, "#b5ada3");
        px(x0 + 16, y0 + 16, 16, 2, "#b5ada3"); px(x0 + 16, y0 + 16, 2, 16, "#b5ada3");
        break;
      case WATER:
        px(x0, y0, T, T, "#3a9df0");
        px(x0 + 4 + (y % 2) * 8, y0 + 10, 10, 2, "#8fd0ff");
        px(x0 + 16 - (y % 2) * 6, y0 + 22, 10, 2, "#8fd0ff");
        break;
      case SAND:
        px(x0, y0, T, T, "#f2d98d");
        for (let i = 0; i < 3; i++) px(x0 + Math.floor(R() * 15) * 2, y0 + Math.floor(R() * 15) * 2, 2, 2, "#e0c06a");
        break;
      case DANCE: {
        const cols = ["#ff006e", "#3a86ff", "#ffd60a", "#8338ec", "#06d6a0"];
        px(x0, y0, T, T, cols[(x + y * 2) % cols.length]);
        px(x0 + 2, y0 + 2, T - 4, T - 4, EXJ.shade(cols[(x + y * 2) % cols.length], 0.25));
        break;
      }
      case SOLID: {
        const zone = zoneOf(x, y);
        px(x0, y0, T, T, !zone ? "#62c552" : zone.id === "insta" ? "#f7b2d0" : zone.id === "bar" || zone.id === "dans" ? "#4a4e69" : zone.id === "app" ? "#3f8f4a" : "#62c552");
        break;
      }
    }
  }
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) drawTile(tiles[y][x], x, y);

  function text(str, cx, cy, size, color, stroke) {
    ctx.font = `900 ${size}px "Courier New", monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    if (stroke) { ctx.lineWidth = 4; ctx.strokeStyle = stroke; ctx.strokeText(str, cx, cy); }
    ctx.fillStyle = color;
    ctx.fillText(str, cx, cy);
  }

  for (const o of objects) {
    const x0 = o.x * T, y0 = o.y * T, w = o.w * T, h = o.h * T;
    switch (o.type) {
      case "building": {
        px(x0 + 4, y0 + h * 0.3, w - 8, h * 0.7, o.wall);
        px(x0, y0 + 4, w, h * 0.32, o.roof);
        px(x0 + 4, y0, w - 8, 8, EXJ.shade(o.roof, 0.2));
        // vinduer
        const wy = y0 + h * 0.45;
        for (let i = 0; i < o.w - 1; i++) {
          if (i === Math.floor((o.w - 1) / 2)) continue;
          px(x0 + 14 + i * T, wy, 18, 18, o.office ? "#bde0fe" : "#ffe8a3");
          px(x0 + 14 + i * T, wy, 18, 3, "#333");
        }
        // dør
        px(x0 + w / 2 - 12, y0 + h - 34, 24, 34, "#3b2414");
        px(x0 + w / 2 + 6, y0 + h - 18, 3, 3, "#ffd60a");
        // skilt
        px(x0 + w / 2 - o.sign.length * 9 - 8, y0 + 10, o.sign.length * 18 + 16, 26, "#1b1b2f");
        text(o.sign, x0 + w / 2, y0 + 24, 22, o.signColor);
        if (o.rainbow) {
          const cols = ["#e63946", "#ff9f1c", "#ffd60a", "#06d6a0", "#3a86ff", "#7b2cbf"];
          cols.forEach((c, i) => { ctx.strokeStyle = c; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(x0 + w / 2, y0 + 2, w * 0.38 - i * 0, 12, 0, Math.PI, 0); ctx.globalAlpha = 1; ctx.stroke(); ctx.translate(0, 3); });
          ctx.setTransform(1, 0, 0, 1, 0, 0);
        }
        if (o.lights) for (let i = 0; i < o.w * 4; i++) px(x0 + 4 + i * 8, y0 + h * 0.32 + 2, 4, 4, ["#ff006e", "#ffd60a", "#06d6a0", "#3a86ff"][i % 4]);
        break;
      }
      case "tent": {
        ctx.fillStyle = o.color;
        ctx.beginPath(); ctx.moveTo(x0 + w / 2, y0 + 2); ctx.lineTo(x0 + w - 2, y0 + h - 2); ctx.lineTo(x0 + 2, y0 + h - 2); ctx.closePath(); ctx.fill();
        ctx.fillStyle = EXJ.shade(o.color, -0.3);
        ctx.beginPath(); ctx.moveTo(x0 + w / 2, y0 + h * 0.35); ctx.lineTo(x0 + w / 2 + 12, y0 + h - 2); ctx.lineTo(x0 + w / 2 - 12, y0 + h - 2); ctx.closePath(); ctx.fill();
        break;
      }
      case "stage":
        px(x0, y0 + h * 0.4, w, h * 0.6, "#2b2d42");
        px(x0, y0, w, 10, "#111");
        px(x0, y0, 8, h, "#111"); px(x0 + w - 8, y0, 8, h, "#111");
        for (let i = 0; i < 5; i++) px(x0 + 20 + i * 34, y0 + 10, 10, 10, ["#ff006e", "#ffd60a", "#06d6a0", "#3a86ff", "#ff006e"][i]);
        px(x0 + 14, y0 + h - 44, 20, 40, "#222"); px(x0 + w - 34, y0 + h - 44, 20, 40, "#222");
        px(x0 + 19, y0 + h - 36, 10, 10, "#555"); px(x0 + w - 29, y0 + h - 36, 10, 10, "#555");
        break;
      case "speaker":
        px(x0 + 4, y0 + 2, w - 8, h - 4, "#111");
        ctx.fillStyle = "#555"; ctx.beginPath(); ctx.arc(x0 + w / 2, y0 + h * 0.35, 7, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(x0 + w / 2, y0 + h * 0.7, 9, 0, Math.PI * 2); ctx.fill();
        break;
      case "swings":
        px(x0 + 4, y0 + 4, w - 8, 4, "#8b5a2b");
        px(x0 + 4, y0 + 4, 4, h - 6, "#8b5a2b"); px(x0 + w - 8, y0 + 4, 4, h - 6, "#8b5a2b");
        for (const sx of [x0 + 24, x0 + 60]) { px(sx, y0 + 8, 2, 28, "#999"); px(sx + 14, y0 + 8, 2, 28, "#999"); px(sx - 2, y0 + 36, 20, 5, "#e63946"); }
        break;
      case "goal":
        px(x0 + 2, y0 + 4, w - 4, 4, "#fff"); px(x0 + 2, y0 + 4, 4, h - 6, "#fff"); px(x0 + w - 6, y0 + 4, 4, h - 6, "#fff");
        ctx.strokeStyle = "rgba(255,255,255,.5)"; ctx.lineWidth = 1;
        for (let i = 8; i < w - 6; i += 6) { ctx.beginPath(); ctx.moveTo(x0 + i, y0 + 8); ctx.lineTo(x0 + i, y0 + h - 2); ctx.stroke(); }
        ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(x0 + w / 2, y0 + h + 6, 5, 0, Math.PI * 2); ctx.fill();
        break;
      case "flag":
        px(x0 + 6, y0 + 2, 3, h - 2, "#ddd");
        px(x0 + 9, y0 + 2, 18, 12, "#c8102e"); px(x0 + 9, y0 + 7, 18, 2, "#fff"); px(x0 + 14, y0 + 2, 2, 12, "#fff");
        break;
      case "boat":
        ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.moveTo(x0 + 4, y0 + 18); ctx.lineTo(x0 + w - 4, y0 + 18); ctx.lineTo(x0 + w - 12, y0 + 28); ctx.lineTo(x0 + 12, y0 + 28); ctx.closePath(); ctx.fill();
        px(x0 + w / 2 - 1, y0 - 6, 3, 24, "#6b4423");
        ctx.fillStyle = "#ffd60a"; ctx.beginPath(); ctx.moveTo(x0 + w / 2 + 2, y0 - 6); ctx.lineTo(x0 + w / 2 + 18, y0 + 14); ctx.lineTo(x0 + w / 2 + 2, y0 + 14); ctx.closePath(); ctx.fill();
        break;
      case "camera":
        px(x0 + 4, y0 + 14, w - 8, h - 20, "#2b2d42");
        px(x0 + 14, y0 + 6, 24, 10, "#2b2d42");
        ctx.fillStyle = "#c13584"; ctx.beginPath(); ctx.arc(x0 + w / 2, y0 + h / 2 + 6, 26, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#fd1d1d"; ctx.beginPath(); ctx.arc(x0 + w / 2, y0 + h / 2 + 6, 19, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#111"; ctx.beginPath(); ctx.arc(x0 + w / 2, y0 + h / 2 + 6, 12, 0, Math.PI * 2); ctx.fill();
        px(x0 + w / 2 - 6, y0 + h / 2, 4, 4, "#fff");
        px(x0 + w - 22, y0 + 20, 8, 6, "#ffd60a");
        break;
      case "ringlight":
        px(x0 + 15, y0 + 26, 3, h - 28, "#333");
        ctx.strokeStyle = "#fffbe6"; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(x0 + 16, y0 + 16, 11, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = "rgba(255,251,230,.35)"; ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(x0 + 16, y0 + 16, 13, 0, Math.PI * 2); ctx.stroke();
        break;
      case "selfiewall": {
        const gr = ctx.createLinearGradient(x0, y0, x0 + w, y0 + h);
        gr.addColorStop(0, "#feda75"); gr.addColorStop(0.35, "#fa7e1e"); gr.addColorStop(0.65, "#d62976"); gr.addColorStop(1, "#4f5bd5");
        ctx.fillStyle = gr; ctx.fillRect(x0, y0 + 2, w, h - 6);
        text("SELFIE", x0 + w / 2, y0 + 20, 18, "#fff", "#1b1b2f");
        ctx.fillStyle = "#fff"; ctx.font = "900 20px sans-serif"; ctx.textAlign = "center"; ctx.fillText("♥ ★ ♥", x0 + w / 2, y0 + 44);
        break;
      }
      case "label":
        text(o.text, x0 + w / 2, y0 + h / 2, 18, o.color, "#1b1b2f");
        break;
      case "umbrella":
        px(x0 + w / 2 - 2, y0 + 16, 4, h - 16, "#6b4423");
        ctx.fillStyle = "#ff4d6d"; ctx.beginPath(); ctx.arc(x0 + w / 2, y0 + 20, 28, Math.PI, 0); ctx.fill();
        ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(x0 + w / 2, y0 + 20, 28, Math.PI * 1.33, Math.PI * 1.66); ctx.lineTo(x0 + w / 2, y0 + 20); ctx.fill();
        break;
      case "towel":
        px(x0 + 4, y0 + 8, w - 8, h * T / T - 12 + 0, o.color);
        px(x0 + 4, y0 + 8, w - 8, 4, "#fff");
        break;
      case "palm":
        px(x0 + 13, y0 + 8, 6, 24, "#8b5a2b");
        ctx.fillStyle = "#2d9a3a";
        for (const a of [0, 1.2, 2.4, 3.6, 4.8]) {
          ctx.beginPath(); ctx.ellipse(x0 + 16 + Math.cos(a) * 9, y0 + 8 + Math.sin(a) * 5, 11, 4, a, 0, Math.PI * 2); ctx.fill();
        }
        px(x0 + 12, y0 + 8, 4, 4, "#6b4423"); px(x0 + 17, y0 + 9, 4, 4, "#6b4423");
        break;
      case "table":
        px(x0 + 4, y0 + 6, 24, 12, "#8b5a2b"); px(x0 + 14, y0 + 18, 4, 10, "#5a3a1a");
        px(x0 + 8, y0 + 2, 4, 6, "#ffd35a"); px(x0 + 20, y0 + 4, 4, 4, "#8e0e2b");
        break;
      case "fountain":
        ctx.fillStyle = "#9aa0a6"; ctx.beginPath(); ctx.ellipse(x0 + w / 2, y0 + h / 2 + 8, w / 2 - 2, h / 2 - 10, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#3a9df0"; ctx.beginPath(); ctx.ellipse(x0 + w / 2, y0 + h / 2 + 8, w / 2 - 10, h / 2 - 18, 0, 0, Math.PI * 2); ctx.fill();
        px(x0 + w / 2 - 6, y0 + 14, 12, h / 2, "#9aa0a6");
        px(x0 + w / 2 - 3, y0 + 4, 6, 12, "#8fd0ff");
        break;
      case "dumbbells":
        px(x0, y0 + 18, w, 6, "#555");
        for (let i = 0; i < 3; i++) { px(x0 + 6 + i * 32, y0 + 6, 6, 14, "#222"); px(x0 + 20 + i * 32, y0 + 6, 6, 14, "#222"); px(x0 + 12 + i * 32, y0 + 11, 8, 4, "#aaa"); }
        break;
      case "bench":
        px(x0 + 2, y0 + 10, w - 4, 8, "#8b5a2b"); px(x0 + 6, y0 + 18, 4, 10, "#5a3a1a"); px(x0 + w - 10, y0 + 18, 4, 10, "#5a3a1a");
        break;
      case "coffee":
        px(x0 + 6, y0 + 2, 20, 28, "#333"); px(x0 + 10, y0 + 6, 12, 6, "#7fd1ff"); px(x0 + 12, y0 + 18, 8, 8, "#fff");
        break;
      case "disco":
        ctx.fillStyle = "#ddd"; ctx.beginPath(); ctx.arc(x0 + 16, y0 + 16, 12, 0, Math.PI * 2); ctx.fill();
        for (let i = 0; i < 6; i++) px(x0 + 8 + (i % 3) * 6, y0 + 10 + Math.floor(i / 3) * 8, 4, 4, "#8fd0ff");
        break;
      case "phone":
        px(x0 + 8, y0 + 4, w - 16, h - 8, "#111");
        px(x0 + 14, y0 + 16, w - 28, h - 36, "#ff4d6d");
        ctx.fillStyle = "#fff"; ctx.font = "900 40px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText("♥", x0 + w / 2, y0 + h / 2 - 6);
        text("SWIPE", x0 + w / 2, y0 + h - 30, 16, "#fff");
        break;
      case "hearts":
        for (let i = 0; i < 7; i++) {
          const hx = x0 + R() * w, hy = y0 + R() * h;
          ctx.fillStyle = ["#ff4d6d", "#ff8fab"][i % 2]; ctx.font = "900 18px sans-serif"; ctx.fillText("♥", hx, hy);
        }
        break;
    }
  }

  // område-skilte ved hvert område
  for (const loc of EXJ.LOCATIONS) {
    const sx = (loc.gx * ZW + 10.5) * T, sy = (loc.gy * ZH + 9) * T;
    const sw = 5 * T;
    px(sx + 4, sy + 6, sw - 8, 22, "#7a4a2a");
    px(sx + sw / 2 - 2, sy + 28, 4, 4, "#5a3a1a");
    text(loc.sign, sx + sw / 2, sy + 17, 13, "#fff");
  }

  EXJ.World = {
    ZW, ZH, MW, MH, T, canvas, tiles,
    TALL,
    isSolid: (tx, ty) => tx < 0 || ty < 0 || tx >= MW || ty >= MH || SOLIDS.has(tiles[ty][tx]),
    isTall: (tx, ty) => tx >= 0 && ty >= 0 && tx < MW && ty < MH && tiles[ty][tx] === TALL,
    zoneAt: (tx, ty) => zoneOf(Math.max(0, Math.min(MW - 1, tx)), Math.max(0, Math.min(MH - 1, ty))),
    cell: { ZW, ZH },
    spawn: (() => { const l = EXJ.locById(EXJ.START_LOC); return { x: l.gx * ZW + 8.5, y: l.gy * ZH + 7.5 }; })(),
  };
})();

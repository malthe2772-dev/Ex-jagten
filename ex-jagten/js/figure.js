// =============================================================
//  FIGUR-TEGNER: pixel-figurer bygget ud fra editor-valg + type
// =============================================================
(function () {
  const W = 32, H = 40;
  const OUTLINE = "#1b1b2f";

  function shade(hex, amt) {
    let c = hex.replace("#", "");
    if (c.length === 3) c = c.split("").map((x) => x + x).join("");
    const n = parseInt(c, 16);
    let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    const f = (v) => Math.max(0, Math.min(255, Math.round(amt < 0 ? v * (1 + amt) : v + (255 - v) * amt)));
    return "#" + [f(r), f(g), f(b)].map((v) => v.toString(16).padStart(2, "0")).join("");
  }

  function rng(seedStr) {
    let h = 2166136261;
    for (let i = 0; i < seedStr.length; i++) {
      h ^= seedStr.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return () => {
      h += 0x6d2b79f5;
      let t = h;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function makeGrid() {
    const g = [];
    for (let y = 0; y < H; y++) g.push(new Array(W).fill(null));
    return g;
  }

  function build(fig, typeId, seed) {
    fig = Object.assign(EXJ.defaultFigure(), fig || {});
    const g = makeGrid();
    const post = makeGrid(); // partikler uden omrids
    const px = (x, y, c, grid = g) => {
      if (x >= 0 && x < W && y >= 0 && y < H) grid[y][x] = c;
    };
    const rect = (x, y, w, h, c, grid = g) => {
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) px(x + i, y + j, c, grid);
    };
    const R = rng(seed || JSON.stringify(fig) + typeId);

    const skin = fig.skin, skinD = shade(skin, -0.15);
    const hair = fig.hairColor, hairD = shade(hair, -0.3), hairL = shade(hair, 0.25);
    const oc = fig.outfitColor, ocD = shade(oc, -0.3), ocL = shade(oc, 0.3);
    const denim = "#41669e", denimD = "#2f4c78";

    // ---------- bagerste lag ----------
    if (fig.item === "yoga") {
      rect(3, 19, 3, 15, "#9b5de5");
      rect(3, 19, 3, 1, "#c19ef2");
      rect(4, 19, 1, 15, "#7a3fc4");
    }
    if (typeId === "sofa") {
      // pude bag figuren
    }

    // hår bagved
    switch (fig.hair) {
      case "long":
        rect(8, 7, 16, 21, hairD);
        rect(9, 6, 14, 4, hair);
        break;
      case "bob":
        rect(8, 7, 16, 12, hairD);
        break;
      case "curly":
        rect(6, 5, 20, 19, hairD);
        for (let x = 6; x < 26; x += 2) px(x, 24, hairD);
        for (let y = 5; y < 24; y += 2) { px(5, y, hairD); px(26, y, hairD); }
        break;
      case "braids":
        rect(9, 7, 14, 6, hairD);
        break;
      case "pony":
        rect(23, 8, 3, 15, hairD);
        rect(24, 8, 2, 15, hair);
        rect(24, 9, 2, 1, oc);
        px(24, 23, hairD);
        break;
    }

    // ---------- krop ----------
    // ben
    rect(11, 31, 4, 6, skin);
    rect(17, 31, 4, 6, skin);
    // sko
    const shoe = { sport: "#ffffff", hoodie: "#ffffff", festival: "#7a4a2a", dress: ocD, blazer: "#222", jeans: "#333" }[fig.outfit] || "#333";
    rect(10, 37, 5, 2, shoe);
    rect(17, 37, 5, 2, shoe);
    // arme + hals + torso (hud som udgangspunkt)
    rect(7, 22, 3, 9, skin);
    rect(22, 22, 3, 9, skin);
    rect(14, 20, 4, 2, skinD);
    rect(10, 22, 12, 9, skin);

    // ---------- tøj ----------
    switch (fig.outfit) {
      case "dress":
        rect(10, 22, 12, 7, oc);
        rect(11, 22, 1, 1, skin); rect(20, 22, 1, 1, skin);
        // nederdel
        rect(10, 29, 12, 2, oc);
        rect(9, 31, 14, 2, oc);
        rect(9, 33, 14, 1, ocD);
        rect(10, 28, 12, 1, ocD);
        px(13, 24, ocL); px(18, 26, ocL); px(12, 31, ocL); px(19, 32, ocL); px(16, 30, ocL);
        break;
      case "sport":
        rect(10, 22, 12, 4, oc);
        rect(10, 25, 12, 1, ocD);
        rect(10, 29, 12, 2, "#2b2d42");
        rect(11, 31, 4, 6, "#2b2d42");
        rect(17, 31, 4, 6, "#2b2d42");
        rect(11, 31, 1, 6, oc); rect(20, 31, 1, 6, oc);
        rect(10, 37, 5, 1, oc); rect(17, 37, 5, 1, oc);
        break;
      case "festival":
        rect(10, 22, 12, 5, oc);
        for (let x = 10; x < 22; x += 2) px(x, 27, oc);
        rect(10, 29, 12, 3, denim);
        rect(10, 31, 5, 1, denimD); rect(17, 31, 5, 1, denimD);
        rect(10, 35, 5, 2, "#7a4a2a"); rect(17, 35, 5, 2, "#7a4a2a");
        px(13, 23, ocL); px(18, 24, ocL);
        break;
      case "hoodie":
        rect(10, 22, 12, 9, oc);
        rect(7, 22, 3, 7, oc); rect(22, 22, 3, 7, oc);
        rect(12, 21, 8, 1, ocD);
        rect(12, 27, 8, 3, ocD);
        px(14, 23, "#eee"); px(17, 23, "#eee"); px(14, 24, "#eee"); px(17, 24, "#eee");
        rect(10, 31, 12, 0, denim);
        rect(11, 31, 4, 6, denim); rect(17, 31, 4, 6, denim);
        rect(10, 30, 12, 1, denimD);
        break;
      case "jeans":
        rect(10, 22, 12, 7, oc);
        rect(7, 22, 3, 3, oc); rect(22, 22, 3, 3, oc);
        rect(10, 29, 12, 2, denim);
        rect(11, 31, 4, 6, denim); rect(17, 31, 4, 6, denim);
        rect(10, 29, 12, 1, "#6b4b2b");
        px(15, 29, "#e0c060");
        break;
      case "blazer":
        rect(10, 22, 12, 9, oc);
        rect(7, 22, 3, 8, oc); rect(22, 22, 3, 8, oc);
        rect(14, 22, 4, 6, "#ffffff");
        px(14, 22, ocD); px(17, 22, ocD);
        rect(13, 22, 1, 7, ocD); rect(18, 22, 1, 7, ocD);
        rect(11, 31, 4, 6, "#2b2d42"); rect(17, 31, 4, 6, "#2b2d42");
        rect(10, 30, 12, 1, "#2b2d42");
        break;
    }
    // hænder
    rect(7, 29, 3, 2, skin);
    rect(22, 29, 3, 2, skin);

    // ---------- hoved ----------
    rect(10, 8, 12, 12, skin);
    rect(10, 19, 12, 1, skinD);
    px(9, 14, skin); px(22, 14, skin); px(9, 15, skinD); px(22, 15, skinD); // ører
    // øjne
    const eye = "#1b1b2f";
    rect(13, 13, 2, 2, eye);
    rect(17, 13, 2, 2, eye);
    px(13, 13, "#ffffff"); px(17, 13, "#ffffff");
    px(12, 12, hairD); px(13, 12, hairD); px(18, 12, hairD); px(19, 12, hairD); // øjenbryn-ish/vipper
    // kinder + mund
    rect(11, 16, 2, 1, "#ff9aa2");
    rect(19, 16, 2, 1, "#ff9aa2");
    rect(15, 17, 2, 1, "#c2185b");

    // ---------- hår foran ----------
    switch (fig.hair) {
      case "long":
        rect(9, 6, 14, 4, hair);
        rect(10, 10, 5, 1, hair); rect(17, 10, 5, 1, hair);
        rect(8, 8, 2, 19, hair); rect(22, 8, 2, 19, hair);
        rect(8, 8, 1, 19, hairD); rect(23, 8, 1, 19, hairD);
        rect(11, 7, 3, 1, hairL);
        break;
      case "bob":
        rect(9, 6, 14, 4, hair);
        rect(10, 10, 12, 1, hair);
        rect(8, 8, 2, 11, hair); rect(22, 8, 2, 11, hair);
        rect(8, 18, 3, 1, hairD); rect(21, 18, 3, 1, hairD);
        rect(11, 7, 3, 1, hairL);
        break;
      case "pony":
        rect(9, 6, 14, 4, hair);
        rect(10, 10, 4, 1, hair); rect(18, 10, 4, 1, hair);
        rect(9, 9, 1, 4, hair); rect(22, 9, 1, 4, hair);
        rect(12, 7, 3, 1, hairL);
        break;
      case "bun":
        rect(9, 6, 14, 4, hair);
        rect(10, 10, 3, 1, hair); rect(19, 10, 3, 1, hair);
        rect(9, 9, 1, 4, hair); rect(22, 9, 1, 4, hair);
        rect(13, 2, 6, 4, hair); rect(14, 1, 4, 1, hair);
        rect(14, 3, 2, 1, hairL);
        rect(13, 5, 6, 1, oc);
        break;
      case "curly":
        rect(8, 5, 16, 5, hair);
        for (let x = 8; x < 24; x += 2) px(x, 4, hair);
        rect(10, 10, 3, 1, hair); rect(15, 10, 2, 1, hair); rect(19, 10, 3, 1, hair);
        rect(7, 8, 3, 14, hair); rect(22, 8, 3, 14, hair);
        for (let y = 9; y < 22; y += 3) { px(8, y, hairL); px(23, y + 1, hairL); }
        px(11, 6, hairL); px(16, 5, hairL); px(20, 6, hairL);
        break;
      case "short":
        rect(9, 6, 14, 3, hair);
        rect(10, 9, 6, 1, hair); rect(10, 10, 3, 1, hair);
        rect(9, 8, 1, 6, hair); rect(22, 8, 1, 6, hair);
        rect(12, 7, 3, 1, hairL);
        break;
      case "braids":
        rect(9, 6, 14, 4, hair);
        px(16, 6, hairD); px(16, 7, hairD);
        rect(10, 10, 5, 1, hair); rect(17, 10, 5, 1, hair);
        rect(9, 9, 1, 3, hair); rect(22, 9, 1, 3, hair);
        for (let y = 12; y < 29; y++) {
          const c = y % 3 === 0 ? hairD : hair;
          rect(7, y, 2, 1, c); rect(23, y, 2, 1, c);
        }
        rect(7, 26, 2, 1, oc); rect(23, 26, 2, 1, oc);
        break;
    }

    // ---------- tilbehør ----------
    switch (fig.accessory) {
      case "glasses":
        for (const ox of [12, 16]) {
          rect(ox, 12, 4, 1, "#333"); rect(ox, 15, 4, 1, "#333");
          rect(ox, 12, 1, 4, "#333"); rect(ox + 3, 12, 1, 4, "#333");
        }
        break;
      case "sunglasses":
        rect(12, 12, 8, 1, "#111");
        rect(12, 13, 3, 2, "#111"); rect(17, 13, 3, 2, "#111");
        rect(15, 13, 2, 1, "#111");
        px(13, 13, "#6ec1ff"); px(18, 13, "#6ec1ff");
        break;
      case "earrings":
        px(9, 16, "#ffd166"); px(9, 17, "#ffd166"); px(22, 16, "#ffd166"); px(22, 17, "#ffd166");
        break;
      case "bow":
        rect(18, 4, 2, 3, "#ff4d8d"); rect(22, 4, 2, 3, "#ff4d8d"); rect(20, 5, 2, 1, "#c2185b");
        break;
      case "cap":
        rect(9, 5, 14, 4, oc);
        rect(9, 9, 15, 1, ocD);
        rect(11, 6, 2, 1, ocL);
        break;
    }

    // ---------- ting i hånden ----------
    switch (fig.item) {
      case "wine":
        rect(25, 23, 3, 3, "#e8f4ff"); rect(25, 24, 3, 2, "#8e0e2b");
        rect(26, 26, 1, 3, "#e8f4ff"); rect(25, 29, 3, 1, "#e8f4ff");
        break;
      case "beer":
        rect(24, 25, 4, 6, "#f2a900"); rect(24, 24, 4, 2, "#ffffff");
        rect(28, 26, 1, 3, "#cccccc"); px(25, 27, "#ffd35a");
        break;
      case "kebab":
        rect(24, 24, 4, 7, "#e6b980"); rect(25, 24, 2, 2, "#5aa832"); rect(25, 26, 2, 2, "#8b4513");
        px(25, 24, "#e63946");
        break;
      case "phone":
        rect(24, 24, 3, 6, "#222"); rect(24, 25, 3, 4, "#7fd1ff");
        break;
      case "coffee":
        rect(24, 25, 4, 6, "#ffffff"); rect(24, 24, 4, 1, "#6b4b2b"); rect(24, 27, 4, 2, "#a77b52");
        break;
      case "bag":
        rect(2, 28, 5, 4, oc === "#111111" ? "#c0392b" : ocD);
        rect(3, 26, 1, 2, "#333"); rect(5, 26, 1, 2, "#333"); rect(3, 26, 3, 1, "#333");
        px(4, 29, "#ffd166");
        break;
      case "shot":
        rect(25, 27, 2, 3, "#e8f4ff"); rect(25, 28, 2, 2, "#f6c90e");
        break;
    }

    // ---------- type-twist ----------
    switch (typeId) {
      case "kaos":
        // lyn
        for (const [lx, ly] of [[2, 5], [27, 3]]) {
          const c = "#ffd60a";
          rect(lx + 1, ly, 2, 2, c); rect(lx, ly + 2, 2, 2, c); rect(lx + 1, ly + 4, 3, 1, c);
          rect(lx + 2, ly + 5, 2, 2, c); rect(lx + 1, ly + 7, 2, 2, c);
        }
        // strittende hår
        px(11, 4, hair); px(11, 3, hair); px(15, 3, hair); px(15, 2, hair); px(20, 4, hair); px(21, 3, hair); px(13, 5, hair);
        break;
      case "sofa":
        // tæppe over skuldrene
        for (let y = 21; y < 31; y++)
          for (let x = 7; x < 25; x++) {
            if (y > 28 && (x < 9 || x > 22)) continue;
            px(x, y, (Math.floor(x / 2) + Math.floor(y / 2)) % 2 ? "#c1121f" : "#f4a261");
          }
        rect(14, 21, 4, 2, skinD);
        // søvnige øjne
        rect(13, 13, 2, 1, skin); rect(17, 13, 2, 1, skin);
        // pizza
        rect(2, 25, 5, 1, "#c68642"); rect(2, 26, 4, 1, "#ffd166"); rect(3, 27, 3, 1, "#ffd166"); rect(3, 28, 2, 1, "#ffd166"); px(4, 29, "#ffd166");
        px(3, 26, "#d62828"); px(4, 27, "#d62828");
        break;
      case "wifey":
        rect(11, 0, 10, 1, "#ffd60a"); px(10, 1, "#ffd60a"); px(21, 1, "#ffd60a"); rect(11, 2, 10, 1, "#ffd60a");
        for (let x = 9; x < 23; x += 2) px(x, 6, x % 4 === 1 ? "#ff8fab" : "#ffffff");
        for (let x = 10; x < 23; x += 4) px(x, 6, "#ffd60a");
        px(23, 31, "#ffd60a"); px(24, 31, "#bde0fe");
        break;
      case "drama":
        rect(10, 0, 12, 3, "#8d99ae"); rect(8, 1, 3, 2, "#8d99ae"); rect(21, 1, 3, 2, "#8d99ae"); rect(12, 0, 6, 1, "#adb5bd");
        px(14, 15, "#4cc9f0"); px(14, 16, "#4cc9f0"); px(18, 15, "#4cc9f0");
        break;
      case "mystisk":
        // lysende øjne
        rect(13, 13, 2, 2, "#c77dff"); rect(17, 13, 2, 2, "#c77dff");
        px(13, 13, "#ffffff"); px(17, 13, "#ffffff");
        break;
      case "fitness":
        rect(10, 9, 12, 1, "#2ec4b6"); rect(9, 9, 1, 2, "#2ec4b6"); rect(22, 9, 1, 2, "#2ec4b6");
        rect(1, 28, 2, 3, "#444"); rect(3, 29, 4, 1, "#888"); rect(6, 28, 2, 3, "#444");
        break;
      case "festdyr":
        // festhat
        rect(15, 0, 2, 1, "#ffd60a");
        rect(15, 1, 2, 1, "#ff006e"); rect(14, 2, 4, 1, "#3a86ff"); rect(14, 3, 4, 1, "#ff006e"); rect(13, 4, 6, 1, "#3a86ff"); rect(13, 5, 6, 1, "#ff006e");
        break;
    }

    // ---------- omrids ----------
    const filled = (x, y) => x >= 0 && x < W && y >= 0 && y < H && g[y][x] && g[y][x] !== OUTLINE;
    const out = makeGrid();
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        if (g[y][x]) { out[y][x] = g[y][x]; continue; }
        if (filled(x - 1, y) || filled(x + 1, y) || filled(x, y - 1) || filled(x, y + 1)) out[y][x] = OUTLINE;
      }

    // ---------- partikler / aura (efter omrids) ----------
    const sparkle = (x, y, c) => { px(x, y, c, post); };
    switch (typeId) {
      case "kaos":
        for (let i = 0; i < 10; i++) sparkle(Math.floor(R() * W), Math.floor(R() * 30), ["#ffd60a", "#ff4d6d", "#ffffff"][i % 3]);
        break;
      case "drama":
        for (let i = 0; i < 6; i++) { const x = 9 + Math.floor(R() * 14); const y = 4 + Math.floor(R() * 3); sparkle(x, y, "#4cc9f0"); }
        break;
      case "mystisk": {
        for (let y = 0; y < H; y++)
          for (let x = 0; x < W; x++) {
            if (out[y][x]) continue;
            const near = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => out[y + dy] && out[y + dy][x + dx] === OUTLINE);
            if (near) post[y][x] = "rgba(157,78,221,0.55)";
          }
        const q = (qx, qy) => { [[1,0],[2,0],[3,1],[2,2],[2,3],[2,5]].forEach(([a,b]) => sparkle(qx + a, qy + b, "#c77dff")); };
        q(0, 4); q(27, 10);
        break;
      }
      case "wifey":
        for (const [x, y] of [[4, 10], [27, 16], [5, 20]]) { sparkle(x, y, "#ff4d8d"); sparkle(x + 1, y, "#ff4d8d"); sparkle(x, y - 1, "#ff8fab"); sparkle(x + 1, y + 1, "#ff4d8d"); sparkle(x - 1, y - 1, "#ff8fab"); sparkle(x+2,y-1,"#ff8fab"); }
        break;
      case "fitness":
        sparkle(23, 9, "#90e0ef"); sparkle(23, 10, "#4cc9f0"); sparkle(24, 11, "#4cc9f0");
        break;
      case "festdyr":
        for (let i = 0; i < 16; i++) sparkle(Math.floor(R() * W), Math.floor(R() * H), ["#ff006e", "#3a86ff", "#ffd60a", "#8338ec", "#06d6a0"][i % 5]);
        break;
      default:
        if (!EXJ.TYPES.find((t) => t.id === typeId))
          for (let i = 0; i < 6; i++) sparkle(Math.floor(R() * W), Math.floor(R() * 30), "#ffffff");
    }

    return { out, post };
  }

  EXJ.FIG_W = W;
  EXJ.FIG_H = H;

  // Tegn figur på et canvas
  EXJ.drawFigure = function (canvas, fig, typeId, scale, seed) {
    scale = scale || 6;
    canvas.width = W * scale;
    canvas.height = H * scale;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const { out, post } = build(fig, typeId, seed);
    const paint = (x, y, c) => { ctx.fillStyle = c; ctx.fillRect(x * scale, y * scale, scale, scale); };
    // 1) aura bagved, 2) figur, 3) partikler ovenpå
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) if (!out[y][x] && post[y][x] && post[y][x].startsWith("rgba")) paint(x, y, post[y][x]);
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) if (out[y][x]) paint(x, y, out[y][x]);
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) if (post[y][x] && !post[y][x].startsWith("rgba")) paint(x, y, post[y][x]);
    return canvas;
  };

  // Billede-URL (cachet) til brug i <img>
  const cache = new Map();
  EXJ.figureURL = function (fig, typeId, scale) {
    const key = JSON.stringify([fig, typeId, scale]);
    if (cache.has(key)) return cache.get(key);
    const c = document.createElement("canvas");
    EXJ.drawFigure(c, fig, typeId, scale || 6);
    const url = c.toDataURL();
    cache.set(key, url);
    return url;
  };

  EXJ.shade = shade;
})();

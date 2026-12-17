// Fælles UI-hjælpere
(function () {
  EXJ.typeBadge = (typeId) => {
    const t = EXJ.typeById(typeId);
    return `<span class="badge" style="background:${t.color}">${t.emoji} ${EXJ.esc(t.name)}</span>`;
  };

  EXJ.rarityBadge = (rid) => {
    const r = EXJ.rarityInfo(rid);
    return `<span class="badge" style="background:${r.color};color:${rid === "legendary" || rid === "common" ? "#1b1b2f" : "#fff"}">${r.emoji} ${r.name}</span>`;
  };
  EXJ.pointsFor = (rid, settings) => {
    const s = settings || EXJ.settingsWithDefaults(null);
    return s.rarity[rid] ? s.rarity[rid].points : 1;
  };

  EXJ.dexCardHTML = (c, opts = {}) => {
    const scale = opts.scale || 4;
    const loc = EXJ.locById(c.location);
    const rid = opts.rarity || "common";
    return `<div class="dex-card r-${rid}">
      <div class="fig"><img class="pixel" src="${EXJ.figureURL(c.figure, c.type, scale)}" width="${EXJ.FIG_W * scale}" height="${EXJ.FIG_H * scale}" alt=""></div>
      <div>
        <h3>${EXJ.esc(c.name)}</h3>
        ${EXJ.typeBadge(c.type)} ${opts.rarity ? EXJ.rarityBadge(rid) : ""}
        ${opts.points != null ? `<div style="margin-top:4px;font-weight:800;color:#ffd60a">+${opts.points} point</div>` : ""}
        <dl>
          <dt>Findested</dt><dd>${EXJ.esc(loc.short)}</dd>
          <dt>Varighed i naturen</dt><dd>${EXJ.esc(c.duration || "–")}</dd>
          <dt>Specialangreb</dt><dd>${EXJ.esc(c.special || "–")}</dd>
        </dl>
      </div>
      <div class="dex-text">${EXJ.esc(c.dex || "Ingen dex-tekst endnu.")}</div>
    </div>`;
  };

  // Lille trænerfigur (spillerens avatar) som billede
  const tcache = new Map();
  EXJ.trainerURL = (color, scale = 4) => {
    const key = color + scale;
    if (tcache.has(key)) return tcache.get(key);
    const c = document.createElement("canvas");
    c.width = 12 * scale; c.height = 16 * scale;
    EXJ.drawTrainer(c.getContext("2d"), 0, 0, scale, color, "down", 0);
    const u = c.toDataURL();
    tcache.set(key, u);
    return u;
  };

  // Tegn træner (12x16 pixels) – bruges både i verden og som avatar
  EXJ.drawTrainer = (ctx, ox, oy, s, color, dir, frame) => {
    const p = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(ox + x * s, oy + y * s, w * s, h * s); };
    const dark = EXJ.shade(color, -0.35);
    const skin = "#f6cfae";
    // skygge
    ctx.fillStyle = "rgba(0,0,0,.25)";
    ctx.fillRect(ox + 2 * s, oy + 14.5 * s, 8 * s, 1.5 * s);
    // ben (gåanimation)
    const f = frame % 4;
    p(3, 12, 2, f === 1 ? 2 : 3, "#2b2d42"); p(7, 12, 2, f === 3 ? 2 : 3, "#2b2d42");
    // krop
    p(2, 7, 8, 6, color); p(2, 12, 8, 1, dark);
    p(1, 8, 1, 4, color); p(10, 8, 1, 4, color);
    p(1, 11, 1, 1, skin); p(10, 11, 1, 1, skin);
    // hoved
    p(3, 2, 6, 5, skin);
    // kasket
    p(2, 1, 8, 2, color); p(3, 0, 6, 1, color);
    if (dir === "down") { p(2, 3, 8, 1, dark); p(4, 4, 1, 1, "#1b1b2f"); p(7, 4, 1, 1, "#1b1b2f"); }
    else if (dir === "up") { p(2, 3, 8, 2, "#5a3a22"); }
    else if (dir === "left") { p(1, 3, 5, 1, dark); p(4, 4, 1, 1, "#1b1b2f"); }
    else { p(6, 3, 5, 1, dark); p(7, 4, 1, 1, "#1b1b2f"); }
  };

  // Nulstil spillet (væsnerne bliver)
  EXJ.resetGame = async (clearPlayers) => {
    const g = (await Backend.get("game")) || {};
    await Backend.set("game", { state: "lobby", duration: g.duration || EXJ_CONFIG.defaultDuration, round: Backend.newId() });
    await Backend.remove("caught");
    await Backend.remove("feed");
    if (clearPlayers) await Backend.remove("players");
  };

  // Simpel toast
  EXJ.toast = (msg, ms = 2200) => {
    let el = document.getElementById("exj-toast");
    if (!el) {
      el = document.createElement("div");
      el.id = "exj-toast";
      el.style.cssText = "position:fixed;left:50%;top:14px;transform:translateX(-50%);background:#1b1b2f;color:#fff;border:2px solid #ffd60a;padding:10px 16px;border-radius:12px;font-weight:700;z-index:10000;max-width:90vw;text-align:center;transition:opacity .3s";
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.style.opacity = "1";
    clearTimeout(el._t);
    el._t = setTimeout(() => (el.style.opacity = "0"), ms);
  };
})();

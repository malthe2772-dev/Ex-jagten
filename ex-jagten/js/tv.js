(function () {
  const $ = (id) => document.getElementById(id);
  let players = {}, creatures = {}, caught = {}, game = null, feed = {};
  let loaded = { players: false, creatures: false, caught: false, game: false };
  let settings = EXJ.settingsWithDefaults(null);
  Backend.on("settings", (v) => { settings = EXJ.settingsWithDefaults(v); render(); });
  const rarOf = (cid) => EXJ.rarityOf(creatures[cid], creatures);
  const ptsOf = (cid) => EXJ.pointsFor(rarOf(cid), settings);
  const pointsFor = (pid) => catchesOf(pid).reduce((s, id) => s + ptsOf(id), 0);
  let current = null;

  const endAt = () => (game && game.startAt ? game.startAt + (game.duration || 300) * 1000 : 0);
  const countFor = (pid) => Object.values(caught).filter((c) => c.by === pid).length;
  const catchesOf = (pid) =>
    Object.keys(caught).filter((id) => caught[id].by === pid && creatures[id]).sort((a, b) => caught[a].at - caught[b].at);
  const ranking = () =>
    Object.keys(players)
      .map((id) => ({ id, p: players[id], n: countFor(id), pts: pointsFor(id) }))
      .sort((a, b) => b.pts - a.pts || b.n - a.n || a.p.name.localeCompare(b.p.name, "da"));

  function show(id) {
    if (current === id) return;
    document.querySelectorAll(".tv").forEach((s) => s.classList.toggle("hidden", s.id !== id));
    current = id;
  }

  // ---------- lyd ----------
  let audio = null;
  const tone = (freqs, len = 0.12) => {
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      freqs.forEach((f, i) => {
        const o = audio.createOscillator(), g = audio.createGain();
        o.type = "square";
        o.frequency.value = f;
        g.gain.setValueAtTime(0.08, audio.currentTime + i * len);
        g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + (i + 1) * len);
        o.connect(g).connect(audio.destination);
        o.start(audio.currentTime + i * len);
        o.stop(audio.currentTime + (i + 1) * len);
      });
    } catch (e) {}
  };

  // ---------- data ----------
  Backend.on("players", (v) => { players = v || {}; loaded.players = true; render(); });
  Backend.on("creatures", (v) => { creatures = v || {}; loaded.creatures = true; render(); });
  Backend.on("caught", (v) => { caught = v || {}; loaded.caught = true; render(); });
  let feedSeen = null;
  Backend.on("feed", (v) => {
    feed = v || {};
    const n = Object.keys(feed).length;
    if (feedSeen !== null && n > feedSeen) {
      const last = Object.values(feed).sort((a, b) => b.at - a.at)[0];
      if (last && (last.rarity === "legendary" || last.rarity === "epic")) tone([523, 659, 784, 1047, 1319, 1568, 2093], 0.1);
      else tone([523, 659, 784, 1047]);
    }
    feedSeen = n;
    render();
  });
  Backend.on("game", async (v) => {
    game = v;
    loaded.game = true;
    if (!game) await EXJ.resetGame(false);
    render();
  });

  function render() {
    if (!Object.values(loaded).every(Boolean) || !game) return;
    if (game.state === "lobby" || !game.startAt) return renderLobby();
    if (game.state === "playing") return renderPlay();
    if (game.state === "present") return renderPresent();
    if (game.state === "final") return renderFinal();
  }

  // ---------- lobby ----------
  const playUrl = EXJ.baseUrl() + "play.html" + (Backend.mode === "local" && /local=1/.test(location.search) ? "?local=1" : "");
  (function makeQR() {
    const q = qrcode(0, "M");
    q.addData(playUrl);
    q.make();
    $("qr").innerHTML = q.createSvgTag({ cellSize: 8, margin: 0, scalable: true });
    $("url").textContent = playUrl;
  })();

  function renderLobby() {
    stopFx();
    const ids = Object.keys(players).sort((a, b) => players[a].joined - players[b].joined);
    const html = ids
      .map((id) => `<div class="player"><img class="pixel" src="${EXJ.trainerURL(players[id].color, 5)}" alt="">${EXJ.esc(players[id].name)}</div>`)
      .join("") || `<p class="muted" style="font-size:2.4vh">Ingen trænere endnu …</p>`;
    if ($("lPlayers").dataset.h !== html) { $("lPlayers").innerHTML = html; $("lPlayers").dataset.h = html; }
    const nc = Object.keys(creatures).length;
    $("lInfo").textContent = `${ids.length} trænere klar · ${nc} væsner gemmer sig i verdenen`;
    $("lDur").value = String(game.duration || EXJ_CONFIG.defaultDuration);
    show("tvLobby");
  }
  $("lDur").onchange = () => Backend.update("game", { duration: +$("lDur").value });
  $("lStart").onclick = async () => {
    if (!Object.keys(players).length && !confirm("Ingen spillere er med endnu. Start alligevel?")) return;
    if (!Object.keys(creatures).length) return alert("Der er ingen væsner endnu. Skriv dem ind på admin-siden.");
    tone([392, 523, 659]);
    await Backend.remove("caught");
    await Backend.remove("feed");
    await Backend.update("game", { state: "playing", startAt: Backend.now() + 3000, duration: +$("lDur").value });
  };

  // ---------- spil i gang ----------
  let lastSecond = null;
  function renderPlay() {
    show("tvPlay");
    const left = endAt() - Backend.now();
    const tEl = $("pTimer");
    if (left > (game.duration || 300) * 1000) {
      tEl.textContent = "Klar …";
    } else {
      tEl.textContent = EXJ.fmtTime(left);
    }
    tEl.classList.toggle("low", left < 30000);
    const secs = Math.ceil(left / 1000);
    if (secs !== lastSecond) {
      lastSecond = secs;
      if (secs <= 10 && secs > 0) tone([880], 0.08);
    }

    const total = Object.keys(creatures).length;
    const left_ = Object.keys(creatures).filter((id) => !caught[id]).length;
    $("pRemaining").textContent = `${left_} af ${total} væsner er stadig på fri fod`;
    const valid = new Set(EXJ.LOCATIONS.map((l) => l.id));
    const zhtml = EXJ.LOCATIONS.map((l) => {
      const n = Object.keys(creatures).filter((id) => !caught[id] && (valid.has(creatures[id].location) ? creatures[id].location : "byen") === l.id).length;
      return `<div class="${n ? "" : "empty"}"><b>${n}</b>${EXJ.esc(l.short)}</div>`;
    }).join("");
    if ($("pZones").innerHTML !== zhtml) $("pZones").innerHTML = zhtml;

    const bhtml = ranking()
      .map((r, i) => `<div class="brow ${i === 0 && r.n > 0 ? "first" : ""}"><img class="pixel" src="${EXJ.trainerURL(r.p.color, 4)}" alt=""><span class="n">${EXJ.esc(r.p.name)} <small class="muted">(${r.n})</small></span><span class="c">${r.pts} p</span></div>`)
      .join("");
    if ($("pBoard").dataset.h !== bhtml) { $("pBoard").innerHTML = bhtml; $("pBoard").dataset.h = bhtml; }

    const items = Object.values(feed).sort((a, b) => b.at - a.at).slice(0, 6);
    const fhtml = items
      .map((f) => {
        const c = creatures[f.cid], p = players[f.pid];
        if (!c || !p) return "";
        return `<div class="fitem" data-k="${f.at}"><img class="pixel" src="${EXJ.figureURL(c.figure, c.type, 3)}" alt=""><div><b>${EXJ.esc(p.name)}</b> fangede <b>${EXJ.esc(c.name)}</b>!<br>${EXJ.typeBadge(c.type)} ${EXJ.rarityBadge(rarOf(f.cid))} <b style="color:#ffd60a">+${ptsOf(f.cid)} p</b></div></div>`;
      })
      .join("") || `<p class="muted" style="font-size:2.2vh">Ingen fangster endnu …</p>`;
    if ($("pFeed").dataset.h !== fhtml) { $("pFeed").innerHTML = fhtml; $("pFeed").dataset.h = fhtml; }

    if (left <= 0) finishGame();
  }

  let finishing = false;
  async function finishGame() {
    if (finishing) return;
    finishing = true;
    tone([784, 659, 523, 392], 0.2);
    // præsentationsrækkefølge: færrest først, vinderen til sidst
    const order = ranking().reverse().map((r) => r.id);
    await Backend.update("game", { state: "present", order, pi: 0, ci: -1 });
    finishing = false;
  }

  setInterval(() => { if (game && game.state === "playing") renderPlay(); }, 250);

  // ---------- præsentation ----------
  function renderPresent() {
    stopFx();
    show("tvPresent");
    const order = (game.order || []).filter((id) => players[id]);
    if (!order.length) { $("prBody").innerHTML = `<div class="pintro"><h1>Ingen trænere</h1></div>`; return; }
    const pi = Math.min(game.pi || 0, order.length - 1), ci = game.ci == null ? -1 : game.ci;
    const pidNow = order[pi], p = players[pidNow];
    const list = catchesOf(pidNow);
    let html;
    if (ci < 0 || !list.length) {
      html = `<div class="pintro">
        <img class="pixel" src="${EXJ.trainerURL(p.color, 12)}" alt="">
        <h1>${EXJ.esc(p.name)}</h1>
        <p>fangede <b style="color:#ffd60a">${list.length}</b> ${list.length === 1 ? "væsen" : "væsner"} · <b style="color:#ffd60a">${pointsFor(pidNow)}</b> point</p>
        ${list.length ? "" : `<p class="muted">Bedre held næste år! 😅</p>`}
      </div>`;
    } else {
      const c = creatures[list[ci]];
      const loc = EXJ.locById(c.location);
      html = `<div class="pcard">
        <div class="figbox r-${rarOf(list[ci])}"><img class="pixel" src="${EXJ.figureURL(c.figure, c.type, 12)}" alt=""></div>
        <div>
          <div class="owner">${EXJ.esc(/[sxzSXZ]$/.test(p.name) ? p.name + "'" : p.name + "s")} fangst ${ci + 1} af ${list.length}</div>
          <h1>${EXJ.esc(c.name)}</h1>
          ${EXJ.typeBadge(c.type)} ${EXJ.rarityBadge(rarOf(list[ci]))} <span class="badge" style="background:#1b1b2f;border:2px solid #ffd60a;color:#ffd60a">+${ptsOf(list[ci])} point</span>
          <dl>
            <dt>Findested</dt><dd>${EXJ.esc(loc.short)}</dd>
            <dt>Varighed i naturen</dt><dd>${EXJ.esc(c.duration || "–")}</dd>
            <dt>Specialangreb</dt><dd>${EXJ.esc(c.special || "–")}</dd>
          </dl>
          <div class="dex-text">${EXJ.esc(c.dex || "")}</div>
        </div>
      </div>`;
    }
    const key = pidNow + ":" + ci + ":" + list.length;
    if ($("prBody").dataset.k !== key) { $("prBody").innerHTML = html; $("prBody").dataset.k = key; }
    $("prPos").textContent = `Træner ${pi + 1} af ${order.length}`;
  }

  function step(delta) {
    if (!game || game.state !== "present") return;
    const order = (game.order || []).filter((id) => players[id]);
    let pi = Math.min(game.pi || 0, Math.max(0, order.length - 1)), ci = game.ci == null ? -1 : game.ci;
    const count = (i) => (order[i] ? catchesOf(order[i]).length : 0);
    if (delta > 0) {
      if (ci + 1 < count(pi)) ci++;
      else if (pi + 1 < order.length) { pi++; ci = -1; }
      else return Backend.update("game", { state: "final" });
    } else {
      if (ci > -1) ci--;
      else if (pi > 0) { pi--; ci = count(pi) - 1; }
    }
    tone([660], 0.06);
    Backend.update("game", { pi, ci });
  }
  $("prNext").onclick = () => step(1);
  $("prBack").onclick = () => step(-1);
  window.addEventListener("keydown", (e) => {
    if (current !== "tvPresent") return;
    if (e.key === "ArrowRight" || e.key === " " || e.key === "Enter" || e.key === "PageDown") { e.preventDefault(); step(1); }
    if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); step(-1); }
  });

  // ---------- finale ----------
  function renderFinal() {
    const r = ranking();
    const top = r.length ? r[0].pts : 0;
    const winners = r.filter((x) => x.pts === top && top > 0);
    const whtml = winners.length
      ? winners
          .map((w) => `<div class="winner"><img class="pixel" src="${EXJ.trainerURL(w.p.color, 14)}" alt=""><h1>${EXJ.esc(w.p.name)}</h1><p>med ${w.pts} point og ${w.n} ${w.n === 1 ? "fangst" : "fangster"}! 🏆</p></div>`)
          .join("")
      : `<div class="winner"><h1>Ingen!</h1><p>Ingen fangede noget i år 😅</p></div>`;
    if ($("fWinner").dataset.h !== whtml) { $("fWinner").innerHTML = whtml; $("fWinner").dataset.h = whtml; }
    $("fBoard").innerHTML = r
      .map((x, i) => `<div class="brow ${x.pts === top && top ? "first" : ""}"><span>${i + 1}.</span><img class="pixel" src="${EXJ.trainerURL(x.p.color, 4)}" alt=""><span class="n">${EXJ.esc(x.p.name)} <small class="muted">(${x.n} fangster)</small></span><span class="c">${x.pts} p</span></div>`)
      .join("");
    if (current !== "tvFinal") { tone([523, 659, 784, 1047, 784, 1047], 0.15); startFx(); }
    show("tvFinal");
  }
  $("fNew").onclick = async () => {
    if (!confirm("Start et nyt spil? Fangsterne nulstilles, men spillerne bliver.")) return;
    await EXJ.resetGame(false);
  };

  // ---------- fyrværkeri ----------
  const fx = $("fx"), fctx = fx.getContext("2d");
  let parts = [], fxOn = false;
  function startFx() {
    if (fxOn) return;
    fxOn = true;
    requestAnimationFrame(fxFrame);
  }
  function stopFx() { fxOn = false; parts = []; fctx.clearRect(0, 0, fx.width, fx.height); }
  function fxFrame() {
    if (!fxOn) return;
    fx.width = innerWidth; fx.height = innerHeight;
    if (Math.random() < 0.06) {
      const x = innerWidth * (0.1 + Math.random() * 0.8), y = innerHeight * (0.1 + Math.random() * 0.4);
      const col = ["#ff006e", "#ffd60a", "#3a86ff", "#06d6a0", "#ff9f1c", "#ffffff"][Math.floor(Math.random() * 6)];
      for (let i = 0; i < 70; i++) {
        const a = Math.random() * Math.PI * 2, s = 2 + Math.random() * 5;
        parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 60 + Math.random() * 30, col });
      }
    }
    parts = parts.filter((p) => p.life > 0);
    for (const p of parts) {
      p.x += p.vx; p.y += p.vy; p.vy += 0.06; p.vx *= 0.985; p.life--;
      fctx.globalAlpha = Math.min(1, p.life / 30);
      fctx.fillStyle = p.col;
      fctx.fillRect(p.x, p.y, 4, 4);
    }
    fctx.globalAlpha = 1;
    requestAnimationFrame(fxFrame);
  }

  // ---------- hjørne-links ----------
  $("resetLink").onclick = async (e) => {
    e.preventDefault();
    if (!confirm("Nulstil alt? Spillere og fangster slettes (væsnerne bliver).")) return;
    await EXJ.resetGame(true);
  };
  $("fsLink").onclick = (e) => {
    e.preventDefault();
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen().catch(() => {});
  };
})();

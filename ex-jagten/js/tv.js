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
    if (game.state !== "final" && game.state !== "present") { if (shown !== null || songOn()) { stopSong(); stopFx(); } shown = null; }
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
    const zhtml = EXJ.LOCATIONS.map((l) => {
      const n = Object.keys(creatures).filter((id) => !caught[id] && EXJ.normLoc(creatures[id].location) === l.id).length;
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
    // præsentationsrækkefølge: sidstepladsen først, vinderen til sidst
    const order = ranking().reverse().map((r) => r.id);
    await Backend.update("game", { state: "present", order, pi: 0, ci: -1 });
    finishing = false;
  }

  setInterval(() => { if (game && game.state === "playing") renderPlay(); }, 250);

  // ---------- præsentation ----------
  // Rækkefølge: sidstepladsen først. Top 3 afsløres på skamlen (med trommehvirvel),
  // og derefter vises deres fangster.
  const presentOrder = () => (game.order || []).filter((id) => players[id]);
  const topIds = () => ranking().slice(0, 3).map((r) => r.id);
  const isTop = (id) => topIds().includes(id);
  // hvor mange af top 3 er afsløret, når vi står ved træner nr. pi
  const revealedAt = (order, pi) => order.slice(0, pi + 1).filter(isTop).length;

  function renderPresent() {
    stopFx();
    const order = presentOrder();
    if (!order.length) { show("tvPresent"); $("prBody").innerHTML = `<div class="pintro"><h1>Ingen trænere</h1></div>`; return; }
    const pi = Math.min(game.pi || 0, order.length - 1), ci = game.ci == null ? -1 : game.ci;
    const pidNow = order[pi], p = players[pidNow];
    const list = catchesOf(pidNow);

    // top 3: skamlen i stedet for introsiden
    if (ci < 0 && isTop(pidNow)) return renderPodium(revealedAt(order, pi), false);

    show("tvPresent");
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
    // knaptekst: næste skridt går til skamlen?
    const nextIsPodium = ci + 1 >= list.length && pi + 1 < order.length && isTop(order[pi + 1]);
    const n = topIds().length;
    $("prNext").textContent = nextIsPodium ? `🥁 Afslør nr. ${n - revealedAt(order, pi)}` : pi + 1 >= order.length && ci + 1 >= list.length ? "🏆 Slut" : "Næste ▶";
  }

  function step(delta) {
    if (!game || rolling) return;
    if (game.state === "final") {
      if (delta < 0) Backend.update("game", { state: "present" });
      return;
    }
    if (game.state !== "present") return;
    const order = presentOrder();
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
  $("fNext").onclick = () => step(1);
  $("fBack").onclick = () => step(-1);
  window.addEventListener("keydown", (e) => {
    if (current !== "tvPresent" && current !== "tvFinal") return;
    if (e.key === "ArrowRight" || e.key === " " || e.key === "Enter" || e.key === "PageDown") { e.preventDefault(); step(1); }
    if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); step(-1); }
  });

  // ---------- skamlen ----------
  let shown = null, rolling = false;
  function renderFinal() {
    renderPodium(topIds().length, true);
  }
  function renderPodium(target, isEnd) {
    show("tvFinal");
    const r = ranking();
    const top = r.slice(0, 3), n = top.length;
    target = Math.max(0, Math.min(n, target));
    if (shown === null) {
      shown = target;
      if (shown === n && n) startFx();
    }
    if (!rolling && target > shown) {
      rolling = true;
      const idx = n - shown - 1;
      drumroll(3.2);
      setTimeout(() => {
        rolling = false;
        shown++;
        crash();
        if (idx === 0) { playSong(); startFx(); }
        render();
      }, 3300);
    } else if (!rolling && target < shown) {
      shown = target;
      if (shown < n) { stopSong(); stopFx(); }
    }
    if (shown === n && n && !fxOn) startFx();

    const slot = (i) => {
      const x = top[i];
      const place = i + 1;
      const revealed = x && i >= n - shown;
      const isRolling = x && rolling && i === n - shown - 1;
      const who = !x ? "" : revealed
        ? `<img class="pixel" src="${EXJ.trainerURL(x.p.color, 12)}" alt=""><div class="nm">${EXJ.esc(x.p.name)}</div><div class="pts">${x.pts} point · ${x.n} ${x.n === 1 ? "fangst" : "fangster"}</div>`
        : `<div class="q">${isRolling ? "🥁" : "?"}</div>`;
      return `<div class="pslot p${place} ${revealed ? "reveal" : ""} ${isRolling ? "rolling" : ""}"><div class="who">${who}</div><div class="block">${place}</div></div>`;
    };
    const html = n ? slot(1) + slot(0) + slot(2) : `<p class="sub">Ingen trænere i år 😅</p>`;
    const key = shown + ":" + rolling + ":" + top.map((x) => x.id + x.pts).join();
    if ($("fPodium").dataset.k !== key) { $("fPodium").innerHTML = html; $("fPodium").dataset.k = key; }

    const winner = n && shown === n ? top[0] : null;
    $("fTitle").textContent = rolling ? "🥁 🥁 🥁" : winner ? `🏆 Årets mestertræner: ${winner.p.name}! 🏆` : "Årets mestertræner 2026";
    $("fRest").innerHTML = isEnd
      ? r.slice(3).map((x, i) => `<div class="brow"><span>${i + 4}.</span><img class="pixel" src="${EXJ.trainerURL(x.p.color, 4)}" alt=""><span class="n">${EXJ.esc(x.p.name)}</span><span class="c">${x.pts} p</span></div>`).join("")
      : "";
    // knapper
    let label = "Næste ▶";
    if (isEnd) label = "🎉 Færdig";
    else {
      const order = presentOrder(), pi = Math.min(game.pi || 0, order.length - 1);
      label = catchesOf(order[pi]).length ? "Se fangster ▶" : pi + 1 >= order.length ? "🏆 Slut" : `🥁 Afslør nr. ${n - shown}`;
    }
    $("fNext").textContent = label;
    $("fNext").disabled = rolling || isEnd;
    $("fBack").disabled = rolling;
    $("fNew").classList.toggle("hidden", !isEnd);
  }
  $("fNew").onclick = async () => {
    if (!confirm("Start et nyt spil? Fangsterne nulstilles, men spillerne bliver.")) return;
    stopSong();
    await EXJ.resetGame(false);
  };

  // ---------- trommehvirvel, bækken og sang ----------
  function actx() {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === "suspended") audio.resume();
    return audio;
  }
  let noiseBuf = null;
  function noise(ac) {
    if (noiseBuf) return noiseBuf;
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return noiseBuf;
  }
  function drumroll(dur) {
    try {
      const ac = actx(), t0 = ac.currentTime + 0.05;
      let t = 0, i = 0;
      while (t < dur) {
        const p = t / dur;
        const src = ac.createBufferSource();
        src.buffer = noise(ac);
        const bp = ac.createBiquadFilter();
        bp.type = "bandpass"; bp.frequency.value = 1700 + (i % 2) * 300; bp.Q.value = 0.8;
        const g = ac.createGain();
        const vol = 0.06 + 0.5 * p * p;
        g.gain.setValueAtTime(vol, t0 + t);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + t + 0.06);
        src.connect(bp).connect(g).connect(ac.destination);
        src.start(t0 + t, Math.random() * 0.5, 0.08);
        t += 0.055 - 0.02 * p; // bliver hurtigere
        i++;
      }
    } catch (e) {}
  }
  function crash() {
    try {
      const ac = actx(), t0 = ac.currentTime;
      const src = ac.createBufferSource();
      src.buffer = noise(ac);
      const hp = ac.createBiquadFilter();
      hp.type = "highpass"; hp.frequency.value = 3500;
      const g = ac.createGain();
      g.gain.setValueAtTime(0.5, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 1.8);
      src.connect(hp).connect(g).connect(ac.destination);
      src.start(t0, 0, 1);
      const o = ac.createOscillator(), og = ac.createGain();
      o.frequency.setValueAtTime(110, t0);
      o.frequency.exponentialRampToValueAtTime(45, t0 + 0.4);
      og.gain.setValueAtTime(0.6, t0);
      og.gain.exponentialRampToValueAtTime(0.001, t0 + 0.5);
      o.connect(og).connect(ac.destination);
      o.start(t0); o.stop(t0 + 0.5);
    } catch (e) {}
  }
  function playSong() {
    const y = EXJ.parseYouTube(settings.winnerSong);
    if (!y) { tone([523, 659, 784, 1047, 784, 1047, 1319], 0.18); return; }
    const start = settings.winnerSongStart || y.start || 0;
    $("song").innerHTML = `<iframe src="https://www.youtube.com/embed/${y.id}?autoplay=1&start=${start}&rel=0&playsinline=1&controls=1" allow="autoplay; encrypted-media" allowfullscreen></iframe>`;
    $("song").classList.remove("hidden");
  }
  function songOn() { return !!$("song").innerHTML; }
  function stopSong() {
    $("song").innerHTML = "";
    $("song").classList.add("hidden");
  }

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

(function () {
  const $ = (id) => document.getElementById(id);
  const W = EXJ.World;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const vibrate = (p) => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} };

  // ---------- tilstand ----------
  // I lokal testtilstand er hver fane sin egen spiller
  const idStore = Backend.mode === "local" ? sessionStorage : localStorage;
  let pid = idStore.getItem("exj-pid");
  if (!pid) { pid = Backend.newId(); idStore.setItem("exj-pid", pid); }
  let players = {}, creatures = {}, caught = {}, game = null;
  let loaded = { players: false, creatures: false, caught: false, game: false };
  let overlay = null; // null | "battle" | "caught" | "dex"
  let current = null;

  const me = () => players[pid];
  const endAt = () => (game && game.startAt ? game.startAt + (game.duration || 300) * 1000 : 0);
  const isPlaying = () => game && game.state === "playing" && Backend.now() < endAt();
  const isUncaught = (id) => !caught[id];
  const myCatches = () =>
    Object.keys(caught)
      .filter((id) => caught[id].by === pid && creatures[id])
      .sort((a, b) => caught[a].at - caught[b].at);

  function show(id) {
    if (current === id) return;
    document.querySelectorAll(".screen").forEach((s) => s.classList.toggle("hidden", s.id !== id));
    current = id;
    if (id === "scrGame") startLoop();
  }

  // ---------- data ----------
  Backend.on("players", (v) => { players = v || {}; loaded.players = true; route(); });
  Backend.on("creatures", (v) => { creatures = v || {}; loaded.creatures = true; route(); });
  Backend.on("caught", (v) => { caught = v || {}; loaded.caught = true; onCaughtChange(); route(); });
  Backend.on("game", (v) => {
    const oldRound = game && game.round;
    game = v;
    loaded.game = true;
    if (game && game.round !== oldRound) resetPosition();
    route();
  });

  // ---------- skærmstyring ----------
  function route() {
    if (!Object.values(loaded).every(Boolean)) return;
    if (!me()) { endBattle(); overlay = null; return showJoin(); }
    if (!game || game.state === "lobby" || !game.startAt) {
      endBattle(); overlay = null;
      return showLobby();
    }
    if (isPlaying()) {
      if (overlay === "battle") return show("scrBattle");
      if (overlay === "caught") return show("scrCaught");
      if (overlay === "dex") return show("scrDex");
      return show("scrGame");
    }
    // tiden er gået
    endBattle();
    overlay = null;
    showEnd();
  }

  // ---------- tilmelding ----------
  let joinColor = localStorage.getItem("exj-color") || EXJ.TRAINER_COLORS[Math.floor(Math.random() * EXJ.TRAINER_COLORS.length)];
  function showJoin() {
    if (current !== "scrJoin") {
      $("jName").value = localStorage.getItem("exj-name") || "";
      renderJoinColors();
    }
    show("scrJoin");
  }
  function renderJoinColors() {
    $("jColors").innerHTML = EXJ.TRAINER_COLORS.map((c) => `<button data-c="${c}" style="background:${c}" class="${c === joinColor ? "on" : ""}"></button>`).join("");
    $("jColors").querySelectorAll("button").forEach((b) => (b.onclick = () => { joinColor = b.dataset.c; renderJoinColors(); }));
    $("jPreview").src = EXJ.trainerURL(joinColor, 6);
  }
  $("jBtn").onclick = async () => {
    const name = $("jName").value.trim();
    if (!name) return EXJ.toast("Skriv dit navn");
    localStorage.setItem("exj-name", name);
    localStorage.setItem("exj-color", joinColor);
    await Backend.set("players/" + pid, { name, color: joinColor, joined: Backend.now() });
  };
  $("jName").onkeydown = (e) => { if (e.key === "Enter") $("jBtn").click(); };

  // ---------- lobby ----------
  function showLobby() {
    const m = me();
    $("lAvatar").src = EXJ.trainerURL(m.color, 8);
    $("lName").textContent = m.name;
    const n = Object.keys(players).length;
    $("lCount").textContent = n + (n === 1 ? " træner" : " trænere") + " er klar";
    show("scrLobby");
  }

  // ---------- slut ----------
  function showEnd() {
    const ids = myCatches();
    $("eCount").textContent = ids.length + (ids.length === 1 ? " væsen" : " væsner");
    const html = ids.map((id) => EXJ.dexCardHTML(creatures[id], { scale: 3 })).join("");
    if ($("eList").dataset.h !== html) { $("eList").innerHTML = html; $("eList").dataset.h = html; }
    show("scrEnd");
  }

  // ---------- dex ----------
  function renderDex() {
    const ids = myCatches();
    $("dList").innerHTML = ids.length
      ? ids.map((id) => EXJ.dexCardHTML(creatures[id], { scale: 3 })).join("")
      : `<p class="muted" style="text-align:center">Du har ikke fanget nogen endnu. Gå ud i det høje græs!</p>`;
  }
  $("hDex").onclick = () => { renderDex(); overlay = "dex"; route(); };
  $("dClose").onclick = () => { overlay = null; route(); };

  // =========================================================
  //  VERDEN
  // =========================================================
  const cv = $("world");
  const ctx = cv.getContext("2d");
  let pos = { x: W.spawn.x, y: W.spawn.y }, dir = "down", walkT = 0, moving = false;
  let lastTile = "", encounterCooldown = 0, lastEmptyToast = 0, lastSent = 0, sentKey = "";
  const others = {}; // viste positioner af andre (interpoleret)

  function resetPosition() {
    pos = { x: W.spawn.x + (Math.random() - 0.5) * 2, y: W.spawn.y + (Math.random() - 0.5) * 1 };
  }
  resetPosition();

  // input
  const keys = {};
  window.addEventListener("keydown", (e) => { keys[e.key.toLowerCase()] = true; });
  window.addEventListener("keyup", (e) => { keys[e.key.toLowerCase()] = false; });
  let joy = null; // {id, ox, oy, dx, dy}
  const joyEl = $("joy"), knob = joyEl.querySelector(".knob");
  $("scrGame").addEventListener("pointerdown", (e) => {
    if (e.target.closest("button")) return;
    joy = { id: e.pointerId, ox: e.clientX, oy: e.clientY, dx: 0, dy: 0 };
    joyEl.style.left = e.clientX + "px";
    joyEl.style.top = e.clientY + "px";
    joyEl.classList.remove("hidden");
    knob.style.transform = "";
  });
  window.addEventListener("pointermove", (e) => {
    if (!joy || e.pointerId !== joy.id) return;
    let dx = e.clientX - joy.ox, dy = e.clientY - joy.oy;
    const d = Math.hypot(dx, dy), max = 50;
    if (d > max) { dx = (dx / d) * max; dy = (dy / d) * max; }
    joy.dx = dx / max; joy.dy = dy / max;
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
  });
  const endJoy = (e) => { if (joy && e.pointerId === joy.id) { joy = null; joyEl.classList.add("hidden"); } };
  window.addEventListener("pointerup", endJoy);
  window.addEventListener("pointercancel", endJoy);

  function inputVector() {
    let x = 0, y = 0;
    if (keys["arrowleft"] || keys["a"]) x -= 1;
    if (keys["arrowright"] || keys["d"]) x += 1;
    if (keys["arrowup"] || keys["w"]) y -= 1;
    if (keys["arrowdown"] || keys["s"]) y += 1;
    if (joy) { x += joy.dx; y += joy.dy; }
    const l = Math.hypot(x, y);
    if (l < 0.2) return { x: 0, y: 0 };
    if (l > 1) { x /= l; y /= l; }
    return { x, y };
  }

  const blocked = (x, y) => {
    const hw = 0.28, top = 0.18, bot = 0.05;
    return W.isSolid(Math.floor(x - hw), Math.floor(y - top)) || W.isSolid(Math.floor(x + hw), Math.floor(y - top)) ||
      W.isSolid(Math.floor(x - hw), Math.floor(y + bot)) || W.isSolid(Math.floor(x + hw), Math.floor(y + bot));
  };

  let loopOn = false, lastT = 0;
  function startLoop() {
    if (loopOn) return;
    loopOn = true;
    lastT = performance.now();
    requestAnimationFrame(frame);
  }
  function frame(t) {
    if (current !== "scrGame") { loopOn = false; joy = null; joyEl.classList.add("hidden"); return; }
    const dt = Math.min(0.05, (t - lastT) / 1000);
    lastT = t;
    update(dt);
    draw();
    requestAnimationFrame(frame);
  }

  function update(dt) {
    if (game && Backend.now() < game.startAt) return; // nedtælling før start
    const v = inputVector();
    moving = v.x !== 0 || v.y !== 0;
    const speed = 4.6;
    if (moving) {
      const nx = pos.x + v.x * speed * dt, ny = pos.y + v.y * speed * dt;
      if (!blocked(nx, pos.y)) pos.x = nx;
      if (!blocked(pos.x, ny)) pos.y = ny;
      dir = Math.abs(v.x) > Math.abs(v.y) ? (v.x < 0 ? "left" : "right") : v.y < 0 ? "up" : "down";
      walkT += dt * 8;
    }
    encounterCooldown -= dt;

    // nyt felt?
    const tx = Math.floor(pos.x), ty = Math.floor(pos.y), key = tx + "," + ty;
    if (key !== lastTile) {
      lastTile = key;
      if (W.isTall(tx, ty) && encounterCooldown <= 0 && Math.random() < 0.2) tryEncounter(W.zoneAt(tx, ty).id);
    }

    // send position
    const now = performance.now();
    const pk = pos.x.toFixed(1) + "," + pos.y.toFixed(1) + dir;
    if (now - lastSent > 300 && pk !== sentKey) {
      lastSent = now;
      sentKey = pk;
      Backend.set(`players/${pid}/pos`, { x: +pos.x.toFixed(2), y: +pos.y.toFixed(2), d: dir });
    }

    // interpolér andre
    for (const [id, p] of Object.entries(players)) {
      if (id === pid || !p.pos) continue;
      const o = others[id] || (others[id] = { x: p.pos.x, y: p.pos.y, t: 0 });
      const ddx = p.pos.x - o.x, ddy = p.pos.y - o.y;
      o.moving = Math.hypot(ddx, ddy) > 0.05;
      o.x += ddx * Math.min(1, dt * 8);
      o.y += ddy * Math.min(1, dt * 8);
      if (o.moving) o.t += dt * 8;
      o.d = p.pos.d || "down";
    }
  }

  function draw() {
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    const cw = cv.clientWidth, ch = cv.clientHeight;
    if (cv.width !== Math.round(cw * dpr) || cv.height !== Math.round(ch * dpr)) {
      cv.width = Math.round(cw * dpr);
      cv.height = Math.round(ch * dpr);
    }
    const Wd = cv.width, Hd = cv.height;
    const ts = Math.max(40, Math.min(64, cw / 8)) * dpr; // felt-størrelse på skærmen
    const k = ts / W.T;
    let camX = pos.x * ts - Wd / 2, camY = pos.y * ts - Hd / 2;
    camX = Math.max(0, Math.min(W.MW * ts - Wd, camX));
    camY = Math.max(0, Math.min(W.MH * ts - Hd, camY));
    if (W.MW * ts < Wd) camX = (W.MW * ts - Wd) / 2;
    if (W.MH * ts < Hd) camY = (W.MH * ts - Hd) / 2;

    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = "#14112b";
    ctx.fillRect(0, 0, Wd, Hd);
    ctx.drawImage(W.canvas, camX / k, camY / k, Wd / k, Hd / k, 0, 0, Wd, Hd);

    // figurer sorteret efter y
    const list = [];
    for (const [id, o] of Object.entries(others)) {
      const p = players[id];
      if (!p || !p.pos) continue;
      list.push({ x: o.x, y: o.y, color: p.color, name: p.name, d: o.d, f: o.moving ? Math.floor(o.t) : 0 });
    }
    list.push({ x: pos.x, y: pos.y, color: me() ? me().color : "#fff", name: null, d: dir, f: moving ? Math.floor(walkT) : 0, self: true });
    list.sort((a, b) => a.y - b.y);
    const s = (ts * 0.85) / 12;
    for (const e of list) {
      const sx = e.x * ts - camX, sy = e.y * ts - camY;
      EXJ.drawTrainer(ctx, sx - 6 * s, sy - 15 * s, s, e.color, e.d, e.f);
      // højt græs over benene
      if (W.isTall(Math.floor(e.x), Math.floor(e.y))) {
        ctx.fillStyle = "#3d9a3a";
        ctx.fillRect(sx - 6 * s, sy - 3.5 * s, 12 * s, 4.5 * s);
        ctx.fillStyle = "#2c7a2e";
        for (let i = 0; i < 4; i++) ctx.fillRect(sx - 5 * s + i * 3 * s, sy - 5 * s, s, 2 * s);
      }
      if (e.name) {
        ctx.font = `700 ${Math.round(11 * dpr)}px system-ui, sans-serif`;
        ctx.textAlign = "center";
        const tw = ctx.measureText(e.name).width + 8 * dpr;
        ctx.fillStyle = "rgba(27,27,47,.8)";
        ctx.fillRect(sx - tw / 2, sy - 17 * s - 14 * dpr, tw, 14 * dpr);
        ctx.fillStyle = "#fff";
        ctx.textBaseline = "middle";
        ctx.fillText(e.name, sx, sy - 17 * s - 7 * dpr);
      }
    }
  }

  // HUD og tid
  setInterval(() => {
    if (!game) return;
    if (game.state === "playing") {
      const left = endAt() - Backend.now();
      const toStart = game.startAt - Backend.now();
      $("hTimer").textContent = toStart > 0 ? "Klar … " + Math.ceil(toStart / 1000) : EXJ.fmtTime(left);
      $("hTimer").classList.toggle("low", left < 30000);
      if (left <= 0 && current !== "scrEnd" && me()) route();
    }
    if (current === "scrGame") {
      const z = W.zoneAt(Math.floor(pos.x), Math.floor(pos.y));
      const n = Object.keys(creatures).filter((id) => isUncaught(id) && locOf(id) === z.id).length;
      $("hZone").textContent = `📍 ${z.name} · ${n === 0 ? "ingen her" : n + " gemmer sig her"}`;
      $("hCount").textContent = myCatches().length;
    }
  }, 250);

  const validLoc = new Set(EXJ.LOCATIONS.map((l) => l.id));
  const locOf = (id) => (validLoc.has(creatures[id].location) ? creatures[id].location : "byen");

  // =========================================================
  //  KAMP
  // =========================================================
  let battle = null;

  function tryEncounter(zoneId) {
    const cands = Object.keys(creatures).filter((id) => isUncaught(id) && locOf(id) === zoneId);
    if (!cands.length) {
      if (performance.now() - lastEmptyToast > 6000) {
        lastEmptyToast = performance.now();
        EXJ.toast("Her er ikke flere væsner – prøv et andet område!");
      }
      return;
    }
    startBattle(pick(cands));
  }

  const NEUTRAL = [
    "kigger på sin telefon.",
    "spørger, hvad I egentlig er.",
    "går på toilettet med veninderne … og kommer tilbage.",
    "griner af din joke. Høfligt.",
    "bestiller en drink mere.",
    "tjekker, om du har set hendes story.",
    "siger, at hun egentlig skulle have været hjemme for længst.",
    "spørger, om du kan huske hendes navn.",
    "nævner sin ex. Igen.",
  ];
  const CHARM = [
    "Du giver hende et kompliment. Det virker! 💖",
    "Du byder på en drink. 🍸",
    "Du fortæller din bedste historie. Hun griner! 😂",
    "Du husker hendes navn! Point! ✨",
    "Du laver dine bedste dansemoves. 🕺",
    "Du spørger ind til hendes dag. Lytter faktisk. 👂",
  ];
  const EFFECTS = [
    { text: "Du er helt forvirret – vent 3 sekunder!", apply: (b) => (b.lock = 3) },
    { text: "Al din charme er væk!", apply: (b) => (b.charm = 0) },
    { text: "Hun kigger mod udgangen …", apply: (b) => (b.flee += 0.12) },
    { text: "Din næste Flirt-bold bliver sværere at ramme!", apply: (b) => (b.hard = true) },
    { text: "Du mister helt pusten – vent 4 sekunder!", apply: (b) => (b.lock = 4) },
  ];

  function setMsg(html) { $("bMsg").innerHTML = html; }
  function setActions(on) {
    $("bActions").classList.toggle("hidden", !on);
    ["aThrow", "aCharm", "aRun"].forEach((id) => ($(id).disabled = !on));
  }
  function renderHearts() {
    const b = battle;
    if (!b) return;
    $("bHearts").textContent = b.charm ? "Charme: " + "💖".repeat(b.charm) : "";
  }

  function startBattle(cid) {
    const c = creatures[cid];
    battle = { cid, c, charm: 0, flee: 0, hard: false, lock: 0, over: false };
    overlay = "battle";
    vibrate([60, 40, 60]);
    const fl = document.createElement("div");
    fl.className = "flash";
    document.body.appendChild(fl);
    setTimeout(() => fl.remove(), 1300);

    $("bName").textContent = c.name;
    $("bType").innerHTML = EXJ.typeBadge(c.type) + ` <span style="font-size:.85rem;font-weight:700">📍 ${EXJ.esc(EXJ.locById(c.location).short)}</span>`;
    const img = $("bFig");
    img.className = "pixel b-fig";
    img.src = EXJ.figureURL(c.figure, c.type, 8);
    void img.offsetWidth;
    img.classList.add("enter");
    $("bBall").className = "ball hidden";
    $("bTarget").classList.add("hidden");
    $("bContinue").classList.add("hidden");
    renderHearts();
    setMsg(`En vild <b>${EXJ.esc(c.name)}</b> dukkede op!`);
    setActions(true);
    route();
  }

  function finishBattle(msg) {
    if (!battle) return;
    battle.over = true;
    setActions(false);
    if (msg) setMsg(msg);
    $("bContinue").classList.remove("hidden");
  }
  $("bContinue").onclick = () => {
    battle = null;
    overlay = null;
    encounterCooldown = 1.5;
    route();
  };

  function endBattle() {
    if (battle) battle.over = true;
    battle = null;
    if (overlay === "battle" || overlay === "caught") overlay = null;
  }

  function onCaughtChange() {
    if (!battle || battle.over) return;
    const c = caught[battle.cid];
    if (c && c.by !== pid) {
      const who = players[c.by] ? players[c.by].name : "en anden";
      $("bFig").classList.add("flee");
      finishBattle(`Øv! <b>${EXJ.esc(battle.c.name)}</b> blev lige fanget af <b>${EXJ.esc(who)}</b>! 😱`);
    }
  }

  const alive = (b) => battle === b && !b.over;

  // Timing-spil: returnerer "perfect" | "good" | "miss"
  function aimGame(hard) {
    return new Promise((resolve) => {
      const tgt = $("bTarget"), ring = tgt.querySelector(".ring");
      tgt.classList.remove("hidden");
      const dur = hard ? 800 : 1300, start = performance.now(), base = 120;
      let done = false;
      const finish = (q) => {
        if (done) return;
        done = true;
        $("scrBattle").removeEventListener("pointerdown", onTap);
        tgt.classList.add("hidden");
        resolve(q);
      };
      const sizeAt = () => {
        const p = (performance.now() - start) / dur;
        return Math.max(0, 300 * (1 - p));
      };
      const onTap = (e) => {
        e.preventDefault();
        const d = Math.abs(sizeAt() - base) / base;
        finish(d < 0.12 ? "perfect" : d < 0.3 ? "good" : "miss");
      };
      setTimeout(() => $("scrBattle").addEventListener("pointerdown", onTap), 50);
      const step = () => {
        if (done) return;
        const s = sizeAt();
        ring.style.width = ring.style.height = s + "px";
        if (s <= 0) return finish("miss");
        requestAnimationFrame(step);
      };
      step();
    });
  }

  $("aThrow").onclick = async () => {
    const b = battle;
    if (!alive(b)) return;
    setActions(false);
    setMsg("Ram når den røde ring rammer den grønne cirkel! 👆");
    const q = await aimGame(b.hard);
    b.hard = false;
    if (!alive(b)) return;
    const ball = $("bBall"), fig = $("bFig");
    ball.className = "ball";
    void ball.offsetWidth;
    if (q === "miss") {
      ball.classList.add("miss");
      setMsg("Bolden fløj helt ved siden af! 🙈");
      await sleep(900);
      ball.className = "ball hidden";
      return creatureTurn(b);
    }
    ball.classList.add("throw");
    setMsg(q === "perfect" ? "PERFEKT kast! 🔥" : "Godt kast!");
    await sleep(650);
    if (!alive(b)) return;
    fig.classList.remove("enter");
    fig.classList.add("gone");
    const chance = Math.min(0.95, 0.3 + 0.12 * b.charm + (q === "perfect" ? 0.35 : 0.15));
    const success = Math.random() < chance;
    const wobbles = success ? 3 : 1 + Math.floor(Math.random() * 2);
    for (let i = 0; i < wobbles; i++) {
      await sleep(250);
      ball.classList.remove("throw", "wobble");
      void ball.offsetWidth;
      ball.classList.add("wobble");
      setMsg("." .repeat(i + 1));
      await sleep(700);
      if (!alive(b)) return;
    }
    if (success) {
      const ok = await Backend.claim("caught/" + b.cid, { by: pid, at: Backend.now() });
      if (!alive(b)) return;
      if (!ok) {
        const c = caught[b.cid];
        const who = c && players[c.by] ? players[c.by].name : "en anden";
        ball.className = "ball hidden";
        return finishBattle(`For sent! <b>${EXJ.esc(who)}</b> nåede at fange <b>${EXJ.esc(b.c.name)}</b> først! 😱`);
      }
      Backend.push("feed", { pid, cid: b.cid, at: Backend.now() });
      vibrate([100, 50, 200]);
      setMsg(`Yes! <b>${EXJ.esc(b.c.name)}</b> blev fanget! 🎉`);
      await sleep(1000);
      if (battle !== b) return;
      b.over = true;
      battle = null;
      $("cCard").innerHTML = EXJ.dexCardHTML(b.c, { scale: 4 });
      overlay = "caught";
      route();
      return;
    }
    ball.classList.add("burst");
    fig.classList.remove("gone");
    setMsg(pick(["Argh! Hun slap fri!", "Næsten! Hun brød ud!", "Nej! Hun er ikke klar til at blive fanget!"]));
    await sleep(1000);
    ball.className = "ball hidden";
    creatureTurn(b);
  };

  $("aCharm").onclick = async () => {
    const b = battle;
    if (!alive(b)) return;
    setActions(false);
    if (b.charm >= 3) setMsg("Du er allerede så charmerende, som du kan blive. Kast nu den bold! 😅");
    else { b.charm++; setMsg(pick(CHARM)); }
    renderHearts();
    await sleep(1300);
    creatureTurn(b);
  };

  $("aRun").onclick = async () => {
    const b = battle;
    if (!alive(b)) return;
    setActions(false);
    setMsg("Du trækker dig diskret ud af samtalen. 🏃");
    await sleep(900);
    if (battle === b) $("bContinue").click();
  };

  async function creatureTurn(b) {
    if (!alive(b)) return;
    const name = `<b>${EXJ.esc(b.c.name)}</b>`;
    if (Math.random() < 0.08 + b.flee) {
      $("bFig").classList.add("flee");
      return finishBattle(`${name} stak af! 💨`);
    }
    if (Math.random() < 0.45) {
      const sp = (b.c.special || "Specialangreb").toUpperCase();
      const eff = pick(EFFECTS);
      $("bFig").classList.remove("enter");
      void $("bFig").offsetWidth;
      $("bFig").classList.add("hit");
      vibrate(80);
      setMsg(`${name} bruger <b style="color:#ffd60a">${EXJ.esc(sp)}</b>!<br>${eff.text}`);
      eff.apply(b);
      renderHearts();
      await sleep(1600);
      $("bFig").classList.remove("hit");
    } else {
      setMsg(`${name} ${pick(NEUTRAL)}`);
      await sleep(1300);
    }
    if (!alive(b)) return;
    if (b.lock) {
      for (let i = b.lock; i > 0; i--) {
        setMsg(`Vent … ${i}`);
        await sleep(1000);
        if (!alive(b)) return;
      }
      b.lock = 0;
    }
    setMsg("Hvad vil du gøre?");
    setActions(true);
  }

  // ---------- fanget-skærm ----------
  $("cBtn").onclick = () => { overlay = null; encounterCooldown = 1.5; route(); };

  // hold skærmen tændt
  let wakeLock = null;
  async function keepAwake() {
    try { if ("wakeLock" in navigator && !wakeLock) { wakeLock = await navigator.wakeLock.request("screen"); wakeLock.addEventListener("release", () => (wakeLock = null)); } } catch (e) {}
  }
  document.addEventListener("pointerdown", keepAwake);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") keepAwake(); });

  // test-hjælp
  window.EXJ_DEBUG = { get pos() { return pos; }, set pos(p) { pos = p; }, startBattle, tryEncounter };
})();

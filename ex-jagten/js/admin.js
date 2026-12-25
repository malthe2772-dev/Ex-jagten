(function () {
  const $ = (id) => document.getElementById(id);
  let creatures = {};
  let editId = null;
  let fig = EXJ.defaultFigure();
  let settings = EXJ.settingsWithDefaults(null);

  // ---------- PIN ----------
  const unlock = () => {
    $("pinGate").classList.add("hidden");
    $("app").classList.remove("hidden");
    start();
  };
  if (sessionStorage.getItem("exj-admin") === "1") unlock();
  $("pinBtn").onclick = () => {
    if ($("pin").value === String(EXJ_CONFIG.adminPin)) {
      sessionStorage.setItem("exj-admin", "1");
      unlock();
    } else EXJ.toast("Forkert kode");
  };
  $("pin").onkeydown = (e) => { if (e.key === "Enter") $("pinBtn").click(); };

  // ---------- liste ----------
  function start() {
    Backend.on("creatures", (v) => {
      creatures = v || {};
      renderList();
    });
    Backend.on("settings", (v) => {
      settings = EXJ.settingsWithDefaults(v);
      renderSettings();
    });
  }

  function renderList() {
    const ids = Object.keys(creatures).sort((a, b) => (creatures[a].name || "").localeCompare(creatures[b].name || "", "da"));
    $("count").textContent = ids.length;
    $("empty").classList.toggle("hidden", ids.length > 0);
    $("list").innerHTML = ids
      .map((id) => {
        const c = creatures[id];
        return `<div class="cr" data-id="${id}">
          <img class="pixel" src="${EXJ.figureURL(c.figure, c.type, 3)}" width="96" height="120" alt="">
          <div class="n">${EXJ.esc(c.name)}</div>
          ${EXJ.typeBadge(c.type)}
          <select class="quick-rar" data-id="${id}">${EXJ.RARITIES.map((r) => `<option value="${r.id}" ${EXJ.rarityOf(c) === r.id ? "selected" : ""}>${r.emoji} ${r.name}</option>`).join("")}</select>
          <div class="l">📍 ${EXJ.esc(EXJ.locById(c.location).short)}${EXJ.isValidLoc(c.location) ? "" : ` <b style="color:#ff9f1c" title="Gammelt findested – vælg et nyt">⚠️</b>`}</div>
        </div>`;
      })
      .join("");
    $("list").querySelectorAll(".cr").forEach((el) => (el.onclick = (e) => { if (!e.target.closest("select")) openEditor(el.dataset.id); }));
    $("list").querySelectorAll(".quick-rar").forEach((sel) => (sel.onchange = async () => {
      await Backend.set("creatures/" + sel.dataset.id + "/rarity", sel.value);
      EXJ.toast(creatures[sel.dataset.id].name + ": " + EXJ.rarityInfo(sel.value).name);
    }));
    const cnt = EXJ.RARITIES.map((r) => `${r.emoji} ${Object.values(creatures).filter((c) => EXJ.rarityOf(c) === r.id).length}`).join(" · ");
    $("rarSummary").textContent = cnt;
    updateCounts();
  }


  // ---------- indstillinger ----------
  function updateCounts() {
    document.querySelectorAll(".rar-count").forEach((td) => (td.textContent = Object.values(creatures).filter((c) => EXJ.rarityOf(c) === td.dataset.r).length + " væsner"));
  }
  function renderSettings() {
    $("rarityRows").innerHTML = EXJ.RARITIES.map((r) => `<tr>
      <td style="color:${r.color};font-weight:800">${r.emoji} ${r.name}</td>
      <td><div class="pct"><input type="number" min="0" max="100" data-r="${r.id}" data-f="chance" value="${settings.rarity[r.id].chance}"> %</div></td>
      <td><input type="number" min="0" max="100" data-r="${r.id}" data-f="points" value="${settings.rarity[r.id].points}"></td>
      <td class="muted rar-count" data-r="${r.id}"></td></tr>`).join("");
    updateCounts();
    $("sEnc").value = settings.encounterRate;
    $("sSong").value = settings.winnerSong || "";
    $("sSongStart").value = settings.winnerSongStart || 0;
    songHint();
    $("sMid").value = settings.midBonus;
    $("sPerfect").value = settings.perfectBonus;
    $("sWrong").value = settings.wrongFlee;
    $("sMiss").value = settings.missFlee;
    $("sTurn").value = settings.turnFlee;
  }
  $("saveSettings").onclick = async () => {
    const out = { rarity: {}, midBonus: +$("sMid").value, perfectBonus: +$("sPerfect").value, wrongFlee: +$("sWrong").value, missFlee: +$("sMiss").value, turnFlee: +$("sTurn").value,
      encounterRate: +$("sEnc").value, winnerSong: $("sSong").value.trim(), winnerSongStart: +$("sSongStart").value || 0 };
    $("rarityRows").querySelectorAll("input").forEach((i) => {
      out.rarity[i.dataset.r] = out.rarity[i.dataset.r] || {};
      out.rarity[i.dataset.r][i.dataset.f] = +i.value;
    });
    await Backend.set("settings", EXJ.settingsWithDefaults(out));
    EXJ.toast("Indstillinger gemt");
  };
  $("resetSettings").onclick = async () => {
    if (!confirm("Gendan standardindstillinger?")) return;
    await Backend.set("settings", EXJ.DEFAULT_SETTINGS);
  };

  // ---------- editor ----------
  $("fLoc").innerHTML = EXJ.LOCATIONS.map((l) => `<option value="${l.id}">${EXJ.esc(l.short)} (${EXJ.esc(l.name)})</option>`).join("");
  function songHint() {
    const y = EXJ.parseYouTube($("sSong").value);
    $("songHint").innerHTML = !$("sSong").value.trim() ? "Intet link – der spilles en fanfare i stedet."
      : y ? `✅ YouTube-video fundet. <a href="https://www.youtube.com/watch?v=${y.id}" target="_blank" rel="noopener">Åbn og tjek den</a>`
      : `⚠️ Kunne ikke genkende linket. Kopiér linket fra YouTube (fx https://www.youtube.com/watch?v=...).`;
    if (y && y.start && !+$("sSongStart").value) $("sSongStart").value = y.start;
  }
  $("sSong").oninput = songHint;

  $("fRarity").innerHTML = EXJ.RARITIES.map((r) => `<option value="${r.id}">${r.emoji} ${r.name}</option>`).join("");
  const animOpts = `<option value="auto">✨ Automatisk</option>` + EXJ.ANIMS.map((a) => `<option value="${a.id}">${a.emoji} ${EXJ.esc(a.name)}</option>`).join("");
  $("charmRows").innerHTML = [0, 1, 2].map((i) => `<div class="charm-row">
      <input id="cText${i}" maxlength="50" placeholder="${["Fx Byd på en kebab", "Fx Foreslå Netflix", "Fx Spørg om hendes veninde"][i]}">
      <select id="cEff${i}"><option value="right">✅ Rigtigt</option><option value="mid">➖ Middel</option><option value="wrong">❌ Forkert</option></select>
      <select id="cAnim${i}">${animOpts}</select>
    </div>`).join("");
  function updateRarityHint() {
    const r = EXJ.rarityInfo($("fRarity").value);
    const s = settings.rarity[r.id];
    $("rarityHint").innerHTML = `<b style="color:${r.color}">${r.emoji} ${r.name}</b> · ${s.chance} % fangstchance uden charme · ${s.points} point`;
  }
  $("fRarity").onchange = updateRarityHint;
  [0, 1, 2].forEach((i) => ($("cText" + i).oninput = () => {
    const sel = $("cAnim" + i);
    if (sel.dataset.manual) return;
    sel.value = EXJ.animFor({ text: $("cText" + i).value }).id;
  }));
  [0, 1, 2].forEach((i) => ($("cAnim" + i).onchange = () => ($("cAnim" + i).dataset.manual = $("cAnim" + i).value === "auto" ? "" : "1")));

  $("fType").innerHTML = EXJ.TYPES.map((t) => `<option value="${t.id}">${t.emoji} ${EXJ.esc(t.name)}</option>`).join("");

  function chips(elId, options, key) {
    const el = $(elId);
    el.innerHTML = options.map((o) => `<button type="button" class="chip" data-v="${o.id}">${EXJ.esc(o.name)}</button>`).join("");
    el.querySelectorAll("button").forEach((b) => (b.onclick = () => { fig[key] = b.dataset.v; refresh(); }));
  }
  function swatches(elId, colors, key) {
    const el = $(elId);
    el.innerHTML = colors.map((c) => `<button type="button" class="sw" data-v="${c}" style="background:${c}"></button>`).join("");
    el.querySelectorAll("button").forEach((b) => (b.onclick = () => { fig[key] = b.dataset.v; refresh(); }));
  }
  chips("cHair", EXJ.FIG.hairStyles, "hair");
  swatches("cHairColor", EXJ.FIG.hairColors, "hairColor");
  swatches("cSkin", EXJ.FIG.skins, "skin");
  chips("cOutfit", EXJ.FIG.outfits, "outfit");
  swatches("cOutfitColor", EXJ.FIG.outfitColors, "outfitColor");
  chips("cItem", EXJ.FIG.items, "item");
  chips("cAcc", EXJ.FIG.accessories, "accessory");

  const keyFor = { cHair: "hair", cHairColor: "hairColor", cSkin: "skin", cOutfit: "outfit", cOutfitColor: "outfitColor", cItem: "item", cAcc: "accessory" };
  function refresh() {
    for (const [elId, key] of Object.entries(keyFor))
      $(elId).querySelectorAll("button").forEach((b) => b.classList.toggle("on", b.dataset.v === fig[key]));
    EXJ.drawFigure($("prev"), fig, $("fType").value, 8);
  }
  $("fType").onchange = refresh;
  $("randFig").onclick = () => { fig = EXJ.randomFigure(); refresh(); };

  function openEditor(id) {
    editId = id || null;
    const c = id ? creatures[id] : { location: EXJ.LOCATIONS[0].id, type: EXJ.TYPES[0].id, figure: EXJ.defaultFigure() };
    $("edTitle").textContent = id ? "Redigér væsen" : "Nyt væsen";
    $("fName").value = c.name || "";
    $("fLoc").value = EXJ.normLoc(c.location);
    $("fType").value = c.type;
    $("fDur").value = c.duration || "";
    $("fSpec").value = c.special || "";
    $("fDex").value = c.dex || "";
    $("fRarity").value = EXJ.rarityOf(c);
    const ch = c.charms || [];
    const effDefault = ["right", "mid", "wrong"];
    [0, 1, 2].forEach((i) => {
      const x = ch[i] || {};
      $("cText" + i).value = x.text || "";
      $("cEff" + i).value = x.effect || effDefault[i];
      $("cAnim" + i).value = x.anim && x.anim !== "auto" ? x.anim : x.text ? EXJ.animFor(x).id : "auto";
      $("cAnim" + i).dataset.manual = x.anim && x.anim !== "auto" ? "1" : "";
    });
    fig = Object.assign(EXJ.defaultFigure(), c.figure || {});
    updateRarityHint();
    $("delBtn").classList.toggle("hidden", !id);
    $("modal").classList.remove("hidden");
    refresh();
    if (!id) setTimeout(() => $("fName").focus(), 50);
  }
  const closeEditor = () => $("modal").classList.add("hidden");

  $("newBtn").onclick = () => openEditor(null);
  $("cancelBtn").onclick = closeEditor;
  $("saveBtn").onclick = async () => {
    const name = $("fName").value.trim();
    if (!name) return EXJ.toast("Skriv et navn");
    const data = {
      name,
      location: $("fLoc").value,
      type: $("fType").value,
      duration: $("fDur").value.trim(),
      special: $("fSpec").value.trim(),
      dex: $("fDex").value.trim(),
      rarity: $("fRarity").value,
      charms: [0, 1, 2]
        .map((i) => ({ text: $("cText" + i).value.trim(), effect: $("cEff" + i).value, anim: $("cAnim" + i).dataset.manual ? $("cAnim" + i).value : "auto" }))
        .filter((x) => x.text),
      figure: fig,
    };
    if (editId) await Backend.set("creatures/" + editId, data);
    else await Backend.push("creatures", data);
    closeEditor();
    EXJ.toast("Gemt: " + name);
  };
  $("delBtn").onclick = async () => {
    if (!editId) return;
    if (!confirm("Slet " + creatures[editId].name + "?")) return;
    await Backend.remove("creatures/" + editId);
    closeEditor();
  };

  // ---------- værktøjer ----------
  $("exportBtn").onclick = () => {
    const blob = new Blob([JSON.stringify({ creatures, settings }, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "ex-jagten-backup.json";
    a.click();
  };
  $("importBtn").onclick = () => $("importFile").click();
  $("importFile").onchange = async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    try {
      const data = JSON.parse(await f.text());
      const list = data.creatures || {};
      const n = Object.keys(list).length;
      if (!confirm(`Hent ${n} væsner fra backup? Væsner med samme ID bliver overskrevet.`)) return;
      await Backend.update("creatures", list);
      if (data.settings) await Backend.set("settings", EXJ.settingsWithDefaults(data.settings));
      EXJ.toast(n + " væsner hentet");
    } catch (err) {
      alert("Kunne ikke læse filen: " + err.message);
    }
    e.target.value = "";
  };
  $("sampleBtn").onclick = async () => {
    for (const c of EXJ.sampleCreatures()) await Backend.push("creatures", c);
    EXJ.toast("12 testvæsner indsat");
  };
  $("delTestBtn").onclick = async () => {
    const ids = Object.keys(creatures).filter((id) => /^Test-/.test(creatures[id].name || ""));
    if (!ids.length) return EXJ.toast("Ingen testvæsner");
    if (!confirm(`Slet ${ids.length} testvæsner?`)) return;
    const upd = {};
    ids.forEach((id) => (upd[id] = null));
    await Backend.update("creatures", upd);
  };
  $("resetGameBtn").onclick = async () => {
    if (!confirm("Nulstil spillet? Alle spillere og fangster slettes (væsnerne bliver).")) return;
    await EXJ.resetGame(true);
    EXJ.toast("Spillet er nulstillet");
  };
})();

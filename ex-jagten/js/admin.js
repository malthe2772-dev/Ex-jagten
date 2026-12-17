(function () {
  const $ = (id) => document.getElementById(id);
  let creatures = {};
  let editId = null;
  let fig = EXJ.defaultFigure();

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
          <div class="l">📍 ${EXJ.esc(EXJ.locById(c.location).short)}</div>
        </div>`;
      })
      .join("");
    $("list").querySelectorAll(".cr").forEach((el) => (el.onclick = () => openEditor(el.dataset.id)));
  }

  // ---------- editor ----------
  $("fLoc").innerHTML = EXJ.LOCATIONS.map((l) => `<option value="${l.id}">${EXJ.esc(l.short)} (${EXJ.esc(l.name)})</option>`).join("");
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
    $("fLoc").value = c.location;
    $("fType").value = c.type;
    $("fDur").value = c.duration || "";
    $("fSpec").value = c.special || "";
    $("fDex").value = c.dex || "";
    fig = Object.assign(EXJ.defaultFigure(), c.figure || {});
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
    const blob = new Blob([JSON.stringify({ creatures }, null, 2)], { type: "application/json" });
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

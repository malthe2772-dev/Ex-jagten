// =============================================================
//  FASTE DATA: typer, findesteder, figur-muligheder
// =============================================================
window.EXJ = window.EXJ || {};

EXJ.TITLE = "Ex-Jagten";
EXJ.BALL = "Flirt-bold";
EXJ.DEX = "Ex-Dex";

// Typer. "twist" styrer hvordan figuren ændres (se figure.js)
EXJ.TYPES = [
  { id: "kaos", name: "Kaos", color: "#ff4d6d", emoji: "⚡" },
  { id: "sofa", name: "Sofa", color: "#8d6e63", emoji: "🛋️" },
  { id: "wifey", name: "Wifeymaterial", color: "#f7c948", emoji: "💍" },
  { id: "drama", name: "Drama", color: "#7b5cff", emoji: "🎭" },
  { id: "mystisk", name: "Mystisk", color: "#3a3f8f", emoji: "🔮" },
  { id: "fitness", name: "Fitness", color: "#2ec4b6", emoji: "💪" },
  { id: "festdyr", name: "Festdyr", color: "#ff9f1c", emoji: "🎉" },
];

// Findesteder = områder i verdenen. gx/gy = placering i 3x3-gitteret.
EXJ.LOCATIONS = [
  { id: "skole", name: "Folkeskolen", short: "Folkeskolen", sign: "FOLKESKOLEN", gx: 0, gy: 0 },
  { id: "festival", name: "Festivalpladsen", short: "Festival", sign: "FESTIVAL", gx: 1, gy: 0 },
  { id: "app", name: "Swipe-skoven", short: "Swipe-skoven", sign: "SWIPE-SKOVEN", gx: 0, gy: 1 },
  { id: "bar", name: "East End – baren", short: "East End – baren", sign: "EAST END BAR", gx: 1, gy: 1 },
  { id: "dans", name: "East End – dansegulvet", short: "East End – dansegulvet", sign: "DANSEGULVET", gx: 2, gy: 1 },
  { id: "aarhus", name: "Aarhus", short: "Aarhus", sign: "AARHUS", gx: 1, gy: 2 },
  { id: "insta", name: "Insta-parken", short: "Insta", sign: "INSTA-PARKEN", gx: 2, gy: 2 },
];
EXJ.START_LOC = "bar";
// Gamle findesteder fra første version flyttes automatisk
EXJ.LEGACY_LOC = { byen: "bar", fest: "dans", strand: "bar", ferie: "bar", fitness: "bar", arbejde: "bar" };
EXJ.isValidLoc = (id) => EXJ.LOCATIONS.some((l) => l.id === id);
EXJ.normLoc = (id) => (EXJ.isValidLoc(id) ? id : EXJ.LEGACY_LOC[id] || EXJ.START_LOC);

EXJ.typeById = (id) => EXJ.TYPES.find((t) => t.id === id) || { id, name: id || "?", color: "#999", emoji: "✨" };
EXJ.locById = (id) => EXJ.LOCATIONS.find((l) => l.id === EXJ.normLoc(id));

// Figur-muligheder
EXJ.FIG = {
  hairStyles: [
    { id: "long", name: "Langt" },
    { id: "bob", name: "Page" },
    { id: "pony", name: "Hestehale" },
    { id: "bun", name: "Knold" },
    { id: "curly", name: "Krøller" },
    { id: "short", name: "Kort" },
    { id: "braids", name: "Fletninger" },
  ],
  hairColors: ["#f3d27a", "#d9a441", "#a0522d", "#5a3a22", "#2b1d14", "#111111", "#c0392b", "#e67e22", "#d8d8d8", "#ff7eb6", "#7b5cff", "#3aa0ff"],
  skins: ["#ffe0c7", "#f6cfae", "#e8b48f", "#c98e63", "#9b6640", "#6b4428"],
  outfits: [
    { id: "dress", name: "Festkjole" },
    { id: "sport", name: "Træningstøj" },
    { id: "festival", name: "Festivaltøj" },
    { id: "hoodie", name: "Hoodie" },
    { id: "jeans", name: "Top & jeans" },
    { id: "blazer", name: "Blazer" },
  ],
  outfitColors: ["#e63946", "#ff7eb6", "#ffb703", "#2a9d8f", "#3a86ff", "#7b2cbf", "#111111", "#ffffff", "#8d99ae", "#6a994e"],
  items: [
    { id: "none", name: "Ingen" },
    { id: "wine", name: "Vinglas" },
    { id: "beer", name: "Øl" },
    { id: "kebab", name: "Kebab" },
    { id: "phone", name: "Telefon" },
    { id: "coffee", name: "Kaffe" },
    { id: "bag", name: "Håndtaske" },
    { id: "yoga", name: "Yogamåtte" },
    { id: "shot", name: "Shot" },
  ],
  accessories: [
    { id: "none", name: "Ingen" },
    { id: "glasses", name: "Briller" },
    { id: "sunglasses", name: "Solbriller" },
    { id: "earrings", name: "Øreringe" },
    { id: "bow", name: "Sløjfe" },
    { id: "cap", name: "Kasket" },
  ],
};

EXJ.defaultFigure = () => ({
  hair: "long",
  hairColor: EXJ.FIG.hairColors[3],
  skin: EXJ.FIG.skins[1],
  outfit: "dress",
  outfitColor: EXJ.FIG.outfitColors[0],
  item: "none",
  accessory: "none",
});

EXJ.randomFigure = () => {
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  return {
    hair: pick(EXJ.FIG.hairStyles).id,
    hairColor: pick(EXJ.FIG.hairColors),
    skin: pick(EXJ.FIG.skins),
    outfit: pick(EXJ.FIG.outfits).id,
    outfitColor: pick(EXJ.FIG.outfitColors),
    item: pick(EXJ.FIG.items).id,
    accessory: pick(EXJ.FIG.accessories).id,
  };
};

// Trænerfarver (spillernes egne figurer)
EXJ.TRAINER_COLORS = ["#e63946", "#3a86ff", "#2a9d8f", "#ffb703", "#7b2cbf", "#ff7eb6", "#fb5607", "#111111", "#6a994e", "#00b4d8"];

// Hjælpere
EXJ.esc = (s) =>
  String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

EXJ.fmtTime = (ms) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
};

// Basis-URL (mappen hvor spillet ligger)
EXJ.baseUrl = () => location.href.replace(/[?#].*$/, "").replace(/[^/]*$/, "");

// Testvæsner til prøvekørsel
EXJ.sampleCreatures = () => {
  const names = ["Test-Anna", "Test-Bella", "Test-Cille", "Test-Dorthe", "Test-Emma", "Test-Freja", "Test-Gry", "Test-Hanne", "Test-Ida", "Test-Julie", "Test-Karla", "Test-Lise"];
  const specials = ["Ghoster en", "Svarer efter 4 dage", "Skælder ud", "Sender lange beskeder", "Læst kl. 02:14", "'Vi skal snakke'"];
  const durs = ["En kebab og en nat", "2 uger", "3 år", "Én festival", "Et halvt år"];
  const texts = [
    "Når denne art først ses, mister hannen al dømmekraft.",
    "Kendt for at forsvinde sporløst kl. 05:00.",
    "Lever primært af rosé og drama.",
    "Ses sjældent uden for sit naturlige habitat: sofaen.",
  ];
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  return names.map((n) => ({
    name: n,
    location: pick(EXJ.LOCATIONS).id,
    type: pick(EXJ.TYPES).id,
    duration: pick(durs),
    special: pick(specials),
    dex: pick(texts),
    figure: EXJ.randomFigure(),
  }));
};

// =============================================================
//  SJÆLDENHED, INDSTILLINGER OG CHARME
// =============================================================
EXJ.RARITIES = [
  { id: "common", name: "Almindelig", color: "#adb5bd", emoji: "⚪" },
  { id: "rare", name: "Sjælden", color: "#3a86ff", emoji: "🔵" },
  { id: "epic", name: "Episk", color: "#9d4edd", emoji: "🟣" },
  { id: "legendary", name: "Legendarisk", color: "#ffd60a", emoji: "🟡" },
];
EXJ.rarityInfo = (id) => EXJ.RARITIES.find((r) => r.id === id) || EXJ.RARITIES[0];

// Standard-indstillinger (kan ændres på admin-siden)
EXJ.DEFAULT_SETTINGS = {
  rarity: {
    common: { chance: 50, points: 1 },
    rare: { chance: 35, points: 2 },
    epic: { chance: 20, points: 3 },
    legendary: { chance: 8, points: 5 },
  },
  midBonus: 10,     // middelsvar: + procentpoint
  wrongFlee: 50,    // forkert svar: chance (%) for at hun stikker af
  missFlee: 70,     // kast ved siden af: chance (%) for at hun stikker af
  perfectBonus: 10, // perfekt timing: + procentpoint
  turnFlee: 8,      // almindelig chance (%) for at hun stikker af efter hver tur
  encounterRate: 20, // chance (%) for kamp pr. skridt i højt græs
  winnerSong: "",   // YouTube-link til vindersangen
  winnerSongStart: 0, // start sangen ved sekund
};
EXJ.settingsWithDefaults = (s) => {
  const d = JSON.parse(JSON.stringify(EXJ.DEFAULT_SETTINGS));
  s = s || {};
  for (const k of Object.keys(d)) {
    if (k === "rarity" || s[k] == null) continue;
    if (typeof d[k] === "string") d[k] = String(s[k]);
    else if (!isNaN(+s[k])) d[k] = +s[k];
  }
  for (const r of Object.keys(d.rarity))
    for (const f of ["chance", "points"]) {
      const v = s.rarity && s.rarity[r] && s.rarity[r][f];
      if (v != null && !isNaN(+v)) d.rarity[r][f] = +v;
    }
  return d;
};

// Sjældenhed vælges manuelt pr. væsen (standard: Almindelig)
EXJ.rarityOf = (c) => (c && EXJ.RARITIES.some((r) => r.id === c.rarity) ? c.rarity : "common");

// YouTube-link -> { id, start }
EXJ.parseYouTube = (url) => {
  if (!url) return null;
  const m = String(url).match(/(?:youtu\.be\/|[?&]v=|\/embed\/|\/shorts\/|\/live\/)([A-Za-z0-9_-]{11})/);
  if (!m) return null;
  const t = String(url).match(/[?&#](?:t|start)=(?:(\d+)m)?(\d+)s?/);
  return { id: m[1], start: t ? (+(t[1] || 0)) * 60 + +t[2] : 0 };
};

// Animationer til charme-svar
EXJ.ANIMS = [
  { id: "kebab", name: "Kebab", emoji: "🥙", re: /kebab|shawarma|durum|dürüm|pita/ },
  { id: "drink", name: "Drink", emoji: "🍸", re: /drink|cocktail|mojito|gin|vodka|mai tai/ },
  { id: "beer", name: "Øl", emoji: "🍺", re: /øl|bajer|beer|fadøl/ },
  { id: "wine", name: "Vin / bobler", emoji: "🍷", re: /vin|rosé|champagne|bobler|prosecco/ },
  { id: "shot", name: "Shot", emoji: "🥃", re: /shot|tequila|jäger|jager|snaps|fisk/ },
  { id: "netflix", name: "Netflix / film", emoji: "📺", re: /netflix|film|serie|hygge|sofa|hbo/ },
  { id: "flowers", name: "Blomster", emoji: "💐", re: /blomst|buket/ },
  { id: "rose", name: "Rose", emoji: "🌹", re: /rose/ },
  { id: "pizza", name: "Pizza", emoji: "🍕", re: /pizza/ },
  { id: "burger", name: "Burger / mad", emoji: "🍔", re: /burger|mcd|mad|pomfrit/ },
  { id: "sushi", name: "Sushi", emoji: "🍣", re: /sushi/ },
  { id: "dinner", name: "Middag", emoji: "🍽️", re: /middag|restaurant|date/ },
  { id: "coffee", name: "Kaffe", emoji: "☕", re: /kaffe|latte|cafe|café/ },
  { id: "chocolate", name: "Chokolade / slik", emoji: "🍫", re: /chokolade|slik/ },
  { id: "cake", name: "Kage", emoji: "🎂", re: /kage/ },
  { id: "shake", name: "Proteinshake", emoji: "🥤", re: /shake|protein/ },
  { id: "dance", name: "Dans", emoji: "🕺", re: /dans/ },
  { id: "music", name: "Musik", emoji: "🎵", re: /musik|sang|synge|spotify|playlist/ },
  { id: "sms", name: "Besked / sms", emoji: "📱", re: /sms|besked|snap|skriv|tinder|insta/ },
  { id: "gift", name: "Gave", emoji: "🎁", re: /gave/ },
  { id: "ring", name: "Ring", emoji: "💍", re: /ring|fri |frieri|gift/ },
  { id: "kiss", name: "Kys", emoji: "💋", re: /kys/ },
  { id: "joke", name: "Joke", emoji: "😂", re: /joke|grin|sjov|vittighed/ },
  { id: "party", name: "Fest", emoji: "🎉", re: /fest|party|byen/ },
  { id: "taxi", name: "Taxa", emoji: "🚕", re: /taxa|taxi|uber/ },
  { id: "money", name: "Penge", emoji: "💸", re: /penge|betal|spender|giver/ },
  { id: "muscle", name: "Muskler / træning", emoji: "💪", re: /muskel|træn|form|gym|fitness/ },
  { id: "run", name: "Løb", emoji: "🏃", re: /løb/ },
  { id: "moon", name: "Hjem og sove", emoji: "🌙", re: /hjem|sove|seng|godnat/ },
  { id: "ear", name: "Lytte", emoji: "👂", re: /lyt/ },
  { id: "dog", name: "Hund", emoji: "🐶", re: /hund|hvalp/ },
  { id: "car", name: "Bil", emoji: "🚗", re: /bil|kør/ },
  { id: "question", name: "Spørgsmål", emoji: "❓", re: /spørg/ },
  { id: "heart", name: "Hjerter / kompliment", emoji: "💖", re: /kompliment|smuk|flot|lækker|ros |sød/ },
];
EXJ.animById = (id) => EXJ.ANIMS.find((a) => a.id === id);
EXJ.animFor = (charm) => {
  if (charm && charm.anim && charm.anim !== "auto" && EXJ.animById(charm.anim)) return EXJ.animById(charm.anim);
  const t = ((charm && charm.text) || "").toLowerCase();
  return EXJ.ANIMS.find((a) => a.re.test(t)) || EXJ.animById("heart");
};

// Standard-charmesvar pr. type (bruges hvis du ikke selv har skrevet nogen)
EXJ.DEFAULT_CHARMS = {
  kaos: [["Byd på shots", "right"], ["Foreslå en efterfest", "mid"], ["Foreslå en rolig aften hjemme", "wrong"]],
  sofa: [["Foreslå Netflix og hygge", "right"], ["Bestil en pizza", "mid"], ["Inviter med til løb kl. 6", "wrong"]],
  wifey: [["Giv hende blomster", "right"], ["Inviter på middag", "mid"], ["Spørg om hun har en single veninde", "wrong"]],
  drama: [["Lyt til hele historien", "right"], ["Byd på et glas vin", "mid"], ["Sig 'slap nu af'", "wrong"]],
  mystisk: [["Send en kryptisk besked", "right"], ["Byd på en kaffe", "mid"], ["Stil 20 spørgsmål", "wrong"]],
  fitness: [["Giv hende en proteinshake", "right"], ["Ros hendes form", "mid"], ["Byd på en kebab", "wrong"]],
  festdyr: [["Byd op til dans", "right"], ["Byd på en drink", "mid"], ["Foreslå at gå hjem og sove", "wrong"]],
};
EXJ.charmsOf = (c) => {
  const own = (c.charms || []).filter((x) => x && x.text && x.text.trim());
  if (own.length) return own;
  const d = EXJ.DEFAULT_CHARMS[c.type] || EXJ.DEFAULT_CHARMS.festdyr;
  return d.map(([text, effect]) => ({ text, effect, anim: "auto" }));
};

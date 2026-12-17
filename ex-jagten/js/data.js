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

// Findesteder = områder i verdenen. Rækkefølge = 3x3-gitter på kortet.
EXJ.LOCATIONS = [
  { id: "strand", name: "Stranden", short: "Strand" },
  { id: "festival", name: "Festivalpladsen", short: "Festival" },
  { id: "ferie", name: "Ferieøen", short: "Ferie" },
  { id: "bar", name: "Baren", short: "Bar" },
  { id: "byen", name: "Byen", short: "Byen" },
  { id: "fitness", name: "Fitnesscentret", short: "Fitness" },
  { id: "fest", name: "Festen", short: "Fest" },
  { id: "arbejde", name: "Arbejdet", short: "Arbejde" },
  { id: "app", name: "Swipe-skoven", short: "Dating-app" },
];

EXJ.typeById = (id) => EXJ.TYPES.find((t) => t.id === id) || { id, name: id || "?", color: "#999", emoji: "✨" };
EXJ.locById = (id) => EXJ.LOCATIONS.find((l) => l.id === id) || { id, name: id || "?", short: id || "?" };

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

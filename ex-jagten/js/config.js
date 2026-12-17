// =============================================================
//  INDSTILLINGER
// =============================================================
// Når Firebase er sat op, indsættes konfigurationen herunder.
// Så længe den er tom (null), kører spillet i "lokal testtilstand",
// hvor det kun virker i faner i den samme browser.
window.EXJ_CONFIG = {
  firebase: null,
  // Eksempel:
  // firebase: {
  //   apiKey: "...",
  //   authDomain: "...firebaseapp.com",
  //   databaseURL: "https://...firebasedatabase.app",
  //   projectId: "...",
  //   appId: "..."
  // },

  // Kode til admin-siden (hvor væsnerne skrives ind)
  adminPin: "2027",

  // Spillets længde i sekunder (kan også ændres på tv-skærmen)
  defaultDuration: 300
};

// =============================================================
//  INDSTILLINGER
// =============================================================
// Når Firebase er sat op, indsættes konfigurationen herunder.
// Så længe den er tom (null), kører spillet i "lokal testtilstand",
// hvor det kun virker i faner i den samme browser.
window.EXJ_CONFIG = {
  firebase: {
    apiKey: "AIzaSyA6GHmNIuQtSeaYnnpYByy1GfjCn_-C9KI",
    authDomain: "ex-jagten.firebaseapp.com",
    databaseURL: "https://ex-jagten-default-rtdb.europe-west1.firebasedatabase.app",
    projectId: "ex-jagten",
    storageBucket: "ex-jagten.firebasestorage.app",
    messagingSenderId: "380139220781",
    appId: "1:380139220781:web:811ae24863fc3a124aada4"
  },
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

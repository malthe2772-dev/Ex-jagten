# Ex-Jagten

Nytårsspil til telefoner: Fang flest væsner på 5 minutter og bliv årets mestertræner.

## Sider

| Side | Bruges af |
|---|---|
| `tv.html` | Computeren koblet til tv'et: QR-kode, nedtælling, stilling, præsentation og kåring |
| `play.html` | Telefonerne (åbnes via QR-koden på tv'et) |
| `admin.html` | Dig: Her skrives væsnerne ind (kode står i `js/config.js`) |

## Lokal testtilstand

Så længe `firebase` i `js/config.js` er `null`, kører spillet i lokal testtilstand.
Det virker kun i faner i samme browser, men er nok til at prøve det hele af.

## Firebase (så telefonerne kan spille sammen)

1. Gå til console.firebase.google.com og log ind med din Google-konto.
2. Opret et projekt (Google Analytics behøves ikke).
3. Vælg **Build → Realtime Database → Create database**, vælg region Europe, og vælg **test mode**.
4. Gå til **Project settings → General → Your apps**, klik på web-ikonet `</>`, og registrér en app.
5. Kopiér `firebaseConfig`-objektet ind i `js/config.js` under `firebase:`.
6. Sæt reglerne under Realtime Database → Rules til:

```json
{ "rules": { "exjagten": { ".read": true, ".write": true } } }
```

Bemærk: Med de regler kan alle, der kender databasens adresse, læse og skrive data. Det er fint til en fest, men læg ikke følsomme oplysninger i spillet.

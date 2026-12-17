// =============================================================
//  BACKEND: Firebase Realtime Database, eller lokal testtilstand
// =============================================================
// Fælles interface:
//   Backend.ready            -> Promise
//   Backend.on(path, cb)     -> unsubscribe-funktion, cb(value)
//   Backend.get(path)        -> Promise<value>
//   Backend.set(path, val)
//   Backend.update(path, obj)
//   Backend.push(path, val)  -> Promise<key>
//   Backend.remove(path)
//   Backend.claim(path, val) -> Promise<bool>  (sætter kun hvis tom)
//   Backend.now()            -> server-tid i ms
//   Backend.mode             -> "firebase" | "local"
(function () {
  const cfg = window.EXJ_CONFIG || {};
  const forceLocal = /[?&]local=1/.test(location.search);
  const useFirebase = !!cfg.firebase && !forceLocal;
  const ROOT = "exjagten";

  function splitPath(p) {
    return p.split("/").filter(Boolean);
  }
  function getIn(obj, parts) {
    let cur = obj;
    for (const k of parts) {
      if (cur == null || typeof cur !== "object") return null;
      cur = cur[k];
    }
    return cur === undefined ? null : cur;
  }
  function setIn(obj, parts, val) {
    if (parts.length === 0) return val == null ? {} : val;
    let cur = obj;
    for (let i = 0; i < parts.length - 1; i++) {
      if (cur[parts[i]] == null || typeof cur[parts[i]] !== "object") cur[parts[i]] = {};
      cur = cur[parts[i]];
    }
    const last = parts[parts.length - 1];
    if (val == null) delete cur[last];
    else cur[last] = val;
    return obj;
  }
  function pushId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  let Backend;

  if (useFirebase) {
    // ---------------- Firebase ----------------
    function loadScript(src) {
      return new Promise((res, rej) => {
        const s = document.createElement("script");
        s.src = src;
        s.onload = res;
        s.onerror = () => rej(new Error("Kunne ikke hente " + src));
        document.head.appendChild(s);
      });
    }
    const V = "10.12.2";
    let db = null;
    let offset = 0;
    const ready = loadScript(`https://www.gstatic.com/firebasejs/${V}/firebase-app-compat.js`)
      .then(() => loadScript(`https://www.gstatic.com/firebasejs/${V}/firebase-database-compat.js`))
      .then(() => {
        firebase.initializeApp(cfg.firebase);
        db = firebase.database();
        db.ref(".info/serverTimeOffset").on("value", (s) => (offset = s.val() || 0));
      });
    const ref = (p) => db.ref(ROOT + "/" + p.replace(/^\/+/, ""));
    Backend = {
      mode: "firebase",
      ready,
      on(path, cb) {
        let r, h, off = false;
        ready.then(() => {
          if (off) return;
          r = ref(path);
          h = r.on("value", (s) => cb(s.val()));
        });
        return () => {
          off = true;
          if (r) r.off("value", h);
        };
      },
      get: (path) => ready.then(() => ref(path).once("value")).then((s) => s.val()),
      set: (path, val) => ready.then(() => ref(path).set(val)),
      update: (path, obj) => ready.then(() => ref(path).update(obj)),
      push: (path, val) =>
        ready.then(() => {
          const r = ref(path).push();
          return r.set(val).then(() => r.key);
        }),
      remove: (path) => ready.then(() => ref(path).remove()),
      claim: (path, val) =>
        ready
          .then(() =>
            ref(path).transaction((cur) => {
              if (cur === null) return val;
              return; // afbryd
            })
          )
          .then((res) => res.committed),
      now: () => Date.now() + offset,
    };
  } else {
    // ---------------- Lokal testtilstand ----------------
    // Gemmer alt i localStorage og synkroniserer mellem faner.
    const KEY = "exjagten-local-db";
    const chan = "BroadcastChannel" in window ? new BroadcastChannel("exjagten") : null;
    const subs = new Set();
    const load = () => {
      try {
        return JSON.parse(localStorage.getItem(KEY)) || {};
      } catch (e) {
        return {};
      }
    };
    const notifyAll = () => {
      const data = load();
      subs.forEach((s) => s.fire(data));
    };
    const save = (data) => {
      localStorage.setItem(KEY, JSON.stringify(data));
      if (chan) chan.postMessage("changed");
      setTimeout(notifyAll, 0);
    };
    if (chan) chan.onmessage = notifyAll;
    window.addEventListener("storage", (e) => {
      if (e.key === KEY) notifyAll();
    });
    const mutate = (fn) => {
      const data = load();
      const out = fn(data);
      save(out === undefined ? data : out);
    };
    Backend = {
      mode: "local",
      ready: Promise.resolve(),
      on(path, cb) {
        const parts = splitPath(path);
        let last;
        const sub = {
          fire(data) {
            const v = getIn(data, parts);
            const j = JSON.stringify(v);
            if (j !== last) {
              last = j;
              cb(v == null ? null : JSON.parse(j));
            }
          },
        };
        subs.add(sub);
        setTimeout(() => sub.fire(load()), 0);
        return () => subs.delete(sub);
      },
      get: async (path) => getIn(load(), splitPath(path)),
      set: async (path, val) => mutate((d) => setIn(d, splitPath(path), JSON.parse(JSON.stringify(val)))),
      update: async (path, obj) =>
        mutate((d) => {
          for (const k of Object.keys(obj)) setIn(d, splitPath(path + "/" + k), obj[k]);
        }),
      push: async (path, val) => {
        const id = pushId();
        mutate((d) => setIn(d, splitPath(path + "/" + id), val));
        return id;
      },
      remove: async (path) => mutate((d) => setIn(d, splitPath(path), null)),
      claim: async (path, val) => {
        const d = load();
        if (getIn(d, splitPath(path)) != null) return false;
        setIn(d, splitPath(path), val);
        save(d);
        return true;
      },
      now: () => Date.now(),
    };
  }

  Backend.newId = pushId;
  window.Backend = Backend;

  // Lille banner i lokal testtilstand
  if (!useFirebase) {
    document.addEventListener("DOMContentLoaded", () => {
      const b = document.createElement("div");
      b.className = "local-banner";
      b.textContent = "Lokal testtilstand – virker kun i faner i denne browser";
      document.body.appendChild(b);
    });
  }
})();

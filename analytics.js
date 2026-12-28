// Wolf Lasermark — eigene Besucherstatistik, NUR mit Einwilligung
// (§ 25 Abs. 1 TDDDG, Art. 6 Abs. 1 lit. a DSGVO).
// Ohne "Akzeptieren": keine Kennung im Browser, keine Verbindung zu Google.
// Gespeichert wird sonst nur die Auswahl selbst (localStorage "wl_statistik").
// Beschreibung fuer Besucher: datenschutz.html#statistik — bei Aenderungen an Daten,
// Zweck oder Empfaenger dort mitziehen und VERSION erhoehen (fragt neu).
const VERSION = 1;
const CHOICE_KEY = "wl_statistik";
const SID_KEY = "wl_sid";
const CHOICE_DAYS = 180;
const COMMIT_URL = "https://firestore.googleapis.com/v1/projects/auftrage-edc6d/databases/(default)/documents:commit?key=AIzaSyBLSp0en7wDD_71PF1n3qYXPF0YNTEWmIc";
const DOC_PREFIX = "projects/auftrage-edc6d/databases/(default)/documents/analytics/";

let counted = false;
let banner = null;

const base = new URL(".", import.meta.url).href;

function readChoice() {
  try {
    const c = JSON.parse(localStorage.getItem(CHOICE_KEY));
    if (c && c.v === VERSION && Date.now() - c.t < CHOICE_DAYS * 864e5) return c.ok === true ? "yes" : "no";
  } catch (_) { /* kein oder defekter Eintrag */ }
  return null;
}

function storageWorks() {
  try { localStorage.getItem(CHOICE_KEY); return true; } catch (_) { return false; }
}

function dropSid() {
  try { sessionStorage.removeItem(SID_KEY); } catch (_) { /* ignore */ }
}

function randomId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(10)), b => b.toString(16).padStart(2, "0")).join("");
}

function count() {
  if (counted || navigator.webdriver || readChoice() !== "yes") return;
  counted = true;
  try {
    let sid = sessionStorage.getItem(SID_KEY);
    if (!sid) { sid = randomId(); sessionStorage.setItem(SID_KEY, sid); }

    const w = window.innerWidth || screen.width || 0;
    let ref = "";
    try {
      const h = document.referrer ? new URL(document.referrer).hostname : "";
      if (h !== location.hostname) ref = h;
    } catch (_) { /* ignore */ }

    const s = (v, max) => ({ stringValue: String(v).slice(0, max) });
    fetch(COMMIT_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      referrerPolicy: "strict-origin-when-cross-origin",
      keepalive: true,
      body: JSON.stringify({ writes: [{
        update: {
          name: DOC_PREFIX + randomId(),
          fields: {
            path: s(location.pathname || "/", 256),
            ref: s(ref, 128),
            device: s(w < 768 ? "mobile" : (w < 1024 ? "tablet" : "desktop"), 16),
            lang: s(navigator.language || "", 16),
            sid: s(sid, 64)
          }
        },
        updateTransforms: [{ fieldPath: "ts", setToServerValue: "REQUEST_TIME" }],
        currentDocument: { exists: false }
      }] })
    }).catch(() => {});
  } catch (_) { /* Statistik darf die Seite nie stoeren */ }
}

function choose(ok) {
  try { localStorage.setItem(CHOICE_KEY, JSON.stringify({ v: VERSION, ok, t: Date.now() })); } catch (_) { /* ignore */ }
  if (ok) count(); else dropSid();
  closeBanner();
}

function closeBanner() {
  if (banner) { banner.remove(); banner = null; }
}

function openBanner(fromLink) {
  closeBanner();
  const now = readChoice();
  const status = fromLink && now
    ? `<p class="s">Ihre aktuelle Auswahl: <b>${now === "yes" ? "akzeptiert" : "abgelehnt"}</b></p>` : "";
  banner = document.createElement("div");
  banner.id = "wl-consent";
  banner.style.cssText = "all:initial!important"; // sonst erbt der Host z.B. "body > *{z-index}"
  // Shadow DOM: die Seiten haben sehr unterschiedliche globale Styles.
  const root = banner.attachShadow({ mode: "open" });
  root.innerHTML = `<style>
    :host{all:initial}
    .b{position:fixed;left:16px;right:16px;bottom:16px;z-index:2147483000;box-sizing:border-box;max-width:760px;margin:0 auto;
      max-height:calc(100vh - 32px);overflow:auto;padding:18px 20px;background:#fff;color:#1c1c1c;border:1px solid #cfc8c1;border-radius:10px;
      box-shadow:0 12px 40px rgba(0,0,0,.28);font:14px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;text-align:left}
    h2{margin:0 0 6px;font-size:16px;line-height:1.3;font-weight:650}
    h2:focus{outline:none}
    p{margin:0 0 10px}
    a{color:#1c1c1c;text-decoration:underline}
    .r{display:flex;gap:10px;margin-top:12px}
    button{flex:1 1 0;min-height:44px;padding:10px 14px;border:1px solid #1c1c1c;border-radius:6px;background:#1c1c1c;color:#fff;
      font:600 15px/1.2 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;cursor:pointer}
    button:hover{background:#3a3a3a}
    button:focus-visible,a:focus-visible{outline:3px solid #2f7de1;outline-offset:2px}
    @media(max-width:520px){.b{left:8px;right:8px;bottom:8px;padding:14px;font-size:13px}}
  </style>
  <section class="b" role="region" aria-labelledby="t">
    <h2 id="t" tabindex="-1">Dürfen wir Ihren Besuch statistisch erfassen?</h2>
    <p>Um unsere Website zu verbessern, möchten wir zählen, welche Seiten aufgerufen werden. Nur wenn Sie zustimmen, speichern wir
      eine zufällige Kennung in Ihrem Browser (für die Dauer der Sitzung) und übermitteln Seite, Zeitpunkt, verweisende Website,
      Gerätetyp und Sprache an unseren Dienstleister Google Firebase, der die Daten in den USA speichert.</p>
    <p>Die Einwilligung ist freiwillig und jederzeit über „Statistik-Einstellungen“ am Seitenende widerrufbar.
      <a href="${base}datenschutz.html#statistik">Details und Datenschutz</a> · <a href="${base}impressum.html">Impressum</a></p>
    ${status}
    <div class="r"><button type="button" data-ok="0">Ablehnen</button><button type="button" data-ok="1">Akzeptieren</button></div>
  </section>`;
  root.querySelectorAll("button").forEach(b => b.addEventListener("click", () => choose(b.dataset.ok === "1")));
  document.body.prepend(banner);
  if (fromLink) root.querySelector("h2").focus();
}

// Widerruf so einfach wie die Erteilung: Link neben "Datenschutz" im Seitenfuss.
function addSettingsLink() {
  const links = document.querySelectorAll('footer a[href$="datenschutz.html"], .footer a[href$="datenschutz.html"], .legal-links a[href$="datenschutz.html"]');
  const after = links[links.length - 1];
  if (!after) return false;
  const a = document.createElement("a");
  a.href = "#";
  a.textContent = "Statistik-Einstellungen";
  a.className = after.className;
  a.style.cssText = after.style.cssText;
  a.dataset.wlConsent = "";
  const dotted = /·/.test((after.nextSibling && after.nextSibling.nodeValue) || "");
  after.after(...(dotted ? [" · ", a] : [a]));
  return true;
}

if (readChoice() !== "yes") dropSid();
count();

// Im iFrame (Shop-Editor) und auf Seiten ohne Fusszeile keine Abfrage:
// dort gilt nur eine bereits auf einer anderen Seite getroffene Auswahl.
if (window.top === window && storageWorks() && addSettingsLink()) {
  document.addEventListener("click", e => {
    const t = e.target.closest && e.target.closest("[data-wl-consent]");
    if (t) { e.preventDefault(); openBanner(true); }
  });
  // Browser-Signal "Global Privacy Control" gilt als Ablehnung, daher keine Abfrage.
  if (readChoice() === null && !navigator.webdriver && navigator.globalPrivacyControl !== true) openBanner(false);
}

// Auswahl in einem anderen Tab geaendert.
window.addEventListener("storage", e => {
  if (e.key !== CHOICE_KEY) return;
  if (readChoice() !== "yes") dropSid();
  if (readChoice() !== null) closeBanner();
});

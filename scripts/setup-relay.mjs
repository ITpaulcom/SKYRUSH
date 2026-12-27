// node scripts/setup-relay.mjs – Duell-Relais (Cloudflare TURN) eintragen.
// Damit verbinden sich die Geräte im Live-Duell auch dann direkt, wenn das Mobilfunknetz es sonst verhindert.
// Die beiden Werte kommen aus dem Cloudflare-Dashboard (Realtime → TURN Server → Create). Sie landen nur in .env
// auf diesem PC und als Umgebungsvariablen bei Netlify – nie im Spiel oder im Code.
import fs from 'node:fs';
import readline from 'node:readline/promises';
const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
console.log('\n  Duell-Relais (Cloudflare TURN) einrichten\n  ─────────────────────────────────────────');
console.log('  1. dash.cloudflare.com öffnen → links „Realtime“ → „TURN Server“ → „Create“ (Name z. B. skyduell)');
console.log('  2. Die angezeigte „Turn Token ID“ und den „API Token“ hier einfügen (Rechtsklick = Einfügen)\n');
const id = (await rl.question('  Turn Token ID: ')).trim();
const tok = (await rl.question('  API Token:     ')).trim();
rl.close();
if (!/^[A-Za-z0-9_-]{8,}$/.test(id) || !/^[A-Za-z0-9_.-]{16,}$/.test(tok)) { console.log('\n  Das sieht nicht richtig aus – bitte nochmal kopieren.'); process.exit(1); }
// kurz prüfen, ob Cloudflare die Werte annimmt
try {
  const r = await fetch(`https://rtc.live.cloudflare.com/v1/turn/keys/${encodeURIComponent(id)}/credentials/generate-ice-servers`, { method: 'POST', headers: { Authorization: `Bearer ${tok}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ ttl: 120 }), signal: AbortSignal.timeout(8000) });
  if (!r.ok) { console.log(`\n  Cloudflare lehnt die Werte ab (HTTP ${r.status}). Bitte prüfen und nochmal starten.`); process.exit(1); }
  console.log('  ✔ Cloudflare hat die Werte bestätigt');
} catch { console.log('  (Prüfung nicht möglich – keine Verbindung. Werte werden trotzdem gespeichert.)'); }
let env = fs.existsSync('.env') ? fs.readFileSync('.env', 'utf8') : '';
env = env.replace(/^CF_TURN_KEY_ID=.*\r?\n?/m, '').replace(/^CF_TURN_KEY_TOKEN=.*\r?\n?/m, '');
if (env && !env.endsWith('\n')) env += '\n';
env += `CF_TURN_KEY_ID=${id}\nCF_TURN_KEY_TOKEN=${tok}\n`;
fs.writeFileSync('.env', env);
console.log('  ✔ In .env gespeichert – wird beim Online-Stellen an Netlify übergeben.\n');

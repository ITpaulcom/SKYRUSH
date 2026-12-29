// Texte der Game-Center-Erfolge für App Store Connect in 11 Sprachen aus den Spieltexten bauen → store/appstore/gamecenter.json
import fs from 'node:fs';
import { ACH } from '../www/meta.js';
import { GC_POINTS, gcId } from '../www/gamecenter.js';
const LOC = { de: 'de-DE', en: 'en-US', es: 'es-ES', fr: 'fr-FR', it: 'it', pt: 'pt-BR', tr: 'tr', pl: 'pl', id: 'id', ja: 'ja', ko: 'ko' };
const D = Object.fromEntries(Object.keys(LOC).map(l => [l, l === 'de' ? {} : JSON.parse(fs.readFileSync(`www/lang/${l}.json`, 'utf8'))]));
const miss = [];
const out = ACH.filter(a => GC_POINTS[a.id]).map(a => {
  const [, base, no] = a.name.match(/^(.+) (I|II|III|IV)$/), loc = {};
  for (const [l, asc] of Object.entries(LOC)) {
    const n = a.n.toLocaleString(asc), d = D[l]; let title = base, text = n + a.unit;
    if (l !== 'de') { title = d[base]; const p = d['{}' + a.unit]; if (!title || !p) miss.push(l + ': ' + base + ' / {}' + a.unit); text = (p || '').replace('{0}', n); }
    loc[asc] = { title: `${title} ${no}`, text: text[0].toUpperCase() + text.slice(1) };
  }
  return { id: gcId(a.id), ref: a.name + ' – ' + a.n.toLocaleString('de-DE') + a.unit, points: GC_POINTS[a.id], img: a.id + '.jpg', loc };
});
if (miss.length) console.log('FEHLT', [...new Set(miss)]);
fs.writeFileSync('store/appstore/gamecenter.json', JSON.stringify(out, null, 1));
console.log(out.length, 'Erfolge ·', out.reduce((s, a) => s + a.points, 0), 'Punkte · längster Titel', Math.max(...out.flatMap(a => Object.values(a.loc).map(x => x.title.length))));

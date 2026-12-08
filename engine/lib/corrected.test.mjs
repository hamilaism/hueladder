// node lib/corrected.test.mjs — faire évoluer une palette livrée en changeant le moins de tokens possible.
import assert from 'node:assert/strict';
import { buildData } from './build.mjs';
import { applyNaming } from './naming.mjs';
import { contractChecks } from './contract.mjs';
import { compareMethods, correctedRow } from './compare.mjs';
import { migrationCost } from './outputs.mjs';
import { decisionFor, decisionMarkdown } from './audit.mjs';
import { hexToOklch, hueDelta, relativeLuminance, contrast } from './color.mjs';
import { luminanceForContrastVsBlack } from './tune.mjs';

const STEPS = ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900', '950'];
const base = { id: 't', brand: 'T', naming: 'grid', stepList: STEPS };
const SEEDS = { blue: '#2f5bd3', green: '#2e9e52' };

const at = (d, ramp, m, step) => d.ramps.find(r => r.name === ramp).colors[m][d.meta.steps.indexOf(step)];
const targetY = (d, step) => luminanceForContrastVsBlack(21 ** (d.ladders.shade[d.meta.steps.indexOf(step)] / 200));
const imported = (pal, extra) => applyNaming({ ...base, pinDefault: false, ...extra,
  ramps: Object.entries(pal).map(([name, anchors]) => ({ name, kind: 'product', seed: SEEDS[name], anchors })) });
const tokens = (d, m) => Object.fromEntries(d.ramps.map(r => [r.name, Object.fromEntries(STEPS.map(s => [s, at(d, r.name, m, s)]))]));

// une palette « livrée » qui suit déjà la règle : le Fusilier adapté relu en tokens nommés par cran, une fois corrigé.
// La bissection de Fusilier peut rater sa cible d'un cran hex (1,05 % ici, au-delà de la tolérance) : la correction
// le déplace d'un bit, invisible (ΔE sous 1). Corriger une seconde fois ne change plus rien.
const gen = buildData(applyNaming({ ...base, ramps: Object.entries(SEEDS).map(([name, hex]) => ({ name, kind: 'product', anchors: { default: hex } })) }));
const once = buildData(imported(tokens(gen, 'fusilier')));
assert.equal(correctedRow(once).migration.kept, 22, 'un Fusilier réimporté : tous ses tokens gardés (ΔE sous 1)');
const shipped = tokens(once, 'corrected');
assert.deepEqual(tokens(buildData(imported(shipped)), 'corrected'), shipped, 'idempotente : une palette corrigée ne bouge plus');

// trois retouches faites à la main depuis : une couleur de marque trop foncée, un cran à peine décalé, un cran supprimé
const far = '#1f4ab8';
const near = (h => h.slice(0, 5) + (parseInt(h.slice(5), 16) + 3).toString(16).padStart(2, '0'))(shipped.green['300']);
const palette = { blue: { ...shipped.blue, 500: far }, green: { ...shipped.green, 300: near } };
delete palette.green['950'];
const spec = extra => imported(palette, extra);
const d = buildData(spec());

// garder ce qui tient, déplacer le reste, combler le manque
assert.ok(d.methodOrder.includes('corrected') && d.methods.corrected.label, 'la palette corrigée est calculée pour une palette importée');
for (const [ramp, anchors] of Object.entries(palette)) {
  for (const [step, hex] of Object.entries(anchors)) if (hex !== far) assert.equal(at(d, ramp, 'corrected', step), hex, `${ramp}/${step} tient déjà son cran : gardé tel quel`);
}
const moved = at(d, 'blue', 'corrected', '500');
assert.notEqual(moved, far, 'un token qui ne tient pas son cran est déplacé');
assert.ok(Math.abs(hueDelta(hexToOklch(far).H, hexToOklch(moved).H)) < 1.5, 'en gardant sa teinte OKLCH');
assert.ok(Math.abs(hexToOklch(far).C - hexToOklch(moved).C) < 0.01, 'et sa chroma');
assert.ok(Math.abs(relativeLuminance(moved) - targetY(d, '500')) / (targetY(d, '500') + 0.05) < 0.01, 'à la luminance du cran');
assert.equal(at(d, 'green', 'corrected', '950'), at(d, 'green', 'fusilier', '950'), 'un cran sans token vient de la méthode de base');

// le contrat tient par construction, dans les deux modes
const fails = dd => contractChecks(dd).filter(c => !c.pass).map(c => c.label + ' — ' + c.detail);
assert.deepEqual(fails(buildData(spec({ coreMethod: 'corrected', darkMode: { background: '#121212' } }))), [], 'contrat tenu en clair et en sombre');

// un token à moins de 1 % mais de l'autre côté d'un seuil du contrat : déplacé (les mêmes seuils que la cible)
const c300 = contrast(near, '#ffffff'), cT = 1.05 / (targetY(d, '300') + 0.05);
const th = (c300 + cT) / 2;
assert.ok(Math.abs(c300 - cT) / cT < 0.01, 'le cas construit est bien dans la tolérance');
const dt = buildData(spec({ contract: { thresholds: [3, 4.5, 7, th] } }));
assert.notEqual(at(dt, 'green', 'corrected', '300'), near, 'un seuil franchi autrement que la cible : déplacé');

// le coût de migration, lu au nom de chaque token ; la palette corrigée n'est pas une méthode
const rows = compareMethods(d);
assert.ok(!rows.some(r => r.method === 'corrected') && rows.length === 12, 'les 12 méthodes, sans la palette corrigée');
assert.ok(rows.every(r => r.migration && r.migration.tokens === 21), 'chaque méthode dit ce qu\'elle garde des 21 tokens');
const cr = correctedRow(d);
assert.ok(cr.correction && cr.holds, 'la palette corrigée, jugée à part, tient le contrat');
assert.equal(cr.migration.changed, 1, 'un seul token change');
assert.ok(rows.every(r => r.migration.kept <= cr.migration.kept), 'aucune méthode n\'en garde plus');
assert.equal(migrationCost(buildData(applyNaming({ ...base, demo: true, ramps: [{ name: 'b', anchors: { default: '#2f5bd3' } }] })), 'fusilier'), null, 'sans couleur existante, pas de coût');

// la page de décision dit combien de tokens bougent
const md = decisionMarkdown(decisionFor(d, d.ramps), { lang: 'en' });
assert.ok(/\*\*1 of 21\*\* change/.test(md) && /coreMethod: "corrected"/.test(md), 'la décision chiffre la palette corrigée');

// rien ne change pour une spec qui n'est pas importée : ni la liste des méthodes, ni leurs couleurs
const pinned = buildData(spec({ pinDefault: true }));
assert.ok(!pinned.methodOrder.includes('corrected'));
for (const m of pinned.methodOrder) if (m !== 'existing' && m !== 'anchored') assert.deepEqual(pinned.ramps.map(r => r.colors[m]), d.ramps.map(r => r.colors[m]), m);

console.log('corrected : ok');

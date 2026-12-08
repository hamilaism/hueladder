// node lib/diagnose.test.mjs — garder une couleur imposée hors de la règle : le coût est mesuré sur
// ce qui partira, les trois sorties sont chiffrées, et la livraison dit l'exception.
import assert from 'node:assert/strict';
import { buildData } from './build.mjs';
import { applyNaming } from './naming.mjs';
import { contractChecks } from './contract.mjs';
import { diagnose, describe, applyAction, keepCost } from './diagnose.mjs';
import { usageGuide, guideData, tokenTrees } from './outputs.mjs';

const STEPS = ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900', '950'];
const base = { id: 'acme', brand: 'Acme', naming: 'grid', stepList: STEPS, lang: 'en', pinDefault: false, darkMode: { background: '#121212' },
  ramps: [
    { name: 'orange', label: 'Orange', kind: 'brand', seed: '#ff5a00', anchors: { 500: '#ff5a00' } },   // « notre orange EST le 500 »
    { name: 'blue', label: 'Blue', kind: 'product', anchors: { default: '#2f5bd3' } },
    { name: 'neutral', label: 'Neutral', kind: 'neutral', anchors: { default: '#6b7280' } },
  ] };
const build = spec => buildData(applyNaming(spec));
const data = build(base);

// ---- le constat porte son coût, mesuré dans les deux modes
const f = diagnose(data, base.ramps).find(x => x.key === 'orange|500');
assert.equal(f.type, 'misnamed');
assert.equal(f.natural, '400', '#ff5a00 a le contraste d\'un 400');
const [light, dark] = f.cost.modes;
assert.equal(light.natural, '400');
assert.equal(dark.mode, 'dark');
assert.ok(light.contrast > 3 && light.contrast < 3.2 && light.holds > 4.5, 'son contraste, et ce qu\'un 500 tient');
assert.ok(light.pairs.some(p => p.step === '50' && p.threshold === 3 && p.contrast < 3), '500/50 : la paire de 5 rangs promise à 3:1 casse');
const aa = light.crossings.find(c => c.threshold === 4.5);
assert.ok(aa && !aa.pass && aa.against.includes('blue') && aa.against.includes('neutral') && aa.instead === '600', 'au 500, il manque 4,5:1 que les autres tiennent ; le 600 le tient');
assert.ok(light.order.some(o => o.step === '400'), 'plus clair que le 400 : hors d\'ordre');
assert.equal(light.reach.find(r => r.threshold === 3).low, null, 'vers 50, aucun cran n\'atteint 3:1 avec lui');

// ---- les sorties : rename, replace, puis les deux qui gardent la couleur exacte ; accept reste la dernière
assert.deepEqual(f.actions.map(a => a.type), ['rename', 'replace', 'static', 'keep', 'accept']);
for (const lang of ['en', 'fr']) {
  const d = describe(f, data, lang);
  assert.equal(d.options.length, 3);
  assert.deepEqual(d.options.map(o => f.actions[o.action].type), ['static', 'rename', 'keep'], 'a, b, c');
  assert.ok(d.costText.includes('500/50') && d.costText.includes('orange.600'), 'le coût cite la paire et le cran à prendre');
  assert.match(d.verdict, /\(c\)/);
}

// ---- (a) le littéral, (c) la couleur gardée : ce que l'action rend à écrire
const st = applyAction(base.ramps, f, f.actions[2], data);
assert.deepEqual(st.static, { name: 'orange-brand', hex: '#ff5a00' });
assert.equal(st.accept.key, 'orange|500');
const kp = applyAction(base.ramps, f, f.actions[3], data);
assert.equal(kp.keep.hex, '#ff5a00');
assert.equal(kp.keep.measured[0].pairs, light.pairs.length);

// ---- (c) appliquée comme le fait la ligne de commande : la mesure d'avant est celle de ce qui part
const kept = { ...base, coreMethod: 'tuned', tunedBase: 'fusilier', ramps: base.ramps.map(r => (r.name === 'orange' ? { ...r, tuned: { 500: '#ff5a00' } } : r)),
  accepted: [{ key: 'orange|500', note: describe(f, data).noteFor.keep, keep: kp.keep }], notes: [describe(f, data).noteFor.keep] };
const kd = build(kept);
const after = keepCost(kd, kp.keep);
assert.ok(after.kept, 'la valeur livrée est la couleur gardée');
assert.equal(after.modes[1].hex, dark.hex, 'le sombre prévu sans rebâtir est celui que le moteur livre');
assert.deepEqual(after.modes.map(m => m.pairs), f.cost.modes.map(m => m.pairs));
const rule = contractChecks(kd).find(c => c.label === 'naming rule light');
assert.ok(!rule.pass && /orange 50\/500/.test(rule.detail), 'le contrat voit la même paire');
// idem sous la cloche d'éclat et sous le pont APCA (où un cran dépend de ses voisins)
for (const darkMode of [{ background: '#121212', chromaProfile: 'bell' }, { background: '#121212', method: 'mirror-bridge' }]) {
  const d0 = build({ ...base, darkMode }), f0 = diagnose(d0, base.ramps).find(x => x.key === 'orange|500');
  const d1 = build({ ...kept, darkMode });
  assert.deepEqual(keepCost(d1, kp.keep).modes[1], f0.cost.modes[1], `sombre prévu = sombre livré (${darkMode.method || darkMode.chromaProfile})`);
}
// toute rampe recalculée sans exception rend son propre sombre : la dérivation est celle du moteur
for (const r of data.ramps) assert.ok(keepCost(data, { ramp: r.name, step: '500', hex: r.colors.fusilier[5] }).kept);

// ---- la livraison dit la vérité
const g = usageGuide(applyNaming(kept), kd, { lang: 'en' });
assert.ok(!/holds for \*\*every ramp\*\*,/.test(g) && /except the step kept off the rule/.test(g), 'la règle ne vaut plus « pour tous les nuanciers »');
assert.match(g, /## Exceptions to the rule\n[\s\S]*`orange\.500` = `#ff5a00`/);
assert.match(g, /Contrasts measured on `blue`/, 'le tableau des crans se mesure sur un nuancier sans exception');
assert.ok(!/## Documented exceptions/.test(g), 'la note de l\'exception gardée ne se répète pas');
assert.equal(guideData(applyNaming(kept), kd).exceptions[0].step, '500');
const tok = tokenTrees(applyNaming(kept), kd, 'light').tokens.core.color.orange['500'];
assert.equal(tok.$extensions.acme.exception.natural, '400');
assert.ok(!tok.$extensions.acme.aaWith.includes('50'), 'aaWith suit le contraste réel');
assert.match(usageGuide(applyNaming(base), data, { lang: 'en' }), /The rule holds for \*\*every ramp\*\*, and ramps/, 'sans exception, la phrase ne change pas');
assert.match(usageGuide(applyNaming(kept), kd, { lang: 'fr' }), /## Exceptions à la règle/);

console.log('diagnose : exceptions mesurées, chiffrées, livrées — ok');

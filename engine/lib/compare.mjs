// Comparer avant de choisir : ce que chaque méthode de génération donnera au contrat, et ce
// que chaque option du mode sombre donnera sous WCAG 2 et sous APCA. Partagé par le studio
// (étapes Générer et Mode sombre) et la ligne de commande (`hueladder compare`).

import { contrast, relativeLuminance } from './color.mjs';
import { deltaE2000Hex } from './deltae.mjs';
import { apcaLc } from './apca.mjs';
import { deriveDark, DARK_METHODS } from './dark.mjs';
import { contrastBudget, profileOnLadder, BELL_CHROMA } from './tune.mjs';
import { contractChecks } from './contract.mjs';
import { methodRow } from './explain.mjs';
import { migrationCost } from './outputs.mjs';

const scaleOf = (data, ramp, m) => {
  const r = data.ramps.find(x => x.name === ramp);
  return Object.fromEntries(data.meta.steps.map((s, i) => [s, r.colors[m] ? r.colors[m][i] : null]));
};

/**
 * L'écart d'une méthode aux couleurs d'origine, mesuré partout de la même façon : ΔE2000 entre
 * chaque couleur fournie et la couleur générée au cran où elle est posée — celle que le régleur
 * met en face d'elle. Moyenne sur les couleurs d'une palette importée, valeur unique sinon.
 */
export function originGap(data, m = data.meta.coreMethod) {
  const gaps = data.anchorMap.filter(a => a.primary !== false && a.placedStep).map(a => {
    const h = scaleOf(data, a.ramp, m)[a.placedStep];
    return h ? deltaE2000Hex(a.hex, h) : null;
  }).filter(x => x !== null);
  return gaps.length ? gaps.reduce((x, y) => x + y, 0) / gaps.length : 0;
}

const rowOf = (data, m, lang) => {
  const fails = contractChecks({ ...data, meta: { ...data.meta, coreMethod: m } }, '', { lang }).filter(c => !c.pass && c.area !== 'dark');
  const migration = migrationCost(data, m);
  return { method: m, label: data.methods[m].label, holds: fails.length === 0, fails,
    deltaE: originGap(data, m), crossings: data.metrics[m].interchangeability?.light?.crossingPairs ?? 0, ...(migration ? { migration } : {}) };
};

/** La palette importée, corrigée (`corrected`), jugée comme une méthode sans en être une ; null si absente. */
export const correctedRow = (data, { lang = 'en' } = {}) => (data.metrics.corrected ? { ...rowOf(data, 'corrected', lang), correction: true } : null);

/**
 * Chaque méthode de génération, avec ce qu'elle donnera à la vérification (contrat du mode
 * clair : le sombre dépend d'un choix suivant). Ordre : Fusilier d'abord (le défaut de Hueladder, une
 * préférence pour des intervalles réguliers), puis celles qui tiennent le contrat, de la plus
 * fidèle à la moins fidèle, puis les autres. La palette corrigée n'en fait pas partie (`correctedRow`).
 */
export function compareMethods(data, { lang = 'en' } = {}) {
  const rows = data.methodOrder.filter(m => !['existing', 'tuned', 'corrected'].includes(m) && data.metrics[m]).map(m => rowOf(data, m, lang));
  return rows.sort((a, b) => (b.method === 'fusilier') - (a.method === 'fusilier') || b.holds - a.holds
    || (a.holds ? a.deltaE - b.deltaE : a.crossings - b.crossings || a.deltaE - b.deltaE));
}

/** Les paires où l'original et l'adapté vivent côte à côte : la comparaison qui s'impose d'elle-même. */
const COUNTERPART = { fusilier: 'colorshades', colorshades: 'fusilier', leonardo: 'leonardoAdapted', leonardoAdapted: 'leonardo' };

/**
 * Les sélections toutes prêtes : un original face à son adaptation, ou une famille entière.
 * Aucune n'oppose le défaut de Hueladder à des méthodes choisies pour perdre.
 */
export function diffPresets(data, lang = 'en') {
  const T = (fr, en) => (lang === 'fr' ? fr : en);
  return [
    { key: 'fusilier', label: T('Fusilier : original et adapté', 'Fusilier: original and adapted'), methods: ['colorshades', 'fusilier'] },
    { key: 'leonardo', label: T('Leonardo : original et adapté', 'Leonardo: original and adapted'), methods: ['leonardo', 'leonardoAdapted'] },
    { key: 'contrast', label: T('Contraste visé : Fusilier, Leonardo, APCA', 'Target contrast: Fusilier, Leonardo, APCA'), methods: ['fusilier', 'leonardo', 'apca'] },
    { key: 'lightness', label: T('Clarté perçue : OKLCH, HCT, Lab', 'Perceived lightness: OKLCH, HCT, Lab'), methods: ['oklch', 'hct', 'easing'] },
  ].map(p => ({ ...p, methods: p.methods.filter(m => data.metrics[m]) })).filter(p => p.methods.length > 1);
}

/** La sélection par défaut : la méthode choisie et son pendant (original ou adapté), sinon Fusilier. */
export function defaultDiff(data, method) {
  const other = COUNTERPART[method] || (method === 'fusilier' ? 'colorshades' : 'fusilier');
  return [method, other].filter((m, i, a) => data.metrics[m] && a.indexOf(m) === i);
}

/**
 * Deux ou trois méthodes face à face, pour choisir sans le faire à l'aveugle : leurs couleurs
 * cran par cran sur un nuancier, avec leur contraste, l'écart ΔE2000 entre elles à chaque cran,
 * une phrase qui dit où elles divergent, puis ce que chacune donne au système entier, la
 * meilleure valeur de chaque ligne repérée parmi elles. Partagé par l'étape Générer et
 * `hueladder compare --methods`.
 */
export function methodDiff(data, methods, { ramp, lang = 'en' } = {}) {
  const T = (fr, en) => (lang === 'fr' ? fr : en);
  const n = (x, d = 1) => { const s = (Math.round(x * 10 ** d) / 10 ** d).toString(); return lang === 'fr' ? s.replace('.', ',') : s; };
  const ms = [...new Set(methods)].filter(m => data.metrics[m] && !['existing', 'tuned'].includes(m)).slice(0, 3);
  const r = data.ramps.find(x => x.name === ramp) || data.ramps.find(x => x.kind === 'brand') || data.ramps[0];
  const steps = data.meta.steps.map((step, i) => {
    const cells = ms.map(m => { const hex = r.colors[m]?.[i] || null; return { method: m, hex, onWhite: hex && contrast(hex, '#ffffff'), onBlack: hex && contrast(hex, '#000000') }; });
    const hs = cells.map(c => c.hex).filter(Boolean);
    let dE = null;
    for (let a = 0; a < hs.length; a++) for (let b = a + 1; b < hs.length; b++) dE = Math.max(dE ?? 0, deltaE2000Hex(hs[a], hs[b]));
    return { step, core: !!data.meta.isCore[i], cells, dE };
  });

  // où elles divergent : ΔE2000 sous 1, rien ne se voit ; à partir de 2, ça se voit d'un coup d'œil
  const measured = steps.filter(s => s.core && s.dE !== null);
  let summary = null;
  if (ms.length > 1 && measured.length) {
    const same = measured.filter(s => s.dE < 1).length, worst = measured.reduce((a, b) => (b.dE > a.dE ? b : a));
    const visible = measured.filter(s => s.dE >= 2).map(s => s.step);
    summary = same === measured.length
      ? T(`Les mêmes couleurs à tous les crans (ΔE sous 1) sur ${r.label || r.name}.`, `The same colours at every step (ΔE under 1) on ${r.label || r.name}.`)
      : (same === 0
        ? T(`Sur ${r.label || r.name}, aucun cran n'a la même couleur (ΔE sous 1) ; le plus grand écart est au ${worst.step} (ΔE ${n(worst.dE)}).`,
          `On ${r.label || r.name}, no step has the same colour (ΔE under 1); the largest gap is at ${worst.step} (ΔE ${n(worst.dE)}).`)
        : T(`Sur ${r.label || r.name}, mêmes couleurs (ΔE sous 1) à ${same} cran${same > 1 ? 's' : ''} sur ${measured.length} ; le plus grand écart est au ${worst.step} (ΔE ${n(worst.dE)}).`,
          `On ${r.label || r.name}, the same colours (ΔE under 1) at ${same} of ${measured.length} steps; the largest gap is at ${worst.step} (ΔE ${n(worst.dE)}).`))
        + (visible.length ? ' ' + T(`Différence visible d'un coup d'œil (ΔE 2 ou plus) : ${visible.join(', ')}.`, `Visible at a glance (ΔE 2 or more): ${visible.join(', ')}.`) : '');
  }

  // ce que chacune donne au système entier, en mode clair
  const fails = Object.fromEntries(ms.map(m => [m, contractChecks({ ...data, meta: { ...data.meta, coreMethod: m } }, '', { lang }).filter(c => !c.pass && c.area !== 'dark')]));
  const row = m => methodRow(data, m), M = m => data.metrics[m];
  const fig = (key, label, good, dir, val, text) => {
    const values = Object.fromEntries(ms.map(m => [m, val(m)]));
    const ok = ms.filter(m => values[m] !== null && values[m] !== undefined && Number.isFinite(values[m]));
    const b = ok.length ? (dir < 0 ? Math.min : Math.max)(...ok.map(m => values[m])) : null;
    const texts = Object.fromEntries(ms.map(m => [m, values[m] === null || values[m] === undefined ? '—' : text(values[m], m)]));
    // la meilleure, et toute valeur qui s'affiche pareil : deux chiffres identiques à l'écran ne se départagent pas
    const top = ms.length > 1 && b !== null ? ok.filter(m => Math.abs(values[m] - b) <= Math.max(1e-9, Math.abs(b) * 0.005)) : [];
    return { key, label, good, values, text: texts, best: ok.filter(m => top.includes(m) || top.some(x => texts[x] === texts[m])) };
  };
  const pct = v => Math.round(v * 100) + (lang === 'fr' ? ' %' : '%');
  const f2 = x => (lang === 'fr' ? x.toFixed(2).replace('.', ',') : x.toFixed(2));
  const figures = [
    fig('contract', T('Contrat du mode clair', 'Light-mode contract'), T('tenu', 'held'), -1, m => fails[m].length,
      v => (v ? '✗ ' + T(`${v} contrôle${v > 1 ? 's' : ''}`, `${v} check${v > 1 ? 's' : ''}`) : '✓ ' + T('tenu', 'held'))),
    fig('moved', T('Écart à tes couleurs (ΔE moyen)', 'Gap to your colours (mean ΔE)'), T('faible', 'low'), -1, m => originGap(data, m), v => n(v)),
    fig('crossings', T('Verdicts qui changent à cran égal', 'Verdicts that change at equal step'), '0', -1, m => M(m).interchangeability?.light?.crossingPairs ?? null, v => String(v)),
    fig('intervals', T('Contraste entre crans voisins', 'Contrast between neighbouring steps'), T('régulier (min ≈ max)', 'even (min ≈ max)'), -1,
      m => (row(m).intervalMin && row(m).intervalMax ? row(m).intervalMax.ratio / row(m).intervalMin.ratio : null), (v, m) => `${f2(row(m).intervalMin.ratio)}–${f2(row(m).intervalMax.ratio)}`),
    fig('aa', T('Paires à 4,5:1', 'Pairs at 4.5:1'), T('plus', 'more'), 1, m => M(m).pairsAA ?? null, v => String(v)),
    fig('aaa', T('Paires à 7:1', 'Pairs at 7:1'), T('plus', 'more'), 1, m => M(m).pairsAAA ?? null, v => String(v)),
    fig('kept', T('Éclat gardé', 'Chroma kept'), T('élevé', 'high'), 1, m => M(m).gamut?.meanKept ?? null, pct),
    fig('hue', T('Dérive de teinte, au pire', 'Hue drift, at worst'), T('faible', 'low'), -1, m => M(m).hueDrift?.light?.maxDrift ?? null, v => n(v) + '°'),
  ];
  return { methods: ms, labels: Object.fromEntries(ms.map(m => [m, data.methods[m].label])), ramp: r.name, rampLabel: r.label || r.name, steps, summary, figures,
    fails: Object.fromEntries(ms.map(m => [m, fails[m].map(c => c.label + ' — ' + c.detail)])) };
}

/**
 * Le sombre d'une configuration (fond, méthode, éclat), calculé sans rebâtir le système :
 * c'est ce qui permet de montrer chaque option avant qu'on la choisisse. Même code que le
 * moteur (lib/dark.mjs).
 */
export function darkScales(data, cfg) {
  const core = data.meta.coreMethod;
  const bell = cfg.profile === 'bell' ? profileOnLadder(data.ladders.shade, data.meta.coreSteps.length, BELL_CHROMA) : 0;
  const R = data.rules, rule = { ranks: data.meta.rankOf, ui: R.rankForUI, aa: R.rankForAA, aaa: R.rankForAAA };
  const out = {};
  for (const r of data.ramps) {
    const light = r.colors[core];
    const d = deriveDark(light, { method: cfg.method, background: cfg.bg, vividness: r.kind === 'neutral' ? 0 : bell, desaturate: cfg.attenuate || 0, scope: 'surfaces', rule, top: cfg.top ?? data.meta.dark?.top ?? null });
    out[r.name] = light.map((h, i) => {
      if (!h) return null;
      if (data.ladders.shade[i] >= 199.99) return cfg.bg;
      if (data.ladders.shade[i] <= 0.01) return '#ffffff';
      return d[i] ? d[i].hex : null;
    });
  }
  return out;
}

/**
 * Ce qu'une configuration sombre donnera au contrat, sous les deux normes. WCAG 2 : la règle
 * du nom dans chaque nuancier, le seuil AA au même cran qu'en clair, l'ordre des crans, la
 * même réponse à cran égal d'un nuancier à l'autre, le budget du fond. APCA : chaque cran de
 * texte garde-t-il en sombre la lisibilité (Lc) qu'il a en clair ?
 */
export function darkVerdict(data, scales, bg) {
  const core = data.meta.coreMethod, R = data.rules, steps = data.meta.steps;
  const ci = steps.map((_, i) => i).filter(i => data.meta.isCore[i]);
  let rule = 0, thresh = 0, mono = 0, cross = 0, worst = 0, below = 0;
  for (const r of data.ramps) {
    const L = r.colors[core], D = scales[r.name];
    ci.forEach((i, a) => ci.forEach((j, b) => {
      if (b <= a || !D[i] || !D[j]) return;
      const rk = data.meta.rankOf;
      const c = contrast(D[i], D[j]), g = rk && rk[i] != null && rk[j] != null ? Math.abs(rk[j] - rk[i]) : b - a;
      if ((g >= R.rankForAA && c < 4.5) || (g >= R.rankForUI && c < 3) || (R.rankForAAA && g >= R.rankForAAA && c < 7)) rule++;
    }));
    const firstL = ci.find(i => L[i] && contrast(L[i], '#ffffff') >= 4.5), firstD = ci.find(i => D[i] && contrast(D[i], bg) >= 4.5);
    if (firstL !== firstD) thresh++;
    const ys = ci.map(i => (D[i] ? relativeLuminance(D[i]) : null)).filter(y => y !== null);
    for (let k = 1; k < ys.length; k++) if (ys[k] <= ys[k - 1]) mono++;
    for (const i of ci) {
      if (!L[i] || !D[i]) continue;
      const ll = Math.abs(apcaLc(L[i], '#ffffff'));
      if (ll < 30) continue;
      const dd = Math.abs(apcaLc(D[i], bg)) - ll;
      if (dd < -5) below++;
      worst = Math.min(worst, dd);
    }
  }
  for (const i of ci) {
    for (const th of [3, 4.5, 7]) {
      const ans = data.ramps.map(r => scales[r.name][i]).filter(Boolean).map(h => contrast(h, bg) >= th);
      if (ans.some(Boolean) && ans.some(x => !x)) cross++;
    }
  }
  const oob = (data.meta.dark?.outOfBudget || []).length && bg === data.meta.dark.background ? data.meta.dark.outOfBudget.length
    : ci.filter(i => data.ramps.some(r => r.colors[core][i] && contrast(r.colors[core][i], '#ffffff') > contrastBudget(bg) + 0.01)).length;
  const wcag = { rule, thresh, mono, cross, oob };
  return { wcag, wcagCount: rule + thresh + mono + cross + oob, apca: { worst: Math.round(worst), below } };
}

/** Chaque méthode sombre sur un fond donné, jugée sous les deux normes. */
export function compareDark(data, { background = data.meta.dark?.background || '#121212', profile = 'aligned', attenuate = 0 } = {}) {
  return DARK_METHODS.map(method => {
    const v = darkVerdict(data, darkScales(data, { method, bg: background, profile, attenuate }), background);
    return { method, ...v };
  });
}

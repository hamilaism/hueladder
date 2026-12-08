---
name: hueladder
description: >
  TRIGGER on: hueladder, color scale, color ramp, color tokens, brand palette, generating a
  50-950 / 100-900 scale, color steps, color primitives of a design system, "which generation
  method", OKLCH, Fusilier, color-shades, Leonardo, HCT / Material tone, APCA, contrast curve,
  fixing a palette, improving the palette we ship, uneven palette, interchangeable color
  families, a brand color marketing wants at a given step, dark mode of a palette, exporting
  colors to Figma / Tokens Studio / Tailwind; in French: échelle de couleur, nuancier, palette
  de marque. Compares 12 scale-generation methods, plus the existing colors as a witness, on a
  brand's real colors; audits existing palettes; improves a shipped palette with as few token
  changes as possible; measures what keeping an off-rule brand color costs; produces a decision
  report, a contrast-locked tuner, DTCG tokens ready for Figma and a usage skill for product
  teams. Use whenever a few hand-picked colors must become complete, defensible scales, or an
  existing palette must be audited, fixed or improved.
---

# Hueladder — color scales you can defend

A brand arrives with a few colors picked by hand. A design system needs complete scales,
consistent with one another and defensible in a meeting. This tool bridges the two, and above
all it **measures** what each option costs.

The engine is frozen, validated code — **never rewrite the color science**. The work is to
extract the right colors, write the spec, run the build, then **read the results and
recommend**. That last part is where the value for the team lies.

```bash
C="node <this skill's folder>/engine/hueladder.mjs"   # the folder that holds this SKILL.md
$C help
```

Only dependency: Node.js. Every command accepts `--json` (data output, to read rather than the
text) and `--lang`. The spec is the only state: every command reads it; `new`, `import`,
`suggest --write` and `fix` rewrite it.

**Language.** Answer in the person's language. Commands answer in English by default; for a
French speaker, pass `--lang fr` to `new` and `import` (the spec keeps the language, later
commands follow it) and to `explain` and `audit`.

## What did they come to do?

Ask first, then open **only** the file of that use case. The paths share the spec: the person
can move from one to another without losing anything.

| They want to… | Usually | Open |
|---|---|---|
| turn a few brand colors into complete scales | a design system team, new or rebuilt system | `use-cases/create.md` |
| improve the palette they ship, changing as few tokens as possible | a team with a palette in production | `use-cases/evolve.md` |
| keep a brand color at a step the rule doesn't give it, knowingly | a design system lead facing marketing or the brand team | `use-cases/exception.md` |
| know what a palette is worth, without changing anything | a team, an auditor, several brands or versions | `use-cases/audit.md` |
| understand the methods and choose one | a curious designer, someone who must justify a choice | `use-cases/understand.md` |

**The people who use the scale day to day** (product designers, developers and their agents)
don't need this skill: the delivered package holds `ai/skills/<id>-colors/`, a read-only skill
for the product repo that picks steps by the rule (see `use-cases/create.md`, step 7).

Out of scope: semantic roles (`action.primary`, `surface.default`…) stay the team's decision;
Hueladder delivers the scale, and says what each step is for.

## How to lead, whatever the path

- **One decision at a time.** Show the information that lets the person decide (numbers, not
  an opinion), recommend, wait for the answer, then write it into the spec.
- **Offer the studio** as soon as the person is a designer and prefers to see
  (`hueladder.html`, or online at https://hamilaism.github.io/hueladder/); the spec moves
  between the two without loss.
- **Compare without pleading.** Each method has its strengths; the adapted Fusilier is
  Hueladder's default for one criterion (even intervals), not a ranking.

## What not to do

- **Don't reimplement ΔE2000, APCA or CAM16.** They are in `lib/`, validated against the
  published vectors. An on-the-fly reimplementation will be wrong.
- **Don't strip the report.** The 5 chart groups, the pair tester, the conventional uses, the
  matrices and the appendix are part of the delivery.
- **Don't choose the method before reading the numbers.** `fusilier` is a reasonable default,
  not a conclusion.
- **Don't take Tailwind as an aesthetic reference.** Its interchangeability is poor
  (measurable in the report). It serves as the "hand-drawn palette" witness, nothing more. The
  perceptual reference is the brand's own colors.
- **Don't invent colors.** Everything in `anchors` comes from a verifiable source.
- **Don't promise a zero contrast gap across hues.** The hex grid is discrete: the best
  achievable over 20 families is around 0.04 point, about 1 % relative. The number that goes
  into the design system's documentation is **zero threshold crossings**.
- **Never average two colors on their RGB components.** The average moves luminance, hence
  contrast, hence the meaning of the step. When a team hesitates between two variants, average
  **on chroma in OKLCh**, at constant luminance and hue (`blendVariants` in `lib/tune.mjs`) —
  measured, the RGB average is off by 9 % on Y.
- **Don't re-saturate a dark mode uniformly.** Without a bell profile, the extreme steps turn
  into flat fills instead of staying backgrounds: measured, +1065 % chroma on a 50 step.

## References

These documents are in French for now; read them all the same.

| File | When to open it |
|---|---|
| `references/audit.md` | auditing: what to give, in what order to read and present, the thresholds and why |
| `references/brand-spec.md` | writing the spec: every key and its effect |
| `references/reading-results.md` | interpreting the report and phrasing the recommendation |
| `references/extracting-colors.md` | getting colors out of Figma cleanly |
| `references/methods.md` | the frame (space ≠ method ≠ tool), the five families, each method, conformance to the libraries |
| `references/tuner.md` | the contrast-locked tuner |
| `references/studio.md` | the Hueladder studio: path, reading imports, diagnosis, exports |
| `references/lecons.md` | what real projects taught — reread before recommending |
| `references/feuille-de-route.md` | what is still missing, before promising a feature |
| `references/nomenclatures.md` | the ways to name steps (rank, lightness, contrast) and their rules |
| `references/mode-sombre/recherche.md` | the documented dark-mode methods, sources and measurements |
| `references/mode-sombre/perceptif.md` | "perceptual" methods evaluated, and why `mirror-bridge` |
| `references/benchmark.md` | the other tools, what Hueladder adds, and the delivery formats (Figma, Tokens Studio, code) |

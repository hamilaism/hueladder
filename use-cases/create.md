# Create: complete scales from a few colors

For a design system team starting a system, or rebuilding one from its brand colors. Read `SKILL.md` first: it holds the command, the language rule and what not to do.

The studio (`hueladder.html`) asks seven decisions in a set order; an agent asks the same ones,
in the same order, with `engine/hueladder.mjs`. **One decision at a time**: show the
information that lets the person decide (numbers, not an opinion), recommend, wait for the
answer, then write it into the spec. Offer the studio as soon as the person is a designer and
prefers to see (`hueladder.html`, or online at https://hamilaism.github.io/hueladder/); the spec
moves between the two without loss.

### 0. Steps

Ask how the team names its steps, and how many it wants. By default, the 50 → 950 grid
(`naming: "grid"`). If they want to **add a step later without moving anything**, offer
`hundreds` (hundreds by contrast) or `shade` (the name is the contrast, David Fusilier); if
they already have ranks (Radix 1–12, Carbon 10–100), `rank`. Write `naming` and `stepList`.
Details: `references/nomenclatures.md`.

### 1. Enter

- An existing palette: `$C import <file> --brand Name --out <id>.json`. The file can be a list
  of hex values, CSS/SCSS, a Tailwind config, DTCG or Tokens Studio tokens. **Tell the user
  what was dropped** (aliases, rgba, duplicates): nothing may disappear silently. If the team
  ships that palette and wants to change as few tokens as possible, switch to
  `use-cases/evolve.md`.
- A single color: `$C new "#2f5bd3" --brand Name --out <id>.json`.
- From Figma: `references/extracting-colors.md`. Read the displayed text, not the layer name,
  and scan the whole file before concluding that a brand has only one color.

### 2. Diagnosis

`$C diagnose <id>.json` returns the findings, from most to least severe, each with numbered
actions (rename, replace, remove, set the hue aside, regenerate, keep and document). Present
them **one by one**, with the finding's sentence and numbers, and ask which one to apply:
`$C fix <id>.json <finding> <action>`. An exception that is kept goes into the spec
(`accepted`, `notes`) and does not come back. When the team must keep a brand color at a step
its contrast doesn't give it (marketing's "our orange is the 500"), follow
`use-cases/exception.md`: it measures what keeping it costs before anyone accepts it.

`$C suggest <id>.json` says what is missing (a neutral tinted by the brand, the four system
colors placed away from the hues already taken); `--write` adds them, after agreement.

Starting from an existing palette: `$C suggest <id>.json --ladder` gives the **median ladder**
(the median of the supplied luminances, step by step) and its gap to the default ladder; a
small gap means the palette already followed a rule. `--write` adopts it, after agreement. A
system color too close to an identity color gets three options with numbers (darken, pull the
hue, proven value): the brand does not move, the system steps aside.

### 3. Generate

`$C compare <id>.json`: each method, whether it will hold the contract, its mean gap to the
original colors (ΔE) and its threshold crossings. The contract is the set of checks from the
Verify step, including the naming rule (the same step gap guarantees the same contrast on every
hue). The adapted Fusilier is Hueladder's default, at the top of the list: a preference for even
intervals, not a ranking. Say it is adapted: David Fusilier's contrast targets, exactly, on an
OKLCH path (color-shades keeps the HSL hue and saturation); the tuner and dark mode work in
OKLCH too. The original, `colorshades` (color-shades reproduced to the hex), sits right after
it, to compare. Leonardo comes the same way: `leonardo` is Adobe's library, to the hex;
`leonardoAdapted` is the same search and ratios, but colors that fall outside sRGB lose chroma at
the same hue, where the library clips RGB channels and turns the hue of dark yellows, oranges and
reds. Name which one you show. When the team hesitates between two or three, compare them closely:
`$C compare <id>.json --methods fusilier,leonardo,apca [--ramp <name>]` gives their colors step by
step on one ramp (hex, contrast on white), the ΔE2000 gap between them at each step (under 1
nothing shows, from 2 it shows at a glance), one sentence on where they diverge, and what each one
gives the whole system, the best value of each line marked among them. The studio shows the same
panel in Generate and Understand, with ready-made pairs (each Fusilier and each Leonardo, original
against adapted). Choose on these numbers and on the criterion that matters to the team
(`$C explain` compares them criterion by criterion). Write `coreMethod`. Reading the results:
`references/reading-results.md`, `references/methods.md`.

Vividness: `"lightChroma": "vivid"` re-saturates the light steps at constant luminance (so
without touching a single contrast), in a bell, never below the previous chroma nor beyond 96 %
of the gamut. Offer it when the team finds the ramp dull; the neutral is left alone.

### 4. Tune (optional)

The tuner (`tuner.html`, produced by `build`) locks contrast and leaves hue and vividness
free. Without it: write the values into `ramps[].tuned` (`{ "500": "#…" }`),
`"coreMethod": "tuned"`, `"tunedBase": <method>`, then `$C check`: a value off the luminance
ladder breaks the guarantee, and the check will say so. `references/tuner.md`.

### 5. Dark mode

Three decisions, in this order:

1. **The background.** It sets the highest possible contrast (`#121212`: 18.73:1). Too light,
   and the last steps no longer reach their contrast.
2. **The method.** `$C compare <id>.json --dark --bg "#121212"` judges each one under WCAG 2
   (does the naming rule survive?) and under APCA (does text stay as readable as in light
   mode?). `mirror-wcag` by default: the only one that carries the rule over exactly.
   `mirror-bridge` if the team also judges in APCA: the rule holds, text gains 7 to 17 Lc in
   the middle of the scale, at the price of thresholds reached one step earlier than in light
   mode. The others serve as witnesses.
3. **Vividness.** Keep the light-mode chroma (the measured systems keep 90 to 100 % of the
   allowed chroma); `chromaProfile: "bell"` or `desaturate` (surfaces only) are options to
   justify.

Write `darkMode`. Add `staticTokens` for what does not invert (a white that must stay white).
Sources and measurements: `references/mode-sombre/recherche.md` and
`references/mode-sombre/perceptif.md`.

### 6. Verify

`$C check <id>.json`: the system contract (interchangeability, naming rule pair by pair in both
modes, monotonicity, hue, chroma, gamut, budget). Exit code 1 if anything is red. Each red
points back to an earlier decision: go back there rather than ship. A deliberate deviation is
accepted in the studio (Verify step) and documented (`assumed`).

`node engine/check.mjs` checks the tool itself (color science, rendering, determinism,
studio): run it after any change to the engine. Without Chrome, the rendering sections are
skipped: say so rather than conclude "all green".

`$C verify <tokens.json> [--dark <tokens.json> --bg #hex] [--rule N]` checks **delivered**
files (retouched, exported, copied), not the engine's output: validity (no `null`, a type),
monotonicity, thresholds at the same step for every family, naming rule read back from the
files. Tinted backgrounds to hold are declared in `surfaces`: the contract says where AA text
starts on each one.

### 7. Ship

`$C export <id>.json --format package --out dist` writes one folder per destination:

- `code/`: CSS variables (dark under `[data-theme="dark"]`), Tailwind 4 (`@theme`),
  Tailwind 3, DTCG tokens;
- `figma/`: one file per mode, to drop together into the Variables panel (colors in the object
  format of the native import);
- `tokens-studio/tokens.json`: one set per mode, themes for the Pro version;
- `ai/`: `color-guide.md` (the rule, the role of each step) and `palette.json` (the same
  information as data), to attach to the context of an agent that builds interfaces;
  `skills/<id>-colors/SKILL.md`, the same guide as an agent skill, read-only;
- the spec, the migration (imported palette) and a README.

Tell the team about the skill: the people who **use** the scale every day (product designers,
developers and their agents) are not the ones who made it. Copied into the product repo
(`.claude/skills/` for Claude Code), it lets their agents pick a step by the rule, check a pair
or a hover state, without this skill and without the engine.

A single format: `--format css | tailwind | tailwind4 | dtcg | dtcg-dark | guide | palette |
migration`. The decision report (`index.html`) and the tuner: `$C build <id>.json --out
<folder>` (same as `node engine/build.mjs`). The studio produces the same files, bit for bit.

**Hueladder offers a scale, not a semantic system.** The tokens and the guide describe what
each step is for (background, border, text, with which steps it passes AA); they do not assign
roles (`action.primary`, `surface.default`…). That mapping stays the team's decision.

For a client project, copy the engine into the project folder
(`cp -R engine clients/<client>/hueladder`): the delivery stays reproducible without depending
on a future version of the tool.

Package options, to offer depending on the product: `"cvdModes": true` (color-vision
deficiency modes with locked luminance: status hues rotate to stay distinguishable, nothing
else changes), `"dataviz": true` (dataviz palettes as aliases of steps; beyond four series, a
second encoding), `gradients` (measured and normalized gradients, stop tokens). Starting from a
palette, the package also contains `decision.md`, the keep-or-regenerate page.

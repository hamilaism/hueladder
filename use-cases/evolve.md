# Evolve a palette already in production, changing as few tokens as possible

## When this path applies

The team ships a palette today (CSS variables, Tailwind config, DTCG or Tokens Studio, Figma
variables) and wants it to hold the rule: the same step gap gives the same contrast on every hue. Every token whose value
changes is a migration, in code and in Figma, so the question they ask is not "which method is
best" but **"how few tokens can we change and still hold the contract?"**

Signals: "we already have a palette", "we can't change everything", "how much will this move",
a design-system lead who has to sell the change to product teams.

If the team is starting from one colour, or is happy to regenerate everything, this is not the
path: follow the Create path in `SKILL.md`.

## The commands, in order

```bash
C="node <this skill's folder>/engine/hueladder.mjs"

$C import tokens.css --brand Acme --out acme.json     # 1. read what ships; say what was dropped
$C compare acme.json                                  # 2. what each option costs, in tokens
$C suggest acme.json --ladder                         # 3. optional: the palette's own ladder
$C compare acme.json --write corrected                # 4. adopt, after agreement
$C check acme.json                                    # 5. verify
$C compare acme.json --dark --bg "#121212"            # 6. dark mode, as usual
$C export acme.json --format package --out dist       # 7. deliver, with migration.md and decision.md
```

Every command takes `--json`; read that rather than the text when you are an agent.

1. **Import.** `import` sets `pinDefault: false`: colours keep the rank their contrast gives them.
   Tell the person what was dropped (aliases, rgba, duplicates) before any number.
2. **Compare.** From an imported palette, each method line carries, next to "contract held":
   `kept N/M` (tokens whose value does not change at their own name, ΔE2000 under 1), and the
   mean and max ΔE at that name. Below the twelve methods, apart, sits **`corrected`: their palette,
   corrected**. It is not a method and must not be presented as one. Each token that already
   holds its step is kept as is; the others are brought to the step's contrast, keeping their
   OKLCH hue and chroma; steps with no token come from the adapted Fusilier (`correctedBase`).
   It holds the light-mode contract by construction. In `--json`, its row has `"correction": true`,
   and every row has `migration: { tokens, kept, changed, meanDE, maxDE }`.
   The reading is **at the token's own name** (`blue-500` is compared with the new `blue.500`),
   because names are what code and Figma reference. The older `ΔE` column compares where each
   colour's contrast places it; the two differ as soon as a token is misnamed. Say which one
   you quote.
3. **The palette's own ladder (optional).** `suggest --ladder` gives the median ladder of the
   palette and its gap to the default one. Adopting it (`--write`) moves the step targets
   towards what the palette already does, so more tokens hold as they are. Measured on Tailwind
   v3 (blue, red, green, gray, 44 tokens): `corrected` keeps 0/44 on the default ladder (mean ΔE
   at the name 7.5), 15/44 on the median ladder (mean 3.5), contract held in both. The price: the
   thresholds move with the ladder (AA text starts at 600 instead of 500 there) and the intervals
   are no longer even. It is a separate decision: present it on its own, with `compare` run
   both ways.
4. **Adopt.** `compare <spec> --write <method>` writes `coreMethod` (and drops hand tuning, as
   `fix` does). `--write corrected` adopts the corrected palette.
5. **Check.** `check` must be green in light mode. Hue drift is the one check the correction
   cannot fix for them: it keeps each token's hue. If it is red, the palette's own hues drift
   more than `contract.maxHueDrift`; that is a decision about their hues, not about the method.
6. **Dark mode.** Unchanged: the dark ramps derive from the corrected light palette like from
   any core method (`darkMode`, `references/mode-sombre/recherche.md`).
7. **Deliver.** See below.

## How to present the trade-off

Numbers first, one decision at a time, recommend, then wait.

- **Lead with tokens, not methods.** "Regenerating with Fusilier changes 15 of your 66 tokens
  (mean ΔE 0.8, worst 6.7). Correcting your palette changes 3 of 66 (mean 0.2, worst 7.0). Both
  hold the contract." Then name the three tokens that move and by how much.
- **Say what the correction does not buy.** Regeneration gives even intervals between steps and
  a hue path designed for the scale; the correction keeps each token's hue, and its intervals are
  whatever the kept tokens make them. If the team cares about that, regeneration is the
  answer, at its token count.
- **A large ΔE on a corrected token is information.** It usually means the token is misnamed
  (its contrast is that of another step): the migration table says so ("its contrast is that of a
  600"). Renaming the token in code instead of changing its value is a separate decision, and
  `diagnose` lists it; present it on its own.
- **Recommend, then wait.** "I recommend adopting the corrected palette: 3 tokens to migrate,
  contract held. Shall I write it?" Write nothing before the answer. Then the next decision
  (ladder, dark mode), one at a time.
- Never call Fusilier or the corrected palette "the best". Each option has its price.

## What gets written and delivered

- The spec: `coreMethod: "corrected"` (and `correctedBase` if they chose another base for the
  missing steps). Documented in `references/brand-spec.md`.
- `export --format package` writes, because the spec comes from an import:
  - **`migration.md`**: for each token in use today, its current name and colour, the token
    that replaces it, the new colour, the ΔE and the reason ("unchanged", "adjusted to hold the
    rule", "its contrast is that of a 600"), then the count at their own name: "63 of 66
    token(s) keep their value, 3 change". This is the document the team migrates with.
  - **`decision.md`**: keep or regenerate, with the tokens each option changes (the chosen method
    and the corrected palette) and whether it holds the contract. Also
    `audit <file> --format decision` on the original file.
  - the tokens (CSS, Tailwind, DTCG, Figma, Tokens Studio) and the guide, as for any spec.
- `export --format migration` writes the migration table alone.

Reading the numbers: `references/reading-results.md` ("Lire le coût de migration").

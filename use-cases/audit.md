# Audit: what an existing palette is worth, without changing anything

For a team that has a palette, or several (brands, products, versions), and wants to know what
it is worth before deciding anything. Nothing is generated and nothing is written: this path
only reads. Read `SKILL.md` first, then `references/audit.md` (what to give, in what order to
read and present, the thresholds and why).

`$C audit a.json b.css --names Brand,Product` returns, per source, the reading (what was dropped
and why), the closest method, the threshold crossings, the findings and the keep-or-regenerate
decision; across sources, the aligned, divergent or exclusive families, the different names for
the same color, the triage table.

- `--diff` compares two versions of one palette: lost paths, changed values, aliases.
- `--dark <file> --bg <hex>` reads the dark palette against its background.
- `--format decision` writes the page that reads in three minutes, for whoever decides.

**Present the reading before the numbers**: what was read, what was dropped and why. Then the
findings, most severe first, each with its numbers.

Delivered files (exported, retouched, copied by hand) are checked with
`$C verify <tokens.json> [--dark <tokens.json> --bg <hex>] [--rule N]`, and the pairs by state
(hover, focus, pressed) in semantic tokens with `$C pairs <tokens.json>`. A Figma file scanned
with `engine/figma-scan.js` is audited with `$C figma <scan.json>`.

## What comes next

The audit ends on a decision; the person chooses the path:

- keep the palette and fix it with as few changes as possible: `use-cases/evolve.md`;
- regenerate it: `use-cases/create.md`, entering with `$C import`;
- keep a brand color that breaks the rule, knowingly: `use-cases/exception.md`.

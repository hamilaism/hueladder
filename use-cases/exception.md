# Bending the rule for a brand colour, knowingly

The situation: marketing says "our orange `#ff5a00` IS orange-500". Its contrast puts it at
another step (here a 400). The design-system lead has to answer with numbers, not taste: what
keeping it at 500 costs, and the other ways to keep the exact colour.

## When this path applies

- `diagnose` reports a **misnamed step** (`type: "misnamed"`): an existing colour whose name and
  contrast disagree, and someone wants to keep the name.
- Or a team imposes a hex that is not in the palette yet, at a given step: use `exception`.
- Not for a colour that has no equivalent in its ramp (`far` finding) or for two ramps that are
  the same colour (`pair`): those have their own actions.

## Commands, in order

```bash
C="node <skill folder>/engine/hueladder.mjs"

# 1. the finding, with its measured cost and three numbered options
$C diagnose <id>.json            # or --json; look for type "misnamed"
#    a hex not in the palette yet:
$C exception <id>.json <ramp> <step> <#hex>    # e.g. orange 500 "#ff5a00"; --json too

# 2. after the person chooses (and only then)
$C fix <id>.json <finding> <action>                            # existing colour
$C exception <id>.json <ramp> <step> <#hex> --choose <action>  # imposed colour

# 3. read what it costs the contract, then ship
$C check <id>.json
$C export <id>.json --format package --out dist
```

In `--json`, the finding carries `cost` (the measurement, mode by mode), `ways` (the figures of
each option), `costText`, `options` (three sentences, each with the index of its `action`),
`verdict`, and `actions` as labels. To apply option *k*, pass `options[k].action + 1` as the
action number. The last action is always "keep and document the exception" (silences the
finding without changing anything): it is **not** option (c).

If `exception` answers "nothing to bend", the hex already has the contrast of that step: name
it there.

## What the numbers say

`cost.modes[]` (light, and dark when the spec has `darkMode`), all measured on the values that
will ship, the dark one derived by the engine's own code:

- `contrast` on the mode's background, `natural` (the step that contrast belongs to), `holds`
  (what the named step holds by the rule);
- `pairs`: pairs within the ramp that the naming rule promises (N ranks ⇒ 3 / 4.5 / 7:1) and
  that fall below their threshold;
- `crossings`: thresholds where this step answers differently from the other ramps at the same
  step (interchangeability), with `instead`, the nearest step of the same ramp that holds it;
- `order`: neighbours out of order (the ramp no longer progresses step by step);
- `reach`: on each side, the rank distance from which each threshold holds (`null`: no step on
  that side reaches it), next to what the rule promises.

## Presenting it to a DS lead facing marketing

One decision at a time, numbers first, no opinion. In this order:

1. **The fact**: "#ff5a00 holds 3.12:1 on white, the contrast of a 400; a 500 holds 4.58:1."
2. **What keeping it at 500 costs** (`costText`, light then dark): "500/50 falls to 2.73:1 where
   the name promises 3:1; at 500 it misses 4.5:1, which blue and neutral hold (orange.600 holds
   it); it is lighter than orange.400; towards 50, no step reaches 3:1 with it."
3. **The three options** (`options`), each with its numbers:
   - (a) **outside the scale**: the exact hex ships as a literal `static.orange-brand`, for brand
     surfaces; orange.500 stays the generated value on the rule (ΔE between the two is given).
     Zero cost to the rule; the cost is two oranges, and the literal's own contrast (here 3.12:1:
     no white text on it).
   - (b) **named by its contrast**: it becomes orange.400 (delivered value and ΔE given); the
     cost is the name marketing knows.
   - (c) **kept at 500**: the measured breakage above, in each mode.
4. **The recommendation, as a fact**: `verdict` says which options keep the rule intact
   ("(a) and (b) keep the rule intact; (c) does not"). Recommend from that fact and from what
   marketing actually needs (below), with the numbers, then **wait** for the answer. Do not
   apply anything before the person chooses.

If marketing's real need is "the logo and brand surfaces are exactly #ff5a00", (a) answers it
without touching the scale. If it is "the 500 token is #ff5a00 in code", only (c) does, at the
measured price.

## What gets written

| Choice | In the spec | In the delivery |
|---|---|---|
| (a) | `staticTokens["<ramp>-brand"] = { light, note }`, an `accepted` entry, its note in `notes` | `static.*` token, identical in both modes; the note in "Documented exceptions" |
| (b) | the anchor renamed to its step (existing `rename`) | nothing special: the rule holds |
| (c) | `ramps[].tuned[step] = hex`, `coreMethod: "tuned"` (`tunedBase` = the previous method), an `accepted` entry with `keep: { ramp, step, hex, measured }`, its note in `notes` | see below |

With (c), the delivery says it, from the values actually shipped:

- `ai/color-guide.md`: the rule no longer claims "every ramp"; an "Exceptions to the rule"
  section gives the step, its numbers in each mode and what to use instead; the step table is
  measured on a ramp without exception;
- `ai/palette.json`: `exceptions`;
- the step's token: a description line and `$extensions.<id>.exception` (`aaWith` / `uiWith`
  already follow its real contrast);
- the package `README.md`: an "Exceptions to the rule" section.

`check` stays red where the exception breaks the contract (naming rule, interchangeability,
thresholds, monotonicity, core method precision). That is the cost, stated by the contract:
tell the person, do not hide it. In the studio, the Verify step can accept those checks one by
one (`assumed`).

The studio shows the same cost, the same three options and the same buttons on the finding, in
the Read step (Diagnosis), in both languages. Spec keys: `references/brand-spec.md`,
"accepted[].keep".

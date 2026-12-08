# Understand: the methods, and how to choose one

For someone who wants to understand how color scales are generated before choosing, or who has
to explain the choice to stakeholders. Read `SKILL.md` first, then `references/methods.md` (the
frame: space ≠ method ≠ tool, the five families, each method, conformance to the libraries).

`$C explain` works on a synthetic example (nine starting colors, nothing else supplied);
`$C explain <spec>` works on the team's own colors. It gives:

- the thesis and the titled findings, each computed from the numbers;
- the frame and the five families;
- one card per method: what it makes equal across hues, how it spreads the steps, when to
  choose it, what to know;
- the criteria table: same verdict at the same step, gap across hues, step gap for 3 · 4.5 ·
  7:1, intervals, pairs, vividness, starting color moved; what is good, and the best on each
  criterion;
- the contrast of each step against white, method by method;
- the uses, the choice guide, a presentation outline, the protocol and its limits, the other
  choices (dark mode, naming, standard).

When the person hesitates between two or three methods:
`$C compare <spec> --methods fusilier,leonardo,apca [--ramp <name>]` puts them side by side, step
by step (hex, contrast on white, the ΔE2000 gap between them at each step), says in one sentence
where they diverge, and what each gives the whole system.

**Don't plead.** Each method has its strengths. The adapted Fusilier is Hueladder's default for
one criterion (even intervals), not a ranking. Each method's targets (contrasts, Lc, tones,
lightnesses) come from the chosen number of steps, never from the method: methods are compared
at equal steps. For stakeholders, start from the choice guide.

Once a method is chosen, the person goes on to `use-cases/create.md` (step 3, Generate) with it.

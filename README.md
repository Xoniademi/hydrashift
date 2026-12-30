# HydraShift

**Three names on the rota. Three sign-offs. Can three different people actually do them?**

by [XoniAdemi](https://github.com/XoniAdemi) · MIT

Ada and Ben normally cover different parts of a release. They also work in the same office. When the office goes offline, Cam is the only person left who can review or release. Counting the names next to each duty makes both duties look covered.

Open **index.html** in a modern browser. Choose *North office offline*. Compare the two rosters. Select *Late train* and *Night handover*. The same training plan has to work for all three disruptions.

## Why teach someone the simplest job?

In the [example](examples/demo.json), costs are hours. Eli learns preparation in two hours. That frees Dee to review or release after seven hours of training. The total is nine hours. The assignment can change between outages. The courses are purchased only once.

Try removing Eli's preparation course. Then remove every course and inspect the groups of duties with too few people.

## Bring a roster

Use **Open JSON** or edit the data in the page.

- `seats` lists simultaneous duties. Repeat a skill if it requires two different people. Up to 16 seats.
- `people` lists up to 40 distinct people with unique `name` values and arrays of up to 32 existing `skills`. Use a single stable alias for each individual. Do not count two accounts as two people.
- `outages` lists up to 24 scenarios with unique names and nonempty `absent` lists of known people. The baseline scenario `Normal` is automatic. Explicitly include people who might be unavailable together.
- `courses` lists up to 14 approved options. Each has a `person`, one needed `skill` they do not hold and a positive integer `cost` at most one billion. Use one cost unit. Leave out unapproved or incompatible training options.

## The result

`covered` means no additional training is needed. `training` returns one minimum-cost plan. `infeasible` means at least one scenario still fails even with every course. The cost is null in that case. Inspect `impossible` for the remaining shortages. `baseline` includes a roster or a specific bottleneck for each scenario. `after` gives a full assignment per scenario when a plan exists.

A bottleneck lists a subset of duties and all the available people qualified for any of them. If the people are fewer than the duties, no rearrangement can fill that set. Other shortages may exist.

## Why the price is minimal

The checker searches for a bipartite matching between seats and people. If a seat cannot be filled even after reassignment, the alternating search exposes a deficient set of seats. Any successful training plan must add at least one qualified person from outside that set's existing pool to one of those duties. Search branches on exactly those courses. It skips already examined subsets and costs at or above the best complete plan.

Adding skills only expands possible assignments. With positive additive costs this pruning preserves at least one optimum. At 14 courses there are at most 16,384 subsets. Tests compare the result with exhaustive subset and assignment search on 500 seeded rosters.

## Limits

This solves independent, simultaneous staffing scenarios. It assumes all listed people are available except those explicitly absent, one individual per seat and independent training options. It does not schedule consecutive shifts, model fatigue, enforce pair-specific restrictions or authorise access. Training suggestions need operational and policy review. Use aliases for real rosters.

The [Hydra](https://www.theoi.com/Ther/DrakonHydra.html) had plenty of heads. A shift needs independent people.

## Run locally

The browser version is self-contained. Open the extracted `index.html` in a browser that allows local scripts. No server or installation is required. For batch use, run these commands from this project's directory with Node.js 22 or newer.

```sh
node cli.js examples/demo.json
node cli.js - < examples/demo.json
node --test
node build.js
```

The CLI writes a JSON report to stdout. Exit 0 means the analysis completed, including cases with operational problems. Inspect the report before taking action. Exit 2 indicates an input or execution error. Treat any other nonzero status as failure.

Use UTF-8 JSON up to 4 MB with unique property names. The native JSON parser keeps the last repeated property. Reject duplicate keys upstream if your source can emit them. IDs are case-sensitive, 1–64 characters, starting with an ASCII letter or digit. Internal spaces, dots, underscores, colons, slashes and hyphens are allowed. Avoid trailing spaces.

The tools run locally and make no network requests. Reports may include input identifiers and operational details. Keep real files in a protected location outside the repository. The page holds edits in memory. Save your input before resetting or closing.

`engine.js` contains the calculation used by both interfaces. Edit `view.js`, `app.js` or `shell.html` for interface changes. Run `node build.js` to regenerate the standalone page. The workflow checks that it matches the source. Tests use a simulated document for script behaviour. The browser checklist is in [CHECKS.md](CHECKS.md).

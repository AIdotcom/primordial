# primordial 🧫

**Coloured particles and one table of rules, and lifelike creatures emerge.**

▶ **Live: [huggingface.co/spaces/BetaZeta/primordial](https://huggingface.co/spaces/BetaZeta/primordial)**

![primordial screenshot](docs/screenshot.png)

Each colour has a single rule for every other colour: *how much do I like it?* (from −1 to +1). Nothing else is programmed. But with the right table you get cells with membranes, worms that crawl, predators chasing prey, and crystals that slowly fold.

## Play

- **New universe** rolls a new random table of rules. Presets: *Cells*, *Chains*, *Predators & prey*, *Symmetric (crystals)*.
- **Edit the rules**: click a cell in the table to make the row colour like the column colour more, or shift-click (or right-click) to make it like it less.
- **Stir** by dragging on the dish. Hold Shift while dragging to pull particles together instead.
- **Mutate** nudges every rule a little, which is evolution by hand.
- **Copy link**: every universe is reproducible from its URL (`#s<seed>-<preset>-<species>-<particles>`).
- Keys: `Space` pauses, `N` makes a new universe.

## How it works

`sim.js` (about 100 lines, no dependencies):

- **Force profile.** Below a distance β, particles always repel, so they never overlap. Between β and the reach, the force is a "tent" whose height is the rule value `m[i][j]`. Beyond the reach there is no force.
- **Asymmetry is the trick.** If red likes blue but blue dislikes red, red chases blue forever, and that's where motion and "life" come from. With symmetric rules the system settles into crystals, as the *Symmetric* preset shows.
- **Speed.** A spatial hash grid makes each step about O(n) instead of O(n²), so a few thousand particles run at 60 fps. The world wraps around (a torus), and friction is frame-rate independent.
- **Same seed, same universe**, thanks to the seeded `mulberry32` PRNG.

## Run locally

```bash
python3 -m http.server 8000     # then open http://localhost:8000
npm test                        # node --test: physics, presets, determinism
```

No build step, no frameworks: just `index.html` and `sim.js`.

## Ideas

- [ ] Record a GIF of the dish
- [ ] Genetic search for the "most alive" rule tables (by measuring motion and clustering)
- [ ] 3D version with WebGL

MIT licensed.

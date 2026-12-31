# 3D lab demos

Interactive 3D scenes that run in the browser, with no build step. The gallery is at [karmiphuc.github.io/3d-lab-demos](https://karmiphuc.github.io/3d-lab-demos/).

![A knight in red stands over a kneeling knight at sunset, the left half finished, the right half shown as a quad mesh](demos/two-knights-fighting/share.jpg)

| Demo | What it is |
|---|---|
| [The Field, 1274](https://karmiphuc.github.io/3d-lab-demos/demos/samurai-and-mongol-general/) | A 46-second duel between a samurai and a Mongol general in long grass under cherry blossom. |
| [The Winged Hussars at Vienna](https://karmiphuc.github.io/3d-lab-demos/demos/winged-hussars-vienna/) | An 85-second film of the siege and the charge of 12 September 1683, in twenty-nine shots with over three hundred riders. |
| [Two knights, fighting](https://karmiphuc.github.io/3d-lab-demos/demos/two-knights-fighting/) | A 20-second sword fight you can scrub, slow down and relight. Inspect shows the quads, four levels of detail and the moving colliders. |

[Three fights, three days](https://karmiphuc.github.io/3d-lab-demos/devblog/) is a short devblog on how the three were made, and what went wrong first.

## It is code, not a video

Press **Play it live** in any demo. Every frame is then worked out by your own computer.

- **Move the camera.** Drag while they fight, or pause and walk round a blow that has just landed. Scroll to go closer.
- **Show the mesh.** The button strips the paint off and draws the edges of the model.
- **Run it offline.** The steps below need nothing but Python and a browser. The films also come as video files for phones; delete `film.mp4` and Live still plays.

## Run it

```sh
git clone https://github.com/karmiphuc/3d-lab-demos
cd 3d-lab-demos
python3 -m http.server 8000
```

Then open <http://localhost:8000>. Opening the files directly does not work, because the pages load their models with `fetch`.

## Add a demo

1. Put a self-contained page in `demos/your-demo/`, with `index.html` at its root and relative paths throughout.
2. Render two pictures from the same camera, one finished and one of the bare mesh, both 16:9. Save them at 2400 and 1200 pixels wide as `finished.webp`, `finished-1200.webp`, `quads.webp` and `quads-1200.webp`. Add a `share.jpg` of 1200 by 630 for link previews.
3. Add an entry to `demos.json`. The gallery shows entries in that order.
4. Run `node check.mjs`.

GitHub Pages serves the root of `main`, so a push is a release.

## Credits

**Two knights, fighting**

- Motion: guards and blows are the key-posed tables of [code-sculpted-armies](https://github.com/karmiphuc/code-sculpted-armies) (MIT, © 2026 karmiphuc), fitted to heavier men in plate. Parries, the kneel, the footwork between blows and the two-man timing were added here.
- Code: [three.js](https://threejs.org) and [meshoptimizer](https://github.com/zeux/meshoptimizer), both under the MIT licence. Their licence texts are in the demo's `vendor` folder.

**The Field, 1274** and **The Winged Hussars at Vienna**

- Motion: guards, blows, falls and the horses' gaits are the tables of [code-sculpted-armies](https://github.com/karmiphuc/code-sculpted-armies) (MIT, © 2026 karmiphuc), fitted to these bodies. So are the pike drill and every walk and run of the foot soldiers in **Vienna**. The staging, the footwork of the duel and the contacts between the two men were added here.
- Scans from [Poly Haven](https://polyhaven.com), all CC0: the skies `champagne_castle_1` and `ludwikowice_farmland`, the grounds `sparse_grass`, `grass_path_2` and `brown_mud_03`, `antique_katana_01` for the samurai's sword, `cannon_01`, `wicker_basket_01`, `wine_barrel_01` and `wooden_bucket_01` in the siege lines, `broken_brick_wall`, `red_mud_stones` and `rubble` for the city wall and the earthworks, `horse_head` as the base of the horses' heads and `marble_bust_01` as the base of the men's faces.
- The iron, boots and leather heard in **The Field** are real recordings, all CC0: [weapon impacts](https://opengameart.org/node/146863) by Ben Jaszczak and Brian Nelson, and the [Weapons and Apparel SFX Library](https://opengameart.org/content/fantasy-weapons-and-apparel-sfx-library) by Jan Schupke. Its wind, drums and strings were made with code. What you hear when a man falls also comes from [75 CC0 breaking / falling / hit sfx](https://opengameart.org/content/75-cc0-breaking-falling-hit-sfx) by rubberduck and [12 wet towel sounds](https://opengameart.org/content/12-wet-towel-hittingfallingpunching-floor-sounds) by qubodup.
- In **Vienna** the music was written for the film and made with code, like the hooves, the guns and the bell. The blows use the same CC0 recordings as **The Field**, and the war horn is [Their Coming](https://opengameart.org/content/their-coming-generic-horn-sound) by StumpyStrust (CC0).
- The bodies, armour, cloth, trees and grass were made with code for these films. The samurai follows a reference sheet and the general's lamellar follows a game still; the engraving, crests and patterns are new.
- Two renderers draw the same film. **Max** uses WebGPU: cascaded soft shadows, one bounce of light, reflections, shadowed air, temporal anti-aliasing, motion blur, lens blur, bloom, and wear and grime from masks baked out of the armour's own shape. **Standard** uses three.js on WebGL2. The page picks Max when the browser has it and falls back when the card cannot keep up; `?tier=standard` forces the second.
- The surface shaders are written once in GLSL and translated to WGSL with [naga](https://github.com/gfx-rs/wgpu/tree/trunk/naga).
- Code: [three.js](https://threejs.org), under the MIT licence. Its licence text is in each demo's `vendor` folder.
- The general's death in **The Field** is a physics simulation, run beforehand with [MuJoCo](https://github.com/google-deepmind/mujoco) (Apache 2.0). Only the motion it gave is in the demo.
- They are films, not reconstructions. The samurai's mask, mirror crest and paired swords belong to later centuries than 1274. At **Vienna** the breach on the day of the charge, the two small regiments on the hill, the king halting before the wall and the way the riders divide are staging; the real relief army was far larger and fought all day before the charge.

Typefaces are Barlow and Grenze, loaded from Google Fonts.

## Licence

The code and models are under the [MIT licence](LICENSE), © 2026 karmiphuc. The libraries in each `vendor` folder keep their own licences, and the scans and recordings named above are CC0.

# 3D lab demos

Interactive 3D scenes that run in the browser, with no build step. The gallery is at [karmiphuc.github.io/3d-lab-demos](https://karmiphuc.github.io/3d-lab-demos/).

![Two knights crossing swords at sunset, the left half finished, the right half shown as a quad mesh](demos/two-knights-fighting/share.jpg)

| Demo | What it is |
|---|---|
| [Two knights, fighting](https://karmiphuc.github.io/3d-lab-demos/demos/two-knights-fighting/) | A 14-second sword fight you can scrub, slow down and relight. Inspect shows the quads, four levels of detail and the moving colliders. |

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

- Motion: the data used in this project was obtained from [mocap.cs.cmu.edu](http://mocap.cs.cmu.edu). The database was created with funding from NSF EIA-0196217. The clips are 02_07 and 02_08, joined and retimed, with fists, swords and shield adjusted so that the blows meet. The data may not be resold, even converted.
- Code: [three.js](https://threejs.org) and [meshoptimizer](https://github.com/zeux/meshoptimizer), both under the MIT licence. Their licence texts are in the demo's `vendor` folder.

Typefaces are Barlow and Grenze, loaded from Google Fonts.

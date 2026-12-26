// The fight. Where each man stands comes from his motion file; `at` and `turn` here would override it.
export const PAGE = { title: 'Two knights, fighting', hint: 'Drag to walk round them, scroll or pinch to come closer', tools: true, credit: 'The data used in this project was obtained from <a href="http://mocap.cs.cmu.edu" target="_blank" rel="noopener">mocap.cs.cmu.edu</a>. The database was created with funding from NSF EIA-0196217.' };
export const FIGURES = [{ name: 'hero' }, { name: 'rival', shield: true }];
// button label, camera, target, how much farther back on an upright phone, and [figure, bone] to travel with: camera and target are then measured from that bone
export const VIEWS = {
  both: ['Both', [.25, 1.25, 5.4], [0, 1.02, 0], 1.55], over: ['Over his shoulder', [2.35, 2.15, 1.35], [-.45, 1.15, 0], 1.2], sword: ['Great helm', [-.75, .12, 1.5], [0, -.10, 0], 1.1, ['hero', 'head']],
  shield: ['Shield', [1.35, .25, 1.75], [.05, -.05, 0], 1.2, ['rival', 'shield']], visor: ['Visor', [.75, .10, 1.45], [0, -.08, 0], 1.1, ['rival', 'head']], feet: ['Footwork', [.2, .45, 2.6], [0, .35, 0], 1.3], high: ['From above', [.6, 4.2, 2.6], [0, .9, 0], 1.3],
};
export const FIELD = { mudHeight: 1.1, puddles: 1, grass: 1, still: false };

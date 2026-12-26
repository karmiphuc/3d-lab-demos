// The fight. Where each man stands comes from his motion file; `at` and `turn` here would override it.
export const PAGE = { title: 'Two knights, fighting', hint: 'Drag to walk round them, scroll or pinch to come closer', tools: true, credit: 'The blows are the key-posed sword fighting of <a href="https://github.com/karmiphuc/code-sculpted-armies" target="_blank" rel="noopener">code-sculpted-armies</a>.' };
export const FIGURES = [{ name: 'hero' }, { name: 'rival', shield: true }];
// button label, camera, target, how much farther back on an upright phone, and [figure, bone] or ['all'] to travel with: camera and target are then measured from that bone
export const VIEWS = {
  both: ['Both', [.25, 1.2, 4.75], [0, 1.0, 0], 1.7, ['all']], over: ['Over his shoulder', [2.35, 2.15, 1.35], [-.45, 1.15, 0], 1.2, ['all']], sword: ['Great helm', [-.75, .12, 1.5], [0, -.10, 0], 1.1, ['hero', 'head']],
  shield: ['Shield', [1.35, .25, 1.75], [.05, -.05, 0], 1.2, ['rival', 'shield']], visor: ['Visor', [.75, .10, 1.45], [0, -.08, 0], 1.1, ['rival', 'head']], feet: ['Footwork', [.2, .45, 3.3], [0, .35, 0], 1.5, ['all']], high: ['From above', [.6, 4.2, 2.6], [0, .9, 0], 1.3, ['all']],
};
export const FIELD = { mudHeight: 1.1, puddles: 1, grass: 1, still: false };

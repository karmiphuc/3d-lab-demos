// Lighting treatments. Colours are linear light; angles are degrees (0 = towards the viewer's first position).
export const LIGHTS = {
  dawn: { name: 'Dawn mist', az: -78, el: 15, key: 5.2, sun: [1, .80, .56], sunLow: [1, .60, .32], disc: 1.0, glow: 1.0, zen: [.24, .34, .50], hor: [.86, .75, .60], lit: [1.25, 1.06, .84], shade: [.50, .50, .55], cloud: .62, fog: .017, mist: .070, env: .9,
    rim: [.62, .74, 1], rimI: .9, rimAt: [-3, 4, 6], exp: 1.0, sat: .92, con: .35, lo: [.95, .99, 1.07], hi: [1.03, 1, .95], bloom: .16, bloomAt: 1.4 },
  overcast: { name: 'High overcast', az: 40, el: 58, key: 1.0, sun: [1, .97, .92], sunLow: [1, .85, .7], disc: .10, glow: .5, zen: [.42, .47, .53], hor: [.60, .62, .63], lit: [.92, .94, .96], shade: [.38, .41, .45], cloud: .95, fog: .018, mist: .035, env: 1.0,
    rim: [.8, .9, 1], rimI: .3, rimAt: [4, 5, -6], exp: .95, sat: .80, con: .45, lo: [.97, 1, 1.04], hi: [1, 1, .99], bloom: .06, bloomAt: 1.6 },
  dusk: { name: 'Last light', az: -118, el: 6, key: 6.5, sun: [1, .66, .36], sunLow: [1, .42, .16], disc: 1.1, glow: 1.2, zen: [.085, .13, .27], hor: [.46, .27, .19], lit: [1.05, .50, .26], shade: [.17, .15, .22], cloud: .58, fog: .014, mist: .045, env: .85,
    rim: [.42, .55, 1], rimI: 1.1, rimAt: [5, 3, 5], exp: 1.05, sat: 1.0, con: .5, lo: [.92, .96, 1.12], hi: [1.05, .99, .91], bloom: .22, bloomAt: 1.3 },
  moon: { name: 'Moonlight', az: 152, el: 36, key: 1.9, sun: [.58, .74, 1], sunLow: [.8, .7, .6], disc: .22, glow: .55, zen: [.010, .017, .040], hor: [.040, .056, .088], lit: [.13, .17, .25], shade: [.016, .022, .038], cloud: .50, stars: .8, fog: .016, mist: .060, env: 1.25,
    rim: [.5, .68, 1], rimI: .55, rimAt: [-5, 3, 3], exp: 1.7, sat: .82, con: .35, lo: [.90, .98, 1.14], hi: [.97, 1, 1.05], bloom: .22, bloomAt: .8 },
  fire: { name: 'Firelight', az: -30, el: 9, key: .5, sun: [.5, .66, 1], sunLow: [.7, .6, .6], disc: .08, glow: .4, zen: [.006, .009, .020], hor: [.024, .026, .036], lit: [.05, .055, .075], shade: [.008, .010, .016], cloud: .55, stars: .8, fog: .018, mist: .050, env: 1.2,
    rim: [.42, .58, 1], rimI: .55, rimAt: [3, 4, -6], fire: { c: [1, .43, .13], i: 95, moon: [160, 30] }, exp: 1.6, sat: .98, con: .35, lo: [.94, .97, 1.08], hi: [1.04, 1, .93], bloom: .10, bloomAt: 1.6 },
};

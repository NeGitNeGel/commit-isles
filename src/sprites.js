// Small standing sprites. Origin (0,0) is where the sprite touches the ground.
// `c` tints a daylight colour for the active theme; `glow` colours ignore it.

const tree = (c, leaf, light) => `<path fill="${c('#7a5233')}" d="M-1-5h2v5h-2z"/><circle cy="-9" r="5" fill="${c(leaf)}"/><circle cx="-1.4" cy="-10.6" r="2.8" fill="${c(light)}"/>`;
const pine = (c, leaf, light) => `<path fill="${c('#6b472d')}" d="M-.8-3h1.6v3h-1.6z"/><path fill="${c(leaf)}" d="M0-17L4.6-8H2.8L5.6-2.6H-5.6L-2.8-8H-4.6z"/><path fill="${c(light)}" d="M0-17L-4.6-8H-2.8L-5.6-2.6H-2.4L-.6-8.6z"/>`;

const lighthouse = (c, night) => `<path fill="${c('#8d949b')}" d="M-5.5 0h11L4.4-3h-8.8z"/><path fill="${c('#ffffff')}" d="M-3.8-3h7.6L2.6-25h-5.2z"/><path fill="${c('#e0483e')}" d="M-3.5-8.500h7l-.3-5h-6.400zM-2.900-18.500h5.800l-.25-4.500h-5.300z"/><path fill="${c('#000000')}" opacity=".12" d="M.6-3h3.200L2.600-25H.6z"/><path fill="${night ? '#ffe58a' : c('#ffe9a8')}" d="M-2-29.500h4v4.500h-4z"/><path fill="${c('#38424d')}" d="M-3.400-25.600h6.800v1.200h-6.800zM-2.800-29.500h5.600L0-33z"/>`;

export function sprites(c, night) {
  const lamp = night ? '#ffd97a' : c('#5b7285');
  return {
    'tree-spring': tree(c, '#f29bb5', '#ffc6d5'),
    'tree-summer': tree(c, '#3f9142', '#66b856'),
    'tree-autumn': tree(c, '#d9662b', '#f0963c'),
    'tree-winter': tree(c, '#cfdfe4', '#ffffff'),
    'pine-summer': pine(c, '#2c6e49', '#40895c'),
    'pine-winter': pine(c, '#6f9a94', '#f2f9fa'),
    palm: `<path fill="none" stroke="${c('#96683f')}" stroke-width="1.500" d="M0 0Q-.6-6 1.600-11"/><path fill="none" stroke="${c('#2f9450')}" stroke-width="1.900" stroke-linecap="round" d="M1.600-11q-4-3.500-6.800.8M1.600-11q-2.400-5-6-4M1.600-11q1-4.600 5-4M1.600-11q4-2.500 6.200 1.600"/>`,
    flowers: `<circle cx="-2.600" cy="-1.600" r="1.100" fill="${c('#ff7d9c')}"/><circle cx=".6" cy="-2.600" r="1.100" fill="${c('#fff3a6')}"/><circle cx="2.800" cy="-.9" r="1.100" fill="${c('#ffffff')}"/>`,
    sheep: `<path stroke="${c('#3b3b40')}" stroke-width=".9" d="M-1.600 0v-2M1.400 0v-2"/><ellipse cy="-3.300" rx="3.400" ry="2.400" fill="${c('#fbfaf4')}"/><circle cx="3.200" cy="-4.200" r="1.400" fill="${c('#3b3b40')}"/>`,
    house: `<path fill="${c('#f6e7cf')}" d="M-5-6.500L0-5v6l-5-1.600z"/><path fill="${c('#dcc6a5')}" d="M0-5l5-2.500v6L0 1z"/><path fill="${c('#c9503f')}" d="M-6-6.400L-2.600-11.500 2.400-13 0-4.400z"/><path fill="${c('#a53c31')}" d="M0-4.400L2.400-13 6-7.600z"/><path fill="${lamp}" d="M-3.600-4.200l1.900.6v2l-1.900-.6zM1.800-4l1.700-.85v2l-1.700.85z"/>`,
    lighthouse: lighthouse(c, night),
    flag: `<path stroke="${c('#5a4636')}" stroke-width="1.200" d="M0 0v-21"/><path class="wave" fill="${c('#ef4b3f')}" d="M.6-21q4-2 7 0t6 0v7.500q-3 2-6 0t-7 0z"/>`,
    camp: `<path fill="${c('#f08a3c')}" d="M-6.500 0L-1-9.500 1.500 1z"/><path fill="${c('#c7662a')}" d="M-1-9.500L6-1.500 1.500 1z"/><path fill="${night ? '#ffd97a' : c('#6a3517')}" d="M-3.600.2L-1.400-5.500.2.700z"/>`,
    buoy: `<ellipse cy=".6" rx="5" ry="1.600" fill="none" stroke="${c('#ffffff')}" stroke-width=".7" opacity=".7"/><path fill="${c('#ef4b3f')}" d="M-3 0h6L1.500-7h-3z"/><path fill="${c('#ffffff')}" d="M-2.500-2.500h5l-.5-2h-4z"/><circle cy="-8" r="1.300" fill="${night ? '#ffe58a' : c('#ffd23f')}"/>`,
    whale: `<g transform="scale(1.5)"><path fill="${c('#3d5f86')}" d="M-12 0Q-11-8.500-2-8.500 6-8.500 9.500-3.500 12-3 12.500-8.500L10-11q3-.8 4 1 1.400-2 4.200-1L15.500-8Q15 0 9 0z"/><path fill="${c('#dbe8ef')}" d="M-12 0Q-11.600-2.600-10.500-3.200-6-1.500 0-1.700L3 0z"/><circle cx="-7.500" cy="-4" r=".8" fill="${c('#13202e')}"/><path class="spout" fill="none" stroke="${c('#f3fdff')}" stroke-width="1.300" stroke-linecap="round" d="M-3.500-9.500v-5M-3.500-14.500q-.5-2.500-3.500-2M-3.500-14.500q.5-2.500 3.500-2"/></g>`,
    boat: `<path fill="${c('#8a4b2d')}" d="M-10-3h20L6.500 1.500h-13z"/><path stroke="${c('#5a3a26')}" stroke-width="1.100" d="M0-3v-19"/><path fill="${c('#ffffff')}" d="M1-21.500Q10-13 9-5H1z"/><path fill="${c('#f2d6c0')}" d="M-1-18.500Q-7-11-7.500-5H-1z"/>`,
  };
}

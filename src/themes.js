// Every theme tints one shared daylight palette, so a new theme is a few lines.

export const LAND = {
  sand: { top: '#f2dca0', side: '#d9b873' },
  grass: {
    spring: '#a5d46a', summer: '#7cc25a', autumn: '#d9b24c', winter: '#e4eef0', side: '#a97b50',
  },
  forest: {
    spring: '#7fbf58', summer: '#57a649', autumn: '#c58a3c', winter: '#d3e3e6', side: '#8f6643',
  },
  rock: { top: '#a7adb3', side: '#7d848c' },
  snow: { top: '#ffffff', side: '#9aa4ae' },
};

export const THEMES = {
  day: {
    sky: ['#bfe6f5', '#eaf7f4'], ink: '#17414f', muted: '#2f5d6b',
    sea: ['#2fa9c4', '#56c4d2'], shallow: '#86dcd9', foam: '#e6fbf7', depth: ['#2590ad', '#1c7793'],
    label: '#e9fbff', tint: null, orb: 'sun', cloud: '#ffffff',
  },
  sunset: {
    sky: ['#f7a072', '#fbdcae'], ink: '#4b1f33', muted: '#6b2f3f',
    sea: ['#c0617a', '#e58f7c'], shallow: '#f3b394', foam: '#ffe6cf', depth: ['#9a4a69', '#7d3a5b'],
    label: '#fff0e2', tint: ['#ff8a5c', 0.24], orb: 'sun', cloud: '#ffe0c4',
  },
  night: {
    sky: ['#0b1430', '#1c2f57'], ink: '#eaf1ff', muted: '#b4c4e4',
    sea: ['#123a68', '#1b4f80'], shallow: '#2a6c96', foam: '#79abc8', depth: ['#0e2f58', '#0a2447'],
    label: '#d5e4ff', tint: ['#16265c', 0.52], orb: 'moon', cloud: '#31476f',
  },
};

const channels = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const toHex = (rgb) => `#${rgb.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('')}`;

export const mix = (a, b, amount) => {
  const to = channels(b);
  return toHex(channels(a).map((v, i) => v + (to[i] - v) * amount));
};
export const shade = (hex, factor) => toHex(channels(hex).map((v) => v * factor));

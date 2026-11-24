export const themes = [
  {
    id: 'ember-bloom',
    name: 'Ember Bloom',
    description: 'Smoked glass over a mineral-orange image layer.',
    material: 'Image + glass',
  },
  {
    id: 'violet-static',
    name: 'Violet Static',
    description: 'Electric violet selection with cold, quiet panels.',
    material: 'Glass + signal',
  },
  {
    id: 'acid-moss',
    name: 'Acid Moss',
    description: 'Dense olive surfaces cut by a sharp chartreuse signal.',
    material: 'Matte + phosphor',
  },
  {
    id: 'paper-signal',
    name: 'Paper Signal',
    description: 'A bright editorial skin with ink-black structure and red.',
    material: 'Paper + ink',
  },
  {
    id: 'hello-kitty-pop',
    name: 'Hello Kitty Pop',
    description: 'Milk-white panels, candy pink controls, and a bright red bow signal.',
    material: 'Cute + candy',
  },
  {
    id: 'sakura-night',
    name: 'Sakura Night',
    description: 'Midnight plum surfaces with soft cherry-blossom highlights.',
    material: 'Velvet + blossom',
  },
  {
    id: 'mint-choco',
    name: 'Mint Choco',
    description: 'Dark cocoa panels cut with a fresh mint glow.',
    material: 'Cocoa + mint',
  },
  {
    id: 'moon-jelly',
    name: 'Moon Jelly',
    description: 'Deep ocean glass with luminous aqua controls.',
    material: 'Ocean + glow',
  },
  {
    id: 'glass-prism',
    name: 'Glass Prism',
    description: 'Layered translucent graphite glass with a bright ice-blue signal.',
    material: 'Glass + light',
  },
  {
    id: 'custom-lab',
    name: 'Custom Lab',
    description: 'Build a personal palette and choose how glassy the panels feel.',
    material: 'Your palette',
  },
] as const;

export type ThemeId = (typeof themes)[number]['id'];

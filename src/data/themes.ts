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
] as const;

export type ThemeId = (typeof themes)[number]['id'];

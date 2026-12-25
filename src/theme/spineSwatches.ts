/**
 * The spine colors a reader can pick, in the order shown (six to a row). They include every room
 * `spineColors` color, but are their own list: a book nobody recolored takes its color from
 * `spineColors` by position, so adding one there would recolor the whole shelf.
 */
export const SPINE_SWATCHES: { color: string; name: string }[] = [
  { color: '#f2ede1', name: 'Cream' },
  { color: '#d9c7a3', name: 'Sand' },
  { color: '#a9a49a', name: 'Gray' },
  { color: '#2b2b2e', name: 'Charcoal' },
  { color: '#6e4a2f', name: 'Brown' },
  { color: '#8c6a2f', name: 'Ochre' },

  { color: '#e8c33a', name: 'Mustard' },
  { color: '#e58a2b', name: 'Orange' },
  { color: '#d9532c', name: 'Rust' },
  { color: '#b3262b', name: 'Red' },
  { color: '#7a2e2a', name: 'Oxblood' },
  { color: '#d98a94', name: 'Pink' },

  { color: '#a8b545', name: 'Lime' },
  { color: '#4f6b3a', name: 'Moss' },
  { color: '#2f7d46', name: 'Green' },
  { color: '#7fb7a6', name: 'Mint' },
  { color: '#2e5e5a', name: 'Teal' },
  { color: '#7db3d8', name: 'Sky blue' },

  { color: '#2563a8', name: 'Blue' },
  { color: '#2f4f6f', name: 'Slate blue' },
  { color: '#1c2c54', name: 'Navy' },
  { color: '#3f3f5c', name: 'Dusk' },
  { color: '#7a55a3', name: 'Purple' },
  { color: '#5b3a5e', name: 'Plum' },
];

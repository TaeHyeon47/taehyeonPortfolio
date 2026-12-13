// Village layout (tile coordinates). Edit this file, then `npm run map:build`.
// Places and contentIds must match src/content/resume.ko.ts (checked by validate-maps).

export default {
  width: 60,
  height: 54,
  seed: 20261026,
  forestMargin: 3,
  // south road band (10 rows from y): sidewalk, road with two 3-row lanes (west / east), sidewalk
  road: { y: 41 },

  // Terrain rectangles, painted in order: { x, y, w, h, terrain: 'dirt' | 'water' | 'grass' }
  terrain: [
    { x: 7, y: 14, w: 47, h: 2, terrain: 'dirt' }, // main road in front of the north buildings
    { x: 29, y: 16, w: 2, h: 2, terrain: 'dirt' }, // spine to plaza
    { x: 24, y: 18, w: 12, h: 10, terrain: 'dirt' }, // plaza
    { x: 5, y: 28, w: 48, h: 2, terrain: 'dirt' }, // south road
    { x: 10, y: 13, w: 1, h: 1, terrain: 'dirt' }, // door stubs (north buildings)
    { x: 29, y: 13, w: 2, h: 1, terrain: 'dirt' },
    { x: 49, y: 13, w: 1, h: 1, terrain: 'dirt' },
    { x: 7, y: 26, w: 1, h: 2, terrain: 'dirt' }, // door stubs (shops)
    { x: 13, y: 26, w: 1, h: 2, terrain: 'dirt' },
    { x: 19, y: 26, w: 1, h: 2, terrain: 'dirt' },
    { x: 48, y: 26, w: 1, h: 2, terrain: 'dirt' }, // workshop stub
    { x: 35, y: 30, w: 18, h: 1, terrain: 'dirt' }, // workshop yard
    { x: 10, y: 33, w: 8, h: 5, terrain: 'water' }, // pond (union of rects → rounder shape)
    { x: 8, y: 34, w: 13, h: 3, terrain: 'water' },
    { x: 12, y: 32, w: 4, h: 1, terrain: 'water' },
    { x: 13, y: 38, w: 3, h: 1, terrain: 'water' },
  ],

  // Buildings: roof (Wang set) + 3-row siding facade + door. door = column offset from x.
  buildings: [
    {
      id: 'library',
      x: 6,
      y: 5,
      w: 9,
      roofH: 5,
      door: 4,
      roof: { set: 'Angled Roof', color: 'Brown Angled Roof' },
      siding: { col: 49, row: 0 },
      window: 'lattice-white',
    },
    {
      id: 'lab',
      x: 23,
      y: 4,
      w: 13,
      roofH: 6,
      door: 6,
      roof: { set: 'Angled Roof', color: 'Light Angled Roof' },
      siding: { col: 39, row: 0 },
      window: 'arched',
    },
    {
      id: 'post',
      x: 45,
      y: 5,
      w: 9,
      roofH: 5,
      door: 4,
      roof: { set: 'Angled Roof', color: 'Red Angled Roof' },
      siding: { col: 39, row: 3 },
      window: 'lattice-dark',
    },
    {
      id: 'workshop',
      x: 44,
      y: 19,
      w: 9,
      roofH: 4,
      door: 4,
      roof: { set: 'Angled Roof', color: 'Gray Angled Roof' },
      siding: { col: 54, row: 0 },
      window: 'lattice-dark',
    },
    {
      id: 'shop-amore',
      x: 5,
      y: 20,
      w: 5,
      roofH: 3,
      door: 2,
      roof: { set: 'Angled Roof', color: 'Light Brown Angled Roof' },
      siding: { col: 59, row: 0 },
      window: 'lattice-yellow',
    },
    {
      id: 'shop-etude',
      x: 11,
      y: 20,
      w: 5,
      roofH: 3,
      door: 2,
      roof: { set: 'Angled Roof', color: 'Red Angled Roof' },
      siding: { col: 59, row: 12 },
      window: 'lattice-white',
    },
    {
      id: 'shop-kosha',
      x: 17,
      y: 20,
      w: 5,
      roofH: 3,
      door: 2,
      roof: { set: 'Angled Roof', color: 'Black Angled Roof' },
      siding: { col: 44, row: 0 },
      window: 'lattice-dark',
    },
  ],

  // Interaction points. 'door' entries attach to a building's door; others stand on their own.
  interactables: [
    { contentId: 'about', kind: 'sign', x: 26, y: 19 },
    { contentId: 'guide', kind: 'sign', x: 33, y: 19 },
    { contentId: 'credits', kind: 'sign', x: 34, y: 25 },
    { contentId: 'career', kind: 'door', building: 'lab' },
    { contentId: 'career.dashboard', kind: 'sign', x: 20, y: 15 },
    { contentId: 'career.salesinsight', kind: 'sign', x: 25, y: 15 },
    { contentId: 'career.nglis', kind: 'sign', x: 34, y: 15 },
    { contentId: 'career.hla', kind: 'sign', x: 39, y: 15 },
    { contentId: 'skills', kind: 'door', building: 'library' },
    { contentId: 'contact', kind: 'door', building: 'post' },
    { contentId: 'projects', kind: 'door', building: 'workshop' },
    { contentId: 'projects.excelstock', kind: 'bench', x: 35, y: 31, face: 'north' },
    { contentId: 'projects.eluvit', kind: 'bench', x: 39, y: 31, face: 'north' },
    { contentId: 'projects.munccode', kind: 'bench', x: 43, y: 31, face: 'north' },
    { contentId: 'projects.muncshop', kind: 'bench', x: 47, y: 31, face: 'north' },
    { contentId: 'projects.pokemon', kind: 'bench', x: 51, y: 31, face: 'north' },
    { contentId: 'planning.amore', kind: 'door', building: 'shop-amore' },
    { contentId: 'planning.etude', kind: 'door', building: 'shop-etude' },
    { contentId: 'planning.kosha', kind: 'door', building: 'shop-kosha' },
    { contentId: 'planning', kind: 'sign', x: 22, y: 24 },
  ],

  // Places (menu / map travel + labels). Travel goes to the place's main interaction (see content `places[].main`).
  places: [
    { id: 'plaza', area: { x: 24, y: 18, w: 12, h: 10 }, label: { x: 30, y: 17.4 } },
    { id: 'lab', area: { x: 23, y: 4, w: 13, h: 14 }, label: { x: 29.5, y: 3.4 } },
    { id: 'library', area: { x: 5, y: 4, w: 11, h: 12 }, label: { x: 10.5, y: 4.4 } },
    { id: 'post', area: { x: 44, y: 4, w: 11, h: 12 }, label: { x: 49.5, y: 4.4 } },
    { id: 'workshop', area: { x: 42, y: 18, w: 13, h: 15 }, label: { x: 48.5, y: 18.4 } },
    { id: 'market', area: { x: 4, y: 19, w: 19, h: 11 }, label: { x: 13.5, y: 19.4 } },
  ],

  spawn: { x: 29.5, y: 24.5 },
  campfire: { x: 29, y: 22 },
  rocks: [
    { x: 7, y: 32 },
    { x: 21, y: 37 },
    { x: 19, y: 31 },
  ],

  lamps: [
    { x: 24, y: 17 },
    { x: 35, y: 17 },
    { x: 24, y: 27 },
    { x: 35, y: 27 },
    { x: 16, y: 13 },
    { x: 43, y: 13 },
  ],
  planters: [
    { x: 25, y: 26 },
    { x: 31, y: 26 },
  ],

  // Villagers (LPC characters from tools/character): wander within radius tiles of their spawn.
  npcs: [
    { id: 'researcher', x: 27.5, y: 16.5, radius: 5 },
    { id: 'elder', x: 10.5, y: 16.5, radius: 4 },
    { id: 'mailcarrier', x: 49.5, y: 16.5, radius: 5 },
    { id: 'shopkeeper', x: 13.5, y: 27.5, radius: 6 },
    { id: 'student', x: 32.5, y: 23.5, radius: 4 },
    { id: 'walker', x: 25.5, y: 33.5, radius: 6 },
  ],
  // Animals wander inside their area.
  animals: [
    { kind: 'rabbit', count: 2, area: { x: 4, y: 31, w: 20, h: 8 } },
    { kind: 'rabbit', count: 2, area: { x: 36, y: 33, w: 18, h: 6 } },
    { kind: 'rat', count: 2, area: { x: 4, y: 26, w: 19, h: 4 } },
    { kind: 'cat-white', count: 1, area: { x: 24, y: 18, w: 12, h: 10 } },
    { kind: 'cat-black', count: 1, area: { x: 5, y: 13, w: 12, h: 5 } },
    { kind: 'dog', count: 1, area: { x: 43, y: 13, w: 12, h: 5 } },
  ],

  // Areas kept free of random trees/decoration (besides terrain/buildings which are always kept).
  keepClear: [
    { x: 22, y: 16, w: 16, h: 13 },
    { x: 33, y: 28, w: 21, h: 5 }, // workshop yard
    { x: 41, y: 26, w: 13, h: 2 },
  ],
};

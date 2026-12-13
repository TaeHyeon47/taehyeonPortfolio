// Builds Tiled JSON maps (TMJ) that both Tiled (1.10+) and Phaser's tilemapTiledJSON can read:
// orthogonal, finite, embedded tilesets, uncompressed array layer data.

const tiledProps = (obj) =>
  Object.entries(obj).map(([name, value]) => ({
    name,
    type: typeof value === 'boolean' ? 'bool' : typeof value === 'number' ? (Number.isInteger(value) ? 'int' : 'float') : 'string',
    value,
  }));

/** Convert a parsed .tsx (see tsx.mjs) into an embedded TMJ tileset body (without firstgid). */
export function tilesetFromTsx(tsx, { name, image, keepWangsets = true }) {
  const tiles = [];
  for (const t of tsx.tiles.values()) {
    const entry = { id: t.id };
    if (t.type) entry.type = t.type;
    if (t.properties) entry.properties = tiledProps(t.properties);
    if (t.animation) entry.animation = t.animation;
    if (Object.keys(entry).length > 1) tiles.push(entry);
  }
  tiles.sort((a, b) => a.id - b.id);
  return {
    name,
    image,
    imagewidth: tsx.image.width,
    imageheight: tsx.image.height,
    tilewidth: tsx.tilewidth,
    tileheight: tsx.tileheight,
    tilecount: tsx.tilecount,
    columns: tsx.columns,
    margin: 0,
    spacing: 0,
    tiles,
    ...(keepWangsets && {
      wangsets: tsx.wangsets.map((w) => ({
        name: w.name,
        type: w.type,
        tile: w.tile,
        colors: w.colors.map((c) => ({ name: c.name, class: c.cls, color: c.color, tile: c.tile, probability: c.probability })),
        wangtiles: w.wangtiles.map((t) => ({ tileid: t.tileid, wangid: t.wangid.split(',').map(Number) })),
      })),
    }),
  };
}

/** Plain image tileset (no metadata) for small sheets such as doors or signs. */
export function imageTileset({ name, image, imagewidth, imageheight, tilewidth = 32, tileheight = 32, tiles = [] }) {
  const columns = Math.floor(imagewidth / tilewidth);
  return {
    name,
    image,
    imagewidth,
    imageheight,
    tilewidth,
    tileheight,
    tilecount: columns * Math.floor(imageheight / tileheight),
    columns,
    margin: 0,
    spacing: 0,
    tiles,
  };
}

export class TmjBuilder {
  constructor({ width, height, tilewidth = 32, tileheight = 32, properties = {} }) {
    Object.assign(this, { width, height, tilewidth, tileheight });
    this.properties = properties;
    this.tilesets = [];
    this.layers = [];
    this.nextGid = 1;
    this.nextLayerId = 1;
    this.nextObjectId = 1;
  }

  /** Adds an embedded tileset and returns its firstgid. */
  addTileset(body) {
    const firstgid = this.nextGid;
    this.tilesets.push({ firstgid, ...body });
    this.nextGid += body.tilecount;
    return firstgid;
  }

  addTileLayer(name, { visible = true, properties = {} } = {}) {
    const data = new Array(this.width * this.height).fill(0);
    const layer = {
      id: this.nextLayerId++,
      name,
      type: 'tilelayer',
      x: 0,
      y: 0,
      width: this.width,
      height: this.height,
      opacity: 1,
      visible,
      data,
      ...(Object.keys(properties).length && { properties: tiledProps(properties) }),
    };
    this.layers.push(layer);
    const inBounds = (x, y) => x >= 0 && y >= 0 && x < this.width && y < this.height;
    return {
      layer,
      set: (x, y, gid) => {
        if (inBounds(x, y)) data[y * this.width + x] = gid;
      },
      get: (x, y) => (inBounds(x, y) ? data[y * this.width + x] : 0),
    };
  }

  addObjectLayer(name, { visible = true } = {}) {
    const objects = [];
    this.layers.push({ id: this.nextLayerId++, name, type: 'objectgroup', draworder: 'topdown', x: 0, y: 0, opacity: 1, visible, objects });
    return {
      add: ({ name: objName = '', type, x, y, width = 0, height = 0, point = false, properties = {} }) => {
        const obj = {
          id: this.nextObjectId++,
          name: objName,
          type,
          x,
          y,
          width,
          height,
          rotation: 0,
          visible: true,
          ...(point && { point: true }),
          ...(Object.keys(properties).length && { properties: tiledProps(properties) }),
        };
        objects.push(obj);
        return obj;
      },
    };
  }

  toJSON() {
    return {
      compressionlevel: -1,
      height: this.height,
      width: this.width,
      infinite: false,
      layers: this.layers,
      nextlayerid: this.nextLayerId,
      nextobjectid: this.nextObjectId,
      orientation: 'orthogonal',
      renderorder: 'right-down',
      tiledversion: '1.12.2',
      tileheight: this.tileheight,
      tilewidth: this.tilewidth,
      tilesets: this.tilesets,
      type: 'map',
      version: '1.10',
      ...(Object.keys(this.properties).length && { properties: tiledProps(this.properties) }),
    };
  }
}

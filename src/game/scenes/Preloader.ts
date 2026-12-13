import Phaser from 'phaser';
import { villagers } from '../../content/resume.ko.ts';
import { bus } from '../../ui/bus.ts';
import { FRAME } from '../config.ts';

/** Tileset names as stored in village.tmj; each is loaded under the same texture key. */
export const TILESETS = [
  'terrain-summer',
  'buildings',
  'doorframe-a',
  'door-15-panel-a',
  'sign-backgrounds-a',
  'street-sidewalk',
  'street-gutter',
  'street-markings',
  'street-road',
  'collision',
];

export class PreloaderScene extends Phaser.Scene {
  constructor() {
    super('Preloader');
  }

  preload(): void {
    this.load.setBaseURL(import.meta.env.BASE_URL);
    this.load.on('progress', (value: number) => bus.emit('load:progress', { value }));
    this.load.tilemapTiledJSON('village', 'assets/maps/village.tmj');
    for (const name of TILESETS) this.load.image(name, `assets/tilesets/${name}.png`);
    for (const id of ['player', ...villagers.map((v) => v.id)]) {
      this.load.spritesheet(id, `assets/characters/${id}.png`, { frameWidth: FRAME, frameHeight: FRAME });
    }
    this.load.spritesheet('cars', 'assets/sprites/cars.png', { frameWidth: 192, frameHeight: 96 });
    this.load.spritesheet('rabbit', 'assets/sprites/rabbit.png', { frameWidth: 72, frameHeight: 64 });
    this.load.spritesheet('cat-rat-dog', 'assets/sprites/cat-rat-dog.png', { frameWidth: 32, frameHeight: 32 });
  }

  create(): void {
    this.scene.start('World');
  }
}

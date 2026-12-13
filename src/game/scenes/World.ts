import Phaser from 'phaser';
import { interactions, intro, places, villagers } from '../../content/resume.ko.ts';
import type { PlaceId } from '../../content/types.ts';
import { bus } from '../../ui/bus.ts';
import { isSeen, isVisited, markSeen } from '../../ui/visits.ts';
import { DEPTH, FONT, TILE } from '../config.ts';
import { KeyInput } from '../input.ts';
import { ProximityTracker } from '../proximity.ts';
import { Animals } from '../systems/Animals.ts';
import { Bubbles } from '../systems/Bubbles.ts';
import { CameraTour } from '../systems/CameraTour.ts';
import { Markers } from '../systems/Markers.ts';
import { PathFinder } from '../systems/PathMove.ts';
import { Player, createCharacterAnimations } from '../systems/Player.ts';
import { Traffic } from '../systems/Traffic.ts';
import { flyTo } from '../systems/Travel.ts';
import { Villagers } from '../systems/Villagers.ts';
import {
  contains,
  readAnimalAreas,
  readCarLanes,
  readInteractZones,
  readNpcSpawns,
  readPlaces,
  zoneAt,
  type InteractZone,
  type PlaceArea,
} from '../tiled.ts';
import { TILESETS } from './Preloader.ts';

const VISIBLE_LAYERS: [string, number][] = [
  ['Ground', DEPTH.ground],
  ['Road', DEPTH.ground + 0.1],
  ['RoadMarkings', DEPTH.ground + 0.2],
  ['Decor', DEPTH.decor],
  ['Buildings', DEPTH.buildings],
  ['BuildingDetail', DEPTH.detail],
  ['BuildingDetail2', DEPTH.detail2],
  ['Above', DEPTH.above],
];

const reduceMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

/** attract = landing camera tour (player hidden), play = player in control, travel = flying via menu/map. */
export type WorldMode = 'attract' | 'play' | 'travel';

export class WorldScene extends Phaser.Scene {
  player!: Player;
  zones: InteractZone[] = [];
  placeAreas: PlaceArea[] = [];
  mode: WorldMode = 'attract';
  villagers!: Villagers;
  animals!: Animals;
  traffic!: Traffic;
  tracker!: ProximityTracker<InteractZone>;
  private keys!: KeyInput;
  private finder!: PathFinder;
  private markers!: Markers;
  private bubbles!: Bubbles;
  private tour!: CameraTour;
  private labels = new Map<string, Phaser.GameObjects.Text>();
  private modalOpen = false;
  private introTimers: Phaser.Time.TimerEvent[] = [];
  private lastMoveEmit = 0;
  private movedOnce = false;
  private unsubscribe: (() => void)[] = [];

  constructor() {
    super('World');
  }

  create(): void {
    const map = this.make.tilemap({ key: 'village', insertNull: true });
    const tilesets = TILESETS.map((name) => map.addTilesetImage(name, name)).filter((t): t is Phaser.Tilemaps.Tileset => t !== null);
    for (const [name, depth] of VISIBLE_LAYERS) {
      (map.createLayer(name, tilesets) as Phaser.Tilemaps.TilemapLayer | null)?.setDepth(depth);
    }
    const collision = map.createLayer('Collision', tilesets) as Phaser.Tilemaps.TilemapLayer;
    collision.setCollisionByExclusion([-1]).setVisible(false);
    this.physics.world.setBounds(0, 0, map.widthInPixels, map.heightInPixels);

    const grid: number[][] = [];
    for (let y = 0; y < map.height; y++) {
      grid.push([]);
      for (let x = 0; x < map.width; x++) grid[y].push(collision.getTileAt(x, y) ? 1 : 0);
    }
    this.finder = new PathFinder(grid);

    const objects = map.getObjectLayer('Objects')?.objects ?? [];
    this.zones = readInteractZones(objects);
    this.placeAreas = readPlaces(objects);
    const spawn = objects.find((o) => o.type === 'Spawn');

    createCharacterAnimations(this.anims, 'player');
    this.player = new Player(this, spawn?.x ?? map.widthInPixels / 2, spawn?.y ?? map.heightInPixels / 2);
    this.player.sprite.setVisible(false);
    this.physics.add.collider(this.player.sprite, collision);

    const cam = this.cameras.main;
    cam.setBounds(0, 0, map.widthInPixels, map.heightInPixels);
    cam.setRoundPixels(true);

    this.createLabels();
    this.bubbles = new Bubbles(this);
    this.markers = new Markers(this, this.zones, (id) => interactions[id]?.label ?? id, isSeen);
    this.villagers = new Villagers(this, this.finder, this.bubbles, readNpcSpawns(objects), villagers);
    this.animals = new Animals(this, this.finder, readAnimalAreas(objects));
    const lanes = readCarLanes(objects);
    this.traffic = new Traffic(this, lanes, map.widthInPixels);
    this.tracker = new ProximityTracker(this.zones);

    const root = this.game.canvas.parentElement ?? document.body;
    this.keys = new KeyInput(root);
    this.keys.enabled = false;

    // attract mode: slow tour over the village's highlights
    const center = (id: string) => {
      const a = this.placeAreas.find((p) => p.id === id);
      return a ? { x: a.x + a.w / 2, y: a.y + a.h / 2 } : undefined;
    };
    const road = lanes.length ? { x: map.widthInPixels * 0.62, y: lanes[0].y + lanes[0].h } : undefined;
    const tourPoints = [center('plaza'), center('lab'), center('workshop'), road, center('market'), center('library')].filter(
      (p): p is { x: number; y: number } => !!p,
    );
    this.tour = new CameraTour(this, tourPoints);
    this.tour.start();

    this.input.on('pointerdown', this.onPointerDown, this);

    this.unsubscribe.push(
      bus.on('play', () => this.startPlay()),
      bus.on('travel', ({ place }) => void this.travel(place)),
      bus.on('reopen', () => this.reopen()),
      bus.on('card:opened', ({ mode }) => {
        this.liftCameraForSheet(mode === 'panel');
        this.stopIntro(); // the visitor already found the content; the card would cover the bubble anyway
        if (mode !== 'modal') return;
        this.modalOpen = true;
        this.keys.clear();
        this.keys.enabled = false;
        this.player.stopPath();
      }),
      bus.on('card:closed', ({ id, reason }) => {
        this.liftCameraForSheet(false);
        if (this.modalOpen) {
          this.modalOpen = false;
          this.keys.enabled = this.mode === 'play';
        }
        const open = this.tracker.open;
        if (!open || interactions[open.contentId]?.card !== id) return;
        if (reason === 'user') this.tracker.dismiss(open.contentId);
        else this.tracker.release(open.contentId);
      }),
      bus.on('visited', ({ place }) => this.refreshLabel(place)),
    );
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.unsubscribe.forEach((off) => off());
      this.keys.destroy();
    });

    bus.emit('world:layout', {
      width: map.widthInPixels,
      height: map.heightInPixels,
      spots: this.zones
        .filter((z) => interactions[z.contentId])
        .map((z) => ({ contentId: z.contentId, place: interactions[z.contentId].place, x: z.x + z.w / 2, y: z.y + z.h / 2 })),
    });
    bus.emit('game:ready');
  }

  /** On narrow screens the panel is a bottom sheet (58% high): keep the player visible above it. */
  private liftCameraForSheet(sheetOpen: boolean): void {
    const narrow = window.innerWidth <= 720;
    const cam = this.cameras.main;
    const offset = sheetOpen && narrow ? Math.round((window.innerHeight * 0.58) / this.scale.zoom / 2) : 0;
    cam.setFollowOffset(0, -offset);
  }

  /** Landing → play: pan to the player, fade them in, hand over control. */
  startPlay(): void {
    if (this.mode !== 'attract') return;
    this.tour.stop();
    const cam = this.cameras.main;
    const sprite = this.player.sprite;
    const begin = () => {
      cam.startFollow(sprite, true);
      sprite.setVisible(true).setAlpha(0);
      this.tweens.add({ targets: sprite, alpha: 1, duration: reduceMotion() ? 0 : 300 });
      this.mode = 'play';
      this.keys.enabled = !this.modalOpen;
      bus.emit('play:started');
      this.introTimers = intro.map((line, i) =>
        this.time.delayedCall(700 + i * 3400, () => {
          if (this.mode === 'play') this.bubbles.say(this.player, () => ({ x: sprite.x, y: sprite.y - 30 }), line, 3200);
        }),
      );
    };
    if (reduceMotion()) {
      cam.centerOn(sprite.x, sprite.y);
      begin();
      return;
    }
    cam.pan(sprite.x, sprite.y, 900, 'Sine.easeInOut', true, (_c: Phaser.Cameras.Scene2D.Camera, progress: number) => {
      if (progress === 1) begin();
    });
  }

  private stopIntro(): void {
    this.introTimers.forEach((t) => t.remove());
    this.introTimers = [];
    this.bubbles.clear(this.player);
  }

  /** Menu / map: fly to the place's main spot and open it. */
  async travel(place: PlaceId): Promise<void> {
    if (this.mode !== 'play') return;
    const def = places.find((p) => p.id === place);
    const zone = def && this.zones.find((z) => z.contentId === def.main);
    if (!def || !zone) return;
    this.mode = 'travel';
    this.keys.clear();
    if (this.tracker.open) {
      this.tracker.release(this.tracker.open.contentId);
      bus.emit('card:close');
    }
    this.bubbles.clear(this.player);
    await flyTo(this, this.player, { x: zone.x + zone.w / 2, y: zone.y + zone.h / 2 }, def.name);
    this.mode = 'play';
    const z = this.tracker.force(zone.contentId);
    if (z) this.openZone(z);
  }

  /** "다시 보기": reopen a spot the user dismissed while still standing in it. */
  private reopen(): void {
    if (this.mode !== 'play') return;
    const { x, y } = this.player.feet;
    const here = zoneAt(this.zones, x, y);
    if (here && this.tracker.force(here.contentId)) this.openZone(here);
  }

  private openZone(zone: InteractZone): void {
    const it = interactions[zone.contentId];
    if (!it) return;
    markSeen(zone.contentId);
    this.markers.setSeen(zone.contentId);
    bus.emit('card:open', { id: it.card, mode: 'panel' });
    bus.emit('zone:dismissed', { contentId: null });
  }

  update(time: number, delta: number): void {
    this.markers.update(time);
    this.bubbles.update();
    this.traffic.update(time, delta);
    const playing = this.mode === 'play';
    const feet = playing ? this.player.feet : null;
    this.villagers.update(time, delta, feet, this.bubbles.isSpeaking(this.player));
    this.animals.update(time, delta, feet);
    if (!playing) {
      if (this.mode === 'attract') this.player.sprite.setVelocity(0, 0);
      return;
    }

    this.player.update(this.keys, !this.modalOpen);
    if (this.modalOpen) {
      this.player.sprite.setVelocity(0, 0);
      return;
    }
    if (!this.movedOnce && (this.keys.anyDirection || this.player.isPathing)) {
      this.movedOnce = true;
      bus.emit('player:first-move');
      this.bubbles.clear(this.player);
    }
    if (this.keys.consumeAction()) this.reopen();
    const { x, y } = this.player.feet;
    for (const e of this.tracker.update(x, y, time)) {
      if (e.type === 'open') this.openZone(e.zone);
      else if (e.type === 'close') bus.emit('card:close');
      else bus.emit('zone:dismissed', { contentId: e.zone?.contentId ?? null });
    }
    if (time - this.lastMoveEmit > 100) {
      this.lastMoveEmit = time;
      bus.emit('player:move', { x, y });
    }
  }

  private onPointerDown(pointer: Phaser.Input.Pointer): void {
    (this.game.canvas.parentElement as HTMLElement | null)?.focus({ preventScroll: true });
    if (this.mode !== 'play' || this.modalOpen) return;
    const wp = pointer.positionToCamera(this.cameras.main) as Phaser.Math.Vector2;
    const clicked = this.zones.find((z) => contains(z.hit, wp.x, wp.y, 4) || contains(z, wp.x, wp.y));
    const target = clicked
      ? { tx: Math.floor((clicked.x + clicked.w / 2) / TILE), ty: Math.floor((clicked.y + clicked.h / 2) / TILE) }
      : this.finder.nearestWalkable(Math.floor(wp.x / TILE), Math.floor(wp.y / TILE));
    if (!target) return;
    const path = this.finder.find(this.player.feet, target);
    if (!path) return;
    if (path.length === 0 && clicked) this.reopen();
    else this.player.followPath(path);
  }

  private createLabels(): void {
    for (const area of this.placeAreas) {
      const text = this.add
        .text(Math.round(area.label.x), Math.round(area.label.y), '', {
          fontFamily: FONT,
          fontSize: '16px',
          color: '#ffffff',
          backgroundColor: '#1f2433d9',
          padding: { x: 5, y: 2 },
        })
        .setOrigin(0.5, 1)
        .setDepth(DEPTH.labels);
      this.labels.set(area.id, text);
      this.refreshLabel(area.id as PlaceId);
    }
  }

  private refreshLabel(id: PlaceId): void {
    const name = places.find((p) => p.id === id)?.name ?? id;
    this.labels.get(id)?.setText(isVisited(id) ? `✓ ${name}` : name);
  }
}

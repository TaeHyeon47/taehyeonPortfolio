// Prepares runtime sprite sheets for the living village:
//   public/assets/sprites/cars.png        side views of 10 cars, 192×96 frames: frame = car*2 + (0 = facing left, 1 = facing right)
//   public/assets/sprites/rabbit.png      72×64 frames, 4 per row; rows: hop up/left/down/right, munch up/left/down/right
//   public/assets/sprites/cat-rat-dog.png 32×32 frames, 9 columns; 3 frames per direction, rows down/left/right/up
// Usage: node tools/make-sprites.mjs   (after assets:fetch)
import { copyFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DL = join(ROOT, 'tools/.cache/dl');
const OUT = join(ROOT, 'public/assets/sprites');
mkdirSync(OUT, { recursive: true });

// carsskorpiosall: 5 cars per band, each car block 192×352 (side-left 0..96, back/front, side-right 256..352).
// Band 0 col 1 is the police car (used for the blinking-light variant at runtime).
const W = 192,
  H = 96,
  BLOCK_H = 352;
const src = join(DL, 'cars/cars-all.png');
const composites = [];
for (let band = 0; band < 2; band++) {
  for (let col = 0; col < 5; col++) {
    const car = band * 5 + col;
    for (const [side, top] of [
      [0, 0],
      [1, 256],
    ]) {
      const input = await sharp(src)
        .extract({ left: col * W, top: band * BLOCK_H + top, width: W, height: H })
        .toBuffer();
      composites.push({ input, left: side * W, top: car * H });
    }
  }
}
await sharp({ create: { width: W * 2, height: H * 10, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
  .composite(composites)
  .png({ compressionLevel: 9, palette: true })
  .toFile(join(OUT, 'cars.png'));

copyFileSync(join(DL, 'animals/rabbit.png'), join(OUT, 'rabbit.png'));
copyFileSync(join(DL, 'animals/cat-rat-dog.png'), join(OUT, 'cat-rat-dog.png'));
console.log('sprites → public/assets/sprites/{cars,rabbit,cat-rat-dog}.png');

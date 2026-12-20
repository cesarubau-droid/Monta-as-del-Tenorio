/**
 * Generates binary brand assets at build time (kept out of git):
 *   public/og-default.jpg      — Open Graph card 1200×630 (official logo on cream)
 *   public/apple-touch-icon.png — 180×180 icon from public/favicon.svg
 * Runs automatically before `astro build`.
 */
import { readFile } from 'node:fs/promises';
import sharp from 'sharp';

const cream = '#FFF7F1';
const logo = await sharp('public/brand/logo.webp').resize({ height: 520 }).toBuffer();

await sharp({ create: { width: 1200, height: 630, channels: 3, background: cream } }).composite([{ input: logo }]).jpeg({ quality: 88 }).toFile('public/og-default.jpg');
const icon = await readFile('public/favicon.svg');
await sharp(icon).resize(180, 180).flatten({ background: cream }).png().toFile('public/apple-touch-icon.png');
console.log('build-assets: og-default.jpg + apple-touch-icon.png');

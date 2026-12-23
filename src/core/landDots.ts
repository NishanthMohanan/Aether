import { geoEquirectangular, geoPath } from 'd3-geo';
import type { Topology } from 'topojson-specification';
import { feature } from 'topojson-client';
import land from 'world-atlas/land-110m.json';
import { toScene } from './orbits';

const WIDTH = 1024;
const HEIGHT = 512;

/** Spreads points evenly over a sphere and keeps the ones that fall on land. */
export function createLandDots(samples = 42_000): Float32Array {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  const projection = geoEquirectangular().scale(WIDTH / (2 * Math.PI)).translate([WIDTH / 2, HEIGHT / 2]);
  const topology = land as unknown as Topology;

  ctx.fillStyle = '#fff';
  ctx.beginPath();
  geoPath(projection, ctx)(feature(topology, topology.objects.land));
  ctx.fill();
  const pixels = ctx.getImageData(0, 0, WIDTH, HEIGHT).data;

  const points: number[] = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < samples; i++) {
    const lat = (Math.asin(1 - (2 * (i + 0.5)) / samples) * 180) / Math.PI;
    const lon = ((((i * golden) / Math.PI) * 180) % 360) - 180;
    const x = Math.min(WIDTH - 1, Math.floor(((lon + 180) / 360) * WIDTH));
    const y = Math.min(HEIGHT - 1, Math.floor(((90 - lat) / 180) * HEIGHT));
    if (pixels[(y * WIDTH + x) * 4 + 3] > 128) points.push(...toScene(lat, lon, 1.002));
  }
  return new Float32Array(points);
}

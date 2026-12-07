import { defineEventHandler, getRouterParam, setHeader } from 'h3';

// `/data/areas/<z>/<x>/<y>`: one synthetic district (`demo-district`, a box
// over western India) as a Mapbox Vector Tile, in the `areas` layer a host's
// district tiles carry. Hand-encoded: the fixture needs one polygon, not an
// encoder dependency.
const AREA = {
  id: 'demo-district',
  west: 73.3,
  south: 17.9,
  east: 75.2,
  north: 19.3,
};
const EXTENT = 4096;

const varint = (out: number[], value: number): void => {
  let v = value >>> 0;
  while (v > 0x7f) {
    out.push((v & 0x7f) | 0x80);
    v >>>= 7;
  }
  out.push(v);
};
const zigzag = (n: number): number => (n << 1) ^ (n >> 31);
const key = (out: number[], field: number, wire: number): void =>
  varint(out, (field << 3) | wire);
const bytes = (out: number[], field: number, body: number[]): void => {
  key(out, field, 2);
  varint(out, body.length);
  out.push(...body);
};
const text = (out: number[], field: number, value: string): void =>
  bytes(out, field, [...new TextEncoder().encode(value)]);

/** Web Mercator tile coordinates of a point, in this tile's extent. */
function project(lon: number, lat: number, z: number, x: number, y: number) {
  const n = 2 ** z;
  const sin = Math.sin((lat * Math.PI) / 180);
  const wx = ((lon + 180) / 360) * n;
  const wy = (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * n;
  return [
    Math.round((wx - x) * EXTENT),
    Math.round((wy - y) * EXTENT),
  ] as const;
}

function tile(z: number, x: number, y: number): Uint8Array {
  // A clockwise ring in tile space (y down) is an outer ring.
  const ring = [
    project(AREA.west, AREA.north, z, x, y),
    project(AREA.east, AREA.north, z, x, y),
    project(AREA.east, AREA.south, z, x, y),
    project(AREA.west, AREA.south, z, x, y),
  ];
  const geometry: number[] = [];
  let cx = 0;
  let cy = 0;
  const move = (px: number, py: number): void => {
    varint(geometry, zigzag(px - cx));
    varint(geometry, zigzag(py - cy));
    cx = px;
    cy = py;
  };
  varint(geometry, (1 << 3) | 1); // MoveTo ×1
  move(ring[0][0], ring[0][1]);
  varint(geometry, (3 << 3) | 2); // LineTo ×3
  for (const [px, py] of ring.slice(1)) move(px, py);
  varint(geometry, (1 << 3) | 7); // ClosePath
  const feature: number[] = [];
  key(feature, 1, 0);
  varint(feature, 1);
  bytes(feature, 2, [0, 0]); // tags: key 0 = value 0
  key(feature, 3, 0);
  varint(feature, 3); // POLYGON
  bytes(feature, 4, geometry);
  const layer: number[] = [];
  key(layer, 15, 0);
  varint(layer, 2);
  text(layer, 1, 'areas');
  bytes(layer, 2, feature);
  text(layer, 3, 'id');
  const value: number[] = [];
  text(value, 1, AREA.id);
  bytes(layer, 4, value);
  key(layer, 5, 0);
  varint(layer, EXTENT);
  const out: number[] = [];
  bytes(out, 3, layer);
  return new Uint8Array(out);
}

export default defineEventHandler((event) => {
  const z = Number(getRouterParam(event, 'z'));
  const x = Number(getRouterParam(event, 'x'));
  const y = Number(getRouterParam(event, 'y'));
  setHeader(event, 'content-type', 'application/x-protobuf');
  return tile(z, x, y);
});

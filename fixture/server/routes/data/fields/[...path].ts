import { createError, defineEventHandler, getRouterParam, setHeader } from 'h3';
import { gridOf, indexOf } from '../../../utils/synthetic-grids';

// `/data/fields/<model>/<field>/index.json` and `…/<run>/<day>`: the same paths
// a host serves, answered with the builder's own file format.
const MODELS = ['gfs', 'ecmwf-ifs'] as const;
const FIELDS = ['rain', 'tmax', 'tmin', 'wind-u', 'wind-v'] as const;

export default defineEventHandler((event) => {
  const parts = (getRouterParam(event, 'path') ?? '').split('/');
  const [model, field, third, fourth] = parts;
  const known = MODELS.find((entry) => entry === model);
  const kind = FIELDS.find((entry) => entry === field);
  if (known === undefined || kind === undefined) {
    throw createError({ statusCode: 404, statusMessage: 'unknown field' });
  }
  if (third === 'index.json') return indexOf(known, kind);
  const bytes = gridOf(known, kind, fourth ?? '');
  if (bytes.length === 0) {
    throw createError({ statusCode: 404, statusMessage: 'no grid' });
  }
  setHeader(event, 'content-type', 'application/octet-stream');
  return bytes;
});

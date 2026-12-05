import {
  defineComponent,
  h,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
} from 'vue';
import type { Component, PropType } from 'vue';
import type { StyleSpecification } from 'maplibre-gl';
import type { Grid } from '@geoql/maplibre-gl-weather';
import type { GlobeDataSource, GlobeLayer } from '../types';
import { GlobeSkeleton } from './GlobeSkeleton';
import { useGlobeMap } from '../composables/use-globe-map';
import type { DistrictSource } from '../composables/use-globe-map';
import type { WindPair } from '../composables/use-globe-particles';

/** Everything the globe draws; the page supplies all of it. */
export interface GlobeCanvasProps {
  readonly layers: readonly GlobeLayer[];
  readonly dataSource: GlobeDataSource;
  readonly style: StyleSpecification;
  readonly status: 'loading' | 'ready' | 'empty' | 'error';
  readonly centroid?: readonly [number, number] | null;
  readonly reducedMotion?: boolean;
  readonly frames?: readonly Grid[];
  readonly mix?: number;
  readonly palette?: readonly string[] | null;
  readonly wind?: WindPair | null;
  readonly district?: DistrictSource | null;
}

/**
 * The globe itself. It draws the skeleton until the caller's data is ready,
 * mounts a WebGL map only where its host has a size, and rotates slowly until
 * the visitor touches it. `data-globe` carries the caller's status: it is what
 * the 2.5 s budget waits for.
 */
const GlobeCanvasComponent = defineComponent({
  name: 'GlobeCanvas',
  props: {
    layers: { type: Array as PropType<readonly GlobeLayer[]>, required: true },
    dataSource: { type: Object as PropType<GlobeDataSource>, required: true },
    style: { type: Object as PropType<StyleSpecification>, required: true },
    status: { type: String, required: true },
    centroid: {
      type: Array as unknown as PropType<readonly [number, number] | null>,
      default: null,
    },
    reducedMotion: { type: Boolean, default: false },
    frames: { type: Array as PropType<readonly Grid[]>, default: () => [] },
    mix: { type: Number, default: 0 },
    palette: {
      type: Array as PropType<readonly string[] | null>,
      default: null,
    },
    wind: { type: Object as PropType<WindPair | null>, default: null },
    district: {
      type: Object as PropType<DistrictSource | null>,
      default: null,
    },
  },
  emits: ['idle'],
  setup(props, { emit }) {
    const host = ref<HTMLElement | null>(null);
    const frames = ref<readonly Grid[]>(props.frames);
    const mix = ref<number>(props.mix);
    const wind = ref<WindPair | null>(props.wind);
    const district = ref<DistrictSource | null>(props.district);
    const mountWhen = ref(props.status === 'ready');

    const globe = useGlobeMap({
      host,
      style: props.style,
      centroid: props.centroid,
      reducedMotion: props.reducedMotion,
      source: props.dataSource,
      frames,
      mix,
      palette: props.palette,
      wind,
      district,
      mountWhen,
      onIdle: () => emit('idle'),
    });

    watch(
      () => props.frames,
      (value) => {
        frames.value = value;
      },
    );
    watch(
      () => props.mix,
      (value) => {
        mix.value = value;
      },
    );
    watch(
      () => props.wind,
      (value) => {
        wind.value = value;
      },
    );
    watch(
      () => props.district,
      (value) => {
        district.value = value;
      },
    );
    watch(
      () => props.status,
      (value) => {
        mountWhen.value = value === 'ready';
      },
    );

    onMounted(() => {
      if (props.status === 'ready') void globe.mount();
    });
    onBeforeUnmount(() => globe.dispose());

    return () =>
      h(
        'div',
        {
          ref: host,
          class: 'globe-canvas',
          'data-globe': props.status,
          'data-globe-host': '',
        },
        props.status === 'loading' ? [h(GlobeSkeleton)] : [],
      );
  },
});

export const GlobeCanvas: Component = GlobeCanvasComponent;

<script setup lang="ts">
  import { computed, ref, watch } from 'vue';
  import type { GlobeExperienceProps } from '../types';
  import type { GlobePoint } from '../composables/use-globe-map';
  import { useGlobeExperience } from '../composables/use-globe-experience';
  import { dayLabel, runLabel } from '../utils/dates';
  import GlobeCountryChip from './GlobeCountryChip.vue';
  import GlobeSheet from './GlobeSheet.vue';
  import type { Detent } from './GlobeSheet.vue';
  import GlobeCanvas from './GlobeCanvas.vue';
  import GlobeDockFoot from './GlobeDockFoot.vue';
  import GlobeLegend from './GlobeLegend.vue';
  import GlobeReadout from './GlobeReadout.vue';
  import GlobeToolbar from './GlobeToolbar.vue';
  import { VControlTime } from '@geoql/v-maplibre';
  import type { TimeStep } from '@geoql/v-maplibre';

  /**
   * The whole globe experience, one component for every host: the map, the
   * controls over it (topic, model), the key to the colours with its choices,
   * the time axis, the value under the pointer, and the slots a host fills with
   * what only it knows (a district panel, a lock, the credits). One thing at a
   * time: a topic shows its own field, and only Wind shows particles unless the
   * reader turns them on.
   */
  const props = withDefaults(defineProps<GlobeExperienceProps>(), {
    scheme: 'light',
    centroid: null,
    district: null,
    reducedMotion: false,
    enabled: true,
    start: undefined,
    immersive: false,
    countries: () => [],
    country: '',
  });

  const emit = defineEmits<{
    select: [areaId: string];
    layer: [layerId: string];
    model: [model: string];
    country: [code: string];
    /** The day on screen changed (an index into the run's days). */
    day: [index: number];
    /** The first field is on the map (once). */
    ready: [];
    /** The reader's detail panel closed (its own close, or `closeDetail()`). */
    close: [];
    /** The reader did something with the globe, once per kind: for a host's analytics. */
    interact: [
      kind: 'topic' | 'model' | 'day' | 'play' | 'district' | 'overlay',
    ];
  }>();

  const globe = useGlobeExperience({
    layers: props.layers,
    source: props.dataSource,
    fetchJson: props.fetchJson,
    fetchBytes: props.fetchBytes,
    reducedMotion: props.reducedMotion,
    enabled: () => props.enabled,
    start: props.start,
  });

  const point = ref<GlobePoint | null>(null);
  const selected = ref<string | null>(null);
  const reading = computed(() =>
    point.value ? globe.reading(point.value.lon, point.value.lat) : null,
  );
  // The wind overlay is offered on a topic that is not wind, when the wind
  // layer publishes the model that is showing.
  const windLayer = props.layers.find((l) => l.fields[0]?.startsWith('wind'));
  const overlayLabel = computed(() =>
    !globe.windTopic.value && windLayer?.models.includes(globe.model.value)
      ? (windLayer.topicLabel ?? windLayer.label).split(' ')[0]!
      : null,
  );
  const stamp = computed(() =>
    globe.run.value
      ? `${props.modelLabels[globe.model.value]} · ${runLabel(globe.run.value)}`
      : '',
  );

  // A first day that starts part way through is said so, on the day it is.
  const partialNote = computed(() =>
    globe.partial.value === null
      ? ''
      : `this day starts ${String(globe.partial.value).padStart(2, '0')}:00 UTC`,
  );

  let readyTold = false;
  watch(
    globe.status,
    (status) => {
      if (status !== 'ready' || readyTold) return;
      readyTold = true;
      emit('ready');
    },
    { immediate: true },
  );
  watch(globe.layerId, (id) => emit('layer', id));
  watch(globe.model, (id) => emit('model', id));
  // Only a settled whole day is reported: a playing loop would flood a URL.
  watch(
    () => Math.floor(globe.position.value + 1e-6),
    (index) => {
      if (!globe.playback.playing.value) emit('day', index);
    },
  );
  watch(globe.playback.playing, (on) => {
    if (!on) emit('day', Math.floor(globe.position.value + 1e-6));
  });
  const told = new Set<string>();
  const interacted = (
    kind: 'topic' | 'model' | 'day' | 'play' | 'district' | 'overlay',
  ): void => {
    if (told.has(kind)) return;
    told.add(kind);
    emit('interact', kind);
  };
  watch(globe.layerId, () => (selected.value = null));
  const detent = ref<Detent>('collapsed');
  const pick = (areaId: string): void => {
    selected.value = areaId;
    interacted('district');
    emit('select', areaId);
    // A district's detail lives in the sheet, never further down the page.
    if (props.immersive) detent.value = 'full';
  };
  // A host (and a test) can open a district's detail without a map tap.
  defineExpose({ select: pick, closeDetail: () => closeDetail() });
  // The day on screen, whole. Play moves `position` every animation frame;
  // the template reads this instead, so it renders once per day, not per frame.
  const dayOnScreen = computed(() => Math.round(globe.position.value));
  const shortDay = computed(() => {
    const iso = globe.days.value[dayOnScreen.value];
    return iso ? dayLabel(iso) : '';
  });
  function closeDetail(): void {
    if (selected.value === null) return;
    selected.value = null;
    detent.value = 'half';
    emit('close');
  }
  /** The run's days as the library time control's steps (`Sat 5 Dec`). */
  const daySteps = computed((): TimeStep[] =>
    globe.days.value.map((iso) => ({ label: dayLabel(iso), value: iso })),
  );
</script>

<template>
  <div class="globe-wrap" :class="{ 'globe-immersive': immersive }">
    <section
      class="globe-exp"
      :data-globe-state="globe.status.value"
      :data-globe-layer="globe.layerId.value"
      :data-globe-model="globe.model.value"
      :data-globe-particles="globe.particles.value ? 'on' : 'off'"
      :data-globe-frames="globe.frames.value.length"
      data-globe-experience
    >
      <GlobeCanvas
        class="globe-exp-stage"
        :layers="layers"
        :data-source="dataSource"
        :style="style"
        :scheme="scheme"
        :status="enabled ? 'ready' : 'loading'"
        :centroid="centroid"
        :reduced-motion="reducedMotion"
        :frames="globe.frames.value"
        :mix="globe.mix"
        :palette="globe.palette.value"
        :wind="globe.wind.value"
        :particles="globe.particles.value"
        :district="district"
        :immersive="immersive"
        @select="pick"
        @point="point = $event"
      />
      <template v-if="immersive">
        <div class="globe-corner">
          <GlobeCountryChip
            v-if="countries.length > 0"
            :countries="countries"
            :country="country"
            @pick="emit('country', $event)"
          />
        </div>
        <GlobeReadout
          v-if="reading"
          class="globe-immersive-readout"
          :value="reading.value"
          :unit="reading.unit"
          :detail="reading.detail"
        />
        <p
          v-if="
            globe.status.value === 'error' || globe.status.value === 'empty'
          "
          class="globe-exp-note"
          data-globe-note
        >
          {{
            globe.status.value === 'error'
              ? 'The forecast did not load.'
              : 'No forecast for this layer yet.'
          }}
          <button
            v-if="globe.status.value === 'error'"
            type="button"
            class="globe-exp-retry"
            @click="globe.reload()"
          >
            Try again
          </button>
        </p>
        <div class="globe-exp-lock"><slot name="lock" /></div>
        <div v-if="$slots['cta']" class="globe-cta" data-globe-cta>
          <slot name="cta" />
        </div>
        <GlobeSheet
          v-model:detent="detent"
          :topic="globe.topic.value?.label ?? ''"
          :day="shortDay"
          :playing="globe.playback.playing.value"
          :has-more="true"
          @play="
            interacted('play');
            globe.playback.toggle();
          "
        >
          <template #controls>
            <GlobeToolbar
              :topics="globe.topics"
              :topic-id="globe.topic.value?.id ?? ''"
              :models="globe.models.value"
              :model-id="globe.model.value"
              :model-labels="modelLabels"
              @topic="
                interacted('topic');
                globe.selectTopic($event);
              "
              @model="
                interacted('model');
                globe.setModel($event);
              "
            />
            <GlobeLegend
              v-if="globe.legend.value"
              :legend="globe.legend.value"
              :variants="globe.topic.value?.layers ?? []"
              :layer-id="globe.layerId.value"
              :overlay-label="overlayLabel"
              :overlay="globe.overlay.value"
              @layer="globe.selectLayer"
              @overlay="globe.overlay.value = $event"
            />
          </template>
          <template #time>
            <VControlTime
              position="inline"
              title="Day (UTC)"
              :steps="daySteps"
              :model-value="dayOnScreen"
              :interval="1200"
              :max-tick-labels="2"
              @update:model-value="
                interacted('day');
                globe.setDay($event);
              "
              @play="interacted('play')"
            />
            <GlobeDockFoot :stamp="stamp" :note="partialNote">
              <template #credit><slot name="credit" /></template>
            </GlobeDockFoot>
          </template>
          <template #more>
            <div v-if="selected" data-globe-panel>
              <slot name="panel" :area-id="selected" :close="closeDetail" />
            </div>
            <slot name="more" :close="() => (detent = 'half')" />
          </template>
        </GlobeSheet>
      </template>
      <template v-else>
        <div class="globe-exp-top">
          <GlobeToolbar
            :topics="globe.topics"
            :topic-id="globe.topic.value?.id ?? ''"
            :models="globe.models.value"
            :model-id="globe.model.value"
            :model-labels="modelLabels"
            @topic="globe.selectTopic"
            @model="globe.setModel"
          />
        </div>
        <div v-if="selected" class="globe-exp-panel" data-globe-panel>
          <slot
            name="panel"
            :area-id="selected"
            :close="() => (selected = null)"
          />
        </div>
        <div class="globe-exp-low">
          <GlobeReadout
            v-if="reading"
            :value="reading.value"
            :unit="reading.unit"
            :detail="reading.detail"
          />
          <p
            v-if="
              globe.status.value === 'error' || globe.status.value === 'empty'
            "
            class="globe-exp-note"
            data-globe-note
          >
            {{
              globe.status.value === 'error'
                ? 'The forecast did not load.'
                : 'No forecast for this layer yet.'
            }}
            <button
              v-if="globe.status.value === 'error'"
              type="button"
              class="globe-exp-retry"
              @click="globe.reload()"
            >
              Try again
            </button>
          </p>
          <div class="globe-exp-lock"><slot name="lock" /></div>
          <div class="globe-exp-dock">
            <GlobeLegend
              v-if="globe.legend.value"
              :legend="globe.legend.value"
              :variants="globe.topic.value?.layers ?? []"
              :layer-id="globe.layerId.value"
              :overlay-label="overlayLabel"
              :overlay="globe.overlay.value"
              @layer="globe.selectLayer"
              @overlay="globe.overlay.value = $event"
            />
            <VControlTime
              position="inline"
              title="Day (UTC)"
              :steps="daySteps"
              :model-value="dayOnScreen"
              :interval="1200"
              :max-tick-labels="2"
              @update:model-value="globe.setDay"
            />
            <GlobeDockFoot :stamp="stamp" :note="partialNote">
              <template #credit><slot name="credit" /></template>
            </GlobeDockFoot>
          </div>
        </div>
      </template>
    </section>
  </div>
</template>

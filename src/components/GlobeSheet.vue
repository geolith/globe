<script setup lang="ts">
  import { ref } from 'vue';

  /**
   * The one control cluster of the immersive globe. On a phone it is a bottom
   * sheet with three detents: collapsed (one row: topic, day, play, at most 72
   * px, so the map keeps 80 % of the screen), half (the choices, the key, the
   * time) and full (the detail and the downloads). On a wide view the same
   * pieces become a left rail and a bar docked bottom-centre (CSS only).
   */
  export type Detent = 'collapsed' | 'half' | 'full';

  const detent = defineModel<Detent>('detent', { default: 'collapsed' });
  defineProps<{
    topic: string;
    day: string;
    playing: boolean;
    hasMore: boolean;
  }>();
  const emit = defineEmits<{ play: [] }>();

  const order: Detent[] = ['collapsed', 'half', 'full'];
  const step = (by: number): void => {
    const next = order.indexOf(detent.value) + by;
    detent.value = order[Math.max(0, Math.min(order.length - 1, next))]!;
  };

  // A drag on the grip moves one detent; a tap moves up, or back to the map.
  let startY = 0;
  const moved = ref(false);
  const down = (event: PointerEvent): void => {
    startY = event.clientY;
    moved.value = false;
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
  };
  const up = (event: PointerEvent): void => {
    const dy = event.clientY - startY;
    if (Math.abs(dy) > 24) {
      moved.value = true;
      step(dy < 0 ? 1 : -1);
    }
  };
  const tap = (): void => {
    if (moved.value) return;
    detent.value = detent.value === 'collapsed' ? 'half' : 'collapsed';
  };
</script>

<template>
  <aside class="globe-sheet" :data-detent="detent" data-globe-sheet>
    <div class="globe-sheet-head">
      <button
        type="button"
        class="globe-sheet-grip"
        :aria-label="
          detent === 'collapsed' ? 'Open the controls' : 'Close the controls'
        "
        :aria-expanded="detent !== 'collapsed'"
        @pointerdown="down"
        @pointerup="up"
        @click="tap"
      >
        <span aria-hidden="true"></span>
      </button>
      <div class="globe-sheet-row" data-globe-collapsed-row>
        <button
          type="button"
          class="globe-sheet-topic"
          @click="detent = 'half'"
        >
          {{ topic }}
        </button>
        <span class="globe-sheet-day" data-globe-day-short>{{ day }}</span>
        <button
          type="button"
          class="globe-sheet-play"
          :aria-label="playing ? 'Pause' : 'Play the week'"
          @click="emit('play')"
        >
          <svg viewBox="0 0 24 24" class="globe-slider-icon" aria-hidden="true">
            <path v-if="playing" d="M7 5h4v14H7zM13 5h4v14h-4z" />
            <path v-else d="M8 5v14l11-7z" />
          </svg>
        </button>
      </div>
    </div>
    <div class="globe-sheet-body">
      <div class="globe-sheet-controls"><slot name="controls" /></div>
      <div class="globe-sheet-time"><slot name="time" /></div>
      <div v-if="hasMore" class="globe-sheet-more"><slot name="more" /></div>
    </div>
  </aside>
</template>

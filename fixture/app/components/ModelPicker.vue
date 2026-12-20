<script setup lang="ts">
  import { computed } from 'vue';
  import { useModelForm } from '~/composables/use-model-form';
  import { fieldInvalid } from '~/utils/form';

  // The demo shell's model picker: a TanStack Form field on the vendored
  // Field parts (the one form in the fixture app). The globe reports the
  // model; the field follows, and a choice sets the globe's model.
  const props = defineProps<{
    model: string;
    models: readonly string[];
    modelLabels: Record<string, string>;
    setModel: (model: string) => void;
  }>();
  const { form } = useModelForm({
    model: computed(() => props.model),
    setModel: (model) => props.setModel(model),
  });
</script>

<template>
  <form class="shell-model" novalidate @submit.prevent="form.handleSubmit()">
    <form.Field name="model">
      <template #default="{ field }">
        <Field class="shell-model-field" :data-invalid="fieldInvalid(field)">
          <FieldLabel class="font-normal text-xs" :for="field.name"
            >Model</FieldLabel
          >
          <select
            :id="field.name"
            :name="field.name"
            :value="field.state.value"
            :aria-invalid="fieldInvalid(field)"
            @change="
              field.handleChange(($event.target as HTMLSelectElement).value)
            "
            @blur="field.handleBlur"
          >
            <option v-for="m in models" :key="m" :value="m">
              {{ modelLabels[m] }}
            </option>
          </select>
          <FieldError
            v-if="fieldInvalid(field)"
            :errors="field.state.meta.errors"
          />
        </Field>
      </template>
    </form.Field>
  </form>
</template>

<style scoped>
  .shell-model-field {
    flex-direction: row;
    align-items: center;
    gap: 0.5rem;
    width: auto;
  }
</style>

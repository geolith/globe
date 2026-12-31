import { useForm } from '@tanstack/vue-form';
import { watch, type Ref } from 'vue';

import { modelFormSchema } from '../types/forms/model';

/**
 * The demo shell's model picker: one select field, validated by the schema in
 * app/types/forms/model.ts and synced both ways with the globe's model.
 */
export function useModelForm(options: {
  model: Ref<string>;
  setModel: (model: string) => void;
}) {
  const form = useForm({
    defaultValues: { model: options.model.value },
    validators: [
      { triggers: ['blur'], run: modelFormSchema },
      { run: modelFormSchema },
    ],
    listeners: [
      {
        triggers: ['change'],
        run: ({ value }) => {
          options.setModel(value.model);
        },
      },
    ],
    onSubmit: ({ value }) => {
      options.setModel(value.model);
    },
  });
  watch(
    () => options.model.value,
    (value) => {
      if (value !== form.state.values.model) form.setFieldValue('model', value);
    },
  );
  return { form };
}

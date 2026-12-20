import { z } from 'zod';

/** The forecast model the globe shows: one of the offered model ids. */
export const modelFormSchema = z.object({
  model: z.string().min(1, { message: 'Choose a forecast model.' }),
});

export type ModelFormValues = z.infer<typeof modelFormSchema>;

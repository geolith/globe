// The shadcn-vue TanStack Form guide's isInvalid helper, named once:
// a field shows its error only after it has been touched (submit
// touches every field).
export function fieldInvalid(field: {
  state: { meta: { isTouched: boolean; isValid: boolean } };
}): boolean {
  return field.state.meta.isTouched && !field.state.meta.isValid;
}

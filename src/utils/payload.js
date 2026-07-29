export function unwrapData(value) {
  return value?.data ?? value;
}

export function unwrapAction(action) {
  return action?.payload ?? action;
}

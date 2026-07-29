export function createFieldHandler(setState) {
  return (field) => (event) => {
    const { value } = event.target;
    setState((prev) => ({ ...prev, [field]: value }));
  };
}

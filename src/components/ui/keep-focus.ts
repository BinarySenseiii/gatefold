export function keepMovedFocus(event: Event) {
  const { activeElement, body } = document;
  const closing = event.target;
  const moved =
    activeElement &&
    activeElement !== body &&
    !(closing instanceof Node && closing.contains(activeElement));
  if (moved) event.preventDefault();
}

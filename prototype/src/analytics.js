// Local DOM events are an integration point for the operator's analytics receiver.
// Never pass a form, account, URL, free-text search term or exception to a receiver.
export function track(name) {
  window.dispatchEvent(new CustomEvent('peerup:analytics', { detail: { event: name } }));
}

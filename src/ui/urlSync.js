// Keeps the query string in sync with the app state, so every view is shareable.
// The encoding itself is pure and lives in core/urlState.js.

import { decodeState, encodeState, updateSection } from "../core/urlState.js";
import { debounce } from "./dom.js";

let state = decodeState(window.location.search);

const writeUrl = debounce(() => {
  const { pathname, hash } = window.location;
  window.history.replaceState(null, "", pathname + encodeState(state) + hash);
}, 250);

export const getState = () => state;

// Full link to the current view (does not wait for the debounced URL write)
export const shareUrl = () => {
  const { origin, pathname } = window.location;
  return origin + pathname + encodeState(state);
};

export const saveSection = (section, patch) => {
  state = updateSection(state, section, patch);
  writeUrl();
};

export const saveTab = (tab) => {
  state = { ...state, tab };
  writeUrl();
};

// Keeps the query string in sync with the app state, so every view is shareable.
// The encoding itself is pure and lives in core/urlState.js.
//
// Typing replaces the current history entry. Discrete jumps (an example, a tab,
// the other calculator) call checkpoint() first, so Back undoes them.

import { decodeState, encodeState, updateSection } from "../core/urlState.js";
import { debounce } from "./dom.js";

let state = decodeState(window.location.search);

const currentUrl = () => window.location.pathname + encodeState(state);

const replaceUrl = () => window.history.replaceState(null, "", currentUrl());

const writeUrl = debounce(replaceUrl, 250);

export const getState = () => state;

// Full link to the current view (does not wait for the debounced URL write)
export const shareUrl = () => window.location.origin + currentUrl();

export const saveSection = (section, patch) => {
  state = updateSection(state, section, patch);
  writeUrl();
};

export const saveTab = (tab) => {
  state = { ...state, tab };
  writeUrl();
};

// Close the current history entry; what is saved next goes into a new one
export const checkpoint = () => {
  writeUrl.cancel();
  replaceUrl();
  window.history.pushState(null, "", currentUrl());
};

// onRestore(state) runs after Back or Forward
export const initHistory = (onRestore) =>
  window.addEventListener("popstate", () => {
    writeUrl.cancel();
    state = decodeState(window.location.search);
    onRestore(state);
  });

// KaTeX rendering helpers. All TeX strings come from our own code, never user text.

import katex from "katex";

const OPTIONS = { throwOnError: false, strict: "ignore" };

export const texToHtml = (tex, displayMode = false) =>
  katex.renderToString(tex, { ...OPTIONS, displayMode });

export const renderTex = (el, tex, displayMode = false) =>
  katex.render(tex, el, { ...OPTIONS, displayMode });

// Render every [data-tex] (inline) and [data-tex-display] element inside root
export const renderStaticTex = (root = document) => {
  for (const el of root.querySelectorAll("[data-tex]")) renderTex(el, el.dataset.tex);
  for (const el of root.querySelectorAll("[data-tex-display]")) renderTex(el, el.dataset.texDisplay, true);
};

/** Splits the logo (scripts/logo.svg) into the parts that opening.css moves. vite.config.ts puts the result in the page. */
export function openingArt(logo: string): string {
  let art = logo.trim();
  const swap = (from: string, to: string) => {
    if (art.split(from).length !== 2)
      throw new Error(
        `The logo changed, so the opening animation cannot find: ${from}`,
      );
    art = art.replace(from, () => to);
  };
  // Yuki rises from behind the wallet, so nothing of it may show below the wallet's top edge.
  swap(
    '<svg viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg">',
    '<svg viewBox="0 0 524 524"><clipPath id="opening-edge"><path d="M-200-400H800V342H-200Z"/></clipPath>' +
      '<g clip-path="url(#opening-edge)"><g class="rise"><g class="idle">',
  );
  swap('scale(0.76)"><g><g>', 'scale(0.76)"><g><g class="ear-l">');
  swap('<g><path d="M420 180', '<g class="ear-r"><path d="M420 180');
  for (const [eye, angle] of [
    ["ba", "-14"],
    ["bb", "-26"],
  ]) {
    swap(`<clipPath id="${eye}">`, `<clipPath id="opening-${eye}">`);
    swap(
      `<g clip-path="url(#${eye})"><g>`,
      `<g clip-path="url(#opening-${eye})"><g class="gaze">`,
    );
    swap(`rotate(${angle})"><g>`, `rotate(${angle})"><g class="blink">`);
  }
  const wallet = '<g transform="translate(0 46)';
  const left = '<g transform="translate(150 322)';
  const right = '<g transform="translate(232 322)';
  swap(wallet, `</g></g></g><g class="wallet">${wallet}`);
  swap(left, `</g><g class="paw-l">${left}`);
  swap(right, `</g><g class="paw-r">${right}`);
  swap("</svg>", "</g></svg>");
  return art;
}

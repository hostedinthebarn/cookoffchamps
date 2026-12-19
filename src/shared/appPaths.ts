/**
 * The addresses the app itself draws, in one list for both sides: the browser picks the view from it, and the
 * Worker answers 200 with the app shell for these and 404 for anything that is neither one of them nor a file
 * (SW-204). With a 200 for every address, Google reported a cut-off link as a "Soft 404".
 */
export const APP_PATHS = {
  home: /^\/$/,
  code: /^\/c\/([^/]+)$/,
  vote: /^\/v\/([^/]+)$/,
  manage: /^\/e\/([^/]+)$/,
  reveal: /^\/e\/([^/]+)\/reveal$/,
  print: /^\/e\/([^/]+)\/print\/(poster|cards)$/,
  judge: /^\/j\/([^/]+)$/,
};

export const isAppPath = (path: string): boolean => Object.values(APP_PATHS).some((pattern) => pattern.test(path));

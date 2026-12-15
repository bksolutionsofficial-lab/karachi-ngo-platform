declare const __APP_BUILD_VERSION__: string;
declare const __APP_BUILD_TIME__: string;

export const BUILD_INFO = Object.freeze({
  version: typeof __APP_BUILD_VERSION__ === 'undefined' ? 'local' : __APP_BUILD_VERSION__,
  builtAt: typeof __APP_BUILD_TIME__ === 'undefined' ? 'development build' : __APP_BUILD_TIME__,
});

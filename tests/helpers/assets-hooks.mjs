// Node module hooks for UI unit tests: image, audio and CSS imports become a plain file-path string, as Vite would give.
const ASSET = /\.(png|jpe?g|webp|gif|svg|mp3|mp4|wav|css)(\?.*)?$/i;
export async function resolve(specifier, context, next) {
  if (ASSET.test(specifier)) {
    const url = new URL(specifier, context.parentURL ?? 'file:///').href;
    return { url: `${url}${url.includes('?') ? '&' : '?'}tandem-asset`, shortCircuit: true };
  }
  return next(specifier, context);
}
export async function load(url, context, next) {
  if (url.endsWith('tandem-asset')) {
    const path = new URL(url).pathname.replace(/\?.*$/, '');
    return { format: 'module', source: `export default ${JSON.stringify(path.split('/').slice(-3).join('/'))};`, shortCircuit: true };
  }
  return next(url, context);
}

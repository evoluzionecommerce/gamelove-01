// Avvia il controllo dei budget (scripts/budget-check.ts) con Vite, senza browser.
// Il canvas delle texture non esiste fuori dal browser: ne basta uno finto.
const fakeCtx = new Proxy(
  { createImageData: (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }) },
  { get: (t, k) => (k in t ? t[k] : () => fakeGradient) },
);
const fakeGradient = { addColorStop() {} };
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => fakeCtx, style: {} }) };
globalThis.window = globalThis;
globalThis.matchMedia = () => ({ matches: false, addEventListener() {} });
const { createServer } = await import('vite');
const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
try {
  await server.ssrLoadModule('/scripts/budget-check.ts');
} finally {
  await server.close();
}

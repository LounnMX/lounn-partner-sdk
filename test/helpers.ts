export const CLIENT_ID = '3f2b8c1e-9a4d-4e6f-8b7a-1c2d3e4f5a6b';
export const PROD_ORIGIN = 'https://app.lounn.mx';

export function makeContainer(id = 'widget'): HTMLElement {
  const el = document.createElement('div');
  el.id = id;
  document.body.appendChild(el);
  return el;
}

export function getIframe(container: Element): HTMLIFrameElement {
  const iframe = container.querySelector('iframe');
  if (!iframe) throw new Error('iframe not mounted');
  return iframe;
}

export function envelope(type: string, payload: unknown): Record<string, unknown> {
  return { source: 'lounn-partner-widget', version: 1, type, payload };
}

/** Simulates a postMessage received by the parent window. */
export function post(
  data: unknown,
  { origin = PROD_ORIGIN, source }: { origin?: string; source?: Window | null } = {},
): void {
  window.dispatchEvent(new MessageEvent('message', { data, origin, source: source ?? null }));
}

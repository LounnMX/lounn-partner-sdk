import type { MountOptions, MountedWidget, ReadyInfo } from './types';
import {
  getParentOrigin,
  resolveContainer,
  validateBaseUrl,
  validateCallback,
  validateClientId,
  validateTheme,
} from './validate';

/** `source` field of every message sent by the widget iframe. */
export const MESSAGE_SOURCE = 'lounn-partner-widget';
/** Protocol version understood by this SDK. */
export const PROTOCOL_VERSION = 1;
/** Prefix of the DOM CustomEvents dispatched on the container. */
export const DOM_EVENT_PREFIX = 'lounn-partner:';

const EMBED_PATH = '/embed/partner';
const INITIAL_HEIGHT = 480;
const MAX_HEIGHT = 20000;
const EVENT_NAME_RE = /^[a-z][a-z0-9_]*(?:\.[a-z][a-z0-9_]*)+$/;

const mounted: HTMLElement[] = [];

interface Envelope {
  source: string;
  version: number;
  type: string;
  payload: Record<string, unknown>;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isEnvelope(data: unknown): data is Envelope {
  return (
    isObject(data) &&
    data.source === MESSAGE_SOURCE &&
    data.version === PROTOCOL_VERSION &&
    typeof data.type === 'string' &&
    isObject(data.payload)
  );
}

function safeCall(fn: () => void): void {
  try {
    fn();
  } catch (err) {
    // A failing partner callback must not break the message bridge.
    setTimeout(() => {
      throw err;
    });
  }
}

/**
 * Mounts the Lounn partner widget inside `options.container`.
 *
 * @throws {TypeError} when an option is invalid or the container already hosts a widget.
 */
export function mount(options: MountOptions): MountedWidget {
  if (!isObject(options)) throw new TypeError('[LounnPartner] `mount` expects an options object.');

  const container = resolveContainer(options.container);
  const clientId = validateClientId(options.clientId);
  const theme = validateTheme(options.theme);
  const origin = validateBaseUrl(options.baseUrl);
  const onEvent = validateCallback(options.onEvent, 'onEvent');
  const onReady = validateCallback(options.onReady, 'onReady');
  const parentOrigin = getParentOrigin();

  if (mounted.indexOf(container) !== -1) {
    throw new TypeError('[LounnPartner] a widget is already mounted in this container; call unmount() first.');
  }

  const params = new URLSearchParams({ clientId, parentOrigin });
  if (theme.primaryColor) params.set('primaryColor', theme.primaryColor);
  if (theme.logoUrl) params.set('logoUrl', theme.logoUrl);
  if (theme.partnerName) params.set('partnerName', theme.partnerName);

  const iframe = document.createElement('iframe');
  iframe.src = origin + EMBED_PATH + '?' + params.toString();
  iframe.title = theme.partnerName ? theme.partnerName + ' - Lounn' : 'Lounn';
  iframe.setAttribute('loading', 'lazy');
  iframe.setAttribute('allow', 'clipboard-write');
  iframe.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
  iframe.style.cssText = 'display:block;width:100%;border:0;height:' + INITIAL_HEIGHT + 'px;';

  const dispatch = (name: string, detail: unknown): void => {
    container.dispatchEvent(new CustomEvent(DOM_EVENT_PREFIX + name, { detail, bubbles: true }));
  };

  const onMessage = (event: MessageEvent): void => {
    if (event.origin !== origin) return;
    if (!iframe.contentWindow || event.source !== iframe.contentWindow) return;
    const message = event.data;
    if (!isEnvelope(message)) return;
    const payload = message.payload;

    if (message.type === 'resize') {
      const height = payload.height;
      if (typeof height !== 'number' || !isFinite(height) || height < 0) return;
      iframe.style.height = Math.min(Math.ceil(height), MAX_HEIGHT) + 'px';
    } else if (message.type === 'ready') {
      const info: ReadyInfo = {
        organizationName: typeof payload.organizationName === 'string' ? payload.organizationName : '',
      };
      if (onReady) safeCall(() => onReady(info));
      dispatch('ready', info);
    } else if (message.type === 'event') {
      const name = payload.name;
      if (typeof name !== 'string' || name.length > 64 || !EVENT_NAME_RE.test(name)) return;
      const data = isObject(payload.data) ? payload.data : {};
      if (onEvent) safeCall(() => onEvent(name, data));
      dispatch(name, data);
    }
  };

  window.addEventListener('message', onMessage);
  container.appendChild(iframe);
  mounted.push(container);

  let active = true;
  return {
    unmount(): void {
      if (!active) return;
      active = false;
      window.removeEventListener('message', onMessage);
      if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
      const index = mounted.indexOf(container);
      if (index !== -1) mounted.splice(index, 1);
    },
  };
}

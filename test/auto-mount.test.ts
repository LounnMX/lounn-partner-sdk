import { afterEach, describe, expect, it, vi } from 'vitest';
import { autoMount } from '../src/auto-mount';
import { CLIENT_ID, PROD_ORIGIN, envelope, getIframe, makeContainer, post } from './helpers';

afterEach(() => {
  document.body.innerHTML = '';
});

function makeScript(attrs: Record<string, string>): HTMLScriptElement {
  const script = document.createElement('script');
  for (const [key, value] of Object.entries(attrs)) script.setAttribute(key, value);
  document.body.appendChild(script);
  return script;
}

describe('autoMount', () => {
  it('does nothing without data-client-id', async () => {
    expect(await autoMount(makeScript({}))).toBeNull();
    expect(await autoMount(null)).toBeNull();
    expect(document.querySelector('iframe')).toBeNull();
  });

  it('mounts into data-container with the theme from data attributes', async () => {
    const container = makeContainer('lounn');
    const script = makeScript({
      'data-client-id': CLIENT_ID,
      'data-container': '#lounn',
      'data-primary-color': '#0055ff',
      'data-logo-url': 'https://cdn.example.com/logo.svg',
      'data-partner-name': 'Acme',
    });
    const widget = await autoMount(script);
    expect(widget).not.toBeNull();
    const params = new URL(getIframe(container).src).searchParams;
    expect(params.get('clientId')).toBe(CLIENT_ID);
    expect(params.get('primaryColor')).toBe('#0055ff');
    expect(params.get('logoUrl')).toBe('https://cdn.example.com/logo.svg');
    expect(params.get('partnerName')).toBe('Acme');
  });

  it('creates a container right after the script when data-container is omitted', async () => {
    const script = makeScript({ 'data-client-id': CLIENT_ID });
    await autoMount(script);
    const next = script.nextElementSibling as HTMLElement;
    expect(next.tagName).toBe('DIV');
    expect(new URL(getIframe(next).src).origin).toBe(PROD_ORIGIN);
  });

  it('honours data-base-url', async () => {
    const script = makeScript({ 'data-client-id': CLIENT_ID, 'data-base-url': 'https://staging.lounn.mx' });
    await autoMount(script);
    expect(new URL(getIframe(script.nextElementSibling!).src).origin).toBe('https://staging.lounn.mx');
  });

  it('emits DOM CustomEvents on the container', async () => {
    const container = makeContainer('lounn');
    await autoMount(makeScript({ 'data-client-id': CLIENT_ID, 'data-container': '#lounn' }));
    const listener = vi.fn();
    container.addEventListener('lounn-partner:offer.accepted', listener);
    const data = { companyUuid: 'c', applicationUuid: 'a', offerUuid: 'o', status: 'accepted' };
    post(envelope('event', { name: 'offer.accepted', data }), { source: getIframe(container).contentWindow });
    expect((listener.mock.calls[0][0] as CustomEvent).detail).toEqual(data);
  });

  it('waits for DOMContentLoaded while the document is loading', async () => {
    const state = vi.spyOn(document, 'readyState', 'get').mockReturnValue('loading');
    const script = makeScript({ 'data-client-id': CLIENT_ID, 'data-container': '#later' });
    const pending = autoMount(script);
    makeContainer('later');
    state.mockRestore();
    document.dispatchEvent(new Event('DOMContentLoaded'));
    expect(await pending).not.toBeNull();
    expect(document.querySelector('#later iframe')).not.toBeNull();
  });

  it('logs instead of throwing on invalid configuration', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(await autoMount(makeScript({ 'data-client-id': 'nope' }))).toBeNull();
    expect(error).toHaveBeenCalledWith(expect.objectContaining({ message: expect.stringMatching(/clientId/) }));
  });
});

import { afterEach, describe, expect, it, vi } from 'vitest';
import { mount, version } from '../src/index';
import { CLIENT_ID, PROD_ORIGIN, envelope, getIframe, makeContainer, post } from './helpers';

afterEach(() => {
  document.body.innerHTML = '';
  vi.useRealTimers();
});

function setup(extra: Partial<Parameters<typeof mount>[0]> = {}) {
  const container = makeContainer();
  const onEvent = vi.fn();
  const onReady = vi.fn();
  const widget = mount({ container, clientId: CLIENT_ID, onEvent, onReady, ...extra });
  const iframe = getIframe(container);
  const send = (type: string, payload: unknown, opts: { origin?: string; source?: Window | null } = {}) =>
    post(envelope(type, payload), { source: iframe.contentWindow, ...opts });
  return { container, widget, iframe, onEvent, onReady, send };
}

describe('iframe', () => {
  it('builds the src from baseUrl, clientId, parentOrigin and theme', () => {
    const { iframe } = setup({
      theme: { primaryColor: '#1a2b3c', logoUrl: 'https://cdn.example.com/logo.png', partnerName: ' Acme & Co ' },
    });
    const url = new URL(iframe.src);
    expect(url.origin).toBe(PROD_ORIGIN);
    expect(url.pathname).toBe('/embed/partner');
    expect(url.searchParams.get('clientId')).toBe(CLIENT_ID);
    expect(url.searchParams.get('parentOrigin')).toBe('https://partner.example.com');
    expect(url.searchParams.get('primaryColor')).toBe('#1a2b3c');
    expect(url.searchParams.get('logoUrl')).toBe('https://cdn.example.com/logo.png');
    expect(url.searchParams.get('partnerName')).toBe('Acme & Co');
  });

  it('omits theme params that are not provided', () => {
    const { iframe } = setup();
    expect([...new URL(iframe.src).searchParams.keys()]).toEqual(['clientId', 'parentOrigin']);
  });

  it('sets the attributes required by the contract', () => {
    const { iframe } = setup();
    expect(iframe.getAttribute('allow')).toBe('clipboard-write');
    expect(iframe.getAttribute('loading')).toBe('lazy');
    expect(iframe.title).toBeTruthy();
    expect(iframe.style.width).toBe('100%');
    expect(iframe.style.borderStyle === 'none' || iframe.style.border === '0px' || iframe.style.borderWidth === '0px').toBe(true);
  });

  it('accepts the staging origin and a container selector', () => {
    makeContainer('target');
    mount({ container: '#target', clientId: CLIENT_ID, baseUrl: 'https://staging.lounn.mx/' });
    expect(new URL(getIframe(document.getElementById('target')!).src).origin).toBe('https://staging.lounn.mx');
  });

  it('exposes the version', () => {
    expect(version).toMatch(/^\d+\.\d+\.\d+/);
  });
});

describe('message filtering', () => {
  it('ignores messages from other origins', () => {
    const { iframe, onReady, onEvent, send } = setup();
    send('resize', { height: 900 }, { origin: 'https://evil.example.com' });
    send('ready', { organizationName: 'X' }, { origin: 'https://staging.lounn.mx' });
    send('event', { name: 'company.created', data: {} }, { origin: 'http://app.lounn.mx' });
    expect(iframe.style.height).toBe('480px');
    expect(onReady).not.toHaveBeenCalled();
    expect(onEvent).not.toHaveBeenCalled();
  });

  it('ignores messages whose source is not the widget iframe', () => {
    const { iframe, onReady, send } = setup();
    send('ready', { organizationName: 'X' }, { source: window });
    send('ready', { organizationName: 'X' }, { source: null });
    expect(onReady).not.toHaveBeenCalled();
    expect(iframe.style.height).toBe('480px');
  });

  it('ignores messages from another mounted widget', () => {
    const a = setup();
    const otherContainer = makeContainer('other');
    const onReady = vi.fn();
    mount({ container: otherContainer, clientId: CLIENT_ID, onReady });
    a.send('ready', { organizationName: 'A' });
    expect(a.onReady).toHaveBeenCalledTimes(1);
    expect(onReady).not.toHaveBeenCalled();
  });

  it.each([
    ['wrong source', { source: 'other-widget', version: 1, type: 'ready', payload: {} }],
    ['wrong version', { source: 'lounn-partner-widget', version: 2, type: 'ready', payload: {} }],
    ['string version', { source: 'lounn-partner-widget', version: '1', type: 'ready', payload: {} }],
    ['missing payload', { source: 'lounn-partner-widget', version: 1, type: 'ready' }],
    ['array payload', { source: 'lounn-partner-widget', version: 1, type: 'ready', payload: [] }],
    ['string data', 'ready'],
    ['null data', null],
  ])('ignores envelopes with %s', (_label, data) => {
    const { iframe, onReady } = setup();
    post(data, { source: iframe.contentWindow });
    expect(onReady).not.toHaveBeenCalled();
  });
});

describe('resize', () => {
  it('sets the iframe height from resize messages', () => {
    const { iframe, send } = setup();
    send('resize', { height: 912 });
    expect(iframe.style.height).toBe('912px');
    send('resize', { height: 300.2 });
    expect(iframe.style.height).toBe('301px');
  });

  it('ignores invalid heights and caps huge values', () => {
    const { iframe, send } = setup();
    for (const height of [-1, Number.NaN, Infinity, '500', null]) send('resize', { height });
    expect(iframe.style.height).toBe('480px');
    send('resize', { height: 10_000_000 });
    expect(iframe.style.height).toBe('20000px');
  });
});

describe('ready and events', () => {
  it('calls onReady and dispatches lounn-partner:ready', () => {
    const { container, onReady, send } = setup();
    const listener = vi.fn();
    container.addEventListener('lounn-partner:ready', listener);
    send('ready', { organizationName: 'Acme Brokers' });
    expect(onReady).toHaveBeenCalledWith({ organizationName: 'Acme Brokers' });
    expect((listener.mock.calls[0][0] as CustomEvent).detail).toEqual({ organizationName: 'Acme Brokers' });
  });

  it.each([
    ['company.created', { companyUuid: 'c1', status: 'pending' }],
    ['offer.accepted', { companyUuid: 'c1', applicationUuid: 'a1', offerUuid: 'o1', status: 'accepted' }],
    ['offer.declined', { companyUuid: 'c1', applicationUuid: 'a1', offerUuid: 'o1', status: 'declined' }],
    ['session.expired', {}],
  ])('forwards %s to onEvent and as a bubbling CustomEvent', (name, data) => {
    const { container, onEvent, send } = setup();
    const onContainer = vi.fn();
    const onDocument = vi.fn();
    container.addEventListener('lounn-partner:' + name, onContainer);
    document.addEventListener('lounn-partner:' + name, onDocument);
    send('event', { name, data });
    document.removeEventListener('lounn-partner:' + name, onDocument);
    expect(onEvent).toHaveBeenCalledWith(name, data);
    expect((onContainer.mock.calls[0][0] as CustomEvent).detail).toEqual(data);
    expect(onDocument).toHaveBeenCalledTimes(1);
  });

  it('defaults missing event data to an empty object', () => {
    const { onEvent, send } = setup();
    send('event', { name: 'session.expired' });
    expect(onEvent).toHaveBeenCalledWith('session.expired', {});
  });

  it('ignores malformed event names and unknown message types', () => {
    const { onEvent, onReady, send } = setup();
    for (const name of [undefined, 42, '', 'nodot', 'Company.Created', 'a.b c', 'x.' + 'y'.repeat(70)]) {
      send('event', { name, data: {} });
    }
    send('navigate', { url: 'https://evil.example.com' });
    expect(onEvent).not.toHaveBeenCalled();
    expect(onReady).not.toHaveBeenCalled();
  });

  it('keeps working when a partner callback throws', () => {
    vi.useFakeTimers();
    const boom = new Error('partner bug');
    const { container, send } = setup({ onEvent: () => { throw boom; } });
    const listener = vi.fn();
    container.addEventListener('lounn-partner:company.created', listener);
    send('event', { name: 'company.created', data: {} });
    expect(listener).toHaveBeenCalledTimes(1);
    expect(() => vi.runAllTimers()).toThrow(boom);
  });
});

describe('unmount', () => {
  it('removes the iframe and the message listener', () => {
    const { container, widget, iframe, onReady } = setup();
    const removeSpy = vi.spyOn(window, 'removeEventListener');
    const source = iframe.contentWindow;
    widget.unmount();
    expect(container.querySelector('iframe')).toBeNull();
    expect(removeSpy).toHaveBeenCalledWith('message', expect.any(Function));
    post(envelope('ready', { organizationName: 'X' }), { source });
    expect(onReady).not.toHaveBeenCalled();
  });

  it('is idempotent and allows mounting again in the same container', () => {
    const { container, widget } = setup();
    expect(() => mount({ container, clientId: CLIENT_ID })).toThrow(/already mounted/);
    widget.unmount();
    widget.unmount();
    expect(() => mount({ container, clientId: CLIENT_ID })).not.toThrow();
    expect(container.querySelectorAll('iframe')).toHaveLength(1);
  });
});

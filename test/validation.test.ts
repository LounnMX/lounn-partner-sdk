import { afterEach, describe, expect, it } from 'vitest';
import { mount } from '../src/index';
import type { MountOptions } from '../src/index';
import { CLIENT_ID, makeContainer } from './helpers';

afterEach(() => {
  document.body.innerHTML = '';
});

function tryMount(overrides: Record<string, unknown>): () => void {
  const container = makeContainer();
  return () => mount({ container, clientId: CLIENT_ID, ...overrides } as unknown as MountOptions);
}

describe('validation', () => {
  it('rejects a missing options object', () => {
    expect(() => mount(undefined as unknown as MountOptions)).toThrow(TypeError);
  });

  it.each([undefined, '', 'not-a-uuid', '3f2b8c1e9a4d4e6f8b7a1c2d3e4f5a6b', 123])('rejects clientId %s', (clientId) => {
    expect(tryMount({ clientId })).toThrow(/clientId/);
  });

  it('accepts an uppercase UUID', () => {
    expect(tryMount({ clientId: CLIENT_ID.toUpperCase() })).not.toThrow();
  });

  it.each([null, undefined, '#missing', 'div[', 42, {}])('rejects container %s', (container) => {
    expect(() => mount({ container, clientId: CLIENT_ID } as unknown as MountOptions)).toThrow(/container/);
  });

  it.each(['red', '#12', '#12345', '#1234567', 'rgb(0,0,0)', '1a2b3c', 7])('rejects primaryColor %s', (primaryColor) => {
    expect(tryMount({ theme: { primaryColor } })).toThrow(/primaryColor/);
  });

  it.each(['#abc', '#A1B2C3'])('accepts primaryColor %s', (primaryColor) => {
    expect(tryMount({ theme: { primaryColor } })).not.toThrow();
  });

  it.each(['http://cdn.example.com/logo.png', 'javascript:alert(1)', 'data:image/png;base64,AAA', '/logo.png', 'logo.png'])(
    'rejects logoUrl %s',
    (logoUrl) => {
      expect(tryMount({ theme: { logoUrl } })).toThrow(/logoUrl/);
    },
  );

  it('rejects a partnerName that is not a string or too long', () => {
    expect(tryMount({ theme: { partnerName: 5 } })).toThrow(/partnerName/);
    expect(tryMount({ theme: { partnerName: 'x'.repeat(101) } })).toThrow(/partnerName/);
  });

  it('rejects a theme that is not an object', () => {
    expect(tryMount({ theme: 'dark' })).toThrow(/theme/);
  });

  it.each([
    'http://app.lounn.mx',
    'https://app.lounn.mx/embed',
    'https://app.lounn.mx?x=1',
    'https://user:pass@app.lounn.mx',
    'app.lounn.mx',
    'javascript:alert(1)',
  ])('rejects baseUrl %s', (baseUrl) => {
    expect(tryMount({ baseUrl })).toThrow(/baseUrl/);
  });

  it('allows http://localhost as baseUrl for development', () => {
    expect(tryMount({ baseUrl: 'http://localhost:5173' })).not.toThrow();
  });

  it.each(['onEvent', 'onReady'])('rejects a non-function %s', (key) => {
    expect(tryMount({ [key]: 'nope' })).toThrow(new RegExp(key));
  });

  it('does not touch the DOM when validation fails', () => {
    const container = makeContainer();
    expect(() => mount({ container, clientId: 'bad' })).toThrow();
    expect(container.children).toHaveLength(0);
  });
});

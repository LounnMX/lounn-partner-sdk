import { mount } from './mount';
import type { MountedWidget } from './types';

/**
 * Mounts the widget from the `data-*` attributes of a `<script>` tag:
 *
 * - `data-client-id` (required): enables auto-mount.
 * - `data-container`: CSS selector of the container. When omitted, a `<div>`
 *   is inserted right after the script tag.
 * - `data-primary-color`, `data-logo-url`, `data-partner-name`: theme.
 * - `data-base-url`: Lounn origin (defaults to production).
 *
 * Returns `null` when the script has no `data-client-id`. Errors are reported
 * with `console.error` so a misconfiguration never breaks the host page.
 */
export function autoMount(script: HTMLScriptElement | null): Promise<MountedWidget | null> {
  if (!script || !script.hasAttribute('data-client-id')) return Promise.resolve(null);
  const attr = (name: string): string | undefined => script.getAttribute('data-' + name) || undefined;

  const run = (): MountedWidget | null => {
    try {
      const selector = attr('container');
      let container: HTMLElement | string;
      if (selector) {
        container = selector;
      } else {
        const div = document.createElement('div');
        script.parentNode!.insertBefore(div, script.nextSibling);
        container = div;
      }
      return mount({
        container,
        clientId: attr('client-id') || '',
        baseUrl: attr('base-url'),
        theme: {
          primaryColor: attr('primary-color'),
          logoUrl: attr('logo-url'),
          partnerName: attr('partner-name'),
        },
      });
    } catch (err) {
      console.error(err);
      return null;
    }
  };

  if (document.readyState === 'loading') {
    return new Promise((resolve) => {
      document.addEventListener('DOMContentLoaded', () => resolve(run()), { once: true });
    });
  }
  return Promise.resolve(run());
}

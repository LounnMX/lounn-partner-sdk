# Lounn Partner SDK

[Español](README.es.md)

Embed the **Lounn partner widget** in your own platform with a single script tag.
The widget lets your team (the partner's staff, not the end companies) register
companies, upload them in bulk via CSV, follow their status, review offers, upload
KYC documents and resend the co-branded onboarding link, without integrating the
Lounn partner API.

The SDK is a tiny, dependency-free script (about 5 KB minified, 2.5 KB gzip) that:

- mounts the widget iframe served by Lounn inside a container you choose;
- resizes the iframe automatically to fit its content;
- forwards widget events to a callback and as DOM `CustomEvent`s;
- accepts messages only from the Lounn origin and from its own iframe.

## Prerequisites

1. Your organization is a partner (broker) organization in Lounn and you have its **client id** (a UUID).
2. **Lounn has enabled your domain(s)** for the widget. Send the exact origins
   where the widget will be embedded (for example `https://app.example.com`) to your
   Lounn contact. The widget refuses to load on any other origin, and it is disabled
   while the list is empty.
3. Your staff sign in inside the widget with their Lounn broker account (email + one-time code).
4. The page must be served over `https://`. If your site sends a Content Security Policy,
   allow `frame-src https://app.lounn.mx` and `script-src https://cdn.jsdelivr.net`.

## Quick start

### Script tag (auto-mount)

```html
<div id="lounn-widget"></div>

<script
  src="https://cdn.jsdelivr.net/gh/LounnMX/lounn-partner-sdk@1/dist/partner-sdk.min.js"
  data-client-id="YOUR-CLIENT-ID"
  data-container="#lounn-widget"
  data-primary-color="#0055FF"
  data-logo-url="https://www.example.com/logo.svg"
  data-partner-name="Example"
></script>

<script>
  document.getElementById('lounn-widget').addEventListener('lounn-partner:company.created', (event) => {
    console.log('Company created', event.detail.companyUuid);
  });
</script>
```

`@1` always serves the latest published `1.x` (never a `2.x` that would break your
integration), so you get fixes without touching your page. Do **not** add `integrity` to it:
its bytes change on every release and the browser would block it. jsDelivr refreshes `@1`
within minutes of a release (the release purges it), but a browser that already loaded it
may keep its copy for up to 7 days.

If your security policy requires [Subresource Integrity](https://developer.mozilla.org/en-US/docs/Web/Security/Subresource_Integrity),
pin an exact version instead, which never changes; its `integrity` hash is published in its
[GitHub Release](https://github.com/LounnMX/lounn-partner-sdk/releases) notes:

```html
<script src="https://cdn.jsdelivr.net/gh/LounnMX/lounn-partner-sdk@v1.0.0/dist/partner-sdk.min.js"
  integrity="sha384-..." crossorigin="anonymous"></script>
```

If `data-container` is omitted, the widget is inserted right after the script tag.

### Script tag (programmatic)

```html
<div id="lounn-widget"></div>
<script src="https://cdn.jsdelivr.net/gh/LounnMX/lounn-partner-sdk@1/dist/partner-sdk.min.js"></script>
<script>
  const widget = LounnPartner.mount({
    container: '#lounn-widget',
    clientId: 'YOUR-CLIENT-ID',
    theme: { primaryColor: '#0055FF', logoUrl: 'https://www.example.com/logo.svg', partnerName: 'Example' },
    onReady: ({ organizationName }) => console.log('Widget ready for', organizationName),
    onEvent: (name, data) => console.log(name, data),
  });

  // Later, e.g. when your SPA leaves the page:
  // widget.unmount();
</script>
```

### ES module

```js
import { mount } from 'https://cdn.jsdelivr.net/gh/LounnMX/lounn-partner-sdk@1/dist/partner-sdk.esm.js';

const widget = mount({
  container: document.getElementById('lounn-widget'),
  clientId: 'YOUR-CLIENT-ID',
  onEvent(name, data) {
    if (name === 'session.expired') console.info('The user must sign in again');
  },
});
```

The ES module does not auto-mount. TypeScript declarations are attached to each tagged
commit under `dist/types/`.

## Options

| Option               | Type                            | Required | Description                                                                 |
| -------------------- | ------------------------------- | -------- | --------------------------------------------------------------------------- |
| `container`          | `HTMLElement \| string`         | yes      | Element, or CSS selector, that will contain the iframe.                     |
| `clientId`           | `string`                        | yes      | Your organization's client id (UUID).                                       |
| `theme.primaryColor` | `string`                        | no       | Hex color, `#RGB` or `#RRGGBB`.                                              |
| `theme.logoUrl`      | `string`                        | no       | Absolute `https://` URL of your logo.                                       |
| `theme.partnerName`  | `string`                        | no       | Your brand name (max 100 characters).                                       |
| `onReady`            | `(info) => void`                | no       | Called when the widget loaded. `info = { organizationName }`.               |
| `onEvent`            | `(name, data) => void`          | no       | Called for every widget event (see below).                                  |
| `baseUrl`            | `string`                        | no       | Lounn origin. Default `https://app.lounn.mx`; `https://staging.lounn.mx` for testing. |

`mount` returns `{ unmount() }`. `unmount()` removes the iframe and every listener; it is
safe to call more than once. Only one widget can be mounted per container at a time.

Invalid options make `mount` throw a `TypeError` before touching the DOM. With the
auto-mount script tag the error is logged to the console instead.

Script-tag attributes: `data-client-id` (required, enables auto-mount), `data-container`,
`data-primary-color`, `data-logo-url`, `data-partner-name`, `data-base-url`.

## Events

Events are delivered to `onEvent(name, data)` and dispatched on the container as a
bubbling `CustomEvent` named `lounn-partner:<name>` with `event.detail = data`.

| Name              | `data`                                                     | When                                            |
| ----------------- | ---------------------------------------------------------- | ----------------------------------------------- |
| `company.created` | `{ companyUuid, status }`                                  | A company was registered (single or CSV).       |
| `offer.accepted`  | `{ companyUuid, applicationUuid, offerUuid, status }`      | An offer was accepted.                          |
| `offer.declined`  | `{ companyUuid, applicationUuid, offerUuid, status }`      | An offer was declined.                          |
| `session.expired` | `{}`                                                       | The user's session ended; they must sign in again. |

The container also receives `lounn-partner:ready` with `{ organizationName }`.
Events carry only identifiers and statuses; use the partner API if you need more data.
Future versions may add event names, so ignore the ones you do not handle.

## Security

- **Origin checks.** The SDK accepts a message only if `event.origin` equals the Lounn
  origin, `event.source` is the widget iframe it created, and the message has the
  expected envelope (`source: 'lounn-partner-widget'`, `version: 1`). Anything else is ignored.
- **Allowed domains.** Lounn serves the widget with `Content-Security-Policy: frame-ancestors`
  listing only the origins enabled for your organization, so browsers refuse to render it
  elsewhere. The widget also verifies the embedding origin and posts messages only to it.
- **No secrets in the page.** The client id is public. Users authenticate inside the
  iframe; their session is stored in the iframe's own storage, never exposed to your page.
- **Subresource Integrity (optional).** The recommended `@1` trusts what Lounn publishes. To
  have the browser reject any file you have not verified, pin `@vX.Y.Z` with the `integrity`
  hash from its release notes.
- **Parent to widget.** The SDK does not send any messages to the widget in this version.

Found a vulnerability? See [SECURITY.md](SECURITY.md).

## Browser support

Current versions of Chrome, Edge, Firefox and Safari (ES2017).

## Versioning

The SDK follows [Semantic Versioning](https://semver.org/). Each release is a git tag
`vX.Y.Z` that contains the built `dist/` files, served by jsDelivr at
`https://cdn.jsdelivr.net/gh/LounnMX/lounn-partner-sdk@vX.Y.Z/dist/partner-sdk.min.js`
(immutable). `@1` (or `@1.2` for a minor line) resolves to the latest matching tag.
`dist/` is not committed on `main`. See [CHANGELOG.md](CHANGELOG.md).

The SDK and the widget communicate with a versioned protocol (`version: 1`); breaking
protocol changes will ship in a new major version of the SDK.

## Development

```sh
npm ci
npm run lint    # type-check
npm test        # vitest + jsdom
npm run build   # dist/partner-sdk.min.js, dist/partner-sdk.esm.js, dist/types
```

`examples/index.html` shows a full integration. Serve the repository over HTTP
(for example `python3 -m http.server 8080`) after `npm run build` and open
`http://localhost:8080/examples/`.

### Releasing

1. Update `version` in `package.json` and move the `CHANGELOG.md` entries under `## [X.Y.Z] - YYYY-MM-DD`. Merge to `main`.
2. Tag that commit on `main` and push the tag:
   ```sh
   git tag vX.Y.Z && git push origin vX.Y.Z
   ```
3. The [release workflow](.github/workflows/release.yml) checks the version, runs the
   tests, builds, adds `dist/` in a build commit on top of the tagged commit, moves the tag
   to that build commit, creates the GitHub Release with both files and their SRI hashes, and
   purges jsDelivr's cache for the `@<major>` alias so it serves the new version.

Create the tag with git (not from the Releases page) and do not move or delete a
published tag: jsDelivr caches tagged files permanently.

## License

[MIT](LICENSE)

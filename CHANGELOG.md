# Changelog

All notable changes to this project are documented in this file.
The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/)
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Changed

- Docs recommend the major alias `@1` (latest `1.x`) without `integrity`; an exact `@vX.Y.Z` with its `integrity` hash stays documented for strict security policies.
- The release workflow purges jsDelivr's cache for the `@<major>` alias, and the release notes show both install options.

## [1.0.0] - 2026-11-30

First public release (developed as 0.1.0).

### Added

- `LounnPartner.mount({ container, clientId, theme, onEvent, onReady, baseUrl })` returning `{ unmount() }`.
- Script-tag auto-mount with `data-client-id`, `data-container`, `data-primary-color`, `data-logo-url`, `data-partner-name` and `data-base-url`.
- DOM `CustomEvent`s `lounn-partner:<name>` dispatched on the container (they bubble).
- Strict `postMessage` validation: Lounn origin, iframe source and protocol envelope (`version: 1`).
- Automatic iframe height from the widget `resize` messages.
- Input validation for `clientId` (UUID), `theme.primaryColor` (hex), `theme.logoUrl` (https) and `baseUrl` (https origin).
- Builds: `dist/partner-sdk.min.js` (IIFE, global `LounnPartner`), `dist/partner-sdk.esm.js` and TypeScript declarations.

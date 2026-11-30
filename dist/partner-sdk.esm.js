/*! lounn-partner-sdk v1.0.0 | MIT License | https://github.com/LounnMX/lounn-partner-sdk */

// src/validate.ts
var UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
var HEX_COLOR_RE = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;
var LOCAL_HOSTS = ["localhost", "127.0.0.1", "[::1]"];
var MAX_PARTNER_NAME = 100;
var DEFAULT_BASE_URL = "https://app.lounn.mx";
function fail(message) {
  throw new TypeError("[LounnPartner] " + message);
}
function parseUrl(value) {
  try {
    return new URL(value);
  } catch (e) {
    return null;
  }
}
function validateClientId(value) {
  if (typeof value !== "string" || !UUID_RE.test(value)) {
    fail("`clientId` must be a UUID.");
  }
  return value.toLowerCase();
}
function validateBaseUrl(value) {
  if (value === void 0 || value === null || value === "") return DEFAULT_BASE_URL;
  const url = typeof value === "string" ? parseUrl(value) : null;
  if (!url) fail("`baseUrl` must be an absolute URL.");
  const isLocal = url.protocol === "http:" && LOCAL_HOSTS.indexOf(url.hostname) !== -1;
  if (url.protocol !== "https:" && !isLocal) fail("`baseUrl` must use https.");
  if (url.username || url.password || url.pathname !== "/" && url.pathname !== "" || url.search || url.hash) {
    fail('`baseUrl` must be an origin only, e.g. "https://app.lounn.mx".');
  }
  return url.origin;
}
function validateTheme(theme) {
  if (theme === void 0 || theme === null) return {};
  if (typeof theme !== "object") fail("`theme` must be an object.");
  const { primaryColor, logoUrl, partnerName } = theme;
  const out = {};
  if (primaryColor !== void 0 && primaryColor !== "") {
    if (typeof primaryColor !== "string" || !HEX_COLOR_RE.test(primaryColor)) {
      fail('`theme.primaryColor` must be a hex color such as "#1A2B3C".');
    }
    out.primaryColor = primaryColor;
  }
  if (logoUrl !== void 0 && logoUrl !== "") {
    const url = typeof logoUrl === "string" ? parseUrl(logoUrl) : null;
    if (!url || url.protocol !== "https:") fail("`theme.logoUrl` must be an absolute https URL.");
    out.logoUrl = url.href;
  }
  if (partnerName !== void 0 && partnerName !== "") {
    if (typeof partnerName !== "string") fail("`theme.partnerName` must be a string.");
    const name = partnerName.trim();
    if (name.length > MAX_PARTNER_NAME) fail("`theme.partnerName` must be at most " + MAX_PARTNER_NAME + " characters.");
    if (name) out.partnerName = name;
  }
  return out;
}
function resolveContainer(value) {
  let el = value;
  if (typeof value === "string") {
    try {
      el = document.querySelector(value);
    } catch (e) {
      fail("`container` is not a valid CSS selector: " + value);
    }
  }
  if (!el || typeof el !== "object" || el.nodeType !== 1) {
    fail("`container` must be an element or a selector that matches one.");
  }
  return el;
}
function validateCallback(value, name) {
  if (value === void 0 || value === null) return void 0;
  if (typeof value !== "function") fail("`" + name + "` must be a function.");
  return value;
}
function getParentOrigin() {
  const origin = window.location.origin;
  if (!origin || origin === "null") {
    fail("the page must be served over http(s); file:// and sandboxed pages are not supported.");
  }
  return origin;
}

// src/mount.ts
var MESSAGE_SOURCE = "lounn-partner-widget";
var PROTOCOL_VERSION = 1;
var DOM_EVENT_PREFIX = "lounn-partner:";
var EMBED_PATH = "/embed/partner";
var INITIAL_HEIGHT = 480;
var MAX_HEIGHT = 2e4;
var EVENT_NAME_RE = /^[a-z][a-z0-9_]*(?:\.[a-z][a-z0-9_]*)+$/;
var mounted = [];
function isObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function isEnvelope(data) {
  return isObject(data) && data.source === MESSAGE_SOURCE && data.version === PROTOCOL_VERSION && typeof data.type === "string" && isObject(data.payload);
}
function safeCall(fn) {
  try {
    fn();
  } catch (err) {
    setTimeout(() => {
      throw err;
    });
  }
}
function mount(options) {
  if (!isObject(options)) throw new TypeError("[LounnPartner] `mount` expects an options object.");
  const container = resolveContainer(options.container);
  const clientId = validateClientId(options.clientId);
  const theme = validateTheme(options.theme);
  const origin = validateBaseUrl(options.baseUrl);
  const onEvent = validateCallback(options.onEvent, "onEvent");
  const onReady = validateCallback(options.onReady, "onReady");
  const parentOrigin = getParentOrigin();
  if (mounted.indexOf(container) !== -1) {
    throw new TypeError("[LounnPartner] a widget is already mounted in this container; call unmount() first.");
  }
  const params = new URLSearchParams({ clientId, parentOrigin });
  if (theme.primaryColor) params.set("primaryColor", theme.primaryColor);
  if (theme.logoUrl) params.set("logoUrl", theme.logoUrl);
  if (theme.partnerName) params.set("partnerName", theme.partnerName);
  const iframe = document.createElement("iframe");
  iframe.src = origin + EMBED_PATH + "?" + params.toString();
  iframe.title = theme.partnerName ? theme.partnerName + " - Lounn" : "Lounn";
  iframe.setAttribute("loading", "lazy");
  iframe.setAttribute("allow", "clipboard-write");
  iframe.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
  iframe.style.cssText = "display:block;width:100%;border:0;height:" + INITIAL_HEIGHT + "px;";
  const dispatch = (name, detail) => {
    container.dispatchEvent(new CustomEvent(DOM_EVENT_PREFIX + name, { detail, bubbles: true }));
  };
  const onMessage = (event) => {
    if (event.origin !== origin) return;
    if (!iframe.contentWindow || event.source !== iframe.contentWindow) return;
    const message = event.data;
    if (!isEnvelope(message)) return;
    const payload = message.payload;
    if (message.type === "resize") {
      const height = payload.height;
      if (typeof height !== "number" || !isFinite(height) || height < 0) return;
      iframe.style.height = Math.min(Math.ceil(height), MAX_HEIGHT) + "px";
    } else if (message.type === "ready") {
      const info = {
        organizationName: typeof payload.organizationName === "string" ? payload.organizationName : ""
      };
      if (onReady) safeCall(() => onReady(info));
      dispatch("ready", info);
    } else if (message.type === "event") {
      const name = payload.name;
      if (typeof name !== "string" || name.length > 64 || !EVENT_NAME_RE.test(name)) return;
      const data = isObject(payload.data) ? payload.data : {};
      if (onEvent) safeCall(() => onEvent(name, data));
      dispatch(name, data);
    }
  };
  window.addEventListener("message", onMessage);
  container.appendChild(iframe);
  mounted.push(container);
  let active = true;
  return {
    unmount() {
      if (!active) return;
      active = false;
      window.removeEventListener("message", onMessage);
      if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
      const index = mounted.indexOf(container);
      if (index !== -1) mounted.splice(index, 1);
    }
  };
}

// src/index.ts
var version = "1.0.0";
export {
  mount,
  version
};

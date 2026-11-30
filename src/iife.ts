// Entry point of the `<script>` build. Exposes the global `LounnPartner` and
// auto-mounts the widget when the script tag carries `data-client-id`.
import { autoMount } from './auto-mount';

export { mount, version } from './index';

void autoMount(document.currentScript as HTMLScriptElement | null);

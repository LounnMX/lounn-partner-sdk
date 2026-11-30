import type { MountOptions, MountedWidget } from './types';
/** `source` field of every message sent by the widget iframe. */
export declare const MESSAGE_SOURCE = "lounn-partner-widget";
/** Protocol version understood by this SDK. */
export declare const PROTOCOL_VERSION = 1;
/** Prefix of the DOM CustomEvents dispatched on the container. */
export declare const DOM_EVENT_PREFIX = "lounn-partner:";
/**
 * Mounts the Lounn partner widget inside `options.container`.
 *
 * @throws {TypeError} when an option is invalid or the container already hosts a widget.
 */
export declare function mount(options: MountOptions): MountedWidget;

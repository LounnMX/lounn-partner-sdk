import type { Theme } from './types';
export declare const DEFAULT_BASE_URL = "https://app.lounn.mx";
export declare function validateClientId(value: unknown): string;
/**
 * Returns the origin the iframe is loaded from. Only `https:` is accepted,
 * except `http://localhost` for local development.
 */
export declare function validateBaseUrl(value: unknown): string;
export declare function validateTheme(theme: unknown): Theme;
export declare function resolveContainer(value: unknown): HTMLElement;
export declare function validateCallback<T>(value: T, name: string): T | undefined;
export declare function getParentOrigin(): string;

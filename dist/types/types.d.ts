/** Branding applied inside the widget. All fields are optional. */
export interface Theme {
    /** Primary brand color as a hex string: `#RGB` or `#RRGGBB`. */
    primaryColor?: string;
    /** Absolute `https://` URL of the partner logo. */
    logoUrl?: string;
    /** Partner display name shown in the widget (max 100 characters). */
    partnerName?: string;
}
/** Payload of the `ready` notification. */
export interface ReadyInfo {
    organizationName: string;
}
export interface CompanyCreatedData {
    companyUuid: string;
    status: string;
}
export interface OfferDecisionData {
    companyUuid: string;
    applicationUuid: string;
    offerUuid: string;
    status: string;
}
/** Map of every event emitted by the widget to its `data` payload. */
export interface WidgetEventMap {
    'company.created': CompanyCreatedData;
    'offer.accepted': OfferDecisionData;
    'offer.declined': OfferDecisionData;
    'session.expired': Record<string, never>;
}
export type WidgetEventName = keyof WidgetEventMap;
export interface MountOptions {
    /** Element (or CSS selector) the widget iframe is appended to. */
    container: HTMLElement | string;
    /** Public client id (UUID) of your Lounn organization. */
    clientId: string;
    /** Optional branding. */
    theme?: Theme;
    /**
     * Called for every widget event. `name` is one of {@link WidgetEventName}
     * (see {@link WidgetEventMap} for payloads); newer widget versions may add
     * names, so ignore the ones you do not handle.
     */
    onEvent?: (name: WidgetEventName | (string & {}), data: Record<string, unknown>) => void;
    /** Called once the widget has loaded and validated the embedding site. */
    onReady?: (info: ReadyInfo) => void;
    /**
     * Lounn app origin. Defaults to `https://app.lounn.mx`.
     * Use `https://staging.lounn.mx` for testing.
     */
    baseUrl?: string;
}
/** Handle returned by `mount`. */
export interface MountedWidget {
    /** Removes the iframe and every listener registered by the SDK. Idempotent. */
    unmount(): void;
}

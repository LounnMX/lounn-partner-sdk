declare const __SDK_VERSION__: string;

export { mount } from './mount';
export type {
  CompanyCreatedData,
  MountedWidget,
  MountOptions,
  OfferDecisionData,
  ReadyInfo,
  Theme,
  WidgetEventMap,
  WidgetEventName,
} from './types';

/** SDK version. */
export const version: string = __SDK_VERSION__;

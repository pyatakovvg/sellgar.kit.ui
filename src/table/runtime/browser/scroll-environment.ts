/** Native scroll scope; it contains no table data or layout measurements. */
export interface ScrollEnvironment {
  verticalOwner(): HTMLElement | Window | undefined;
}

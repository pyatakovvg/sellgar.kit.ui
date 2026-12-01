export interface SubrowEntry {
  readonly cellId: string;
  readonly sourceId: string;
  readonly rowStart: number;
  readonly rowSpan: number;
  readonly itemIndex: number;
  readonly item: object;
  readonly label?: string;
}

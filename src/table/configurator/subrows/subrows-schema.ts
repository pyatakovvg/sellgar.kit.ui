export interface TableSubrowsSchema {
  readonly groupId: string;
  readonly columnIds: readonly string[];
  readonly accessor: (parent: object) => readonly object[] | null | undefined;
  readonly label?: (item: object) => string;
  readonly subrows?: TableSubrowsSchema;
}

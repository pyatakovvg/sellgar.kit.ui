# Subrows declarations

## Ownership

`Subrows` describes repeated cells inside one existing logical Table row. It does
not add independent table rows, a nested Table, selection state or disclosure.

The declaration scope exposes typed `Column` and generic `Subrows`. Root cell
contracts remain unchanged; a child cell receives `item`, `itemIndex`, `root`,
`sourceId` and `cellId`. `root` retains the original row, node and controls.

`SubrowColumn` and `SubrowCell` are internal declaration markers. They do not
render DOM or execute accessors/renderers. Their children are interpreted only by
the configuration compiler; normal components must not be executed as declarations.

## Compilation

- A level contains columns and at most one child `Subrows`; sibling collections
  have no implicit zip, Cartesian-product or sequential semantics.
- `Empty` and `Expand` remain root-only declarations. Root `tree`, `Expand`,
  selection, sort and pagination callbacks keep their existing ownership.
- Every declared column enters the existing flat column list. Subrow columns use
  a group-qualified identity; existing root column identities remain unchanged.
- The compiled schema stores accessors and column membership, not pixel sizes.
  Accessors run during row preparation, never while compiling declarations.
- Optional `label(item)` supplies a textual accessibility context independently
  of cell rendering or mounted neighbour columns. Its item type comes from the
  accessor; compilation preserves the callback without executing it.
- When both accessor and label are inline callbacks, declare `accessor` before
  `label`: TypeScript context-sensitive inference processes these properties in
  source order. A separately typed accessor also permits the opposite order.
- Callback type erasure is private to the compiler. Public declaration scopes
  infer the child type from their accessor without `any`.
- Object identity and materialized placement belong to runtime, not these markers.

## Checks

`../__test__/subrows-configuration.test.tsx` covers compilation, deferred callbacks,
identity, root-contract preservation and invalid declarations. The accompanying
type fixture checks contextual inference across several nested levels.

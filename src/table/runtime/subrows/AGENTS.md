# Subrow runtime

- `SubrowLayouts` projects only requested root objects; accessors are reread on every `prepare`. Layouts and per-column arrays retain their references when object identity/order and spans are unchanged.
- CSS row starts are one-based. Empty descendant collections reserve one line, without fabricating child data. Reused source objects are scoped by root, parent, group and repeated-object occurrence.
- Optional entry labels combine non-empty ancestor and own level labels, so their accessible context does not depend on another mounted column. Label changes invalidate otherwise unchanged layout references.
- `SubrowHeightConstraints` stores natural entry heights, not stretched wrappers. Browser measurements include the outer Cell's applicable borders at the first/last track. The caller supplies widths for every configured visible column, including columns outside the horizontal window. Hidden columns are omitted.
- Horizontal unmount does not release cached heights. Width/content epoch changes, removed cells and removed roots do. Range maxima can decrease; never accumulate a monotonic maximum.
- Natural measurements update only their range and mark constraints dirty. `get` builds/sorts the array once after a batch; repeated reads retain its reference. Root layout/epoch/width configuration publishes structural changes immediately.
- Constraints describe heights on line ranges. They do not calculate tracks, column widths, pins or viewport geometry; the browser owns layout and whole-line measurement.

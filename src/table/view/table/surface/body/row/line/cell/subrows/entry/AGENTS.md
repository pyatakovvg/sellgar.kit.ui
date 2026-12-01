# Subrow entry

- Displays one source item inside a logical Cell; receives only collection data and geometry.
- Measures natural content separately from the stretched grid item. Horizontal unmount must release observers but retain current cached height constraints.
- Row placement belongs to TablePresentation. Optional inherited source labels provide context independently of virtualized neighbour columns.
- Each non-final entry draws its bottom separator inside its own bounds. The separator follows the entry's span, adds no track height and does not duplicate the outer logical-row border.
- Grouped content aligns to the top. Vertical padding belongs to the measured content so natural height constraints include it; do not add unmeasured padding to the stretched wrapper.
- The content container fills the entry height, allowing a cell renderer to stretch its children within the assigned span.
- The existing memoized Cell bounds render-window updates; entries render with their parent so selection updates cannot be hidden by a second memo boundary.

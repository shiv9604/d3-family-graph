# Design Notes

## Project Structure
```
src/
  app/
    components/
      family-filters/   → filter panel UI
      family-graph/     → D3 graph rendering
    models/             → TypeScript interfaces
    services/           → graph data and visibility logic
  assets/
    family-graph.json   → family tree dataset
```

## Data

The dataset is in `src/assets/family-graph.json` and contains 17 nodes across 5 generations with 20 links.

## Architecture Decisions

**Angular + D3 separation**
Angular manages component lifecycle, data flow, and filter state. D3 owns everything inside the SVG element. They meet at one point — `@ViewChild` hands the native SVG DOM element to D3.

**NgZone**
The D3 force simulation runs outside Angular's zone to prevent change detection firing 60 times per second during simulation ticks. `zone.run()` is used only when user interactions need to update the template.

**Visibility via expandedSet**
Expand/collapse state is tracked in a `Set<string>` of node IDs. The full dataset stays in memory at all times — visibility is derived from the set on every redraw, never by deleting data.

**Filter logic**
A node is visible under active filters if it directly matches, is an ancestor of a matching node (to preserve tree structure), or is a descendant of an expanded matching node. Both filter state and expand/collapse state must be satisfied simultaneously.

**D3 enter/exit pattern**
Nodes and links are never recreated from scratch. D3 diffs the new data against the current DOM on every redraw, preserving node positions between visibility changes.

## What I Would Improve Given More Time

**Performance**
- Build a children map once on data load for O(n) descendant traversal instead of scanning all nodes on every BFS call
- Memoize `getVisibleNodeIds` result and only recompute when expandedSet or filters actually change
- Canvas rendering instead of SVG for datasets with 500+ nodes

**Features**
- Search by name with node highlight
- Animate node entry and exit transitions

**Testing**
- Unit tests for the components and services i have worked.ß
# Sharma Family Graph

An interactive family tree visualisation built with Angular 17 and D3.js.

## Versions

- Node: 22.11.x (run `node -v` to confirm yours)
- Angular CLI: 17.3.x (run `ng version` to confirm yours)
- D3.js: v7.9.x

## Steps to Run
1. Clone the repository
2. Run `npm install`
3. Run `npm start` or `ng serve --o`
4. On `npm start` command execution application openes in browser window automatically, We can access it manually thorugh `http://localhost:4200`.

## Assumptions and Limitations

- Nodes with no parentIds and generation > 1 are treated as orphans and stay hidden until explicitly connected via parentIds in the data
- familyRoot node is always visible regardless of filters or expand/collapse state
- Collapsing a node resets all its descendants so re-expanding starts fresh
- Filter ancestor preservation only applies to nodes reachable through current expand state
- Dataset is static and loaded from a local JSON file at src/assets/family-graph.json
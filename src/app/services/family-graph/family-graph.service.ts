import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { FamilyGraphData, FamilyNode, Filters } from '../../models/family.models';

@Injectable({
  providedIn: 'root'
})
export class FamilyGraphService {

  constructor(private http: HttpClient) { }

  public fetchData(): Observable<FamilyGraphData> {
    return this.http.get<FamilyGraphData>('assets/family-graph.json');
  }

  public buildInitialExpanded(nodes: FamilyNode[]): Set<string> {
    const expanded = new Set<string>();
    nodes.forEach(node => {
      if (node.type === 'familyRoot' || node.generation === 0) {
        expanded.add(node.id);
      }
    });
    return expanded;
  }

  public getVisibleNodeIds(
    allNodes: FamilyNode[],
    expandedSet: Set<string>,
    filters: Filters
  ): Set<string> {
    const nodeById = new Map(allNodes.map(n => [n.id, n]));
    const visible = new Set<string>();

    allNodes.forEach(n => {
      if (this.shouldShowNode(n, allNodes, nodeById, expandedSet, filters)) {
        visible.add(n.id);
      }
    });

    return visible;
  }

  private isNodeReachable(
    node: FamilyNode,
    nodeById: Map<string, FamilyNode>,
    expandedSet: Set<string>
  ): boolean {
    if (node.type === 'familyRoot') return true;
    if (!node.parentIds || node.parentIds.length === 0) {
      return (node.generation ?? 99) <= 1;
    }

    return node.parentIds.some(pid => {
      const parent = nodeById.get(pid);
      if (!parent) return false;

      if (parent.type === 'familyRoot') return true;

      return expandedSet.has(pid) &&
        this.isNodeReachable(parent, nodeById, expandedSet);
    });
  }

  public findDescendants(
    startId: string,
    nodeById: Map<string, FamilyNode>
  ): Set<string> {
    const descendants = new Set<string>();
    // BFS downward through parentIds to reach the leaves
    const queue = [startId];

    while (queue.length > 0) {
      const curr = queue.shift()!;
      nodeById.forEach(node => {
        if (node.parentIds?.includes(curr) && !descendants.has(node.id)) {
          descendants.add(node.id);
          queue.push(node.id);
        }
      });
    }
    return descendants;
  }

  private shouldShowNode(
    node: FamilyNode,
    allNodes: FamilyNode[],
    nodeById: Map<string, FamilyNode>,
    expandedSet: Set<string>,
    filters: Filters
  ): boolean {
    if (node.type === 'familyRoot') return true;
    if (!this.isNodeReachable(node, nodeById, expandedSet)) return false;

    const filtersActive = filters.genders.length > 0 ||
      filters.cities.length > 0 ||
      filters.aliveFilter !== 'all';

    if (!filtersActive) return true;

    if (this.passesFilters(node, filters)) return true;

    const matchingNodes = allNodes.filter(node =>
      node.type === 'person' &&
      this.passesFilters(node, filters) &&
      this.isNodeReachable(node, nodeById, expandedSet)
    );

    const isAncestorOfMatch = matchingNodes.some(match =>
      this.findAncestors(match.id, nodeById).has(node.id)
    );

    if (isAncestorOfMatch) return true;
    const isDescendantOfExpandedMatch = matchingNodes.some(match =>
      expandedSet.has(match.id) &&
      this.findDescendants(match.id, nodeById).has(node.id)
    );

    return isDescendantOfExpandedMatch;
  }

  public passesFilters(node: FamilyNode, filters: Filters): boolean {
    if (filters.genders.length > 0) {
      if (!node.gender || !filters.genders.includes(node.gender)) return false;
    }

    if (filters.cities.length > 0) {
      if (!node.city || !filters.cities.includes(node.city)) return false;
    }

    if (filters.aliveFilter === 'alive' && node.deathYear != null) return false;
    if (filters.aliveFilter === 'deceased' && node.deathYear == null) return false;

    return true;
  }

  public findAncestors(
    startId: string,
    nodeById: Map<string, FamilyNode>
  ): Set<string> {
    const ancestors = new Set<string>();

    // BFS upward through parentIds to reach the root
    const queue = [startId];

    while (queue.length > 0) {
      const curr = queue.shift()!;
      const node = nodeById.get(curr);
      if (!node?.parentIds) continue;

      node.parentIds.forEach(pid => {
        if (!ancestors.has(pid)) {
          ancestors.add(pid);
          queue.push(pid);
        }
      });
    }
    return ancestors;
  }
}

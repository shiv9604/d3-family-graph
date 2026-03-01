export interface FamilyGraphData {
  nodes: FamilyNode[];
  links: FamilyLink[];
}

export interface FamilyNode {
  id: string;
  type: 'person' | 'familyRoot';
  name: string;
  gender?: 'M' | 'F';
  birthYear?: number;
  deathYear?: number | null;
  city?: string;
  generation?: number;
  parentIds?: string[];
  x?: number;
  y?: number;
  vx?: number;
  vy?: number;
  fx?: number | null;
  fy?: number | null;
}

export interface FamilyLink {
  id: string;
  source: string | FamilyNode;
  target: string | FamilyNode;
  relation: 'parent' | 'spouse';
}

export interface Filters {
  genders: string[];
  cities: string[];
  aliveFilter: 'all' | 'alive' | 'deceased';
}

export type FamilyMemberAliveStatus = 'all' | 'alive' | 'deceased';
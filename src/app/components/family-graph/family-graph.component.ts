import { CommonModule } from '@angular/common';
import { AfterViewInit, Component, ElementRef, Input, NgZone, OnChanges, OnDestroy, SimpleChanges, ViewChild, ViewEncapsulation } from '@angular/core';
import { FamilyLink, FamilyNode, Filters } from '../../models/family.models';
import * as d3 from 'd3';
import { FamilyGraphService } from '../../services/family-graph/family-graph.service';

@Component({
  selector: 'app-family-graph',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './family-graph.component.html',
  styleUrl: './family-graph.component.scss',
})
export class FamilyGraphComponent implements AfterViewInit, OnChanges,OnDestroy {
  @ViewChild('svgEl') svgEl!: ElementRef<HTMLElement>;
  @ViewChild('containerEl') containerEl!: ElementRef<HTMLElement>;

  @Input() nodes: FamilyNode[] = [];
  @Input() links: FamilyLink[] = [];

  private svg!: any;
  private zoomGroup!: any;
  private linkLayer!: any;
  private nodeLayer!: any;
  private sim!: any;

  private svgReady = false;
  private activeFilters: Filters = { genders: [], cities: [], aliveFilter: 'all' };
  private expandedSet = new Set<string>();
  public selectedNode: FamilyNode | null = null;
  private redrawTimeout: any = null;

  constructor(private zone: NgZone, private familyGraphService: FamilyGraphService) { }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['nodes'] && this.nodes.length > 0 && this.svgReady) {
      this.expandedSet = this.familyGraphService.buildInitialExpanded(this.nodes);
      this.setupSimulation();
      this.redraw();
    }
  }

  ngAfterViewInit(): void {
    this.setupSvg();
    this.svgReady = true;

    if (this.nodes.length > 0) {
      this.setupSimulation();
      this.redraw();
    }
  }

  private setupSvg(): void {
    const container = this.containerEl.nativeElement;
    const width = container.clientWidth || 900;
    const height = container.clientHeight || 700;

    this.svg = d3.select(this.svgEl.nativeElement)
      .attr('width', width)
      .attr('height', height);

    this.setupGlowFilter();

    const zoomBehavior = d3.zoom()
      .scaleExtent([0.2, 4])
      .on('zoom', (event) => {
        this.zoomGroup.attr('transform', event.transform);
      });

    this.svg.call(zoomBehavior);

    this.svg.on('click', () => {
      this.zone.run(() => this.clearSelection());
    });

    this.zoomGroup = this.svg.append('g').attr('class', 'zoom-group');
    this.linkLayer = this.zoomGroup.append('g').attr('class', 'link-layer');
    this.nodeLayer = this.zoomGroup.append('g').attr('class', 'node-layer');
  }

  private setupGlowFilter(): void {
    const defs = this.svg.append('defs');
    const filter = defs.append('filter').attr('id', 'glow');

    filter.append('feGaussianBlur')
      .attr('stdDeviation', '3')
      .attr('result', 'blur');

    const merge = filter.append('feMerge');
    merge.append('feMergeNode').attr('in', 'blur');
    merge.append('feMergeNode').attr('in', 'SourceGraphic');
  }

  private setupSimulation(): void {
    // Running outside angular zone to prevent frequent change detection during simulation
    this.zone.runOutsideAngular(() => {
      this.sim = d3.forceSimulation<FamilyNode>()
        .force('link',
          d3.forceLink<FamilyNode, FamilyLink>()
            .id(d => d.id)
            .distance(120)
        )
        .force('repel', d3.forceManyBody().strength(-400))
        .force('center', d3.forceCenter(
          (this.containerEl.nativeElement.clientWidth || 900) / 2,
          (this.containerEl.nativeElement.clientHeight || 700) / 2
        ))
        .force('collide', d3.forceCollide(45));
    });
  }

  private redraw(reason: 'expand' | 'filter' = 'expand'): void {
    const nodeById = new Map(this.nodes.map(node => [node.id, node]));
    const visibleIds = this.familyGraphService.getVisibleNodeIds(
      this.nodes,
      this.expandedSet,
      this.activeFilters
    );

    const nodesToDraw = this.nodes.filter(node => visibleIds.has(node.id));
    const linksToDraw = this.links.filter(link => {
      const srcId = typeof link.source === 'string'
        ? link.source
        : (link.source as FamilyNode).id;
      const tgtId = typeof link.target === 'string'
        ? link.target
        : (link.target as FamilyNode).id;

      return visibleIds.has(srcId) && visibleIds.has(tgtId);
    });

    // Only adding/removing changed nodes, preserves existing positions, no svg creation.
    this.drawLinks(linksToDraw);
    this.drawNodes(nodesToDraw);

    this.zone.runOutsideAngular(() => {
      this.sim.nodes(nodesToDraw);
      (this.sim.force('link') as any).links(linksToDraw);

      // Reducing nodes activity for filter mode.
      const alpha = reason === 'filter' ? 0.1 : 0.4;
      this.sim.alpha(alpha).restart();
      this.sim.alpha(0.4).restart();

      this.sim.on('tick', () => {
        this.linkLayer.selectAll('line')
          .attr('x1', (node: FamilyNode) => node.x ?? 0)
          .attr('y1', (node: FamilyNode) => node.y ?? 0)
          .attr('x2', (node: FamilyNode) => node.x ?? 0)
          .attr('y2', (node: FamilyNode) => node.y ?? 0);

        this.nodeLayer.selectAll('g.node-g')
          .attr('transform', (node: FamilyNode) => `translate(${node.x ?? 0}, ${node.y ?? 0})`);
      });
    });

    // Running outside angular zone to prevent frequent change detection during simulation
    this.zone.runOutsideAngular(() => {
      this.sim.nodes(nodesToDraw);
      (this.sim.force('link') as d3.ForceLink<FamilyNode, FamilyLink>)
        .links(linksToDraw);
      this.sim.alpha(0.4).restart();
      this.sim.on('tick', () => {
        this.linkLayer.selectAll('line')
          .attr('x1', (data: any) => (data.source as FamilyNode).x ?? 0)
          .attr('y1', (data: any) => (data.source as FamilyNode).y ?? 0)
          .attr('x2', (data: any) => (data.target as FamilyNode).x ?? 0)
          .attr('y2', (data: any) => (data.target as FamilyNode).y ?? 0);

        this.nodeLayer.selectAll('g.node-g')
          .attr('transform', (node: FamilyNode) => `translate(${node.x ?? 0}, ${node.y ?? 0})`);
      });
      setTimeout(() => this.applyHighlights(), 100);
    });
  }

  private drawLinks(links: FamilyLink[]): void {
    const existing = this.linkLayer
      .selectAll('line')
      .data(links, (link: FamilyLink) => link.id);
    existing.exit().remove();
    existing.enter()
      .append('line')
      .merge(existing)
      .attr('stroke', (link: FamilyLink) => link.relation === 'spouse' ? '#6b7280' : '#4b5563')
      .attr('stroke-width', (link: FamilyLink) => link.relation === 'spouse' ? 1 : 2)
      .attr('stroke-dasharray', (link: FamilyLink) => link.relation === 'spouse' ? '5,4' : null)
      .attr('opacity', 0.7);
  }

  private drawNodes(nodes: FamilyNode[]): void {
    const existing = this.nodeLayer
      .selectAll('g.node-g')
      .data(nodes, (node: FamilyNode) => node.id);
    existing.exit().remove();
    const entered = existing.enter()
      .append('g')
      .attr('class', 'node-g')
      .style('cursor', 'pointer')
      .call(this.getDragBehavior())
      .on('click', (event: MouseEvent, node: FamilyNode) => {
        event.stopPropagation();
        this.zone.run(() => this.handleNodeClick(node));
      });

    // family root
    entered.filter((node: FamilyNode) => node.type === 'familyRoot')
      .append('polygon')
      .attr('points', '-22,0 0,-22 22,0 0,22')
      .attr('class', 'family-root');

    // male
    entered.filter((node: FamilyNode) => node.type !== 'familyRoot' && node.gender === 'M')
      .append('circle')
      .attr('r', 18)
      .attr('class', (node: FamilyNode) => node.deathYear ? 'male deceased' : 'male');

    // female
    entered.filter((node: FamilyNode) => node.type !== 'familyRoot' && node.gender !== 'M')
      .append('rect')
      .attr('x', -18).attr('y', -14)
      .attr('width', 36).attr('height', 28)
      .attr('rx', 2)
      .attr('class', (node: FamilyNode) => node.deathYear ? 'female deceased' : 'female');

    // label for all nodes
    entered.append('text')
      .attr('class', 'node-label')
      .attr('text-anchor', 'middle')
      .attr('dy', 33)
      .text((d: FamilyNode) => d.type === 'familyRoot'
        ? 'Family Root'
        : d.name.split(' ')[0]
      );
  }

  private getDragBehavior() {
    return d3.drag()
      .on('start', (event, data: any) => {
        if (!event.active) this.sim.alphaTarget(0.3).restart();
        data.fx = data.x;
        data.fy = data.y;
      })
      .on('drag', (event, data: any) => {
        data.fx = event.x;
        data.fy = event.y;
      })
      .on('end', (event, data: any) => {
        if (!event.active) this.sim.alphaTarget(0);
        data.fx = null;
        data.fy = null;
      });
  }
  private handleNodeClick(data: FamilyNode): void {
    if (data.type === 'familyRoot') return;
    const nodeById = new Map(this.nodes.map(node => [node.id, node]));
    this.selectedNode = this.selectedNode?.id === data.id ? null : data;

    const hasChildren = this.nodes.some(node => node.parentIds?.includes(data.id));

    if (hasChildren) {
      if (this.expandedSet.has(data.id)) {
        this.expandedSet.delete(data.id);
        this.familyGraphService.findDescendants(data.id, nodeById)
          .forEach(did => this.expandedSet.delete(did));
      } else {
        this.expandedSet.add(data.id);
      }
    }

    this.redraw('expand');
    this.applyHighlights();
  }

  public clearSelection(): void {
    this.selectedNode = null;
    this.applyHighlights();
  }

  public onFiltersChanged(filters: Filters): void {
    this.activeFilters = filters;
    if (this.redrawTimeout) clearTimeout(this.redrawTimeout);
    this.redrawTimeout = setTimeout(() => this.redraw(), 150);
  }

  private applyHighlights(): void {
    const nodeById = new Map(this.nodes.map(node => [node.id, node]));
    const selected = this.selectedNode;

    const ancestors = selected
      ? this.familyGraphService.findAncestors(selected.id, nodeById)
      : new Set<string>();

    const descendants = selected
      ? this.familyGraphService.findDescendants(selected.id, nodeById)
      : new Set<string>();

    this.nodeLayer
      .selectAll('g.node-g')
      .select('circle, rect, polygon')
      .style('stroke', (node: FamilyNode) => {
        if (!selected) return null;
        if (node.id === selected.id) return '#fbbf24';
        if (ancestors.has(node.id)) return '#f97316';
        if (descendants.has(node.id)) return '#34d399';
        return null;
      })
      .style('stroke-width', (node: FamilyNode) => {
        if (!selected) return null;
        if (node.id === selected.id) return '3.5px';
        if (ancestors.has(node.id)) return '3px';
        if (descendants.has(node.id)) return '3px';
        return null;
      })
      .style('filter', (node: FamilyNode) => {
        if (!selected) return null;
        if (node.id === selected.id) return 'url(#glow)';
        if (ancestors.has(node.id)) return 'url(#glow)';
        if (descendants.has(node.id)) return 'url(#glow)';
        return null;
      });
  }

    ngOnDestroy(): void {
      this.sim?.stop();
      if (this.redrawTimeout) clearTimeout(this.redrawTimeout);
  }
}

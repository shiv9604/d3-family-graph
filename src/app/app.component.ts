import { Component, OnInit, ViewChild } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { FamilyGraphService } from './services/family-graph/family-graph.service';
import { FamilyGraphComponent } from './components/family-graph/family-graph.component';
import { FamilyFiltersComponent } from './components/family-filters/family-filters.component';
import { FamilyLink, FamilyNode, Filters } from './models/family.models';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FamilyGraphComponent, FamilyFiltersComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss'
})
export class AppComponent implements OnInit {

  @ViewChild('graphComp') graphComp!: FamilyGraphComponent;

  title = 'd3-family-graph';

  public familyNodes: FamilyNode[] = [];
  public familyLinks: FamilyLink[] = [];

  constructor(private familyGraphService: FamilyGraphService) { }

  ngOnInit(): void {
    this.getFamilyGraphData();
  }

  private getFamilyGraphData(): void {
    this.familyGraphService.fetchData().subscribe(({ nodes, links }) => {
      this.familyNodes = nodes;
      this.familyLinks = links;
    })
  }

  public onFiltersChanged(filters: Filters): void {
    this.graphComp.onFiltersChanged(filters);
  }
}

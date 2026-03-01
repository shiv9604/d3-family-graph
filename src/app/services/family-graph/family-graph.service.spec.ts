import { TestBed } from '@angular/core/testing';

import { FamilyGraphService } from './family-graph.service';

describe('FamilyGraphService', () => {
  let service: FamilyGraphService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(FamilyGraphService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});

import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Output } from '@angular/core';
import { FamilyMemberAliveStatus, Filters } from '../../models/family.models';

@Component({
  selector: 'app-family-filters',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './family-filters.component.html',
  styleUrl: './family-filters.component.scss'
})
export class FamilyFiltersComponent {
  @Output() onFiltersChanged = new EventEmitter<Filters>();

  public genderOptions = ['M', 'F'];
  public cityOptions = ['Delhi', 'Mumbai', 'Bengaluru', 'Pune', 'Village', 'London', 'New York'];
  public selectedGenders: string[] = [];
  public selectedCities: string[] = [];
  public aliveFilter: FamilyMemberAliveStatus = 'all';

  public toggleGender(gender: string): void {
    this.selectedGenders = this.selectedGenders.includes(gender)
      ? this.selectedGenders.filter(x => x !== gender)
      : [...this.selectedGenders, gender];
    this.applyFilters();
  }

  public toggleCity(city: string): void {
    this.selectedCities = this.selectedCities.includes(city)
      ? this.selectedCities.filter(selected => selected !== city)
      : [...this.selectedCities, city];
    this.applyFilters();
  }

  public setAliveFilter(status: FamilyMemberAliveStatus): void {
    this.aliveFilter = status;
    this.applyFilters();
  }

  public clearAllFilters(): void {
    this.selectedGenders = [];
    this.selectedCities = [];
    this.aliveFilter = 'all';
    this.applyFilters();
  }

  private applyFilters(): void {
    this.onFiltersChanged.emit({
      genders: this.selectedGenders,
      cities: this.selectedCities,
      aliveFilter: this.aliveFilter
    });
  }
}

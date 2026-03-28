import { Component } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { AdminDataService, Pet } from '../admin-data.service';
import { PetDialogComponent } from './pet-dialog/pet-dialog.component';

@Component({
  selector: 'app-admin-inventory',
  templateUrl: './admin-inventory.component.html',
  styleUrls: ['./admin-inventory.component.scss'],
})
export class AdminInventoryComponent {
  displayedColumns = ['name', 'value', 'actions'];
  pets$ = this.dataService.pets$;

  constructor(private dataService: AdminDataService, private dialog: MatDialog) {}

  openAddDialog(): void {
    this.dialog.open(PetDialogComponent, { data: null, width: '360px' })
      .afterClosed()
      .subscribe(result => { if (result) this.dataService.addPet(result); });
  }

  openEditDialog(pet: Pet): void {
    this.dialog.open(PetDialogComponent, { data: pet, width: '360px' })
      .afterClosed()
      .subscribe(result => { if (result) this.dataService.updatePet(pet.id, result); });
  }

  deletePet(id: string): void {
    this.dataService.deletePet(id);
  }
}

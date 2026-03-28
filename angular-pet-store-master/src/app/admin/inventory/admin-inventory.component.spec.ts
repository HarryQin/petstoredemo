import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatTableModule } from '@angular/material/table';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { CommonModule } from '@angular/common';
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { BehaviorSubject, of } from 'rxjs';
import { AdminInventoryComponent } from './admin-inventory.component';
import { AdminDataService, Pet } from '../admin-data.service';

const mockPets: Pet[] = [
  { id: '1', name: 'Dogs', value: 10 },
  { id: '2', name: 'Cats', value: 20 },
];

function setup() {
  const pets$ = new BehaviorSubject<Pet[]>(mockPets);
  const mockDataService = {
    pets$: pets$.asObservable(),
    addPet: jest.fn(),
    updatePet: jest.fn(),
    deletePet: jest.fn(),
  };
  const mockDialog = { open: jest.fn().mockReturnValue({ afterClosed: () => of(undefined) }) };

  TestBed.configureTestingModule({
    declarations: [AdminInventoryComponent],
    imports: [MatTableModule, MatDialogModule, MatIconModule, MatButtonModule, CommonModule],
    providers: [
      { provide: AdminDataService, useValue: mockDataService },
      { provide: MatDialog, useValue: mockDialog },
    ],
    schemas: [CUSTOM_ELEMENTS_SCHEMA],
  });

  const fixture: ComponentFixture<AdminInventoryComponent> = TestBed.createComponent(AdminInventoryComponent);
  fixture.detectChanges();
  return { fixture, component: fixture.componentInstance, mockDataService, mockDialog, pets$ };
}

describe('AdminInventoryComponent', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('should create', () => {
    expect(setup().component).toBeTruthy();
  });

  it('renders a row for each pet', () => {
    const { fixture } = setup();
    const rows = fixture.nativeElement.querySelectorAll('mat-row, tr[mat-row]');
    expect(rows.length).toBe(2);
  });

  it('openAddDialog opens MatDialog with data: null', () => {
    const { component, mockDialog } = setup();
    component.openAddDialog();
    expect(mockDialog.open).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ data: null }));
  });

  it('openEditDialog opens MatDialog with pet data', () => {
    const { component, mockDialog } = setup();
    component.openEditDialog(mockPets[0]);
    expect(mockDialog.open).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ data: mockPets[0] }));
  });

  it('calls addPet when add dialog closes with a result', () => {
    const { component, mockDataService, mockDialog } = setup();
    mockDialog.open.mockReturnValue({ afterClosed: () => of({ name: 'Rabbits', value: 5 }) });
    component.openAddDialog();
    expect(mockDataService.addPet).toHaveBeenCalledWith({ name: 'Rabbits', value: 5 });
  });

  it('calls updatePet when edit dialog closes with a result', () => {
    const { component, mockDataService, mockDialog } = setup();
    mockDialog.open.mockReturnValue({ afterClosed: () => of({ name: 'Big Dogs', value: 99 }) });
    component.openEditDialog(mockPets[0]);
    expect(mockDataService.updatePet).toHaveBeenCalledWith('1', { name: 'Big Dogs', value: 99 });
  });

  it('calls deletePet with correct id', () => {
    const { component, mockDataService } = setup();
    component.deletePet('1');
    expect(mockDataService.deletePet).toHaveBeenCalledWith('1');
  });
});

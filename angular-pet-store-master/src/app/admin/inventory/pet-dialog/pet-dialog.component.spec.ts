import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { PetDialogComponent } from './pet-dialog.component';
import { Pet } from '../../admin-data.service';

function createFixture(data: Pet | null): ComponentFixture<PetDialogComponent> {
  const dialogRef = { close: jest.fn() };
  TestBed.configureTestingModule({
    declarations: [PetDialogComponent],
    imports: [ReactiveFormsModule, MatDialogModule, MatFormFieldModule, MatInputModule, BrowserAnimationsModule],
    providers: [
      { provide: MatDialogRef, useValue: dialogRef },
      { provide: MAT_DIALOG_DATA, useValue: data },
    ],
  });
  const fixture = TestBed.createComponent(PetDialogComponent);
  fixture.detectChanges();
  return fixture;
}

describe('PetDialogComponent', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('renders empty form when data is null', () => {
    const fixture = createFixture(null);
    expect(fixture.componentInstance.form.value.name).toBe('');
    expect(fixture.componentInstance.form.value.value).toBe(null);
  });

  it('pre-fills form when a Pet is provided', () => {
    const fixture = createFixture({ id: '1', name: 'Dogs', value: 999 });
    expect(fixture.componentInstance.form.value.name).toBe('Dogs');
    expect(fixture.componentInstance.form.value.value).toBe(999);
  });

  it('save button is disabled when form is invalid', () => {
    const fixture = createFixture(null);
    const btn: HTMLButtonElement = fixture.nativeElement.querySelector('[data-testid="save-btn"]');
    expect(btn.disabled).toBe(true);
  });

  it('closes with { name, value } on valid save', () => {
    const fixture = createFixture(null);
    const dialogRef = TestBed.inject(MatDialogRef);
    fixture.componentInstance.form.setValue({ name: 'Rabbits', value: 50 });
    fixture.componentInstance.save();
    expect(dialogRef.close).toHaveBeenCalledWith({ name: 'Rabbits', value: 50 });
  });

  it('closes with no args on cancel', () => {
    const fixture = createFixture(null);
    const dialogRef = TestBed.inject(MatDialogRef);
    fixture.componentInstance.cancel();
    expect(dialogRef.close).toHaveBeenCalledWith();
  });
});

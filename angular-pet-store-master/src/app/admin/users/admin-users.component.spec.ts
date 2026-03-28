import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatTableModule } from '@angular/material/table';
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { AdminUsersComponent } from './admin-users.component';
import { AdminDataService, AdminUser } from '../admin-data.service';

const mockUsers: AdminUser[] = Array.from({ length: 10 }, (_, i) => ({
  id: `u${i}`, name: `User ${i}`, email: `user${i}@test.com`, joinedDate: '2024-01-01',
}));

describe('AdminUsersComponent', () => {
  let fixture: ComponentFixture<AdminUsersComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [AdminUsersComponent],
      imports: [MatTableModule],
      providers: [{ provide: AdminDataService, useValue: { users: mockUsers } }],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
    }).compileComponents();
    fixture = TestBed.createComponent(AdminUsersComponent);
    fixture.detectChanges();
  });

  it('should create', () => { expect(fixture.componentInstance).toBeTruthy(); });

  it('renders all 10 users', () => {
    const rows = fixture.nativeElement.querySelectorAll('mat-row, tr[mat-row]');
    expect(rows.length).toBe(10);
  });
});

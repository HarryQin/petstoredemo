import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatTableModule } from '@angular/material/table';
import { MatChipsModule } from '@angular/material/chips';
import { CommonModule } from '@angular/common';
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { AdminOrdersComponent } from './admin-orders.component';
import { AdminDataService, Order } from '../admin-data.service';

const mockOrders: Order[] = [
  { orderId: 'O1', petName: 'Dogs', quantity: 1, date: '2024-01-01', status: 'fulfilled' },
  { orderId: 'O2', petName: 'Cats', quantity: 2, date: '2024-01-02', status: 'pending' },
  { orderId: 'O3', petName: 'Fish', quantity: 3, date: '2024-01-03', status: 'cancelled' },
];

describe('AdminOrdersComponent', () => {
  let fixture: ComponentFixture<AdminOrdersComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [AdminOrdersComponent],
      imports: [MatTableModule, MatChipsModule, CommonModule],
      providers: [{ provide: AdminDataService, useValue: { orders: mockOrders } }],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
    }).compileComponents();
    fixture = TestBed.createComponent(AdminOrdersComponent);
    fixture.detectChanges();
  });

  it('should create', () => { expect(fixture.componentInstance).toBeTruthy(); });

  it('renders all 3 mock orders', () => {
    const rows = fixture.nativeElement.querySelectorAll('mat-row, tr[mat-row]');
    expect(rows.length).toBe(3);
  });

  it('status chips have correct CSS class', () => {
    const chips: NodeListOf<HTMLElement> = fixture.nativeElement.querySelectorAll('mat-chip');
    expect(chips[0].classList.contains('status-fulfilled')).toBe(true);
    expect(chips[1].classList.contains('status-pending')).toBe(true);
    expect(chips[2].classList.contains('status-cancelled')).toBe(true);
  });
});

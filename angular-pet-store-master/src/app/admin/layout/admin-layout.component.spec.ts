import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatListModule } from '@angular/material/list';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { AdminLayoutComponent } from './admin-layout.component';
import { AdminAuthService } from '../admin-auth.service';

describe('AdminLayoutComponent', () => {
  let fixture: ComponentFixture<AdminLayoutComponent>;
  const mockAuth = { logout: jest.fn() };

  beforeEach(async () => {
    mockAuth.logout.mockClear();
    await TestBed.configureTestingModule({
      declarations: [AdminLayoutComponent],
      imports: [
        RouterTestingModule,
        MatSidenavModule, MatToolbarModule, MatListModule,
        MatIconModule, MatButtonModule, BrowserAnimationsModule,
      ],
      providers: [{ provide: AdminAuthService, useValue: mockAuth }],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
    }).compileComponents();
    fixture = TestBed.createComponent(AdminLayoutComponent);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('renders nav links for Inventory, Users, and Orders', () => {
    const text = fixture.nativeElement.textContent;
    expect(text).toContain('Inventory');
    expect(text).toContain('Users');
    expect(text).toContain('Orders');
  });

  it('calls logout when Sign Out is clicked', () => {
    const btn: HTMLElement = fixture.nativeElement.querySelector('[data-testid="sign-out-btn"]');
    btn.click();
    expect(mockAuth.logout).toHaveBeenCalled();
  });
});

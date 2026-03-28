import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatCardModule } from '@angular/material/card';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { AdminLoginComponent } from './admin-login.component';
import { AdminAuthService } from '../admin-auth.service';

function setup(loggedIn = false, returnUrl?: string) {
  const isAdminLoggedIn$ = new BehaviorSubject<boolean>(loggedIn);
  const mockAuth = { isAdminLoggedIn$, login: jest.fn().mockReturnValue(false) };
  const routerSpy = { navigate: jest.fn() };
  const queryParams = returnUrl ? { returnUrl } : {};

  TestBed.configureTestingModule({
    declarations: [AdminLoginComponent],
    imports: [ReactiveFormsModule, MatFormFieldModule, MatInputModule, MatCardModule, BrowserAnimationsModule],
    providers: [
      { provide: AdminAuthService, useValue: mockAuth },
      { provide: Router, useValue: routerSpy },
      { provide: ActivatedRoute, useValue: { snapshot: { queryParams } } },
    ],
    schemas: [CUSTOM_ELEMENTS_SCHEMA],
  });

  const fixture: ComponentFixture<AdminLoginComponent> = TestBed.createComponent(AdminLoginComponent);
  fixture.detectChanges();
  return { fixture, component: fixture.componentInstance, mockAuth, routerSpy };
}

describe('AdminLoginComponent', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('should create', () => {
    const { component } = setup();
    expect(component).toBeTruthy();
  });

  it('shows required errors when submitted with empty fields', () => {
    const { fixture, component } = setup();
    component.submit();
    fixture.detectChanges();
    expect(component.form.invalid).toBe(true);
    expect(component.form.controls.username.touched).toBe(true);
    expect(component.form.controls.password.touched).toBe(true);
  });

  it('shows invalid-credentials error on failed login', () => {
    const { fixture, component } = setup();
    component.form.setValue({ username: 'admin', password: 'wrong' });
    component.submit();
    fixture.detectChanges();
    expect(component.loginError).toBe(true);
  });

  it('navigates to /admin/inventory on successful login (no returnUrl)', () => {
    const { component, mockAuth, routerSpy } = setup();
    mockAuth.login.mockReturnValue(true);
    component.form.setValue({ username: 'admin', password: 'admin123' });
    component.submit();
    expect(routerSpy.navigate).toHaveBeenCalledWith(['/admin/inventory']);
  });

  it('navigates to returnUrl on successful login', () => {
    const { component, mockAuth, routerSpy } = setup(false, '/admin/orders');
    mockAuth.login.mockReturnValue(true);
    component.form.setValue({ username: 'admin', password: 'admin123' });
    component.submit();
    expect(routerSpy.navigate).toHaveBeenCalledWith(['/admin/orders']);
  });

  it('auto-redirects to /admin/inventory if already logged in on init', () => {
    const { routerSpy } = setup(true);
    expect(routerSpy.navigate).toHaveBeenCalledWith(['/admin/inventory']);
  });
});

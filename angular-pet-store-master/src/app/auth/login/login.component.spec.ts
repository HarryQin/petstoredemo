import { waitForAsync, ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { Router } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { BehaviorSubject } from 'rxjs';
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { LoginComponent } from './login.component';
import { AuthService } from '../auth.service';

describe('LoginComponent', () => {
  let component: LoginComponent;
  let fixture: ComponentFixture<LoginComponent>;
  let isLoggedIn$: BehaviorSubject<boolean>;
  let routerSpy: { navigate: jest.Mock };
  let snackBarSpy: { open: jest.Mock };

  beforeEach(waitForAsync(() => {
    isLoggedIn$ = new BehaviorSubject<boolean>(false);
    routerSpy = { navigate: jest.fn() };
    snackBarSpy = { open: jest.fn() };

    // Mock google global
    (window as any).google = {
      accounts: { id: { renderButton: jest.fn() } },
    };

    TestBed.configureTestingModule({
      declarations: [LoginComponent],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
      providers: [
        { provide: AuthService, useValue: { isLoggedIn$ } },
        { provide: Router, useValue: routerSpy },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { queryParams: { returnUrl: '/todolist' } } },
        },
        { provide: MatSnackBar, useValue: snackBarSpy },
      ],
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(LoginComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    delete (window as any).google;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should read returnUrl from query params', () => {
    expect(component['returnUrl']).toBe('/todolist');
  });

  it('should redirect immediately if already logged in', () => {
    isLoggedIn$.next(true);
    expect(routerSpy.navigate).toHaveBeenCalledWith(['/todolist']);
  });

  it('onGoogleError should open snackbar with "Sign-in cancelled"', () => {
    component.onGoogleError();
    expect(snackBarSpy.open).toHaveBeenCalledWith('Sign-in cancelled', 'Dismiss', { duration: 3000 });
  });

  it('should call google.accounts.id.renderButton in ngAfterViewInit', () => {
    expect((window as any).google.accounts.id.renderButton).toHaveBeenCalled();
  });
});

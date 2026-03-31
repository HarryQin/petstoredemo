import { waitForAsync, ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { BehaviorSubject } from 'rxjs';
import { By } from '@angular/platform-browser';
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { HeaderComponent } from './header.component';
import { AuthService } from '../auth/auth.service';

describe('HeaderComponent', () => {
  let component: HeaderComponent;
  let fixture: ComponentFixture<HeaderComponent>;
  let isLoggedIn$: BehaviorSubject<boolean>;
  let currentUser$: BehaviorSubject<any>;
  let signOutSpy: jest.Mock;

  beforeEach(waitForAsync(() => {
    isLoggedIn$ = new BehaviorSubject<boolean>(false);
    currentUser$ = new BehaviorSubject<any>(null);
    signOutSpy = jest.fn();

    TestBed.configureTestingModule({
      declarations: [HeaderComponent],
      imports: [RouterTestingModule],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
      providers: [
        {
          provide: AuthService,
          useValue: { isLoggedIn$, currentUser$, signOut: signOutSpy },
        },
      ],
      teardown: { destroyAfterEach: false },
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(HeaderComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should show "Sign in" link when logged out', () => {
    isLoggedIn$.next(false);
    fixture.detectChanges();
    const signInLink = fixture.debugElement.query(By.css('[data-testid="sign-in-link"]'));
    expect(signInLink).toBeTruthy();
  });

  it('should hide "Sign in" link when logged in', () => {
    isLoggedIn$.next(true);
    currentUser$.next({ name: 'Jane', email: 'jane@test.com', picture: '' });
    fixture.detectChanges();
    const signInLink = fixture.debugElement.query(By.css('[data-testid="sign-in-link"]'));
    expect(signInLink).toBeFalsy();
  });

  it('should show user name and sign-out button when logged in', () => {
    isLoggedIn$.next(true);
    currentUser$.next({ name: 'Jane Doe', email: 'jane@test.com', picture: '' });
    fixture.detectChanges();
    const signOutBtn = fixture.debugElement.query(By.css('[data-testid="sign-out-btn"]'));
    expect(signOutBtn).toBeTruthy();
    const nameEl = fixture.debugElement.query(By.css('[data-testid="user-name"]'));
    expect(nameEl.nativeElement.textContent).toContain('Jane Doe');
  });

  it('should call authService.signOut when sign-out button clicked', () => {
    isLoggedIn$.next(true);
    currentUser$.next({ name: 'Jane', email: 'jane@test.com', picture: '' });
    fixture.detectChanges();
    const signOutBtn = fixture.debugElement.query(By.css('[data-testid="sign-out-btn"]'));
    signOutBtn.nativeElement.click();
    expect(signOutSpy).toHaveBeenCalled();
  });
});

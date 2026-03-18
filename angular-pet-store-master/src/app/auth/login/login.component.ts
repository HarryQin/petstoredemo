import { Component, OnInit, AfterViewInit, OnDestroy, ElementRef, ViewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Subject, takeUntil } from 'rxjs';
import { AuthService } from '../auth.service';

declare const google: any;

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss'],
})
export class LoginComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild('googleBtn') googleBtn!: ElementRef;

  returnUrl = '/todolist';
  private destroy$ = new Subject<void>();

  constructor(
    private authService: AuthService,
    private route: ActivatedRoute,
    private router: Router,
    private snackBar: MatSnackBar,
  ) {}

  ngOnInit(): void {
    const raw = this.route.snapshot.queryParams['returnUrl'] ?? '/todolist';
    this.returnUrl = raw.startsWith('/') && !raw.includes('://') ? raw : '/todolist';
    this.authService.isLoggedIn$.pipe(takeUntil(this.destroy$)).subscribe(loggedIn => {
      if (loggedIn) this.router.navigate([this.returnUrl]);
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  ngAfterViewInit(): void {
    try {
      google.accounts.id.renderButton(this.googleBtn.nativeElement, {
        theme: 'outline',
        size: 'large',
      });
    } catch (e) {
      console.warn('Google button could not be rendered:', e);
    }
  }

  onGoogleError(): void {
    this.snackBar.open('Sign-in cancelled', 'Dismiss', { duration: 3000 });
  }
}

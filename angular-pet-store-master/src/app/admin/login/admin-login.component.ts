import { Component, OnInit, OnDestroy } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import { AdminAuthService } from '../admin-auth.service';

@Component({
  selector: 'app-admin-login',
  templateUrl: './admin-login.component.html',
  styleUrls: ['./admin-login.component.scss'],
})
export class AdminLoginComponent implements OnInit, OnDestroy {
  form = this.fb.group({
    username: ['', Validators.required],
    password: ['', Validators.required],
  });

  loginError = false;
  private returnUrl = '/admin/inventory';
  private destroy$ = new Subject<void>();

  constructor(
    private fb: FormBuilder,
    private authService: AdminAuthService,
    private router: Router,
    private route: ActivatedRoute,
  ) {}

  ngOnInit(): void {
    const raw = this.route.snapshot.queryParams['returnUrl'] ?? '/admin/inventory';
    this.returnUrl = raw.startsWith('/') && !raw.includes('://') ? raw : '/admin/inventory';

    this.authService.isAdminLoggedIn$.pipe(takeUntil(this.destroy$)).subscribe(loggedIn => {
      if (loggedIn) this.router.navigate([this.returnUrl]);
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { username, password } = this.form.value;
    const ok = this.authService.login(username!, password!);
    if (ok) {
      this.router.navigate([this.returnUrl]);
    } else {
      this.loginError = true;
    }
  }
}

import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Routes } from '@angular/router';
import { ReactiveFormsModule } from '@angular/forms';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatTableModule } from '@angular/material/table';
import { MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { MatListModule } from '@angular/material/list';
import { MatCardModule } from '@angular/material/card';

import { adminGuard } from './admin.guard';
import { AdminLoginComponent } from './login/admin-login.component';
import { AdminLayoutComponent } from './layout/admin-layout.component';
import { AdminInventoryComponent } from './inventory/admin-inventory.component';
import { AdminUsersComponent } from './users/admin-users.component';
import { AdminOrdersComponent } from './orders/admin-orders.component';
import { PetDialogComponent } from './inventory/pet-dialog/pet-dialog.component';

const routes: Routes = [
  { path: 'admin/login', component: AdminLoginComponent },
  {
    path: 'admin',
    component: AdminLayoutComponent,
    canActivate: [adminGuard],
    children: [
      { path: 'inventory', component: AdminInventoryComponent },
      { path: 'users',     component: AdminUsersComponent },
      { path: 'orders',    component: AdminOrdersComponent },
      { path: '',          redirectTo: 'inventory', pathMatch: 'full' },
    ],
  },
];

@NgModule({
  declarations: [
    AdminLoginComponent,
    AdminLayoutComponent,
    AdminInventoryComponent,
    AdminUsersComponent,
    AdminOrdersComponent,
    PetDialogComponent,
  ],
  imports: [
    CommonModule,
    RouterModule.forChild(routes),
    ReactiveFormsModule,
    MatSidenavModule, MatToolbarModule, MatTableModule,
    MatDialogModule, MatFormFieldModule, MatInputModule,
    MatButtonModule, MatIconModule, MatChipsModule,
    MatListModule, MatCardModule,
  ],
})
export class AdminModule {}

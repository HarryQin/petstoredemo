import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Routes } from '@angular/router';
import { InventoryComponent } from '../inventory/inventory.component';
import { DogsComponent } from '../dogs/dogs.component';
import { TodoListComponent } from '../todolist/todolist.component';
import { LoginComponent } from '../auth/login/login.component';
import { authGuard } from '../auth/auth.guard';

const routes: Routes = [
  { path: 'inventory', component: InventoryComponent },
  { path: 'dogs', component: DogsComponent },
  { path: 'todolist', component: TodoListComponent, canActivate: [authGuard] },
  { path: 'login', component: LoginComponent },
  { path: '', redirectTo: '/inventory', pathMatch: 'full' },
];

@NgModule({
  imports: [CommonModule, RouterModule.forRoot(routes)],
  exports: [RouterModule],
  declarations: [],
})
export class RoutingModule {}

import { Component } from '@angular/core';
import { AdminDataService } from '../admin-data.service';

@Component({
  selector: 'app-admin-users',
  templateUrl: './admin-users.component.html',
  styleUrls: ['./admin-users.component.scss'],
})
export class AdminUsersComponent {
  displayedColumns = ['name', 'email', 'joinedDate'];
  dataSource = this.dataService.users;
  constructor(private dataService: AdminDataService) {}
}

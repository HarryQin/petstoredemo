import { Component } from '@angular/core';
import { AdminDataService } from '../admin-data.service';

@Component({
  selector: 'app-admin-orders',
  templateUrl: './admin-orders.component.html',
  styleUrls: ['./admin-orders.component.scss'],
})
export class AdminOrdersComponent {
  displayedColumns = ['orderId', 'petName', 'quantity', 'date', 'status'];
  dataSource = this.dataService.orders;
  constructor(private dataService: AdminDataService) {}
}

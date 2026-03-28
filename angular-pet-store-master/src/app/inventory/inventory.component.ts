import { Component } from "@angular/core";
import { map } from "rxjs";
import { Color, LegendPosition, ScaleType } from "@swimlane/ngx-charts";
import { AdminDataService } from "../admin/admin-data.service";

@Component({
  selector: "app-inventory",
  templateUrl: "./inventory.component.html",
  styleUrls: ["./inventory.component.scss"],
})
export class InventoryComponent {
  view: [number, number] = [700, 400];
  gradient = true;
  showLegend = true;
  showLabels = true;
  isDoughnut = false;
  legendPosition = LegendPosition.Below;

  colorScheme: Color = {
    group: ScaleType.Ordinal,
    name: "default",
    selectable: true,
    domain: ["#5AA454", "#A10A28", "#C7B42C", "#AAAAAA"],
  };

  chartData$ = this.adminDataService.pets$.pipe(
    map(pets => pets.map(({ name, value }) => ({ name, value })))
  );

  constructor(private adminDataService: AdminDataService) {}

  onSelect(data: any): void {
    console.log("Item clicked", JSON.parse(JSON.stringify(data)));
  }

  onActivate(data: any): void {
    console.log("Activate", JSON.parse(JSON.stringify(data)));
  }

  onDeactivate(data: any): void {
    console.log("Deactivate", JSON.parse(JSON.stringify(data)));
  }
}

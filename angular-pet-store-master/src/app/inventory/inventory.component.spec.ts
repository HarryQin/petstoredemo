import { ComponentFixture, TestBed, waitForAsync } from "@angular/core/testing";
import { InventoryComponent } from "./inventory.component";
import { CUSTOM_ELEMENTS_SCHEMA } from "@angular/core";
import { LegendPosition, ScaleType } from "@swimlane/ngx-charts";
import { single } from "../data";

describe("InventoryComponent", () => {
  let component: InventoryComponent;
  let fixture: ComponentFixture<InventoryComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      declarations: [InventoryComponent],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
      teardown: { destroyAfterEach: false },
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(InventoryComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it("should create", () => {
    expect(component).toBeTruthy();
  });

  it("should assign single data from data.ts in constructor", () => {
    expect(component.single).toEqual(single);
  });

  it("should have default chart options", () => {
    expect(component.gradient).toBe(true);
    expect(component.showLegend).toBe(true);
    expect(component.showLabels).toBe(true);
    expect(component.isDoughnut).toBe(false);
    expect(component.legendPosition).toBe(LegendPosition.Below);
  });

  it("should have correct color scheme", () => {
    expect(component.colorScheme.group).toBe(ScaleType.Ordinal);
    expect(component.colorScheme.domain).toEqual([
      "#5AA454",
      "#A10A28",
      "#C7B42C",
      "#AAAAAA",
    ]);
  });

  it("should log to console on onSelect", () => {
    const spy = jest.spyOn(console, "log").mockImplementation(() => {});
    component.onSelect({ name: "Dogs", value: 10000 });
    expect(spy).toHaveBeenCalledWith(
      "Item clicked",
      JSON.parse(JSON.stringify({ name: "Dogs", value: 10000 }))
    );
    spy.mockRestore();
  });

  it("should log to console on onActivate", () => {
    const spy = jest.spyOn(console, "log").mockImplementation(() => {});
    component.onActivate({ name: "Cats" });
    expect(spy).toHaveBeenCalledWith(
      "Activate",
      JSON.parse(JSON.stringify({ name: "Cats" }))
    );
    spy.mockRestore();
  });

  it("should log to console on onDeactivate", () => {
    const spy = jest.spyOn(console, "log").mockImplementation(() => {});
    component.onDeactivate({ name: "Fish" });
    expect(spy).toHaveBeenCalledWith(
      "Deactivate",
      JSON.parse(JSON.stringify({ name: "Fish" }))
    );
    spy.mockRestore();
  });
});

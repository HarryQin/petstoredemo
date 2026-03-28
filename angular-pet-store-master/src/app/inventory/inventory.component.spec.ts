import { ComponentFixture, TestBed, waitForAsync } from "@angular/core/testing";
import { InventoryComponent } from "./inventory.component";
import { CUSTOM_ELEMENTS_SCHEMA } from "@angular/core";
import { LegendPosition, ScaleType } from "@swimlane/ngx-charts";
import { BehaviorSubject } from "rxjs";
import { AdminDataService, Pet } from "../admin/admin-data.service";

const mockPets: Pet[] = [
  { id: '1', name: 'Dogs',  value: 10000 },
  { id: '2', name: 'Cats',  value: 20000 },
  { id: '3', name: 'Mice',  value: 1000  },
  { id: '4', name: 'Fish',  value: 1500  },
];

describe("InventoryComponent", () => {
  let component: InventoryComponent;
  let fixture: ComponentFixture<InventoryComponent>;
  let pets$: BehaviorSubject<Pet[]>;

  beforeEach(waitForAsync(() => {
    pets$ = new BehaviorSubject<Pet[]>(mockPets);
    TestBed.configureTestingModule({
      declarations: [InventoryComponent],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
      providers: [
        { provide: AdminDataService, useValue: { pets$: pets$.asObservable() } },
      ],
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
      "#5AA454", "#A10A28", "#C7B42C", "#AAAAAA",
    ]);
  });

  it("chartData$ emits { name, value }[] without id field", (done) => {
    component.chartData$.subscribe(data => {
      expect(data.length).toBe(4);
      expect((data[0] as any).id).toBeUndefined();
      expect(data[0].name).toBe('Dogs');
      expect(data[0].value).toBe(10000);
      done();
    });
  });

  it("chartData$ updates reactively when pets$ emits new values", (done) => {
    const updated: Pet[] = [{ id: '99', name: 'Rabbits', value: 500 }];
    pets$.next(updated);
    component.chartData$.subscribe(data => {
      expect(data[0].name).toBe('Rabbits');
      done();
    });
  });

  it("should log to console on onSelect", () => {
    const spy = jest.spyOn(console, "log").mockImplementation(() => {});
    component.onSelect({ name: "Dogs", value: 10000 });
    expect(spy).toHaveBeenCalledWith("Item clicked", expect.any(Object));
    spy.mockRestore();
  });

  it("should log to console on onActivate", () => {
    const spy = jest.spyOn(console, "log").mockImplementation(() => {});
    component.onActivate({ name: "Cats" });
    expect(spy).toHaveBeenCalledWith("Activate", expect.any(Object));
    spy.mockRestore();
  });

  it("should log to console on onDeactivate", () => {
    const spy = jest.spyOn(console, "log").mockImplementation(() => {});
    component.onDeactivate({ name: "Fish" });
    expect(spy).toHaveBeenCalledWith("Deactivate", expect.any(Object));
    spy.mockRestore();
  });
});

import { ComponentFixture, TestBed } from "@angular/core/testing";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { TodoListComponent } from "./todolist.component";
import { MatCardModule } from "@angular/material/card";
import { MatListModule } from "@angular/material/list";
import { CUSTOM_ELEMENTS_SCHEMA } from "@angular/core";

describe("TodoListComponent", () => {
  let component: TodoListComponent;
  let fixture: ComponentFixture<TodoListComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [TodoListComponent],
      imports: [CommonModule, FormsModule, MatCardModule, MatListModule],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
    });

    fixture = TestBed.createComponent(TodoListComponent);
    component = fixture.componentInstance;
  });

  it("should create the component", () => {
    expect(component).toBeTruthy();
  });

  it("should initialize with empty name, items, and taskCounter", () => {
    expect(component.name).toBe("");
    expect(component.items.length).toBe(0);
    expect(component.taskCounter).toBe(0);
  });

  it("should add an item to the list", () => {
    component.name = "New Task";
    component.add();
    expect(component.items.length).toBe(1);
    expect(component.items[0].name).toBe("New Task");
    expect(component.taskCounter).toBe(1);
  });

  it("should toggle the status of an item", () => {
    component.items = [
      { name: "Task 1", isDone: false },
      { name: "Task 2", isDone: false },
    ];
    const item = component.items[0];
    component.toggleItem(item);
    expect(item.isDone).toBe(true);
    expect(component.taskCounter).toBe(1);
  });

  it("should not add an item when name is empty", () => {
    component.name = "";
    component.add();
    expect(component.items.length).toBe(0);
    expect(component.taskCounter).toBe(0);
  });

  it("should clear name after adding an item", () => {
    component.name = "Task A";
    component.add();
    expect(component.name).toBe("");
  });

  it("should toggle a done item back to undone", () => {
    component.items = [{ name: "Task 1", isDone: true }];
    component.taskCounter = 0;
    component.toggleItem(component.items[0]);
    expect(component.items[0].isDone).toBe(false);
    expect(component.taskCounter).toBe(1);
  });

  it("should track remaining count correctly across multiple adds and toggles", () => {
    component.name = "Task 1";
    component.add();
    component.name = "Task 2";
    component.add();
    component.name = "Task 3";
    component.add();
    // taskCounter increments on add (3 remaining)
    expect(component.taskCounter).toBe(3);

    component.toggleItem(component.items[0]); // mark done
    expect(component.taskCounter).toBe(2);

    component.toggleItem(component.items[1]); // mark done
    expect(component.taskCounter).toBe(1);

    component.toggleItem(component.items[0]); // unmark
    expect(component.taskCounter).toBe(2);
  });

  describe("template", () => {
    it("should render item names in the list", () => {
      component.items = [
        { name: "Walk the dog", isDone: false },
        { name: "Feed the cat", isDone: false },
      ];
      fixture.detectChanges();

      const items = fixture.nativeElement.querySelectorAll("li");
      expect(items.length).toBe(2);
      expect(items[0].textContent.trim()).toBe("Walk the dog");
      expect(items[1].textContent.trim()).toBe("Feed the cat");
    });

    it("should apply is-done class to completed items", () => {
      component.items = [
        { name: "Done task", isDone: true },
        { name: "Pending task", isDone: false },
      ];
      fixture.detectChanges();

      const items = fixture.nativeElement.querySelectorAll("li");
      expect(items[0].classList.contains("is-done")).toBe(true);
      expect(items[1].classList.contains("is-done")).toBe(false);
    });

    it("should display taskCounter and total in the footer", () => {
      component.items = [
        { name: "Task 1", isDone: false },
        { name: "Task 2", isDone: true },
      ];
      component.taskCounter = 1;
      fixture.detectChanges();

      const footer = fixture.nativeElement.querySelector("mat-card-footer");
      expect(footer.textContent).toContain("1 remaining out of 2 tasks");
    });
  });
});

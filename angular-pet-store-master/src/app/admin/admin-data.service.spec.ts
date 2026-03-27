import { TestBed } from '@angular/core/testing';
import { AdminDataService, Pet } from './admin-data.service';

describe('AdminDataService', () => {
  let service: AdminDataService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(AdminDataService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should seed 4 pets', (done) => {
    service.pets$.subscribe(pets => {
      expect(pets.length).toBe(4);
      expect(pets[0].name).toBe('Dogs');
      done();
    });
  });

  it('addPet should append a new pet with a generated id', (done) => {
    service.addPet({ name: 'Rabbits', value: 500 });
    service.pets$.subscribe(pets => {
      const rabbit = pets.find(p => p.name === 'Rabbits');
      expect(rabbit).toBeTruthy();
      expect(rabbit!.id).toBeTruthy();
      expect(rabbit!.value).toBe(500);
      done();
    });
  });

  it('addPet should emit a new array reference', () => {
    const before = (service as any)._pets$.value;
    service.addPet({ name: 'Hamsters', value: 50 });
    const after = (service as any)._pets$.value;
    expect(after).not.toBe(before);
  });

  it('updatePet should modify the correct entry without mutating', () => {
    const id = (service as any)._pets$.value[0].id;
    const before = (service as any)._pets$.value;
    service.updatePet(id, { value: 99999 });
    const after = (service as any)._pets$.value;
    expect(after).not.toBe(before);
    expect(after.find((p: Pet) => p.id === id)!.value).toBe(99999);
  });

  it('deletePet should remove the correct entry', () => {
    const id = (service as any)._pets$.value[0].id;
    service.deletePet(id);
    const pets = (service as any)._pets$.value;
    expect(pets.find((p: Pet) => p.id === id)).toBeUndefined();
    expect(pets.length).toBe(3);
  });

  it('should expose 10 mock users', () => {
    expect(service.users.length).toBe(10);
    expect(service.users[0].email).toBeTruthy();
  });

  it('should expose 10 mock orders', () => {
    expect(service.orders.length).toBe(10);
    const statuses = service.orders.map(o => o.status);
    expect(statuses).toContain('pending');
    expect(statuses).toContain('fulfilled');
    expect(statuses).toContain('cancelled');
  });
});

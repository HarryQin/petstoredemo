import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

export interface Pet {
  id: string;
  name: string;
  value: number;
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  joinedDate: string;
}

export interface Order {
  orderId: string;
  petName: string;
  quantity: number;
  date: string;
  status: 'pending' | 'fulfilled' | 'cancelled';
}

const seedPets: Pet[] = [
  { id: '1', name: 'Dogs', value: 10000 },
  { id: '2', name: 'Cats', value: 20000 },
  { id: '3', name: 'Mice', value: 1000 },
  { id: '4', name: 'Fish', value: 1500 },
];

const seedUsers: AdminUser[] = [
  { id: 'u1',  name: 'Alice Johnson',   email: 'alice@example.com',   joinedDate: '2023-01-15' },
  { id: 'u2',  name: 'Bob Smith',       email: 'bob@example.com',     joinedDate: '2023-02-20' },
  { id: 'u3',  name: 'Carol White',     email: 'carol@example.com',   joinedDate: '2023-03-10' },
  { id: 'u4',  name: 'David Brown',     email: 'david@example.com',   joinedDate: '2023-04-05' },
  { id: 'u5',  name: 'Eva Martinez',    email: 'eva@example.com',     joinedDate: '2023-05-18' },
  { id: 'u6',  name: 'Frank Lee',       email: 'frank@example.com',   joinedDate: '2023-06-22' },
  { id: 'u7',  name: 'Grace Kim',       email: 'grace@example.com',   joinedDate: '2023-07-30' },
  { id: 'u8',  name: 'Henry Clark',     email: 'henry@example.com',   joinedDate: '2023-08-14' },
  { id: 'u9',  name: 'Isla Thompson',   email: 'isla@example.com',    joinedDate: '2023-09-03' },
  { id: 'u10', name: 'Jack Wilson',     email: 'jack@example.com',    joinedDate: '2023-10-27' },
];

const seedOrders: Order[] = [
  { orderId: 'ORD-001', petName: 'Dogs',  quantity: 2, date: '2024-01-10', status: 'fulfilled'  },
  { orderId: 'ORD-002', petName: 'Cats',  quantity: 1, date: '2024-01-15', status: 'pending'    },
  { orderId: 'ORD-003', petName: 'Fish',  quantity: 5, date: '2024-01-18', status: 'fulfilled'  },
  { orderId: 'ORD-004', petName: 'Mice',  quantity: 3, date: '2024-01-22', status: 'cancelled'  },
  { orderId: 'ORD-005', petName: 'Dogs',  quantity: 1, date: '2024-02-03', status: 'fulfilled'  },
  { orderId: 'ORD-006', petName: 'Cats',  quantity: 4, date: '2024-02-10', status: 'pending'    },
  { orderId: 'ORD-007', petName: 'Fish',  quantity: 2, date: '2024-02-14', status: 'fulfilled'  },
  { orderId: 'ORD-008', petName: 'Dogs',  quantity: 6, date: '2024-02-20', status: 'cancelled'  },
  { orderId: 'ORD-009', petName: 'Mice',  quantity: 1, date: '2024-03-01', status: 'pending'    },
  { orderId: 'ORD-010', petName: 'Cats',  quantity: 3, date: '2024-03-05', status: 'fulfilled'  },
];

@Injectable({ providedIn: 'root' })
export class AdminDataService {
  private _pets$ = new BehaviorSubject<Pet[]>(seedPets);
  readonly pets$: Observable<Pet[]> = this._pets$.asObservable();

  readonly users: ReadonlyArray<AdminUser> = [...seedUsers];
  readonly orders: ReadonlyArray<Order> = [...seedOrders];

  addPet(pet: Omit<Pet, 'id'>): void {
    const id = (typeof crypto !== 'undefined' && crypto.randomUUID)
      ? crypto.randomUUID()
      : Math.random().toString(36).slice(2) + Date.now().toString(36);
    this._pets$.next([...this._pets$.value, { ...pet, id }]);
  }

  updatePet(id: string, changes: Partial<Omit<Pet, 'id'>>): void {
    this._pets$.next(this._pets$.value.map(p => p.id === id ? { ...p, ...changes } : p));
  }

  deletePet(id: string): void {
    this._pets$.next(this._pets$.value.filter(p => p.id !== id));
  }
}

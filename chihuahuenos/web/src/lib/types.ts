export interface BusRoute {
  id: string;
  origin: string;
  destination: string;
  active: boolean;
}

export interface Trip {
  id: string;
  route: BusRoute;
  departureAt: string;
  price: number;
  totalSeats: number;
  availableSeats?: number;
}

export type SeatState = 'AVAILABLE' | 'TAKEN' | 'MINE' | 'SOLD';

export interface SeatView {
  number: number;
  state: SeatState;
  expiresAt: string | null;
}

export interface SeatMap {
  trip: Trip;
  seats: SeatView[];
}

export interface Customer {
  id: string;
  name: string;
  email: string;
  identityStatus: 'NONE' | 'PENDING' | 'VERIFIED' | 'REJECTED';
  identityOriginalName: string | null;
}

export interface Ticket {
  id: string;
  code: string;
  seatNumber: number;
  price: number;
  createdAt: string;
  trip: Trip;
}

import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import { decimalTransformer } from '../common/decimal.transformer';
import { Customer } from '../customers/customer.entity';
import { Trip } from './trip.entity';

@Entity('tickets')
@Unique(['tripId', 'seatNumber'])
export class Ticket {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  code: string;

  @Column()
  tripId: string;

  @ManyToOne(() => Trip, { onDelete: 'CASCADE', eager: true })
  @JoinColumn({ name: 'tripId' })
  trip: Trip;

  @Column({ type: 'int' })
  seatNumber: number;

  @Column()
  customerId: string;

  @ManyToOne(() => Customer, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'customerId' })
  customer: Customer;

  @Column({
    type: 'numeric',
    precision: 10,
    scale: 2,
    transformer: decimalTransformer,
  })
  price: number;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}

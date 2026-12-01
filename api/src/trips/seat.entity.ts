import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import { Trip } from './trip.entity';

export type SeatStatus = 'AVAILABLE' | 'HELD' | 'SOLD';

@Entity('seats')
@Unique(['tripId', 'number'])
export class Seat {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column()
  tripId: string;

  @ManyToOne(() => Trip, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'tripId' })
  trip: Trip;

  @Column({ type: 'int' })
  number: number;

  @Column({ type: 'varchar', length: 10, default: 'AVAILABLE' })
  status: SeatStatus;

  /** Identificador anónimo del navegador que apartó el asiento. */
  @Column({ type: 'varchar', nullable: true })
  heldBy: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  holdExpiresAt: Date | null;
}

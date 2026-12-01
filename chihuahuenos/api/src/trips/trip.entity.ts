import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { decimalTransformer } from '../common/decimal.transformer';
import { BusRoute } from '../routes/bus-route.entity';

@Entity('trips')
@Index(['routeId', 'departureAt'])
export class Trip {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  routeId: string;

  @ManyToOne(() => BusRoute, { onDelete: 'CASCADE', eager: true })
  @JoinColumn({ name: 'routeId' })
  route: BusRoute;

  @Column({ type: 'timestamptz' })
  departureAt: Date;

  @Column({
    type: 'numeric',
    precision: 10,
    scale: 2,
    transformer: decimalTransformer,
  })
  price: number;

  @Column({ type: 'int', default: 40 })
  totalSeats: number;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}

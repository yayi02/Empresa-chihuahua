import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';

export type IdentityStatus = 'NONE' | 'PENDING' | 'VERIFIED' | 'REJECTED';

@Entity('customers')
export class Customer {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column({ unique: true })
  email: string;

  /** Nombre del archivo guardado en disco (BONUS: verificación de identidad). */
  @Column({ type: 'varchar', nullable: true })
  identityFile: string | null;

  @Column({ type: 'varchar', nullable: true })
  identityOriginalName: string | null;

  @Column({ type: 'varchar', length: 10, default: 'NONE' })
  identityStatus: IdentityStatus;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}

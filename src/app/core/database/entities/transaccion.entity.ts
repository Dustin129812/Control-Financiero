import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
} from 'typeorm';

import type { TipoMovimiento } from '../../enums/app.enums';

import { Categoria } from './categoria.entity';
import { FlujoFijo } from './flujo-fijo.entity';

@Entity('transacciones')
export class Transaccion {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'integer' })
  monto!: number;

  @Column({ type: 'varchar', length: 15 })
  tipo!: TipoMovimiento;

  @Column({ type: 'text', nullable: true })
  nota!: string | null;

  @Column({ type: 'datetime' })
  fecha!: Date;

  @Column({ type: 'varchar', length: 7, nullable: true })
  periodo!: string | null;

  @ManyToOne(() => Categoria, categoria => categoria.transacciones, {
    nullable: false,
  })
  @JoinColumn({ name: 'categoriaId' })
  categoria!: Categoria;

  @ManyToOne(() => FlujoFijo, flujoFijo => flujoFijo.transacciones, {
    nullable: true,
  })
  @JoinColumn({ name: 'flujoFijoId' })
  flujoFijo!: FlujoFijo | null;
}

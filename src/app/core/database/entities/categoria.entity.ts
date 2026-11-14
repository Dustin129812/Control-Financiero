import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToMany,
} from 'typeorm';

import type { TipoMovimiento } from '../../enums/app.enums';

import { FlujoFijo } from './flujo-fijo.entity';
import { Transaccion } from './transaccion.entity';

@Entity('categorias')
export class Categoria {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 50 })
  nombre!: string;

  @Column({ type: 'varchar', length: 50 })
  icono!: string;

  @Column({ type: 'varchar', length: 20, default: 'primary' })
  color!: string;

  @Column({ type: 'varchar', length: 15, default: 'gasto' })
  tipo!: TipoMovimiento;

  @Column({ type: 'varchar', length: 50, nullable: true, unique: true })
  codigo!: string | null;

  @Column({ type: 'boolean', default: true })
  activa!: boolean;

  @OneToMany(() => FlujoFijo, flujo => flujo.categoria)
  flujosFijos!: FlujoFijo[];

  @OneToMany(() => Transaccion, transaccion => transaccion.categoria)
  transacciones!: Transaccion[];
}

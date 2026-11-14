import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  OneToMany,
} from 'typeorm';


import type { TipoMovimiento } from '../../enums/app.enums';

import { Categoria } from './categoria.entity';
import { Transaccion } from './transaccion.entity';

@Entity('flujos_fijos')
export class FlujoFijo {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 100 })
  descripcion!: string;

  @Column({ type: 'integer', nullable: true })
  montoEstimado!: number | null;

  @Column({ type: 'varchar', length: 15 })
  tipo!: TipoMovimiento;

  @Column({ type: 'int' })
  diaVencimiento!: number;

  @Column({ type: 'datetime' })
  fechaInicio!: Date;

  @Column({ type: 'datetime', nullable: true })
  fechaFin!: Date | null;

  @ManyToOne(() => Categoria, categoria => categoria.flujosFijos, {
    nullable: false,
  })
  @JoinColumn({ name: 'categoriaId' })
  categoria!: Categoria;

  @OneToMany(() => Transaccion, transaccion => transaccion.flujoFijo)
  transacciones!: Transaccion[];
}

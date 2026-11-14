import { Injectable, inject } from '@angular/core';
import type { Repository } from 'typeorm';

import { DatabaseService } from '../../../core/database/database.service';
import { Transaccion } from '../../../core/database/entities/transaccion.entity';
import { TIPO_MOVIMIENTO } from '../../../core/enums/app.enums';

@Injectable({
  providedIn: 'root',
})
export class ResumenService {
  private readonly databaseService = inject(DatabaseService);

  private get repository(): Repository<Transaccion> {
    return this.databaseService.getDataSource().getRepository(Transaccion);
  }

  async getBalance(): Promise<{
    ingresos: number;
    gastos: number;
    saldo: number;
  }> {
    const resultado = await this.repository
      .createQueryBuilder('transaccion')
      .select(
        `COALESCE(SUM(
          CASE
            WHEN transaccion.tipo = :ingreso
            THEN transaccion.monto
            ELSE 0
          END
        ), 0)`,
        'ingresos',
      )
      .addSelect(
        `COALESCE(SUM(
          CASE
            WHEN transaccion.tipo = :gasto
            THEN transaccion.monto
            ELSE 0
          END
        ), 0)`,
        'gastos',
      )
      .setParameters({
        ingreso: TIPO_MOVIMIENTO.INGRESO,
        gasto: TIPO_MOVIMIENTO.GASTO,
      })
      .getRawOne<{
        ingresos: number | string;
        gastos: number | string;
      }>();

    const ingresos = Number(resultado?.ingresos ?? 0);
    const gastos = Number(resultado?.gastos ?? 0);

    return {
      ingresos,
      gastos,
      saldo: ingresos - gastos,
    };
  }
  async getMonthlySummary(periodo: string): Promise<{
    ingresos: number;
    gastos: number;
    saldo: number;
  }> {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(periodo)) {
      throw new Error('El período debe tener el formato YYYY-MM.');
    }

    const [year, month] = periodo.split('-').map(Number);

    const inicioMes = `${periodo}-01`;

    const resultado = await this.repository
      .createQueryBuilder('transaccion')
      .select(
        `COALESCE(SUM(
        CASE
          WHEN transaccion.tipo = :ingreso
          THEN transaccion.monto
          ELSE 0
        END
      ), 0)`,
        'ingresos',
      )
      .addSelect(
        `COALESCE(SUM(
        CASE
          WHEN transaccion.tipo = :gasto
          THEN transaccion.monto
          ELSE 0
        END
      ), 0)`,
        'gastos',
      )
      .where('transaccion.fecha >= :inicioMes', { inicioMes })
      .andWhere('transaccion.fecha < :finMes', {
        finMes: new Date(year, month, 1).toISOString().slice(0, 10),
      })
      .setParameters({
        ingreso: TIPO_MOVIMIENTO.INGRESO,
        gasto: TIPO_MOVIMIENTO.GASTO,
      })
      .getRawOne<{
        ingresos: number | string;
        gastos: number | string;
      }>();

    const ingresos = Number(resultado?.ingresos ?? 0);
    const gastos = Number(resultado?.gastos ?? 0);

    return {
      ingresos,
      gastos,
      saldo: ingresos - gastos,
    };
  }

  async getExpensesByCategory(periodo: string): Promise<
    {
      categoriaId: string;
      categoria: string;
      color: string;
      icono: string;
      total: number;
    }[]
  > {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(periodo)) {
      throw new Error('El período debe tener el formato YYYY-MM.');
    }

    const [year, month] = periodo.split('-').map(Number);

    const inicioMes = `${periodo}-01`;
    const inicioMesSiguiente = `${year}-${String(month + 1).padStart(2, '0')}-01`;

    const fechaFin = month === 12 ? `${year + 1}-01-01` : inicioMesSiguiente;

    const resultado = await this.repository
      .createQueryBuilder('transaccion')
      .innerJoin('transaccion.categoria', 'categoria')
      .select('categoria.id', 'categoriaId')
      .addSelect('categoria.nombre', 'categoria')
      .addSelect('categoria.color', 'color')
      .addSelect('categoria.icono', 'icono')
      .addSelect('SUM(transaccion.monto)', 'total')
      .where('transaccion.tipo = :gasto', {
        gasto: TIPO_MOVIMIENTO.GASTO,
      })
      .andWhere('transaccion.fecha >= :inicioMes', {
        inicioMes,
      })
      .andWhere('transaccion.fecha < :fechaFin', {
        fechaFin,
      })
      .groupBy('categoria.id')
      .addGroupBy('categoria.nombre')
      .addGroupBy('categoria.color')
      .addGroupBy('categoria.icono')
      .orderBy('SUM(transaccion.monto)', 'DESC')
      .getRawMany<{
        categoriaId: string;
        categoria: string;
        color: string;
        icono: string;
        total: number | string;
      }>();

    return resultado.map((item) => ({
      ...item,
      total: Number(item.total),
    }));
  }
}

import { Injectable, inject } from '@angular/core';
import { Between, type Repository } from 'typeorm';

import { DatabaseService } from '../../../core/database/database.service';
import { Categoria } from '../../../core/database/entities/categoria.entity';
import { FlujoFijo } from '../../../core/database/entities/flujo-fijo.entity';
import { Transaccion } from '../../../core/database/entities/transaccion.entity';
import { TIPO_MOVIMIENTO } from '../../../core/enums/app.enums';
import type { TipoMovimiento } from '../../../core/enums/app.enums';

@Injectable({
  providedIn: 'root',
})
export class TransaccionService {
  private readonly databaseService = inject(DatabaseService);

  private get repository(): Repository<Transaccion> {
    return this.databaseService.getDataSource().getRepository(Transaccion);
  }

  private get categoriaRepository(): Repository<Categoria> {
    return this.databaseService.getDataSource().getRepository(Categoria);
  }

  private get flujoRepository(): Repository<FlujoFijo> {
    return this.databaseService.getDataSource().getRepository(FlujoFijo);
  }

  private validateTransaction(monto: number, fecha: Date, tipo?: TipoMovimiento): void {
    if (!Number.isInteger(monto) || monto <= 0) {
      throw new Error('El monto debe ser un entero mayor que cero.');
    }

    if (!(fecha instanceof Date) || Number.isNaN(fecha.getTime())) {
      throw new Error('La fecha de la transacción no es válida.');
    }

    if (tipo !== undefined && tipo !== TIPO_MOVIMIENTO.INGRESO && tipo !== TIPO_MOVIMIENTO.GASTO) {
      throw new Error('El tipo de movimiento no es válido.');
    }
  }

  async create(
    data: Pick<Transaccion, 'monto' | 'tipo' | 'fecha'> & Partial<Pick<Transaccion, 'nota'>>,
    categoriaId: string,
  ): Promise<Transaccion> {
    this.validateTransaction(data.monto, data.fecha, data.tipo);

    const categoria = await this.categoriaRepository.findOneBy({
      id: categoriaId,
      activa: true,
    });

    if (!categoria) {
      throw new Error('La categoría no existe o está inactiva.');
    }

    if (categoria.tipo !== data.tipo) {
      throw new Error('El tipo de movimiento no coincide con la categoría.');
    }

    const transaccion = this.repository.create({
      monto: data.monto,
      tipo: data.tipo,
      nota: data.nota?.trim() || null,
      fecha: data.fecha,
      periodo: null,
      categoria,
      flujoFijo: null,
    });

    return await this.repository.save(transaccion);
  }

  async registerFlowTransaction(
    flujoFijoId: string,
    data: {
      monto: number;
      fecha: Date;
      periodo: string;
      nota?: string | null;
    },
  ): Promise<Transaccion> {
    this.validateTransaction(data.monto, data.fecha);

    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(data.periodo)) {
      throw new Error('El período debe tener el formato YYYY-MM.');
    }

    const flujo = await this.flujoRepository.findOne({
      where: { id: flujoFijoId },
      relations: { categoria: true },
    });

    if (!flujo) {
      throw new Error('El flujo fijo no existe.');
    }

    // Verificar que el período coincida con la vigencia del flujo.
    const [year, month] = data.periodo.split('-').map(Number);

    const inicioPeriodo = new Date(year, month - 1, 1);
    const finPeriodo = new Date(year, month, 0, 23, 59, 59, 999);

    if (flujo.fechaInicio > finPeriodo || (flujo.fechaFin !== null && flujo.fechaFin < inicioPeriodo)) {
      throw new Error('El período seleccionado está fuera de la vigencia del flujo fijo.');
    }

    // Evitar dos transacciones para el mismo flujo y período.
    const existe = await this.repository.findOne({
      where: {
        flujoFijo: { id: flujoFijoId },
        periodo: data.periodo,
      },
    });

    if (existe) {
      throw new Error('Ya existe una transacción registrada para este flujo y período.');
    }

    const transaccion = this.repository.create({
      monto: data.monto,
      tipo: flujo.tipo,
      nota: data.nota?.trim() || null,
      fecha: data.fecha,
      periodo: data.periodo,
      categoria: flujo.categoria,
      flujoFijo: flujo,
    });

    return await this.repository.save(transaccion);
  }

  async findAll(filters?: {
    tipo?: TipoMovimiento;
    categoriaId?: string;
    flujoFijoId?: string;
    periodo?: string;
    fechaDesde?: Date;
    fechaHasta?: Date;
  }): Promise<Transaccion[]> {
    return await this.repository.find({
      where: {
        ...(filters?.tipo !== undefined && {
          tipo: filters.tipo,
        }),
        ...(filters?.categoriaId !== undefined && {
          categoria: { id: filters.categoriaId },
        }),
        ...(filters?.flujoFijoId !== undefined && {
          flujoFijo: { id: filters.flujoFijoId },
        }),
        ...(filters?.periodo !== undefined && {
          periodo: filters.periodo,
        }),
        ...(filters?.fechaDesde !== undefined &&
          filters?.fechaHasta !== undefined && {
            fecha: Between(filters.fechaDesde, filters.fechaHasta),
          }),
      },
      relations: {
        categoria: true,
        flujoFijo: true,
      },
      order: {
        fecha: 'DESC',
      },
    });
  }
  async findById(id: string): Promise<Transaccion | null> {
    return await this.repository.findOne({
      where: { id },
      relations: {
        categoria: true,
        flujoFijo: true,
      },
    });
  }

  async update(id: string, data: Partial<Pick<Transaccion, 'monto' | 'fecha' | 'nota'>>): Promise<Transaccion> {
    const transaccion = await this.findById(id);

    if (!transaccion) {
      throw new Error('La transacción no existe.');
    }

    if (Object.keys(data).length === 0) {
      throw new Error('No se proporcionaron datos para actualizar.');
    }

    this.validateTransaction(data.monto ?? transaccion.monto, data.fecha ?? transaccion.fecha, transaccion.tipo);

    if (data.monto !== undefined) {
      transaccion.monto = data.monto;
    }

    if (data.fecha !== undefined) {
      transaccion.fecha = data.fecha;
    }

    if (data.nota !== undefined) {
      transaccion.nota = data.nota?.trim() || null;
    }

    return await this.repository.save(transaccion);
  }

  async delete(id: string): Promise<void> {
    const transaccion = await this.findById(id);

    if (!transaccion) {
      throw new Error('La transacción no existe.');
    }

    await this.repository.remove(transaccion);
  }
}

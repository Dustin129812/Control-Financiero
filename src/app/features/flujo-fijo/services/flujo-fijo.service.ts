import { Injectable, inject } from '@angular/core';
import { IsNull, Not, type Repository } from 'typeorm';

import { DatabaseService } from '../../../core/database/database.service';
import { Categoria } from '../../../core/database/entities/categoria.entity';
import { FlujoFijo } from '../../../core/database/entities/flujo-fijo.entity';
import { TIPO_MOVIMIENTO } from '../../../core/enums/app.enums';
import type { TipoMovimiento } from '../../../core/enums/app.enums';

@Injectable({
  providedIn: 'root',
})
export class FlujoFijoService {
  private readonly databaseService = inject(DatabaseService);

  private get repository(): Repository<FlujoFijo> {
    return this.databaseService.getDataSource().getRepository(FlujoFijo);
  }

  private get categoriaRepository(): Repository<Categoria> {
    return this.databaseService.getDataSource().getRepository(Categoria);
  }

  async create(data: Partial<FlujoFijo>, categoriaId: string): Promise<FlujoFijo> {
    if (!data.descripcion?.trim()) {
      throw new Error('La descripción del flujo fijo es obligatoria.');
    }

    if (data.tipo !== TIPO_MOVIMIENTO.INGRESO && data.tipo !== TIPO_MOVIMIENTO.GASTO) {
      throw new Error('El tipo de movimiento no es válido.');
    }

    if (!Number.isInteger(data.diaVencimiento) || data.diaVencimiento! < 1 || data.diaVencimiento! > 31) {
      throw new Error('El día de vencimiento debe estar entre 1 y 31.');
    }

    if (
      data.montoEstimado !== undefined &&
      data.montoEstimado !== null &&
      (!Number.isInteger(data.montoEstimado) || data.montoEstimado < 0)
    ) {
      throw new Error('El monto estimado debe ser un entero positivo o cero.');
    }

    if (!(data.fechaInicio instanceof Date) || Number.isNaN(data.fechaInicio.getTime())) {
      throw new Error('La fecha de inicio no es válida.');
    }

    if (
      data.fechaFin !== undefined &&
      data.fechaFin !== null &&
      (!(data.fechaFin instanceof Date) || Number.isNaN(data.fechaFin.getTime()) || data.fechaFin < data.fechaInicio)
    ) {
      throw new Error('La fecha de finalización no es válida.');
    }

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

    const flujo = this.repository.create({
      descripcion: data.descripcion.trim(),
      montoEstimado: data.montoEstimado ?? null,
      tipo: data.tipo,
      diaVencimiento: data.diaVencimiento,
      fechaInicio: data.fechaInicio,
      fechaFin: data.fechaFin ?? null,
      categoria,
    });

    return await this.repository.save(flujo);
  }

  async findAll(tipo?: TipoMovimiento, categoriaId?: string, finalizado?: boolean): Promise<FlujoFijo[]> {
    return await this.repository.find({
      where: {
        ...(tipo !== undefined && { tipo }),
        ...(categoriaId !== undefined && {
          categoria: { id: categoriaId },
        }),
        ...(finalizado === true && { fechaFin: Not(IsNull()) }),
        ...(finalizado === false && { fechaFin: IsNull() }),
      },
      relations: {
        categoria: true,
      },
      order: {
        descripcion: 'ASC',
      },
    });
  }

  async findById(id: string): Promise<FlujoFijo | null> {
    return await this.repository.findOne({
      where: { id },
      relations: {
        categoria: true,
      },
    });
  }

  async update(id: string, data: Partial<FlujoFijo>, categoriaId?: string): Promise<FlujoFijo> {
    const flujo = await this.findById(id);

    if (!flujo) {
      throw new Error(`No existe el flujo fijo con ID ${id}.`);
    }

    if (data.descripcion !== undefined) {
      if (!data.descripcion.trim()) {
        throw new Error('La descripción del flujo fijo es obligatoria.');
      }

      flujo.descripcion = data.descripcion.trim();
    }

    if (data.montoEstimado !== undefined) {
      if (data.montoEstimado !== null && (!Number.isInteger(data.montoEstimado) || data.montoEstimado < 0)) {
        throw new Error('El monto estimado debe ser un entero positivo o cero.');
      }

      flujo.montoEstimado = data.montoEstimado;
    }

    if (data.diaVencimiento !== undefined) {
      if (!Number.isInteger(data.diaVencimiento) || data.diaVencimiento < 1 || data.diaVencimiento > 31) {
        throw new Error('El día de vencimiento debe estar entre 1 y 31.');
      }

      flujo.diaVencimiento = data.diaVencimiento;
    }

    if (data.fechaInicio !== undefined) {
      if (!(data.fechaInicio instanceof Date) || Number.isNaN(data.fechaInicio.getTime())) {
        throw new Error('La fecha de inicio no es válida.');
      }

      flujo.fechaInicio = data.fechaInicio;
    }

    if (categoriaId !== undefined) {
      const categoria = await this.categoriaRepository.findOneBy({
        id: categoriaId,
        activa: true,
      });

      if (!categoria) {
        throw new Error('La categoría no existe o está inactiva.');
      }

      if (categoria.tipo !== flujo.tipo) {
        throw new Error('El tipo de movimiento no coincide con la categoría.');
      }

      flujo.categoria = categoria;
    }

    return await this.repository.save(flujo);
  }

  async finish(id: string, fechaFin: Date = new Date()): Promise<FlujoFijo> {
    const flujo = await this.findById(id);

    if (!flujo) {
      throw new Error(`No existe el flujo fijo con ID ${id}.`);
    }

    if (flujo.fechaFin !== null) {
      throw new Error('El flujo fijo ya se encuentra finalizado.');
    }

    if (!(fechaFin instanceof Date) || Number.isNaN(fechaFin.getTime())) {
      throw new Error('La fecha de finalización no es válida.');
    }

    if (fechaFin < flujo.fechaInicio) {
      throw new Error('La fecha de finalización no puede ser anterior a la fecha de inicio.');
    }

    flujo.fechaFin = fechaFin;

    return await this.repository.save(flujo);
  }
}

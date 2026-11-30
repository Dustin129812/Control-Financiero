import { Injectable, inject } from '@angular/core';
import type { Repository } from 'typeorm';

import { DatabaseService } from '../../../core/database/database.service';
import { Categoria } from '../../../core/database/entities/categoria.entity';

@Injectable({
  providedIn: 'root',
})
export class CategoriaService {
  private readonly databaseService = inject(DatabaseService);

  private get repository(): Repository<Categoria> {
    return this.databaseService.getDataSource().getRepository(Categoria);
  }

  async create(data: Partial<Categoria>): Promise<Categoria> {
    if (!data.nombre?.trim()) {
      throw new Error('El nombre de la categoría es obligatorio.');
    }

    if (!data.tipo) {
      throw new Error('El tipo de categoría es obligatorio.');
    }

    const existe = await this.repository.findOneBy({
      nombre: data.nombre.trim(),
      tipo: data.tipo,
      activa: true,
    });

    if (existe) {
      throw new Error('Ya existe una categoría activa con ese nombre.');
    }

    const categoria = this.repository.create({
      ...data,
      nombre: data.nombre.trim(),
      icono: data.icono ?? 'pricetag-outline',
      color: data.color ?? 'primary',
      codigo: data.codigo ?? null,
      activa: data.activa ?? true,
    });

    return await this.repository.save(categoria);
  }

  async findAll(tipo?: 'ingreso' | 'gasto', activa?: boolean): Promise<Categoria[]> {
    return await this.repository.find({
      where: {
        ...(tipo !== undefined && { tipo }),
        ...(activa !== undefined && { activa }),
      },
      order: {
        nombre: 'ASC',
      },
    });
  }

  async findById(id: string): Promise<Categoria | null> {
    return await this.repository.findOneBy({ id });
  }

  async update(id: string, data: Partial<Categoria>): Promise<Categoria> {
    const categoria = await this.findById(id);

    if (!categoria) {
      throw new Error(`No existe la categoría con ID ${id}`);
    }

    if (data.nombre !== undefined) {
      const nombre = data.nombre.trim();

      if (!nombre) {
        throw new Error('El nombre de la categoría es obligatorio.');
      }

      const categorias = await this.repository.find({
        where: {
          tipo: categoria.tipo,
          activa: true,
        },
      });

      const existe = categorias.some(
        (item) => item.id !== id && item.nombre.trim().toLowerCase() === nombre.toLowerCase(),
      );

      if (existe) {
        throw new Error('Ya existe una categoría activa con ese nombre.');
      }

      categoria.nombre = nombre;
    }

    if (data.icono !== undefined) {
      categoria.icono = data.icono;
    }

    if (data.color !== undefined) {
      categoria.color = data.color;
    }

    return await this.repository.save(categoria);
  }

  async deactivate(id: string): Promise<void> {
    const categoria = await this.findById(id);

    if (!categoria) {
      throw new Error(`No existe la categoría con ID ${id}`);
    }
    if (!categoria.activa) {
      return;
    }

    categoria.activa = false;

    await this.repository.save(categoria);
  }

  async activate(id: string): Promise<void> {
    const categoria = await this.findById(id);

    if (!categoria) {
      throw new Error(`No existe la categoría con ID ${id}`);
    }

    categoria.activa = true;

    await this.repository.save(categoria);
  }
}

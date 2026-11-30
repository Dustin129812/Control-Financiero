
import { Injectable } from '@angular/core';
import type { DataSource } from 'typeorm';

import { databaseConfig, sqliteConnection } from './database.config';
import { Categoria } from './entities/categoria.entity';
import { FlujoFijo } from './entities/flujo-fijo.entity';
import { Transaccion } from './entities/transaccion.entity';
import { seedCategorias } from './seeders/categoria.seeder';

@Injectable({
  providedIn: 'root',
})
export class DatabaseService {
  private dataSource: DataSource = databaseConfig;
  private initializationPromise?: Promise<void>;

  initialize(): Promise<void> {
    if (this.dataSource.isInitialized) {
      return Promise.resolve();
    }

    if (!this.initializationPromise) {
      this.initializationPromise = this.initializeDatabase();
    }

    return this.initializationPromise;
  }

  private async initializeDatabase(): Promise<void> {
    try {
      await sqliteConnection.checkConnectionsConsistency();

      await this.dataSource.initialize();

      console.log('Base de datos inicializada correctamente.');

      await seedCategorias(this.dataSource);
    } catch (error) {
      console.error('Error al inicializar la base de datos:', error);

      this.initializationPromise = undefined;

      throw error;
    }
  }

  async resetDatabase(): Promise<void> {
    if (!this.dataSource.isInitialized) {
      throw new Error('La base de datos no está inicializada.');
    }

    try {
      await this.dataSource.transaction(async (manager) => {
        await manager.getRepository(Transaccion).clear();

        await manager.getRepository(FlujoFijo).clear();

        await manager.getRepository(Categoria).clear();
      });

      await seedCategorias(this.dataSource);

      console.log('Base de datos restablecida correctamente.');
    } catch (error) {
      console.error('Error al restablecer la base de datos:', error);

      throw error;
    }
  }

  getDataSource(): DataSource {
    if (!this.dataSource.isInitialized) {
      throw new Error('La base de datos todavía no está inicializada.');
    }

    return this.dataSource;
  }
}

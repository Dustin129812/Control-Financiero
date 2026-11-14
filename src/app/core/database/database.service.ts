import { Injectable } from '@angular/core';
import type { DataSource } from 'typeorm';

import { databaseConfig, sqliteConnection } from './database.config';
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

  getDataSource(): DataSource {
    if (!this.dataSource.isInitialized) {
      throw new Error('La base de datos todavía no está inicializada.');
    }

    return this.dataSource;
  }
}

import {
  CapacitorSQLite,
  SQLiteConnection,
} from '@capacitor-community/sqlite';
import { DataSource } from 'typeorm';

import { Categoria } from './entities/categoria.entity';
import { FlujoFijo } from './entities/flujo-fijo.entity';
import { Transaccion } from './entities/transaccion.entity';

export const sqliteConnection = new SQLiteConnection(CapacitorSQLite);

export const databaseConfig = new DataSource({
  type: 'capacitor',
  driver: sqliteConnection,
  database: 'control_financiero',
  mode: 'no-encryption',
  entities: [Categoria, FlujoFijo, Transaccion],
  synchronize: true,
  migrationsRun: false,
  logging: true,
});

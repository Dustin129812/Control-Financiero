import { Component, inject } from '@angular/core';
import type { OnInit } from '@angular/core';
import { IonApp, IonRouterOutlet } from '@ionic/angular';

import { DatabaseService } from './core/database/database.service';
import { CategoriaService } from './features/categorias/services/categoria.service';
import { FlujoFijoService } from './features/flujo-fijo/services/flujo-fijo.service';
import { ResumenService } from './features/resumen/services/resumen.service';
import { TransaccionService } from './features/transacciones/services/transaccion.service';

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  imports: [IonApp, IonRouterOutlet],
})
export class AppComponent implements OnInit {
  private databaseService = inject(DatabaseService);
  private flujoFijoService = inject(FlujoFijoService);
  private transaccionService = inject(TransaccionService);
  private categoriaService = inject(CategoriaService);
  private resumenService = inject(ResumenService);

  async ngOnInit(): Promise<void> {
    try {
      await this.databaseService.initialize();
    } catch (error) {
      console.error('No se pudo iniciar la aplicación con SQLite:', error);
    }
  }
}

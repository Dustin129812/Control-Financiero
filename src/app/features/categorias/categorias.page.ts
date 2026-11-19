import { Component, inject, signal } from '@angular/core';
import {
  IonBadge,
  IonButton,
  IonContent,
  IonHeader,
  IonItem,
  IonLabel,
  IonList,
  IonSpinner,
  IonText,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';

import type { Categoria } from '../../core/database/entities/categoria.entity';

import { CategoriaService } from './services/categoria.service';

@Component({
  selector: 'app-categorias',
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-title>Categorías</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <h2>Administrar categorías</h2>

      @if (cargando()) {
        <ion-spinner name="crescent"></ion-spinner>
      } @else if (error()) {
        <ion-text color="danger">
          <p>{{ error() }}</p>
        </ion-text>
      } @else if (categorias().length === 0) {
        <p>No hay categorías registradas.</p>
      } @else {
        <ion-list>
          @for (categoria of categorias(); track categoria.id) {
            <ion-item>
              <ion-label>
                <h2>{{ categoria.nombre }}</h2>
                <p>
                  {{ categoria.tipo === 'ingreso' ? 'Ingreso' : 'Gasto' }}
                </p>

                <ion-badge [color]="categoria.activa ? 'success' : 'medium'">
                  {{ categoria.activa ? 'Activa' : 'Inactiva' }}
                </ion-badge>
              </ion-label>

              <ion-button
                slot="end"
                fill="clear"
                [color]="categoria.activa ? 'danger' : 'success'"
                (click)="cambiarEstado(categoria)"
              >
                {{ categoria.activa ? 'Desactivar' : 'Activar' }}
              </ion-button>
            </ion-item>
          }
        </ion-list>
      }
    </ion-content>
  `,
  imports: [
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonList,
    IonItem,
    IonLabel,
    IonBadge,
    IonButton,
    IonSpinner,
    IonText,
  ],
})
export class CategoriasPage {
  private readonly categoriaService = inject(CategoriaService);

  readonly categorias = signal<Categoria[]>([]);
  readonly cargando = signal(false);
  readonly error = signal<string | null>(null);

  constructor() {
    void this.cargarCategorias();
  }

  async cargarCategorias(): Promise<void> {
    this.cargando.set(true);
    this.error.set(null);

    try {
      this.categorias.set(await this.categoriaService.findAll());
    } catch (error) {
      console.error('Error cargando categorías:', error);

      this.error.set('No se pudieron cargar las categorías.');
    } finally {
      this.cargando.set(false);
    }
  }

  async cambiarEstado(categoria: Categoria): Promise<void> {
    try {
      if (categoria.activa) {
        await this.categoriaService.deactivate(categoria.id);
      } else {
        await this.categoriaService.activate(categoria.id);
      }

      await this.cargarCategorias();
    } catch (error) {
      console.error('Error cambiando estado de categoría:', error);

      this.error.set('No se pudo actualizar la categoría.');
    }
  }
}

import { Component, inject, signal } from '@angular/core';
import {
  IonBadge,
  IonButton,
  IonContent,
  IonHeader,
  IonItem,
  IonLabel,
  IonList,
  IonModal,
  IonSpinner,
  IonText,
  IonTitle,
  IonToolbar,
  IonButtons,
} from '@ionic/angular';

import type { Categoria } from '../../core/database/entities/categoria.entity';

import { CategoriaFormComponent } from './components/categoria-form/categoria-form.component';
import type { DatosCategoria } from './components/categoria-form/categoria-form.component';
import { CategoriaService } from './services/categoria.service';

@Component({
  selector: 'app-categorias',
  templateUrl: 'categoria.page.html',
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
    IonModal,
    CategoriaFormComponent,
    IonButtons,
  ],
})
export class CategoriasPage {
  private readonly categoriaService = inject(CategoriaService);

  readonly categorias = signal<Categoria[]>([]);
  readonly cargando = signal(false);
  readonly error = signal<string | null>(null);

  readonly formularioAbierto = signal(false);
  readonly guardando = signal(false);
  readonly categoriaSeleccionada = signal<Categoria | null>(null);
  readonly modoEdicion = signal(false);
  readonly errorFormulario = signal<string | null>(null);

  ionViewWillEnter(): void {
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

  abrirFormulario(): void {
    this.categoriaSeleccionada.set(null);
    this.modoEdicion.set(false);
    this.formularioAbierto.set(true);
    this.errorFormulario.set(null);
  }

  editarCategoria(categoria: Categoria): void {
    this.categoriaSeleccionada.set(categoria);
    this.modoEdicion.set(true);
    this.formularioAbierto.set(true);
    this.errorFormulario.set(null);
  }

  cerrarFormulario(): void {
    this.formularioAbierto.set(false);
    this.categoriaSeleccionada.set(null);
    this.modoEdicion.set(false);
  }

  async crearCategoria(datos: DatosCategoria): Promise<void> {
    if (this.guardando()) return;

    this.guardando.set(true);
    this.errorFormulario.set(null);

    try {
      const categoria = this.categoriaSeleccionada();

      if (this.modoEdicion() && categoria) {
        await this.categoriaService.update(categoria.id, datos);
      } else {
        await this.categoriaService.create(datos);
      }

      this.cerrarFormulario();
      await this.cargarCategorias();
    } catch (error) {
      console.error('Error guardando categoría:', error);

      this.errorFormulario.set(error instanceof Error ? error.message : 'No se pudo guardar la categoría.');
    } finally {
      this.guardando.set(false);
    }
  }
}

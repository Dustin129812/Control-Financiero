import { Component, effect, EventEmitter, inject, input, Output, signal } from '@angular/core';
import { IonButton, IonLabel } from '@ionic/angular';

import type { Categoria } from '../../../../core/database/entities/categoria.entity';
import type { FlujoFijo } from '../../../../core/database/entities/flujo-fijo.entity';
import { TIPO_MOVIMIENTO } from '../../../../core/enums/app.enums';
import type { TipoMovimiento } from '../../../../core/enums/app.enums';
import { CategoriaService } from '../../../categorias/services/categoria.service';
import { FlujoFijoService } from '../../services/flujo-fijo.service';

@Component({
  selector: 'app-flujo-form',
  templateUrl: './flujo-form.component.html',
  styleUrl: './flujo-form.component.scss',
  imports: [IonButton, IonLabel],
})
export class FlujoFormComponent {
  private readonly flujoService = inject(FlujoFijoService);
  private readonly categoriaService = inject(CategoriaService);

  readonly abierto = input(false);
  readonly flujo = input<FlujoFijo | null>(null);

  @Output() guardado = new EventEmitter<void>();
  @Output() cancelado = new EventEmitter<void>();

  readonly guardando = signal(false);

  readonly categoriasDisponibles = signal<Categoria[]>([]);
  readonly errorFormulario = signal<string | null>(null);

  readonly descripcionNueva = signal('');
  readonly tipoNuevo = signal<TipoMovimiento>(TIPO_MOVIMIENTO.GASTO);
  readonly categoriaNueva = signal('');
  readonly montoNuevo = signal('');
  readonly diaVencimientoNuevo = signal('1');
  readonly fechaInicioNueva = signal(this.obtenerFechaActual());

  constructor() {
    effect(() => {
      const abierto = this.abierto();
      const flujo = this.flujo();

      if (!abierto) return;

      void this.inicializarFormulario(flujo);
    });
  }

  private async inicializarFormulario(flujo: FlujoFijo | null): Promise<void> {
    this.restablecerFormulario();

    if (flujo) {
      this.descripcionNueva.set(flujo.descripcion);
      this.tipoNuevo.set(flujo.tipo);
      this.categoriaNueva.set(flujo.categoria.id);
      this.montoNuevo.set(flujo.montoEstimado === null ? '' : (flujo.montoEstimado / 100).toFixed(2));
      this.diaVencimientoNuevo.set(String(flujo.diaVencimiento));
      this.fechaInicioNueva.set(this.convertirFechaInput(flujo.fechaInicio));
    }

    await this.cargarCategoriasDisponibles();
  }
  private restablecerFormulario(): void {
    this.descripcionNueva.set('');
    this.tipoNuevo.set(TIPO_MOVIMIENTO.GASTO);
    this.categoriaNueva.set('');
    this.montoNuevo.set('');
    this.diaVencimientoNuevo.set('1');
    this.fechaInicioNueva.set(this.obtenerFechaActual());

    this.categoriasDisponibles.set([]);
    this.errorFormulario.set(null);
  }

  private obtenerFechaActual(): string {
    const fecha = new Date();

    const year = fecha.getFullYear();
    const month = String(fecha.getMonth() + 1).padStart(2, '0');
    const day = String(fecha.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  private convertirFechaInput(fecha: Date): string {
    const valor = new Date(fecha);

    const year = valor.getFullYear();
    const month = String(valor.getMonth() + 1).padStart(2, '0');
    const day = String(valor.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  async cambiarTipoNuevo(event: Event): Promise<void> {
    const select = event.target as HTMLSelectElement;
    const tipo = select.value as TipoMovimiento;

    this.tipoNuevo.set(tipo);
    this.categoriaNueva.set('');
    this.errorFormulario.set(null);

    await this.cargarCategoriasDisponibles();
  }

  private async cargarCategoriasDisponibles(): Promise<void> {
    try {
      const categorias = await this.categoriaService.findAll(this.tipoNuevo(), true);

      this.categoriasDisponibles.set(categorias);
    } catch (error) {
      console.error('Error cargando categorías:', error);
      this.errorFormulario.set('No se pudieron cargar las categorías.');
    }
  }

  async guardarFlujo(event: Event): Promise<void> {
    event.preventDefault();

    if (this.guardando()) return;

    this.errorFormulario.set(null);

    const descripcion = this.descripcionNueva().trim();
    const categoriaId = this.categoriaNueva();
    const montoTexto = this.montoNuevo().trim().replace(',', '.');
    const diaVencimiento = Number(this.diaVencimientoNuevo());

    if (!descripcion) {
      this.errorFormulario.set('Ingresa una descripción.');
      return;
    }

    if (!categoriaId) {
      this.errorFormulario.set('Selecciona una categoría.');
      return;
    }

    if (!Number.isInteger(diaVencimiento) || diaVencimiento < 1 || diaVencimiento > 31) {
      this.errorFormulario.set('El día de vencimiento debe estar entre 1 y 31.');
      return;
    }

    let montoEstimado: number | null = null;

    if (montoTexto !== '') {
      if (!/^\d+(\.\d{1,2})?$/.test(montoTexto)) {
        this.errorFormulario.set('Ingresa un monto válido con máximo dos decimales.');
        return;
      }

      montoEstimado = Math.round(Number(montoTexto) * 100);

      if (!Number.isSafeInteger(montoEstimado)) {
        this.errorFormulario.set('El monto ingresado es demasiado grande.');
        return;
      }
    }

    const fechaInicio = new Date(`${this.fechaInicioNueva()}T12:00:00`);

    if (Number.isNaN(fechaInicio.getTime())) {
      this.errorFormulario.set('Selecciona una fecha de inicio válida.');
      return;
    }

    this.guardando.set(true);

    try {
      const flujo = this.flujo();

      if (flujo) {
        await this.flujoService.update(
          flujo.id,
          {
            descripcion,
            montoEstimado,
            diaVencimiento,
            fechaInicio,
          },
          categoriaId,
        );
      } else {
        await this.flujoService.create(
          {
            descripcion,
            tipo: this.tipoNuevo(),
            montoEstimado,
            diaVencimiento,
            fechaInicio,
            fechaFin: null,
          },
          categoriaId,
        );
      }

      this.guardado.emit();
    } catch (error) {
      console.error('Error guardando flujo fijo:', error);

      this.errorFormulario.set(error instanceof Error ? error.message : 'No se pudo guardar el flujo fijo.');
    } finally {
      this.guardando.set(false);
    }
  }

  cerrar(): void {
    this.cancelado.emit();
  }
}

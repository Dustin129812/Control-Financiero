import type { OnInit } from '@angular/core';
import { Component, inject, signal } from '@angular/core';
import {
  IonCard,
  IonCardContent,
  IonContent,
  IonHeader,
  IonIcon,
  IonLabel,
  IonSpinner,
  IonTitle,
  IonToolbar,
  IonSelect,
  IonSelectOption,
  IonButton,
  IonButtons,
  IonModal,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { walletOutline, trendingUpOutline, trendingDownOutline, receiptOutline } from 'ionicons/icons';

import type { Categoria } from '../../core/database/entities/categoria.entity';
import type { Transaccion } from '../../core/database/entities/transaccion.entity';
import type { TipoMovimiento } from '../../core/enums/app.enums';
import { TIPO_MOVIMIENTO } from '../../core/enums/app.enums';
import { CategoriaService } from '../categorias/services/categoria.service';

import { TransaccionService } from './services/transaccion.service';

@Component({
  selector: 'app-transacciones',
  templateUrl: './transacciones.page.html',
  styleUrl: './transacciones.page.scss',
  imports: [
    IonModal,
    IonButtons,
    IonButton,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonCard,
    IonCardContent,
    IonLabel,
    IonIcon,
    IonSpinner,
    IonSelect,
    IonSelectOption,
  ],
})
export class TransaccionesPage implements OnInit {
  private transaccionService = inject(TransaccionService);
  private categoriaService = inject(CategoriaService);

  readonly formularioAbierto = signal(false);
  readonly guardando = signal(false);

  readonly categoriasDisponibles = signal<Categoria[]>([]);

  readonly tipoNuevo = signal<TipoMovimiento>(TIPO_MOVIMIENTO.GASTO);
  readonly montoNuevo = signal('');
  readonly categoriaNueva = signal('');
  readonly fechaNueva = signal(this.obtenerFechaActual());
  readonly notaNueva = signal('');

  readonly errorFormulario = signal<string | null>(null);
  readonly transacciones = signal<Transaccion[]>([]);
  readonly cargando = signal(false);
  readonly error = signal<string | null>(null);

  readonly ingresos = signal(0);
  readonly gastos = signal(0);

  readonly tipoFiltro = signal<'todos' | TipoMovimiento>('todos');
  readonly periodoFiltro = signal('');

  constructor() {
    addIcons({
      walletOutline,
      trendingUpOutline,
      trendingDownOutline,
      receiptOutline,
    });
  }

  async ngOnInit(): Promise<void> {
    await this.cargarTransacciones();
  }

  async cargarTransacciones(): Promise<void> {
    this.cargando.set(true);
    this.error.set(null);

    try {
      const tipo = this.tipoFiltro();
      const periodo = this.periodoFiltro();

      let fechaDesde: Date | undefined;
      let fechaHasta: Date | undefined;

      if (periodo) {
        const [year, month] = periodo.split('-').map(Number);

        fechaDesde = new Date(year, month - 1, 1, 0, 0, 0, 0);
        fechaHasta = new Date(year, month, 0, 23, 59, 59, 999);
      }

      const resultado = await this.transaccionService.findAll({
        ...(tipo !== 'todos' && { tipo }),
        ...(fechaDesde &&
          fechaHasta && {
            fechaDesde,
            fechaHasta,
          }),
      });

      this.transacciones.set(resultado);

      this.ingresos.set(
        resultado
          .filter((item) => item.tipo === TIPO_MOVIMIENTO.INGRESO)
          .reduce((total, item) => total + item.monto, 0),
      );

      this.gastos.set(
        resultado.filter((item) => item.tipo === TIPO_MOVIMIENTO.GASTO).reduce((total, item) => total + item.monto, 0),
      );
    } catch (error) {
      console.error('Error cargando movimientos:', error);
      this.error.set('No se pudieron cargar los movimientos.');
    } finally {
      this.cargando.set(false);
    }
  }

  cambiarTipo(event: CustomEvent): void {
    const tipo = event.detail.value as 'todos' | TipoMovimiento;

    this.tipoFiltro.set(tipo);
    void this.cargarTransacciones();
  }

  cambiarPeriodo(event: Event): void {
    const input = event.target as HTMLInputElement;

    this.periodoFiltro.set(input.value);
    void this.cargarTransacciones();
  }

  formatearDinero(centavos: number): string {
    return new Intl.NumberFormat('es-EC', {
      style: 'currency',
      currency: 'USD',
    }).format(centavos / 100);
  }

  formatearFecha(fecha: Date): string {
    return new Intl.DateTimeFormat('es-EC', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(new Date(fecha));
  }

  obtenerColor(tipo: TipoMovimiento): string {
    return tipo === TIPO_MOVIMIENTO.INGRESO ? 'success' : 'danger';
  }

  obtenerSigno(tipo: TipoMovimiento): string {
    return tipo === TIPO_MOVIMIENTO.INGRESO ? '+' : '-';
  }

  private obtenerFechaActual(): string {
    const fecha = new Date();
    const year = fecha.getFullYear();
    const month = String(fecha.getMonth() + 1).padStart(2, '0');
    const day = String(fecha.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  async abrirFormulario(): Promise<void> {
    this.tipoNuevo.set(TIPO_MOVIMIENTO.GASTO);
    this.montoNuevo.set('');
    this.fechaNueva.set(this.obtenerFechaActual());
    this.notaNueva.set('');
    this.categoriaNueva.set('');
    this.errorFormulario.set(null);

    await this.cargarCategoriasDisponibles();

    this.formularioAbierto.set(true);
  }

  cerrarFormulario(): void {
    this.formularioAbierto.set(false);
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

  async guardarTransaccion(event: Event): Promise<void> {
    event.preventDefault();

    if (this.guardando()) return;

    this.errorFormulario.set(null);

    const montoTexto = this.montoNuevo().trim().replace(',', '.');

    if (!/^\d+(\.\d{1,2})?$/.test(montoTexto)) {
      this.errorFormulario.set('Ingresa un monto válido con máximo dos decimales.');
      return;
    }

    const monto = Math.round(Number(montoTexto) * 100);

    if (!Number.isSafeInteger(monto) || monto <= 0) {
      this.errorFormulario.set('El monto debe ser mayor que cero.');
      return;
    }

    const categoriaId = this.categoriaNueva();

    if (!categoriaId) {
      this.errorFormulario.set('Selecciona una categoría.');
      return;
    }

    const fecha = new Date(`${this.fechaNueva()}T12:00:00`);

    if (Number.isNaN(fecha.getTime())) {
      this.errorFormulario.set('Selecciona una fecha válida.');
      return;
    }

    this.guardando.set(true);

    try {
      await this.transaccionService.create(
        {
          monto,
          tipo: this.tipoNuevo(),
          fecha,
          nota: this.notaNueva(),
        },
        categoriaId,
      );

      this.cerrarFormulario();
      await this.cargarTransacciones();
    } catch (error) {
      console.error('Error guardando movimiento:', error);

      this.errorFormulario.set(error instanceof Error ? error.message : 'No se pudo registrar el movimiento.');
    } finally {
      this.guardando.set(false);
    }
  }
}

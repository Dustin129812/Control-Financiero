import { DatePipe, TitleCasePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import {
  IonCol,
  IonCard,
  IonCardContent,
  IonGrid,
  IonRow,
  IonContent,
  IonTitle,
  IonToolbar,
  IonHeader,
  IonBadge,
  IonButton,
  IonButtons,
  IonModal,
} from '@ionic/angular';

import type { EstadoVencimiento, VencimientoFlujo } from '../flujo-fijo/services/vencimiento-flujo.service';
import { VencimientoFlujoService } from '../flujo-fijo/services/vencimiento-flujo.service';
import { TransaccionService } from '../transacciones/services/transaccion.service';

import { VencimientoPagoFormComponent } from './components/vencimiento-pago-form/vencimiento-pago-form.component';
import type { DatosPagoVencimiento } from './components/vencimiento-pago-form/vencimiento-pago-form.component';

@Component({
  selector: 'app-vencimientos',
  templateUrl: './vencimientos.page.html',
  styleUrls: ['./vencimientos.page.scss'],
  imports: [
    IonModal,
    IonButtons,
    IonButton,
    IonBadge,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonRow,
    IonGrid,
    IonCardContent,
    IonCard,
    IonCol,
    DatePipe,
    TitleCasePipe,
    VencimientoPagoFormComponent,
  ],
})
export class VencimientosPage {
  private readonly vencimientoService = inject(VencimientoFlujoService);

  readonly periodo = signal(this.obtenerPeriodoActual());

  readonly vencimientos = signal<VencimientoFlujo[]>([]);

  readonly cargando = signal(false);
  readonly error = signal<string | null>(null);

  readonly pendientes = computed(() => this.vencimientos().filter((item) => item.estado === 'pendiente').length);

  readonly atrasados = computed(() => this.vencimientos().filter((item) => item.estado === 'atrasado').length);

  readonly pagados = computed(() => this.vencimientos().filter((item) => item.estado === 'pagado').length);

  private readonly transaccionService = inject(TransaccionService);

  readonly formularioAbierto = signal(false);
  readonly vencimientoSeleccionado = signal<VencimientoFlujo | null>(null);
  readonly guardando = signal(false);

  readonly filtroEstado = signal<EstadoVencimiento | 'todos'>('todos');

  readonly vencimientosFiltrados = computed(() => {
    const filtro = this.filtroEstado();
    const items = this.vencimientos();

    if (filtro === 'todos') {
      return items;
    }

    return items.filter((item) => item.estado === filtro);
  });

  ionViewWillEnter(): void {
    void this.cargarVencimientos();
  }

  async cargarVencimientos(): Promise<void> {
    this.cargando.set(true);
    this.error.set(null);

    try {
      const resultado = await this.vencimientoService.obtenerVencimientos(this.periodo());

      this.vencimientos.set(resultado);
    } catch (error) {
      console.error('Error cargando vencimientos:', error);
      this.error.set('No se pudieron cargar los vencimientos.');
    } finally {
      this.cargando.set(false);
    }
  }

  async cambiarPeriodo(event: CustomEvent): Promise<void> {
    const nuevoPeriodo = event.detail.value as string;

    if (!nuevoPeriodo || nuevoPeriodo === this.periodo()) {
      return;
    }

    this.periodo.set(nuevoPeriodo);
    await this.cargarVencimientos();
  }

  private obtenerPeriodoActual(): string {
    const fecha = new Date();

    return `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, '0')}`;
  }

  cambiarPeriodoDesdeInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const nuevoPeriodo = input.value;

    if (!nuevoPeriodo || nuevoPeriodo === this.periodo()) {
      return;
    }

    this.periodo.set(nuevoPeriodo);
    void this.cargarVencimientos();
  }

  obtenerColorEstado(estado: EstadoVencimiento): string {
    const colores: Record<EstadoVencimiento, string> = {
      pendiente: 'warning',
      atrasado: 'danger',
      pagado: 'success',
    };

    return colores[estado];
  }

  formatearDinero(centavos: number | null): string {
    if (centavos === null) {
      return 'Sin monto estimado';
    }

    return new Intl.NumberFormat('es-EC', {
      style: 'currency',
      currency: 'USD',
    }).format(centavos / 100);
  }

  abrirFormulario(vencimiento: VencimientoFlujo): void {
    if (vencimiento.estado === 'pagado') return;

    this.vencimientoSeleccionado.set(vencimiento);
    this.formularioAbierto.set(true);
  }

  cerrarFormulario(): void {
    this.formularioAbierto.set(false);
    this.vencimientoSeleccionado.set(null);
  }

  async alGuardarPago(datos: DatosPagoVencimiento): Promise<void> {
    const vencimiento = this.vencimientoSeleccionado();

    if (!vencimiento || this.guardando()) return;

    this.guardando.set(true);
    this.error.set(null);

    try {
      await this.transaccionService.registerFlowTransaction(vencimiento.flujo.id, {
        monto: datos.monto,
        fecha: datos.fecha,
        periodo: vencimiento.periodo,
        nota: datos.nota,
      });

      this.cerrarFormulario();
      await this.cargarVencimientos();
    } catch (error) {
      console.error('Error registrando pago:', error);
      this.error.set(error instanceof Error ? error.message : 'No se pudo registrar el pago.');
    } finally {
      this.guardando.set(false);
    }
  }

  filtrarPorEstado(estado: EstadoVencimiento): void {
    this.filtroEstado.update((actual) => (actual === estado ? 'todos' : estado));
  }
}

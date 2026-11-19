import type { OnInit } from '@angular/core';
import { Component, inject, signal } from '@angular/core';
import {
  IonCard,
  IonCardContent,
  IonContent,
  IonHeader,
  IonLabel,
  IonSelect,
  IonSelectOption,
  IonSpinner,
  IonTitle,
  IonToolbar,
  IonButton,
  IonModal,
  AlertController,
  IonButtons,
} from '@ionic/angular';

import type { Categoria } from '../../core/database/entities/categoria.entity';
import type { FlujoFijo } from '../../core/database/entities/flujo-fijo.entity';
import type { TipoMovimiento } from '../../core/enums/app.enums';
import { CategoriaService } from '../categorias/services/categoria.service';

import { FlujoFormComponent } from './components/flujo-form/flujo-form.component';
import { FlujoFijoService } from './services/flujo-fijo.service';
import { VencimientoFlujoService } from './services/vencimiento-flujo.service';

@Component({
  selector: 'app-flujos',
  templateUrl: './flujos.page.html',
  styleUrl: './flujos.page.scss',
  imports: [
    IonButtons,
    IonModal,
    IonButton,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonCard,
    IonCardContent,
    IonLabel,
    IonSelect,
    IonSelectOption,
    IonSpinner,
    FlujoFormComponent,
  ],
})
export class FlujosPage implements OnInit {
  private readonly vencimientoService = inject(VencimientoFlujoService);
  private readonly flujoService = inject(FlujoFijoService);
  private readonly categoriaService = inject(CategoriaService);
  private readonly alertController = inject(AlertController);

  readonly finalizandoId = signal<string | null>(null);

  readonly flujos = signal<FlujoFijo[]>([]);
  readonly cargando = signal(false);
  readonly error = signal<string | null>(null);

  readonly tipoFiltro = signal<'todos' | TipoMovimiento>('todos');
  readonly estadoFiltro = signal<'activos' | 'finalizados' | 'todos'>('activos');

  readonly categoriasDisponibles = signal<Categoria[]>([]);

  readonly errorFormulario = signal<string | null>(null);

  ngOnInit(): void {
    this.cargarFlujos();
    this.probarVencimientos();
  }
  async probarVencimientos(): Promise<void> {
    try {
      const vencimientos = await this.vencimientoService.obtenerVencimientos('2026-11');

     console.log(
  'VENCIMIENTOS:',
  JSON.stringify(
    vencimientos.map(item => ({
      descripcion: item.flujo.descripcion,
      vencimiento: item.fechaVencimiento.toLocaleDateString(),
      monto: item.monto,
      estado: item.estado,
    })),
    null,
    2,
  ),
);
    } catch (error) {
      console.error('Error obteniendo vencimientos:', error);
    }
  }
  async cargarFlujos(): Promise<void> {
    this.cargando.set(true);
    this.error.set(null);

    try {
      const tipo = this.tipoFiltro();
      const estado = this.estadoFiltro();

      const resultado = await this.flujoService.findAll(
        tipo === 'todos' ? undefined : tipo,
        undefined,
        estado === 'todos' ? undefined : estado === 'finalizados',
      );

      this.flujos.set(resultado);
    } catch (error) {
      console.error('Error cargando flujos:', error);
      this.error.set('No se pudieron cargar los flujos fijos.');
    } finally {
      this.cargando.set(false);
    }
  }

  cambiarTipo(event: CustomEvent): void {
    this.tipoFiltro.set(event.detail.value);
    void this.cargarFlujos();
  }

  cambiarEstado(event: CustomEvent): void {
    this.estadoFiltro.set(event.detail.value);
    void this.cargarFlujos();
  }

  formatearDinero(centavos: number | null): string {
    if (centavos === null) {
      return 'Sin estimación';
    }

    return new Intl.NumberFormat('es-EC', {
      style: 'currency',
      currency: 'USD',
    }).format(centavos / 100);
  }

  obtenerEstado(flujo: FlujoFijo): string {
    return flujo.fechaFin === null ? 'Activo' : 'Finalizado';
  }

  formatearFecha(fecha: Date): string {
    return new Intl.DateTimeFormat('es-EC', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(new Date(fecha));
  }

  private obtenerFechaActual(): string {
    const fecha = new Date();
    const year = fecha.getFullYear();
    const month = String(fecha.getMonth() + 1).padStart(2, '0');
    const day = String(fecha.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  readonly formularioAbierto = signal(false);
  readonly flujoSeleccionado = signal<FlujoFijo | null>(null);

  abrirFormulario(): void {
    this.flujoSeleccionado.set(null);
    this.formularioAbierto.set(true);
  }

  editarFlujo(flujo: FlujoFijo): void {
    this.flujoSeleccionado.set(flujo);
    this.formularioAbierto.set(true);
  }

  async alGuardarFlujo(): Promise<void> {
    this.formularioAbierto.set(false);
    this.flujoSeleccionado.set(null);
    await this.cargarFlujos();
  }

  cerrarFormulario(): void {
    this.formularioAbierto.set(false);
    this.flujoSeleccionado.set(null);
  }

  async confirmarFinalizacion(flujo: FlujoFijo): Promise<void> {
    if (flujo.fechaFin !== null || this.finalizandoId()) return;

    const alert = await this.alertController.create({
      header: 'Finalizar flujo',
      message: `¿Deseas finalizar "${flujo.descripcion}"? Esta acción no eliminará sus transacciones anteriores.`,
      buttons: [
        {
          text: 'Cancelar',
          role: 'cancel',
        },
        {
          text: 'Finalizar',
          role: 'confirm',
        },
      ],
    });

    await alert.present();

    const { role } = await alert.onDidDismiss();

    if (role === 'confirm') {
      await this.finalizarFlujo(flujo);
    }
  }

  private async finalizarFlujo(flujo: FlujoFijo): Promise<void> {
    this.finalizandoId.set(flujo.id);

    try {
      await this.flujoService.finish(flujo.id);
      await this.cargarFlujos();
    } catch (error) {
      console.error('Error finalizando flujo:', error);

      const alert = await this.alertController.create({
        header: 'Error',
        message: 'No se pudo finalizar el flujo fijo.',
        buttons: ['Aceptar'],
      });

      await alert.present();
    } finally {
      this.finalizandoId.set(null);
    }
  }
}

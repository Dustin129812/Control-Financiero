import { Component, effect, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IonButton, IonText, IonTextarea, IonLabel, IonInput } from '@ionic/angular';

import type { VencimientoFlujo } from '../../../flujo-fijo/services/vencimiento-flujo.service';

export interface DatosPagoVencimiento {
  monto: number;
  fecha: Date;
  nota?: string;
}

@Component({
  selector: 'app-vencimiento-pago-form',
  templateUrl: './vencimiento-pago-form.component.html',
  styleUrls: ['./vencimiento-pago-form.component.scss'],
  imports: [IonInput, IonLabel, IonTextarea, IonText, IonButton,FormsModule],
})
export class VencimientoPagoFormComponent {
  readonly abierto = input(false);
  readonly vencimiento = input<VencimientoFlujo | null>(null);

  readonly guardado = output<DatosPagoVencimiento>();
  readonly cancelado = output<void>();

  readonly montoPagado = signal('');
  readonly fechaPago = signal('');
  readonly nota = signal('');
  readonly error = signal<string | null>(null);

  constructor() {
    effect(() => {
      const abierto = this.abierto();
      const vencimiento = this.vencimiento();

      if (!abierto || !vencimiento) return;

      this.montoPagado.set(vencimiento.monto !== null ? (vencimiento.monto / 100).toFixed(2) : '');

      this.fechaPago.set(this.obtenerFechaActual());
      this.nota.set('');
      this.error.set(null);
    });
  }

  confirmarPago(): void {
    const monto = Number(this.montoPagado());
    const fecha = this.fechaPago();

    if (!this.montoPagado().trim() || !Number.isFinite(monto) || monto <= 0) {
      this.error.set('Ingresa un monto válido mayor a cero.');
      return;
    }

    if (!fecha) {
      this.error.set('Selecciona la fecha del pago.');
      return;
    }

    const [year, month, day] = fecha.split('-').map(Number);
    const fechaConvertida = new Date(year, month - 1, day, 12);

    if (
      Number.isNaN(fechaConvertida.getTime()) ||
      fechaConvertida.getFullYear() !== year ||
      fechaConvertida.getMonth() !== month - 1 ||
      fechaConvertida.getDate() !== day
    ) {
      this.error.set('La fecha seleccionada no es válida.');
      return;
    }

    this.guardado.emit({
      monto: Math.round(monto * 100),
      fecha: fechaConvertida,
      nota: this.nota().trim() || undefined,
    });
  }

  cancelar(): void {
    this.cancelado.emit();
  }

  private obtenerFechaActual(): string {
    const fecha = new Date();

    return `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(
      2,
      '0',
    )}-${String(fecha.getDate()).padStart(2, '0')}`;
  }
}

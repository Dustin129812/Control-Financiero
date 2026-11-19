import { Injectable, inject } from '@angular/core';

import type { FlujoFijo } from '../../../core/database/entities/flujo-fijo.entity';
import type { Transaccion } from '../../../core/database/entities/transaccion.entity';
import { TransaccionService } from '../../transacciones/services/transaccion.service';

import { FlujoFijoService } from './flujo-fijo.service';

export type EstadoVencimiento = 'pendiente' | 'atrasado' | 'pagado';

export interface VencimientoFlujo {
  flujo: FlujoFijo;
  periodo: string;
  fechaVencimiento: Date;
  monto: number | null;
  estado: EstadoVencimiento;
  transaccion: Transaccion | null;
}

@Injectable({
  providedIn: 'root',
})
export class VencimientoFlujoService {
  private readonly flujoService = inject(FlujoFijoService);
  private readonly transaccionService = inject(TransaccionService);

  async obtenerVencimientos(periodo: string): Promise<VencimientoFlujo[]> {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(periodo)) {
      throw new Error('El periodo debe tener el formato YYYY-MM.');
    }

    const [year, month] = periodo.split('-').map(Number);

    const primerDia = new Date(year, month - 1, 1, 12);
    const ultimoDia = new Date(year, month, 0, 12);

    const [flujosActivos, flujosFinalizados, transacciones] = await Promise.all([
      this.flujoService.findAll(undefined, undefined, false),
      this.flujoService.findAll(undefined, undefined, true),
      this.transaccionService.findAll({ periodo }),
    ]);

    const flujos = [...flujosActivos, ...flujosFinalizados];

    const hoy = new Date();
    hoy.setHours(12, 0, 0, 0);

    const vencimientos: VencimientoFlujo[] = [];

    for (const flujo of flujos) {
      const fechaInicio = new Date(flujo.fechaInicio);
      const fechaFin = flujo.fechaFin ? new Date(flujo.fechaFin) : null;

      fechaInicio.setHours(12, 0, 0, 0);
      fechaFin?.setHours(12, 0, 0, 0);

      // El flujo debe haber estado activo durante el periodo.
      const participaEnPeriodo = fechaInicio <= ultimoDia && (fechaFin === null || fechaFin >= primerDia);

      if (!participaEnPeriodo) continue;

      // Ajustamos el vencimiento si el mes tiene menos de 31 días.
      const diasDelMes = ultimoDia.getDate();
      const dia = Math.min(flujo.diaVencimiento, diasDelMes);

      const fechaVencimiento = new Date(year, month - 1, dia, 12);

      // Si el flujo comenzó después de su día de vencimiento,
      // no generamos un vencimiento anterior a su inicio.
      if (fechaVencimiento < fechaInicio) continue;

      const transaccion = transacciones.find((item) => item.flujoFijo?.id === flujo.id) ?? null;

      let estado: EstadoVencimiento = 'pendiente';

      if (transaccion) {
        estado = 'pagado';
      } else if (fechaVencimiento < hoy) {
        estado = 'atrasado';
      }

      vencimientos.push({
        flujo,
        periodo,
        fechaVencimiento,
        monto: transaccion?.monto ?? flujo.montoEstimado,
        estado,
        transaccion,
      });
    }

    return vencimientos.sort((a, b) => a.fechaVencimiento.getTime() - b.fechaVencimiento.getTime());
  }
}

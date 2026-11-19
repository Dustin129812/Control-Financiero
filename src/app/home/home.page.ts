import { Component, inject, signal } from '@angular/core';
import type { OnInit } from '@angular/core';
import {
  IonCard,
  IonCardContent,
  IonCol,
  IonContent,
  IonGrid,
  IonHeader,
  IonRow,
  IonSelect,
  IonSelectOption,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';

import { DatabaseService } from '../core/database/database.service';
import { ResumenService } from '../features/resumen/services/resumen.service';

interface Resumen {
  ingresos: number;
  gastos: number;
  saldo: number;
}

interface GastoCategoria {
  categoriaId: string;
  categoria: string;
  color: string;
  icono: string;
  total: number;
}

@Component({
  selector: 'app-home',
  templateUrl: 'home.page.html',
  styleUrls: ['home.page.scss'],
  imports: [
    IonContent,
    IonTitle,
    IonToolbar,
    IonHeader,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonCard,
    IonCardContent,
    IonSelect,
    IonSelectOption,
    IonGrid,
    IonRow,
    IonCol,
  ],
})
export class HomePage implements OnInit {
  private databaseService = inject(DatabaseService);
  private readonly resumenService = inject(ResumenService);

  readonly balance = signal<Resumen>({
    ingresos: 0,
    gastos: 0,
    saldo: 0,
  });

  readonly resumenMensual = signal<Resumen>({
    ingresos: 0,
    gastos: 0,
    saldo: 0,
  });
  readonly periodosDisponibles = signal(this.generarPeriodosDisponibles());
  readonly gastosPorCategoria = signal<GastoCategoria[]>([]);

  readonly periodo = signal(this.obtenerPeriodoActual());

  readonly cargando = signal(false);
  readonly error = signal<string | null>(null);

  constructor() {
    console.log('HOME: constructor ejecutado');
  }

  async ngOnInit(): Promise<void> {
    await this.databaseService.initialize();
    await this.cargarDashboard();
  }

  async cargarDashboard(): Promise<void> {
    console.log('DASHBOARD: iniciar carga');

    this.cargando.set(true);
    this.error.set(null);

    try {
      const periodoActual = this.periodo();

      console.log('DASHBOARD: período inicial:', periodoActual);

      const [balance, mensual, categorias] = await Promise.all([
        this.resumenService.getBalance(),
        this.resumenService.getMonthlySummary(periodoActual),
        this.resumenService.getExpensesByCategory(periodoActual),
      ]);

      console.log('DASHBOARD: resultados recibidos', {
        balance,
        mensual,
        categorias,
      });

      this.balance.set(balance);
      this.resumenMensual.set(mensual);
      this.gastosPorCategoria.set(categorias);

      console.log('DASHBOARD: signals actualizados', {
        balance: this.balance(),
        mensual: this.resumenMensual(),
        categorias: this.gastosPorCategoria(),
      });
    } catch (error) {
      console.error('DASHBOARD: error al cargar', error);
      this.error.set('No se pudo cargar el resumen.');
    } finally {
      this.cargando.set(false);
      console.log('DASHBOARD: carga finalizada');
    }
  }

  async cambiarPeriodo(event: CustomEvent): Promise<void> {
    const nuevoPeriodo = event.detail.value as string;

    if (!nuevoPeriodo || nuevoPeriodo === this.periodo()) {
      return;
    }

    this.periodo.set(nuevoPeriodo);
    await this.cargarDashboard();
  }

  formatearDinero(centavos: number): string {
    return new Intl.NumberFormat('es-EC', {
      style: 'currency',
      currency: 'USD',
    }).format(centavos / 100);
  }

  private obtenerPeriodoActual(): string {
    const fecha = new Date();
    return `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, '0')}`;
  }

  private generarPeriodosDisponibles(): { valor: string; etiqueta: string }[] {
    const fechaActual = new Date();
    const resultado = [];

    const nombresMeses = [
      'Enero',
      'Febrero',
      'Marzo',
      'Abril',
      'Mayo',
      'Junio',
      'Julio',
      'Agosto',
      'Septiembre',
      'Octubre',
      'Noviembre',
      'Diciembre',
    ];

    for (let i = 0; i < 12; i++) {
      const fecha = new Date(fechaActual.getFullYear(), fechaActual.getMonth() - i, 1);

      const valor = `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, '0')}`;

      resultado.push({
        valor,
        etiqueta: `${nombresMeses[fecha.getMonth()]} ${fecha.getFullYear()}`,
      });
    }

    return resultado;
  }
}

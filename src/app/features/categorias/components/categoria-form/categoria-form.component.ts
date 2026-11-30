
import { Component, effect, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  IonButton,
  IonInput,
  IonItem,
  IonLabel,
  IonSelect,
  IonSelectOption,
  IonText,
} from '@ionic/angular';

import type { Categoria } from '../../../../core/database/entities/categoria.entity';

export interface DatosCategoria {
  nombre: string;
  tipo: 'ingreso' | 'gasto';
}

@Component({
  selector: 'app-categoria-form',
  templateUrl: './categoria-form.component.html',
  styleUrl: './categoria-form.component.scss',
  imports: [
    FormsModule,
    IonButton,
    IonInput,
    IonItem,
    IonLabel,
    IonSelect,
    IonSelectOption,
    IonText,
  ],
})
export class CategoriaFormComponent {
  readonly categoria = input<Categoria | null>(null);

  readonly guardado = output<DatosCategoria>();
  readonly cancelado = output<void>();

  readonly nombre = signal('');
  readonly tipo = signal<'ingreso' | 'gasto'>('gasto');
  readonly error = signal<string | null>(null);
  readonly errorExterno = input<string | null>(null);

  constructor() {
    effect(() => {
      const categoria = this.categoria();

      this.nombre.set(categoria?.nombre ?? '');
      this.tipo.set(categoria?.tipo ?? 'gasto');
      this.error.set(null);
    });
  }

  confirmar(): void {
    const nombre = this.nombre().trim();

    if (!nombre) {
      this.error.set('El nombre es obligatorio.');
      return;
    }

    this.guardado.emit({
      nombre,
      tipo: this.tipo(),
    });
  }

  cancelar(): void {
    this.cancelado.emit();
  }
}

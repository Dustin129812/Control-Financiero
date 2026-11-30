
import { Component, inject, signal } from '@angular/core';
import {
  AlertController,
  IonButton,
  IonContent,
  IonHeader,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';

import { DatabaseService } from '../../core/database/database.service';

@Component({
  selector: 'app-ajustes',
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-title>Ajustes</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <h2>Configuración</h2>
      <p>Aquí configuraremos las preferencias de la aplicación.</p>

      <section class="danger-section">
        <h3>Datos de la aplicación</h3>

        <p>
          Puedes restablecer la base de datos para comenzar desde cero.
          Esta acción eliminará los movimientos, flujos y categorías
          personalizadas.
        </p>

        <ion-button
          expand="block"
          color="danger"
          [disabled]="restableciendo()"
          (click)="confirmarRestablecimiento()"
        >
          {{ restableciendo() ? 'Restableciendo...' : 'Restablecer base de datos' }}
        </ion-button>
      </section>
    </ion-content>
  `,
  styles: [`
    .danger-section {
      margin-top: 32px;
      padding: 16px;
      border: 1px solid var(--ion-color-danger);
      border-radius: 12px;
    }

    .danger-section h3 {
      margin-top: 0;
    }

    .danger-section p {
      color: var(--ion-color-medium);
      line-height: 1.5;
    }
  `],
  imports: [
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonButton,
  ],
})
export class AjustesPage {
  private readonly databaseService = inject(DatabaseService);
  private readonly alertController = inject(AlertController);

  readonly restableciendo = signal(false);

  async confirmarRestablecimiento(): Promise<void> {
    if (this.restableciendo()) return;

    const alerta = await this.alertController.create({
      header: 'Restablecer aplicación',
      message:
        '¿Estás seguro? Se eliminarán permanentemente todos los movimientos, flujos y categorías personalizadas. Esta acción no se puede deshacer.',
      buttons: [
        {
          text: 'Cancelar',
          role: 'cancel',
        },
        {
          text: 'Sí, restablecer',
          role: 'destructive',
          handler: () => {
            void this.restablecerBaseDatos();
          },
        },
      ],
    });

    await alerta.present();
  }

  private async restablecerBaseDatos(): Promise<void> {
    if (this.restableciendo()) return;

    this.restableciendo.set(true);

    try {
      await this.databaseService.resetDatabase();

      await this.mostrarResultado(
        'Restablecimiento completado',
        'La base de datos se ha restablecido correctamente. Las categorías iniciales están disponibles.',
      );
    } catch (error) {
      console.error('Error al restablecer la aplicación:', error);

      await this.mostrarResultado(
        'Error',
        'No se pudo restablecer la base de datos. Tus datos podrían no haberse eliminado completamente. Inténtalo nuevamente.',
      );
    } finally {
      this.restableciendo.set(false);
    }
  }

  private async mostrarResultado(
    titulo: string,
    mensaje: string,
  ): Promise<void> {
    const alerta = await this.alertController.create({
      header: titulo,
      message: mensaje,
      buttons: ['Aceptar'],
    });

    await alerta.present();
  }
}

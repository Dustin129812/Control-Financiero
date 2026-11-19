import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { IonButton, IonContent, IonIcon, IonSpinner, IonText } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { walletOutline, fingerPrintOutline } from 'ionicons/icons';

import { AuthService } from '../../services/auth.services';

@Component({
  selector: 'app-login',
  templateUrl: './login.page.html',
  styleUrl: './login.page.scss',
  imports: [IonContent, IonButton, IonIcon, IonText, IonSpinner],
})
export class LoginPage {
  private authService = inject(AuthService);
  private router = inject(Router);

  readonly cargando = signal(false);
  readonly error = signal<string | null>(null);
  constructor() {
    addIcons({
      walletOutline,
      fingerPrintOutline,
    });
  }
  async desbloquear(): Promise<void> {
    this.cargando.set(true);
    this.error.set(null);

    try {
      const autenticado = await this.authService.authenticate();

      if (autenticado) {
        await this.router.navigate(['app/home']);
      } else {
        this.error.set('No se pudo completar la autenticación. Inténtalo nuevamente.');
      }
    } finally {
      this.cargando.set(false);
    }
  }
}

import { Component, inject } from '@angular/core';
import type { OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { App } from '@capacitor/app';
import { IonApp, IonRouterOutlet } from '@ionic/angular';


import { DatabaseService } from './core/database/database.service';
import { AuthService } from './features/auth/services/auth.services';


@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  imports: [IonApp, IonRouterOutlet],
})
export class AppComponent implements OnInit {
  private databaseService = inject(DatabaseService);
  private authService = inject(AuthService);
  private router = inject(Router);

  private readonly inactivityLimit = 60_000;
  private backgroundTime: number | null = null;

  async ngOnInit(): Promise<void> {
    try {
      await this.databaseService.initialize();

      await this.registerAppStateListener();
    } catch (error) {
      console.error('No se pudo iniciar la aplicación:', error);
    }
  }

  private async registerAppStateListener(): Promise<void> {
    await App.addListener('appStateChange', async ({ isActive }) => {
      if (!isActive) {
        if (this.authService.isAuthenticated() && this.backgroundTime === null) {
          this.backgroundTime = Date.now();
        }

        return;
      }

      if (this.backgroundTime === null) {
        return;
      }

      const elapsedTime = Date.now() - this.backgroundTime;

      this.backgroundTime = null;

      if (elapsedTime >= this.inactivityLimit) {
        this.authService.lock();

        await this.router.navigateByUrl('/login', {
          replaceUrl: true,
        });
      }
    });
  }
}

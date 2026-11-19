
import { Injectable, signal } from '@angular/core';
import { NativeBiometric } from '@capgo/capacitor-native-biometric';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly _isAuthenticated = signal(false);

  readonly isAuthenticated = this._isAuthenticated.asReadonly();

  async isBiometricAvailable(): Promise<boolean> {
    try {
      const result = await NativeBiometric.isAvailable();

      return result.isAvailable;
    } catch (error) {
      console.error('Error comprobando biometría:', error);
      return false;
    }
  }

  async authenticate(): Promise<boolean> {
    try {
      const available = await this.isBiometricAvailable();

      if (!available) {
        return false;
      }

      await NativeBiometric.verifyIdentity({
        reason: 'Desbloquea tu aplicación de control financiero',
        title: 'Autenticación',
        subtitle: 'Verifica tu identidad',
        description: 'Utiliza tu huella digital para continuar',
        useFallback: true,
        maxAttempts: 3,
      });

      this._isAuthenticated.set(true);

      return true;
    } catch (error) {
      console.error('Autenticación no completada:', error);
      this._isAuthenticated.set(false);

      return false;
    }
  }

  lock(): void {
    this._isAuthenticated.set(false);
  }
}

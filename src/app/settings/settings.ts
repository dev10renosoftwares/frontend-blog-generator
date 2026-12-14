import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AlertController, IonContent } from '@ionic/angular';
import { RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { Capacitor } from '@capacitor/core';
import { Dialog } from '@capacitor/dialog';
import { AuthService } from '../core/services/auth';
import { BiometricService } from '../services/biometric';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [CommonModule, IonContent, RouterLink],
  templateUrl: './settings.html',
  styleUrl: './settings.css'
})
export class SettingsPage implements OnInit, OnDestroy {
  isLoggedIn = false;
  isNativeApp = Capacitor.isNativePlatform();
  isAppLockEnabled = false;
  isUpdatingAppLock = false;
  appLockError = '';

  private authSubscription?: Subscription;
  private appLockSubscription?: Subscription;

  constructor(
    private authService: AuthService,
    private biometricService: BiometricService,
    private alertController: AlertController
  ) { }

  ngOnInit(): void {
    this.isLoggedIn = this.authService.isLoggedIn();
    this.authSubscription = this.authService.isAuthenticated$.subscribe((isLoggedIn) => {
      this.isLoggedIn = isLoggedIn;
    });
    this.appLockSubscription = this.biometricService.appLockEnabled$.subscribe((isEnabled) => {
      this.isAppLockEnabled = isEnabled;
    });
  }

  async onAppLockToggle(event: Event): Promise<void> {
    const toggle = event.currentTarget as HTMLInputElement;

    if (!toggle.checked) {
      this.biometricService.setAppLockEnabled(false);
      this.appLockError = '';
      return;
    }

    toggle.checked = false;
    this.appLockError = '';

    if (!this.authService.isLoggedIn()) {
      try {
        await this.showLoginAlert();
      } catch (error) {
        console.error('Unable to show the login-required alert:', error);
        this.appLockError = 'Please log in first to enable app lock.';
      }
      return;
    }

    if (!this.isNativeApp) {
      this.appLockError = 'Biometric app lock is available in the mobile app only.';
      return;
    }

    this.isUpdatingAppLock = true;
    try {
      if (!(await this.biometricService.checkAvailability())) {
        this.appLockError = 'Set up Face ID or another supported biometric on your device first.';
        return;
      }

      await this.biometricService.authenticateForAppLock();
      if (!this.authService.isLoggedIn()) {
        this.appLockError = 'Sign in again before enabling the app lock.';
        return;
      }

      this.biometricService.setAppLockEnabled(true);
    } catch (error) {
      console.error('Unable to enable the biometric app lock:', error);
      this.appLockError = error instanceof Error
        ? error.message
        : 'Biometric verification failed. App lock remains disabled.';
    } finally {
      this.isUpdatingAppLock = false;
    }
  }

  private async showLoginAlert(): Promise<void> {
    if (this.isNativeApp) {
      try {
        await Dialog.alert({
          title: 'Login required',
          message: 'Please log in first.',
          buttonTitle: 'OK'
        });
        return;
      } catch (error) {
        console.error('Native login alert unavailable; using in-app alert:', error);
      }
    }

    const alert = await this.alertController.create({
      header: 'Login required',
      message: 'Please log in first.',
      buttons: ['OK']
    });
    await alert.present();
  }

  ngOnDestroy(): void {
    this.authSubscription?.unsubscribe();
    this.appLockSubscription?.unsubscribe();
  }
}

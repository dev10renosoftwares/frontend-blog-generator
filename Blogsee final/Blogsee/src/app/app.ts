import { Component, OnDestroy, OnInit } from '@angular/core';
import { IonApp, IonRouterOutlet } from '@ionic/angular';
import { App as CapacitorApp } from '@capacitor/app';
import type { PluginListenerHandle } from '@capacitor/core';
import { Capacitor } from '@capacitor/core';
import { Navbar } from './shared/components/navbar/navbar';
import { AuthRequiredComponent } from './auth-required/auth-required';
import { MobileBottomNavComponent } from './shared/components/mobile-bottom-nav/mobile-bottom-nav';
import{ HomeComponent } from './home/home';
import { AuthService } from './core/services/auth';
import { BiometricService } from './services/biometric';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    IonApp,
    IonRouterOutlet,
    AuthRequiredComponent,
    Navbar,
    MobileBottomNavComponent,
    HomeComponent
  ],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class AppComponent implements OnInit, OnDestroy {
  isAppLocked = false;
  isUnlocking = false;
  appLockError = '';
  private appStateListener?: PluginListenerHandle;

  constructor(
    private authService: AuthService,
    private biometricService: BiometricService
  ) {}

  async ngOnInit(): Promise<void> {
    if (!Capacitor.isNativePlatform()) {
      return;
    }

    this.appStateListener = await CapacitorApp.addListener(
      'appStateChange',
      ({ isActive }) => {
        if (
          !isActive &&
          this.authService.isLoggedIn() &&
          this.biometricService.isEnabled()
        ) {
          this.isAppLocked = true;
          this.appLockError = '';
        } else if (isActive && this.isAppLocked) {
          void this.unlockApp();
        }
      }
    );
  }

  async unlockApp(): Promise<void> {
    if (this.isUnlocking) {
      return;
    }

    this.isUnlocking = true;
    this.appLockError = '';
    try {
      await this.biometricService.authenticateForAppLock();
      this.isAppLocked = false;
    } catch {
      this.appLockError =
        'Authentication was not completed. Try again to unlock Blogsee.';
    } finally {
      this.isUnlocking = false;
    }
  }

  signOutFromAppLock(): void {
    this.authService.logout();
    this.isAppLocked = false;
  }

  ngOnDestroy(): void {
    void this.appStateListener?.remove();
  }
}

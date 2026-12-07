import { Component, OnDestroy, OnInit, signal } from '@angular/core';
import { IonApp, IonRouterOutlet } from '@ionic/angular';
import { App as CapacitorApp } from '@capacitor/app';
import type { PluginListenerHandle } from '@capacitor/core';
import { Capacitor } from '@capacitor/core';
import { Navbar } from './shared/components/navbar/navbar';
import { AuthRequiredComponent } from './auth-required/auth-required';
import { MobileBottomNavComponent } from './shared/components/mobile-bottom-nav/mobile-bottom-nav';
import { HomeComponent } from './home/home';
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
  isAppLocked = signal(Capacitor.isNativePlatform());
  isUnlocking = signal(false);
  isAppLockReady = signal(false);
  appLockError = signal('');
  private appStateListener?: PluginListenerHandle;

  constructor(
    private biometricService: BiometricService
  ) { }

  async ngOnInit(): Promise<void> {
    if (!Capacitor.isNativePlatform()) {
      return;
    }

    this.isAppLocked.set(true);
    void this.biometricService
      .clearLegacySignInData()
      .catch((error) =>
        console.error('Unable to clear legacy biometric sign-in data:', error)
      );

    try {
      this.appStateListener = await CapacitorApp.addListener(
        'appStateChange',
        ({ isActive }) => {
          if (!isActive) {
            this.isAppLocked.set(true);
            this.appLockError.set('');
          } else if (this.isAppLocked()) {
            void this.unlockApp();
          }
        }
      );
      this.isAppLockReady.set(true);
      void this.unlockApp();
    } catch (error) {
      console.error('Unable to initialize the app lock:', error);
      this.appLockError.set(
        'Blogsee could not initialize app security. Restart the app to try again.'
      );
    }
  }

  async unlockApp(): Promise<void> {
    if (this.isUnlocking()) {
      return;
    }

    this.isUnlocking.set(true);
    this.appLockError.set('');
    try {
      await this.biometricService.authenticateForAppLock();
      this.isAppLocked.set(false);
    } catch (error) {
      this.appLockError.set(
        error instanceof Error
          ? error.message
          : 'Authentication was not completed. Try again to unlock Blogsee.'
      );
    } finally {
      this.isUnlocking.set(false);
    }
  }

  ngOnDestroy(): void {
    void this.appStateListener?.remove();
  }
}

import { Component, OnDestroy, OnInit, signal } from '@angular/core';
import { IonApp, IonRouterOutlet } from '@ionic/angular';
import { App as CapacitorApp } from '@capacitor/app';
import type { PluginListenerHandle } from '@capacitor/core';
import { Capacitor } from '@capacitor/core';
import { skip, Subscription } from 'rxjs';
import { Navbar } from './shared/components/navbar/navbar';
import { AuthRequiredComponent } from './auth-required/auth-required';
import { MobileBottomNavComponent } from './shared/components/mobile-bottom-nav/mobile-bottom-nav';
import { HomeComponent } from './home/home';
import { BiometricService } from './services/biometric';
import { AuthService } from './core/services/auth';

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
  isAppLocked = signal(false);
  isUnlocking = signal(false);
  isAppLockReady = signal(false);
  appLockError = signal('');
  private appStateListener?: PluginListenerHandle;
  private appStateListenerSetup?: Promise<boolean>;
  private authSubscription?: Subscription;
  private appLockSubscription?: Subscription;

  constructor(
    private biometricService: BiometricService,
    private authService: AuthService
  ) { }

  async ngOnInit(): Promise<void> {
    if (!Capacitor.isNativePlatform()) {
      return;
    }

    if (!this.authService.isLoggedIn() && this.biometricService.isAppLockEnabled()) {
      this.biometricService.setAppLockEnabled(false);
    }

    this.authSubscription = this.authService.isAuthenticated$
      .pipe(skip(1))
      .subscribe((isAuthenticated) => {
        if (!isAuthenticated) {
          this.biometricService.setAppLockEnabled(false);
          this.isAppLocked.set(false);
          this.appLockError.set('');
        }
      });

    this.appLockSubscription = this.biometricService.appLockEnabled$
      .pipe(skip(1))
      .subscribe((isEnabled) => {
        if (isEnabled && this.authService.isLoggedIn()) {
          void this.ensureAppStateListener();
        } else {
          this.isAppLocked.set(false);
          this.appLockError.set('');
        }
      });

    void this.biometricService
      .clearLegacySignInData()
      .catch((error) =>
        console.error('Unable to clear legacy biometric sign-in data:', error)
      );

    if (!this.authService.isLoggedIn() || !this.biometricService.isAppLockEnabled()) {
      return;
    }

    this.isAppLocked.set(true);
    if (await this.ensureAppStateListener()) {
      void this.unlockApp();
    }
  }

  private ensureAppStateListener(): Promise<boolean> {
    if (this.appStateListener) {
      return Promise.resolve(true);
    }

    if (this.appStateListenerSetup) {
      return this.appStateListenerSetup;
    }

    this.isAppLockReady.set(false);
    this.appStateListenerSetup = (async () => {
      try {
        this.appStateListener = await CapacitorApp.addListener(
          'appStateChange',
          ({ isActive }) => {
            if (!isActive) {
              if (
                this.authService.isLoggedIn() &&
                this.biometricService.isAppLockEnabled()
              ) {
                this.isAppLocked.set(true);
                this.appLockError.set('');
              }
            } else if (this.isAppLocked()) {
              void this.unlockApp();
            }
          }
        );
        this.isAppLockReady.set(true);
        return true;
      } catch (error) {
        console.error('Unable to initialize the app lock:', error);
        this.appLockError.set(
          'Blogsee could not initialize app security. Restart the app to try again.'
        );
        return false;
      } finally {
        this.appStateListenerSetup = undefined;
      }
    })();

    return this.appStateListenerSetup;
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
    this.authSubscription?.unsubscribe();
    this.appLockSubscription?.unsubscribe();
  }
}

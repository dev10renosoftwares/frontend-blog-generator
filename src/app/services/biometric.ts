import { Injectable } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { BehaviorSubject } from 'rxjs';
import {
  AndroidBiometryStrength,
  BiometricAuth,
} from '@aparajita/capacitor-biometric-auth';
import {
  KeychainAccess,
  SecureStorage,
} from '@aparajita/capacitor-secure-storage';

const VAULT_KEY = 'credentials';
const BIOMETRIC_ENABLED_KEY = 'blogsee.biometric.enabled';
const LEGACY_CLEANUP_KEY = 'blogsee.biometric.legacy-cleanup';
const APP_LOCK_ENABLED_KEY = 'blogsee.app-lock.enabled';

@Injectable({ providedIn: 'root' })
export class BiometricService {
  private setupPromise?: Promise<void>;
  private readonly appLockEnabledSubject = new BehaviorSubject<boolean>(
    localStorage.getItem(APP_LOCK_ENABLED_KEY) === 'true',
  );
  readonly appLockEnabled$ = this.appLockEnabledSubject.asObservable();

  isAppLockEnabled(): boolean {
    return this.appLockEnabledSubject.value;
  }

  setAppLockEnabled(enabled: boolean): void {
    if (enabled) {
      localStorage.setItem(APP_LOCK_ENABLED_KEY, 'true');
    } else {
      localStorage.removeItem(APP_LOCK_ENABLED_KEY);
    }

    this.appLockEnabledSubject.next(enabled);
  }

  private async setupStorage(): Promise<void> {
    if (!Capacitor.isNativePlatform()) {
      throw new Error('Biometric app lock is available in the native app only.');
    }

    this.setupPromise ??= (async () => {
      await SecureStorage.setKeyPrefix('blogsee.');
      await SecureStorage.setSynchronize(false);
      await SecureStorage.setDefaultKeychainAccess(
        KeychainAccess.whenUnlockedThisDeviceOnly,
      );
    })();

    try {
      await this.setupPromise;
    } catch (error) {
      this.setupPromise = undefined;
      throw error;
    }
  }

  async checkAvailability(): Promise<boolean> {
    if (!Capacitor.isNativePlatform()) {
      return false;
    }

    const info = await BiometricAuth.checkBiometry();
    return info.isAvailable;
  }

  async authenticateForAppLock(): Promise<void> {
    if (!Capacitor.isNativePlatform()) {
      throw new Error('Biometric app lock is available in the native app only.');
    }

    await BiometricAuth.authenticate({
      reason: 'Unlock Blogsee',
      allowDeviceCredential: false,
      androidBiometryStrength: AndroidBiometryStrength.weak,
    });
  }

  async clearLegacySignInData(): Promise<void> {
    if (localStorage.getItem(LEGACY_CLEANUP_KEY) === 'true') {
      return;
    }

    if (Capacitor.isNativePlatform()) {
      await this.setupStorage();
      await SecureStorage.removeItem(VAULT_KEY);
    }

    localStorage.removeItem(BIOMETRIC_ENABLED_KEY);
    localStorage.setItem(LEGACY_CLEANUP_KEY, 'true');
  }
}

import { TestBed } from '@angular/core/testing';
import { Capacitor } from '@capacitor/core';
import {
  AndroidBiometryStrength,
  BiometricAuth,
} from '@aparajita/capacitor-biometric-auth';
import { afterEach, vi } from 'vitest';
import { BiometricService } from './biometric';

describe('BiometricService', () => {
  let service: BiometricService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    service = TestBed.inject(BiometricService);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('reports biometrics unavailable on the web platform', async () => {
    await expect(service.checkAvailability()).resolves.toBe(false);
  });

  it('persists and clears the native app lock preference', () => {
    service.setAppLockEnabled(true);

    expect(service.isAppLockEnabled()).toBe(true);
    expect(localStorage.getItem('blogsee.app-lock.enabled')).toBe('true');

    service.setAppLockEnabled(false);

    expect(service.isAppLockEnabled()).toBe(false);
    expect(localStorage.getItem('blogsee.app-lock.enabled')).toBeNull();
  });

  it('does not block the system prompt on an availability precheck', async () => {
    vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(true);
    const checkBiometry = vi.spyOn(BiometricAuth, 'checkBiometry');
    const authenticate = vi
      .spyOn(BiometricAuth, 'authenticate')
      .mockResolvedValue();

    await service.authenticateForAppLock();

    expect(checkBiometry).not.toHaveBeenCalled();
    expect(authenticate).toHaveBeenCalled();
  });

  it('requests weak Android biometrics so app-usable face unlock is accepted', async () => {
    vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(true);
    const authenticate = vi
      .spyOn(BiometricAuth, 'authenticate')
      .mockResolvedValue();

    await service.authenticateForAppLock();

    expect(authenticate).toHaveBeenCalledWith(
      expect.objectContaining({
        allowDeviceCredential: false,
        androidBiometryStrength: AndroidBiometryStrength.weak,
      }),
    );
  });
});

# Biometric App Lock

The native Blogsee app can optionally require biometrics when it starts or returns from the background. The app-lock preference is available only to signed-in users in the native app and is cleared on logout. Email/password login and registration remain unchanged and do not offer biometric sign-in or setup.

## Behavior

- App lock is disabled by default and can be enabled from Settings by a signed-in user after a successful biometric verification.
- On a native Capacitor launch with app lock enabled, the root app is rendered behind a locked overlay immediately.
- Blogsee requests biometric verification before removing the overlay.
- The app locks whenever it moves to the background and requests verification again on return, while the preference remains enabled.
- Signing out disables app lock.
- The unlock prompt does not allow device-credential fallback; a biometric must be enrolled on the device.
- If verification is cancelled or fails, the app remains locked and the user can retry.
- The lock is native-only. Browser builds do not show the app-lock overlay.

## Implementation

### Biometric service

[biometric.ts](../src/app/services/biometric.ts) uses `@aparajita/capacitor-biometric-auth`:

- `checkAvailability()` returns false outside the native app and checks native biometric enrollment on-device.
- `authenticateForAppLock()` opens the native system prompt directly instead of blocking on a separate availability pre-check. The operating system therefore chooses among biometrics it exposes to apps and reports authentication failures. Device-credential fallback is disabled. On Android, the prompt explicitly accepts weak-or-better biometrics, including face authentication when Android makes it available to apps.
- Android does not expose the device's face template to Blogsee; the operating system handles the match and returns an authentication result.
- `clearLegacySignInData()` removes the old biometric-login vault and preference from prior versions once. It marks cleanup complete only after secure storage cleanup succeeds.

On iOS, Face ID is provided by this biometric plugin and requires `NSFaceIDUsageDescription` in [Info.plist](../ios/App/App/Info.plist). The separate `@capacitor/camera` plugin is only for taking or choosing profile photos; it does not perform face recognition. Its iOS camera and photo-library usage descriptions are also configured in that plist.

The secure-storage plugin is retained only to remove any credentials saved by the old biometric sign-in implementation. It is no longer used to authenticate accounts or store current credentials.

### App lifecycle and lock screen

[app.ts](../src/app/app.ts) initializes native apps in the locked state only when the signed-in user has enabled app lock, registers Capacitor's `appStateChange` listener, and prompts for verification on launch. When the app becomes inactive, it locks while the preference is enabled. On return to active state, it prompts again. The Settings page verifies the user is signed in, checks that biometrics are available, and confirms a biometric before saving the preference.

The root overlay is rendered in [app.html](../src/app/app.html) and styled in [app.css](../src/app/app.css). It has a retry button and no sign-out bypass. While locked, the underlying app components are marked inert so they cannot receive focus or interaction. If Capacitor cannot initialize the lifecycle listener, the UI stays locked and reports that app security could not initialize.


## Device requirements and recovery

The app requires a successful biometric authentication from the operating system. There is intentionally no password or device-credential bypass in the app-lock flow. On Android, face unlock may be available only for unlocking the phone; Blogsee cannot use or import that face data. If Android does not expose face authentication to apps, use another app-available biometric, such as a fingerprint.

Native biometric hardware and Capacitor lifecycle behavior must be tested on a device or emulator with biometrics configured. Browser builds do not exercise this flow.

## Tests and validation

[biometric.spec.ts](../src/app/services/biometric.spec.ts) covers service creation, browser availability, and enabling or clearing the persisted app-lock preference.

Run the production build with:

```powershell
npm run build
```

Run tests with:

```powershell
npm test -- --watch=false
```

The repository's test compilation currently fails on pre-existing spec imports for renamed or non-exported classes (for example `App`, `AdminApi`, and `Userblogs`). The biometric test is included in the test project but cannot run independently until those existing compile errors are resolved.

When native plugin dependencies or web assets change, rebuild and synchronize the native projects:

```powershell
npm run build
npx cap sync ios
npx cap sync android
```

Building or signing the iOS app itself requires Xcode on macOS.

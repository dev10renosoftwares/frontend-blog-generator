import {
  Component,
  OnInit,
  OnDestroy
} from '@angular/core';

import {
  CommonModule
} from '@angular/common';

import {
  CreditPricingResponseDto
} from '../../../ServiceModels/v1/Credit/CreditPricingResponseDto';

import {
  GetCreditsResponseDto
} from '../../../ServiceModels/v1/Credit/GetCreditsResponseDto';

import {
  FormsModule,
  ReactiveFormsModule,
  FormBuilder,
  FormGroup,
  Validators,
  AbstractControl,
  ValidationErrors
} from '@angular/forms';

import {
  Router,
  RouterLink
} from '@angular/router';

import {
  Subscription
} from 'rxjs';

import {
  AuthService
} from '../../../core/services/auth';

import {
  CreditService
} from '../../../services/credit';
import { IonButton } from '@ionic/angular';
import { HttpErrorResponse } from '@angular/common/http';
import {
  BiometryError,
  BiometryErrorType,
} from '@aparajita/capacitor-biometric-auth';
import { BiometricService } from '../../../services/biometric';


// =====================================================
// PASSWORD VALIDATOR
// =====================================================

function passwordsMatchValidator(
  group: AbstractControl
): ValidationErrors | null {

  const password =
    group.get('password')?.value;

  const confirmPassword =
    group.get('confirmPassword')?.value;

  return password === confirmPassword
    ? null
    : {
      passwordMismatch: true
    };

}


// =====================================================
// COMPONENT
// =====================================================

@Component({

  selector: 'app-navbar',

  standalone: true,

  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    RouterLink,
    IonButton
  ],

  templateUrl: './navbar.html',

  styleUrls: ['./navbar.css']

})
export class Navbar
  implements OnInit, OnDestroy {


  // =====================================================
  // AUTH POPUPS
  // =====================================================

  showLogin = false;

  showRegister = false;

  loginForm!: FormGroup;

  registerForm!: FormGroup;

  loginError = '';

  registerError = '';

  isLoggingIn = false;

  isRegistering = false;

  enableBiometric = false;

  biometricAvailable = false;

  get biometricSignInEnabled(): boolean {
    return this.biometricService.isEnabled();
  }
  // =====================================================
  // USER
  // =====================================================

  isLoggedIn = false;
  isAdmin = false;

  username = '';

  profilePictureUrl: string | null = null;

  showUserMenu = false;
  showMobileMenu = false;



  // =====================================================
  // CREDITS
  // =====================================================

  availableCredits = 0;

  creditPercentage = 0;


  // =====================================================
  // CREDIT PRICING
  // =====================================================

  showCreditPricing = false;

  isLoadingCreditPricing = false;

  creditPricingError = '';

  creditPricing:
    CreditPricingResponseDto[] = [];


  // =====================================================
  // SUBSCRIPTION
  // =====================================================

  private usernameSubscription?:
    Subscription;

  private readonly authOpenHandler = (event: Event): void => {
    const mode = (event as CustomEvent<'login' | 'register'>).detail;
    if (mode === 'register') this.openRegister();
    else this.openLogin();
  };

  private readonly profilePictureUpdatedHandler = (event: Event): void => {
    this.profilePictureUrl = (event as CustomEvent<string | null>).detail ?? null;
  };


  // =====================================================
  // CONSTRUCTOR
  // =====================================================

  constructor(

    private fb: FormBuilder,

    private router: Router,

    private authService: AuthService,

    private creditService: CreditService,

    private biometricService: BiometricService

  ) { }


  // =====================================================
  // INIT
  // =====================================================

  ngOnInit(): void {

    window.addEventListener('blogsee:open-auth', this.authOpenHandler);
    window.addEventListener('blogsee:profile-picture-updated', this.profilePictureUpdatedHandler);
    this.profilePictureUrl = localStorage.getItem('profilePictureUrl');
    void this.refreshBiometricAvailability();


    // ===================================================
    // LOGIN FORM
    // ===================================================

    this.loginForm =
      this.fb.group({

        email: [
          '',
          [
            Validators.required,
            Validators.email
          ]
        ],

        password: [
          '',
          [
            Validators.required,
            Validators.minLength(6)
          ]
        ]

      });


    // ===================================================
    // REGISTER FORM
    // ===================================================

    this.registerForm =
      this.fb.group({

        username: [
          '',
          [
            Validators.required,
            Validators.minLength(3)
          ]
        ],

        email: [
          '',
          [
            Validators.required,
            Validators.email
          ]
        ],

        password: [
          '',
          [
            Validators.required,
            Validators.minLength(6),
            Validators.pattern(/^(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9\s]).+$/)
          ]
        ],

        confirmPassword: [
          '',
          [
            Validators.required
          ]
        ]

      }, {

        validators:
          passwordsMatchValidator

      });


    // ===================================================
    // RESTORE LOGIN
    // ===================================================

    this.username =
      this.authService.getUsername();


    this.isLoggedIn =
      this.authService.isLoggedIn();
    this.refreshAdminStatus();


    // ===================================================
    // LOAD CREDITS
    // ===================================================

    if (this.isLoggedIn) {

      this.getAvailableCredits();

    }


    // ===================================================
    // LISTEN FOR USERNAME CHANGES
    // ===================================================

    this.usernameSubscription =
      this.authService.username$
        .subscribe(
          (username: string) => {

            this.username =
              username;

            this.isLoggedIn =
              this.authService.isLoggedIn();
            this.refreshAdminStatus();


            console.log(
              'NAVBAR USER:',
              this.username
            );


            if (this.isLoggedIn) {

              this.getAvailableCredits();

            }

          }
        );

  }


  // =====================================================
  // LOGIN STATUS
  // =====================================================

  checkLoginStatus(): void {

    this.isLoggedIn =
      this.authService.isLoggedIn();

  }


  // =====================================================
  // OPEN LOGIN
  // =====================================================

  openLogin(): void {

    this.showLogin = true;

    this.showRegister = false;

    this.showMobileMenu = false;

    this.loginError = '';
    void this.refreshBiometricAvailability();

  }


  // =====================================================
  // OPEN REGISTER
  // =====================================================

  openRegister(): void {

    this.showRegister = true;

    this.showLogin = false;

    this.showMobileMenu = false;

    this.registerError = '';
    void this.refreshBiometricAvailability();

  }


  // =====================================================
  // CLOSE AUTH
  // =====================================================

  closeAuth(): void {

    this.showLogin = false;

    this.showRegister = false;

    this.authService.cancelPendingAuthUrl();

    this.loginError = '';

    this.registerError = '';

  }


  // =====================================================
  // SWITCH REGISTER
  // =====================================================

  switchToRegister(): void {

    this.showLogin = false;

    this.showRegister = true;

    this.loginError = '';

  }


  // =====================================================
  // SWITCH LOGIN
  // =====================================================

  switchToLogin(): void {

    this.showRegister = false;

    this.showLogin = true;

    this.registerError = '';

  }


  // =====================================================
  // LOGIN
  // =====================================================

  onLogin(): void {


    if (this.loginForm.invalid) {

      this.loginForm.markAllAsTouched();

      return;

    }

    this.loginError = '';

    this.isLoggingIn = true;


    const email =
      this.loginForm.get(
        'email'
      )?.value;


    const password =
      this.loginForm.get(
        'password'
      )?.value;


    this.authService
      .login(
        email,
        password
      )
      .subscribe({

        next: () => {
          this.isLoggingIn = false;
          this.finishLogin();
        },


        error: (error) => {

          this.isLoggingIn = false;

          this.loginError =
            error?.error?.message ||
            'Invalid email or password.';

        }

      });

  }

  private async refreshBiometricAvailability(): Promise<void> {
    try {
      this.biometricAvailable = await this.biometricService.checkAvailability();
    } catch (error) {
      console.error('Unable to check biometric availability:', error);
      this.biometricAvailable = false;
    }
  }

  async onBiometricLogin(): Promise<void> {
    if (this.isLoggingIn) {
      return;
    }

    this.loginError = '';
    this.isLoggingIn = true;

    try {
      const credentials =
        await this.biometricService.authenticateAndReadCredentials();
      await new Promise<void>((resolve, reject) => {
        this.authService
          .refreshToken(
            credentials.refreshToken,
            credentials.email,
            credentials.username
          )
          .subscribe({
          next: () => resolve(),
          error: reject,
        });
      });

      this.finishLogin();
    } catch (error) {
      if (
        error instanceof HttpErrorResponse &&
        (error.status === 401 || error.status === 403)
      ) {
        try {
          await this.biometricService.disable();
          this.loginError =
            'Your saved session expired or was revoked. Sign in with your email and password.';
        } catch (storageError) {
          console.error(
            'Unable to clear the expired biometric session:',
            storageError
          );
          this.loginError =
            'Your saved session expired. Sign in with your email and password.';
        }
      } else if (
        error instanceof BiometryError &&
        (error.code === BiometryErrorType.userCancel ||
          error.code === BiometryErrorType.userFallback ||
          error.code === BiometryErrorType.systemCancel ||
          error.code === BiometryErrorType.appCancel)
      ) {
        this.loginError =
          'Biometric sign-in was cancelled. Use your email and password instead.';
      } else {
        this.loginError =
          error instanceof Error
            ? error.message
            : 'Biometric sign-in failed. Use your email and password instead.';
      }
    } finally {
      this.isLoggingIn = false;
    }
  }

  private finishLogin(): void {
    this.isLoggedIn = true;
    this.showLogin = false;
    this.loginForm.reset();
    this.username = this.authService.getUsername();
    this.refreshAdminStatus();
    this.getAvailableCredits();
    this.completePendingAuthNavigation();
  }


  // =====================================================
  // PASSWORD ERROR MESSAGE
  // =====================================================

  getRegisterPasswordError(): string {
    const password = this.registerForm?.get('password');

    if (!password || (!password.touched && !password.dirty)) return '';
    if (password.hasError('required')) return 'Password is required.';
    if (password.hasError('minlength')) return 'Password must be at least 6 characters long.';
    if (password.hasError('pattern')) {
      return 'Password must include at least one uppercase letter, one number, and one special character.';
    }

    return '';
  }

  // =====================================================
  // REGISTER
  // =====================================================

  onRegister(): void {


    if (this.registerForm.invalid) {

      this.registerForm.markAllAsTouched();

      return;

    }


    this.registerError = '';

    this.isRegistering = true;


    const username =
      this.registerForm.get(
        'username'
      )?.value;


    const email =
      this.registerForm.get(
        'email'
      )?.value;


    const password =
      this.registerForm.get(
        'password'
      )?.value;


    this.authService
      .register(
        username,
        email,
        password
      )
      .subscribe({

        next: () => {
          void this.finishRegistration(password);
        },


        error: (error) => {

          this.isRegistering = false;

          this.registerError =
            error?.error?.message ||
            'Registration failed. Please try again.';

        }

      });

  }

  private async finishRegistration(password: string): Promise<void> {
    if (this.enableBiometric) {
      const refreshToken = this.authService.getRefreshToken();
      try {
        if (!refreshToken) {
          throw new Error('Registration did not return a refresh token.');
        }
        await this.biometricService.enable(
          refreshToken,
          password,
          this.authService.getEmail(),
          this.authService.getUsername()
        );
      } catch (error) {
        this.isRegistering = false;
        this.registerError =
          `Account created, but biometric sign-in could not be enabled. ${
            error instanceof Error
              ? error.message
              : 'Try again from a native device.'
          }`;
        return;
      }
    }

    this.isRegistering = false;
    this.isLoggedIn = true;
    this.username = this.authService.getUsername();
    this.refreshAdminStatus();
    this.showRegister = false;
    this.showLogin = false;
    this.showUserMenu = false;
    this.registerForm.reset();
    this.enableBiometric = false;
    this.getAvailableCredits();
    this.completePendingAuthNavigation();
  }
  
  // GET AVAILABLE CREDITS
  
  getAvailableCredits(): void {

    if (!this.authService.getToken()) {

      this.availableCredits = 0;

      this.creditPercentage = 0;

      return;

    }


    this.creditService
      .getCredits()
      .subscribe({

        next: (response) => {

          console.log(
            'AVAILABLE CREDITS RESPONSE:',
            response
          );


          const credits =
            Number(
              (response as any)?.data?.availableCredits ??
              (response as any)?.availableCredits ??
              0
            );


          this.availableCredits =
            credits;


          this.creditPercentage =
            Math.min(
              Math.max(
                credits,
                0
              ),
              100
            );


          localStorage.setItem(
            'availableCredits',
            String(
              credits
            )
          );

        },


        error: (error) => {

          console.error(
            'AVAILABLE CREDITS ERROR:',
            error
          );

        }

      });

  }

  private completePendingAuthNavigation(): void {
    const returnUrl = this.authService.consumePendingAuthUrl();
    if (returnUrl) {
      void this.router.navigateByUrl(returnUrl);
    }
  }





  // =====================================================
  // OPEN CREDIT PRICING
  // =====================================================

  openCreditPricing(): void {

    this.showCreditPricing = true;

    this.creditPricingError = '';

    this.creditPricing = [];

    this.getCreditPricing();

  }


  // =====================================================
  // CLOSE CREDIT PRICING
  // =====================================================

  closeCreditPricing(): void {

    this.showCreditPricing = false;

  }


  // =====================================================
  // GET CREDIT PRICING
  // =====================================================

  getCreditPricing(): void {


    this.isLoadingCreditPricing = true;

    this.creditPricingError = '';


    this.creditService
      .getCreditPricing()
      .subscribe({

        next: (
          response: any
        ) => {

          console.log(
            'CREDIT PRICING RESPONSE:',
            response
          );


          /*
           * Support:
           *
           * [
           *   {...}
           * ]
           *
           * OR:
           *
           * {
           *   data: [...]
           * }
           */

          let pricing: any[] = [];


          if (
            Array.isArray(response)
          ) {

            pricing =
              response;

          }
          else if (
            Array.isArray(
              response?.data
            )
          ) {

            pricing =
              response.data;

          }


          this.creditPricing =
            pricing;


          if (
            pricing.length === 0
          ) {

            this.creditPricingError =
              'Credit pricing is currently unavailable.';

          }
          else {

            this.creditPricingError =
              '';

          }


          this.isLoadingCreditPricing =
            false;

        },


        error: (error) => {

          console.error(
            'CREDIT PRICING ERROR:',
            error
          );


          this.creditPricing = [];

          this.isLoadingCreditPricing =
            false;


          if (
            error?.status === 401
          ) {

            this.creditPricingError =
              'You are not authorized to view credit pricing.';

          }
          else if (
            error?.status === 404
          ) {

            this.creditPricingError =
              'Credit pricing API was not found.';

          }
          else {

            this.creditPricingError =
              error?.error?.message ||
              'Unable to load credit pricing.';

          }

        }

      });

  }


  // =====================================================
  // USER MENU
  // =====================================================

  toggleUserMenu(): void {
    this.showUserMenu =
      !this.showUserMenu;

  }

  toggleMobileMenu(): void {
    this.showMobileMenu = !this.showMobileMenu;
  }

  closeMobileMenu(): void {
    this.showMobileMenu = false;
  }


  // =====================================================
  // OPEN PROFILE
  // =====================================================

  openProfile(): void {

    this.showUserMenu = false;
    this.showMobileMenu = false;

    this.router.navigate([
      '/user-dashboard'
    ]);

  }

  openPeopleSearch(): void {
    this.showUserMenu = false;
    this.showMobileMenu = false;
    void this.router.navigate(['/people']);
  }

  openPublicProfile(): void {
    this.showUserMenu = false;
    this.showMobileMenu = false;
    void this.router.navigate(['/userprofile']);
  }

  openAdminPanel(): void {
    this.showUserMenu = false;
    this.showMobileMenu = false;
    if (this.isAdmin) void this.router.navigate(['/admin/overview']);
  }

  private refreshAdminStatus(): void {
    try {
      const savedUser = JSON.parse(localStorage.getItem('user') || 'null');
      const user = savedUser?.data?.user ?? savedUser?.data?.User ?? savedUser?.data ??
        savedUser?.user ?? savedUser?.User ?? savedUser;
      const roles = user?.roles ?? user?.Roles;
      const role = user?.role ?? user?.Role ?? user?.userRole ?? user?.UserRole;
      this.isAdmin = Array.isArray(roles)
        ? roles.some((value: unknown) => String(value).toLowerCase() === 'admin')
        : String(role ?? '').toLowerCase() === 'admin';
    } catch {
      this.isAdmin = false;
    }
  }


  // =====================================================
  // LOGOUT
  // =====================================================

  logout(): void {

    this.authService.logout();

    this.profilePictureUrl = null;

    this.showMobileMenu = false;


    this.isLoggedIn =
      false;
    this.isAdmin = false;


    this.username =
      '';


    this.availableCredits =
      0;


    this.creditPercentage =
      0;


    this.creditPricing =
      [];


    this.showCreditPricing =
      false;


    this.showUserMenu =
      false;


    this.router.navigate([
      '/'
    ]);

  }


  // =====================================================
  // DESTROY
  // =====================================================

  ngOnDestroy(): void {

    window.removeEventListener('blogsee:open-auth', this.authOpenHandler);
    window.removeEventListener('blogsee:profile-picture-updated', this.profilePictureUpdatedHandler);

    if (
      this.usernameSubscription
    ) {

      this.usernameSubscription.unsubscribe();

    }

  }

}



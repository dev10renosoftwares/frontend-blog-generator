import {
  AfterViewInit,
  Component,
  DestroyRef,
  OnDestroy,
  OnInit,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Capacitor } from '@capacitor/core';
import { SplashScreen } from '@capacitor/splash-screen';
import { Router } from '@angular/router';
import { ResponsiveService } from '../core/services/responsive';

@Component({
  selector: 'app-home',
  standalone: true,
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class HomeComponent implements OnInit, AfterViewInit, OnDestroy {
  readonly showSplash = signal(false);

  private readonly destroyRef = inject(DestroyRef);
  private readonly router = inject(Router);
  private readonly responsive = inject(ResponsiveService);
  private splashTimer: ReturnType<typeof setTimeout> | undefined;

  ngOnInit(): void {
    const initialPath = this.router.url.split(/[?#]/, 1)[0]?.replace(/\/$/, '') || '/';

    if (initialPath !== '/' || this.hasShownWelcomeSplash()) {
      return;
    }

    this.responsive.screenSize$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((size) => {
        if (size !== 'desktop') {
          this.markWelcomeSplashShown();
          this.showSplash.set(true);
          this.clearTimer();
          this.splashTimer = setTimeout(() => {
            this.showSplash.set(false);
            this.splashTimer = undefined;
          }, 1900);
        }
      });
  }

  ngAfterViewInit(): void {
    if (Capacitor.isNativePlatform()) {
      void SplashScreen.hide();
    }
  }

  ngOnDestroy(): void {
    this.clearTimer();
  }

  private hasShownWelcomeSplash(): boolean {
    return sessionStorage.getItem('blogsee:welcome-splash-shown') === 'true';
  }

  private markWelcomeSplashShown(): void {
    sessionStorage.setItem('blogsee:welcome-splash-shown', 'true');
  }

  private clearTimer(): void {
    if (this.splashTimer !== undefined) {
      clearTimeout(this.splashTimer);
      this.splashTimer = undefined;
    }
  }
}
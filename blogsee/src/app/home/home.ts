import { Component, DestroyRef, OnDestroy, OnInit, inject, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';

import { ResponsiveService } from '../core/services/responsive';

@Component({
  selector: 'app-home',
  standalone: true,
  templateUrl: './home.html',
  styleUrl: './home.css'
})
export class HomeComponent implements OnInit, OnDestroy {
  readonly showSplash = signal(false);
  readonly splashVisibilityChange = output<boolean>();

  private readonly destroyRef = inject(DestroyRef);
  private readonly router = inject(Router);
  private readonly responsive = inject(ResponsiveService);
  private isHomeRoute = false;
  private screenSize: 'desktop' | 'tablet' | 'mobile' = 'desktop';
  private splashTimer: number | undefined;

  ngOnInit(): void {
    this.isHomeRoute = this.isHomeUrl(this.router.url);

    this.responsive.screenSize$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(size => {
        this.screenSize = size;
        this.updateSplash();
      });

    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(event => {
        this.isHomeRoute = this.isHomeUrl(event.urlAfterRedirects);
        this.updateSplash();
      });
  }

  ngOnDestroy(): void {
    this.clearTimer();
    this.setSplashVisible(false);
  }

  private isHomeUrl(url: string): boolean {
    const path = url.split(/[?#]/, 1)[0].replace(/\/$/, '') || '/';
    return path === '/';
  }

  private updateSplash(): void {
    if (!this.isHomeRoute || this.screenSize === 'desktop') {
      this.setSplashVisible(false);
      this.clearTimer();
      return;
    }

    if (this.showSplash()) return;

    this.setSplashVisible(true);
    this.splashTimer = window.setTimeout(() => {
      this.setSplashVisible(false);
      this.splashTimer = undefined;
    }, 1900);
  }

  private setSplashVisible(visible: boolean): void {
    this.showSplash.set(visible);
    queueMicrotask(() => this.splashVisibilityChange.emit(visible));
  }

  private clearTimer(): void {
    if (this.splashTimer !== undefined) {
      window.clearTimeout(this.splashTimer);
      this.splashTimer = undefined;
    }
  }
}

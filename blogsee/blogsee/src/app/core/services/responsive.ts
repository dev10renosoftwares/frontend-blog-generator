import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

import { ResponsiveModel } from '../../ServiceModels/v1/Responsive/responsive';

@Injectable({
  providedIn: 'root'
})
export class ResponsiveService {

  private screenSizeSubject =
    new BehaviorSubject<'desktop' | 'tablet' | 'mobile'>(
      this.getCurrentScreenSize()
    );

  screenSize$ = this.screenSizeSubject.asObservable();

  constructor() {

    window.addEventListener('resize', () => {
      this.updateScreenSize();
    });

  }

  private getCurrentScreenSize():
    'desktop' | 'tablet' | 'mobile' {

    const width = window.innerWidth;

    if (width <= 768) {
      return 'mobile';
    }

    if (width <= 1024) {
      return 'tablet';
    }

    return 'desktop';
  }

  private updateScreenSize(): void {

    const newSize = this.getCurrentScreenSize();

    if (newSize !== this.screenSizeSubject.value) {
      this.screenSizeSubject.next(newSize);
    }
  }

  getResponsiveValues(): ResponsiveModel {

    const responsive = new ResponsiveModel();

    const size = this.screenSizeSubject.value;

    if (size === 'mobile') {

      responsive.sidebarWidth = '0px';
      responsive.contentMarginLeft = '0px';
      responsive.pagePadding = '15px';

      responsive.navbarHeight = '68px';

      responsive.blogImageHeight = '180px';
      responsive.blogCardPadding = '14px';

      responsive.headingFontSize = '21px';
      responsive.bodyFontSize = '14px';

      responsive.bottomNavHeight = '70px';

      responsive.showSidebar = false;
      responsive.showBottomNav = true;

    }

    else if (size === 'tablet') {

      responsive.sidebarWidth = '180px';
      responsive.contentMarginLeft = '180px';
      responsive.pagePadding = '20px';

      responsive.navbarHeight = '68px';

      responsive.blogImageHeight = '180px';
      responsive.blogCardPadding = '16px';

      responsive.headingFontSize = '22px';
      responsive.bodyFontSize = '14px';

      responsive.bottomNavHeight = '0px';

      responsive.showSidebar = true;
      responsive.showBottomNav = false;

    }

    else {

      responsive.sidebarWidth = '220px';
      responsive.contentMarginLeft = '220px';
      responsive.pagePadding = '30px';

      responsive.navbarHeight = '68px';

      responsive.blogImageHeight = '175px';
      responsive.blogCardPadding = '18px';

      responsive.headingFontSize = '24px';
      responsive.bodyFontSize = '14px';

      responsive.bottomNavHeight = '0px';

      responsive.showSidebar = true;
      responsive.showBottomNav = false;
    }

    return responsive;
  }
}
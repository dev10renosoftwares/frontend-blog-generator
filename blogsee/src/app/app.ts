import { Component } from '@angular/core';
import { IonApp, IonRouterOutlet } from '@ionic/angular';
import { Navbar } from './shared/components/navbar/navbar';
import { AuthRequiredComponent } from './shared/components/auth-required/auth-required';
import { MobileBottomNavComponent } from './shared/components/mobile-bottom-nav/mobile-bottom-nav';
import{ HomeComponent } from './home/home';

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
export class AppComponent {}
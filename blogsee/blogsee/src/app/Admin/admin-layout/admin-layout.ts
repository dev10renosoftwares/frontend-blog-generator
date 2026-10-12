import { Component } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { IonContent } from '@ionic/angular';

@Component({
  selector: 'app-admin-layout',
  standalone: true,
  imports: [IonContent, RouterLink, RouterOutlet],
  templateUrl: './admin-layout.html',
  styleUrl: './admin-layout.css'
})
export class AdminLayoutComponent {}

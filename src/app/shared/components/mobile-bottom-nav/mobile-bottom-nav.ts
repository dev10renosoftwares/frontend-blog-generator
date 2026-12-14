import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { IonFooter, IonToolbar } from '@ionic/angular';

@Component({
  selector: 'app-mobile-bottom-nav',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, IonFooter, IonToolbar],
  templateUrl: './mobile-bottom-nav.html',
  styleUrl: './mobile-bottom-nav.css'
})
export class MobileBottomNavComponent {

}

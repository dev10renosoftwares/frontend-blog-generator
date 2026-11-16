import { Component } from '@angular/core';
import{IonContent} from '@ionic/angular';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-guidlines',
  imports: [IonContent, RouterLink],
  templateUrl: './guidlines.html',
  styleUrl: './guidlines.css',
})
export class Guidlines {
  goBack(): void {
    window.history.back();
  } 
}

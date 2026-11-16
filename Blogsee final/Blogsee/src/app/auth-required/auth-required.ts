import { Component } from '@angular/core';
import { AuthService } from '../core/services/auth';


@Component({
  selector: 'app-auth-required',
  standalone: true,
  imports: [],
  templateUrl: './auth-required.html',
  styleUrl: './auth-required.css'
})
export class AuthRequiredComponent {

 
  constructor(
    public authService: AuthService
  ) {}

  // open():void{
  //   this.showAuthRequired = this.authService.openAuthRequired();
  // }
  close(): void {
    this.authService.closeAuthRequired();
    this.authService.cancelPendingAuthUrl();
  }

  login(): void {

    this.authService.closeAuthRequired();
    window.dispatchEvent(new CustomEvent('blogsee:open-auth', { detail: 'login' }));

  }

  register(): void {

    this.authService.closeAuthRequired();
    window.dispatchEvent(new CustomEvent('blogsee:open-auth', { detail: 'register' }));

  }

}

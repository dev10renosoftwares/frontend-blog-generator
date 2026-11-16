import { IonContent } from '@ionic/angular';
import { Camera } from '@capacitor/camera';
import { Capacitor } from '@capacitor/core';
import { Component, OnInit } from '@angular/core';
import { CommonModule, Location } from '@angular/common';

import {
  FormsModule,
  ReactiveFormsModule,
  FormBuilder,
  FormGroup,
  Validators
} from '@angular/forms';

import { Router } from '@angular/router';

import { ProfileService } from '../services/updateprofile';
import { AuthService } from '../core/services/auth';

import { UserProfileDto } from '../ServiceModels/v1/Profile/UserProfileDto';
import { UpdateProfileRequestDto } from '../ServiceModels/v1/Profile/UpdateProfileRequestDto';
import { ChangePasswordRequestDto } from '../ServiceModels/v1/Profile/ChangePasswordRequestDto';
import { DeleteAccountRequestDto } from '../ServiceModels/v1/Profile/DeleteAccountRequestDto';

import { environment } from '../../environments/environment.development';

@Component({
  selector: 'app-update-profile',
  standalone: true,

  imports: [
    IonContent,
    CommonModule,
    FormsModule,

    ReactiveFormsModule
  ],

  templateUrl: './update-profile.html',
  styleUrls: ['./update-profile.css']
})

export class UpdateProfileComponent implements OnInit {

  // ============================================================
  // PROFILE DATA
  // ============================================================

  username: string = '';
  newUsername: string = '';
  email: string = '';

  profilePictureUrl: string | null = null;

  isLoadingProfile: boolean = false;


  // ============================================================
  // USERNAME
  // ============================================================

  isEditingUsername: boolean = false;
  isSavingUsername: boolean = false;


  // ============================================================
  // PROFILE PICTURE
  // ============================================================

  isUploadingPicture: boolean = false;
  isDeletingPicture: boolean = false;


  // ============================================================
  // PASSWORD
  // ============================================================

  showPasswordOverlay: boolean = false;
  isChangingPassword: boolean = false;

  passwordForm!: FormGroup;
  isNativeApp = Capacitor.isNativePlatform();

  // ============================================================
  // ACCOUNT
  // ============================================================

  isDeletingAccount: boolean = false;


  // ============================================================
  // CONSTRUCTOR
  // ============================================================

  constructor(
    private profileService: ProfileService,
    private authService: AuthService,
    private fb: FormBuilder,
    private router: Router,
    private location: Location
  ) { }


  // ============================================================
  // INITIALIZATION
  // ============================================================

  ngOnInit(): void {

    this.passwordForm = this.fb.group({

      oldPassword: [
        '',
        [
          Validators.required
        ]
      ],

      newPassword: [
        '',
        [
          Validators.required,
          Validators.minLength(6)
        ]
      ],

      confirmPassword: [
        '',
        [
          Validators.required
        ]
      ]

    });

    this.loadProfile();
  }


  // ============================================================
  // PASSWORD VALIDATION
  // ============================================================

  get passwordsAreSame(): boolean {

    const newPassword =
      this.passwordForm?.get('newPassword')?.value || '';

    const confirmPassword =
      this.passwordForm?.get('confirmPassword')?.value || '';

    return (
      newPassword !== '' &&
      confirmPassword !== '' &&
      newPassword === confirmPassword
    );
  }


  get passwordsDoNotMatch(): boolean {

    const newPassword =
      this.passwordForm?.get('newPassword')?.value || '';

    const confirmPassword =
      this.passwordForm?.get('confirmPassword')?.value || '';

    return (
      newPassword !== '' &&
      confirmPassword !== '' &&
      newPassword !== confirmPassword
    );
  }


  // ============================================================
  // LOAD PROFILE
  // ============================================================

  loadProfile(): void {


    if (!this.authService.isLoggedIn()) {

      console.log(
        'USER IS NOT LOGGED IN.'
      );

      this.router.navigate(['/']);

      return;
    }


    this.isLoadingProfile = true;


    this.profileService
      .getProfile()
      .then((response: UserProfileDto) => {

        // ========================================================
        // SUCCESS
        // ========================================================

        {

          console.log(
            'PROFILE API RESPONSE:',
            response
          );

          this.isLoadingProfile = false;


          if (!response) {

            console.error(
              'PROFILE RESPONSE IS EMPTY.'
            );

            alert(
              'Unable to load your profile.'
            );

            return;
          }


          // ======================================================
          // USERNAME
          // ======================================================

          this.username =
            response.userName || '';

          this.newUsername =
            this.username;


          // ======================================================
          // EMAIL
          // ======================================================

          this.email =
            response.email || '';


          // ======================================================
          // PROFILE PICTURE
          // ======================================================

          const savedPictureUrl = this.extractProfilePictureUrl(response);

          this.profilePictureUrl = null;

          if (savedPictureUrl) {
            this.setProfilePictureUrl(savedPictureUrl);
          }


          // ======================================================
          // UPDATE AUTH SERVICE
          // ======================================================

          if (this.username) {

            this.authService.updateStoredUsername(
              this.username
            );
          }


          // ======================================================
          // UPDATE LOCAL STORAGE - USERNAME
          // ======================================================

          if (this.username) {

            localStorage.setItem(
              'username',
              this.username
            );
          }


          // ======================================================
          // UPDATE LOCAL STORAGE - EMAIL
          // ======================================================

          if (this.email) {

            localStorage.setItem(
              'userEmail',
              this.email
            );
          }


          // ======================================================
          // UPDATE LOCAL STORAGE - CREDITS
          // ======================================================

          if (
            response.availableCredits !== undefined &&
            response.availableCredits !== null
          ) {

            localStorage.setItem(
              'availableCredits',
              String(response.availableCredits)
            );
          }


          // ======================================================
          // SAVE COMPLETE PROFILE
          // ======================================================

          localStorage.setItem(
            'user',
            JSON.stringify(response)
          );


          console.log(
            'USERNAME:',
            this.username
          );

          console.log(
            'EMAIL:',
            this.email
          );

          console.log(
            'AVAILABLE CREDITS:',
            response.availableCredits
          );

          console.log(
            'PROFILE PICTURE:',
            response.profilePictureUrl
          );

        }
      })
      .catch((error: any) => {

        this.isLoadingProfile = false;

        console.error(
          'GET PROFILE ERROR:',
          error
        );

        console.error(
          'HTTP STATUS:',
          error?.status
        );

        console.error(
          'ERROR BODY:',
          error?.error
        );


        /*
         * Only redirect when the final request is actually
         * unauthorized.
         *
         * The interceptor gets the first chance to refresh
         * the token before this error reaches the component.
         */

        if (error?.status === 401) {

          this.authService.logout();

          this.router.navigate(['/']);

          return;
        }


        alert(
          error?.error?.message ||
          'Unable to load your profile.'
        );

      });

  }


  // ============================================================
  // PROFILE PICTURE URL
  // ============================================================
  private buildProfilePictureUrl(
    pictureUrl: string | null | undefined
  ): string | null {
    const value = pictureUrl?.trim();

    if (!value) {
      return null;
    }

    const apiBase = new URL(environment.apiUrl);

    // The backend might return a complete URL.
    if (/^https?:\/\//i.test(value)) {
      const imageUrl = new URL(value);

      // "localhost" on an Android phone means the phone itself.
      // Use the API host configured for BlogSee instead.
      const loopbackHosts = ['localhost', '127.0.0.1', '0.0.0.0'];

      if (
        loopbackHosts.includes(imageUrl.hostname) &&
        !loopbackHosts.includes(apiBase.hostname)
      ) {
        imageUrl.protocol = apiBase.protocol;
        imageUrl.host = apiBase.host;
      }

      return imageUrl.toString();
    }

    // Relative image paths must load from the API server, not the app.
    const path = value.startsWith('/') ? value : `/${value}`;
    return new URL(path, apiBase.origin).toString();
  }

  private extractProfilePictureUrl(response: unknown): string | null {
    const pending: unknown[] = [response];

    while (pending.length > 0) {
      const current = pending.shift();

      if (!current || typeof current !== 'object') {
        continue;
      }

      const item = current as Record<string, unknown>;
      const url =
        item['profilePictureUrl'] ??
        item['ProfilePictureUrl'] ??
        item['pictureUrl'] ??
        item['PictureUrl'];

      if (typeof url === 'string' && url.trim()) {
        return url.trim();
      }

      // Handles API responses such as { data: { profilePictureUrl: "..." } }.
      pending.push(
        item['data'],
        item['profile'],
        item['user'],
        item['result']
      );
    }

    return null;
  }

  private setProfilePictureUrl(pictureUrl: string): boolean {
    const url = this.buildProfilePictureUrl(pictureUrl);

    if (!url) {
      return false;
    }

    // Change the URL each time so the browser doesn't show a cached old photo.
    const displayUrl = new URL(url);
    displayUrl.searchParams.set('t', String(Date.now()));

    this.profilePictureUrl = displayUrl.toString();
    return true;
  }


  // ============================================================
  // USERNAME EDIT
  // ============================================================

  editUsername(): void {

    this.newUsername =
      this.username;

    this.isEditingUsername =
      true;
  }


  cancelUsernameEdit(): void {

    this.newUsername =
      this.username;

    this.isEditingUsername =
      false;
  }


  // ============================================================
  // SAVE USERNAME
  // ============================================================

  saveUsername(): void {

    const username =
      this.newUsername.trim();


    // ==========================================================
    // VALIDATION
    // ==========================================================

    if (!username) {

      alert(
        'Username cannot be empty.'
      );

      return;
    }


    if (username.length < 3) {

      alert(
        'Username must contain at least 3 characters.'
      );

      return;
    }


    if (username === this.username) {

      this.isEditingUsername =
        false;

      return;
    }


    // ==========================================================
    // PREVENT DOUBLE CLICK
    // ==========================================================

    if (this.isSavingUsername) {

      return;
    }


    this.isSavingUsername =
      true;


    // ==========================================================
    // BUILD DTO
    // ==========================================================

    const request: UpdateProfileRequestDto = {

      userName: username

    };


    // ==========================================================
    // CALL API
    // ==========================================================

    this.profileService
      .updateProfile(request)
      .subscribe({

        // ========================================================
        // SUCCESS
        // ========================================================

        next: (response: unknown) => {

          console.log(
            'UPDATE PROFILE RESPONSE:',
            response
          );


          /*
           * The backend does not return the updated username.
           *
           * We already know the username because it is the
           * username that we sent in the request.
           */

          this.username =
            username;

          this.newUsername =
            username;

          this.isEditingUsername =
            false;


          // ======================================================
          // UPDATE AUTH SERVICE
          // ======================================================

          this.authService.updateStoredUsername(
            username
          );


          // ======================================================
          // UPDATE LOCAL STORAGE
          // ======================================================

          localStorage.setItem(
            'username',
            username
          );


          // ======================================================
          // UPDATE SAVED USER OBJECT
          // ======================================================

          const savedUser =
            localStorage.getItem('user');


          if (savedUser) {

            try {

              const user =
                JSON.parse(savedUser);

              user.userName =
                username;

              localStorage.setItem(
                'user',
                JSON.stringify(user)
              );

            }
            catch {

              console.warn(
                'Could not update saved user object.'
              );

            }

          }


          this.isSavingUsername =
            false;


          alert(
            'Username updated successfully.'
          );

        },


        // ========================================================
        // ERROR
        // ========================================================

        error: (error: any) => {

          console.error(
            'UPDATE USERNAME ERROR:',
            error
          );


          this.isSavingUsername =
            false;


          if (error?.status === 400) {

            alert(
              error?.error?.message ||
              'Invalid username.'
            );

          }

          else if (error?.status === 401) {

            this.authService.logout();

            this.router.navigate(['/']);

          }

          else {

            alert(
              error?.error?.message ||
              'Unable to update username.'
            );

          }

        }

      });

  }


  // ============================================================
  // PROFILE PICTURE - FILE SELECT
  // ============================================================

  onProfilePictureSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (file) {
      this.processProfilePicture(file, input);
    }
  }

  async chooseProfilePicture(source: 'camera' | 'gallery'): Promise<void> {
    try {
      let webPath: string | undefined;

      if (source === 'camera') {
        const photo = await Camera.takePhoto({ quality: 85 });
        webPath = photo.webPath;
      } else {
        const selection = await Camera.chooseFromGallery({ quality: 85 });
        webPath = selection.results[0]?.webPath;
      }

      // The user may close the picker without selecting a picture.
      if (!webPath) return;

      const response = await fetch(webPath);
      const blob = await response.blob();

      const file = new File(
        [blob],
        'profile-picture.jpg',
        { type: blob.type || 'image/jpeg' }
      );

      this.processProfilePicture(file);
    } catch (error) {
      console.error('Could not open the camera or gallery:', error);
      alert('Could not open the camera or gallery. Check the app permissions and try again.');
    }
  }

  private processProfilePicture(
    file: File,
    input?: HTMLInputElement
  ): void {
    if (!file.type.startsWith('image/')) {
      alert('Please select an image file.');
      if (input) input.value = '';
      return;
    }

    const maxSize = 5 * 1024 * 1024;

    if (file.size > maxSize) {
      alert('Profile picture must be smaller than 5 MB.');
      if (input) input.value = '';
      return;
    }

    this.uploadProfilePicture(file, input);
  }


  // ============================================================
  // UPLOAD PROFILE PICTURE
  // ============================================================

 private uploadProfilePicture(
  file: File,
  input?: HTMLInputElement
): void {
  if (this.isUploadingPicture) {
    return;
  }

  this.isUploadingPicture = true;

  this.profileService.uploadProfilePicture(file).subscribe({
    next: (response: unknown) => {
      console.log('UPLOAD PICTURE RESPONSE:', response);

      const returnedUrl = this.extractProfilePictureUrl(response);

      // Most upload APIs return the new picture URL here.
      if (returnedUrl && this.setProfilePictureUrl(returnedUrl)) {
        this.isUploadingPicture = false;
        if (input) input.value = '';
        alert('Profile picture updated successfully.');
        return;
      }

      // Some APIs return only a success message from the upload.
      // In that case, reload the profile to get its saved picture URL.
      this.profileService.getProfile().then(
        (profileResponse: unknown) => {
          const profileUrl =
            this.extractProfilePictureUrl(profileResponse);

          this.isUploadingPicture = false;
          if (input) input.value = '';

          if (!profileUrl || !this.setProfilePictureUrl(profileUrl)) {
            console.error(
              'Upload succeeded, but no profile picture URL was found:',
              profileResponse
            );
            alert(
              'The picture uploaded, but the profile response did not include its URL.'
            );
            return;
          }

          alert('Profile picture updated successfully.');
        },

        (error: unknown) => {
          console.error(
            'Could not reload the profile after uploading the picture:',
            error
          );
          this.isUploadingPicture = false;
          if (input) input.value = '';
          alert(
            'The picture uploaded, but BlogSee could not reload the profile picture.'
          );
        }
      );
    },

    error: (error: any) => {
      console.error('UPLOAD PROFILE PICTURE ERROR:', error);

      this.isUploadingPicture = false;
      if (input) input.value = '';

      if (error?.status === 401) {
        this.authService.logout();
        this.router.navigate(['/']);
      } else if (error?.status === 400) {
        alert(error?.error?.message || 'Invalid profile picture.');
      } else {
        alert(
          error?.error?.message ||
          'Unable to upload profile picture.'
        );
      }
    }
  });
}


  // ============================================================
  // PROFILE PICTURE - REMOVE
  // ============================================================

  deleteProfilePicture(): void {

    if (this.isDeletingPicture) {

      return;
    }


    if (!this.profilePictureUrl) {

      alert(
        'You do not have a profile picture.'
      );

      return;
    }


    const confirmed =
      confirm(
        'Are you sure you want to remove your profile picture?'
      );


    if (!confirmed) {

      return;
    }


    this.isDeletingPicture =
      true;


    this.profileService
      .deleteProfilePicture()
      .subscribe({

        // ========================================================
        // SUCCESS
        // ========================================================

        next: (response: unknown) => {

          console.log(
            'DELETE PICTURE RESPONSE:',
            response
          );


          this.profilePictureUrl =
            null;

          this.isDeletingPicture =
            false;


          alert(
            'Profile picture removed successfully.'
          );


          /*
           * Reload profile so all profile data
           * stays synchronized.
           */

          this.loadProfile();

        },


        // ========================================================
        // ERROR
        // ========================================================

        error: (error: any) => {

          console.error(
            'DELETE PROFILE PICTURE ERROR:',
            error
          );


          this.isDeletingPicture =
            false;


          if (error?.status === 401) {

            this.authService.logout();

            this.router.navigate(['/']);

          }

          else {

            alert(
              error?.error?.message ||
              'Unable to remove profile picture.'
            );

          }

        }

      });

  }


  // ============================================================
  // PASSWORD MODAL
  // ============================================================

  openPasswordOverlay(): void {

    this.passwordForm.reset();

    this.showPasswordOverlay =
      true;
  }


  closePasswordOverlay(): void {

    if (this.isChangingPassword) {

      return;
    }


    this.showPasswordOverlay =
      false;

    this.passwordForm.reset();

  }


  // ============================================================
  // CHANGE PASSWORD
  // ============================================================

  savePassword(): void {

    if (this.isChangingPassword) {

      return;
    }


    // ==========================================================
    // FORM VALIDATION
    // ==========================================================

    if (this.passwordForm.invalid) {

      this.passwordForm.markAllAsTouched();

      return;
    }


    const currentPassword =
      this.passwordForm
        .get('oldPassword')
        ?.value || '';


    const newPassword =
      this.passwordForm
        .get('newPassword')
        ?.value || '';


    const confirmNewPassword =
      this.passwordForm
        .get('confirmPassword')
        ?.value || '';


    // ==========================================================
    // OLD AND NEW PASSWORD CANNOT BE SAME
    // ==========================================================

    if (
      currentPassword === newPassword
    ) {

      alert(
        'New password must be different from your current password.'
      );

      return;
    }


    // ==========================================================
    // CONFIRM PASSWORD
    // ==========================================================

    if (
      newPassword !== confirmNewPassword
    ) {

      alert(
        'New password and confirm password do not match.'
      );

      return;
    }


    // ==========================================================
    // BUILD DTO
    // ==========================================================

    const request: ChangePasswordRequestDto = {

      currentPassword:
        currentPassword,

      newPassword:
        newPassword,

      confirmNewPassword:
        confirmNewPassword

    };


    // ==========================================================
    // CHANGE PASSWORD
    // ==========================================================

    this.isChangingPassword =
      true;


    this.profileService
      .changePassword(request)
      .subscribe({

        // ========================================================
        // SUCCESS
        // ========================================================

        next: (response: unknown) => {

          console.log(
            'CHANGE PASSWORD RESPONSE:',
            response
          );


          this.isChangingPassword =
            false;

          this.showPasswordOverlay =
            false;

          this.passwordForm.reset();


          alert(
            'Password changed successfully.'
          );

        },


        // ========================================================
        // ERROR
        // ========================================================

        error: (error: any) => {

          console.error(
            'CHANGE PASSWORD ERROR:',
            error
          );


          this.isChangingPassword =
            false;


          if (error?.status === 400) {

            alert(
              error?.error?.message ||
              'The current password is incorrect or the password data is invalid.'
            );

          }

          else if (error?.status === 401) {

            this.authService.logout();

            this.router.navigate(['/']);

          }

          else if (error?.status === 500) {

            alert(
              'The server encountered an error while changing the password.'
            );

          }

          else {

            alert(
              error?.error?.message ||
              'Unable to change password.'
            );

          }

        }

      });

  }


  // ============================================================
  // DELETE ACCOUNT
  // ============================================================

  deleteAccount(): void {

    if (this.isDeletingAccount) {

      return;
    }


    const confirmed =
      confirm(
        'Are you sure you want to permanently delete your account? This action cannot be undone.'
      );


    if (!confirmed) {

      return;
    }


    const reason =
      prompt(
        'Please enter a reason for deleting your account:'
      );


    if (reason === null) {

      return;
    }


    // ==========================================================
    // BUILD DTO
    // ==========================================================

    const request: DeleteAccountRequestDto = {

      reason:
        reason.trim()

    };


    // ==========================================================
    // DELETE ACCOUNT
    // ==========================================================

    this.isDeletingAccount =
      true;


    this.profileService
      .deleteAccount(request)
      .subscribe({

        // ========================================================
        // SUCCESS
        // ========================================================

        next: (response: unknown) => {

          console.log(
            'DELETE ACCOUNT RESPONSE:',
            response
          );


          this.isDeletingAccount =
            false;


          alert(
            'Your account has been deleted successfully.'
          );


          this.authService.logout();

          this.router.navigate(['/']);

        },


        // ========================================================
        // ERROR
        // ========================================================

        error: (error: any) => {

          console.error(
            'DELETE ACCOUNT ERROR:',
            error
          );


          this.isDeletingAccount =
            false;


          if (error?.status === 401) {

            this.authService.logout();

            this.router.navigate(['/']);

          }

          else {

            alert(
              error?.error?.message ||
              'Unable to delete your account.'
            );

          }

        }

      });

  }


  // ============================================================
  // IMAGE ERROR
  // ============================================================

  onProfileImageError(): void {

    console.error(
      'Profile picture could not be loaded:',
      this.profilePictureUrl
    );


    this.profilePictureUrl =
      null;
  }


  // ============================================================
  // BACK BUTTON
  // ============================================================

  goBack(): void {

    this.location.back();

  }

}


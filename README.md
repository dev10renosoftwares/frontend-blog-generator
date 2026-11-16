BlogSee
BlogSee is an Angular and Ionic app for discovering, generating, publishing, and managing blog posts. It can run in a web browser or as an Android app using Capacitor.
Features
- Browse the public blog feed and view individual posts
- Generate, edit, manage, and publish blog posts through the connected AI blog API
- Like, comment on, and save posts
- Search for people, view profiles, and follow or unfollow users
- View followers, following lists, and profile activity
- Update profile details and profile pictures
- View notifications, send feedback, and raise support queries
- Access credits and top-up/payment screens
- Use administrator pages for users, blogs, approvals, payments, feedback, issues, and plans
Some features require the BlogSee API server. The backend is not included in this frontend project.
Technology
- Angular 22 and TypeScript
- Ionic Angular 9
- Capacitor 8 for Android
- RxJS and Angular HTTP client
- Font Awesome
Requirements
- Node.js and npm
- A running BlogSee API server
- Android Studio and an Android SDK to build or run the Android app
Install the project dependencies from the project root:
npm install
Configure the API
Set the API base URL in src/environments/environment.development.ts:
export const environment = {
  production: false,
  apiUrl: 'http://YOUR_API_HOST:5229/api/v1'
};
Replace YOUR_API_HOST with the host name or IP address of your API server.

For a phone connected to your development computer, use the computer’s reachable Wi-Fi or LAN address. The phone and computer must be on the same network, and the API server must accept connections from other devices. Don’t use localhost for a physical phone: on the phone, it refers to the phone itself.

The backend must also allow the app’s WebView origin in its CORS policy. The current Capacitor configuration allows mixed content for development with an HTTP API. Use HTTPS for production and review that setting before release.
Run in a browser
Start the Angular development server:
npm start
Open http://localhost:4200/ in your browser.
Build the web app
npm run build
For a development build:
npm run build -- --configuration development
The build output is written under dist/blogsee/browser.
Run on Android with Capacitor
Build the web app, sync it to the Android project, and run it:
npm run build -- --configuration development
npx cap sync android
npx cap run android
To open the native project in Android Studio:
npx cap open android
Repeat the build and npx cap sync android steps after changing the frontend or API address. Capacitor bundles the web files into the Android app; restarting an installed app does not update those files.
Create or update the Android app icon
Install the Capacitor assets generator:
npm install @capacitor/assets --save-dev
Add a square PNG icon at least 1024 × 1024 pixels to an assets/ folder at the project root. The generator accepts icon-only.png and, for adaptive Android icons, icon-foreground.png and icon-background.png.

Generate and sync the icons:
npx capacitor-assets generate --android
npx cap sync android
Tests
Run the configured test command:
npm test
Main project folders
src/app/                 Angular pages, components, routes, and services
src/environments/        API environment configuration
public/                  Static web assets
android/                 Native Android project managed by Capacitor
Troubleshooting
- The blog feed is empty on Android: Check that the API URL is reachable from the phone, the backend is running, both devices are on the same network when using a LAN address, and the backend CORS policy allows the app’s origin.
- Changes don’t appear in the installed app: Rebuild the Angular app, run npx cap sync android, then rerun or reinstall the app.
- The API works in a browser but not on a phone: Check that the API URL isn’t localhost, the computer’s firewall allows the API port, and the backend listens on the network interface rather than only loopback.
- The Android build doesn’t open: Open the android/ project in Android Studio and sync the Gradle project. Android Studio and the Android SDK must be installed.

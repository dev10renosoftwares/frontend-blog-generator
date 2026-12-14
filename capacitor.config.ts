import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'www.BlogSee.com',
  appName: 'BlogSee',
  webDir: 'dist/blogsee/browser',

android: {
  allowMixedContent: true
},
plugins: {
    SplashScreen: {
      launchShowDuration: 0,
      backgroundColor: "#ffffff", // Change this to match your animated screen's background
      showSpinner: false
    }
  }
};

export default config;

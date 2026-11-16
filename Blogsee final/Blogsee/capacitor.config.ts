import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'www.BlogSee.com',
  appName: 'BlogSee',
  webDir: 'dist/blogsee/browser',

android: {
  allowMixedContent: true
}

};

export default config;

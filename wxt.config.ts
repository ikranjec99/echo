import { defineConfig } from 'wxt';

export default defineConfig({
  modules: ['@wxt-dev/module-react'],
  // Firefox defaults to MV2 in WXT, but MV2 is deprecated there — target MV3 everywhere.
  manifestVersion: 3,
  manifest: {
    name: 'Echo',
    description: 'A local, open-source HTTP request interceptor.',
    permissions: [
      'declarativeNetRequestWithHostAccess',
      'storage',
      'userScripts',
    ],
    host_permissions: ['<all_urls>'],
    icons: {
      16: 'icon/icon-16.png',
      32: 'icon/icon-32.png',
      48: 'icon/icon-48.png',
      128: 'icon/icon-128.png',
    },
    action: {
      default_icon: {
        16: 'icon/icon-16.png',
        32: 'icon/icon-32.png',
        48: 'icon/icon-48.png',
        128: 'icon/icon-128.png',
      },
    },
  },
  hooks: {
    'build:manifestGenerated'(wxt, manifest) {
      if (wxt.config.browser !== 'firefox') return;

      // `userScripts` is Chrome-only. The popup feature-detects the API and
      // degrades JS injection gracefully when it is missing.
      manifest.permissions = manifest.permissions?.filter(
        (permission) => permission !== 'userScripts',
      );

      // A stable add-on ID so temporary installs keep their identity and the
      // manifest stays warning-free. `strict_min_version` reflects that the
      // MAIN-world content script (delay/mock) needs Firefox 128+.
      (manifest as { browser_specific_settings?: Record<string, unknown> })
        .browser_specific_settings = {
        gecko: { id: 'echo-extension@localhost', strict_min_version: '128.0' },
      };
    },
  },
});

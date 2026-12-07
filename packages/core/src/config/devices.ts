import { devices, type PlaywrightTestOptions } from '@playwright/test';

type DeviceOptions = Partial<PlaywrightTestOptions> & { defaultBrowserType?: 'chromium' | 'firefox' | 'webkit' };

/** The five device profiles of the browser matrix. Projects are generated from this list. */
export const DEVICE_NAMES = ['chromium', 'firefox', 'webkit', 'pixel-7', 'iphone-14'] as const;
export type DeviceName = (typeof DEVICE_NAMES)[number];

export const DEVICE_PROFILES: Record<DeviceName, { label: string; use: DeviceOptions }> = {
  chromium: { label: 'Desktop Chromium', use: devices['Desktop Chrome'] },
  firefox: { label: 'Desktop Firefox', use: devices['Desktop Firefox'] },
  webkit: { label: 'Desktop WebKit', use: devices['Desktop Safari'] },
  'pixel-7': { label: 'Pixel 7 (emulated)', use: devices['Pixel 7'] },
  'iphone-14': { label: 'iPhone 14 (emulated)', use: devices['iPhone 14'] },
};

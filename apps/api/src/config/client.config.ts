import { registerAs } from '@nestjs/config';

// client.config.ts
export default registerAs('client', () => ({
  adminUrl: process.env.ADMIN_URL?.trim(),
  warrantyActivationUrl: process.env.CLIENT_WARRANTY_ACTIVATION_URL?.trim(),
  warrantyLookupUrl: process.env.CLIENT_WARRANTY_LOOKUP_URL?.trim(),
  warrantyTrackingUrl: process.env.CLIENT_WARRANTY_TRACKING_URL?.trim(),
  nominatimBaseUrl:
    process.env.NOMINATIM_BASE_URL || 'https://nominatim.openstreetmap.org',
  nominatimUserAgent:
    process.env.NOMINATIM_USER_AGENT || 'warranty-management-base/1.0',
}));

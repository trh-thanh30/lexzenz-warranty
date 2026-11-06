import { envSchema } from '@/config/env.validation';

const requiredEnvironment = {
  DATABASE_URL: 'postgresql://localhost:5432/test',
  EMAIL_FROM: 'admin@example.com',
  JWT_ACCESS_SECRET: 'test-access-secret',
  JWT_REFRESH_SECRET: 'test-refresh-secret',
  JWT_SECRET: 'test-secret',
  REDIS_URL: 'redis://localhost:6379',
  SMTP_PASS: 'test-password',
  SMTP_USER: 'admin@example.com',
};

describe('client warranty activation URL environment validation', () => {
  it('accepts a valid customer-facing activation URL', () => {
    const result = envSchema.safeParse({
      ...requiredEnvironment,
      CLIENT_WARRANTY_ACTIVATION_URL:
        'https://portal.example.com/vi/bao-hanh/kich-hoat',
    });

    expect(result.success).toBe(true);
  });

  it('rejects an invalid activation URL at startup', () => {
    const result = envSchema.safeParse({
      ...requiredEnvironment,
      CLIENT_WARRANTY_ACTIVATION_URL: 'not-a-url',
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            path: ['CLIENT_WARRANTY_ACTIVATION_URL'],
          }),
        ]),
      );
    }
  });
});

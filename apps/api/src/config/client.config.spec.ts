import clientConfig from '@/config/client.config';

describe('clientConfig customer-facing URLs', () => {
  afterEach(() => jest.restoreAllMocks());

  it('reads and trims the configured URL without changing its route', () => {
    jest.replaceProperty(process, 'env', {
      ...process.env,
      CLIENT_WARRANTY_LOOKUP_URL:
        ' https://portal.example.com/vi/warranty/lookup ',
    });
    expect(clientConfig().warrantyLookupUrl).toBe(
      'https://portal.example.com/vi/warranty/lookup',
    );
  });

  it('does not silently substitute a hardcoded domain when missing', () => {
    const environment = { ...process.env };
    delete environment.CLIENT_WARRANTY_LOOKUP_URL;
    jest.replaceProperty(process, 'env', environment);
    expect(clientConfig().warrantyLookupUrl).toBeUndefined();
  });

  it('reads and trims the configured warranty activation URL', () => {
    jest.replaceProperty(process, 'env', {
      ...process.env,
      CLIENT_WARRANTY_ACTIVATION_URL:
        ' https://portal.example.com/vi/bao-hanh/kich-hoat ',
    });

    expect(clientConfig().warrantyActivationUrl).toBe(
      'https://portal.example.com/vi/bao-hanh/kich-hoat',
    );
  });

  it('does not silently substitute an activation URL when missing', () => {
    const environment = { ...process.env };
    delete environment.CLIENT_WARRANTY_ACTIVATION_URL;
    jest.replaceProperty(process, 'env', environment);

    expect(clientConfig().warrantyActivationUrl).toBeUndefined();
  });

  it('reads the customer-facing activation request tracking URL', () => {
    jest.replaceProperty(process, 'env', {
      ...process.env,
      CLIENT_WARRANTY_TRACKING_URL:
        ' https://portal.example.com/vi/warranty/track ',
    });

    expect(clientConfig().warrantyTrackingUrl).toBe(
      'https://portal.example.com/vi/warranty/track',
    );
  });
});

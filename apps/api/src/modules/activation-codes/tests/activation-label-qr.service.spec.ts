import clientConfig from '@/config/client.config';
import { ActivationLabelQrService } from '@/modules/activation-codes/services/activation-label-qr.service';
import type { ConfigType } from '@nestjs/config';

describe('ActivationLabelQrService', () => {
  const createService = (warrantyActivationUrl?: string) =>
    new ActivationLabelQrService({
      warrantyActivationUrl,
    } as ConfigType<typeof clientConfig>);

  it('builds a customer activation URL with a normalized code fragment', () => {
    const service = createService(
      'https://portal.example.com/vi/bao-hanh/kich-hoat?source=label',
    );

    expect(service.buildActivationUrl(' sp-abcd1234 ')).toBe(
      'https://portal.example.com/vi/bao-hanh/kich-hoat?source=label#code=SP-ABCD1234',
    );
  });

  it('replaces a configured fragment instead of appending duplicate state', () => {
    const service = createService(
      'https://portal.example.com/vi/bao-hanh/kich-hoat#old-fragment',
    );

    expect(service.buildActivationUrl('SP-ABCD1234')).toBe(
      'https://portal.example.com/vi/bao-hanh/kich-hoat#code=SP-ABCD1234',
    );
  });

  it('rejects an activation code that is unsafe to embed', () => {
    const service = createService(
      'https://portal.example.com/vi/bao-hanh/kich-hoat',
    );

    expect(() => service.buildActivationUrl('SP-ABC<script>')).toThrow(
      'ACTIVATION_CODE_QR_CODE_INVALID',
    );
  });

  it('requires an explicitly configured customer activation URL', () => {
    const service = createService();

    expect(() => service.buildActivationUrl('SP-ABCD1234')).toThrow(
      'CLIENT_WARRANTY_ACTIVATION_URL_REQUIRED',
    );
  });

  it('creates deterministic inline SVG without an external image URL', async () => {
    const service = createService(
      'https://portal.example.com/vi/bao-hanh/kich-hoat',
    );

    const first = await service.createSvg('SP-ABCD1234');
    const second = await service.createSvg('SP-ABCD1234');

    expect(first).toBe(second);
    expect(first).toContain('<svg');
    expect(first).toContain('viewBox=');
    expect(first).not.toContain('<image');
    expect(first).not.toContain('http://www.w3.org/1999/xlink');
  });

  it('applies a supported foreground color to a square QR', async () => {
    const service = createService(
      'https://portal.example.com/vi/bao-hanh/kich-hoat',
    );

    const svg = await service.createSvg('SP-ABCD1234', {
      foregroundColor: '#B91C1C',
      qrSizeMm: null,
      qrStyle: 'SQUARE',
      showActivationCode: true,
      showExpiryDate: true,
      showScanInstruction: true,
    });

    expect(svg).toContain('data-module-shape="square"');
    expect(svg).toContain('fill="#B91C1C"');
    expect(svg).not.toContain('stroke=');
  });

  it('rounds data modules while keeping function modules square', async () => {
    const service = createService(
      'https://portal.example.com/vi/bao-hanh/kich-hoat',
    );

    const svg = await service.createSvg('SP-ABCD1234', {
      foregroundColor: '#1D4ED8',
      qrSizeMm: null,
      qrStyle: 'ROUNDED',
      showActivationCode: true,
      showExpiryDate: true,
      showScanInstruction: true,
    });

    expect(svg).toContain('data-module-shape="rounded"');
    expect(svg).toContain('a0.2 0.2');
    expect(svg).toContain('fill="#1D4ED8"');
    expect(svg).not.toContain('stroke=');
    expect(svg).not.toContain('stroke-linecap=');
    expect(svg).not.toContain('<image');
  });
});

import { ActivationLabelTemplateService } from '@/modules/activation-codes/services/activation-label-template.service';
import {
  DEFAULT_ACTIVATION_LABEL_HEIGHT_MM,
  DEFAULT_ACTIVATION_LABEL_WIDTH_MM,
} from '@repo/shared/constants';
import { resolveActivationLabelLayout } from '@repo/shared/utils';

describe('ActivationLabelTemplateService', () => {
  const service = new ActivationLabelTemplateService();
  const batch = {
    expiresAt: new Date('2027-02-28T00:00:00Z'),
  };
  const createLabels = (count: number) =>
    Array.from({ length: count }, (_, i) => ({
      code: `SP-${i}`,
      qrSvg: `<svg data-code="SP-${i}" viewBox="0 0 10 10"></svg>`,
    }));
  const defaultLabelsPerPage = resolveActivationLabelLayout({
    labelHeightMm: DEFAULT_ACTIVATION_LABEL_HEIGHT_MM,
    labelWidthMm: DEFAULT_ACTIVATION_LABEL_WIDTH_MM,
  }).labelsPerPage;

  it.each([
    [1, 1],
    [defaultLabelsPerPage, 1],
    [defaultLabelsPerPage + 1, 2],
    [1000, 16],
  ])('creates %s labels across %s A4 sheets', (count, pages) => {
    const html = service.render(batch, createLabels(count), {
      labelHeightMm: 16.9,
      labelType: 'QR',
      labelWidthMm: 45.7,
    });
    expect(html.match(/class="sheet"/g) ?? []).toHaveLength(pages);
    expect(html.match(/class="label label--/g) ?? []).toHaveLength(count);
    expect(html.match(/class="label-qr"/g) ?? []).toHaveLength(count);
  });

  it('keeps the default 45.7 x 16.9 mm layout at 64 labels per sheet', () => {
    const html = service.render(batch, createLabels(1));

    expect(html).toContain('grid-template-columns:repeat(4,45.7mm)');
    expect(html).toContain('grid-template-rows:repeat(16,16.9mm)');
    expect(html).toContain('.label{width:45.7mm;height:16.9mm');
    expect(html).not.toContain('SKU:');
  });

  it('keeps text inset from precut edges without moving label boundaries', () => {
    const defaultHtml = service.render(batch, createLabels(1));
    const compactHtml = service.render(batch, createLabels(1), {
      labelHeightMm: 12,
      labelWidthMm: 30,
    });

    expect(defaultHtml).toContain('padding:2mm 3mm');
    expect(compactHtml).toContain('padding:1.4mm 2.1mm');
    expect(defaultHtml).toContain('.label{width:45.7mm;height:16.9mm');
    expect(compactHtml).toContain('.label{width:30mm;height:12mm');
  });

  it('uses a custom label size and recalculates labels per A4 sheet', () => {
    const html = service.render(batch, createLabels(53), {
      labelHeightMm: 20,
      labelWidthMm: 40,
    });

    expect(html.match(/class="sheet"/g) ?? []).toHaveLength(2);
    expect(html).toContain('grid-template-columns:repeat(4,40mm)');
    expect(html).toContain('grid-template-rows:repeat(13,20mm)');
    expect(html).toContain('.label{width:40mm;height:20mm');
  });

  it('renders an inline QR beside human-readable activation details', () => {
    const html = service.render(
      batch,
      [
        {
          code: 'SP-ABCDEF1234567890',
          qrSvg:
            '<svg data-code="SP-ABCDEF1234567890" viewBox="0 0 33 33"><path d="M0 0h1v1H0z"/></svg>',
        },
      ],
      {
        labelHeightMm: 16.9,
        labelType: 'QR',
        labelWidthMm: 45.7,
      },
    );

    expect(html).toContain('class="label-qr"');
    expect(html).toContain('data-code="SP-ABCDEF1234567890"');
    expect(html).not.toContain('Mã kích hoạt bảo hành');
    expect(html).toMatch(
      /<b data-fit-text data-min-font-size="4" style="font-size:[\d.]+pt">SP-ABCDEF1<wbr>234567890<\/b>/,
    );
    expect(html).toContain('Quét QR để kích hoạt');
    expect(html).toContain('Kích hoạt trước 28/2/27');
    expect(html).not.toContain('Camera hành trình');
    expect(html).not.toContain('<img');
  });

  it('omits the redundant heading from compact QR labels', () => {
    const html = service.render(batch, createLabels(1), {
      labelHeightMm: 22,
      labelType: 'QR',
      labelWidthMm: 35,
      printMode: 'THERMAL_ROLL',
    });

    expect(html).not.toContain('<strong>Mã kích hoạt bảo hành</strong>');
    expect(html).toContain('<b data-fit-text');
  });

  it('uses compact horizontal padding for a 17.2 mm thermal QR', () => {
    const html = service.render(
      batch,
      [
        {
          code: 'SP-ABCDEF1234567890',
          qrSvg: '<svg viewBox="0 0 53 53"></svg>',
        },
      ],
      {
        labelHeightMm: 22,
        labelType: 'QR',
        labelWidthMm: 35,
        printMode: 'THERMAL_ROLL',
        renderOptions: {
          foregroundColor: '#000000',
          qrSizeMm: 17.2,
          qrStyle: 'SQUARE',
          showActivationCode: true,
          showExpiryDate: true,
          showScanInstruction: true,
        },
      },
    );

    expect(html).toContain('padding:2mm 1mm');
    expect(html).toContain(
      'grid-template-columns:17.2mm minmax(0,1fr);column-gap:0.8mm',
    );
  });

  it('escapes human-readable activation codes', () => {
    const html = service.render(batch, [
      {
        code: 'SP-<SCRIPT>',
        qrSvg: '<svg viewBox="0 0 10 10"></svg>',
      },
    ]);

    expect(html).toMatch(/<b[^>]*>SP-&lt;SCRIPT&gt;<\/b>/);
    expect(html).not.toContain('SP-<SCRIPT>');
  });

  it('renders one label per page using the physical thermal label size', () => {
    const html = service.render(batch, createLabels(3), {
      labelHeightMm: 30,
      labelType: 'QR',
      labelWidthMm: 50,
      printMode: 'THERMAL_ROLL',
    });

    expect(html).toContain('@page{size:50mm 30mm;margin:0}');
    expect(html.match(/class="sheet"/g) ?? []).toHaveLength(3);
    expect(html.match(/class="label label--/g) ?? []).toHaveLength(3);
    expect(html).toContain('.sheet{width:50mm;height:30mm;margin:0');
    expect(html).not.toContain('body{width:210mm');
    expect(html).not.toContain('grid-template-columns:repeat(4,50mm)');
  });

  it('renders two thermal labels per physical row with the configured column gap', () => {
    const html = service.render(batch, createLabels(3), {
      columnGapMm: 2,
      labelHeightMm: 22,
      labelsPerRow: 2,
      labelType: 'QR',
      labelWidthMm: 35,
      printMode: 'THERMAL_ROLL',
    });

    expect(html).toContain('@page{size:72mm 22mm;margin:0}');
    expect(html).toContain('body{width:72mm');
    expect(html.match(/class="sheet"/g) ?? []).toHaveLength(2);
    expect(html.match(/class="label label--/g) ?? []).toHaveLength(3);
    expect(html).toContain(
      '.sheet{display:grid;grid-template-columns:repeat(2,35mm);column-gap:2mm;width:72mm;height:22mm',
    );
  });

  it('keeps fixed-length text codes inside thermal labels at supported widths', () => {
    const defaultHtml = service.render(
      batch,
      [{ code: 'SP-WWWWWWWWWWWWWWWW' }],
      {
        labelHeightMm: 16.9,
        labelType: 'TEXT',
        labelWidthMm: 45.7,
        printMode: 'THERMAL_ROLL',
      },
    );
    const commonCodeHtml = service.render(
      batch,
      [{ code: 'SP-LHTZS5S3KKZMZAYZ' }],
      {
        labelHeightMm: 16.9,
        labelType: 'TEXT',
        labelWidthMm: 45.7,
        printMode: 'THERMAL_ROLL',
      },
    );
    const compactHtml = service.render(
      batch,
      [{ code: 'SP-WWWWWWWWWWWWWWWW' }],
      {
        labelHeightMm: 12,
        labelType: 'TEXT',
        labelWidthMm: 30,
        printMode: 'THERMAL_ROLL',
      },
    );

    expect(defaultHtml).toContain(
      '.label--text .label-copy b{font-family:"Open Sans",Arial,sans-serif;letter-spacing:0',
    );
    expect(defaultHtml).toContain('<b style="font-size:6.5pt">');
    expect(commonCodeHtml).toContain('<b style="font-size:9pt">');
    expect(compactHtml).toContain('<b style="font-size:4.2pt">');
  });

  it('keeps long QR-label codes readable with a safe wrap opportunity', () => {
    const commonCodeHtml = service.render(
      batch,
      [
        {
          code: 'SP-D9RD35H8L2PXA',
          qrSvg: '<svg viewBox="0 0 33 33"></svg>',
        },
      ],
      {
        labelHeightMm: 16.9,
        labelType: 'QR',
        labelWidthMm: 45.7,
      },
    );
    const wideCodeHtml = service.render(
      batch,
      [
        {
          code: 'SP-WWWWWWWWWWWWWWWW',
          qrSvg: '<svg viewBox="0 0 33 33"></svg>',
        },
      ],
      {
        labelHeightMm: 16.9,
        labelType: 'QR',
        labelWidthMm: 45.7,
      },
    );

    expect(commonCodeHtml).toContain(
      'grid-template-columns:11mm minmax(0,1fr);column-gap:0.8mm',
    );
    expect(commonCodeHtml).toContain(
      '<b data-fit-text data-min-font-size="4" style="font-size:7pt">SP-D9RD3<wbr>5H8L2PXA</b>',
    );
    expect(wideCodeHtml).toContain(
      '<b data-fit-text data-min-font-size="4" style="font-size:7pt">SP-WWWWWWW<wbr>WWWWWWWWW</b>',
    );
  });

  it('renders the legacy text label without a QR block', () => {
    const html = service.render(batch, [{ code: 'SP-TEXT123' }], {
      labelHeightMm: 16.9,
      labelType: 'TEXT',
      labelWidthMm: 45.7,
    });

    expect(html).toContain('label--text');
    expect(html).toContain('<strong>Mã kích hoạt bảo hành</strong>');
    expect(html).toMatch(/<b[^>]*>SP-TEXT123<\/b>/);
    expect(html).not.toContain('class="label-qr"');
    expect(html).not.toContain('Quét QR để kích hoạt');
  });

  it('renders only the QR when every optional copy field is hidden', () => {
    const html = service.render(
      batch,
      [
        {
          code: 'SP-ABCDEF1234567890',
          qrSvg: '<svg data-code="SP-ABCDEF1234567890"></svg>',
        },
      ],
      {
        labelHeightMm: 16.9,
        labelType: 'QR',
        labelWidthMm: 45.7,
        renderOptions: {
          foregroundColor: '#000000',
          qrSizeMm: null,
          qrStyle: 'SQUARE',
          showActivationCode: false,
          showExpiryDate: false,
          showScanInstruction: false,
        },
      },
    );

    expect(html).toContain('class="label label--qr-only"');
    expect(html).toContain('data-code="SP-ABCDEF1234567890"');
    expect(html).not.toContain('Mã kích hoạt bảo hành');
    expect(html).not.toContain('Quét QR để kích hoạt');
    expect(html).not.toContain('Kích hoạt trước');
  });

  it('renders a custom square QR size without changing the label size', () => {
    const html = service.render(batch, createLabels(1), {
      labelHeightMm: 40,
      labelType: 'QR',
      labelWidthMm: 60,
      renderOptions: {
        foregroundColor: '#000000',
        qrSizeMm: 20,
        qrStyle: 'SQUARE',
        showActivationCode: true,
        showExpiryDate: true,
        showScanInstruction: true,
      },
    });

    expect(html).toContain('grid-template-columns:20mm minmax(0,1fr)');
    expect(html).toContain('.label-qr{width:20mm;height:20mm');
    expect(html).toContain('.label{width:60mm;height:40mm');
  });
});

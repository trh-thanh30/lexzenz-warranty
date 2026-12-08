import Handlebars from 'handlebars';
import mjml2html from 'mjml';
import { readFileSync } from 'node:fs';
import path from 'node:path';

type MjmlRenderResult = { html: string; errors: unknown[] };
const renderMjml = mjml2html as unknown as (
  source: string,
  options: { validationLevel: 'strict' },
) => Promise<MjmlRenderResult>;

describe('warranty activation request submitted email template', () => {
  const template = Handlebars.compile(
    readFileSync(
      path.resolve(
        process.cwd(),
        'src/modules/email/templates/warranty-activation-request-submitted.mjml.hbs',
      ),
      'utf8',
    ),
  );

  it('renders the pending request details and tracking action', async () => {
    const result = await renderMjml(
      template({
        brandLogoUrl: 'https://cdn.example.com/logo.png',
        customerName: 'Nguyễn Văn A',
        requestCode: 'WAR-20261208-0001',
        submittedAt: '08/12/2026 10:30',
        subject: 'Đã tiếp nhận yêu cầu kích hoạt WAR-20261208-0001',
        trackingUrl:
          'https://portal.example.com/vi/warranty/track?requestCode=WAR-20261208-0001',
        warrantyCode: 'WM-2026-ABC123',
        year: 2026,
      }),
      { validationLevel: 'strict' },
    );

    expect(result.errors).toEqual([]);
    expect(result.html).toContain('WAR-20261208-0001');
    expect(result.html).toContain('Đang chờ duyệt');
    expect(result.html).toContain('Nguyễn Văn A');
    expect(result.html).toContain(
      'https://portal.example.com/vi/warranty/track?requestCode&#x3D;WAR-20261208-0001',
    );
  });
});

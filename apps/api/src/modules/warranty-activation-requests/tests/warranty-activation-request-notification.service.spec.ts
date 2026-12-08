import { WarrantyActivationRequestNotificationService } from '@/modules/warranty-activation-requests/service/warranty-activation-request-notification.service';
import { warranty_activation_request_source } from '@prisma/client';

describe('WarrantyActivationRequestNotificationService', () => {
  const request = {
    created_at: new Date('2026-12-08T03:30:00.000Z'),
    customer_email: 'customer@example.com',
    customer_name: 'Nguyễn Văn A',
    customer_phone: '0901234567',
    id: 'request-id',
    request_code: 'WAR-20261208-0001',
    source: warranty_activation_request_source.PUBLIC_WEB,
    status: 'PENDING',
    warranty_code: 'WM-2026-ABC123',
  };

  function createService() {
    const systemNotification = { execute: jest.fn().mockResolvedValue(null) };
    const sendEmail = { execute: jest.fn().mockResolvedValue(undefined) };
    const service = Reflect.construct(
      WarrantyActivationRequestNotificationService,
      [
        systemNotification,
        sendEmail,
        { brandLogoUrl: 'https://cdn.example.com/logo.png' },
        { warrantyTrackingUrl: 'https://portal.example.com/vi/warranty/track' },
      ],
    ) as WarrantyActivationRequestNotificationService;

    return { sendEmail, service, systemNotification };
  }

  it('queues a pending confirmation email for a public web request', async () => {
    const { sendEmail, service } = createService();

    await service.requestCreated(request as never);

    expect(sendEmail.execute).toHaveBeenCalledWith(
      expect.objectContaining({
        context: expect.objectContaining({
          customerName: 'Nguyễn Văn A',
          requestCode: 'WAR-20261208-0001',
          trackingUrl:
            'https://portal.example.com/vi/warranty/track?requestCode=WAR-20261208-0001',
        }),
        subject: 'Đã tiếp nhận yêu cầu kích hoạt WAR-20261208-0001',
        template: 'warranty-activation-request-submitted',
        to: 'customer@example.com',
      }),
    );
  });

  it('does not email requests created from the admin portal', async () => {
    const { sendEmail, service } = createService();

    await service.requestCreated({
      ...request,
      source: warranty_activation_request_source.ADMIN_PORTAL,
    } as never);

    expect(sendEmail.execute).not.toHaveBeenCalled();
  });

  it('keeps request creation successful when email queueing fails', async () => {
    const { sendEmail, service } = createService();
    sendEmail.execute.mockRejectedValue(new Error('Queue unavailable'));

    await expect(
      service.requestCreated(request as never),
    ).resolves.toBeUndefined();
  });
});

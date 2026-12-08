import ClientConfig from '@/config/client.config';
import EmailConfig from '@/config/email.config';
import { SendEmailUseCase } from '@/modules/email/use-cases/send-email.usecase';
import { CreateSystemNotificationUseCase } from '@/modules/notification/use-cases/create-system-notification.use-case';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { NOTIFICATION_TYPES } from '@repo/shared/constants';
import {
  notification_scope,
  user_role,
  warranty_activation_request_source,
  type WarrantyActivationRequest,
} from '@prisma/client';
import type { ConfigType } from '@nestjs/config';

type ActivationRequestNotificationInput = Pick<
  WarrantyActivationRequest,
  | 'id'
  | 'request_code'
  | 'warranty_code'
  | 'customer_name'
  | 'customer_phone'
  | 'customer_email'
  | 'created_at'
  | 'source'
  | 'status'
>;

@Injectable()
export class WarrantyActivationRequestNotificationService {
  private readonly logger = new Logger(
    WarrantyActivationRequestNotificationService.name,
  );

  constructor(
    private readonly createSystemNotificationUseCase: CreateSystemNotificationUseCase,
    private readonly sendEmailUseCase: SendEmailUseCase,
    @Inject(EmailConfig.KEY)
    private readonly emailConfig: ConfigType<typeof EmailConfig>,
    @Inject(ClientConfig.KEY)
    private readonly clientConfig: ConfigType<typeof ClientConfig>,
  ) {}

  async requestCreated(request: ActivationRequestNotificationInput) {
    try {
      await this.createSystemNotificationUseCase.execute({
        title: `New warranty activation request ${request.request_code}`,
        content: `Warranty activation request ${request.request_code} has been submitted.`,
        type: NOTIFICATION_TYPES.WARRANTY_ACTIVATION_REQUEST_CREATED,
        scope: notification_scope.ROLE,
        target_roles: [user_role.ADMIN, user_role.MODERATOR],
        metadata: {
          requestId: request.id,
          requestCode: request.request_code,
          warrantyCode: request.warranty_code,
          customerName: request.customer_name,
          customerPhone: request.customer_phone,
          source: request.source,
          status: request.status,
        },
      });
    } catch (error) {
      this.logger.warn(
        `Could not publish activation request notification: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }

    if (
      request.source !== warranty_activation_request_source.PUBLIC_WEB ||
      !request.customer_email
    ) {
      return;
    }

    try {
      const subject = `Đã tiếp nhận yêu cầu kích hoạt ${request.request_code}`;
      const submittedAt = request.created_at.toLocaleString('vi-VN', {
        timeZone: 'Asia/Ho_Chi_Minh',
      });
      const trackingUrl = buildTrackingUrl(
        this.clientConfig.warrantyTrackingUrl,
        request.request_code,
      );
      const text = [
        `Xin chào ${request.customer_name},`,
        '',
        'Fujitek & Lexzenz đã tiếp nhận yêu cầu kích hoạt bảo hành điện tử của bạn.',
        `Mã yêu cầu: ${request.request_code}`,
        `Mã bảo hành: ${request.warranty_code}`,
        'Trạng thái: Đang chờ duyệt',
        `Thời gian gửi: ${submittedAt}`,
        ...(trackingUrl ? [`Theo dõi yêu cầu: ${trackingUrl}`] : []),
        '',
        'Vui lòng lưu mã yêu cầu để tra cứu hoặc đối chiếu khi cần hỗ trợ.',
      ].join('\n');

      await this.sendEmailUseCase.execute({
        context: {
          brandLogoUrl: this.emailConfig.brandLogoUrl,
          customerName: request.customer_name,
          requestCode: request.request_code,
          submittedAt,
          subject,
          trackingUrl,
          warrantyCode: request.warranty_code,
        },
        subject,
        template: 'warranty-activation-request-submitted',
        text,
        to: request.customer_email,
      });
    } catch (error) {
      this.logger.warn(
        `Could not queue activation request confirmation email for ${request.id}: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
  }
}

function buildTrackingUrl(baseUrl: string | undefined, requestCode: string) {
  if (!baseUrl) return null;

  const url = new URL(baseUrl);
  url.searchParams.set('requestCode', requestCode);
  return url.toString();
}

import { Permissions } from '@/common/decorators/permissions.decorator';
import { User } from '@/common/decorators/user.decorator';
import { createDatedExcelFilename, sendExcelFile } from '@/common/excel';
import { CreateWarrantyActivationRequestDto } from '@/modules/warranty-activation-requests/dto/create-warranty-activation-request.dto';
import { CreateAdminWarrantyActivationRequestDto } from '@/modules/warranty-activation-requests/dto/create-admin-warranty-activation-request.dto';
import { ListWarrantyActivationRequestsDto } from '@/modules/warranty-activation-requests/dto/list-warranty-activation-requests.dto';
import { ReviewWarrantyActivationRequestDto } from '@/modules/warranty-activation-requests/dto/review-warranty-activation-request.dto';
import { WarrantyActivationRequestActionReasonDto } from '@/modules/warranty-activation-requests/dto/warranty-activation-request-action-reason.dto';
import { CreateWarrantyActivationRequestUseCase } from '@/modules/warranty-activation-requests/use-cases/create-warranty-activation-request.use-case';
import { CreateAdminWarrantyActivationRequestUseCase } from '@/modules/warranty-activation-requests/use-cases/create-admin-warranty-activation-request.use-case';
import { DownloadWarrantyActivationRequestCertificateUseCase } from '@/modules/warranty-activation-requests/use-cases/download-warranty-activation-request-certificate.use-case';
import { ExportWarrantyActivationRequestsUseCase } from '@/modules/warranty-activation-requests/use-cases/export-warranty-activation-requests.use-case';
import { GetWarrantyActivationRequestDetailUseCase } from '@/modules/warranty-activation-requests/use-cases/get-warranty-activation-request-detail.use-case';
import { ListWarrantyActivationRequestsUseCase } from '@/modules/warranty-activation-requests/use-cases/list-warranty-activation-requests.use-case';
import { ReviewWarrantyActivationRequestUseCase } from '@/modules/warranty-activation-requests/use-cases/review-warranty-activation-request.use-case';
import { ResendWarrantyActivationRequestCertificateEmailUseCase } from '@/modules/warranty-activation-requests/use-cases/resend-warranty-activation-request-certificate-email.use-case';
import { RetryWarrantyActivationRequestCertificateUseCase } from '@/modules/warranty-activation-requests/use-cases/retry-warranty-activation-request-certificate.use-case';
import { UpdateAdminWarrantyActivationRequestUseCase } from '@/modules/warranty-activation-requests/use-cases/update-admin-warranty-activation-request.use-case';
import { CancelWarrantyActivationRequestUseCase } from '@/modules/warranty-activation-requests/use-cases/cancel-warranty-activation-request.use-case';
import { RestoreWarrantyActivationRequestUseCase } from '@/modules/warranty-activation-requests/use-cases/restore-warranty-activation-request.use-case';
import { SoftDeleteWarrantyActivationRequestUseCase } from '@/modules/warranty-activation-requests/use-cases/soft-delete-warranty-activation-request.use-case';
import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Res,
} from '@nestjs/common';
import {
  permission_key,
  warranty_activation_request_source,
} from '@prisma/client';
import type { Response } from 'express';

type RequestUser = {
  id: string;
  role: string;
};

@Controller('warranty-activation-requests')
export class WarrantyActivationRequestsController {
  constructor(
    private readonly createAdminWarrantyActivationRequestUseCase: CreateAdminWarrantyActivationRequestUseCase,
    private readonly createWarrantyActivationRequestUseCase: CreateWarrantyActivationRequestUseCase,
    private readonly downloadWarrantyActivationRequestCertificateUseCase: DownloadWarrantyActivationRequestCertificateUseCase,
    private readonly exportWarrantyActivationRequestsUseCase: ExportWarrantyActivationRequestsUseCase,
    private readonly listWarrantyActivationRequestsUseCase: ListWarrantyActivationRequestsUseCase,
    private readonly getWarrantyActivationRequestDetailUseCase: GetWarrantyActivationRequestDetailUseCase,
    private readonly reviewWarrantyActivationRequestUseCase: ReviewWarrantyActivationRequestUseCase,
    private readonly resendWarrantyActivationRequestCertificateEmailUseCase: ResendWarrantyActivationRequestCertificateEmailUseCase,
    private readonly retryWarrantyActivationRequestCertificateUseCase: RetryWarrantyActivationRequestCertificateUseCase,
    private readonly updateAdminWarrantyActivationRequestUseCase: UpdateAdminWarrantyActivationRequestUseCase,
    private readonly cancelWarrantyActivationRequestUseCase: CancelWarrantyActivationRequestUseCase,
    private readonly restoreWarrantyActivationRequestUseCase: RestoreWarrantyActivationRequestUseCase,
    private readonly softDeleteWarrantyActivationRequestUseCase: SoftDeleteWarrantyActivationRequestUseCase,
  ) {}

  @Post('admin')
  @Permissions([permission_key.WARRANTY_CREATE])
  createAdmin(
    @Body() dto: CreateAdminWarrantyActivationRequestDto,
    @User() user: RequestUser,
  ) {
    return this.createAdminWarrantyActivationRequestUseCase.execute(dto, {
      createdByUserId: user?.id,
      actor: user,
    });
  }

  @Post()
  @Permissions([permission_key.WARRANTY_CREATE])
  create(
    @Body() dto: CreateWarrantyActivationRequestDto,
    @User() user: RequestUser,
  ) {
    return this.createWarrantyActivationRequestUseCase.execute(dto, {
      createdByUserId: user?.id,
      source: warranty_activation_request_source.ADMIN_PORTAL,
      actor: user,
    });
  }

  @Get()
  @Permissions([permission_key.WARRANTY_VIEW])
  list(
    @Query() query: ListWarrantyActivationRequestsDto,
    @User() user: { id: string; role: string },
  ) {
    return this.listWarrantyActivationRequestsUseCase.execute(query, user);
  }

  @Get('export')
  @Permissions([permission_key.WARRANTY_VIEW])
  async export(
    @Query() query: ListWarrantyActivationRequestsDto,
    @User() user: { id: string; role: string },
    @Res() response: Response,
  ) {
    const buffer = await this.exportWarrantyActivationRequestsUseCase.execute(
      query,
      user,
    );
    sendExcelFile(
      response,
      buffer,
      createDatedExcelFilename('warranty-activation-requests'),
    );
  }

  @Get(':id/certificate/view')
  @Permissions([permission_key.WARRANTY_VIEW])
  async viewCertificate(
    @Param('id') id: string,
    @User() user: RequestUser,
    @Res() response: Response,
  ) {
    await this.sendCertificateFile(id, user, response, 'inline');
  }

  @Get(':id/certificate/download')
  @Permissions([permission_key.WARRANTY_VIEW])
  async downloadCertificate(
    @Param('id') id: string,
    @User() user: RequestUser,
    @Res() response: Response,
  ) {
    await this.sendCertificateFile(id, user, response, 'attachment');
  }

  @Get(':id')
  @Permissions([permission_key.WARRANTY_VIEW])
  detail(@Param('id') id: string, @User() user: { id: string; role: string }) {
    return this.getWarrantyActivationRequestDetailUseCase.execute(id, user);
  }

  @Patch(':id/review')
  @Permissions([permission_key.WARRANTY_UPDATE])
  review(
    @Param('id') id: string,
    @Body() dto: ReviewWarrantyActivationRequestDto,
    @User() user: RequestUser,
  ) {
    return this.reviewWarrantyActivationRequestUseCase.execute(id, dto, {
      reviewedByUserId: user?.id,
      actor: user,
    });
  }

  @Patch(':id')
  @Permissions([permission_key.WARRANTY_UPDATE])
  updateAdmin(
    @Param('id') id: string,
    @Body() dto: CreateAdminWarrantyActivationRequestDto,
    @User() user: RequestUser,
  ) {
    return this.updateAdminWarrantyActivationRequestUseCase.execute(
      id,
      dto,
      user,
    );
  }

  @Post(':id/certificate/resend-email')
  @Permissions([permission_key.WARRANTY_UPDATE])
  resendCertificateEmail(@Param('id') id: string, @User() user: RequestUser) {
    return this.resendWarrantyActivationRequestCertificateEmailUseCase.execute(
      id,
      user,
    );
  }

  @Post(':id/certificate/retry')
  @Permissions([permission_key.WARRANTY_UPDATE])
  retryCertificate(@Param('id') id: string, @User() user: RequestUser) {
    return this.retryWarrantyActivationRequestCertificateUseCase.execute(
      id,
      user,
    );
  }

  @Post(':id/cancel')
  @Permissions([permission_key.WARRANTY_ACTIVATION_REQUEST_CANCEL])
  cancel(
    @Param('id') id: string,
    @Body() dto: WarrantyActivationRequestActionReasonDto,
    @User() user: RequestUser,
  ) {
    return this.cancelWarrantyActivationRequestUseCase.execute(id, dto, user);
  }

  @Post(':id/delete')
  @Permissions([permission_key.WARRANTY_ACTIVATION_REQUEST_DELETE])
  softDelete(
    @Param('id') id: string,
    @Body() dto: WarrantyActivationRequestActionReasonDto,
    @User() user: RequestUser,
  ) {
    return this.softDeleteWarrantyActivationRequestUseCase.execute(
      id,
      dto,
      user,
    );
  }

  @Post(':id/restore')
  @Permissions([permission_key.WARRANTY_ACTIVATION_REQUEST_RESTORE])
  restore(@Param('id') id: string, @User() user: RequestUser) {
    return this.restoreWarrantyActivationRequestUseCase.execute(id, user);
  }
  private async sendCertificateFile(
    id: string,
    user: RequestUser,
    response: Response,
    disposition: 'attachment' | 'inline',
  ) {
    const { filename, stream } =
      await this.downloadWarrantyActivationRequestCertificateUseCase.execute(
        id,
        user,
      );

    response.setHeader('Content-Type', 'application/pdf');
    response.setHeader(
      'Content-Disposition',
      `${disposition}; filename="${filename}"`,
    );
    stream.pipe(response);
  }
}

import { PrismaModule } from '@/database/prisma/prisma.module';
import { AssetsModule } from '@/modules/assets/assets.module';
import { ActivationCodesController } from '@/modules/activation-codes/activation-codes.controller';
import { ActivationCodeBatchesRepository } from '@/modules/activation-codes/repository/activation-code-batches.repository';
import { ActivationCodeCryptoService } from '@/modules/activation-codes/services/activation-code-crypto.service';
import { ActivationLabelQrService } from '@/modules/activation-codes/services/activation-label-qr.service';
import { CreateActivationCodeBatchUseCase } from '@/modules/activation-codes/use-cases/create-activation-code-batch.use-case';
import { GenerateActivationCodeUseCase } from '@/modules/activation-codes/use-cases/generate-activation-code.use-case';
import { SystemConfigModule } from '@/modules/system-config/system-config.module';
import { ProductsModule } from '@/modules/products/products.module';
import { RevokeActivationCodeUseCase } from '@/modules/activation-codes/use-cases/revoke-activation-code.use-case';
import { RevokeActivationCodeBatchUseCase } from '@/modules/activation-codes/use-cases/revoke-activation-code-batch.use-case';
import { GetActivationCodeBatchRevokePreviewUseCase } from '@/modules/activation-codes/use-cases/get-activation-code-batch-revoke-preview.use-case';
import { UpdateActivationCodeBatchUseCase } from '@/modules/activation-codes/use-cases/update-activation-code-batch.use-case';
import { RequestActivationLabelPrintJobUseCase } from '@/modules/activation-codes/use-cases/request-activation-label-print-job.use-case';
import { GetActivationLabelPrintJobUseCase } from '@/modules/activation-codes/use-cases/get-activation-label-print-job.use-case';
import { DownloadActivationLabelPrintJobUseCase } from '@/modules/activation-codes/use-cases/download-activation-label-print-job.use-case';
import { ExpireActivationCodesUseCase } from '@/modules/activation-codes/use-cases/expire-activation-codes.use-case';
import { GetActivationCodeReportUseCase } from '@/modules/activation-codes/use-cases/get-activation-code-report.use-case';
import { ExportActivationCodeReportUseCase } from '@/modules/activation-codes/use-cases/export-activation-code-report.use-case';
import { ListActivationCodeBatchesUseCase } from '@/modules/activation-codes/use-cases/list-activation-code-batches.use-case';
import { ListActivationCodesUseCase } from '@/modules/activation-codes/use-cases/list-activation-codes.use-case';
import { ListAvailableActivationCodesUseCase } from '@/modules/activation-codes/use-cases/list-available-activation-codes.use-case';
import { ReplaceActivationCodeUseCase } from '@/modules/activation-codes/use-cases/replace-activation-code.use-case';
import { ActivationCodePrintJobsRepository } from '@/modules/activation-codes/repository/activation-code-print-jobs.repository';
import { ActivationLabelPrintQueueService } from '@/modules/activation-codes/services/activation-label-print-queue.service';
import { ActivationCodeExpirySchedulerService } from '@/modules/activation-codes/services/activation-code-expiry-scheduler.service';
import { AssignActivationCodesToProductUseCase } from '@/modules/activation-codes/use-cases/assign-activation-codes-to-product.use-case';
import { UnassignActivationCodesFromProductUseCase } from '@/modules/activation-codes/use-cases/unassign-activation-codes-from-product.use-case';
import { ReplaceProductActivationCodeAssignmentUseCase } from '@/modules/activation-codes/use-cases/replace-product-activation-code-assignment.use-case';
import { ExtendActivationCodeExpiryUseCase } from '@/modules/activation-codes/use-cases/extend-activation-code-expiry.use-case';
import { ExtendActivationCodeBatchExpiryUseCase } from '@/modules/activation-codes/use-cases/extend-activation-code-batch-expiry.use-case';
import { GetActivationCodeBatchCreationPolicyUseCase } from '@/modules/activation-codes/use-cases/get-activation-code-batch-creation-policy.use-case';
import { GetActivationCodeBatchDeletePreviewUseCase } from '@/modules/activation-codes/use-cases/get-activation-code-batch-delete-preview.use-case';
import { RestoreActivationCodeBatchUseCase } from '@/modules/activation-codes/use-cases/restore-activation-code-batch.use-case';
import { SoftDeleteActivationCodeBatchUseCase } from '@/modules/activation-codes/use-cases/soft-delete-activation-code-batch.use-case';
import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { clientConfig } from '@/config';

@Module({
  imports: [
    ConfigModule.forFeature(clientConfig),
    PrismaModule,
    AssetsModule,
    BullModule.registerQueue({ name: 'activation-label-print' }),
    ProductsModule,
    SystemConfigModule,
  ],
  controllers: [ActivationCodesController],
  providers: [
    ActivationCodeBatchesRepository,
    ActivationCodeCryptoService,
    ActivationLabelQrService,
    GenerateActivationCodeUseCase,
    CreateActivationCodeBatchUseCase,
    RevokeActivationCodeUseCase,
    RevokeActivationCodeBatchUseCase,
    GetActivationCodeBatchRevokePreviewUseCase,
    UpdateActivationCodeBatchUseCase,
    ActivationCodePrintJobsRepository,
    ActivationLabelPrintQueueService,
    RequestActivationLabelPrintJobUseCase,
    GetActivationLabelPrintJobUseCase,
    DownloadActivationLabelPrintJobUseCase,
    ExpireActivationCodesUseCase,
    ActivationCodeExpirySchedulerService,
    GetActivationCodeReportUseCase,
    ExportActivationCodeReportUseCase,
    ListActivationCodeBatchesUseCase,
    ListActivationCodesUseCase,
    ListAvailableActivationCodesUseCase,
    ReplaceActivationCodeUseCase,
    AssignActivationCodesToProductUseCase,
    UnassignActivationCodesFromProductUseCase,
    ReplaceProductActivationCodeAssignmentUseCase,
    ExtendActivationCodeExpiryUseCase,
    ExtendActivationCodeBatchExpiryUseCase,
    GetActivationCodeBatchCreationPolicyUseCase,
    GetActivationCodeBatchDeletePreviewUseCase,
    SoftDeleteActivationCodeBatchUseCase,
    RestoreActivationCodeBatchUseCase,
  ],
  exports: [
    ActivationCodeBatchesRepository,
    ActivationCodeCryptoService,
    ActivationLabelQrService,
  ],
})
export class ActivationCodesModule {}

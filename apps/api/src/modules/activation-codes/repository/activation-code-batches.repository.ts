import { normalizePagination, paginate } from '@/common/pagination/pagination';
import { PrismaService } from '@/database/prisma/prisma.service';
import type {
  ActivationCodeReport,
  ActivationCodeReportFilters,
  ActivationCodeReportQueryResult,
  ActivationCodeReportRow,
} from '@/modules/activation-codes/activation-code-reporting.types';
import { ActivationCodeCryptoService } from '@/modules/activation-codes/services/activation-code-crypto.service';
import { addCalendarMonthsUtc } from '@/modules/activation-codes/utils/date.utils';
import { Injectable } from '@nestjs/common';
import {
  activation_code_status,
  activation_code_print_job_status,
  Prisma,
  warranty_method,
} from '@prisma/client';
import type {
  ActivationCodeBatchDeletionStatus,
  ActivationCodeBatchRevokeScope,
} from '@repo/shared';

export class ProductActivationCodeReplacementConflictError extends Error {}
export class ProductActivationCodeAssignmentConflictError extends Error {}
class ActivationCodeBatchExpiryExtensionConflictError extends Error {}
class ActivationCodeBatchSoftDeleteConflictError extends Error {}

const PREFIX_UPDATE_CHUNK_SIZE = 250;

export type CreateActivationCodeBatchRecord = {
  batchCode: string;
  batchName: string;
  codePrefix: string;
  sourceProductId?: string;
  productSku?: string;
  productName?: string;
  brand: string | null;
  model: string | null;
  modelYear: number | null;
  warrantyDurationMonths?: number;
  warrantyMethod?: warranty_method;
  warrantyTerms: string | null;
  quantity: number;
  expiresAt: Date;
  createdById: string;
  codes: Array<{ codeHash: string; codeCiphertext: string }>;
};

@Injectable()
export class ActivationCodeBatchesRepository {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly crypto: ActivationCodeCryptoService,
  ) {}

  list(filters: {
    page?: number;
    limit?: number;
    search?: string;
    status?: activation_code_status;
    deletionStatus?: ActivationCodeBatchDeletionStatus;
  }) {
    const { page, limit, skip, take } = normalizePagination(filters);
    const search = filters.search?.trim();
    const now = new Date();
    const where: Prisma.ActivationCodeBatchWhereInput = {
      ...(filters.deletionStatus === 'ALL'
        ? {}
        : filters.deletionStatus === 'DELETED'
          ? { deleted_at: { not: null } }
          : { deleted_at: null }),
      ...(search
        ? {
            OR: [
              { batch_name: { contains: search, mode: 'insensitive' } },
              { batch_code: { contains: search, mode: 'insensitive' } },
              { code_prefix: { contains: search, mode: 'insensitive' } },
              { product_sku: { contains: search, mode: 'insensitive' } },
              { product_name: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
      ...(filters.status
        ? { codes: { some: { status: filters.status } } }
        : {}),
    };

    return this.prismaService.$transaction(async (tx) => {
      const [batches, total] = await Promise.all([
        tx.activationCodeBatch.findMany({
          where,
          orderBy: [{ created_at: 'desc' }, { id: 'desc' }],
          skip,
          take,
          include: {
            codes: { select: { status: true, product_id: true } },
            prefix_changes: {
              orderBy: [{ created_at: 'desc' }, { id: 'desc' }],
              take: 5,
              select: {
                id: true,
                from_prefix: true,
                to_prefix: true,
                created_at: true,
                changed_by: {
                  select: { id: true, full_name: true, username: true },
                },
              },
            },
            deleted_by: {
              select: { id: true, full_name: true, username: true },
            },
            _count: {
              select: {
                codes: { where: this.buildAssignableWhere({}, now) },
              },
            },
          },
        }),
        tx.activationCodeBatch.count({ where }),
      ]);

      return paginate(
        batches.map((batch) => {
          const statusCounts = batch.codes.reduce<
            Partial<Record<activation_code_status, number>>
          >((counts, code) => {
            counts[code.status] = (counts[code.status] ?? 0) + 1;
            return counts;
          }, {});
          const assignedCount = batch.codes.reduce(
            (count, code) => count + (code.product_id ? 1 : 0),
            0,
          );

          return {
            id: batch.id,
            batchCode: batch.batch_code,
            batchName: batch.batch_name,
            prefix: batch.code_prefix,
            productSku: batch.product_sku,
            productName: batch.product_name,
            quantity: batch.quantity,
            expiresAt: batch.expires_at,
            createdAt: batch.created_at,
            deletedAt: batch.deleted_at,
            deletedBy: batch.deleted_by
              ? {
                  id: batch.deleted_by.id,
                  name:
                    batch.deleted_by.full_name?.trim() ||
                    batch.deleted_by.username,
                }
              : null,
            assignableCount: batch._count.codes,
            assignedCount,
            statusCounts,
            prefixHistory: (batch.prefix_changes ?? []).map((change) => ({
              id: change.id,
              fromPrefix: change.from_prefix,
              toPrefix: change.to_prefix,
              changedAt: change.created_at,
              changedBy: {
                id: change.changed_by.id,
                name:
                  change.changed_by.full_name?.trim() ||
                  change.changed_by.username,
              },
            })),
          };
        }),
        { page, limit, total },
      );
    });
  }

  async getDeletePreview(id: string) {
    return this.prismaService.$transaction(async (tx) => {
      const batch = await tx.activationCodeBatch.findUnique({
        where: { id },
        select: { id: true, deleted_at: true },
      });
      if (!batch) return null;

      const [
        availableCount,
        revocableCount,
        protectedAvailableCount,
        pendingApprovalCount,
        runningPrintJobCount,
        activatedCount,
      ] = await Promise.all([
        tx.activationCode.count({
          where: { batch_id: id, status: activation_code_status.AVAILABLE },
        }),
        tx.activationCode.count({
          where: this.buildRevocableWhere({ batch_id: id }),
        }),
        tx.activationCode.count({
          where: {
            batch_id: id,
            status: activation_code_status.AVAILABLE,
            OR: [
              { request: { isNot: null } },
              { request_items: { some: {} } },
              { warranty: { isNot: null } },
            ],
          },
        }),
        tx.activationCode.count({
          where: {
            batch_id: id,
            status: activation_code_status.PENDING_APPROVAL,
          },
        }),
        tx.activationCodePrintJob.count({
          where: {
            batch_id: id,
            status: {
              in: [
                activation_code_print_job_status.QUEUED,
                activation_code_print_job_status.PROCESSING,
              ],
            },
          },
        }),
        tx.activationCode.count({
          where: { batch_id: id, status: activation_code_status.ACTIVATED },
        }),
      ]);

      return {
        batchId: id,
        availableCount,
        revocableCount,
        protectedAvailableCount,
        pendingApprovalCount,
        runningPrintJobCount,
        activatedCount,
        canDelete:
          !batch.deleted_at &&
          protectedAvailableCount === 0 &&
          pendingApprovalCount === 0 &&
          runningPrintJobCount === 0,
      };
    });
  }

  async softDeleteBatch(input: { batchId: string; deletedById: string }) {
    try {
      return await this.prismaService.$transaction(
        async (tx) => {
          const batch = await tx.activationCodeBatch.findUnique({
            where: { id: input.batchId },
            select: { id: true, deleted_at: true },
          });
          if (!batch) return { kind: 'NOT_FOUND' as const };
          if (batch.deleted_at) return { kind: 'ALREADY_DELETED' as const };

          const [
            revocableCount,
            protectedAvailableCount,
            pendingApprovalCount,
            runningPrintJobCount,
          ] = await Promise.all([
            tx.activationCode.count({
              where: this.buildRevocableWhere({ batch_id: input.batchId }),
            }),
            tx.activationCode.count({
              where: {
                batch_id: input.batchId,
                status: activation_code_status.AVAILABLE,
                OR: [
                  { request: { isNot: null } },
                  { request_items: { some: {} } },
                  { warranty: { isNot: null } },
                ],
              },
            }),
            tx.activationCode.count({
              where: {
                batch_id: input.batchId,
                status: activation_code_status.PENDING_APPROVAL,
              },
            }),
            tx.activationCodePrintJob.count({
              where: {
                batch_id: input.batchId,
                status: {
                  in: [
                    activation_code_print_job_status.QUEUED,
                    activation_code_print_job_status.PROCESSING,
                  ],
                },
              },
            }),
          ]);
          if (
            protectedAvailableCount ||
            pendingApprovalCount ||
            runningPrintJobCount
          ) {
            return {
              kind: 'BLOCKED' as const,
              protectedAvailableCount,
              pendingApprovalCount,
              runningPrintJobCount,
            };
          }

          const revokedAt = new Date();
          const revoked = await tx.activationCode.updateMany({
            where: this.buildRevocableWhere({ batch_id: input.batchId }),
            data: {
              status: activation_code_status.REVOKED,
              revoked_at: revokedAt,
              product_id: null,
            },
          });
          if (revoked.count !== revocableCount) {
            throw new ActivationCodeBatchSoftDeleteConflictError();
          }

          const deletedAt = revokedAt;
          const updated = await tx.activationCodeBatch.updateMany({
            where: { id: input.batchId, deleted_at: null },
            data: { deleted_at: deletedAt, deleted_by_id: input.deletedById },
          });
          if (updated.count !== 1) {
            throw new ActivationCodeBatchSoftDeleteConflictError();
          }
          return {
            kind: 'DELETED' as const,
            batchId: input.batchId,
            deletedAt,
            deletedById: input.deletedById,
            revokedCount: revoked.count,
          };
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );
    } catch (error) {
      if (
        error instanceof ActivationCodeBatchSoftDeleteConflictError ||
        (error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === 'P2034')
      ) {
        return { kind: 'CONFLICT' as const };
      }
      throw error;
    }
  }

  async restoreBatch(batchId: string) {
    return this.prismaService.$transaction(async (tx) => {
      const batch = await tx.activationCodeBatch.findUnique({
        where: { id: batchId },
        select: { id: true, deleted_at: true },
      });
      if (!batch) return null;
      if (!batch.deleted_at) return { batchId, restored: false };
      await tx.activationCodeBatch.update({
        where: { id: batchId },
        data: { deleted_at: null, deleted_by_id: null },
      });
      return { batchId, restored: true };
    });
  }

  async revokeBatch(id: string, scope: ActivationCodeBatchRevokeScope) {
    return this.prismaService.$transaction(async (tx) => {
      const batch = await tx.activationCodeBatch.findFirst({
        where: { id, deleted_at: null },
        select: { id: true },
      });
      if (!batch) return null;

      const result = await tx.activationCode.updateMany({
        where: this.buildRevocableWhere({
          batch_id: id,
          ...(scope === 'UNASSIGNED_ONLY' ? { product_id: null } : {}),
        }),
        data: {
          status: activation_code_status.REVOKED,
          revoked_at: new Date(),
          ...(scope === 'ALL_REVOCABLE' ? { product_id: null } : {}),
        },
      });
      return { batchId: id, scope, revokedCount: result.count };
    });
  }

  async getRevokePreview(id: string) {
    return this.prismaService.$transaction(async (tx) => {
      const batch = await tx.activationCodeBatch.findFirst({
        where: { id, deleted_at: null },
        select: { id: true },
      });
      if (!batch) return null;

      const revocableWhere = this.buildRevocableWhere({
        batch_id: id,
      });
      const [
        totalCount,
        unassignedRevocableCount,
        assignedRevocableCount,
        requestProtectedCount,
        activatedProtectedCount,
      ] = await Promise.all([
        tx.activationCode.count({ where: { batch_id: id } }),
        tx.activationCode.count({
          where: { ...revocableWhere, product_id: null },
        }),
        tx.activationCode.count({
          where: { ...revocableWhere, product_id: { not: null } },
        }),
        tx.activationCode.count({
          where: {
            batch_id: id,
            status: activation_code_status.AVAILABLE,
            warranty: { is: null },
            OR: [{ request: { isNot: null } }, { request_items: { some: {} } }],
          },
        }),
        tx.activationCode.count({
          where: {
            batch_id: id,
            OR: [
              { status: activation_code_status.ACTIVATED },
              { warranty: { isNot: null } },
            ],
          },
        }),
      ]);

      return {
        batchId: id,
        totalCount,
        unassignedRevocableCount,
        assignedRevocableCount,
        requestProtectedCount,
        activatedProtectedCount,
      };
    });
  }

  async updateBatch(input: {
    batchId: string;
    batchName: string;
    changedById: string;
    prefix?: string;
  }) {
    try {
      return await this.prismaService.$transaction(
        async (tx) => {
          const batch = await tx.activationCodeBatch.findFirst({
            where: { id: input.batchId, deleted_at: null },
            select: {
              id: true,
              batch_code: true,
              batch_name: true,
              code_prefix: true,
              codes: {
                select: {
                  id: true,
                  code_hash: true,
                  code_ciphertext: true,
                },
                orderBy: [{ created_at: 'asc' }, { id: 'asc' }],
              },
            },
          });
          if (!batch) return { kind: 'NOT_FOUND' as const };

          const nextPrefix = input.prefix ?? batch.code_prefix;
          let prefixChange: {
            id: string;
            from_prefix: string;
            to_prefix: string;
            created_at: Date;
          } | null = null;

          if (nextPrefix !== batch.code_prefix) {
            const updates = batch.codes.map((code) => {
              const currentCode = this.crypto.decrypt(code.code_ciphertext);
              const separatorIndex = currentCode.indexOf('-');
              const suffix =
                separatorIndex >= 0
                  ? currentCode.slice(separatorIndex + 1)
                  : currentCode;
              const nextCode = `${nextPrefix}-${suffix}`;
              return {
                id: code.id,
                currentHash: code.code_hash,
                currentCiphertext: code.code_ciphertext,
                nextHash: this.crypto.hash(nextCode),
                nextCiphertext: this.crypto.encrypt(nextCode),
              };
            });
            const nextHashes = updates.map((code) => code.nextHash);
            if (new Set(nextHashes).size !== nextHashes.length) {
              return { kind: 'PREFIX_CONFLICT' as const };
            }

            const [currentCodeConflictCount, conflictingAliases] =
              await Promise.all([
                tx.activationCode.count({
                  where: {
                    code_hash: { in: nextHashes },
                    batch_id: { not: batch.id },
                  },
                }),
                tx.activationCodeAlias.findMany({
                  where: { code_hash: { in: nextHashes } },
                  select: { activation_code_id: true, code_hash: true },
                }),
              ]);
            const activationCodeIdByNextHash = new Map(
              updates.map((code) => [code.nextHash, code.id]),
            );
            const hasAliasOwnedByAnotherCode = conflictingAliases.some(
              (alias) =>
                activationCodeIdByNextHash.get(alias.code_hash) !==
                alias.activation_code_id,
            );
            if (currentCodeConflictCount > 0 || hasAliasOwnedByAnotherCode) {
              return { kind: 'PREFIX_CONFLICT' as const };
            }

            // A batch may return to a prefix it used previously. In that case,
            // remove the matching aliases before making those values current
            // again; aliases owned by another code remain a hard conflict.
            if (conflictingAliases.length > 0) {
              await tx.activationCodeAlias.deleteMany({
                where: { code_hash: { in: nextHashes } },
              });
            }

            prefixChange = await tx.activationCodePrefixChange.create({
              data: {
                batch_id: batch.id,
                changed_by_id: input.changedById,
                from_prefix: batch.code_prefix,
                to_prefix: nextPrefix,
              },
              select: {
                id: true,
                from_prefix: true,
                to_prefix: true,
                created_at: true,
              },
            });
            await tx.activationCodeAlias.createMany({
              data: updates.map((code) => ({
                activation_code_id: code.id,
                code_hash: code.currentHash,
                code_ciphertext: code.currentCiphertext,
                prefix_change_id: prefixChange!.id,
              })),
            });

            for (
              let index = 0;
              index < updates.length;
              index += PREFIX_UPDATE_CHUNK_SIZE
            ) {
              const chunk = updates.slice(
                index,
                index + PREFIX_UPDATE_CHUNK_SIZE,
              );
              const values = Prisma.join(
                chunk.map(
                  (code) =>
                    Prisma.sql`(CAST(${code.id} AS UUID), ${code.nextHash}, ${code.nextCiphertext})`,
                ),
              );
              await tx.$executeRaw(Prisma.sql`
                UPDATE "activation_code" AS target
                SET
                  "code_hash" = source."code_hash",
                  "code_ciphertext" = source."code_ciphertext",
                  "updated_at" = CURRENT_TIMESTAMP
                FROM (VALUES ${values}) AS source("id", "code_hash", "code_ciphertext")
                WHERE target."id" = source."id"
              `);
            }
          }

          const updated = await tx.activationCodeBatch.update({
            where: { id: batch.id },
            data: {
              batch_name: input.batchName,
              ...(prefixChange
                ? {
                    code_prefix: nextPrefix,
                    code_revision: { increment: 1 },
                  }
                : {}),
            },
            select: {
              id: true,
              batch_code: true,
              batch_name: true,
              code_prefix: true,
            },
          });
          return { kind: 'UPDATED' as const, batch: updated, prefixChange };
        },
        { maxWait: 10_000, timeout: 120_000 },
      );
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        return { kind: 'PREFIX_CONFLICT' as const };
      }
      throw error;
    }
  }

  async extendCodeExpiry(input: { id: string; months: number; now: Date }) {
    return this.prismaService.$transaction(async (tx) => {
      const code = await tx.activationCode.findFirst({
        where: { id: input.id, batch: { is: { deleted_at: null } } },
        select: { id: true, status: true, expires_at: true },
      });
      if (!code) return { kind: 'NOT_FOUND' as const };
      if (code.status === activation_code_status.ACTIVATED) {
        return { kind: 'ACTIVATED' as const };
      }
      if (code.status === activation_code_status.REVOKED) {
        return { kind: 'REVOKED' as const };
      }
      if (code.expires_at <= input.now) {
        return { kind: 'EXPIRED' as const };
      }

      const expiresAt = addCalendarMonthsUtc(code.expires_at, input.months);
      const updated = await tx.activationCode.updateMany({
        where: {
          id: code.id,
          status: code.status,
          expires_at: { equals: code.expires_at, gt: input.now },
        },
        data: { expires_at: expiresAt },
      });
      if (updated.count !== 1) return { kind: 'CONFLICT' as const };

      return {
        kind: 'EXTENDED' as const,
        previousExpiresAt: code.expires_at,
        expiresAt,
      };
    });
  }

  async extendBatchExpiry(input: {
    batchId: string;
    months: number;
    now: Date;
  }) {
    try {
      return await this.prismaService.$transaction(async (tx) => {
        const batch = await tx.activationCodeBatch.findFirst({
          where: { id: input.batchId, deleted_at: null },
          select: {
            id: true,
            expires_at: true,
            codes: {
              select: { id: true, status: true, expires_at: true },
            },
          },
        });
        if (!batch) return { kind: 'NOT_FOUND' as const };
        if (batch.expires_at <= input.now) {
          return { kind: 'EXPIRED_BATCH' as const };
        }

        const skipped = { activated: 0, revoked: 0, expired: 0 };
        const eligible = batch.codes.filter((code) => {
          if (code.status === activation_code_status.ACTIVATED) {
            skipped.activated += 1;
            return false;
          }
          if (code.status === activation_code_status.REVOKED) {
            skipped.revoked += 1;
            return false;
          }
          if (code.expires_at <= input.now) {
            skipped.expired += 1;
            return false;
          }
          return true;
        });

        if (eligible.length === 0) {
          return {
            kind: 'NO_ELIGIBLE_CODES' as const,
            previousExpiresAt: batch.expires_at,
            expiresAt: batch.expires_at,
            extendedCount: 0,
            skipped,
          };
        }

        const groups = new Map<
          string,
          {
            expiresAt: Date;
            ids: string[];
            statuses: Set<activation_code_status>;
          }
        >();
        for (const code of eligible) {
          const key = code.expires_at.toISOString();
          const group = groups.get(key) ?? {
            expiresAt: code.expires_at,
            ids: [],
            statuses: new Set<activation_code_status>(),
          };
          group.ids.push(code.id);
          group.statuses.add(code.status);
          groups.set(key, group);
        }

        for (const group of groups.values()) {
          const updated = await tx.activationCode.updateMany({
            where: {
              id: { in: group.ids },
              status: { in: [...group.statuses] },
              expires_at: { equals: group.expiresAt, gt: input.now },
            },
            data: {
              expires_at: addCalendarMonthsUtc(group.expiresAt, input.months),
            },
          });
          if (updated.count !== group.ids.length) {
            throw new ActivationCodeBatchExpiryExtensionConflictError();
          }
        }

        const expiresAt = addCalendarMonthsUtc(batch.expires_at, input.months);
        const updatedBatch = await tx.activationCodeBatch.updateMany({
          where: {
            id: batch.id,
            expires_at: { equals: batch.expires_at, gt: input.now },
          },
          data: { expires_at: expiresAt },
        });
        if (updatedBatch.count !== 1) {
          throw new ActivationCodeBatchExpiryExtensionConflictError();
        }

        return {
          kind: 'EXTENDED' as const,
          previousExpiresAt: batch.expires_at,
          expiresAt,
          extendedCount: eligible.length,
          skipped,
        };
      });
    } catch (error) {
      if (error instanceof ActivationCodeBatchExpiryExtensionConflictError) {
        return { kind: 'CONFLICT' as const };
      }
      throw error;
    }
  }

  create(input: CreateActivationCodeBatchRecord) {
    return this.prismaService.activationCodeBatch.create({
      data: {
        batch_code: input.batchCode,
        batch_name: input.batchName,
        code_prefix: input.codePrefix,
        source_product: input.sourceProductId
          ? { connect: { id: input.sourceProductId } }
          : undefined,
        product_sku: input.productSku,
        product_name: input.productName,
        brand: input.brand,
        model: input.model,
        model_year: input.modelYear,
        warranty_duration_months: input.warrantyDurationMonths,
        warranty_method: input.warrantyMethod,
        warranty_terms: input.warrantyTerms,
        quantity: input.quantity,
        expires_at: input.expiresAt,
        created_by: { connect: { id: input.createdById } },
        codes: {
          createMany: {
            data: input.codes.map((code) => ({
              code_hash: code.codeHash,
              code_ciphertext: code.codeCiphertext,
              expires_at: input.expiresAt,
              status: activation_code_status.AVAILABLE,
            })),
          },
        },
      } satisfies Prisma.ActivationCodeBatchCreateInput,
    });
  }

  findWithCodes(id: string) {
    return this.prismaService.activationCodeBatch.findFirst({
      where: { id, deleted_at: null },
      include: {
        codes: {
          where: {
            status: activation_code_status.AVAILABLE,
            expires_at: { gt: new Date() },
          },
          orderBy: { created_at: 'asc' },
        },
      },
    });
  }

  async listCodes(
    batchId: string,
    filters: {
      page?: number;
      limit?: number;
      search?: string;
      status?: activation_code_status;
    },
    scope: 'batch' | 'product' = 'batch',
  ) {
    const { page, limit, skip, take } = normalizePagination(filters);
    const entity =
      scope === 'batch'
        ? await this.prismaService.activationCodeBatch.findUnique({
            where: { id: batchId },
            select: { id: true, deleted_at: true },
          })
        : await this.prismaService.product.findUnique({
            where: { id: batchId },
            select: { id: true },
          });
    if (!entity) return null;
    const search = filters.search?.trim();
    const where: Prisma.ActivationCodeWhereInput = {
      ...(scope === 'batch' ? { batch_id: batchId } : { product_id: batchId }),
      ...(filters.status ? { status: filters.status } : {}),
      ...(search
        ? {
            OR: [
              { code_hash: this.crypto.hash(search) },
              { aliases: { some: { code_hash: this.crypto.hash(search) } } },
            ],
          }
        : {}),
    };
    const [rows, total] = await this.prismaService.$transaction([
      this.prismaService.activationCode.findMany({
        where,
        orderBy:
          scope === 'batch'
            ? [{ product_id: 'asc' }, { created_at: 'asc' }, { id: 'asc' }]
            : [{ created_at: 'desc' }, { id: 'desc' }],
        skip,
        take,
        select: {
          id: true,
          batch: {
            select: {
              batch_code: true,
              batch_name: true,
              product_name: true,
              product_sku: true,
            },
          },
          code_ciphertext: true,
          status: true,
          created_at: true,
          expires_at: true,
          activated_at: true,
          revoked_at: true,
          product: {
            select: {
              id: true,
              product_code: true,
              display_name: true,
            },
          },
          replaced_by: {
            select: { id: true, code_ciphertext: true, status: true },
          },
          replaces: {
            select: { id: true, code_ciphertext: true, status: true },
          },
        },
      }),
      this.prismaService.activationCode.count({ where }),
    ]);

    const result = paginate(
      rows.map((row) => {
        const plaintext = this.crypto.decrypt(row.code_ciphertext);
        return {
          id: row.id,
          batchCode: row.batch.batch_code,
          batchName: row.batch.batch_name,
          productName: row.batch.product_name,
          productSku: row.batch.product_sku,
          // The admin activation-code workspace is an operational screen;
          // staff must be able to read and copy the complete code for every
          // lifecycle state, including revoked/replaced history.
          maskedCode: plaintext,
          copyCode: plaintext,
          status: row.status,
          createdAt: row.created_at,
          expiresAt: row.expires_at,
          activatedAt: row.activated_at,
          revokedAt: row.revoked_at,
          assignedProduct: row.product
            ? {
                id: row.product.id,
                productCode: row.product.product_code,
                displayName: row.product.display_name,
                name: row.product.display_name ?? row.product.product_code,
              }
            : null,
          replacedBy: row.replaced_by
            ? {
                id: row.replaced_by.id,
                maskedCode: this.mask(row.replaced_by.code_ciphertext),
                status: row.replaced_by.status,
              }
            : null,
          replaces: row.replaces
            ? {
                id: row.replaces.id,
                maskedCode: this.mask(row.replaces.code_ciphertext),
                status: row.replaces.status,
              }
            : null,
        };
      }),
      { page, limit, total },
    );
    return {
      ...result,
      ...(scope === 'batch'
        ? {
            batchDeletedAt: 'deleted_at' in entity ? entity.deleted_at : null,
          }
        : {}),
    };
  }

  async listAvailableByProduct(
    productId: string | undefined,
    filters: {
      batchId?: string;
      page?: number;
      limit?: number;
      search?: string;
      assignment?: 'ALL' | 'ASSIGNED' | 'UNASSIGNED';
    },
  ) {
    const { page, limit, skip, take } = normalizePagination(filters);
    const search = filters.search?.trim();
    const product = productId
      ? await this.prismaService.product.findUnique({
          where: { id: productId },
          select: { id: true },
        })
      : null;
    if (productId && !product) return paginate([], { page, limit, total: 0 });
    const baseWhere: Prisma.ActivationCodeWhereInput = {
      batch: { is: { deleted_at: null } },
      ...(filters.batchId ? { batch_id: filters.batchId } : {}),
      ...(product ? { product_id: product.id } : {}),
      ...(!product && filters.assignment === 'ASSIGNED'
        ? { product_id: { not: null } }
        : {}),
      ...(!product && filters.assignment === 'UNASSIGNED'
        ? { product_id: null }
        : {}),
      ...(search
        ? {
            OR: [
              { code_hash: this.crypto.hash(search) },
              { aliases: { some: { code_hash: this.crypto.hash(search) } } },
            ],
          }
        : {}),
    };
    const availableWhere: Prisma.ActivationCodeWhereInput = {
      AND: [
        baseWhere,
        {
          status: activation_code_status.AVAILABLE,
          expires_at: { gt: new Date() },
        },
      ],
    };
    const unavailableWhere: Prisma.ActivationCodeWhereInput = {
      AND: [
        baseWhere,
        {
          NOT: {
            status: activation_code_status.AVAILABLE,
            expires_at: { gt: new Date() },
          },
        },
      ],
    };
    const select = {
      id: true,
      code_ciphertext: true,
      status: true,
      batch: {
        select: {
          batch_code: true,
          batch_name: true,
          product_name: true,
          product_sku: true,
        },
      },
      expires_at: true,
      product: {
        select: {
          id: true,
          product_code: true,
          display_name: true,
        },
      },
    } satisfies Prisma.ActivationCodeSelect;
    const [availableTotal, total] = await this.prismaService.$transaction([
      this.prismaService.activationCode.count({ where: availableWhere }),
      this.prismaService.activationCode.count({ where: baseWhere }),
    ]);
    const availableSkip = Math.min(skip, availableTotal);
    const availableTake = Math.min(
      take,
      Math.max(availableTotal - availableSkip, 0),
    );
    const unavailableSkip = Math.max(skip - availableTotal, 0);
    const unavailableTake = take - availableTake;
    const [availableRows, unavailableRows] = await Promise.all([
      availableTake > 0
        ? this.prismaService.activationCode.findMany({
            where: availableWhere,
            orderBy: [{ created_at: 'asc' }, { id: 'asc' }],
            skip: availableSkip,
            take: availableTake,
            select,
          })
        : Promise.resolve([]),
      unavailableTake > 0
        ? this.prismaService.activationCode.findMany({
            where: unavailableWhere,
            orderBy: [{ status: 'asc' }, { created_at: 'asc' }, { id: 'asc' }],
            skip: unavailableSkip,
            take: unavailableTake,
            select,
          })
        : Promise.resolve([]),
    ]);
    const rows = [...availableRows, ...unavailableRows];
    const now = Date.now();
    return paginate(
      rows.map((row) => {
        const plaintext = this.crypto.decrypt(row.code_ciphertext);
        const status =
          row.status === activation_code_status.AVAILABLE &&
          row.expires_at.getTime() <= now
            ? activation_code_status.EXPIRED
            : row.status;
        return {
          id: row.id,
          maskedCode: plaintext,
          copyCode: plaintext,
          batchCode: row.batch.batch_code,
          batchName: row.batch.batch_name,
          productName: row.batch.product_name,
          productSku: row.batch.product_sku,
          expiresAt: row.expires_at,
          status,
          selectable: status === activation_code_status.AVAILABLE,
          assignedProduct: row.product
            ? {
                id: row.product.id,
                productCode: row.product.product_code,
                displayName: row.product.display_name,
                name: row.product.display_name ?? row.product.product_code,
              }
            : null,
        };
      }),
      { page, limit, total },
    );
  }

  async replaceExpiredCode(expiredId: string, replacementCode: string) {
    const replacementHash = this.crypto.hash(replacementCode);
    return this.prismaService.$transaction(async (tx) => {
      const expired = await tx.activationCode.findFirst({
        where: { id: expiredId, batch: { is: { deleted_at: null } } },
      });
      if (!expired) return { kind: 'NOT_FOUND' as const };
      if (
        expired.status !== activation_code_status.EXPIRED ||
        expired.replaced_by_id
      ) {
        return { kind: 'NOT_REPLACEABLE' as const };
      }
      const replacement = await tx.activationCode.findFirst({
        where: {
          code_hash: replacementHash,
          batch: { is: { deleted_at: null } },
        },
      });
      if (
        !replacement ||
        replacement.status !== activation_code_status.AVAILABLE ||
        replacement.expires_at <= new Date() ||
        replacement.product_id
      ) {
        return { kind: 'INVALID_REPLACEMENT' as const };
      }
      await tx.activationCode.update({
        where: { id: expired.id },
        data: {
          status: activation_code_status.REPLACED,
          replaced_by_id: replacement.id,
          product_id: null,
        },
      });
      if (expired.product_id) {
        await tx.activationCode.update({
          where: { id: replacement.id },
          data: { product_id: expired.product_id },
        });
      }
      return { kind: 'REPLACED' as const, replacementId: replacement.id };
    });
  }

  private mask(ciphertext: string) {
    return this.crypto.decrypt(ciphertext);
  }

  async findByHash(codeHash: string) {
    const current = await this.prismaService.activationCode.findUnique({
      where: { code_hash: codeHash },
      include: { batch: true },
    });
    if (current) return current;

    const alias = await this.prismaService.activationCodeAlias.findUnique({
      where: { code_hash: codeHash },
      select: {
        activation_code: { include: { batch: true } },
      },
    });
    return alias?.activation_code ?? null;
  }

  findById(id: string) {
    return this.prismaService.activationCode.findUnique({
      where: { id },
      include: { batch: true },
    });
  }

  findSelectableForPendingRequest(id: string, requestId: string) {
    return this.prismaService.activationCode.findFirst({
      where: {
        id,
        OR: [
          { status: activation_code_status.AVAILABLE },
          {
            status: activation_code_status.PENDING_APPROVAL,
            OR: [
              { request: { is: { id: requestId } } },
              { request_items: { some: { request_id: requestId } } },
            ],
          },
        ],
      },
      include: { batch: true },
    });
  }

  expireIfNeeded(id: string, now = new Date()) {
    return this.prismaService.activationCode.updateMany({
      where: {
        id,
        status: activation_code_status.AVAILABLE,
        expires_at: { lte: now },
      },
      data: { status: activation_code_status.EXPIRED },
    });
  }

  findAssignmentProduct(id: string) {
    return this.prismaService.product.findUnique({
      where: { id },
      select: {
        id: true,
        product_code: true,
        display_name: true,
        status: true,
        deleted_at: true,
        warranty_duration_months: true,
        category_ref: { select: { activation_code_enabled: true } },
      },
    });
  }

  findCodesForAssignment(ids: string[]) {
    return this.prismaService.activationCode.findMany({
      where: { id: { in: ids }, batch: { is: { deleted_at: null } } },
      select: {
        id: true,
        status: true,
        expires_at: true,
        product_id: true,
        request: { select: { id: true } },
        request_items: { select: { id: true }, take: 1 },
        warranty: { select: { id: true } },
      },
    });
  }

  assignProduct(ids: string[], productId: string, now: Date) {
    return this.prismaService.$transaction(async (tx) => {
      const result = await tx.activationCode.updateMany({
        where: {
          id: { in: ids },
          batch: { is: { deleted_at: null } },
          product_id: null,
          status: activation_code_status.AVAILABLE,
          expires_at: { gt: now },
          request: { is: null },
          request_items: { none: {} },
          warranty: { is: null },
        },
        data: { product_id: productId },
      });
      if (result.count !== ids.length) {
        throw new ProductActivationCodeAssignmentConflictError();
      }
      return result;
    });
  }

  assignProductByBatch(input: {
    batchId: string;
    productId: string;
    now: Date;
    from?: number;
    to?: number;
  }) {
    return this.prismaService.$transaction(async (tx) => {
      const batch = await tx.activationCodeBatch.findFirst({
        where: { id: input.batchId, deleted_at: null },
        select: { id: true },
      });
      if (!batch) return null;

      const codes = await tx.activationCode.findMany({
        where: this.buildAssignableWhere(
          { batch_id: input.batchId },
          input.now,
        ),
        orderBy: [{ created_at: 'asc' }, { id: 'asc' }],
        ...(input.from !== undefined ? { skip: input.from - 1 } : {}),
        ...(input.from !== undefined && input.to !== undefined
          ? { take: input.to - input.from + 1 }
          : {}),
        select: { id: true },
      });
      const activationCodeIds = codes.map((code) => code.id);
      if (activationCodeIds.length === 0) {
        return { activationCodeIds, count: 0 };
      }

      const result = await tx.activationCode.updateMany({
        where: this.buildAssignableWhere(
          { id: { in: activationCodeIds } },
          input.now,
        ),
        data: { product_id: input.productId },
      });
      if (result.count !== activationCodeIds.length) {
        throw new ProductActivationCodeAssignmentConflictError();
      }
      return { activationCodeIds, count: result.count };
    });
  }

  assignProductByQuantity(input: {
    batchIds?: string[];
    productId: string;
    now: Date;
    quantity: number;
  }) {
    return this.prismaService.$transaction(async (tx) => {
      const codes = await tx.activationCode.findMany({
        where: this.buildAssignableWhere(
          input.batchIds?.length ? { batch_id: { in: input.batchIds } } : {},
          input.now,
        ),
        orderBy: [{ expires_at: 'asc' }, { created_at: 'asc' }, { id: 'asc' }],
        select: { id: true },
        take: input.quantity,
      });
      if (codes.length < input.quantity) {
        return {
          availableQuantity: codes.length,
          kind: 'INSUFFICIENT' as const,
        };
      }

      const activationCodeIds = codes.map((code) => code.id);
      const result = await tx.activationCode.updateMany({
        where: this.buildAssignableWhere(
          { id: { in: activationCodeIds } },
          input.now,
        ),
        data: { product_id: input.productId },
      });
      if (result.count !== activationCodeIds.length) {
        throw new ProductActivationCodeAssignmentConflictError();
      }
      return { activationCodeIds, kind: 'ASSIGNED' as const };
    });
  }

  replaceProductAssignment(input: {
    currentActivationCodeId: string;
    replacementActivationCodeId: string;
    productId: string;
    now: Date;
  }) {
    return this.prismaService.$transaction(async (tx) => {
      const released = await tx.activationCode.updateMany({
        where: {
          id: input.currentActivationCodeId,
          product_id: input.productId,
          status: activation_code_status.AVAILABLE,
          expires_at: { gt: input.now },
          request: { is: null },
          request_items: { none: {} },
          warranty: { is: null },
        },
        data: { product_id: null },
      });
      if (released.count !== 1) {
        throw new ProductActivationCodeReplacementConflictError();
      }

      const assigned = await tx.activationCode.updateMany({
        where: {
          id: input.replacementActivationCodeId,
          batch: { is: { deleted_at: null } },
          product_id: null,
          status: activation_code_status.AVAILABLE,
          expires_at: { gt: input.now },
          request: { is: null },
          request_items: { none: {} },
          warranty: { is: null },
        },
        data: { product_id: input.productId },
      });
      if (assigned.count !== 1) {
        throw new ProductActivationCodeReplacementConflictError();
      }
    });
  }

  unassignProduct(ids: string[], now: Date) {
    return this.prismaService.activationCode.updateMany({
      where: {
        id: { in: ids },
        status: activation_code_status.AVAILABLE,
        expires_at: { gt: now },
        request: { is: null },
        request_items: { none: {} },
        warranty: { is: null },
      },
      data: { product_id: null },
    });
  }

  async findExpiredAvailableIds(now: Date, take: number): Promise<string[]> {
    const codes = await this.prismaService.activationCode.findMany({
      where: {
        status: activation_code_status.AVAILABLE,
        expires_at: { lte: now },
      },
      orderBy: [{ expires_at: 'asc' }, { id: 'asc' }],
      select: { id: true },
      take,
    });

    return codes.map((code) => code.id);
  }

  expireAvailableIds(ids: string[], now: Date) {
    return this.prismaService.activationCode.updateMany({
      where: {
        id: { in: ids },
        status: activation_code_status.AVAILABLE,
        expires_at: { lte: now },
      },
      data: { status: activation_code_status.EXPIRED },
    });
  }

  async getReport(
    filters: ActivationCodeReportFilters,
  ): Promise<ActivationCodeReportQueryResult> {
    const where = this.buildReportWhere(filters);
    const [total, grouped, codes] = await Promise.all([
      this.prismaService.activationCode.count({ where }),
      this.prismaService.activationCode.groupBy({
        by: ['status'],
        where,
        _count: { _all: true },
      }),
      this.prismaService.activationCode.findMany({
        where: { ...where, request: { isNot: null } },
        select: {
          status: true,
          request: {
            select: { province_code: true, province_name: true },
          },
        },
      }),
    ]);

    const byStatus = grouped.map((item) => ({
      status: item.status,
      count: item._count._all,
    }));
    const provinces = new Map<
      string,
      ActivationCodeReport['byProvince'][number]
    >();
    for (const code of codes) {
      const provinceCode = code.request?.province_code;
      const provinceName = code.request?.province_name;
      if (!provinceCode || !provinceName) continue;
      const key = provinceCode;
      const current = provinces.get(key) ?? {
        provinceCode,
        provinceName,
        total: 0,
        byStatus: {},
      };
      current.total += 1;
      current.byStatus[code.status] = (current.byStatus[code.status] ?? 0) + 1;
      provinces.set(key, current);
    }

    return {
      total,
      byStatus,
      byProvince: [...provinces.values()].sort((a, b) =>
        a.provinceName.localeCompare(b.provinceName, 'vi'),
      ),
    };
  }

  async listReportRows(
    filters: ActivationCodeReportFilters,
  ): Promise<ActivationCodeReportRow[]> {
    const rows = await this.prismaService.activationCode.findMany({
      where: this.buildReportWhere(filters),
      orderBy: [{ created_at: 'desc' }, { id: 'asc' }],
      take: 50000,
      select: {
        id: true,
        code_ciphertext: true,
        status: true,
        created_at: true,
        expires_at: true,
        activated_at: true,
        batch: {
          select: {
            batch_code: true,
            batch_name: true,
            product_sku: true,
            product_name: true,
          },
        },
        product: {
          select: {
            product_code: true,
            display_name: true,
          },
        },
        request: {
          select: {
            province_code: true,
            province_name: true,
            dealer: { select: { dealer_code: true, name: true } },
          },
        },
      },
    });

    return rows.map((row) => ({
      id: row.id,
      activationCode: this.crypto.decrypt(row.code_ciphertext),
      batchCode: row.batch.batch_code,
      batchName: row.batch.batch_name,
      productSku: row.product?.product_code ?? row.batch.product_sku,
      productName:
        row.product?.display_name ??
        row.product?.product_code ??
        row.batch.product_name,
      status: row.status,
      createdAt: row.created_at,
      expiresAt: row.expires_at,
      activatedAt: row.activated_at,
      provinceCode: row.request?.province_code ?? null,
      provinceName: row.request?.province_name ?? null,
      dealerCode: row.request?.dealer?.dealer_code ?? null,
      dealerName: row.request?.dealer?.name ?? null,
    }));
  }

  revoke(id: string) {
    return this.prismaService.activationCode.updateMany({
      where: this.buildRevocableWhere({ id }),
      data: {
        status: activation_code_status.REVOKED,
        revoked_at: new Date(),
        product_id: null,
      },
    });
  }

  private buildRevocableWhere(
    where: Prisma.ActivationCodeWhereInput,
  ): Prisma.ActivationCodeWhereInput {
    return {
      ...where,
      batch: { is: { deleted_at: null } },
      status: activation_code_status.AVAILABLE,
      request: { is: null },
      request_items: { none: {} },
      warranty: { is: null },
    };
  }

  private buildAssignableWhere(
    where: Prisma.ActivationCodeWhereInput,
    now: Date,
  ): Prisma.ActivationCodeWhereInput {
    return {
      ...where,
      batch: { is: { deleted_at: null } },
      product_id: null,
      status: activation_code_status.AVAILABLE,
      expires_at: { gt: now },
      request: { is: null },
      request_items: { none: {} },
      warranty: { is: null },
    };
  }

  private buildReportWhere(
    filters: ActivationCodeReportFilters,
  ): Prisma.ActivationCodeWhereInput {
    const createdAt: Prisma.DateTimeFilter = {};
    if (filters.dateFrom) createdAt.gte = new Date(filters.dateFrom);
    if (filters.dateTo) createdAt.lte = new Date(filters.dateTo);
    return {
      ...(Object.keys(createdAt).length ? { created_at: createdAt } : {}),
      ...(filters.batchId ? { batch_id: filters.batchId } : {}),
      ...(filters.provinceCode
        ? { request: { province_code: filters.provinceCode } }
        : {}),
    };
  }
}

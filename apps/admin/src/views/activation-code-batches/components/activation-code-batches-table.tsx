"use client";

import { ActivationCodeStatusBadge } from "@/src/components/activation-code-status-badge";
import { ConfirmActionDialog } from "@/src/components/common/confirm-action-dialog";
import type {
  ActivationCodeBatchRevokeScope,
  ExtendActivationCodeBatchExpiryResult,
} from "@repo/shared";
import type { ActivationCodeBatchListItem } from "@/src/services/activation-codes/activation-code-batches.types";
import { formatDate, type ActivationCodePrintJob } from "@repo/shared";
import {
  MAX_ACTIVATION_CODE_PREFIX_LENGTH,
  MIN_ACTIVATION_CODE_PREFIX_LENGTH,
} from "@repo/shared/constants";
import { ACTIVATION_CODE_PREFIX_PATTERN } from "@repo/shared/utils";
import {
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Input,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableScroll,
} from "@repo/ui";
import {
  CalendarPlus,
  Eye,
  MoreHorizontal,
  Pencil,
  Printer,
  QrCode,
  RotateCcw,
  ShieldOff,
  Trash2,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import Link from "next/link";
import { useState } from "react";
import { ACTIVATION_CODE_BATCH_STATUSES } from "../activation-code-batches.constants";
import { ActivationCodePrintDialog } from "./activation-code-print-dialog";
import { ActivationCodeQrPrintDialog } from "./activation-code-qr-print-dialog";
import { ActivationCodeBatchRevokeDialog } from "./activation-code-batch-revoke-dialog";
import { ActivationCodeExpiryExtensionDialog } from "./activation-code-expiry-extension-dialog";
import { ActivationCodeBatchDeleteDialog } from "./activation-code-batch-delete-dialog";

type ActivationCodeBatchesTableProps = {
  canExtend: boolean;
  canPrint: boolean;
  canRevoke: boolean;
  canDelete: boolean;
  items: ActivationCodeBatchListItem[];
  onJobRequested: (
    batch: ActivationCodeBatchListItem,
    job: ActivationCodePrintJob,
  ) => void;
  onRevoke: (
    batch: ActivationCodeBatchListItem,
    scope: ActivationCodeBatchRevokeScope,
  ) => Promise<void>;
  onUpdate: (
    batch: ActivationCodeBatchListItem,
    values: { batchName: string; prefix: string },
  ) => Promise<void>;
  onExtend: (
    batch: ActivationCodeBatchListItem,
    result: ExtendActivationCodeBatchExpiryResult,
  ) => void | Promise<void>;
  onDelete: (batch: ActivationCodeBatchListItem) => Promise<void>;
  onRestore: (batch: ActivationCodeBatchListItem) => Promise<void>;
};

export function ActivationCodeBatchesTable({
  canExtend,
  canPrint,
  canRevoke,
  canDelete,
  items,
  onJobRequested,
  onRevoke,
  onUpdate,
  onExtend,
  onDelete,
  onRestore,
}: ActivationCodeBatchesTableProps) {
  return (
    <>
      <div className="space-y-3 md:hidden">
        {items.map((batch) => (
          <ActivationCodeBatchMobileCard
            batch={batch}
            canExtend={canExtend}
            canPrint={canPrint}
            canRevoke={canRevoke}
            canDelete={canDelete}
            key={batch.id}
            onJobRequested={onJobRequested}
            onRevoke={onRevoke}
            onUpdate={onUpdate}
            onExtend={onExtend}
            onDelete={onDelete}
            onRestore={onRestore}
          />
        ))}
      </div>

      <TableScroll className="hidden rounded-md border border-slate-200 dark:border-slate-800 md:block">
        <Table className="min-w-230 [&_td]:whitespace-nowrap [&_th]:whitespace-nowrap">
          <TableHeader>
            <ActivationCodeBatchTableHeader />
          </TableHeader>
          <TableBody>
            {items.map((batch) => (
              <ActivationCodeBatchTableRow
                batch={batch}
                canExtend={canExtend}
                canPrint={canPrint}
                canRevoke={canRevoke}
                canDelete={canDelete}
                key={batch.id}
                onJobRequested={onJobRequested}
                onRevoke={onRevoke}
                onUpdate={onUpdate}
                onExtend={onExtend}
                onDelete={onDelete}
                onRestore={onRestore}
              />
            ))}
          </TableBody>
        </Table>
      </TableScroll>
    </>
  );
}

function ActivationCodeBatchTableHeader() {
  const t = useTranslations("ActivationCodeBatches");

  return (
    <TableRow>
      <TableHead>{t("columns.batch")}</TableHead>
      <TableHead>{t("columns.quantity")}</TableHead>
      <TableHead>{t("columns.assignment")}</TableHead>
      <TableHead>{t("columns.status")}</TableHead>
      <TableHead>{t("columns.createdAt")}</TableHead>
      <TableHead>{t("columns.expiresAt")}</TableHead>
      <TableHead aria-label={t("columns.actions")} className="w-12" />
    </TableRow>
  );
}

function ActivationCodeBatchTableRow({
  batch,
  canExtend,
  canPrint,
  canRevoke,
  canDelete,
  onJobRequested,
  onRevoke,
  onUpdate,
  onExtend,
  onDelete,
  onRestore,
}: {
  batch: ActivationCodeBatchListItem;
  canExtend: boolean;
  canPrint: boolean;
  canRevoke: boolean;
  canDelete: boolean;
  onJobRequested: ActivationCodeBatchesTableProps["onJobRequested"];
  onRevoke: ActivationCodeBatchesTableProps["onRevoke"];
  onUpdate: ActivationCodeBatchesTableProps["onUpdate"];
  onExtend: ActivationCodeBatchesTableProps["onExtend"];
  onDelete: ActivationCodeBatchesTableProps["onDelete"];
  onRestore: ActivationCodeBatchesTableProps["onRestore"];
}) {
  const locale = useLocale();
  const t = useTranslations("ActivationCodeBatches");

  return (
    <TableRow>
      <TableCell className="font-medium text-slate-950 dark:text-slate-50">
        <div>
          <div className="flex items-center gap-2">
            <p>{batch.batchName}</p>
            {batch.deletedAt ? (
              <span className="rounded-sm bg-red-50 px-1.5 py-0.5 text-xs font-medium text-red-700 dark:bg-red-950/40 dark:text-red-300">
                {t("deletedBadge")}
              </span>
            ) : null}
          </div>
          <div className="mt-0.5 flex items-center gap-2 text-xs font-normal text-slate-500 dark:text-slate-400">
            <span>{batch.batchCode}</span>
            <span
              className="rounded-sm bg-slate-100 px-1.5 py-0.5 font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-200"
              title={t("prefixLabel")}
            >
              {batch.prefix}
            </span>
          </div>
        </div>
      </TableCell>
      <TableCell className="tabular-nums">{batch.quantity}</TableCell>
      <TableCell>
        <ActivationCodeAssignmentProgress batch={batch} />
      </TableCell>
      <TableCell>
        <ActivationCodeStatusCounts batch={batch} />
      </TableCell>
      <TableCell>{formatDate(batch.createdAt, { locale })}</TableCell>
      <TableCell>{formatDate(batch.expiresAt, { locale })}</TableCell>
      <TableCell className="text-right">
        <ActivationCodeBatchActionsMenu
          batch={batch}
          canExtend={canExtend}
          canPrint={canPrint}
          canRevoke={canRevoke}
          canDelete={canDelete}
          onJobRequested={onJobRequested}
          onRevoke={onRevoke}
          onUpdate={onUpdate}
          onExtend={onExtend}
          onDelete={onDelete}
          onRestore={onRestore}
        />
      </TableCell>
    </TableRow>
  );
}

function ActivationCodeBatchMobileCard({
  batch,
  canExtend,
  canPrint,
  canRevoke,
  canDelete,
  onJobRequested,
  onRevoke,
  onUpdate,
  onExtend,
  onDelete,
  onRestore,
}: {
  batch: ActivationCodeBatchListItem;
  canExtend: boolean;
  canPrint: boolean;
  canRevoke: boolean;
  canDelete: boolean;
  onJobRequested: ActivationCodeBatchesTableProps["onJobRequested"];
  onRevoke: ActivationCodeBatchesTableProps["onRevoke"];
  onUpdate: ActivationCodeBatchesTableProps["onUpdate"];
  onExtend: ActivationCodeBatchesTableProps["onExtend"];
  onDelete: ActivationCodeBatchesTableProps["onDelete"];
  onRestore: ActivationCodeBatchesTableProps["onRestore"];
}) {
  const locale = useLocale();
  const t = useTranslations("ActivationCodeBatches");

  return (
    <article className="rounded-md border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="truncate font-medium text-slate-950 dark:text-slate-50">
            <div className="flex items-center gap-2">
              <p className="truncate font-medium">{batch.batchName}</p>
              {batch.deletedAt ? (
                <span className="shrink-0 rounded-sm bg-red-50 px-1.5 py-0.5 text-xs font-medium text-red-700 dark:bg-red-950/40 dark:text-red-300">
                  {t("deletedBadge")}
                </span>
              ) : null}
            </div>
            <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="truncate">{batch.batchCode}</span>
              <span
                className="shrink-0 rounded-sm bg-slate-100 px-1.5 py-0.5 font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-200"
                title={t("prefixLabel")}
              >
                {batch.prefix}
              </span>
            </div>
          </div>
          <ProductSummary batch={batch} />
        </div>
        <ActivationCodeBatchActionsMenu
          batch={batch}
          canExtend={canExtend}
          canPrint={canPrint}
          canRevoke={canRevoke}
          canDelete={canDelete}
          onJobRequested={onJobRequested}
          onRevoke={onRevoke}
          onUpdate={onUpdate}
          onExtend={onExtend}
          onDelete={onDelete}
          onRestore={onRestore}
        />
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
        <div>
          <dt className="text-xs font-medium uppercase text-slate-500">
            {t("columns.quantity")}
          </dt>
          <dd className="mt-1 tabular-nums">{batch.quantity}</dd>
        </div>
        <div>
          <dt className="text-xs font-medium uppercase text-slate-500">
            {t("columns.assignment")}
          </dt>
          <dd className="mt-2">
            <ActivationCodeAssignmentProgress batch={batch} />
          </dd>
        </div>
        <div>
          <dt className="text-xs font-medium uppercase text-slate-500">
            {t("columns.expiresAt")}
          </dt>
          <dd className="mt-1">{formatDate(batch.expiresAt, { locale })}</dd>
        </div>
        <div className="col-span-2">
          <dt className="text-xs font-medium uppercase text-slate-500">
            {t("columns.status")}
          </dt>
          <dd className="mt-2">
            <ActivationCodeStatusCounts batch={batch} />
          </dd>
        </div>
      </dl>
    </article>
  );
}

function ActivationCodeAssignmentProgress({
  batch,
}: {
  batch: ActivationCodeBatchListItem;
}) {
  const t = useTranslations("ActivationCodeBatches");

  return (
    <span className="inline-flex rounded-md bg-indigo-50 px-2 py-1 text-xs font-medium tabular-nums text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300">
      {t("assignedProgress", {
        assigned: batch.assignedCount,
        total: batch.quantity,
      })}
    </span>
  );
}

function ProductSummary({ batch }: { batch: ActivationCodeBatchListItem }) {
  return (
    <div className="min-w-0 max-w-72">
      <p className="truncate font-medium">{batch.productName}</p>
      <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
        {batch.productSku}
      </p>
    </div>
  );
}

function ActivationCodeStatusCounts({
  batch,
}: {
  batch: ActivationCodeBatchListItem;
}) {
  return (
    <div className="flex flex-wrap gap-1">
      {ACTIVATION_CODE_BATCH_STATUSES.map((status) => {
        const count = batch.statusCounts[status] ?? 0;
        if (count === 0) return null;

        return (
          <ActivationCodeStatusBadge
            className="px-2 py-1 text-xs"
            count={count}
            key={status}
            status={status}
          />
        );
      })}
    </div>
  );
}

function ActivationCodeBatchActionsMenu({
  batch,
  canExtend,
  canPrint,
  canRevoke,
  canDelete,
  onJobRequested,
  onRevoke,
  onUpdate,
  onExtend,
  onDelete,
  onRestore,
}: {
  batch: ActivationCodeBatchListItem;
  canExtend: boolean;
  canPrint: boolean;
  canRevoke: boolean;
  canDelete: boolean;
  onJobRequested: ActivationCodeBatchesTableProps["onJobRequested"];
  onRevoke: ActivationCodeBatchesTableProps["onRevoke"];
  onUpdate: ActivationCodeBatchesTableProps["onUpdate"];
  onExtend: ActivationCodeBatchesTableProps["onExtend"];
  onDelete: ActivationCodeBatchesTableProps["onDelete"];
  onRestore: ActivationCodeBatchesTableProps["onRestore"];
}) {
  const t = useTranslations("ActivationCodeBatches");
  const locale = useLocale();
  const [printOpen, setPrintOpen] = useState(false);
  const [qrPrintOpen, setQrPrintOpen] = useState(false);
  const [revokeOpen, setRevokeOpen] = useState(false);
  const [renameOpen, setRenameOpen] = useState(false);
  const [extendOpen, setExtendOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [restoreOpen, setRestoreOpen] = useState(false);
  const [actionPending, setActionPending] = useState(false);
  const [renameValue, setRenameValue] = useState(batch.batchName);
  const [renamePrefix, setRenamePrefix] = useState(batch.prefix);
  const canRevokeAvailable =
    !batch.deletedAt && canRevoke && (batch.statusCounts.AVAILABLE ?? 0) > 0;
  const canExtendBatch =
    !batch.deletedAt &&
    canExtend &&
    new Date(batch.expiresAt).getTime() > Date.now();

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            aria-label={t("openActions", { batch: batch.batchCode })}
            className="size-10 md:size-9"
            size="icon"
            variant="ghost"
          >
            <MoreHorizontal className="size-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {!batch.deletedAt ? (
            <DropdownMenuItem
              onSelect={() => {
                setRenameValue(batch.batchName);
                setRenamePrefix(batch.prefix);
                setRenameOpen(true);
              }}
            >
              <Pencil className="mr-2 size-4" />
              {t("renameAction")}
            </DropdownMenuItem>
          ) : null}
          <DropdownMenuItem asChild>
            <Link href={`/activation-code-batches/${batch.id}`}>
              <Eye className="mr-2 size-4" />
              {t("viewDetails")}
            </Link>
          </DropdownMenuItem>
          {!batch.deletedAt && canPrint ? (
            <>
              <DropdownMenuItem onSelect={() => setPrintOpen(true)}>
                <Printer className="mr-2 size-4" />
                {t("printAction")}
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setQrPrintOpen(true)}>
                <QrCode className="mr-2 size-4" />
                {t("qrPrintAction")}
              </DropdownMenuItem>
            </>
          ) : null}
          {canExtendBatch ? (
            <DropdownMenuItem onSelect={() => setExtendOpen(true)}>
              <CalendarPlus className="mr-2 size-4" />
              {t("extendExpiryAction")}
            </DropdownMenuItem>
          ) : null}
          {canRevokeAvailable ? (
            <DropdownMenuItem
              className="text-red-600 focus:text-red-700 dark:text-red-400"
              onSelect={() => setRevokeOpen(true)}
            >
              <ShieldOff className="mr-2 size-4" />
              {t("revokeAction")}
            </DropdownMenuItem>
          ) : null}
          {canDelete && !batch.deletedAt ? (
            <DropdownMenuItem
              className="text-red-600 focus:text-red-700 dark:text-red-400"
              onSelect={() => setDeleteOpen(true)}
            >
              <Trash2 className="mr-2 size-4" />
              {t("deleteAction")}
            </DropdownMenuItem>
          ) : null}
          {canDelete && batch.deletedAt ? (
            <DropdownMenuItem onSelect={() => setRestoreOpen(true)}>
              <RotateCcw className="mr-2 size-4" />
              {t("restoreAction")}
            </DropdownMenuItem>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>
      {!batch.deletedAt && canPrint ? (
        <>
          <ActivationCodePrintDialog
            batch={batch}
            onJobRequested={onJobRequested}
            onOpenChange={setPrintOpen}
            open={printOpen}
          />
          <ActivationCodeQrPrintDialog
            batch={batch}
            onJobRequested={onJobRequested}
            onOpenChange={setQrPrintOpen}
            open={qrPrintOpen}
          />
        </>
      ) : null}
      {!batch.deletedAt ? (
        <>
          <ActivationCodeBatchRevokeDialog
            batch={batch}
            onOpenChange={setRevokeOpen}
            onRevoke={onRevoke}
            open={revokeOpen}
          />
          <ActivationCodeExpiryExtensionDialog
            onExtended={(result) =>
              onExtend(batch, result as ExtendActivationCodeBatchExpiryResult)
            }
            onOpenChange={setExtendOpen}
            open={extendOpen}
            target={{
              expiresAt: batch.expiresAt,
              id: batch.id,
              kind: "batch",
              label: batch.batchCode,
            }}
          />
        </>
      ) : null}
      {canDelete && !batch.deletedAt ? (
        <ActivationCodeBatchDeleteDialog
          batch={batch}
          isDeleting={actionPending}
          onConfirm={() => {
            setActionPending(true);
            void onDelete(batch)
              .then(() => setDeleteOpen(false))
              .finally(() => setActionPending(false));
          }}
          onOpenChange={setDeleteOpen}
          open={deleteOpen}
        />
      ) : null}
      {canDelete && batch.deletedAt ? (
        <ConfirmActionDialog
          cancelLabel={t("cancel")}
          confirmLabel={t("restoreConfirm")}
          description={t("restoreDescription", { name: batch.batchName })}
          isLoading={actionPending}
          onConfirm={() => {
            setActionPending(true);
            void onRestore(batch)
              .then(() => setRestoreOpen(false))
              .finally(() => setActionPending(false));
          }}
          onOpenChange={setRestoreOpen}
          open={restoreOpen}
          title={t("restoreTitle")}
        />
      ) : null}
      <Dialog open={renameOpen} onOpenChange={setRenameOpen}>
        <DialogContent className="space-y-5 sm:max-w-xl">
          <div className="space-y-1.5">
            <DialogTitle className="text-lg font-semibold text-slate-950 dark:text-slate-50">
              {t("renameTitle")}
            </DialogTitle>
            <DialogDescription className="text-sm leading-6 text-slate-500 dark:text-slate-400">
              {t("renameDescription")}
            </DialogDescription>
          </div>
          <form
            className="space-y-5"
            onSubmit={(event) => {
              event.preventDefault();
              const nextName = renameValue.trim();
              const nextPrefix = renamePrefix.trim().toUpperCase();
              if (
                !nextName ||
                !ACTIVATION_CODE_PREFIX_PATTERN.test(nextPrefix) ||
                nextPrefix.length < MIN_ACTIVATION_CODE_PREFIX_LENGTH ||
                nextPrefix.length > MAX_ACTIVATION_CODE_PREFIX_LENGTH
              ) {
                return;
              }
              void onUpdate(batch, {
                batchName: nextName,
                prefix: nextPrefix,
              }).then(() => setRenameOpen(false));
            }}
          >
            <label className="block space-y-2 text-sm font-medium text-slate-900 dark:text-slate-100">
              {t("renameInputLabel")}
              <Input
                autoFocus
                maxLength={120}
                onChange={(event) => setRenameValue(event.target.value)}
                value={renameValue}
              />
            </label>
            <label className="block space-y-2 text-sm font-medium text-slate-900 dark:text-slate-100">
              {t("renamePrefixLabel")}
              <Input
                autoComplete="off"
                maxLength={MAX_ACTIVATION_CODE_PREFIX_LENGTH}
                minLength={MIN_ACTIVATION_CODE_PREFIX_LENGTH}
                onChange={(event) =>
                  setRenamePrefix(
                    event.target.value
                      .toUpperCase()
                      .replace(/[^A-Z0-9]/g, "")
                      .slice(0, MAX_ACTIVATION_CODE_PREFIX_LENGTH),
                  )
                }
                pattern={ACTIVATION_CODE_PREFIX_PATTERN.source}
                required
                value={renamePrefix}
              />
              <span className="block text-xs font-normal leading-5 text-slate-500 dark:text-slate-400">
                {t("renamePrefixDescription")}
              </span>
            </label>
            {renamePrefix !== batch.prefix ? (
              <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm leading-5 text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
                {t("prefixChangeWarning", {
                  from: batch.prefix,
                  to: renamePrefix || "—",
                })}
              </div>
            ) : null}
            {(batch.prefixHistory ?? []).length ? (
              <div className="max-h-48 space-y-2 overflow-y-auto overscroll-contain border-t border-slate-200 pt-4 pr-1 dark:border-slate-800">
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                  {t("prefixHistoryTitle")}
                </p>
                <ul className="space-y-2 text-xs text-slate-500 dark:text-slate-400">
                  {(batch.prefixHistory ?? []).map((change) => (
                    <li
                      className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1"
                      key={change.id}
                    >
                      <span className="font-medium text-slate-700 dark:text-slate-200">
                        {change.fromPrefix} → {change.toPrefix}
                      </span>
                      <span>
                        {t("prefixHistoryMeta", {
                          actor: change.changedBy.name,
                          date: formatDate(change.changedAt, { locale }),
                        })}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            <div className="flex justify-end gap-2">
              <DialogClose asChild>
                <Button type="button" variant="secondary">
                  {t("cancel")}
                </Button>
              </DialogClose>
              <Button
                disabled={
                  !renameValue.trim() ||
                  renamePrefix.length < MIN_ACTIVATION_CODE_PREFIX_LENGTH
                }
                type="submit"
              >
                {t("renameSubmit")}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

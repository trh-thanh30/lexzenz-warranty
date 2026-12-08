"use client";

import type { WarrantyActivationRequestSummary } from "@repo/shared";
import {
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  Label,
  Textarea,
} from "@repo/ui";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import type { WarrantyActivationRequestAction } from "../warranty-activation-requests.types";

type LifecycleAction = Extract<
  WarrantyActivationRequestAction,
  "cancel" | "delete" | "restore"
>;

export function WarrantyActivationRequestLifecycleDialog({
  action,
  isPending,
  onConfirm,
  onOpenChange,
  open,
  request,
}: {
  action: LifecycleAction;
  isPending: boolean;
  onConfirm: (reason?: string) => void;
  onOpenChange: (open: boolean) => void;
  open: boolean;
  request: WarrantyActivationRequestSummary | null;
}) {
  const t = useTranslations("WarrantyActivationRequestsAdmin");
  const [reason, setReason] = useState("");
  const requiresReason = action !== "restore";
  const normalizedReason = reason.trim();

  useEffect(() => {
    if (!open) setReason("");
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogTitle className="text-base font-semibold">
          {t(`lifecycle.${action}.title`)}
        </DialogTitle>
        <DialogDescription className="mt-1 text-sm font-medium text-slate-500">
          {t(`lifecycle.${action}.description`, {
            code: request?.requestCode ?? "-",
          })}
        </DialogDescription>

        {requiresReason ? (
          <div className="mt-4 space-y-2">
            <Label htmlFor="activation-request-lifecycle-reason">
              {t("lifecycle.reason")}
            </Label>
            <Textarea
              autoFocus
              id="activation-request-lifecycle-reason"
              maxLength={1000}
              onChange={(event) => setReason(event.target.value)}
              placeholder={t("lifecycle.reasonPlaceholder")}
              rows={4}
              value={reason}
            />
          </div>
        ) : null}

        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <DialogClose asChild>
            <Button type="button" variant="secondary">
              {t("lifecycle.close")}
            </Button>
          </DialogClose>
          <Button
            disabled={
              isPending || (requiresReason && normalizedReason.length < 3)
            }
            onClick={() =>
              onConfirm(requiresReason ? normalizedReason : undefined)
            }
            type="button"
            variant={action === "restore" ? "primary" : "destructive"}
          >
            {isPending
              ? t("lifecycle.processing")
              : t(`lifecycle.${action}.confirm`)}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

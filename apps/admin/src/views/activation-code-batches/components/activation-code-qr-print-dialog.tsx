"use client";

import {
  ActivationCodePrintFormDialog,
  type ActivationCodePrintDialogProps,
} from "./activation-code-print-dialog";

export function ActivationCodeQrPrintDialog(
  props: ActivationCodePrintDialogProps,
) {
  return <ActivationCodePrintFormDialog {...props} labelType="QR" />;
}

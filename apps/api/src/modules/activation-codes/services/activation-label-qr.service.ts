import clientConfig from '@/config/client.config';
import { Inject, Injectable } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import {
  isActivationCodeFormatValid,
  normalizeActivationCode,
} from '@repo/shared/utils';
import QRCode from 'qrcode';

const QR_ERROR_CORRECTION_LEVEL = 'M';
const QR_QUIET_ZONE_MODULES = 4;

@Injectable()
export class ActivationLabelQrService {
  constructor(
    @Inject(clientConfig.KEY)
    private readonly config: ConfigType<typeof clientConfig>,
  ) {}

  buildActivationUrl(code: string) {
    const normalizedCode = normalizeActivationCode(code);
    if (!isActivationCodeFormatValid(normalizedCode)) {
      throw new Error('ACTIVATION_CODE_QR_CODE_INVALID');
    }

    const configuredUrl = this.config.warrantyActivationUrl;
    if (!configuredUrl) {
      throw new Error('CLIENT_WARRANTY_ACTIVATION_URL_REQUIRED');
    }

    const activationUrl = new URL(configuredUrl);
    activationUrl.hash = new URLSearchParams({
      code: normalizedCode,
    }).toString();
    return activationUrl.toString();
  }

  createSvg(code: string) {
    return QRCode.toString(this.buildActivationUrl(code), {
      errorCorrectionLevel: QR_ERROR_CORRECTION_LEVEL,
      margin: QR_QUIET_ZONE_MODULES,
      type: 'svg',
    });
  }
}

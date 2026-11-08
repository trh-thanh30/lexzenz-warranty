import clientConfig from '@/config/client.config';
import { Inject, Injectable } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import type { ActivationQrLabelRenderOptions } from '@repo/shared';
import { DEFAULT_ACTIVATION_QR_LABEL_RENDER_OPTIONS } from '@repo/shared/constants';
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

  createSvg(
    code: string,
    options: ActivationQrLabelRenderOptions = DEFAULT_ACTIVATION_QR_LABEL_RENDER_OPTIONS,
  ) {
    const activationUrl = this.buildActivationUrl(code);
    if (options.qrStyle === 'ROUNDED') {
      return Promise.resolve(
        renderRoundedQrSvg(activationUrl, options.foregroundColor),
      );
    }

    return QRCode.toString(activationUrl, {
      color: {
        dark: options.foregroundColor,
        light: '#FFFFFFFF',
      },
      errorCorrectionLevel: QR_ERROR_CORRECTION_LEVEL,
      margin: QR_QUIET_ZONE_MODULES,
      type: 'svg',
    });
  }
}

function renderRoundedQrSvg(value: string, foregroundColor: string) {
  const qr = QRCode.create(value, {
    errorCorrectionLevel: QR_ERROR_CORRECTION_LEVEL,
  });
  const moduleCount = qr.modules.size;
  const svgSize = moduleCount + QR_QUIET_ZONE_MODULES * 2;
  const squareModules: string[] = [];
  const roundedRuns: string[] = [];

  for (let row = 0; row < moduleCount; row += 1) {
    let runStart = -1;
    const flushRoundedRun = (runEnd: number) => {
      if (runStart < 0) return;
      const runLength = runEnd - runStart;
      roundedRuns.push(
        `M${runStart + QR_QUIET_ZONE_MODULES + 0.5} ${row + QR_QUIET_ZONE_MODULES + 0.5}h${runLength - 1}`,
      );
      runStart = -1;
    };

    for (let column = 0; column <= moduleCount; column += 1) {
      const isDark =
        column < moduleCount && Boolean(qr.modules.get(row, column));
      const isReserved = isDark && Boolean(qr.modules.isReserved(row, column));

      if (isReserved) {
        flushRoundedRun(column);
        const x = column + QR_QUIET_ZONE_MODULES;
        const y = row + QR_QUIET_ZONE_MODULES;
        squareModules.push(`M${x} ${y}h1v1H${x}z`);
      } else if (isDark) {
        if (runStart < 0) runStart = column;
      } else {
        flushRoundedRun(column);
      }
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${svgSize} ${svgSize}" shape-rendering="geometricPrecision"><path fill="#FFFFFF" d="M0 0h${svgSize}v${svgSize}H0z"/><path fill="${foregroundColor}" d="${squareModules.join('')}"/><path fill="none" stroke="${foregroundColor}" stroke-width="0.82" stroke-linecap="round" d="${roundedRuns.join('')}"/></svg>`;
}

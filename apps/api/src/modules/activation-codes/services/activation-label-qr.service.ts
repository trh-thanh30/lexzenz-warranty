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
const ROUNDED_QR_MODULE_INSET = 0.04;
const ROUNDED_QR_MODULE_SIZE = 1 - ROUNDED_QR_MODULE_INSET * 2;
const ROUNDED_QR_MODULE_RADIUS = 0.2;
const ROUNDED_QR_MODULE_STRAIGHT_EDGE =
  ROUNDED_QR_MODULE_SIZE - ROUNDED_QR_MODULE_RADIUS * 2;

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

    return Promise.resolve(
      renderSquareQrSvg(activationUrl, options.foregroundColor),
    );
  }
}

function renderSquareQrSvg(value: string, foregroundColor: string) {
  const qr = QRCode.create(value, {
    errorCorrectionLevel: QR_ERROR_CORRECTION_LEVEL,
  });
  const moduleCount = qr.modules.size;
  const svgSize = moduleCount + QR_QUIET_ZONE_MODULES * 2;
  const squareModules: string[] = [];

  for (let row = 0; row < moduleCount; row += 1) {
    for (let column = 0; column < moduleCount; column += 1) {
      if (!qr.modules.get(row, column)) continue;
      const x = column + QR_QUIET_ZONE_MODULES;
      const y = row + QR_QUIET_ZONE_MODULES;
      squareModules.push(`M${x} ${y}h1v1H${x}z`);
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${svgSize} ${svgSize}" shape-rendering="crispEdges"><path fill="#FFFFFF" d="M0 0h${svgSize}v${svgSize}H0z"/><path data-module-shape="square" fill="${foregroundColor}" d="${squareModules.join('')}"/></svg>`;
}

function renderRoundedQrSvg(value: string, foregroundColor: string) {
  const qr = QRCode.create(value, {
    errorCorrectionLevel: QR_ERROR_CORRECTION_LEVEL,
  });
  const moduleCount = qr.modules.size;
  const svgSize = moduleCount + QR_QUIET_ZONE_MODULES * 2;
  const squareModules: string[] = [];
  const roundedModules: string[] = [];

  for (let row = 0; row < moduleCount; row += 1) {
    for (let column = 0; column < moduleCount; column += 1) {
      const isDark = Boolean(qr.modules.get(row, column));
      if (!isDark) continue;

      const isReserved = Boolean(qr.modules.isReserved(row, column));
      const x = column + QR_QUIET_ZONE_MODULES;
      const y = row + QR_QUIET_ZONE_MODULES;
      if (isReserved) {
        squareModules.push(`M${x} ${y}h1v1H${x}z`);
      } else {
        roundedModules.push(renderRoundedModulePath(x, y));
      }
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${svgSize} ${svgSize}" shape-rendering="geometricPrecision"><path fill="#FFFFFF" d="M0 0h${svgSize}v${svgSize}H0z"/><path fill="${foregroundColor}" d="${squareModules.join('')}"/><path data-module-shape="rounded" fill="${foregroundColor}" d="${roundedModules.join('')}"/></svg>`;
}

function renderRoundedModulePath(x: number, y: number) {
  const left = x + ROUNDED_QR_MODULE_INSET;
  const top = y + ROUNDED_QR_MODULE_INSET;
  const radius = ROUNDED_QR_MODULE_RADIUS;
  const edge = ROUNDED_QR_MODULE_STRAIGHT_EDGE;

  return `M${left + radius} ${top}h${edge}a${radius} ${radius} 0 0 1 ${radius} ${radius}v${edge}a${radius} ${radius} 0 0 1 -${radius} ${radius}h-${edge}a${radius} ${radius} 0 0 1 -${radius} -${radius}v-${edge}a${radius} ${radius} 0 0 1 ${radius} -${radius}z`;
}

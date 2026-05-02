import type {
  ApiResult,
  LicenseRequest,
  PaymentRequest,
  PaymentResponse,
  QrCode,
  VerifyLicenseResponse,
} from '../types';

export class ApiService {
  private static readonly DEFAULT_TIMEOUT = 30000;
  private static readonly DEFAULT_BASE_URL = 'https://api.apklis.cu';
  private static readonly LICENSE_URL = 'license/v1/license';

  private timeout: number;
  private baseUrl: string;

  constructor(options?: { timeout?: number; baseUrl?: string }) {
    this.timeout = options?.timeout ?? ApiService.DEFAULT_TIMEOUT;
    this.baseUrl = options?.baseUrl ?? ApiService.DEFAULT_BASE_URL;
  }

  async payLicenseWithTF(
    request: PaymentRequest,
    licenseUUID: string,
    accessToken: string,
    deviceLanguage: string
  ): Promise<ApiResult<PaymentResponse>> {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), this.timeout);

      const response = await fetch(
        `${this.baseUrl}/${ApiService.LICENSE_URL}/${licenseUUID}/pay-with-transfermovil/`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${accessToken}`,
            'Accept-Language': deviceLanguage,
          },
          body: JSON.stringify(request),
          signal: controller.signal,
        }
      );

      clearTimeout(timeoutId);

      const headers: Record<string, string> = {};
      response.headers.forEach((value: string, key: string) => {
        headers[key] = value;
      });

      const responseBody = await response.text();

      if (!response.ok) {
        return {
          type: 'error',
          code: response.status,
          message: responseBody || `HTTP ${response.status}: ${response.statusText}`,
          headers,
        };
      }

      try {
        const licenseResponse = JSON.parse(responseBody) as VerifyLicenseResponse;
        if (licenseResponse.license || licenseResponse.expire_in) {
          return {
            type: 'success',
            data: { type: 'direct_license', license: licenseResponse },
            headers,
          };
        }
      } catch {
        // Not direct license, continue
      }

      const qrCode = JSON.parse(responseBody) as QrCode;
      return {
        type: 'success',
        data: { type: 'qr', qrCode },
        headers,
      };
    } catch (error) {
      if (error instanceof Error) {
        return { type: 'exception', error };
      }
      return { type: 'exception', error: new Error(String(error)) };
    }
  }

  async verifyCurrentLicense(
    request: LicenseRequest,
    accessToken: string,
    deviceLanguage: string
  ): Promise<ApiResult<VerifyLicenseResponse>> {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), this.timeout);

      const response = await fetch(
        `${this.baseUrl}/${ApiService.LICENSE_URL}/verify/`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${accessToken}`,
            'Accept-Language': deviceLanguage,
          },
          body: JSON.stringify(request),
          signal: controller.signal,
        }
      );

      clearTimeout(timeoutId);

      const headers: Record<string, string> = {};
      response.headers.forEach((value: string, key: string) => {
        headers[key] = value;
      });

      const responseBody = await response.text();

      if (!response.ok) {
        return {
          type: 'error',
          code: response.status,
          message: responseBody || `HTTP ${response.status}: ${response.statusText}`,
          headers,
        };
      }

      const licenseResponse = JSON.parse(responseBody) as VerifyLicenseResponse;
      return {
        type: 'success',
        data: licenseResponse,
        headers,
      };
    } catch (error) {
      if (error instanceof Error) {
        return { type: 'exception', error };
      }
      return { type: 'exception', error: new Error(String(error)) };
    }
  }
}
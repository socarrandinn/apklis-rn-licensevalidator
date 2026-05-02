import { ApiService } from './services/ApiService';
import { WebSocketClient, WebSocketHolder } from './services/WebSocketClient';
import { SignatureVerificationService } from './services/SignatureVerificationService';
import type {
  LicenseCallback,
  LicenseError,
  LicenseResponse,
  ApklisValidatorOptions,
  ApklisAccountData,
  PaymentRequest,
  LicenseRequest,
} from './types';

export class ApklisLicenseValidator {
  private apiService: ApiService;
  private signatureService: SignatureVerificationService;
  private wsClient: WebSocketClient | null = null;
  private options: Required<ApklisValidatorOptions>;

  constructor(options?: ApklisValidatorOptions) {
    this.options = {
      timeout: options?.timeout ?? 30000,
      baseUrl: options?.baseUrl ?? 'https://api.apklis.cu',
      maxReconnectAttempts: options?.maxReconnectAttempts ?? 10,
      pingInterval: options?.pingInterval ?? 30000,
    };

    this.apiService = new ApiService({
      timeout: this.options.timeout,
      baseUrl: this.options.baseUrl,
    });

    this.signatureService = new SignatureVerificationService();
  }

  async purchaseLicense(
    accountData: ApklisAccountData,
    licenseUUID: string,
    callback: LicenseCallback
  ): Promise<void> {
    try {
      if (!licenseUUID || licenseUUID.trim() === '') {
        callback.onError({
          code: 'INVALID_ARGUMENT',
          message: 'License UUID cannot be empty',
        });
        return;
      }

      if (!accountData.accessToken) {
        callback.onError({
          code: 'INVALID_ARGUMENT',
          message: 'Access token is required',
        });
        return;
      }

      if (!accountData.deviceId) {
        callback.onError({
          code: 'INVALID_ARGUMENT',
          message: 'Device ID is required',
        });
        return;
      }

      const request: PaymentRequest = {
        device: accountData.deviceId,
      };

      const result = await this.apiService.payLicenseWithTF(
        request,
        licenseUUID,
        accountData.accessToken,
        'es'
      );

      if (result.type === 'exception') {
        callback.onError({
          code: 'PURCHASE_ERROR',
          message: result.error.message,
          exception: result.error,
        });
        return;
      }

      if (result.type === 'error') {
        callback.onError({
          code: 'PURCHASE_ERROR',
          message: result.message,
        });
        return;
      }

      if (result.headers) {
        const isValid = await this.signatureService.verifyResponse(
          result.headers,
          accountData.code || ''
        );
        if (!isValid) {
          callback.onError({
            code: 'PURCHASE_ERROR',
            message: 'Invalid response signature',
          });
          return;
        }
      }

      if (result.data.type === 'direct_license') {
        const response: LicenseResponse = {
          success: true,
          paid: true,
          license: result.data.license.license || '',
          username: accountData.username || '',
        };
        callback.onSuccess(response);
        return;
      }

      if (result.data.type === 'qr') {
        const qrCode = result.data.qrCode;

        await this.startPaymentWebSocket(
          accountData,
          qrCode.id_transaccion,
          licenseUUID,
          callback
        );

        const response: LicenseResponse = {
          success: false,
          paid: false,
          username: accountData.username || '',
          error: 'WAITING_FOR_PAYMENT',
        };
        callback.onSuccess(response);
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      callback.onError({
        code: 'PURCHASE_ERROR',
        message: errorMessage,
        exception: error instanceof Error ? error : undefined,
      });
    }
  }

  async verifyCurrentLicense(
    accountData: ApklisAccountData,
    packageName: string,
    callback: LicenseCallback
  ): Promise<void> {
    try {
      if (!packageName || packageName.trim() === '') {
        callback.onError({
          code: 'INVALID_ARGUMENT',
          message: 'Package name cannot be empty',
        });
        return;
      }

      if (!accountData.accessToken) {
        callback.onError({
          code: 'INVALID_ARGUMENT',
          message: 'Access token is required',
        });
        return;
      }

      if (!accountData.deviceId) {
        callback.onError({
          code: 'INVALID_ARGUMENT',
          message: 'Device ID is required',
        });
        return;
      }

      const request: LicenseRequest = {
        package_name: packageName,
        device: accountData.deviceId,
      };

      const result = await this.apiService.verifyCurrentLicense(
        request,
        accountData.accessToken,
        'es'
      );

      if (result.type === 'exception') {
        callback.onError({
          code: 'VERIFY_ERROR',
          message: result.error.message,
          exception: result.error,
        });
        return;
      }

      if (result.type === 'error') {
        callback.onError({
          code: 'VERIFY_ERROR',
          message: result.message,
        });
        return;
      }

      if (result.headers) {
        const isValid = await this.signatureService.verifyResponse(
          result.headers,
          accountData.code || ''
        );
        if (!isValid) {
          callback.onError({
            code: 'VERIFY_ERROR',
            message: 'Invalid response signature',
          });
          return;
        }
      }

      const licenseData = result.data;
      const response: LicenseResponse = {
        license: licenseData.license || '',
        paid: !!licenseData.license && licenseData.license !== '',
        username: accountData.username || '',
      };

      callback.onSuccess(response);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      callback.onError({
        code: 'VERIFY_ERROR',
        message: errorMessage,
        exception: error instanceof Error ? error : undefined,
      });
    }
  }

  private async startPaymentWebSocket(
    accountData: ApklisAccountData,
    transactionId: string,
    licenseUUID: string,
    callback: LicenseCallback
  ): Promise<void> {
    if (!accountData.code || !accountData.deviceId) {
      return;
    }

    this.wsClient = new WebSocketClient({
      onConnected: () => {
        console.log('[ApklisLicenseValidator] WebSocket connected');
      },
      onDisconnected: (reason) => {
        console.log('[ApklisLicenseValidator] WebSocket disconnected:', reason);
      },
      onError: (error) => {
        console.error('[ApklisLicenseValidator] WebSocket error:', error);
      },
    });

    WebSocketHolder.client = this.wsClient;

    this.wsClient.on('paymentCompleted', (licenseName) => {
      const response: LicenseResponse = {
        success: true,
        paid: true,
        license: licenseName as string,
        username: accountData.username || '',
      };
      callback.onSuccess(response);
      this.disconnectWebSocket();
    });

    this.wsClient.init(accountData.code, accountData.deviceId);
    this.wsClient.connectAndSubscribe();
  }

  disconnectWebSocket(): void {
    this.wsClient?.disconnect();
    this.wsClient = null;
    WebSocketHolder.client = null;
  }

  isWebSocketConnected(): boolean {
    return this.wsClient?.isConnected() ?? false;
  }
}
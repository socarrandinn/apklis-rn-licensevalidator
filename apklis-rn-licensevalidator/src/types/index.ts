export interface LicenseError {
  code: string;
  message: string;
  exception?: Error;
}

export interface LicenseResponse {
  license?: string;
  paid?: boolean;
  username?: string;
  success?: boolean;
  error?: string;
  status_code?: number;
}

export interface LicenseCallback {
  onSuccess(response: LicenseResponse): void;
  onError(error: LicenseError): void;
}

export interface ApklisAccountData {
  username?: string;
  deviceId?: string;
  accessToken?: string;
  code?: string;
}

export interface LicenseRequest {
  package_name: string;
  device: string;
}

export interface PaymentRequest {
  device: string;
}

export interface VerifyLicenseResponse {
  expire_in?: string;
  license?: string;
}

export interface QrCode {
  id_transaccion: string;
  importe: string;
  moneda: string;
  numero_proveedor: string;
  version: string;
}

export type PaymentResponse =
  | { type: 'qr'; qrCode: QrCode }
  | { type: 'direct_license'; license: VerifyLicenseResponse };

export type ApiResult<T> =
  | { type: 'success'; data: T; headers?: Record<string, string> }
  | { type: 'error'; code?: number; message: string; headers?: Record<string, string> }
  | { type: 'exception'; error: Error };

export interface ConnectionState {
  isConnected: boolean;
  error?: string;
  lastPingTime?: number;
}

export interface ApklisValidatorOptions {
  timeout?: number;
  baseUrl?: string;
  maxReconnectAttempts?: number;
  pingInterval?: number;
}
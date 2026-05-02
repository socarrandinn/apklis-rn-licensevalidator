import * as Crypto from 'expo-crypto';
import type { ApklisAccountData, LicenseResponse, LicenseError } from './types';

export class ApklisLicenseUtils {
  static generateDeviceId(): string {
    return Crypto.randomUUID();
  }

  static async hashLicenseData(data: string): Promise<string> {
    const digest = await Crypto.digestStringAsync(
      Crypto.CryptoDigestAlgorithm.SHA256,
      data
    );
    return digest;
  }

  static validateAccountData(accountData: ApklisAccountData): LicenseError | null {
    if (!accountData.accessToken) {
      return {
        code: 'INVALID_ACCOUNT',
        message: 'Access token is required',
      };
    }

    if (!accountData.deviceId) {
      return {
        code: 'INVALID_ACCOUNT',
        message: 'Device ID is required',
      };
    }

    return null;
  }

  static parseLicenseResponse(response: LicenseResponse): {
    isValid: boolean;
    message: string;
  } {
    if (!response.success) {
      return {
        isValid: false,
        message: response.error || 'Unknown error',
      };
    }

    if (!response.paid) {
      return {
        isValid: false,
        message: 'License not paid',
      };
    }

    return {
      isValid: true,
      message: 'License valid',
    };
  }

  static formatLicenseName(license: string | undefined): string {
    if (!license) return 'Unknown License';
    return license.split('_').map(word =>
      word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
    ).join(' ');
  }

  static getLicenseExpirationDate(expireIn: string | undefined): Date | null {
    if (!expireIn) return null;
    const now = new Date();
    const expireDate = new Date(expireIn);
    return expireDate > now ? expireDate : null;
  }

  static isLicenseExpired(expireIn: string | undefined): boolean {
    const expireDate = this.getLicenseExpirationDate(expireIn);
    if (!expireDate) return true;
    return expireDate < new Date();
  }
}
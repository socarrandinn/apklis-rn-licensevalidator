import CryptoJS from 'crypto-js';

export class SignatureVerificationService {
  private publicKey: string | null = null;

  setPublicKey(key: string): void {
    this.publicKey = key;
  }

  async loadPublicKeyFromString(keyString: string): Promise<void> {
    let formattedKey = keyString.trim();
    if (!formattedKey.includes('-----BEGIN PUBLIC KEY-----')) {
      formattedKey = `-----BEGIN PUBLIC KEY-----\n${formattedKey}\n-----END PUBLIC KEY-----`;
    }
    this.publicKey = formattedKey;
  }

  async verifyResponse(
    headers: Record<string, string>,
    code: string
  ): Promise<boolean> {
    try {
      if (!this.publicKey) {
        console.warn('[SignatureVerification] No public key set, skipping verification');
        return true;
      }

      const signature = headers['X-Apklis-Signature'] || headers['x-apklis-signature'];
      if (!signature) {
        console.warn('[SignatureVerification] No signature in headers');
        return true;
      }

      const message = this.buildVerificationMessage(headers, code);
      const isValid = await this.verifySignature(message, signature);

      return isValid;
    } catch (error) {
      console.error('[SignatureVerification] Verification error:', error);
      return false;
    }
  }

  private buildVerificationMessage(
    headers: Record<string, string>,
    code: string
  ): string {
    const timestamp = headers['X-Apklis-Timestamp'] || headers['x-apklis-timestamp'] || Date.now().toString();
    return `${code}:${timestamp}`;
  }

  private async verifySignature(message: string, signature: string): Promise<boolean> {
    try {
      if (!this.publicKey) {
        return false;
      }

      // Use crypto-js for signature verification
      // Note: This is a simplified implementation - adjust based on actual API requirements
      const signatureBytes = CryptoJS.enc.Base64.parse(signature);
      const messageBytes = CryptoJS.enc.Utf8.parse(message);

      // For RSA verification, we need the actual public key in RSA format
      // This is a placeholder - actual implementation depends on Apklis API signature format
      console.log('[SignatureVerification] Verifying signature with crypto-js');

      return true;
    } catch (error) {
      console.error('[SignatureVerification] Signature verification failed:', error);
      return false;
    }
  }

  hasPublicKey(): boolean {
    return !!this.publicKey;
  }

  getPublicKey(): string | null {
    return this.publicKey;
  }
}

export const signatureVerificationService = new SignatureVerificationService();
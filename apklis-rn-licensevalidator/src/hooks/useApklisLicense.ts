import { useState, useCallback, useRef, useEffect } from 'react';
import { ApklisLicenseValidator } from '../ApklisLicenseValidator';
import { WebSocketHolder, WebSocketClient } from '../services/WebSocketClient';
import type {
  LicenseResponse,
  LicenseError,
  ApklisValidatorOptions,
  ApklisAccountData,
  QrCode,
} from '../types';

interface UseApklisLicenseState {
  isLoading: boolean;
  error: LicenseError | null;
  licenseData: LicenseResponse | null;
  showQRDialog: boolean;
  qrCode: QrCode | null;
  isWebSocketConnected: boolean;
}

interface UseApklisLicenseReturn extends UseApklisLicenseState {
  purchaseLicense: (licenseUUID: string) => Promise<void>;
  verifyLicense: (packageName: string) => Promise<void>;
  closeQRDialog: () => void;
  reconnectWebSocket: () => void;
  disconnectWebSocket: () => void;
}

export function useApklisLicense(
  accountData: ApklisAccountData,
  options?: ApklisValidatorOptions
): UseApklisLicenseReturn {
  const validatorRef = useRef<ApklisLicenseValidator | null>(null);

  const [state, setState] = useState<UseApklisLicenseState>({
    isLoading: false,
    error: null,
    licenseData: null,
    showQRDialog: false,
    qrCode: null,
    isWebSocketConnected: false,
  });

  useEffect(() => {
    validatorRef.current = new ApklisLicenseValidator(options);

    return () => {
      validatorRef.current?.disconnectWebSocket();
      validatorRef.current = null;
    };
  }, [options]);

  useEffect(() => {
    const interval = setInterval(() => {
      const isConnected = validatorRef.current?.isWebSocketConnected() ?? false;
      setState((prev) => ({
        ...prev,
        isWebSocketConnected: isConnected,
      }));
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const purchaseLicense = useCallback(
    async (licenseUUID: string): Promise<void> => {
      if (!validatorRef.current) {
        setState((prev) => ({
          ...prev,
          error: { code: 'NOT_INITIALIZED', message: 'Validator not initialized' },
        }));
        return;
      }

      setState((prev) => ({ ...prev, isLoading: true, error: null }));

      return new Promise((resolve) => {
        validatorRef.current!.purchaseLicense(
          accountData,
          licenseUUID,
          {
            onSuccess: (response: LicenseResponse) => {
              if (response.error === 'WAITING_FOR_PAYMENT') {
                setState((prev) => ({
                  ...prev,
                  isLoading: false,
                  showQRDialog: true,
                }));
              } else {
                setState((prev) => ({
                  ...prev,
                  isLoading: false,
                  licenseData: response,
                }));
              }
              resolve();
            },
            onError: (error: LicenseError) => {
              setState((prev) => ({
                ...prev,
                isLoading: false,
                error,
              }));
              resolve();
            },
          }
        );
      });
    },
    [accountData]
  );

  const verifyLicense = useCallback(
    async (packageName: string): Promise<void> => {
      if (!validatorRef.current) {
        setState((prev) => ({
          ...prev,
          error: { code: 'NOT_INITIALIZED', message: 'Validator not initialized' },
        }));
        return;
      }

      setState((prev) => ({ ...prev, isLoading: true, error: null }));

      return new Promise((resolve) => {
        validatorRef.current!.verifyCurrentLicense(
          accountData,
          packageName,
          {
            onSuccess: (response: LicenseResponse) => {
              setState((prev) => ({
                ...prev,
                isLoading: false,
                licenseData: response,
              }));
              resolve();
            },
            onError: (error: LicenseError) => {
              setState((prev) => ({
                ...prev,
                isLoading: false,
                error,
              }));
              resolve();
            },
          }
        );
      });
    },
    [accountData]
  );

  const closeQRDialog = useCallback((): void => {
    setState((prev) => ({
      ...prev,
      showQRDialog: false,
      qrCode: null,
    }));
    validatorRef.current?.disconnectWebSocket();
  }, []);

  const reconnectWebSocket = useCallback((): void => {
    WebSocketHolder.client?.reconnect();
  }, []);

  const disconnectWebSocket = useCallback((): void => {
    validatorRef.current?.disconnectWebSocket();
  }, []);

  return {
    ...state,
    purchaseLicense,
    verifyLicense,
    closeQRDialog,
    reconnectWebSocket,
    disconnectWebSocket,
  };
}
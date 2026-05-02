import React, { useEffect, useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import type { QrCode } from '../types';

interface QRDialogManagerProps {
  visible: boolean;
  qrCode: QrCode | null;
  licenseName?: string;
  onClose: () => void;
  onPaymentComplete?: () => void;
  isLoading?: boolean;
  error?: string | null;
}

export const QRDialogManager: React.FC<QRDialogManagerProps> = ({
  visible,
  qrCode,
  licenseName,
  onClose,
  isLoading = false,
  error = null,
}) => {
  const [countdown, setCountdown] = useState(300);

  useEffect(() => {
    if (!visible) {
      setCountdown(300);
      return;
    }

    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          onClose();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [visible, onClose]);

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const getQRString = (): string => {
    if (!qrCode) return '';
    return JSON.stringify({
      id_transaccion: qrCode.id_transaccion,
      importe: qrCode.importe,
      moneda: qrCode.moneda,
      numero_proveedor: qrCode.numero_proveedor,
      version: qrCode.version,
    });
  };

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.container}>
          <Text style={styles.title}>Pago con Transfermóvil</Text>

          {licenseName && (
            <Text style={styles.licenseName}>{licenseName}</Text>
          )}

          <View style={styles.qrContainer}>
            {isLoading ? (
              <ActivityIndicator size="large" color="#007AFF" />
            ) : qrCode ? (
              <QRCode
                value={getQRString()}
                size={200}
                backgroundColor="white"
                color="black"
              />
            ) : (
              <Text style={styles.errorText}>
                {error || 'No se pudo generar el código QR'}
              </Text>
            )}
          </View>

          {qrCode && (
            <>
              <Text style={styles.amount}>
                Importe: {qrCode.importe} {qrCode.moneda}
              </Text>

              <Text style={styles.timer}>
                Tiempo restante: {formatTime(countdown)}
              </Text>
            </>
          )}

          <Text style={styles.instructions}>
            Escanea el código QR con la aplicación de Transfermóvil para completar el pago
          </Text>

          <TouchableOpacity style={styles.closeButton} onPress={onClose}>
            <Text style={styles.closeButtonText}>Cerrar</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  container: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 24,
    width: Dimensions.get('window').width * 0.85,
    maxWidth: 400,
    alignItems: 'center',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 8,
    color: '#000',
  },
  licenseName: {
    fontSize: 16,
    color: '#666',
    marginBottom: 16,
  },
  qrContainer: {
    width: 220,
    height: 220,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
    borderRadius: 12,
    marginBottom: 16,
  },
  amount: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8,
    color: '#007AFF',
  },
  timer: {
    fontSize: 14,
    color: '#666',
    marginBottom: 12,
  },
  instructions: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 20,
  },
  closeButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 32,
    paddingVertical: 12,
    borderRadius: 8,
  },
  closeButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  errorText: {
    color: '#FF3B30',
    fontSize: 14,
    textAlign: 'center',
  },
});

export default QRDialogManager;
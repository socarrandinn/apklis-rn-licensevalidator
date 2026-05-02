import React, { useState } from 'react';
import { StyleSheet, View, Text, TextInput, TouchableOpacity, ActivityIndicator, ScrollView } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { ApklisLicenseValidator, useApklisLicense, QRDialogManager, ApklisLicenseUtils, type ApklisAccountData, type LicenseResponse } from './src';

export default function App() {
  const [accountData, setAccountData] = useState<ApklisAccountData>({
    username: '',
    deviceId: '',
    accessToken: '',
    code: '',
  });

  const [packageName, setPackageName] = useState('');
  const [licenseUUID, setLicenseUUID] = useState('');
  const [response, setResponse] = useState<LicenseResponse | null>(null);

  const {
    isLoading,
    error,
    licenseData,
    showQRDialog,
    isWebSocketConnected,
    verifyLicense,
    purchaseLicense,
    closeQRDialog,
  } = useApklisLicense(accountData);

  const handleVerifyLicense = async () => {
    if (!accountData.accessToken || !accountData.deviceId) {
      alert('Por favor completa los datos de cuenta');
      return;
    }
    if (!packageName) {
      alert('Por favor ingresa el nombre del paquete');
      return;
    }
    await verifyLicense(packageName);
    setResponse(licenseData);
  };

  const handlePurchaseLicense = async () => {
    if (!accountData.accessToken || !accountData.deviceId || !accountData.code) {
      alert('Por favor completa todos los datos de cuenta');
      return;
    }
    if (!licenseUUID) {
      alert('Por favor ingresa el UUID de la licencia');
      return;
    }
    await purchaseLicense(licenseUUID);
    setResponse(licenseData);
  };

  const handleGenerateDeviceId = () => {
    const deviceId = ApklisLicenseUtils.generateDeviceId();
    setAccountData(prev => ({ ...prev, deviceId }));
  };

  return (
    <ScrollView style={styles.container}>
      <StatusBar style="auto" />

      <Text style={styles.title}>Apklis License Validator</Text>
      <Text style={styles.subtitle}>React Native / Expo</Text>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Datos de Cuenta</Text>

        <TextInput
          style={styles.input}
          placeholder="Username"
          value={accountData.username}
          onChangeText={(text) => setAccountData(prev => ({ ...prev, username: text }))}
        />

        <View style={styles.inputRow}>
          <TextInput
            style={[styles.input, styles.flex]}
            placeholder="Device ID"
            value={accountData.deviceId}
            onChangeText={(text) => setAccountData(prev => ({ ...prev, deviceId: text }))}
          />
          <TouchableOpacity style={styles.generateButton} onPress={handleGenerateDeviceId}>
            <Text style={styles.generateButtonText}>Generar</Text>
          </TouchableOpacity>
        </View>

        <TextInput
          style={styles.input}
          placeholder="Access Token"
          value={accountData.accessToken}
          onChangeText={(text) => setAccountData(prev => ({ ...prev, accessToken: text }))}
          secureTextEntry
        />

        <TextInput
          style={styles.input}
          placeholder="Code (developer code)"
          value={accountData.code}
          onChangeText={(text) => setAccountData(prev => ({ ...prev, code: text }))}
        />
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Verificar Licencia</Text>

        <TextInput
          style={styles.input}
          placeholder="Package Name (ej: com.example.app)"
          value={packageName}
          onChangeText={setPackageName}
        />

        <TouchableOpacity
          style={[styles.button, styles.verifyButton]}
          onPress={handleVerifyLicense}
          disabled={isLoading}
        >
          {isLoading ? (
            <ActivityIndicator color="white" />
          ) : (
            <Text style={styles.buttonText}>Verificar Licencia</Text>
          )}
        </TouchableOpacity>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Comprar Licencia</Text>

        <TextInput
          style={styles.input}
          placeholder="License UUID"
          value={licenseUUID}
          onChangeText={setLicenseUUID}
        />

        <TouchableOpacity
          style={[styles.button, styles.purchaseButton]}
          onPress={handlePurchaseLicense}
          disabled={isLoading}
        >
          {isLoading ? (
            <ActivityIndicator color="white" />
          ) : (
            <Text style={styles.buttonText}>Comprar con Transfermóvil</Text>
          )}
        </TouchableOpacity>
      </View>

      {error && (
        <View style={styles.errorContainer}>
          <Text style={styles.errorTitle}>Error</Text>
          <Text style={styles.errorCode}>{error.code}</Text>
          <Text style={styles.errorMessage}>{error.message}</Text>
        </View>
      )}

      {response && (
        <View style={styles.responseContainer}>
          <Text style={styles.sectionTitle}>Resultado</Text>
          <Text style={styles.responseText}>
            {JSON.stringify(response, null, 2)}
          </Text>
        </View>
      )}

      <View style={styles.statusBar}>
        <Text style={styles.statusText}>
          WebSocket: {isWebSocketConnected ? 'Conectado' : 'Desconectado'}
        </Text>
      </View>

      <QRDialogManager
        visible={showQRDialog}
        qrCode={null}
        licenseName="Licencia Premium"
        onClose={closeQRDialog}
        isLoading={isLoading}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    padding: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    textAlign: 'center',
    marginTop: 40,
    marginBottom: 8,
    color: '#333',
  },
  subtitle: {
    fontSize: 16,
    textAlign: 'center',
    color: '#666',
    marginBottom: 30,
  },
  section: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
    color: '#333',
  },
  input: {
    backgroundColor: '#f9f9f9',
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  flex: {
    flex: 1,
    marginRight: 8,
  },
  generateButton: {
    backgroundColor: '#34C759',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
  },
  generateButtonText: {
    color: 'white',
    fontWeight: '600',
  },
  button: {
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  verifyButton: {
    backgroundColor: '#007AFF',
  },
  purchaseButton: {
    backgroundColor: '#34C759',
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  errorContainer: {
    backgroundColor: '#FFE5E5',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  errorTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FF3B30',
    marginBottom: 8,
  },
  errorCode: {
    fontSize: 14,
    color: '#FF3B30',
    fontWeight: '500',
  },
  errorMessage: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  responseContainer: {
    backgroundColor: '#E5F4FF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  responseText: {
    fontSize: 14,
    color: '#333',
    fontFamily: 'monospace',
  },
  statusBar: {
    padding: 12,
    backgroundColor: '#333',
    borderRadius: 8,
    marginBottom: 40,
  },
  statusText: {
    color: 'white',
    textAlign: 'center',
  },
});
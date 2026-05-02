# Apklis RN LicenseValidator

Librería TypeScript para validación de licencias Apklis en React Native / Expo.

## Características

- ✅ Verificación de licencias activas
- ✅ Compra de licencias via Transfermóvil (QR)
- ✅ Notificaciones en tiempo real via WebSocket
- ✅ Soporte para TypeScript
- ✅ Compatible con Expo y React Native

## Instalación

```bash
npm install apklis-rn-licensevalidator
```

## Uso Básico

### Importación

```typescript
import { ApklisLicenseValidator, useApklisLicense } from 'apklis-rn-licensevalidator';
```

### Verificar Licencia

```typescript
const validator = new ApklisLicenseValidator();

validator.verifyCurrentLicense(
  {
    accessToken: 'TU_ACCESS_TOKEN',
    deviceId: 'ID_DEL_DISPOSITIVO',
    username: 'usuario',
  },
  'com.tuempresa.app',
  {
    onSuccess: (response) => {
      console.log('Licencia:', response.license);
      console.log('Pagada:', response.paid);
    },
    onError: (error) => {
      console.error('Error:', error.message);
    }
  }
);
```

### Comprar Licencia

```typescript
validator.purchaseLicense(
  {
    accessToken: 'TU_ACCESS_TOKEN',
    deviceId: 'ID_DEL_DISPOSITIVO',
    code: 'CODIGO_DESARROLLADOR',
    username: 'usuario',
  },
  'UUID_LICENCIA',
  {
    onSuccess: (response) => {
      if (response.error === 'WAITING_FOR_PAYMENT') {
        // Mostrar QR al usuario
      } else {
        console.log('Compra exitosa:', response.license);
      }
    },
    onError: (error) => {
      console.error('Error:', error.message);
    }
  }
);
```

### Usando el Hook

```typescript
import { useApklisLicense } from 'apklis-rn-licensevalidator';

function MyComponent() {
  const accountData = {
    username: 'usuario',
    deviceId: 'device-id',
    accessToken: 'token',
    code: 'codigo',
  };

  const {
    isLoading,
    error,
    licenseData,
    verifyLicense,
    purchaseLicense,
  } = useApklisLicense(accountData);

  const handleVerify = () => verifyLicense('com.tuempresa.app');
  const handlePurchase = () => purchaseLicense('uuid-licencia');
}
```

## API Reference

### ApklisLicenseValidator

Constructor que acepta opciones de configuración:

```typescript
const validator = new ApklisLicenseValidator({
  timeout: 30000,           // Timeout en ms (default: 30000)
  baseUrl: 'https://api.apklis.cu',  // URL base de la API
  maxReconnectAttempts: 10, // Intentos de reconexión WebSocket
  pingInterval: 30000,      // Intervalo de ping WebSocket
});
```

#### Métodos

- `verifyCurrentLicense(accountData, packageName, callback)` - Verifica许可证
- `purchaseLicense(accountData, licenseUUID, callback)` - Compra许可证
- `disconnectWebSocket()` - Desconecta WebSocket
- `isWebSocketConnected()` - Verifica estado de conexión

### useApklisLicense(accountData, options)

Hook de React que proporciona estado y métodos para manejar licencias.

#### Retorna

- `isLoading` - Indica si hay una operación en progreso
- `error` - Error actual si existe
- `licenseData` - Datos de la licencia verificada
- `showQRDialog` - Indica si debe mostrar el diálogo QR
- `isWebSocketConnected` - Estado de conexión WebSocket
- `verifyLicense(packageName)` - Función para verificar许可证
- `purchaseLicense(licenseUUID)` - Función para comprar许可证
- `closeQRDialog()` - Cierra el diálogo QR

## Tipos

### ApklisAccountData

```typescript
interface ApklisAccountData {
  username?: string;
  deviceId?: string;
  accessToken?: string;
  code?: string;
}
```

### LicenseResponse

```typescript
interface LicenseResponse {
  license?: string;
  paid?: boolean;
  username?: string;
  success?: boolean;
  error?: string;
}
```

## Ejemplo Completo

Ver archivo `App.tsx` para un ejemplo funcional completo.

## Licencia

MIT
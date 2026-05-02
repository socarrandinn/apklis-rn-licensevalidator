import EventEmitter from 'eventemitter3';

interface WebSocketOptions {
  onConnected?: () => void;
  onDisconnected?: (reason: string) => void;
  onError?: (error: Error) => void;
}

export class WebSocketClient {
  private ws: WebSocket | null = null;
  private emitter: EventEmitter<string, unknown>;
  private options: WebSocketOptions;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 10;
  private reconnectDelay = 3000;
  private pingInterval: ReturnType<typeof setInterval> | null = null;
  private code: string = '';
  private deviceId: string = '';
  private url: string = 'wss://api.apklis.cu/ws';

  constructor(options: WebSocketOptions) {
    this.emitter = new EventEmitter();
    this.options = options;
  }

  init(code: string, deviceId: string): void {
    this.code = code;
    this.deviceId = deviceId;
  }

  connectAndSubscribe(): void {
    if (!this.code || !this.deviceId) {
      console.error('[WebSocketClient] Code and deviceId are required');
      return;
    }

    try {
      const wsUrl = `${this.url}?code=${encodeURIComponent(this.code)}&device=${encodeURIComponent(this.deviceId)}`;
      this.ws = new WebSocket(wsUrl);

      this.ws.onopen = () => {
        console.log('[WebSocketClient] Connected');
        this.reconnectAttempts = 0;
        this.options.onConnected?.();
        this.subscribeToPayment();
        this.startPing();
      };

      this.ws.onmessage = (event) => {
        this.handleMessage(event.data);
      };

      this.ws.onclose = (event) => {
        console.log('[WebSocketClient] Disconnected:', event.reason);
        this.options.onDisconnected?.(event.reason || 'Connection closed');
        this.stopPing();
        this.attemptReconnect();
      };

      this.ws.onerror = (error) => {
        console.error('[WebSocketClient] Error:', error);
        this.options.onError?.(new Error('WebSocket error'));
      };
    } catch (error) {
      console.error('[WebSocketClient] Connection error:', error);
      this.options.onError?.(error instanceof Error ? error : new Error('Connection failed'));
    }
  }

  private handleMessage(data: string): void {
    try {
      const message = JSON.parse(data);
      if (message.type === 'payment_completed') {
        const licenseName = message.license_name || 'License';
        this.emitter.emit('paymentCompleted', licenseName);
      }
    } catch (error) {
      console.error('[WebSocketClient] Failed to parse message:', error);
    }
  }

  private subscribeToPayment(): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({
        action: 'subscribe',
        channel: 'payment',
      }));
    }
  }

  private startPing(): void {
    this.pingInterval = setInterval(() => {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.ws.send(JSON.stringify({ action: 'ping' }));
      }
    }, 30000);
  }

  private stopPing(): void {
    if (this.pingInterval) {
      clearInterval(this.pingInterval);
      this.pingInterval = null;
    }
  }

  private attemptReconnect(): void {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++;
      console.log(`[WebSocketClient] Reconnecting... (attempt ${this.reconnectAttempts})`);
      setTimeout(() => this.connectAndSubscribe(), this.reconnectDelay);
    } else {
      console.error('[WebSocketClient] Max reconnection attempts reached');
    }
  }

  disconnect(): void {
    this.stopPing();
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }

  reconnect(): void {
    this.disconnect();
    this.reconnectAttempts = 0;
    this.connectAndSubscribe();
  }

  isConnected(): boolean {
    return this.ws?.readyState === WebSocket.OPEN;
  }

  on(event: string, handler: (...args: unknown[]) => void): void {
    this.emitter.on(event, handler);
  }

  off(event: string, handler: (...args: unknown[]) => void): void {
    this.emitter.off(event, handler);
  }
}

export class WebSocketHolder {
  static client: WebSocketClient | null = null;
}

export interface WebSocketEventListener {
  (event: string, handler: (...args: unknown[]) => void): void;
}
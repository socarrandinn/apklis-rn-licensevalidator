import { WebSocketClient, WebSocketHolder } from './WebSocketClient';

export class WebSocketService {
  private static instance: WebSocketService;
  private client: WebSocketClient | null = null;

  private constructor() {}

  static getInstance(): WebSocketService {
    if (!WebSocketService.instance) {
      WebSocketService.instance = new WebSocketService();
    }
    return WebSocketService.instance;
  }

  connect(code: string, deviceId: string): void {
    if (this.client) {
      this.disconnect();
    }

    this.client = new WebSocketClient({
      onConnected: () => console.log('[WebSocketService] Connected'),
      onDisconnected: (reason) => console.log('[WebSocketService] Disconnected:', reason),
      onError: (error) => console.error('[WebSocketService] Error:', error),
    });

    this.client.init(code, deviceId);
    this.client.connectAndSubscribe();
    WebSocketHolder.client = this.client;
  }

  disconnect(): void {
    this.client?.disconnect();
    this.client = null;
    WebSocketHolder.client = null;
  }

  isConnected(): boolean {
    return this.client?.isConnected() ?? false;
  }

  on(event: string, handler: (...args: unknown[]) => void): void {
    this.client?.on(event, handler);
  }

  off(event: string, handler: (...args: unknown[]) => void): void {
    this.client?.off(event, handler);
  }
}

export const webSocketService = WebSocketService.getInstance();
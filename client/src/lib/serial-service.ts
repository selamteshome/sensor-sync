export interface SerialPortInfo {
  path: string;
  manufacturer?: string;
  serialNumber?: string;
  pnpId?: string;
  vendorId?: string;
  productId?: string;
}

export interface ConnectionConfig {
  port: string;
  baudRate: number;
  dataInterval?: number;
}

export class SerialService {
  private static instance: SerialService;
  private connectionStatus: boolean = false;
  private currentPort: string | null = null;

  private constructor() {}

  static getInstance(): SerialService {
    if (!SerialService.instance) {
      SerialService.instance = new SerialService();
    }
    return SerialService.instance;
  }

  async getAvailablePorts(): Promise<SerialPortInfo[]> {
    try {
      const response = await fetch('/api/ports');
      if (!response.ok) {
        throw new Error('Failed to fetch serial ports');
      }
      return await response.json();
    } catch (error) {
      console.error('Error fetching serial ports:', error);
      return [];
    }
  }

  async connect(config: ConnectionConfig): Promise<boolean> {
    try {
      const response = await fetch('/api/connect', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(config),
      });

      if (!response.ok) {
        throw new Error('Failed to connect to Arduino');
      }

      this.connectionStatus = true;
      this.currentPort = config.port;
      return true;
    } catch (error) {
      console.error('Connection error:', error);
      return false;
    }
  }

  async disconnect(): Promise<boolean> {
    try {
      const response = await fetch('/api/disconnect', {
        method: 'POST',
      });

      if (!response.ok) {
        throw new Error('Failed to disconnect from Arduino');
      }

      this.connectionStatus = false;
      this.currentPort = null;
      return true;
    } catch (error) {
      console.error('Disconnect error:', error);
      return false;
    }
  }

  async sendCommand(command: string): Promise<boolean> {
    try {
      const response = await fetch('/api/send-command', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ command }),
      });

      return response.ok;
    } catch (error) {
      console.error('Send command error:', error);
      return false;
    }
  }

  isConnected(): boolean {
    return this.connectionStatus;
  }

  getCurrentPort(): string | null {
    return this.currentPort;
  }
}

export const serialService = SerialService.getInstance();

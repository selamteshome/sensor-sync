import { type User, type InsertUser, type SensorReading, type InsertSensorReading, type ConnectionStatus, type InsertConnectionStatus } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // Sensor readings
  createSensorReading(reading: InsertSensorReading): Promise<SensorReading>;
  getSensorReadings(limit?: number, offset?: number): Promise<SensorReading[]>;
  getLatestSensorReading(): Promise<SensorReading | undefined>;
  getSensorReadingsByDateRange(startDate: Date, endDate: Date): Promise<SensorReading[]>;
  
  // Connection status
  updateConnectionStatus(status: InsertConnectionStatus): Promise<ConnectionStatus>;
  getConnectionStatus(): Promise<ConnectionStatus | undefined>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private sensorReadings: Map<string, SensorReading>;
  private connectionStatus: ConnectionStatus | undefined;

  constructor() {
    this.users = new Map();
    this.sensorReadings = new Map();
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  async createSensorReading(insertReading: InsertSensorReading): Promise<SensorReading> {
    const id = randomUUID();
    const reading: SensorReading = {
      ...insertReading,
      id,
      timestamp: new Date(),
      status: insertReading.status || 'normal',
    };
    this.sensorReadings.set(id, reading);
    return reading;
  }

  async getSensorReadings(limit: number = 50, offset: number = 0): Promise<SensorReading[]> {
    const readings = Array.from(this.sensorReadings.values())
      .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
      .slice(offset, offset + limit);
    return readings;
  }

  async getLatestSensorReading(): Promise<SensorReading | undefined> {
    const readings = Array.from(this.sensorReadings.values());
    if (readings.length === 0) return undefined;
    
    return readings.reduce((latest, current) => 
      current.timestamp > latest.timestamp ? current : latest
    );
  }

  async getSensorReadingsByDateRange(startDate: Date, endDate: Date): Promise<SensorReading[]> {
    return Array.from(this.sensorReadings.values())
      .filter(reading => reading.timestamp >= startDate && reading.timestamp <= endDate)
      .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
  }

  async updateConnectionStatus(insertStatus: InsertConnectionStatus): Promise<ConnectionStatus> {
    const id = randomUUID();
    const status: ConnectionStatus = {
      ...insertStatus,
      id,
      lastUpdate: new Date(),
      baudRate: insertStatus.baudRate || 9600,
      isConnected: insertStatus.isConnected || false,
    };
    this.connectionStatus = status;
    return status;
  }

  async getConnectionStatus(): Promise<ConnectionStatus | undefined> {
    return this.connectionStatus;
  }
}

export const storage = new MemStorage();

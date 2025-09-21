import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { SerialPort } from "serialport";
import { ReadlineParser } from "@serialport/parser-readline";
import { storage } from "./storage";
import { insertSensorReadingSchema, insertConnectionStatusSchema } from "@shared/schema";
import { z } from "zod";

let currentSerialPort: SerialPort | null = null;
let connectedClients: Set<WebSocket> = new Set();

// Store the latest sensor data for HTTP polling
let latestSensorData: any = null;

export async function registerRoutes(app: Express): Promise<Server> {
  const httpServer = createServer(app);

  // WebSocket server for real-time data
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });

  wss.on('connection', (ws) => {
    connectedClients.add(ws);
    console.log('Client connected to WebSocket');

    // Send current connection status to the new client
    if (currentSerialPort && currentSerialPort.isOpen) {
      const status = {
        type: 'connection',
        data: { 
          port: currentSerialPort.path, 
          baudRate: currentSerialPort.baudRate, 
          isConnected: true 
        }
      };
      ws.send(JSON.stringify(status));
    }

    // Send latest sensor data to the new client
    if (latestSensorData) {
      const data = {
        type: 'sensorData',
        data: latestSensorData
      };
      ws.send(JSON.stringify(data));
    }

    ws.on('close', () => {
      connectedClients.delete(ws);
      console.log('Client disconnected from WebSocket');
    });

    ws.on('error', (error) => {
      console.error('WebSocket error:', error);
      connectedClients.delete(ws);
    });
  });

  // Broadcast data to all connected clients
  function broadcastToClients(data: any) {
    const message = JSON.stringify(data);
    connectedClients.forEach(client => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(message);
      }
    });
  }

  // Get available serial ports
  app.get("/api/ports", async (req, res) => {
    try {
      const ports = await SerialPort.list();
      res.json(ports.map(port => ({
        path: port.path,
        manufacturer: port.manufacturer,
        serialNumber: port.serialNumber,
        pnpId: port.pnpId,
        vendorId: port.vendorId,
        productId: port.productId
      })));
    } catch (error) {
      res.status(500).json({ error: "Failed to list serial ports" });
    }
  });

  // Connect to Arduino via USB
  app.post("/api/connect", async (req, res) => {
    try {
      const { port, baudRate } = insertConnectionStatusSchema.parse(req.body);

      if (currentSerialPort && currentSerialPort.isOpen) {
        currentSerialPort.close();
      }

      currentSerialPort = new SerialPort({ 
        path: port, 
        baudRate: baudRate || 9600 
      });

      const parser = new ReadlineParser();
      currentSerialPort.pipe(parser);

      currentSerialPort.on('open', async () => {
        console.log(`Connected to Arduino on ${port}`);
        
        await storage.updateConnectionStatus({
          port,
          baudRate: baudRate || 9600,
          isConnected: true
        });

        broadcastToClients({
          type: 'connection',
          data: { port, baudRate: baudRate || 9600, isConnected: true }
        });

        res.json({ success: true, message: `Connected to ${port}` });
      });

      parser.on('data', async (data: string) => {
        try {
          // Parse Arduino data format: "MQ7:45.2,TEMP:23.5,VIB:0"
          const parts = data.trim().split(',');
          const sensorData: any = {};

          parts.forEach(part => {
            const [key, value] = part.split(':');
            if (key && value) {
              switch (key) {
                case 'MQ7':
                  sensorData.mq7Value = parseFloat(value);
                  break;
                case 'TEMP':
                  sensorData.temperature = parseFloat(value);
                  break;
                case 'VIB':
                  sensorData.vibration = parseInt(value) === 1;
                  break;
              }
            }
          });

          if (sensorData.mq7Value !== undefined && sensorData.temperature !== undefined && sensorData.vibration !== undefined) {
            // Determine status based on sensor values
            let status = 'normal';
            if (sensorData.mq7Value > 50) status = 'warning';
            if (sensorData.vibration) status = 'alert';

            const reading = await storage.createSensorReading({
              ...sensorData,
              status
            });

            // Store the latest data for HTTP polling
            latestSensorData = reading;

            // Broadcast to WebSocket clients
            broadcastToClients({
              type: 'sensorData',
              data: reading
            });

            console.log('Sensor data received:', reading);
          }
        } catch (parseError) {
          console.error('Error parsing sensor data:', parseError);
        }
      });

      currentSerialPort.on('error', async (error) => {
        console.error('Serial port error:', error);
        await storage.updateConnectionStatus({
          port,
          baudRate: baudRate || 9600,
          isConnected: false
        });

        broadcastToClients({
          type: 'connection',
          data: { port, baudRate: baudRate || 9600, isConnected: false, error: error.message }
        });
      });

    } catch (error) {
      console.error('Connection error:', error);
      res.status(500).json({ error: "Failed to connect to Arduino" });
    }
  });

  // Disconnect from Arduino
  app.post("/api/disconnect", async (req, res) => {
    try {
      if (currentSerialPort && currentSerialPort.isOpen) {
        currentSerialPort.close();
        currentSerialPort = null;
      }

      const status = await storage.getConnectionStatus();
      if (status) {
        await storage.updateConnectionStatus({
          port: status.port,
          baudRate: status.baudRate,
          isConnected: false
        });
      }

      broadcastToClients({
        type: 'connection',
        data: { isConnected: false }
      });

      res.json({ success: true, message: "Disconnected from Arduino" });
    } catch (error) {
      res.status(500).json({ error: "Failed to disconnect" });
    }
  });

  // Send command to Arduino
  app.post("/api/send-command", async (req, res) => {
    try {
      const { command } = req.body;
      
      if (!currentSerialPort || !currentSerialPort.isOpen) {
        return res.status(400).json({ error: "No active connection" });
      }

      currentSerialPort.write(command + '\n');
      res.json({ success: true, message: "Command sent" });
    } catch (error) {
      res.status(500).json({ error: "Failed to send command" });
    }
  });

  // Get sensor readings
  app.get("/api/sensor-readings", async (req, res) => {
    try {
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 50;
      const offset = req.query.offset ? parseInt(req.query.offset as string) : 0;
      
      const readings = await storage.getSensorReadings(limit, offset);
      res.json(readings);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch sensor readings" });
    }
  });

  // Get latest sensor reading
  app.get("/api/sensor-readings/latest", async (req, res) => {
    try {
      if (latestSensorData) {
        res.json(latestSensorData);
      } else {
        const reading = await storage.getLatestSensorReading();
        res.json(reading);
      }
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch latest reading" });
    }
  });

  // Get connection status
  app.get("/api/connection-status", async (req, res) => {
    try {
      const status = await storage.getConnectionStatus();
      res.json(status);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch connection status" });
    }
  });

  // Get sensor readings by date range
  app.get("/api/sensor-readings/range", async (req, res) => {
    try {
      const { startDate, endDate } = req.query;
      
      if (!startDate || !endDate) {
        return res.status(400).json({ error: "Start date and end date are required" });
      }

      const readings = await storage.getSensorReadingsByDateRange(
        new Date(startDate as string),
        new Date(endDate as string)
      );
      
      res.json(readings);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch readings by date range" });
    }
  });

  // Arduino posts data here over WiFi
  app.post("/api/data",  async (req, res) => {
    try {
      const { mq7Value, temperature, vibration } = req.body;

      if (mq7Value === undefined || temperature === undefined || vibration === undefined) {
        return res.status(400).json({ error: "Missing fields" });
      }

      let status = "normal";
      if (mq7Value > 50) status = "warning";
      if (vibration) status = "alert";

      const reading = await storage.createSensorReading({
        mq7Value,
        temperature,
        vibration,
        status,
      });

      // Store the latest data for HTTP polling
      latestSensorData = reading;

      // Broadcast to WebSocket clients
      broadcastToClients({
        type: "sensorData",
        data: reading,
      });

      res.json({ success: true });
    } catch (err) {
      console.error("Wireless data error:", err);
      res.status(500).json({ error: "Failed to process data" });
    }
  });

  return httpServer;
}
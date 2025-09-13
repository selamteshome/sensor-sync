import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, real, boolean, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const sensorReadings = pgTable("sensor_readings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  timestamp: timestamp("timestamp").notNull().defaultNow(),
  mq7Value: real("mq7_value").notNull(),
  temperature: real("temperature").notNull(),
  vibration: boolean("vibration").notNull(),
  status: text("status").notNull().default("normal"),
});

export const connectionStatus = pgTable("connection_status", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  port: text("port").notNull(),
  baudRate: integer("baud_rate").notNull().default(9600),
  isConnected: boolean("is_connected").notNull().default(false),
  lastUpdate: timestamp("last_update").notNull().defaultNow(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export const insertSensorReadingSchema = createInsertSchema(sensorReadings).omit({
  id: true,
  timestamp: true,
});

export const insertConnectionStatusSchema = createInsertSchema(connectionStatus).omit({
  id: true,
  lastUpdate: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type SensorReading = typeof sensorReadings.$inferSelect;
export type InsertSensorReading = z.infer<typeof insertSensorReadingSchema>;
export type ConnectionStatus = typeof connectionStatus.$inferSelect;
export type InsertConnectionStatus = z.infer<typeof insertConnectionStatusSchema>;

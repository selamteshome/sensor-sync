# Arduino Sensor Dashboard

## Overview

This is a full-stack web application for monitoring Arduino sensor data in real-time. The system connects to Arduino devices via serial communication to collect sensor readings including MQ7 gas sensors, temperature sensors, and vibration detection. It provides a web-based dashboard for visualizing sensor data, managing serial connections, and viewing historical logs.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
The frontend is built using **React 18** with **TypeScript** and follows a modern component-based architecture:

- **Routing**: Uses Wouter for lightweight client-side routing
- **State Management**: TanStack Query for server state management and caching
- **UI Framework**: Shadcn/ui components built on Radix UI primitives with Tailwind CSS
- **Real-time Updates**: WebSocket connection for live sensor data streaming
- **Form Handling**: React Hook Form with Zod validation schemas
- **Charts**: Recharts library for data visualization

The application features three main pages:
- Dashboard: Real-time sensor monitoring with gauges and charts
- Data Logs: Historical sensor data with filtering and export capabilities
- Connection: Serial port management and device configuration

### Backend Architecture
The backend uses **Express.js** with **TypeScript** in a modern ESM setup:

- **API Layer**: RESTful endpoints for sensor data management and serial communication
- **Real-time Communication**: WebSocket server for broadcasting live sensor updates
- **Serial Communication**: SerialPort library for Arduino device connectivity
- **Error Handling**: Centralized error middleware with structured logging
- **Development Setup**: Vite integration for hot module replacement in development

### Data Storage Solutions
The application uses a **PostgreSQL** database with **Drizzle ORM**:

- **Schema Definition**: Type-safe database schemas using Drizzle with Zod validation
- **Migration Management**: Drizzle Kit for database migrations
- **Connection Pooling**: Neon serverless PostgreSQL for scalable connections
- **Development Fallback**: In-memory storage implementation for testing

Database tables include:
- `sensor_readings`: Stores MQ7 values, temperature, vibration status, and timestamps
- `connection_status`: Tracks serial port connections and configurations
- `users`: Basic user management (authentication ready)

### Authentication and Authorization
The system includes a basic user schema but authentication is not fully implemented in the current version. The infrastructure supports:
- User registration and login endpoints (prepared)
- Session management with PostgreSQL session store
- Password hashing capabilities

### External Service Integrations
- **Neon Database**: Serverless PostgreSQL hosting
- **Serial Communication**: Direct hardware integration with Arduino devices
- **WebSocket Protocol**: Real-time data streaming to connected clients

The architecture prioritizes real-time performance, type safety, and scalability while maintaining a clean separation between the hardware interface, data persistence, and user presentation layers.

## External Dependencies

- **@neondatabase/serverless**: PostgreSQL database connectivity
- **drizzle-orm**: Type-safe database ORM with PostgreSQL dialect
- **serialport**: Arduino device communication via USB/serial ports
- **ws**: WebSocket server for real-time data broadcasting
- **express**: Web server framework with TypeScript support
- **@tanstack/react-query**: Client-side data fetching and caching
- **@radix-ui/react-***: Accessible UI component primitives
- **recharts**: Chart visualization library for sensor data
- **wouter**: Lightweight React routing
- **tailwindcss**: Utility-first CSS framework
- **vite**: Frontend build tool with HMR support
- **zod**: Runtime type validation for forms and API schemas
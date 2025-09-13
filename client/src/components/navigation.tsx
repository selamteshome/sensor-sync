import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Microchip, BarChart3, Database, Usb } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import type { ConnectionStatus } from "@shared/schema";

export default function Navigation() {
  const [location] = useLocation();
  
  const { data: connectionStatus } = useQuery<ConnectionStatus>({
    queryKey: ['/api/connection-status'],
    refetchInterval: 2000,
  });

  const formatTimestamp = (timestamp: string | Date) => {
    return new Date(timestamp).toLocaleTimeString();
  };

  const isActive = (path: string) => {
    if (path === "/" && location === "/") return true;
    if (path !== "/" && location.startsWith(path)) return true;
    return false;
  };

  return (
    <nav className="bg-card border-b border-border px-6 py-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Microchip className="text-primary text-2xl" />
          <h1 className="text-xl font-bold">Arduino Sensor Dashboard</h1>
        </div>
        <div className="flex items-center space-x-4">
          {/* Connection Status */}
          <div className="flex items-center space-x-2 bg-secondary px-3 py-2 rounded-lg" data-testid="nav-connection-status">
            <div className={`status-dot ${connectionStatus?.isConnected ? 'bg-green-500' : 'bg-red-500'}`} />
            <span className="text-sm" data-testid="nav-connection-text">
              {connectionStatus?.isConnected 
                ? `Connected - ${connectionStatus.port}` 
                : 'Disconnected'
              }
            </span>
          </div>
          {/* Last Update */}
          {connectionStatus?.lastUpdate && (
            <div className="text-sm text-muted-foreground" data-testid="nav-last-update">
              Last update: <span className="data-value">{formatTimestamp(connectionStatus.lastUpdate)}</span>
            </div>
          )}
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex space-x-6 mt-4">
        <Link href="/">
          <Button
            variant={isActive("/") ? "default" : "secondary"}
            className="transition-colors"
            data-testid="nav-dashboard"
          >
            <BarChart3 className="h-4 w-4 mr-2" />
            Dashboard
          </Button>
        </Link>
        <Link href="/logs">
          <Button
            variant={isActive("/logs") ? "default" : "secondary"}
            className="transition-colors"
            data-testid="nav-logs"
          >
            <Database className="h-4 w-4 mr-2" />
            Data Logs
          </Button>
        </Link>
        <Link href="/connection">
          <Button
            variant={isActive("/connection") ? "default" : "secondary"}
            className="transition-colors"
            data-testid="nav-connection"
          >
            <Usb className="h-4 w-4 mr-2" />
            Arduino Connection
          </Button>
        </Link>
      </div>
    </nav>
  );
}

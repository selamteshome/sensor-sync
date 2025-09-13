import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Plug, X, Send, RefreshCw, Settings, Download, Bug, Eraser, Pause } from "lucide-react";
import type { ConnectionStatus } from "@shared/schema";

interface SerialPort {
  path: string;
  manufacturer?: string;
  serialNumber?: string;
  pnpId?: string;
  vendorId?: string;
  productId?: string;
}

export default function Connection() {
  const [selectedPort, setSelectedPort] = useState("");
  const [baudRate, setBaudRate] = useState(9600);
  const [dataInterval, setDataInterval] = useState(5);
  const [command, setCommand] = useState("");
  const [serialMonitorPaused, setSerialMonitorPaused] = useState(false);
  const [serialLog, setSerialLog] = useState<string[]>([]);
  const { toast } = useToast();

  const { data: ports, isLoading: portsLoading } = useQuery<SerialPort[]>({
    queryKey: ['/api/ports'],
    refetchInterval: 5000,
  });

  const { data: connectionStatus } = useQuery<ConnectionStatus>({
    queryKey: ['/api/connection-status'],
    refetchInterval: 2000,
  });

  const connectMutation = useMutation({
    mutationFn: async ({ port, baudRate }: { port: string; baudRate: number }) => {
      return await apiRequest('POST', '/api/connect', { port, baudRate });
    },
    onSuccess: () => {
      toast({
        title: "Connected",
        description: "Successfully connected to Arduino",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/connection-status'] });
    },
    onError: (error: any) => {
      toast({
        title: "Connection Failed",
        description: error.message || "Failed to connect to Arduino",
        variant: "destructive",
      });
    },
  });

  const disconnectMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest('POST', '/api/disconnect', {});
    },
    onSuccess: () => {
      toast({
        title: "Disconnected",
        description: "Arduino disconnected successfully",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/connection-status'] });
    },
    onError: (error: any) => {
      toast({
        title: "Disconnect Failed",
        description: error.message || "Failed to disconnect from Arduino",
        variant: "destructive",
      });
    },
  });

  const sendCommandMutation = useMutation({
    mutationFn: async (command: string) => {
      return await apiRequest('POST', '/api/send-command', { command });
    },
    onSuccess: () => {
      setCommand("");
      toast({
        title: "Command Sent",
        description: "Command sent to Arduino successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Command Failed",
        description: error.message || "Failed to send command",
        variant: "destructive",
      });
    },
  });

  const handleConnect = () => {
    if (!selectedPort) {
      toast({
        title: "No Port Selected",
        description: "Please select a COM port to connect",
        variant: "destructive",
      });
      return;
    }
    connectMutation.mutate({ port: selectedPort, baudRate });
  };

  const handleDisconnect = () => {
    disconnectMutation.mutate();
  };

  const handleSendCommand = () => {
    if (!command.trim()) return;
    sendCommandMutation.mutate(command.trim());
  };

  const clearSerialMonitor = () => {
    setSerialLog([]);
  };

  const formatTimestamp = (timestamp: string | Date) => {
    return new Date(timestamp).toLocaleTimeString();
  };

  return (
    <div className="p-6">
      <div className="max-w-4xl mx-auto">
        <h2 className="text-2xl font-bold mb-6">Arduino Uno R4 Connection</h2>

        {/* Connection Status Card */}
        <Card className="bg-card border-border mb-6" data-testid="card-connection-status">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Connection Status</h3>
              <div className="flex items-center space-x-2">
                <div className={`status-dot ${connectionStatus?.isConnected ? 'bg-green-500' : 'bg-red-500'}`} />
                <span className={`font-medium ${connectionStatus?.isConnected ? 'text-green-500' : 'text-red-500'}`} data-testid="text-connection-status">
                  {connectionStatus?.isConnected ? 'Connected' : 'Disconnected'}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <div className="text-sm text-muted-foreground">Port</div>
                <div className="font-medium data-value" data-testid="text-current-port">
                  {connectionStatus?.port || 'Not connected'}
                </div>
              </div>
              <div>
                <div className="text-sm text-muted-foreground">Baud Rate</div>
                <div className="font-medium data-value" data-testid="text-baud-rate">
                  {connectionStatus?.baudRate || 'N/A'}
                </div>
              </div>
              <div>
                <div className="text-sm text-muted-foreground">Board Type</div>
                <div className="font-medium" data-testid="text-board-type">Arduino Uno R4</div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Port Configuration */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          <Card className="bg-card border-border" data-testid="card-port-config">
            <CardContent className="p-6">
              <h3 className="text-lg font-semibold mb-4">Port Configuration</h3>

              <div className="space-y-4">
                <div>
                  <Label htmlFor="port-select" className="block text-sm font-medium mb-2">Select COM Port</Label>
                  <Select value={selectedPort} onValueChange={setSelectedPort} data-testid="select-com-port">
                    <SelectTrigger id="port-select" className="w-full">
                      <SelectValue placeholder="Select a port..." />
                    </SelectTrigger>
                    <SelectContent>
                      {portsLoading ? (
                        <SelectItem value="loading" disabled>Loading ports...</SelectItem>
                      ) : ports?.length === 0 ? (
                        <SelectItem value="no-ports" disabled>No ports available</SelectItem>
                      ) : (
                        ports?.map((port) => (
                          <SelectItem key={port.path} value={port.path}>
                            {port.path} - {port.manufacturer || 'Unknown Device'}
                            {connectionStatus?.port === port.path && connectionStatus?.isConnected && ' (Connected)'}
                          </SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="baud-rate" className="block text-sm font-medium mb-2">Baud Rate</Label>
                  <Select value={baudRate.toString()} onValueChange={(value) => setBaudRate(parseInt(value))} data-testid="select-baud-rate">
                    <SelectTrigger id="baud-rate" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="9600">9600</SelectItem>
                      <SelectItem value="19200">19200</SelectItem>
                      <SelectItem value="38400">38400</SelectItem>
                      <SelectItem value="57600">57600</SelectItem>
                      <SelectItem value="115200">115200</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="data-interval" className="block text-sm font-medium mb-2">Data Interval (seconds)</Label>
                  <Input
                    id="data-interval"
                    type="number"
                    min="1"
                    max="60"
                    value={dataInterval}
                    onChange={(e) => setDataInterval(parseInt(e.target.value))}
                    data-testid="input-data-interval"
                  />
                </div>

                <div className="flex space-x-3">
                  <Button
                    onClick={handleConnect}
                    disabled={connectMutation.isPending || connectionStatus?.isConnected}
                    className="flex-1"
                    data-testid="button-connect"
                  >
                    <Plug className="h-4 w-4 mr-2" />
                    {connectMutation.isPending ? 'Connecting...' : 'Connect'}
                  </Button>
                  <Button
                    onClick={handleDisconnect}
                    disabled={disconnectMutation.isPending || !connectionStatus?.isConnected}
                    variant="destructive"
                    className="flex-1"
                    data-testid="button-disconnect"
                  >
                    <X className="h-4 w-4 mr-2" />
                    {disconnectMutation.isPending ? 'Disconnecting...' : 'Disconnect'}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Serial Monitor */}
          <Card className="bg-card border-border" data-testid="card-serial-monitor">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold">Serial Monitor</h3>
                <div className="flex items-center space-x-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={clearSerialMonitor}
                    data-testid="button-clear-monitor"
                  >
                    <Eraser className="h-3 w-3 mr-1" />
                    Clear
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setSerialMonitorPaused(!serialMonitorPaused)}
                    data-testid="button-pause-monitor"
                  >
                    <Pause className="h-3 w-3 mr-1" />
                    {serialMonitorPaused ? 'Resume' : 'Pause'}
                  </Button>
                </div>
              </div>

              <div className="bg-background border border-border rounded-lg p-4 h-64 overflow-y-auto">
                <div className="font-mono text-sm space-y-1" data-testid="text-serial-output">
                  {serialLog.length === 0 ? (
                    <div className="text-muted-foreground">Serial monitor output will appear here...</div>
                  ) : (
                    serialLog.map((line, index) => (
                      <div key={index} className="text-muted-foreground">{line}</div>
                    ))
                  )}
                </div>
              </div>

              {/* Send Command */}
              <div className="mt-4 flex space-x-2">
                <Input
                  type="text"
                  placeholder="Send command to Arduino..."
                  value={command}
                  onChange={(e) => setCommand(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSendCommand()}
                  disabled={!connectionStatus?.isConnected}
                  data-testid="input-serial-command"
                />
                <Button
                  onClick={handleSendCommand}
                  disabled={!connectionStatus?.isConnected || sendCommandMutation.isPending}
                  data-testid="button-send-command"
                >
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Device Information */}
        <Card className="bg-card border-border" data-testid="card-device-info">
          <CardContent className="p-6">
            <h3 className="text-lg font-semibold mb-4">Device Information</h3>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              <div>
                <div className="text-sm text-muted-foreground">Firmware Version</div>
                <div className="font-medium data-value" data-testid="text-firmware-version">v2.1.3</div>
              </div>
              <div>
                <div className="text-sm text-muted-foreground">Last Update</div>
                <div className="font-medium data-value" data-testid="text-last-update">
                  {connectionStatus?.lastUpdate ? formatTimestamp(connectionStatus.lastUpdate) : 'N/A'}
                </div>
              </div>
              <div>
                <div className="text-sm text-muted-foreground">Sensor Count</div>
                <div className="font-medium data-value" data-testid="text-sensor-count">3</div>
              </div>
              <div>
                <div className="text-sm text-muted-foreground">Available Ports</div>
                <div className="font-medium data-value" data-testid="text-available-ports">{ports?.length || 0}</div>
              </div>
            </div>

            {/* Sensor Configuration */}
            <div>
              <h4 className="text-md font-semibold mb-3">Sensor Configuration</h4>
              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 bg-secondary rounded-lg" data-testid="config-mq7-sensor">
                  <div className="flex items-center space-x-3">
                    <div className="text-amber-500 text-xl">💨</div>
                    <div>
                      <div className="font-medium">MQ-7 Gas Sensor</div>
                      <div className="text-sm text-muted-foreground">Pin A0 - Analog</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-medium">Threshold: 50 ppm</div>
                    <div className="text-xs text-green-500">Active</div>
                  </div>
                </div>

                <div className="flex items-center justify-between p-3 bg-secondary rounded-lg" data-testid="config-temperature-sensor">
                  <div className="flex items-center space-x-3">
                    <div className="text-blue-500 text-xl">🌡️</div>
                    <div>
                      <div className="font-medium">NTC Thermistor</div>
                      <div className="text-sm text-muted-foreground">Pin A1 - Analog</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-medium">Range: -10 to 60°C</div>
                    <div className="text-xs text-green-500">Active</div>
                  </div>
                </div>

                <div className="flex items-center justify-between p-3 bg-secondary rounded-lg" data-testid="config-vibration-sensor">
                  <div className="flex items-center space-x-3">
                    <div className="text-purple-500 text-xl">📳</div>
                    <div>
                      <div className="font-medium">Vibration Sensor</div>
                      <div className="text-sm text-muted-foreground">Pin D2 - Digital</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-medium">Sensitivity: High</div>
                    <div className="text-xs text-green-500">Active</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="mt-6 flex flex-wrap gap-3">
              <Button variant="secondary" data-testid="button-refresh-status">
                <RefreshCw className="h-4 w-4 mr-2" />
                Refresh Status
              </Button>
              <Button variant="secondary" data-testid="button-calibrate-sensors">
                <Settings className="h-4 w-4 mr-2" />
                Calibrate Sensors
              </Button>
              <Button variant="secondary" data-testid="button-download-firmware">
                <Download className="h-4 w-4 mr-2" />
                Download Firmware
              </Button>
              <Button variant="secondary" data-testid="button-debug-mode">
                <Bug className="h-4 w-4 mr-2" />
                Debug Mode
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

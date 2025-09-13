import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Gauge } from "@/components/gauge";
import { SensorChart } from "@/components/sensor-chart";
import { useWebSocket } from "@/hooks/use-websocket";
import { CheckCircle, AlertTriangle, TriangleAlert, Info, Microchip, Clock, BarChart3, MemoryStick } from "lucide-react";
import type { SensorReading, ConnectionStatus } from "@shared/schema";

export default function Dashboard() {
  const { data: latestReading } = useQuery<SensorReading>({
    queryKey: ['/api/sensor-readings/latest'],
    refetchInterval: 5000,
  });

  const { data: connectionStatus } = useQuery<ConnectionStatus>({
    queryKey: ['/api/connection-status'],
    refetchInterval: 2000,
  });

  const { data: recentReadings } = useQuery<SensorReading[]>({
    queryKey: ['/api/sensor-readings?limit=100'],
    refetchInterval: 10000,
  });

  // Use WebSocket for real-time updates
  const { lastMessage } = useWebSocket();

  const getGasStatus = (value: number) => {
    if (value > 50) return { status: 'Warning', color: 'text-amber-500' };
    return { status: 'Normal', color: 'text-green-500' };
  };

  const getTempStatus = (value: number) => {
    if (value > 30 || value < 15) return { status: 'Alert', color: 'text-amber-500' };
    return { status: 'Optimal', color: 'text-green-500' };
  };

  const getVibrationIcon = (detected: boolean) => {
    return detected ? (
      <TriangleAlert className="h-8 w-8 text-amber-500" />
    ) : (
      <CheckCircle className="h-8 w-8 text-green-500" />
    );
  };

  const formatTimestamp = (timestamp: string | Date) => {
    return new Date(timestamp).toLocaleTimeString();
  };

  return (
    <div className="p-6">
      {/* Sensor Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        {/* MQ-7 Gas Sensor */}
        <Card className="bg-card border-border" data-testid="card-mq7-sensor">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-3">
                <div className="text-amber-500 text-2xl">💨</div>
                <div>
                  <h3 className="text-lg font-semibold">MQ-7 Gas Sensor</h3>
                  <p className="text-sm text-muted-foreground">Carbon Monoxide Level</p>
                </div>
              </div>
              <div className={`status-dot ${connectionStatus?.isConnected ? 'bg-green-500' : 'bg-red-500'}`} />
            </div>

            <div className="flex items-center justify-between">
              <Gauge 
                value={latestReading?.mq7Value || 0} 
                max={100} 
                unit="ppm"
                data-testid="gauge-mq7"
              />
              
              <div className="text-right">
                <div className="text-sm text-muted-foreground">Range: 0-100 ppm</div>
                <div className="text-sm text-muted-foreground">
                  Status: 
                  <span className={`ml-1 ${getGasStatus(latestReading?.mq7Value || 0).color}`} data-testid="text-mq7-status">
                    {getGasStatus(latestReading?.mq7Value || 0).status}
                  </span>
                </div>
                <div className="text-sm text-muted-foreground">Threshold: 50 ppm</div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* NTC Thermistor */}
        <Card className="bg-card border-border" data-testid="card-temperature-sensor">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-3">
                <div className="text-blue-500 text-2xl">🌡️</div>
                <div>
                  <h3 className="text-lg font-semibold">NTC Thermistor</h3>
                  <p className="text-sm text-muted-foreground">Temperature Reading</p>
                </div>
              </div>
              <div className={`status-dot ${connectionStatus?.isConnected ? 'bg-green-500' : 'bg-red-500'}`} />
            </div>

            <div className="flex items-center justify-between">
              <Gauge 
                value={latestReading?.temperature || 0} 
                max={60} 
                unit="°C"
                data-testid="gauge-temperature"
              />
              
              <div className="text-right">
                <div className="text-sm text-muted-foreground">Range: -10 to 60°C</div>
                <div className="text-sm text-muted-foreground">
                  Status: 
                  <span className={`ml-1 ${getTempStatus(latestReading?.temperature || 0).color}`} data-testid="text-temperature-status">
                    {getTempStatus(latestReading?.temperature || 0).status}
                  </span>
                </div>
                <div className="text-sm text-muted-foreground">Last: {latestReading?.timestamp ? formatTimestamp(latestReading.timestamp) : 'N/A'}</div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Vibration Sensor */}
        <Card className="bg-card border-border" data-testid="card-vibration-sensor">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-3">
                <div className="text-purple-500 text-2xl">📳</div>
                <div>
                  <h3 className="text-lg font-semibold">Vibration Sensor</h3>
                  <p className="text-sm text-muted-foreground">Digital Detection</p>
                </div>
              </div>
              <div className={`status-dot ${connectionStatus?.isConnected ? 'bg-green-500' : 'bg-red-500'}`} />
            </div>

            <div className="flex items-center justify-between">
              <div className="flex-1">
                <div className="text-center mb-4">
                  <div className="text-4xl mb-2" data-testid="icon-vibration-state">
                    {getVibrationIcon(latestReading?.vibration || false)}
                  </div>
                  <div className="text-lg font-semibold" data-testid="text-vibration-status">
                    {latestReading?.vibration ? 'Vibration Detected' : 'No Vibration'}
                  </div>
                </div>
                
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Last Reading:</span>
                    <span className="data-value" data-testid="text-last-reading">
                      {latestReading?.timestamp ? formatTimestamp(latestReading.timestamp) : 'N/A'}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Status:</span>
                    <span className="data-value" data-testid="text-overall-status">
                      {latestReading?.status || 'Unknown'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Real-time Charts */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Temperature & Gas Chart */}
        <Card className="bg-card border-border" data-testid="card-sensor-chart">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Temperature & Gas Levels</h3>
              <div className="flex items-center space-x-2">
                <Button variant="secondary" size="sm" data-testid="button-timerange-1h">1H</Button>
                <Button variant="default" size="sm" data-testid="button-timerange-6h">6H</Button>
                <Button variant="secondary" size="sm" data-testid="button-timerange-24h">24H</Button>
              </div>
            </div>
            <div className="h-64">
              <SensorChart data={recentReadings || []} />
            </div>
          </CardContent>
        </Card>

        {/* Recent Events */}
        <Card className="bg-card border-border" data-testid="card-recent-events">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Recent Events</h3>
              <Button variant="secondary" size="sm" data-testid="button-refresh-events">
                <Clock className="h-4 w-4 mr-1" />
                Refresh
              </Button>
            </div>
            <div className="space-y-3 max-h-64 overflow-y-auto">
              {recentReadings?.filter((reading: SensorReading) => reading.status !== 'normal').slice(0, 5).map((reading: SensorReading, index: number) => (
                <div key={index} className="flex items-center justify-between p-3 bg-secondary rounded-lg" data-testid={`event-${index}`}>
                  <div className="flex items-center space-x-3">
                    {reading.vibration && <TriangleAlert className="h-5 w-5 text-amber-500" />}
                    {reading.mq7Value > 50 && <AlertTriangle className="h-5 w-5 text-amber-500" />}
                    {reading.status === 'normal' && <Info className="h-5 w-5 text-blue-500" />}
                    <div>
                      <div className="font-medium">
                        {reading.vibration ? 'Vibration Detected' : 
                         reading.mq7Value > 50 ? 'High Gas Level' : 'Status Update'}
                      </div>
                      <div className="text-sm text-muted-foreground">
                        {formatTimestamp(reading.timestamp)}
                      </div>
                    </div>
                  </div>
                  <Badge variant={reading.status === 'alert' ? 'destructive' : 'secondary'}>
                    {reading.status}
                  </Badge>
                </div>
              )) || (
                <div className="text-center text-muted-foreground py-8" data-testid="text-no-events">
                  No recent events
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* System Status */}
      <Card className="mt-6 bg-card border-border" data-testid="card-system-status">
        <CardContent className="p-6">
          <h3 className="text-lg font-semibold mb-4">System Status</h3>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="flex items-center space-x-3">
              <Microchip className="h-5 w-5 text-primary" />
              <div>
                <div className="text-sm text-muted-foreground">Arduino Status</div>
                <div className={`font-medium ${connectionStatus?.isConnected ? 'text-green-500' : 'text-red-500'}`} data-testid="text-arduino-status">
                  {connectionStatus?.isConnected ? 'Online' : 'Offline'}
                </div>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <Clock className="h-5 w-5 text-primary" />
              <div>
                <div className="text-sm text-muted-foreground">Last Update</div>
                <div className="font-medium data-value" data-testid="text-last-update">
                  {connectionStatus?.lastUpdate ? formatTimestamp(connectionStatus.lastUpdate) : 'N/A'}
                </div>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <BarChart3 className="h-5 w-5 text-primary" />
              <div>
                <div className="text-sm text-muted-foreground">Data Points</div>
                <div className="font-medium data-value" data-testid="text-data-points">
                  {recentReadings?.length || 0}
                </div>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <MemoryStick className="h-5 w-5 text-primary" />
              <div>
                <div className="text-sm text-muted-foreground">Connection Port</div>
                <div className="font-medium data-value" data-testid="text-connection-port">
                  {connectionStatus?.port || 'Not connected'}
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

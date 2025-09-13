import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Download, Pause, Play } from "lucide-react";
import type { SensorReading } from "@shared/schema";

export default function DataLogs() {
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [selectedSensor, setSelectedSensor] = useState("all");
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 20;

  const { data: readings, isLoading } = useQuery<SensorReading[]>({
    queryKey: [`/api/sensor-readings?limit=${itemsPerPage}&offset=${(currentPage - 1) * itemsPerPage}`],
    refetchInterval: autoRefresh ? 5000 : false,
  });

  const { data: allReadings } = useQuery<SensorReading[]>({
    queryKey: ['/api/sensor-readings?limit=1000'],
  });

  const formatTimestamp = (timestamp: string | Date) => {
    return new Date(timestamp).toLocaleString();
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'alert':
        return <Badge variant="destructive" data-testid={`badge-status-alert`}>Alert</Badge>;
      case 'warning':
        return <Badge variant="secondary" className="bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200" data-testid={`badge-status-warning`}>Warning</Badge>;
      default:
        return <Badge variant="secondary" className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200" data-testid={`badge-status-normal`}>Normal</Badge>;
    }
  };

  const getVibrationBadge = (vibration: boolean) => {
    return vibration ? 
      <Badge variant="secondary" className="bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200" data-testid="badge-vibration-detected">Detected</Badge> :
      <Badge variant="secondary" className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200" data-testid="badge-vibration-none">No Vibration</Badge>;
  };

  const exportToCsv = () => {
    if (!allReadings) return;

    const headers = ['Timestamp', 'MQ-7 (ppm)', 'Temperature (°C)', 'Vibration', 'Status'];
    const csvContent = [
      headers.join(','),
      ...allReadings?.map((reading: SensorReading) => [
        formatTimestamp(reading.timestamp),
        reading.mq7Value,
        reading.temperature,
        reading.vibration ? 'Yes' : 'No',
        reading.status
      ].join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sensor-data-${selectedDate}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const totalRecords = allReadings?.length || 0;
  const todayRecords = allReadings?.filter((r: SensorReading) => 
    new Date(r.timestamp).toDateString() === new Date().toDateString()
  ).length || 0;

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold">Data Logs</h2>
        <div className="flex items-center space-x-4">
          <Select value={selectedSensor} onValueChange={setSelectedSensor} data-testid="select-sensor-filter">
            <SelectTrigger className="w-48">
              <SelectValue placeholder="All Sensors" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Sensors</SelectItem>
              <SelectItem value="mq7">MQ-7 Gas Sensor</SelectItem>
              <SelectItem value="temperature">NTC Thermistor</SelectItem>
              <SelectItem value="vibration">Vibration Sensor</SelectItem>
            </SelectContent>
          </Select>
          <Input 
            type="date" 
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="w-40"
            data-testid="input-date-filter"
          />
          <Button onClick={exportToCsv} data-testid="button-export-csv">
            <Download className="h-4 w-4 mr-2" />
            Export CSV
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Card className="bg-card border-border" data-testid="card-total-records">
          <CardContent className="p-4">
            <div className="text-sm text-muted-foreground">Total Records</div>
            <div className="text-2xl font-bold data-value">{totalRecords}</div>
          </CardContent>
        </Card>
        <Card className="bg-card border-border" data-testid="card-today-records">
          <CardContent className="p-4">
            <div className="text-sm text-muted-foreground">Today's Records</div>
            <div className="text-2xl font-bold data-value">{todayRecords}</div>
          </CardContent>
        </Card>
        <Card className="bg-card border-border" data-testid="card-avg-interval">
          <CardContent className="p-4">
            <div className="text-sm text-muted-foreground">Average Interval</div>
            <div className="text-2xl font-bold data-value">5.0s</div>
          </CardContent>
        </Card>
        <Card className="bg-card border-border" data-testid="card-data-size">
          <CardContent className="p-4">
            <div className="text-sm text-muted-foreground">Data Size</div>
            <div className="text-2xl font-bold data-value">{(totalRecords * 0.15).toFixed(1)} KB</div>
          </CardContent>
        </Card>
      </div>

      {/* Data Table */}
      <Card className="bg-card border-border" data-testid="card-data-table">
        <CardContent className="p-0">
          <div className="p-4 border-b border-border">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">Sensor Readings Log</h3>
              <div className="flex items-center space-x-2">
                <span className="text-sm text-muted-foreground">Auto-refresh:</span>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setAutoRefresh(!autoRefresh)}
                  data-testid="button-toggle-refresh"
                >
                  {autoRefresh ? (
                    <>
                      <Pause className="h-3 w-3 mr-1" />
                      Pause
                    </>
                  ) : (
                    <>
                      <Play className="h-3 w-3 mr-1" />
                      Resume
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-secondary">
                  <TableHead className="text-left">Timestamp</TableHead>
                  <TableHead className="text-left">MQ-7 (ppm)</TableHead>
                  <TableHead className="text-left">Temperature (°C)</TableHead>
                  <TableHead className="text-left">Vibration</TableHead>
                  <TableHead className="text-left">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8">
                      Loading sensor readings...
                    </TableCell>
                  </TableRow>
                ) : readings?.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8" data-testid="text-no-data">
                      No sensor readings found
                    </TableCell>
                  </TableRow>
                ) : (
                  readings?.map((reading: SensorReading, index: number) => (
                    <TableRow 
                      key={reading.id} 
                      className="hover:bg-secondary/50 transition-colors"
                      data-testid={`row-reading-${index}`}
                    >
                      <TableCell className="text-sm data-value">
                        {formatTimestamp(reading.timestamp)}
                      </TableCell>
                      <TableCell className="text-sm data-value">
                        {reading.mq7Value.toFixed(1)}
                      </TableCell>
                      <TableCell className="text-sm data-value">
                        {reading.temperature.toFixed(1)}
                      </TableCell>
                      <TableCell className="text-sm">
                        {getVibrationBadge(reading.vibration)}
                      </TableCell>
                      <TableCell className="text-sm">
                        {getStatusBadge(reading.status)}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          <div className="p-4 border-t border-border">
            <div className="flex items-center justify-between">
              <div className="text-sm text-muted-foreground">
                Showing {Math.min((currentPage - 1) * itemsPerPage + 1, totalRecords)}-{Math.min(currentPage * itemsPerPage, totalRecords)} of {totalRecords} records
              </div>
              <div className="flex items-center space-x-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                  disabled={currentPage === 1}
                  data-testid="button-previous-page"
                >
                  Previous
                </Button>
                <Button
                  variant="default"
                  size="sm"
                  data-testid="button-current-page"
                >
                  {currentPage}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(currentPage + 1)}
                  disabled={currentPage * itemsPerPage >= totalRecords}
                  data-testid="button-next-page"
                >
                  Next
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

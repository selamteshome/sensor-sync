import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import type { SensorReading } from '@shared/schema';

interface SensorChartProps {
  data: SensorReading[];
}

export function SensorChart({ data }: SensorChartProps) {
  const chartData = data
    .slice(-20) // Show last 20 readings
    .map(reading => ({
      time: new Date(reading.timestamp).toLocaleTimeString(),
      temperature: reading.temperature,
      gasLevel: reading.mq7Value,
    }));

  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={chartData}>
        <CartesianGrid strokeDasharray="3 3" stroke="hsl(0 0% 25%)" />
        <XAxis 
          dataKey="time" 
          stroke="hsl(0 0% 70%)"
          fontSize={12}
        />
        <YAxis 
          stroke="hsl(0 0% 70%)"
          fontSize={12}
        />
        <Tooltip 
          contentStyle={{ 
            backgroundColor: 'hsl(0 0% 15%)', 
            border: '1px solid hsl(0 0% 25%)',
            borderRadius: '0.5rem',
            color: 'hsl(0 0% 95%)'
          }}
        />
        <Legend />
        <Line 
          type="monotone" 
          dataKey="temperature" 
          stroke="hsl(188 100% 42%)" 
          strokeWidth={2}
          name="Temperature (°C)"
          dot={{ fill: 'hsl(188 100% 42%)', strokeWidth: 2, r: 4 }}
        />
        <Line 
          type="monotone" 
          dataKey="gasLevel" 
          stroke="hsl(45 100% 60%)" 
          strokeWidth={2}
          name="Gas Level (ppm)"
          dot={{ fill: 'hsl(45 100% 60%)', strokeWidth: 2, r: 4 }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

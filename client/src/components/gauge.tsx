interface GaugeProps {
  value: number;
  max: number;
  unit: string;
  className?: string;
}

export function Gauge({ value, max, unit, className = "", ...props }: GaugeProps) {
  const percentage = Math.min((value / max) * 100, 100);
  const circumference = 2 * Math.PI * 60; // radius = 60
  const strokeDasharray = (percentage / 100) * circumference;

  return (
    <div className={`gauge-container ${className}`} {...props}>
      <svg width="150" height="150" className="transform -rotate-90">
        <circle 
          cx="75" 
          cy="75" 
          r="60" 
          fill="none" 
          className="gauge-bg"
        />
        <circle 
          cx="75" 
          cy="75" 
          r="60" 
          fill="none" 
          className="gauge-fill"
          strokeDasharray={`${strokeDasharray} ${circumference}`}
          strokeDashoffset="0"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="data-value text-2xl text-primary">
          {value.toFixed(1)}
        </span>
        <span className="text-xs text-muted-foreground">{unit}</span>
      </div>
    </div>
  );
}

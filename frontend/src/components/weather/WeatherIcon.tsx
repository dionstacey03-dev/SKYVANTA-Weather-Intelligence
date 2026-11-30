import { motion } from 'framer-motion';
import { conditionKind } from '@/utils/conditions';
import { cn } from '@/lib/cn';

interface WeatherIconProps {
  code: number | null | undefined;
  isDay?: boolean;
  size?: number;
  animated?: boolean;
  className?: string;
}

export function WeatherIcon({ code, isDay = true, size = 48, animated = true, className }: WeatherIconProps) {
  const kind = conditionKind(code);
  const stroke = '#7DD3FC';
  const warm = '#FBBF24';

  const motionProps = animated ? { animate: { y: [0, -2, 0] }, transition: { duration: 4, repeat: Infinity, ease: 'easeInOut' as const } } : {};

  return (
    <motion.svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      className={cn('shrink-0 drop-shadow-[0_4px_14px_rgba(34,211,238,.25)]', className)}
      role="img"
      aria-label={`Weather icon: ${kind}`}
      {...motionProps}
    >
      {(kind === 'clear' || kind === 'partly') && (
        <g>
          <circle cx={kind === 'clear' ? 32 : 24} cy="24" r="10" fill={warm} fillOpacity="0.18" />
          <circle cx={kind === 'clear' ? 32 : 24} cy="24" r="7" fill={warm} />
          {kind === 'clear' && [0, 45, 90, 135, 180, 225, 270, 315].map((angle) => (
            <line key={angle} x1="32" y1="8" x2="32" y2="4" stroke={warm} strokeWidth="2" strokeLinecap="round" transform={`rotate(${angle} 32 24)`} opacity="0.75" />
          ))}
        </g>
      )}
      {(kind === 'cloudy' || kind === 'partly' || kind === 'fog' || kind === 'drizzle' || kind === 'rain' || kind === 'snow' || kind === 'storm') && (
        <path
          d="M18 44a10 10 0 0 1 .8-19.9A14 14 0 0 1 45.5 26a9 9 0 0 1-.5 18H18Z"
          fill={kind === 'storm' ? '#4C3E7A' : '#1E3A5F'}
          stroke={stroke}
          strokeWidth="1.6"
          strokeOpacity="0.8"
        />
      )}
      {(kind === 'drizzle' || kind === 'rain') && [24, 34, 44].map((x) => (
        <motion.line
          key={x}
          x1={x}
          y1="47"
          x2={x - 2}
          y2={kind === 'rain' ? 57 : 53}
          stroke="#38BDF8"
          strokeWidth="2.4"
          strokeLinecap="round"
          animate={animated ? { opacity: [0, 1, 0], y: [0, 3, 6] } : undefined}
          transition={{ duration: 1.2, repeat: Infinity, delay: x * 0.03 }}
        />
      ))}
      {kind === 'snow' && [24, 34, 44].map((x) => <circle key={x} cx={x} cy="52" r="2.2" fill="#E0F2FE" />)}
      {kind === 'storm' && <path d="M34 42l-7 11h6l-3 9 10-13h-6l4-7z" fill="#FBBF24" />}
      {kind === 'fog' && [0, 1, 2].map((i) => <line key={i} x1="16" y1={48 + i * 5} x2="48" y2={48 + i * 5} stroke="#CBD5E1" strokeOpacity=".6" strokeWidth="2" strokeLinecap="round" />)}
      {!isDay && kind === 'clear' && <path d="M39 14a7 7 0 1 0 9 9 8 8 0 0 1-9-9Z" fill="#E2E8F0" />}
    </motion.svg>
  );
}

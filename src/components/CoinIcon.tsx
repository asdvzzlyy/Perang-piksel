interface CoinIconProps {
  type: 'yellow' | 'blue';
  size?: number;
  className?: string;
}

export function CoinIcon({ type, size = 18, className = '' }: CoinIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      className={`inline-block shrink-0 ${className}`}
      aria-hidden="true"
    >
      <circle
        cx="12"
        cy="12"
        r="10"
        fill={type === 'yellow' ? '#fbbf24' : '#38bdf8'}
        stroke={type === 'yellow' ? '#b45309' : '#0369a1'}
        strokeWidth="2"
      />
      <circle
        cx="12"
        cy="12"
        r="6"
        fill="none"
        stroke={type === 'yellow' ? '#fde68a' : '#bae6fd'}
        strokeWidth="1.5"
        opacity="0.8"
      />
      <text
        x="12"
        y="15.5"
        textAnchor="middle"
        fontSize="8"
        fontWeight="bold"
        fill={type === 'yellow' ? '#78350f' : '#0c4a6e'}
        fontFamily="sans-serif"
      >
        C
      </text>
    </svg>
  );
}

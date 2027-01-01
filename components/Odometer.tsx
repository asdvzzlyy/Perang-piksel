interface OdometerProps {
  value: number;
  className?: string;
}

/** Angka bergulir vertikal seperti penghitung live subscriber YouTube. */
export function Odometer({ value, className = '' }: OdometerProps) {
  const digits = String(Math.max(0, value)).split('');

  return (
    <span className={`inline-flex tabular-digits ${className}`} aria-label={String(value)}>
      {digits.map((d, i) => (
        <span key={i} className="odometer-digit">
          <span
            className="odometer-strip"
            style={{ transform: `translateY(-${Number(d)}em)` }}
          >
            {['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'].map((n) => (
              <span key={n}>{n}</span>
            ))}
          </span>
        </span>
      ))}
    </span>
  );
}

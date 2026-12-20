import { Star } from 'lucide-react';

// Read-only star row. `value` may be fractional (4.6 fills the last star 60%).
export default function Stars({ value = 0, size = 'w-4 h-4', className = '' }) {
  return (
    <span className={`inline-flex items-center gap-0.5 ${className}`} role="img" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => {
        const fill = Math.max(0, Math.min(1, value - (n - 1)));
        return (
          <span key={n} className={`relative inline-block ${size}`} aria-hidden="true">
            <Star className={`absolute inset-0 ${size} text-gray-300`} />
            <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
              <Star className={`${size} text-amber-400 fill-amber-400`} />
            </span>
          </span>
        );
      })}
    </span>
  );
}

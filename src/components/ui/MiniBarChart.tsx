import { motion } from 'framer-motion';

interface MiniBarChartProps {
  values: number[]; // normalized or absolute values
  activeIndex?: number;
  height?: number;
}

export function MiniBarChart({ values, activeIndex = -1, height = 40 }: MiniBarChartProps) {
  const max = Math.max(...values, 1);

  return (
    <div
      className="flex items-end gap-1.5"
      style={{ height }}
      aria-hidden="true"
    >
      {values.map((v, idx) => {
        const pct = v <= 0 ? 14 : Math.max(22, Math.round((v / max) * 100));
        const isActive = idx === activeIndex || (activeIndex === -1 && v === max && v > 0);
        return (
          <motion.span
            key={idx}
            initial={{ scaleY: 0.15, opacity: 0.3 }}
            animate={{ scaleY: 1, opacity: 1 }}
            transition={{
              duration: 0.45,
              delay: idx * 0.045,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="w-1.5 rounded-full origin-bottom"
            style={{
              height: `${pct}%`,
              background: isActive ? 'var(--accent)' : 'rgba(255, 255, 255, 0.18)',
              boxShadow: isActive ? '0 0 10px var(--accent-glow)' : 'none',
            }}
          />
        );
      })}
    </div>
  );
}

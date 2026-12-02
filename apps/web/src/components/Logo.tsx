interface LogoProps {
  size?: number;
  showText?: boolean;
  textColor?: string;
  className?: string;
}

export default function Logo({ size = 36, showText = true, textColor, className }: LogoProps) {
  return (
    <div className={className} style={{ display: 'inline-flex', alignItems: 'center', gap: '10px', textDecoration: 'none' }}>
      {/* Emblema HarvestPoint (folhas, uvas e a figura central), PNG transparente em public/ */}
      <img
        src="/logo-emblema.png"
        width={size}
        height={size}
        alt={showText ? '' : 'HarvestPoint'}
        draggable={false}
        style={{ flexShrink: 0, objectFit: 'contain' }}
      />

      {showText && (
        <div style={{ fontFamily: "'Plus Jakarta Sans', Inter, sans-serif", fontSize: size > 32 ? '18px' : '16px', fontWeight: 800, letterSpacing: '-.02em', lineHeight: 1.1 }}>
          <span style={{ color: textColor || 'var(--hp-logo-harvest)' }}>Harvest</span>
          <span style={{ color: 'var(--hp-logo-point)' }}>Point</span>
        </div>
      )}
    </div>
  );
}

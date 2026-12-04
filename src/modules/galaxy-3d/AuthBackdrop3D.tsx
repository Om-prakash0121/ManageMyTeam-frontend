'use client';

/**
 * Clean enterprise technical grid backdrop for Auth pages.
 * Pure CSS gradients + radial mask for instant paint and zero WebGL overhead.
 */
export function AuthBackdrop3D() {
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" style={{ backgroundColor: 'var(--bg-app)' }}>
      {/* Soft radial cobalt & teal ambient highlights */}
      <div
        className="absolute -top-40 left-1/4 h-[520px] w-[520px] rounded-full opacity-25 blur-3xl"
        style={{ background: 'radial-gradient(circle, rgba(37, 99, 235, 0.45), transparent 70%)' }}
      />
      <div
        className="absolute -bottom-32 right-1/4 h-[460px] w-[460px] rounded-full opacity-20 blur-3xl"
        style={{ background: 'radial-gradient(circle, rgba(20, 184, 166, 0.4), transparent 70%)' }}
      />
      {/* Subtle masked architectural grid */}
      <div
        className="absolute inset-0 opacity-60"
        style={{
          backgroundImage: `
            linear-gradient(to right, var(--border-muted) 1px, transparent 1px),
            linear-gradient(to bottom, var(--border-muted) 1px, transparent 1px)
          `,
          backgroundSize: '44px 44px',
          maskImage: 'radial-gradient(ellipse 75% 70% at 50% 45%, black 35%, transparent 100%)',
          WebkitMaskImage: 'radial-gradient(ellipse 75% 70% at 50% 45%, black 35%, transparent 100%)',
        }}
      />
    </div>
  );
}

export default AuthBackdrop3D;

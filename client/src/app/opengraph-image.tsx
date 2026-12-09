import { ImageResponse } from 'next/og';

export const alt = 'Cross-Border FX Spread & Remittance Router — B2B Multi-Rail Treasury Software';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          backgroundColor: '#020617',
          color: '#f8fafc',
          padding: '64px',
          fontFamily: 'system-ui, -apple-system, sans-serif',
          border: '1px solid #1e293b',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div
            style={{
              width: '48px',
              height: '48px',
              borderRadius: '12px',
              backgroundColor: 'rgba(16, 185, 129, 0.16)',
              border: '1px solid rgba(16, 185, 129, 0.45)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#34d399',
              fontSize: '22px',
              fontWeight: 700,
            }}
          >
            FX
          </div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontSize: '20px', fontWeight: 700, color: '#ffffff' }}>
              Cross-Border FX
            </span>
            <span style={{ fontSize: '14px', color: '#94a3b8' }}>
              www.crossboundary.online
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '980px' }}>
          <div
            style={{
              display: 'flex',
              alignSelf: 'flex-start',
              padding: '8px 16px',
              borderRadius: '9999px',
              backgroundColor: 'rgba(16, 185, 129, 0.12)',
              border: '1px solid rgba(16, 185, 129, 0.35)',
              color: '#34d399',
              fontSize: '16px',
              fontWeight: 600,
            }}
          >
            B2B Multi-Rail FX Spread &amp; Remittance Router
          </div>
          <div style={{ fontSize: '54px', fontWeight: 800, lineHeight: 1.12, letterSpacing: '-0.02em' }}>
            Compare SWIFT, Local Clearing, and Fintech FX Rails Before You Pay
          </div>
          <div style={{ fontSize: '24px', color: '#94a3b8', lineHeight: 1.4 }}>
            Basis-point spread monitoring, 120-second quote locking, supplier IBAN/SWIFT management, and transparent remittance auditing.
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            borderTop: '1px solid #1e293b',
            paddingTop: '24px',
            fontSize: '18px',
            color: '#cbd5e1',
          }}
        >
          <span>Lowest Cost • Instant Rails • Max Reliability • Balanced</span>
          <span style={{ color: '#22d3ee' }}>Enterprise Treasury Architecture</span>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}

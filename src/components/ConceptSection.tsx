"use client";

export function ConceptSection() {
  return (
    <section 
      className="relative min-h-screen overflow-hidden"
      style={{ 
        backgroundColor: '#f0ddb0',
        backgroundImage: 'linear-gradient(135deg, #f0ddb0 0%, #e8ceaa 40%, #d8bc80 100%)',
        borderTop: '1px solid var(--color-rule)',
        borderBottom: '1px solid var(--color-rule)',
      }}
    >
      {/* Paper texture overlay */}
      <div style={{
        position: 'absolute',
        inset: 0,
        background: 'repeating-linear-gradient(0deg, transparent, transparent 29px, rgba(26, 15, 2, 0.04) 30px)',
        pointerEvents: 'none'
      }} />
      
      {/* Book corner ornaments */}
      <div style={{
        position: 'absolute',
        top: '10px',
        left: '10px',
        width: '14px',
        height: '14px',
        pointerEvents: 'none',
        borderColor: 'rgba(26, 15, 2, 0.18)',
        borderStyle: 'solid',
        borderWidth: '0',
        borderTopWidth: '1.5px',
        borderLeftWidth: '1.5px'
      }} />
      <div style={{
        position: 'absolute',
        top: '10px',
        right: '10px',
        width: '14px',
        height: '14px',
        pointerEvents: 'none',
        borderColor: 'rgba(26, 15, 2, 0.18)',
        borderStyle: 'solid',
        borderWidth: '0',
        borderTopWidth: '1.5px',
        borderRightWidth: '1.5px'
      }} />
      <div style={{
        position: 'absolute',
        bottom: '10px',
        left: '10px',
        width: '14px',
        height: '14px',
        pointerEvents: 'none',
        borderColor: 'rgba(26, 15, 2, 0.18)',
        borderStyle: 'solid',
        borderWidth: '0',
        borderBottomWidth: '1.5px',
        borderLeftWidth: '1.5px'
      }} />
      <div style={{
        position: 'absolute',
        bottom: '10px',
        right: '10px',
        width: '14px',
        height: '14px',
        pointerEvents: 'none',
        borderColor: 'rgba(26, 15, 2, 0.18)',
        borderStyle: 'solid',
        borderWidth: '0',
        borderBottomWidth: '1.5px',
        borderRightWidth: '1.5px'
      }} />

      {/* Content */}
      <div className="text-center z-10 relative" style={{
        position: 'absolute',
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)'
      }}>
        <div className="space-y-8">
          {/* Page number */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            marginBottom: '30px',
            fontSize: '0.6rem',
            color: '#d2691e',
            fontFamily: 'system-ui, -apple-system, sans-serif',
            letterSpacing: '0.24em',
            textTransform: 'uppercase'
          }}>
            <span style={{ fontSize: '0.7rem' }}>◆</span>
            <span>01 OF 02</span>
            <span style={{ fontSize: '0.7rem' }}>◆</span>
          </div>
          
          <div className="text-caption tracking-widest uppercase" style={{
            color: '#2c1810'
          }}>
            CENTER SECTION PLACEHOLDER
          </div>
          <h1 className="text-display text-6xl lg:text-8xl font-black" style={{
            color: '#2c1810',
            letterSpacing: "0.05em",
            textTransform: "uppercase",
            lineHeight: 1.1,
            textShadow: '3px 3px 6px rgba(0,0,0,0.7)'
          }}>
            Center Section
          </h1>
          <p className="text-body text-xl lg:text-2xl max-w-md mx-auto" style={{
            color: '#6b4423',
            fontFamily: 'var(--font-sans)',
            lineHeight: 1.6,
            textAlign: 'center'
          }}>
            Placeholder
          </p>
          
          {/* Decorative bottom element */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '1rem',
            marginTop: '2rem',
            fontSize: '0.8rem',
            color: '#d2691e',
            fontFamily: 'system-ui, -apple-system, sans-serif',
            letterSpacing: '0.1em'
          }}>
            <span>✦</span>
            <span>·</span>
            <span>·</span>
            <span>·</span>
            <span>✦</span>
          </div>
        </div>
      </div>
    </section>
  );
}

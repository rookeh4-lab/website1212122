import React from 'react';
import { X, ShieldCheck, Lock, Download, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

function DiscordIcon({ size = 20, color = 'currentColor' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
      <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994.021-.041.001-.09-.041-.106a13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.061 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.893.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
    </svg>
  );
}

export default function DiscordGateModal({ isOpen, onClose, itemName, returnUrl, onSuccess }) {
  const { signInWithDiscord, signInWithDemoDiscord } = useAuth();

  if (!isOpen) return null;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        background: 'rgba(3, 7, 18, 0.78)',
        backdropFilter: 'blur(10px)',
        WebkitBackdropFilter: 'blur(10px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
        animation: 'fadeIn 0.2s ease-out',
      }}
      onClick={onClose}
    >
      <div
        style={{
          maxWidth: '460px',
          width: '100%',
          background: '#0d1527',
          border: '1px solid #1e2f4a',
          borderRadius: '20px',
          padding: '30px 26px',
          boxShadow: '0 20px 50px -10px rgba(0, 0, 0, 0.7)',
          position: 'relative',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          style={{
            position: 'absolute',
            top: '18px',
            right: '18px',
            background: 'none',
            border: 'none',
            color: '#64748b',
            cursor: 'pointer',
            padding: '4px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: '6px',
            transition: 'color 0.15s ease',
          }}
          onMouseEnter={(e) => (e.currentTarget.style.color = '#ffffff')}
          onMouseLeave={(e) => (e.currentTarget.style.color = '#64748b')}
        >
          <X size={18} />
        </button>

        {/* Discord Header Icon */}
        <div style={{ textAlign: 'center', marginBottom: '20px' }}>
          <div
            style={{
              width: '64px',
              height: '64px',
              borderRadius: '18px',
              background: '#5865F2',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff',
              boxShadow: '0 8px 24px rgba(88, 101, 242, 0.4)',
              marginBottom: '16px',
            }}
          >
            <DiscordIcon size={32} color="#ffffff" />
          </div>

          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', marginBottom: '10px' }}>
            <span className="badge-christmas">
              <span className="bell-animated">🔔</span>
              <span>Holiday Verification 🎄</span>
            </span>
          </div>

          <h2 style={{ fontSize: '1.45rem', fontWeight: '800', color: '#ffffff', margin: '0 0 6px 0', letterSpacing: '-0.02em' }}>
            Discord Sign-In Required
          </h2>

          <p style={{ fontSize: '0.86rem', color: '#94a3b8', lineHeight: '1.5', margin: 0 }}>
            Before downloading any client from Client Syndicate, you must sign in and verify your Discord account.
          </p>
        </div>

        {/* Target Item Card */}
        {itemName && (
          <div
            style={{
              background: '#070b14',
              border: '1px solid #162035',
              borderRadius: '12px',
              padding: '12px 16px',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              marginBottom: '22px',
            }}
          >
            <div
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '8px',
                background: '#131e36',
                border: '1px solid #1f3052',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#38bdf8',
              }}
            >
              <Download size={16} />
            </div>
            <div>
              <div style={{ fontSize: '0.86rem', fontWeight: '700', color: '#ffffff' }}>
                {itemName}
              </div>
              <div style={{ fontSize: '0.74rem', color: '#64748b' }}>
                Protected Syndicate Archive Release
              </div>
            </div>
          </div>
        )}

        {/* Feature List */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '24px', fontSize: '0.82rem', color: '#cbd5e1' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <ShieldCheck size={15} style={{ color: '#10b981', flexShrink: 0 }} />
            <span>Instant access to high-speed verified client downloads</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <ShieldCheck size={15} style={{ color: '#10b981', flexShrink: 0 }} />
            <span>Participate in community discussions & post comments</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <ShieldCheck size={15} style={{ color: '#10b981', flexShrink: 0 }} />
            <span>Sync your verified role across the Syndicate network</span>
          </div>
        </div>

        {/* Primary Discord OAuth Action */}
        <button
          type="button"
          onClick={() => signInWithDiscord(returnUrl || window.location.pathname)}
          style={{
            width: '100%',
            padding: '13px 20px',
            borderRadius: '12px',
            border: 'none',
            background: '#5865F2',
            color: '#ffffff',
            fontSize: '0.94rem',
            fontWeight: '700',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '10px',
            boxShadow: '0 4px 16px rgba(88, 101, 242, 0.45)',
            transition: 'background 0.2s, transform 0.15s ease',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = '#4752C4';
            e.currentTarget.style.transform = 'translateY(-1px)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = '#5865F2';
            e.currentTarget.style.transform = 'translateY(0)';
          }}
        >
          <DiscordIcon size={20} color="#ffffff" />
          <span>Sign In with Discord to Download</span>
        </button>

        {/* Developer / Sandbox Quick Login */}
        <div style={{ textAlign: 'center', marginTop: '14px' }}>
          <button
            type="button"
            onClick={() => {
              signInWithDemoDiscord('SyndicateMember');
              if (onSuccess) onSuccess();
              onClose();
            }}
            style={{
              background: 'none',
              border: 'none',
              color: '#64748b',
              fontSize: '0.74rem',
              cursor: 'pointer',
              textDecoration: 'underline',
            }}
          >
            (Sandbox / Dev: 1-Click Instant Discord Sign-in)
          </button>
        </div>
      </div>
    </div>
  );
}

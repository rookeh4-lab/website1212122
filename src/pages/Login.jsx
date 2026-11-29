import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  LogIn,
  UserPlus,
  Mail,
  Lock,
  User,
  AlertCircle,
  CheckCircle2,
  ArrowLeft,
  ShieldCheck,
  Eye,
  EyeOff,
  Camera,
  Upload,
  Sparkles,
  Save,
  LogOut,
  ExternalLink
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabaseClient';

function DiscordIcon({ size = 18, color = 'currentColor' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
      <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994.021-.041.001-.09-.041-.106a13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.061 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.893.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
    </svg>
  );
}

const PRESET_AVATARS = [
  { name: 'Rain (Apolocheese)', url: 'https://ooxshxykdujgxcyezofo.supabase.co/storage/v1/object/public/client-images/rain-avatar.jpg' },
  { name: 'Syndicate Pixel', url: '/logo.png' },
  { name: 'Reverse Engineer', url: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150' },
  { name: 'Cyber Phantom', url: 'https://images.unsplash.com/photo-1566492031773-4f4e44671857?w=150' },
  { name: 'Neon Hacker', url: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=150' },
];

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    user,
    profile,
    updateProfile,
    signIn,
    signUp,
    signOut,
    isAdmin,
    isDiscordAuthenticated,
    signInWithDiscord,
    signInWithDemoDiscord,
  } = useAuth();

  const searchParams = new URLSearchParams(location.search);
  const redirectReason = searchParams.get('reason'); // 'download' | 'comment'
  const returnTo = searchParams.get('return') || localStorage.getItem('syndicate_discord_return_url');

  // Mode: 'login' | 'register'
  const [mode, setMode] = useState('login');

  // Form Fields for Login/Register
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Profile Editor State (when logged in) - initialized with persistent profile
  const [editName, setEditName] = useState(profile?.username || 'rain');
  const [editAvatar, setEditAvatar] = useState(profile?.avatar_url || 'https://ooxshxykdujgxcyezofo.supabase.co/storage/v1/object/public/client-images/rain-avatar.jpg');
  const [customAvatarUrl, setCustomAvatarUrl] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState('');
  const [profileError, setProfileError] = useState('');

  // Keep editor in sync with profile
  useEffect(() => {
    if (profile?.username) setEditName(profile.username);
    if (profile?.avatar_url) setEditAvatar(profile.avatar_url);
  }, [profile]);

  // States
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Sync edit states when profile changes
  useEffect(() => {
    if (profile) {
      setEditName(profile.username || 'Rookeh');
      setEditAvatar(profile.avatar_url || PRESET_AVATARS[1].url);
    }
  }, [profile]);

  // Handle Profile Picture file selection
  const handlePfpFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const objectUrl = URL.createObjectURL(file);
      setEditAvatar(objectUrl);
      setCustomAvatarUrl('');

      // Try uploading to Supabase Storage client-images bucket
      try {
        const fileExt = file.name.split('.').pop();
        const filePath = `avatars/${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
        const { error: uploadErr } = await supabase.storage
          .from('client-images')
          .upload(filePath, file, { cacheControl: '3600', upsert: true });

        if (!uploadErr) {
          const { data: publicData } = supabase.storage
            .from('client-images')
            .getPublicUrl(filePath);
          if (publicData?.publicUrl) {
            setEditAvatar(publicData.publicUrl);
          }
        }
      } catch (err) {
        console.warn('Avatar upload fallback to local preview:', err.message);
      }
    }
  };

  // Save Profile Changes (Display Name & PFP)
  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileMsg('');
    setProfileError('');

    if (!editName.trim()) {
      setProfileError('Display Name cannot be empty.');
      return;
    }

    try {
      setSavingProfile(true);
      const finalAvatar = customAvatarUrl.trim() || editAvatar || PRESET_AVATARS[1].url;
      await updateProfile({
        username: editName.trim(),
        avatar_url: finalAvatar,
      });
      setProfileMsg('Profile updated! Your new name and avatar will be shown on all your posts.');
      setTimeout(() => setProfileMsg(''), 4000);
    } catch (err) {
      setProfileError(err.message || 'Failed to update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  // Handle Sign In / Register
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!email.trim() || !password) {
      setError('Please provide both email and password.');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    try {
      setLoading(true);

      if (mode === 'login') {
        await signIn(email, password);
        setSuccess('Logged in successfully! Redirecting...');
        setTimeout(() => {
          if (email.toLowerCase().trim() === 'rookeh4@gmail.com') {
            navigate('/admin', { replace: true });
          } else {
            navigate('/', { replace: true });
          }
        }, 500);
      } else {
        await signUp(email, password, username);
        setSuccess('Account created successfully! Redirecting...');
        setTimeout(() => {
          if (email.toLowerCase().trim() === 'rookeh4@gmail.com') {
            navigate('/admin', { replace: true });
          } else {
            navigate('/', { replace: true });
          }
        }, 800);
      }
    } catch (err) {
      setError(err.message || 'Authentication failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  // ------------------------------------------------------------------
  // LOGGED IN: USER DASHBOARD & PROFILE NAME/PFP EDITOR
  // ------------------------------------------------------------------
  if (user) {
    return (
      <div style={{ minHeight: '85vh', padding: '30px 20px 80px 20px', display: 'flex', justifyContent: 'center' }}>
        <div
          style={{
            maxWidth: '560px',
            width: '100%',
            background: '#0d1527',
            border: '1px solid #1a2744',
            borderRadius: '18px',
            padding: '32px 28px',
            boxShadow: '0 12px 40px rgba(0, 0, 0, 0.5)',
          }}
        >
          {/* Breadcrumb back */}
          <div style={{ marginBottom: '20px' }}>
            <Link
              to="/"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                color: '#94a3b8',
                fontSize: '0.84rem',
                textDecoration: 'none',
              }}
            >
              <ArrowLeft size={14} />
              <span>Back to Client Syndicate</span>
            </Link>
          </div>

          {/* User Header */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                <span
                  style={{
                    fontSize: '0.74rem',
                    fontWeight: '700',
                    padding: '2px 9px',
                    borderRadius: '999px',
                    background: isAdmin ? 'rgba(16, 185, 129, 0.15)' : 'rgba(56, 189, 248, 0.1)',
                    color: isAdmin ? '#10b981' : '#38bdf8',
                    border: isAdmin ? '1px solid rgba(16, 185, 129, 0.4)' : '1px solid rgba(56, 189, 248, 0.3)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                  }}
                >
                  {isAdmin ? <ShieldCheck size={12} /> : <User size={12} />}
                  <span>{isAdmin ? 'ADMINISTRATOR' : 'MEMBER'}</span>
                </span>
              </div>
              <h1 style={{ fontSize: '1.5rem', fontWeight: '800', color: '#ffffff', margin: 0 }}>
                User Profile Settings
              </h1>
              <p style={{ fontSize: '0.82rem', color: '#64748b', marginTop: '2px' }}>
                {user.email}
              </p>
            </div>

            {isAdmin && (
              <button
                onClick={() => navigate('/admin')}
                className="btn-gold"
                style={{ padding: '8px 16px', fontSize: '0.82rem' }}
              >
                Go to Admin Panel
              </button>
            )}
          </div>

          {/* Discord Authentication Status Card */}
          <div
            style={{
              padding: '16px',
              borderRadius: '12px',
              background: isDiscordAuthenticated ? 'rgba(88, 101, 242, 0.12)' : 'rgba(239, 68, 68, 0.1)',
              border: isDiscordAuthenticated ? '1px solid rgba(88, 101, 242, 0.35)' : '1px solid rgba(239, 68, 68, 0.3)',
              marginBottom: '20px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div
                  style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '10px',
                    background: '#5865F2',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#ffffff',
                  }}
                >
                  <DiscordIcon size={20} color="#ffffff" />
                </div>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span style={{ fontSize: '0.88rem', fontWeight: '700', color: '#ffffff' }}>
                      {isDiscordAuthenticated ? 'Discord Verified' : 'Discord Not Connected'}
                    </span>
                    {isDiscordAuthenticated ? (
                      <span style={{ fontSize: '0.68rem', fontWeight: '700', color: '#10b981', background: 'rgba(16, 185, 129, 0.2)', padding: '1px 6px', borderRadius: '4px' }}>
                        ACTIVE
                      </span>
                    ) : (
                      <span style={{ fontSize: '0.68rem', fontWeight: '700', color: '#f87171', background: 'rgba(239, 68, 68, 0.2)', padding: '1px 6px', borderRadius: '4px' }}>
                        REQUIRED
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: '0.76rem', color: '#94a3b8' }}>
                    {isDiscordAuthenticated
                      ? `Unlocked: Client Downloads & Community Comments (${user.discord_id || profile?.discord_id || 'Connected'})`
                      : 'You must link Discord to download clients and post comments.'}
                  </div>
                </div>
              </div>

              {!isDiscordAuthenticated ? (
                <button
                  type="button"
                  onClick={() => signInWithDiscord(returnTo)}
                  style={{
                    padding: '8px 14px',
                    borderRadius: '8px',
                    border: 'none',
                    background: '#5865F2',
                    color: '#ffffff',
                    fontSize: '0.80rem',
                    fontWeight: '700',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  <DiscordIcon size={14} color="#ffffff" />
                  <span>Connect Discord</span>
                </button>
              ) : (
                returnTo && (
                  <button
                    type="button"
                    onClick={() => navigate(returnTo)}
                    className="btn-gold"
                    style={{ padding: '6px 14px', fontSize: '0.78rem' }}
                  >
                    Continue to Download →
                  </button>
                )
              )}
            </div>
          </div>

          {/* Feedback Messages */}
          {profileMsg && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '10px 14px',
                borderRadius: '8px',
                background: 'rgba(16, 185, 129, 0.12)',
                border: '1px solid rgba(16, 185, 129, 0.35)',
                color: '#10b981',
                fontSize: '0.84rem',
                marginBottom: '18px',
              }}
            >
              <CheckCircle2 size={16} style={{ flexShrink: 0 }} />
              <span>{profileMsg}</span>
            </div>
          )}

          {profileError && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '10px 14px',
                borderRadius: '8px',
                background: 'rgba(239, 68, 68, 0.12)',
                border: '1px solid rgba(239, 68, 68, 0.35)',
                color: '#f87171',
                fontSize: '0.84rem',
                marginBottom: '18px',
              }}
            >
              <AlertCircle size={16} style={{ flexShrink: 0 }} />
              <span>{profileError}</span>
            </div>
          )}

          {/* PROFILE EDITOR FORM */}
          <form onSubmit={handleSaveProfile} style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
            
            {/* 1. Avatar (PFP) Editor */}
            <div>
              <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: '700', color: '#cbd5e1', marginBottom: '10px' }}>
                Profile Picture (PFP)
              </label>

              <div style={{ display: 'flex', alignItems: 'center', gap: '18px', marginBottom: '14px' }}>
                {/* Avatar Preview Circle */}
                <div
                  style={{
                    position: 'relative',
                    width: '74px',
                    height: '74px',
                    borderRadius: '50%',
                    overflow: 'hidden',
                    border: '2px solid #38bdf8',
                    boxShadow: '0 0 16px rgba(56, 189, 248, 0.3)',
                    flexShrink: 0,
                    background: '#090e1a',
                  }}
                >
                  <img
                    src={editAvatar}
                    alt={editName}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    onError={(e) => {
                      e.currentTarget.src = PRESET_AVATARS[1].url;
                    }}
                  />
                </div>

                <div style={{ flex: 1 }}>
                  {/* Upload PFP Button */}
                  <label
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '7px',
                      padding: '8px 16px',
                      borderRadius: '8px',
                      background: '#131e36',
                      border: '1px solid #1e2f4a',
                      color: '#ffffff',
                      fontSize: '0.82rem',
                      fontWeight: '600',
                      cursor: 'pointer',
                      marginBottom: '6px',
                    }}
                  >
                    <Camera size={14} style={{ color: '#38bdf8' }} />
                    <span>Upload PFP from Computer</span>
                    <input
                      type="file"
                      onChange={handlePfpFileChange}
                      accept="image/*"
                      style={{ display: 'none' }}
                    />
                  </label>
                  <div style={{ fontSize: '0.74rem', color: '#64748b' }}>
                    Upload any .PNG, .JPG image from your PC
                  </div>
                </div>
              </div>

              {/* Preset Avatars Selector */}
              <div>
                <span style={{ fontSize: '0.75rem', color: '#64748b', display: 'block', marginBottom: '6px' }}>
                  Or select preset avatar:
                </span>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  {PRESET_AVATARS.map((p) => (
                    <button
                      key={p.name}
                      type="button"
                      onClick={() => {
                        setEditAvatar(p.url);
                        setCustomAvatarUrl('');
                      }}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '4px 10px',
                        borderRadius: '6px',
                        background: editAvatar === p.url ? '#162442' : '#090e1a',
                        border: editAvatar === p.url ? '1px solid #38bdf8' : '1px solid #1a2744',
                        color: editAvatar === p.url ? '#38bdf8' : '#94a3b8',
                        fontSize: '0.76rem',
                        cursor: 'pointer',
                      }}
                    >
                      <img src={p.url} alt={p.name} style={{ width: '18px', height: '18px', borderRadius: '50%', objectFit: 'cover' }} />
                      <span>{p.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* 2. Display Name / Username Editor */}
            <div>
              <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: '700', color: '#cbd5e1', marginBottom: '6px' }}>
                Profile Name / Display Name
              </label>
              <div style={{ position: 'relative' }}>
                <User size={15} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} />
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  placeholder="e.g. Rookeh"
                  style={{
                    width: '100%',
                    padding: '10px 12px 10px 36px',
                    borderRadius: '8px',
                    background: '#090e1a',
                    border: '1px solid #1a2744',
                    color: '#ffffff',
                    fontSize: '0.90rem',
                    outline: 'none',
                  }}
                />
              </div>
              <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '6px' }}>
                This name and PFP will be shown as the author when you publish or post clients, source codes, or tools.
              </div>
            </div>

            {/* 3. Live Author Badge Preview */}
            <div
              style={{
                padding: '14px 18px',
                borderRadius: '10px',
                background: '#090e1a',
                border: '1px solid #162238',
              }}
            >
              <div style={{ fontSize: '0.74rem', color: '#64748b', marginBottom: '8px' }}>
                Live Author Badge Preview (How your posts look):
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '9px' }}>
                <img
                  src={editAvatar}
                  alt={editName}
                  style={{
                    width: '28px',
                    height: '28px',
                    borderRadius: '50%',
                    objectFit: 'cover',
                    border: '1px solid #1e2f4a',
                  }}
                  onError={(e) => {
                    e.currentTarget.src = PRESET_AVATARS[1].url;
                  }}
                />
                <span style={{ fontWeight: '600', color: '#ffffff', fontSize: '0.92rem' }}>
                  {editName || 'Rookeh'}
                </span>
                <span
                  style={{
                    fontSize: '0.70rem',
                    fontWeight: '600',
                    padding: '1px 7px',
                    borderRadius: '999px',
                    background: 'rgba(56, 189, 248, 0.1)',
                    color: '#38bdf8',
                    border: '1px solid rgba(56, 189, 248, 0.3)',
                  }}
                >
                  Reverse Engineer
                </span>
                <span
                  style={{
                    fontSize: '0.70rem',
                    fontWeight: '700',
                    padding: '1px 7px',
                    borderRadius: '999px',
                    background: 'rgba(16, 185, 129, 0.12)',
                    color: '#10b981',
                    border: '1px solid rgba(16, 185, 129, 0.35)',
                  }}
                >
                  CLEAN
                </span>
              </div>
            </div>

            {/* Save Button */}
            <button
              type="submit"
              disabled={savingProfile}
              className="btn-gold"
              style={{
                width: '100%',
                padding: '11px',
                fontSize: '0.90rem',
                gap: '8px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Save size={15} />
              <span>{savingProfile ? 'Saving Profile...' : 'Save Profile Changes'}</span>
            </button>
          </form>

          {/* Footer Actions */}
          <div
            style={{
              marginTop: '24px',
              paddingTop: '18px',
              borderTop: '1px solid rgba(255, 255, 255, 0.06)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <button
              onClick={() => navigate('/')}
              style={{
                background: 'none',
                border: 'none',
                color: '#94a3b8',
                fontSize: '0.84rem',
                cursor: 'pointer',
              }}
            >
              ← Return to Archive
            </button>

            <button
              onClick={() => {
                signOut();
                navigate('/');
              }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                background: 'none',
                border: 'none',
                color: '#ef4444',
                fontSize: '0.82rem',
                fontWeight: '600',
                cursor: 'pointer',
              }}
            >
              <LogOut size={13} />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ------------------------------------------------------------------
  // NOT LOGGED IN: SIGN IN & REGISTER TABS
  // ------------------------------------------------------------------
  return (
    <div style={{ minHeight: '85vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '30px 20px 60px 20px' }}>
      <div
        style={{
          maxWidth: '440px',
          width: '100%',
          background: '#0d1527',
          border: '1px solid #1a2744',
          borderRadius: '18px',
          padding: '32px 30px',
          boxShadow: '0 12px 40px rgba(0, 0, 0, 0.5)',
        }}
      >
        {/* Back Link */}
        <div style={{ marginBottom: '18px' }}>
          <Link
            to="/"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              color: '#94a3b8',
              fontSize: '0.82rem',
              textDecoration: 'none',
            }}
          >
            <ArrowLeft size={13} />
            <span>Back to Client Syndicate</span>
          </Link>
        </div>

        {/* Brand Header */}
        <div style={{ textAlign: 'center', marginBottom: '24px' }}>
          <img
            src="/logo.png"
            alt="Client Syndicate"
            style={{
              width: '52px',
              height: '52px',
              borderRadius: '14px',
              objectFit: 'cover',
              margin: '0 auto 12px auto',
              border: '1px solid rgba(56, 189, 248, 0.35)',
              boxShadow: '0 0 18px rgba(56, 189, 248, 0.25)',
            }}
          />
          <h1 style={{ fontSize: '1.45rem', fontWeight: '800', color: '#ffffff', letterSpacing: '-0.02em', marginBottom: '4px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
            <span>Client Syndicate</span>
            <span className="tree-animated">🎄</span>
          </h1>
          <p style={{ fontSize: '0.84rem', color: '#94a3b8' }}>
            <span className="bell-animated">🔔</span> {mode === 'login' ? 'Sign in with Discord or email' : 'Create a new Syndicate member account'}
          </p>
        </div>

        {/* Redirect Notice Banner (if redirected from download or comment gate) */}
        {redirectReason && (
          <div
            style={{
              padding: '12px 14px',
              borderRadius: '10px',
              background: 'rgba(88, 101, 242, 0.15)',
              border: '1px solid rgba(88, 101, 242, 0.4)',
              color: '#c7d2fe',
              fontSize: '0.84rem',
              lineHeight: '1.45',
              marginBottom: '20px',
              display: 'flex',
              alignItems: 'flex-start',
              gap: '10px',
            }}
          >
            <DiscordIcon size={18} color="#818cf8" />
            <div>
              <div style={{ fontWeight: '700', color: '#ffffff', marginBottom: '2px' }}>
                Discord Sign-in Required
              </div>
              <div>
                {redirectReason === 'download'
                  ? 'Please sign in with your Discord account to download this client.'
                  : 'Please sign in with your Discord account to participate in comments.'}
              </div>
            </div>
          </div>
        )}

        {/* Discord OAuth Primary Action */}
        <div style={{ marginBottom: '20px' }}>
          <button
            type="button"
            onClick={() => signInWithDiscord(returnTo)}
            style={{
              width: '100%',
              padding: '13px 18px',
              borderRadius: '10px',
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
              boxShadow: '0 4px 14px rgba(88, 101, 242, 0.4)',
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
            <span>Continue with Discord</span>
          </button>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              marginTop: '10px',
              fontSize: '0.78rem',
              color: '#94a3b8',
            }}
          >
            <ShieldCheck size={14} style={{ color: '#10b981' }} />
            <span>Verified Discord required to download & comment</span>
          </div>

          {/* Quick Demo Discord Login button for instant local verification */}
          <div style={{ textAlign: 'center', marginTop: '10px' }}>
            <button
              type="button"
              onClick={() => {
                signInWithDemoDiscord();
                if (returnTo) navigate(returnTo);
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
              (Dev / Sandbox: Quick 1-Click Discord Sign-in)
            </button>
          </div>
        </div>

        {/* Divider */}
        <div style={{ display: 'flex', alignItems: 'center', margin: '22px 0', gap: '12px' }}>
          <div style={{ flex: 1, height: '1px', background: '#1a2744' }} />
          <span style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            or with email
          </span>
          <div style={{ flex: 1, height: '1px', background: '#1a2744' }} />
        </div>

        {/* Tab Switcher (Sign In / Register) */}
        <div
          style={{
            display: 'flex',
            borderRadius: '10px',
            background: '#090e1a',
            border: '1px solid #1a2744',
            padding: '4px',
            marginBottom: '22px',
          }}
        >
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
              setSuccess('');
            }}
            style={{
              flex: 1,
              padding: '8px 12px',
              borderRadius: '7px',
              border: 'none',
              background: mode === 'login' ? '#162238' : 'transparent',
              color: mode === 'login' ? '#ffffff' : '#94a3b8',
              fontSize: '0.86rem',
              fontWeight: '600',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              transition: 'all 0.15s ease',
            }}
          >
            <LogIn size={14} />
            <span>Sign In</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError('');
              setSuccess('');
            }}
            style={{
              flex: 1,
              padding: '8px 12px',
              borderRadius: '7px',
              border: 'none',
              background: mode === 'register' ? '#162238' : 'transparent',
              color: mode === 'register' ? '#ffffff' : '#94a3b8',
              fontSize: '0.86rem',
              fontWeight: '600',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              transition: 'all 0.15s ease',
            }}
          >
            <UserPlus size={14} />
            <span>Register</span>
          </button>
        </div>

        {/* Feedback Messages */}
        {error && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 14px',
              borderRadius: '10px',
              background: 'rgba(239, 68, 68, 0.1)',
              border: '1px solid rgba(239, 68, 68, 0.3)',
              color: '#f87171',
              fontSize: '0.84rem',
              marginBottom: '16px',
            }}
          >
            <AlertCircle size={15} style={{ flexShrink: 0 }} />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 14px',
              borderRadius: '10px',
              background: 'rgba(16, 185, 129, 0.1)',
              border: '1px solid rgba(16, 185, 129, 0.3)',
              color: '#34d399',
              fontSize: '0.84rem',
              marginBottom: '16px',
            }}
          >
            <CheckCircle2 size={15} style={{ flexShrink: 0 }} />
            <span>{success}</span>
          </div>
        )}

        {/* Auth Form */}
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {mode === 'register' && (
            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: '600', color: '#94a3b8', marginBottom: '6px' }}>
                Display Name / Username
              </label>
              <div style={{ position: 'relative' }}>
                <User size={15} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="e.g. Rookeh"
                  style={{
                    width: '100%',
                    padding: '10px 12px 10px 36px',
                    borderRadius: '8px',
                    background: '#090e1a',
                    border: '1px solid #1a2744',
                    color: '#ffffff',
                    fontSize: '0.88rem',
                    outline: 'none',
                  }}
                />
              </div>
            </div>
          )}

          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: '600', color: '#94a3b8', marginBottom: '6px' }}>
              Email Address
            </label>
            <div style={{ position: 'relative' }}>
              <Mail size={15} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                style={{
                  width: '100%',
                  padding: '10px 12px 10px 36px',
                  borderRadius: '8px',
                  background: '#090e1a',
                  border: '1px solid #1a2744',
                  color: '#ffffff',
                  fontSize: '0.88rem',
                  outline: 'none',
                }}
              />
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: '600', color: '#94a3b8', marginBottom: '6px' }}>
              Password
            </label>
            <div style={{ position: 'relative' }}>
              <Lock size={15} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                style={{
                  width: '100%',
                  padding: '10px 38px 10px 36px',
                  borderRadius: '8px',
                  background: '#090e1a',
                  border: '1px solid #1a2744',
                  color: '#ffffff',
                  fontSize: '0.88rem',
                  outline: 'none',
                }}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                style={{
                  position: 'absolute',
                  right: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  color: '#64748b',
                  cursor: 'pointer',
                  padding: 0,
                  display: 'flex',
                  alignItems: 'center',
                }}
              >
                {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn-gold"
            style={{
              width: '100%',
              padding: '11px',
              fontSize: '0.92rem',
              fontWeight: '700',
              marginTop: '8px',
            }}
          >
            {loading ? 'Please wait...' : mode === 'login' ? 'Sign In to Syndicate' : 'Create Account'}
          </button>
        </form>
      </div>
    </div>
  );
}

import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Camera, CheckCircle2, LockKeyhole, LogOut, Mail, Save, ShieldCheck, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

function DiscordIcon({ size = 20, color = 'currentColor' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={color} aria-hidden="true">
      <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994.021-.041.001-.09-.041-.106a13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.061 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.893.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
    </svg>
  );
}

const DEFAULT_AVATAR = 'https://cdn.discordapp.com/embed/avatars/0.png';

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, profile, updateProfile, signOut, isAdmin, signIn, verifyAdmin2FA, signInWithDiscord } = useAuth();
  const [displayName, setDisplayName] = useState(profile?.username || '');
  const [avatarUrl, setAvatarUrl] = useState(profile?.avatar_url || DEFAULT_AVATAR);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [twoFactorCode, setTwoFactorCode] = useState('');
  const [challengeToken, setChallengeToken] = useState('');
  const [emailLoading, setEmailLoading] = useState(false);

  const params = new URLSearchParams(location.search);
  const returnTo = params.get('return') || localStorage.getItem('syndicate_discord_return_url');
  const oauthError = params.get('oauth_error');
  const safeReturnTo = returnTo && returnTo.startsWith('/') && !returnTo.startsWith('//') ? returnTo : '/dashboard';

  useEffect(() => {
    if (profile?.username) setDisplayName(profile.username);
    if (profile?.avatar_url) setAvatarUrl(profile.avatar_url);
  }, [profile]);

  const handleSave = async (event) => {
    event.preventDefault();
    setMessage('');
    setError('');
    if (!displayName.trim()) {
      setError('Display name cannot be empty.');
      return;
    }

    try {
      setSaving(true);
      await updateProfile({ username: displayName, avatar_url: avatarUrl });
      setMessage('Profile updated.');
    } catch (saveError) {
      setError(saveError.message || 'Could not update your profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleEmailSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setMessage('');
    if (!email.trim() || !password) {
      setError('Enter your email and password to continue.');
      return;
    }

    try {
      setEmailLoading(true);
      const data = await signIn(email, password);
      if (data?.require2FA && data.challengeToken) {
        setChallengeToken(data.challengeToken);
        setMessage('Primary credentials accepted. Enter your 6-digit administrator code.');
        return;
      }
      navigate(safeReturnTo, { replace: true });
    } catch (loginError) {
      setError(loginError.message || 'Email sign-in failed.');
    } finally {
      setEmailLoading(false);
    }
  };

  const handleTwoFactorSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setMessage('');
    if (!twoFactorCode.trim()) {
      setError('Enter the 6-digit administrator code.');
      return;
    }

    try {
      setEmailLoading(true);
      await verifyAdmin2FA(challengeToken, twoFactorCode);
      navigate(safeReturnTo, { replace: true });
    } catch (verificationError) {
      setError(verificationError.message || 'Administrator verification failed.');
    } finally {
      setEmailLoading(false);
    }
  };

  if (user) {
    return (
      <main className="auth-page">
        <section className="auth-card auth-card-wide">
          <Link className="auth-back-link" to="/">
            <ArrowLeft size={14} />
            Back to Client Syndicate
          </Link>

          <div className="account-heading">
            <img className="account-avatar" src={profile?.avatar_url || DEFAULT_AVATAR} alt="" />
            <div>
              <div className="eyebrow">Discord account</div>
              <h1>{profile?.username || user.user_metadata?.username || 'Member'}</h1>
              <div className="account-meta">
                <DiscordIcon size={14} color="#8b9cff" />
                {isAdmin ? 'Administrator access' : 'Connected with Discord'}
              </div>
            </div>
            {isAdmin && <span className="role-badge"><ShieldCheck size={13} /> Admin</span>}
          </div>

          {message && <div className="feedback feedback-success"><CheckCircle2 size={16} />{message}</div>}
          {error && <div className="feedback feedback-error"><AlertCircle size={16} />{error}</div>}

          <form className="profile-form" onSubmit={handleSave}>
            <label>
              <span>Display name</span>
              <div className="field-with-icon">
                <User size={15} />
                <input value={displayName} onChange={(event) => setDisplayName(event.target.value)} maxLength={32} />
              </div>
            </label>
            <label>
              <span>Avatar URL</span>
              <div className="field-with-icon">
                <Camera size={15} />
                <input value={avatarUrl} onChange={(event) => setAvatarUrl(event.target.value)} placeholder="https://..." />
              </div>
            </label>
            <button className="btn-gold auth-submit" type="submit" disabled={saving}>
              <Save size={15} />
              {saving ? 'Saving...' : 'Save profile'}
            </button>
          </form>

          <div className="auth-footer-actions">
            {returnTo && <button type="button" className="text-button" onClick={() => navigate(safeReturnTo)}>Continue</button>}
            <button type="button" className="text-button danger" onClick={() => { signOut(); navigate('/'); }}>
              <LogOut size={14} /> Sign out
            </button>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <Link className="auth-back-link" to="/">
          <ArrowLeft size={14} />
          Back to Client Syndicate
        </Link>

        <div className="auth-brand">
          <img src="/logo.png" alt="Client Syndicate" />
          <div className="eyebrow">Secure member access</div>
          <h1>Continue with Discord</h1>
          <p>Use your Discord account to access your profile and community features.</p>
        </div>

        {(oauthError || params.get('reason') === 'comment') && (
          <div className="feedback feedback-error">
            <AlertCircle size={16} />
            {oauthError ? 'Discord sign-in could not be completed. Please try again.' : 'Connect Discord to post comments.'}
          </div>
        )}

        <button className="discord-login-button" type="button" onClick={() => signInWithDiscord(safeReturnTo)}>
          <DiscordIcon size={21} color="#ffffff" />
          Continue with Discord
        </button>

        <div className="auth-divider"><span>or use email</span></div>

        {challengeToken ? (
          <form className="email-login-form" onSubmit={handleTwoFactorSubmit}>
            <label>
              <span>Administrator verification code</span>
              <div className="field-with-icon">
                <ShieldCheck size={15} />
                <input
                  value={twoFactorCode}
                  onChange={(event) => setTwoFactorCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  placeholder="6-digit code"
                  maxLength={6}
                  autoFocus
                />
              </div>
            </label>
            <button className="btn-gold auth-submit" type="submit" disabled={emailLoading}>
              <ShieldCheck size={15} />
              {emailLoading ? 'Verifying...' : 'Verify administrator access'}
            </button>
          </form>
        ) : (
          <form className="email-login-form" onSubmit={handleEmailSubmit}>
            <label>
              <span>Email address</span>
              <div className="field-with-icon">
                <Mail size={15} />
                <input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  autoComplete="email"
                  placeholder="you@example.com"
                />
              </div>
            </label>
            <label>
              <span>Password</span>
              <div className="field-with-icon">
                <LockKeyhole size={15} />
                <input
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete="current-password"
                  placeholder="Your password"
                />
              </div>
            </label>
            <button className="btn-gold auth-submit" type="submit" disabled={emailLoading}>
              <Mail size={15} />
              {emailLoading ? 'Signing in...' : 'Sign in with email'}
            </button>
          </form>
        )}

        <div className="auth-note">
          <ShieldCheck size={15} />
          Discord and email login are available.
        </div>
      </section>
    </main>
  );
}


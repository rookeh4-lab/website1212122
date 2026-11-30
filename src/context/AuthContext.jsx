import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabaseClient';

const AuthContext = createContext(null);

const AUTHORIZED_ADMIN_EMAIL = 'rookeh4@gmail.com';
const ADMIN_TOKEN_STORAGE_KEY = 'syndicate_admin_token';
const DEFAULT_AVATAR = 'https://ooxshxykdujgxcyezofo.supabase.co/storage/v1/object/public/client-images/rain-avatar.jpg';
const ADMIN_DISCORD_USERNAMES = new Set(['rabin.112']);

function isAdminDiscordIdentity(discordData = {}) {
  return [discordData.username, discordData.global_name, discordData.display_name]
    .filter(Boolean)
    .some((value) => ADMIN_DISCORD_USERNAMES.has(String(value).trim().toLowerCase()));
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Profile State (Display Name & PFP) - permanent, defaults to 'rain' + apolocheese cat
  const [profile, setProfile] = useState(() => {
    try {
      const saved = localStorage.getItem('syndicate_user_profile');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.username) return parsed;
      }
    } catch {}
    return {
      username: 'rain',
      avatar_url: DEFAULT_AVATAR,
    };
  });

  // Helper to construct avatar and set Discord user
  const applyDiscordUser = useCallback((discordData) => {
    const cleanId = String(discordData.id);
    const displayName = discordData.global_name || discordData.username || `User_${cleanId.slice(0, 5)}`;

    let avatarUrl = discordData.avatar_url;
    if (!avatarUrl && discordData.avatar) {
      const ext = discordData.avatar.startsWith('a_') ? 'gif' : 'png';
      avatarUrl = `https://cdn.discordapp.com/avatars/${cleanId}/${discordData.avatar}.${ext}?size=256`;
    } else if (!avatarUrl) {
      try {
        const discNum = Math.abs(Number(BigInt(cleanId || '0') % 5n));
        avatarUrl = `https://cdn.discordapp.com/embed/avatars/${discNum}.png`;
      } catch {
        avatarUrl = 'https://cdn.discordapp.com/embed/avatars/0.png';
      }
    }

    const discordUser = {
      id: `discord_${cleanId}`,
      discord_id: cleanId,
      email: discordData.email || `${cleanId}@discord.user`,
      role: discordData.role || (isAdminDiscordIdentity(discordData) ? 'admin' : 'user'),
      isAdmin: discordData.role === 'admin' || isAdminDiscordIdentity(discordData),
      is_discord: true,
      isDiscord: true,
      user_metadata: {
        discord_id: cleanId,
        username: displayName,
        display_name: displayName,
        avatar_url: avatarUrl,
        is_discord: true,
        role: discordData.role || (isAdminDiscordIdentity(discordData) ? 'admin' : 'user'),
      },
    };

    setUser(discordUser);
    const userProfile = {
      username: displayName,
      avatar_url: avatarUrl,
      discord_id: cleanId,
    };
    setProfile(userProfile);

    try {
      localStorage.setItem(
        'syndicate_discord_user',
        JSON.stringify({
          ...discordData,
          id: cleanId,
          username: displayName,
          avatar_url: avatarUrl,
        })
      );
      localStorage.setItem('syndicate_user_profile', JSON.stringify(userProfile));
    } catch {}

    return discordUser;
  }, []);

  // Sync profile when user changes
  const syncProfile = async (currentUser) => {
    if (!currentUser) return;

    const metaUsername = currentUser.user_metadata?.username || currentUser.user_metadata?.display_name;
    const metaAvatar = currentUser.user_metadata?.avatar_url;
    const metaDiscordId = currentUser.user_metadata?.discord_id;

    let dbProfile = null;
    if (currentUser.id && currentUser.id !== 'admin-master' && !String(currentUser.id).startsWith('discord_')) {
      try {
        const { data } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', currentUser.id)
          .maybeSingle();
        if (data) dbProfile = data;
      } catch (_e) {}
    }

    setProfile((prev) => {
      let savedLocal = null;
      try {
        const saved = localStorage.getItem('syndicate_user_profile');
        if (saved) savedLocal = JSON.parse(saved);
      } catch {}

      const cleanUsername =
        savedLocal?.username ||
        prev?.username ||
        dbProfile?.username ||
        metaUsername ||
        'rain';

      const cleanAvatar =
        savedLocal?.avatar_url ||
        prev?.avatar_url ||
        dbProfile?.avatar_url ||
        metaAvatar ||
        DEFAULT_AVATAR;

      const cleanDiscordId =
        savedLocal?.discord_id ||
        prev?.discord_id ||
        dbProfile?.discord_id ||
        metaDiscordId ||
        null;

      const updated = {
        username: cleanUsername,
        avatar_url: cleanAvatar,
        discord_id: cleanDiscordId,
      };

      try {
        localStorage.setItem('syndicate_user_profile', JSON.stringify(updated));
      } catch {}
      return updated;
    });
  };

  useEffect(() => {
    // Clear insecure legacy local tokens
    try {
      localStorage.removeItem('syndicate_admin_session_v3');
      localStorage.removeItem('admin_user');
      localStorage.removeItem('plutora_token');
      localStorage.removeItem('plutora_user');
      localStorage.removeItem('555_admin_token');
    } catch {}

    async function initSession() {
      try {
        // 1. Verify saved admin JWT session if present
        const savedAdminToken = localStorage.getItem(ADMIN_TOKEN_STORAGE_KEY);
        if (savedAdminToken) {
          try {
            const verifyRes = await fetch('/api/auth/verify', {
              method: 'POST',
              headers: { Authorization: `Bearer ${savedAdminToken}` },
            });
            if (verifyRes.ok) {
              const verifyData = await verifyRes.json();
              if (verifyData?.user && (verifyData.user.role === 'admin' || verifyData.user.email === AUTHORIZED_ADMIN_EMAIL)) {
                const adminUser = {
                  ...verifyData.user,
                  role: 'admin',
                  isAdmin: true,
                };
                setUser(adminUser);
                await syncProfile(adminUser);
                setLoading(false);
                return;
              }
            } else {
              localStorage.removeItem(ADMIN_TOKEN_STORAGE_KEY);
            }
          } catch (_err) {
            // Server offline or network issue, maintain local safe state
          }
        }

        // The Discord callback stores the authenticated session in an HttpOnly
        // cookie, so verify that cookie before falling back to cached client data.
        try {
          const verifyRes = await fetch('/api/auth/verify', {
            method: 'POST',
            credentials: 'include',
            headers: { 'Content-Type': 'application/json' },
          });
          if (verifyRes.ok) {
            const verifyData = await verifyRes.json();
            if (verifyData?.valid && verifyData.user) {
              const verifiedUser = verifyData.user;
              const discordId = verifiedUser.discordId || null;
              setUser({
                id: verifiedUser.id,
                email: verifiedUser.email || '',
                role: verifiedUser.role || 'user',
                isAdmin: verifiedUser.role === 'admin',
                discord_id: discordId,
                is_discord: Boolean(discordId),
                isDiscord: Boolean(discordId),
                user_metadata: {
                  discord_id: discordId,
                  username: verifiedUser.username,
                  display_name: verifiedUser.displayName || verifiedUser.username,
                  avatar_url: verifiedUser.avatarUrl || verifiedUser.avatar || DEFAULT_AVATAR,
                  is_discord: Boolean(discordId),
                  role: verifiedUser.role || 'user',
                },
              });
              setProfile({
                username: verifiedUser.username || 'member',
                avatar_url: verifiedUser.avatarUrl || verifiedUser.avatar || DEFAULT_AVATAR,
                discord_id: discordId,
                role: verifiedUser.role || 'user',
              });
              setLoading(false);
              return;
            }
          }
        } catch (_err) {
          // Continue with local and Supabase session recovery below.
        }

        // 3. Check if already saved Discord user in localStorage
        try {
          const savedDiscord = localStorage.getItem('syndicate_discord_user');
          if (savedDiscord) {
            const parsed = JSON.parse(savedDiscord);
            if (parsed?.id) {
              applyDiscordUser(parsed);
              setLoading(false);
              return;
            }
          }
        } catch {}

        // 4. Supabase Auth session check
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user) {
          setUser(session.user);
          await syncProfile(session.user);
        } else {
          setUser(null);
        }
      } catch (err) {
        console.error('Error initializing auth session:', err);
      } finally {
        setLoading(false);
      }
    }

    initSession();

    // Listen for Supabase auth state changes
    const { data: authListener } = supabase.auth.onAuthStateChange(async (_event, session) => {
      const savedAdminToken = localStorage.getItem(ADMIN_TOKEN_STORAGE_KEY);
      if (savedAdminToken && !session?.user) {
        return;
      }
      const savedDiscord = localStorage.getItem('syndicate_discord_user');
      if (savedDiscord && !session?.user) {
        return;
      }

      if (session?.user) {
        setUser(session.user);
        await syncProfile(session.user);
      } else if (!savedAdminToken) {
        setUser(null);
      }
      setLoading(false);
    });

    return () => {
      authListener?.subscription?.unsubscribe();
    };
  }, [applyDiscordUser]);

  // Update Profile Name & Avatar
  const updateProfile = async ({ username, avatar_url }) => {
    const cleanUsername = username?.trim() || profile.username || 'rain';
    const cleanAvatar = avatar_url?.trim() || profile.avatar_url || DEFAULT_AVATAR;

    const newProfile = {
      ...profile,
      username: cleanUsername,
      avatar_url: cleanAvatar,
    };

    setProfile(newProfile);
    try {
      localStorage.setItem('syndicate_user_profile', JSON.stringify(newProfile));
      const savedDiscord = localStorage.getItem('syndicate_discord_user');
      if (savedDiscord) {
        const dObj = JSON.parse(savedDiscord);
        dObj.username = cleanUsername;
        dObj.avatar_url = cleanAvatar;
        localStorage.setItem('syndicate_discord_user', JSON.stringify(dObj));
      }
    } catch {}

    setUser((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        user_metadata: {
          ...prev.user_metadata,
          username: cleanUsername,
          display_name: cleanUsername,
          avatar_url: cleanAvatar,
        },
      };
    });

    try {
      await supabase.auth.updateUser({
        data: {
          username: cleanUsername,
          display_name: cleanUsername,
          avatar_url: cleanAvatar,
        },
      });
    } catch (_e) {}

    if (user?.id && user.id !== 'admin-master' && !String(user.id).startsWith('discord_')) {
      try {
        await supabase.from('profiles').upsert({
          id: user.id,
          username: cleanUsername,
          avatar_url: cleanAvatar,
          updated_at: new Date().toISOString(),
        });
      } catch (_e) {}
    }

    return newProfile;
  };

  // Sign in with Discord OAuth2 via secure Authorization Code + PKCE flow
  const signInWithDiscord = (returnUrl = null) => {
    if (returnUrl) {
      try {
        localStorage.setItem('syndicate_discord_return_url', returnUrl);
      } catch {}
    }
    const origin = window.location.origin;
    const params = new URLSearchParams({ origin });
    if (returnUrl) params.set('return', returnUrl);
    window.location.href = `/api/auth/discord/start?${params.toString()}`;
  };

  // Quick Sign in with Discord Demo/Manual (for testing)
  const signInWithDemoDiscord = (customName = 'SyndicateMember') => {
    const fakeId = `15682987${Math.floor(100000000 + Math.random() * 900000000)}`;
    const demoProfile = {
      id: fakeId,
      username: customName,
      global_name: customName,
      avatar: null,
      avatar_url: 'https://cdn.discordapp.com/embed/avatars/0.png',
      email: `${customName.toLowerCase().replace(/\s+/g, '')}@discord.user`,
      verified: true,
    };
    return applyDiscordUser(demoProfile);
  };

  // Step 1: Admin Primary Login
  const signInAdmin = async (email, password) => {
    const res = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.message || data.error || 'Authentication failed');
    }

    return data; // Returns { success: true, require2FA: true, challengeToken, message }
  };

  // Step 2: Admin 2FA Verification
  const verifyAdmin2FA = async (challengeToken, code) => {
    const res = await fetch('/api/admin/verify-2fa', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ challengeToken, code }),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.message || data.error || '2FA Verification failed');
    }

    if (data.token) {
      try {
        localStorage.setItem(ADMIN_TOKEN_STORAGE_KEY, data.token);
      } catch {}

      const adminUser = {
        email: AUTHORIZED_ADMIN_EMAIL,
        id: 'admin-master',
        role: 'admin',
        isAdmin: true,
        user_metadata: {
          username: 'rain',
          display_name: 'Administrator',
          avatar_url: DEFAULT_AVATAR,
        },
      };

      setUser(adminUser);
      await syncProfile(adminUser);
    }

    return data;
  };

  // General user sign in
  const signIn = async (email, password) => {
    const cleanEmail = email.trim().toLowerCase();

    // Route admin credentials to hardened admin endpoint
    if (cleanEmail === AUTHORIZED_ADMIN_EMAIL) {
      return await signInAdmin(cleanEmail, password);
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });

    if (error) throw error;

    if (data?.user) {
      setUser(data.user);
      await syncProfile(data.user);
    }
    return data;
  };

  // Sign Up with email & password
  const signUp = async (email, password, username) => {
    const cleanEmail = email.trim().toLowerCase();
    const cleanUsername = username?.trim() || cleanEmail.split('@')[0];

    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password,
      options: {
        data: {
          username: cleanUsername,
          display_name: cleanUsername,
          avatar_url: DEFAULT_AVATAR,
        },
      },
    });

    if (error) throw error;

    if (data?.user) {
      setUser(data.user);
      await syncProfile(data.user);
    }
    return data;
  };

  // Sign Out
  const signOut = async () => {
    try {
      await supabase.auth.signOut();
    } catch (_e) {}
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch (_e) {}
    try {
      localStorage.removeItem(ADMIN_TOKEN_STORAGE_KEY);
      localStorage.removeItem('syndicate_discord_user');
      localStorage.removeItem('syndicate_discord_return_url');
    } catch {}
    setUser(null);
  };

  // Check if current authenticated user has admin privileges
  const isAdmin = Boolean(
    user && (
      user.role === 'admin' ||
      user.isAdmin ||
      user.email?.toLowerCase().trim() === AUTHORIZED_ADMIN_EMAIL
    )
  );

  // Check if current user is signed in with Discord
  const isDiscordAuthenticated = Boolean(
    user && (
      user.is_discord ||
      user.isDiscord ||
      user.discord_id ||
      user.user_metadata?.discord_id ||
      user.user_metadata?.is_discord ||
      profile?.discord_id
    )
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        isAdmin,
        isDiscordAuthenticated,
        applyDiscordUser,
        signInWithDiscord,
        signInWithDemoDiscord,
        signInAdmin,
        verifyAdmin2FA,
        updateProfile,
        signIn,
        signUp,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}


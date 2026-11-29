import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabaseClient';

const AuthContext = createContext(null);

const AUTHORIZED_ADMIN_EMAIL = 'rookeh4@gmail.com';
const ADMIN_PASSWORD = 'rabin1122';
const ADMIN_SESSION_KEY = 'syndicate_admin_session_v3';

const DEFAULT_AVATAR = 'https://ooxshxykdujgxcyezofo.supabase.co/storage/v1/object/public/client-images/rain-avatar.jpg';
const DISCORD_CLIENT_ID = import.meta.env.VITE_DISCORD_CLIENT_ID || '1568298729964970076';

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
      is_discord: true,
      isDiscord: true,
      user_metadata: {
        discord_id: cleanId,
        username: displayName,
        display_name: displayName,
        avatar_url: avatarUrl,
        is_discord: true,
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
      localStorage.setItem('syndicate_discord_user', JSON.stringify({
        ...discordData,
        id: cleanId,
        username: displayName,
        avatar_url: avatarUrl,
      }));
      localStorage.setItem('syndicate_user_profile', JSON.stringify(userProfile));
    } catch {}

    return discordUser;
  }, []);

  // Sync profile when user changes
  const syncProfile = async (currentUser) => {
    if (!currentUser) return;

    // Check user_metadata
    const metaUsername = currentUser.user_metadata?.username || currentUser.user_metadata?.display_name;
    const metaAvatar = currentUser.user_metadata?.avatar_url;
    const metaDiscordId = currentUser.user_metadata?.discord_id;

    // Check public.profiles
    let dbProfile = null;
    if (currentUser.id && currentUser.id !== 'admin-local' && !String(currentUser.id).startsWith('discord_')) {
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
    // Force logout everyone from legacy sessions
    try {
      localStorage.removeItem('admin_user');
      localStorage.removeItem('plutora_token');
      localStorage.removeItem('plutora_user');
      localStorage.removeItem('555_admin_token');
    } catch {}

    async function initSession() {
      try {
        // 1. Check if returning from Discord OAuth in hash (#access_token=... or ?access_token=...)
        let discordToken = null;
        if (typeof window !== 'undefined') {
          const hash = window.location.hash || '';
          if (hash.includes('access_token=')) {
            const hashParams = new URLSearchParams(hash.replace(/^#/, ''));
            discordToken = hashParams.get('access_token');
          }
          if (!discordToken && window.location.search.includes('access_token=')) {
            const searchParams = new URLSearchParams(window.location.search);
            discordToken = searchParams.get('access_token');
          }
        }

        if (discordToken) {
          try {
            const res = await fetch('https://discord.com/api/users/@me', {
              headers: { Authorization: `Bearer ${discordToken}` },
            });
            if (res.ok) {
              const dData = await res.json();
              applyDiscordUser(dData);

              // Clean up URL without reload
              if (window.history && window.history.replaceState) {
                const cleanUrl = window.location.pathname + window.location.search.replace(/[\?&]access_token=[^&]+/, '');
                window.history.replaceState({}, document.title, cleanUrl);
              }

              // Check if redirect return URL was set
              const returnUrl = localStorage.getItem('syndicate_discord_return_url');
              if (returnUrl) {
                localStorage.removeItem('syndicate_discord_return_url');
                if (window.location.pathname !== returnUrl) {
                  window.location.href = returnUrl;
                  return;
                }
              }
              setLoading(false);
              return;
            }
          } catch (err) {
            console.warn('[Discord OAuth] Fetch @me error:', err);
          }
        }

        // 2. Check if already saved Discord user in localStorage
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

        // 3. Supabase Auth session
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user && session.user.email?.toLowerCase().trim() === AUTHORIZED_ADMIN_EMAIL) {
          const currentToken = localStorage.getItem(ADMIN_SESSION_KEY);
          if (currentToken === 'rabin1122_authenticated') {
            setUser(session.user);
            await syncProfile(session.user);
          } else {
            setUser(null);
          }
        } else if (session?.user) {
          setUser(session.user);
          await syncProfile(session.user);
        } else {
          // Check if verified admin session exists with valid rabin1122 key
          const currentToken = localStorage.getItem(ADMIN_SESSION_KEY);
          if (currentToken === 'rabin1122_authenticated') {
            let saved = { username: 'rain', avatar_url: DEFAULT_AVATAR };
            try {
              const raw = localStorage.getItem('syndicate_user_profile');
              if (raw) saved = JSON.parse(raw);
            } catch {}

            const adminUser = {
              email: AUTHORIZED_ADMIN_EMAIL,
              id: 'admin-local',
              user_metadata: {
                username: saved.username || 'rain',
                avatar_url: saved.avatar_url || DEFAULT_AVATAR,
              }
            };
            setUser(adminUser);
            await syncProfile(adminUser);
          } else {
            setUser(null);
          }
        }
      } catch (err) {
        console.error('Error getting auth session:', err);
      } finally {
        setLoading(false);
      }
    }

    initSession();

    // Listen for Supabase auth state changes
    const { data: authListener } = supabase.auth.onAuthStateChange(async (_event, session) => {
      // If user is currently signed in via Discord, don't overwrite with null Supabase session
      const savedDiscord = localStorage.getItem('syndicate_discord_user');
      if (savedDiscord && !session?.user) {
        return;
      }

      if (session?.user && session.user.email?.toLowerCase().trim() === AUTHORIZED_ADMIN_EMAIL) {
        const currentToken = localStorage.getItem(ADMIN_SESSION_KEY);
        if (currentToken === 'rabin1122_authenticated') {
          setUser(session.user);
          await syncProfile(session.user);
        } else {
          setUser(null);
        }
      } else if (session?.user) {
        setUser(session.user);
        await syncProfile(session.user);
      } else {
        const currentToken = localStorage.getItem(ADMIN_SESSION_KEY);
        if (currentToken === 'rabin1122_authenticated') {
          let saved = { username: 'rain', avatar_url: DEFAULT_AVATAR };
          try {
            const raw = localStorage.getItem('syndicate_user_profile');
            if (raw) saved = JSON.parse(raw);
          } catch {}

          const adminUser = {
            email: AUTHORIZED_ADMIN_EMAIL,
            id: 'admin-local',
            user_metadata: {
              username: saved.username || 'rain',
              avatar_url: saved.avatar_url || DEFAULT_AVATAR,
            }
          };
          setUser(adminUser);
          await syncProfile(adminUser);
        } else {
          setUser(null);
        }
      }
      setLoading(false);
    });

    return () => {
      authListener?.subscription?.unsubscribe();
    };
  }, [applyDiscordUser]);

  // Update Profile Name & PFP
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

    if (user?.id && user.id !== 'admin-local' && !String(user.id).startsWith('discord_')) {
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

  // Sign in with Discord OAuth
  const signInWithDiscord = (returnUrl = null) => {
    if (returnUrl) {
      try {
        localStorage.setItem('syndicate_discord_return_url', returnUrl);
      } catch {}
    }
    const origin = window.location.origin;
    const redirectUri = `${origin}/login`;
    const discordUrl = `https://discord.com/api/oauth2/authorize?client_id=${DISCORD_CLIENT_ID}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=token&scope=identify%20email`;
    window.location.href = discordUrl;
  };

  // Quick Sign in with Discord Demo/Manual (for testing without waiting for Discord portal redirects)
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

  // Sign In with email & password
  const signIn = async (email, password) => {
    const cleanEmail = email.trim().toLowerCase();

    // Strict Admin verification
    if (cleanEmail === AUTHORIZED_ADMIN_EMAIL) {
      if (password !== ADMIN_PASSWORD) {
        throw new Error('Incorrect password. Access denied.');
      }
      let saved = { username: 'rain', avatar_url: DEFAULT_AVATAR };
      try {
        const raw = localStorage.getItem('syndicate_user_profile');
        if (raw) saved = JSON.parse(raw);
      } catch {}

      const adminUser = {
        email: AUTHORIZED_ADMIN_EMAIL,
        id: 'admin-local',
        user_metadata: {
          username: saved.username || 'rain',
          avatar_url: saved.avatar_url || DEFAULT_AVATAR,
        },
      };
      localStorage.setItem(ADMIN_SESSION_KEY, 'rabin1122_authenticated');
      localStorage.removeItem('admin_user');
      setUser(adminUser);
      await syncProfile(adminUser);
      return { user: adminUser };
    }

    // Normal user authentication via Supabase Auth
    const { data, error } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password: password,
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
      password: password,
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
      localStorage.removeItem(ADMIN_SESSION_KEY);
      localStorage.removeItem('admin_user');
      localStorage.removeItem('plutora_token');
      localStorage.removeItem('plutora_user');
      localStorage.removeItem('555_admin_token');
      localStorage.removeItem('syndicate_discord_user');
      localStorage.removeItem('syndicate_discord_return_url');
    } catch {}
    setUser(null);
  };

  // Strictly check if current logged in user is rookeh4@gmail.com
  const isAdmin = Boolean(user && user.email?.toLowerCase().trim() === AUTHORIZED_ADMIN_EMAIL);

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

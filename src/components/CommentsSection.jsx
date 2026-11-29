import React, { useState, useEffect, useMemo } from 'react';
import {
  MessageSquare,
  Send,
  Heart,
  Trash2,
  ShieldCheck,
  Lock,
  Sparkles,
  AlertCircle
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabaseClient';

function DiscordIcon({ size = 16, color = 'currentColor' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
      <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994.021-.041.001-.09-.041-.106a13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.061 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.893.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
    </svg>
  );
}

function timeAgo(dateString) {
  if (!dateString) return 'recently';
  const now = new Date();
  const past = new Date(dateString);
  const diffSec = Math.floor((now - past) / 1000);

  if (diffSec < 45) return 'just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  if (diffSec < 604800) return `${Math.floor(diffSec / 86400)}d ago`;
  return past.toLocaleDateString();
}

const DEFAULT_SEED_COMMENTS = [
  {
    id: 'seed-1',
    author_name: 'rain',
    author_avatar: 'https://ooxshxykdujgxcyezofo.supabase.co/storage/v1/object/public/client-images/rain-avatar.jpg',
    author_discord_id: '1568298729964970076',
    content: 'Client verified clean and tested on Fabric 1.21.11. Remember to bind GUI with Right Shift!',
    likes_count: 14,
    created_at: new Date(Date.now() - 3600000 * 18).toISOString(),
    is_pinned: true,
  },
  {
    id: 'seed-2',
    author_name: 'dexter_pvp',
    author_avatar: 'https://images.unsplash.com/photo-1566492031773-4f4e44671857?w=150',
    author_discord_id: '992837461829104829',
    content: 'Bypasses smoothly on latest update, killaura rotations are insane. Vouch!',
    likes_count: 8,
    created_at: new Date(Date.now() - 3600000 * 6).toISOString(),
    is_pinned: false,
  },
];

export default function CommentsSection({ resourceId, resourceTitle }) {
  const { user, profile, isDiscordAuthenticated, signInWithDiscord, isAdmin } = useAuth();

  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newComment, setNewComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [likedMap, setLikedMap] = useState(() => {
    try {
      const stored = localStorage.getItem('syndicate_liked_comments');
      return stored ? JSON.parse(stored) : {};
    } catch {
      return {};
    }
  });

  const storageKey = useMemo(() => `syndicate_comments_${resourceId || 'default'}`, [resourceId]);

  // Load comments (from Supabase with graceful localStorage fallback)
  useEffect(() => {
    let isMounted = true;
    async function fetchComments() {
      try {
        setLoading(true);
        setErrorMsg('');

        let dbComments = null;
        if (resourceId) {
          const { data, error } = await supabase
            .from('comments')
            .select('*')
            .eq('resource_id', String(resourceId))
            .order('created_at', { ascending: false });

          if (!error && Array.isArray(data) && data.length > 0) {
            dbComments = data;
          }
        }

        if (isMounted) {
          if (dbComments) {
            setComments(dbComments);
            try {
              localStorage.setItem(storageKey, JSON.stringify(dbComments));
            } catch {}
          } else {
            // Check localStorage
            const localSaved = localStorage.getItem(storageKey);
            if (localSaved) {
              try {
                const parsed = JSON.parse(localSaved);
                if (Array.isArray(parsed) && parsed.length > 0) {
                  setComments(parsed);
                  setLoading(false);
                  return;
                }
              } catch {}
            }
            // Seed comments if empty
            setComments(DEFAULT_SEED_COMMENTS);
            try {
              localStorage.setItem(storageKey, JSON.stringify(DEFAULT_SEED_COMMENTS));
            } catch {}
          }
        }
      } catch (err) {
        console.warn('Comments fetch error, using local cache:', err);
        const localSaved = localStorage.getItem(storageKey);
        if (localSaved && isMounted) {
          try {
            setComments(JSON.parse(localSaved));
          } catch {
            setComments(DEFAULT_SEED_COMMENTS);
          }
        } else if (isMounted) {
          setComments(DEFAULT_SEED_COMMENTS);
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    fetchComments();
    return () => {
      isMounted = false;
    };
  }, [resourceId, storageKey]);

  // Submit comment
  const handlePostComment = async (e) => {
    e.preventDefault();
    if (!isDiscordAuthenticated) {
      setErrorMsg('You must sign in with your Discord account before commenting.');
      return;
    }

    const trimmed = newComment.trim();
    if (!trimmed) return;
    if (trimmed.length < 2) {
      setErrorMsg('Comment must be at least 2 characters long.');
      return;
    }
    if (trimmed.length > 1000) {
      setErrorMsg('Comment cannot exceed 1000 characters.');
      return;
    }

    setSubmitting(true);
    setErrorMsg('');

    const authorDiscordId = user?.discord_id || profile?.discord_id || 'verified_discord';
    const authorName = profile?.username || user?.user_metadata?.username || user?.email?.split('@')[0] || 'Discord Member';
    const authorAvatar = profile?.avatar_url || user?.user_metadata?.avatar_url || 'https://cdn.discordapp.com/embed/avatars/0.png';

    const commentObj = {
      id: `cmt_${Date.now().toString(36)}_${Math.random().toString(36).substring(2, 7)}`,
      resource_id: String(resourceId || 'client'),
      author_id: user?.id || `usr_${Date.now()}`,
      author_name: authorName,
      author_avatar: authorAvatar,
      author_discord_id: authorDiscordId,
      content: trimmed,
      likes_count: 0,
      is_pinned: false,
      created_at: new Date().toISOString(),
    };

    // Optimistic UI update
    const updatedComments = [commentObj, ...comments];
    setComments(updatedComments);
    setNewComment('');

    try {
      localStorage.setItem(storageKey, JSON.stringify(updatedComments));
    } catch {}

    // Save to Supabase if available
    try {
      await supabase.from('comments').insert({
        resource_id: String(resourceId || 'client'),
        author_id: user?.id || `usr_${Date.now()}`,
        author_name: authorName,
        author_avatar: authorAvatar,
        author_discord_id: authorDiscordId,
        content: trimmed,
        likes_count: 0,
      });
    } catch (err) {
      console.warn('Supabase comment insert notice:', err.message);
    } finally {
      setSubmitting(false);
    }
  };

  // Like comment
  const handleLike = async (commentId) => {
    if (likedMap[commentId]) return;

    const nextLiked = { ...likedMap, [commentId]: true };
    setLikedMap(nextLiked);
    try {
      localStorage.setItem('syndicate_liked_comments', JSON.stringify(nextLiked));
    } catch {}

    setComments((prev) => {
      const next = prev.map((c) => (c.id === commentId ? { ...c, likes_count: (c.likes_count || 0) + 1 } : c));
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {}
      return next;
    });

    try {
      const c = comments.find((x) => x.id === commentId);
      if (c && !String(commentId).startsWith('seed-') && !String(commentId).startsWith('cmt_')) {
        await supabase
          .from('comments')
          .update({ likes_count: (c.likes_count || 0) + 1 })
          .eq('id', commentId);
      }
    } catch (_e) {}
  };

  // Delete comment
  const handleDelete = async (commentId) => {
    if (!window.confirm('Are you sure you want to delete this comment?')) return;

    setComments((prev) => {
      const next = prev.filter((c) => c.id !== commentId);
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {}
      return next;
    });

    try {
      if (!String(commentId).startsWith('seed-') && !String(commentId).startsWith('cmt_')) {
        await supabase.from('comments').delete().eq('id', commentId);
      }
    } catch (_e) {}
  };

  return (
    <div className="detail-card-glass" style={{ marginTop: '24px' }}>
      {/* Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '20px',
          borderBottom: '1px solid rgba(255, 255, 255, 0.06)',
          paddingBottom: '14px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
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
            <MessageSquare size={16} />
          </div>
          <div>
            <div style={{ fontSize: '1.1rem', fontWeight: '800', color: '#ffffff', letterSpacing: '-0.01em' }}>
              Community Discussion
            </div>
            <div style={{ fontSize: '0.78rem', color: '#94a3b8' }}>
              {comments.length} {comments.length === 1 ? 'comment' : 'comments'} on {resourceTitle || 'this client'}
            </div>
          </div>
        </div>

        {/* Discord Gate Status Pill */}
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '4px 10px',
            borderRadius: '999px',
            background: isDiscordAuthenticated ? 'rgba(88, 101, 242, 0.15)' : 'rgba(239, 68, 68, 0.1)',
            border: isDiscordAuthenticated ? '1px solid rgba(88, 101, 242, 0.35)' : '1px solid rgba(239, 68, 68, 0.3)',
            color: isDiscordAuthenticated ? '#c7d2fe' : '#fca5a5',
            fontSize: '0.75rem',
            fontWeight: '600',
          }}
        >
          <DiscordIcon size={13} color={isDiscordAuthenticated ? '#5865F2' : '#ef4444'} />
          <span>{isDiscordAuthenticated ? 'Discord Verified' : 'Sign-In Required to Comment'}</span>
        </div>
      </div>

      {/* Input / Post Area */}
      {isDiscordAuthenticated ? (
        <form onSubmit={handlePostComment} style={{ marginBottom: '28px' }}>
          <div
            style={{
              background: '#0a0f1d',
              border: '1px solid #1a2744',
              borderRadius: '14px',
              padding: '14px',
              boxShadow: 'inset 0 2px 6px rgba(0, 0, 0, 0.4)',
            }}
          >
            {/* Active User Preview */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
              <img
                src={profile?.avatar_url || 'https://cdn.discordapp.com/embed/avatars/0.png'}
                alt={profile?.username || 'User'}
                style={{
                  width: '24px',
                  height: '24px',
                  borderRadius: '50%',
                  objectFit: 'cover',
                  border: '1px solid #1e2f4a',
                }}
              />
              <span style={{ fontSize: '0.84rem', fontWeight: '700', color: '#ffffff' }}>
                {profile?.username || user?.user_metadata?.username || 'Discord Member'}
              </span>
              <span
                style={{
                  fontSize: '0.68rem',
                  fontWeight: '700',
                  color: '#5865F2',
                  background: 'rgba(88, 101, 242, 0.15)',
                  padding: '1px 6px',
                  borderRadius: '4px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '3px',
                }}
              >
                <DiscordIcon size={11} color="#5865F2" />
                Discord Verified
              </span>
            </div>

            <textarea
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder="Ask a question, report a bug, or share your config..."
              rows={3}
              style={{
                width: '100%',
                background: 'transparent',
                border: 'none',
                outline: 'none',
                color: '#ffffff',
                fontSize: '0.88rem',
                lineHeight: '1.5',
                resize: 'vertical',
                minHeight: '64px',
                fontFamily: 'inherit',
              }}
            />

            {errorMsg && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  color: '#f87171',
                  fontSize: '0.78rem',
                  marginTop: '6px',
                  marginBottom: '8px',
                }}
              >
                <AlertCircle size={13} />
                <span>{errorMsg}</span>
              </div>
            )}

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingTop: '10px',
                borderTop: '1px solid rgba(255, 255, 255, 0.05)',
                marginTop: '6px',
              }}
            >
              <span style={{ fontSize: '0.72rem', color: '#64748b' }}>
                {newComment.length} / 1000 characters
              </span>

              <button
                type="submit"
                disabled={submitting || !newComment.trim()}
                className="btn-gold"
                style={{
                  padding: '7px 16px',
                  fontSize: '0.82rem',
                  gap: '6px',
                  opacity: submitting || !newComment.trim() ? 0.5 : 1,
                  cursor: submitting || !newComment.trim() ? 'not-allowed' : 'pointer',
                }}
              >
                <Send size={13} />
                <span>{submitting ? 'Posting...' : 'Post Comment'}</span>
              </button>
            </div>
          </div>
        </form>
      ) : (
        /* Gated Sign-in Card */
        <div
          style={{
            padding: '22px 20px',
            borderRadius: '14px',
            background: 'linear-gradient(135deg, rgba(88, 101, 242, 0.1) 0%, rgba(13, 21, 39, 0.8) 100%)',
            border: '1px solid rgba(88, 101, 242, 0.3)',
            marginBottom: '28px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '16px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div
              style={{
                width: '42px',
                height: '42px',
                borderRadius: '12px',
                background: '#5865F2',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#ffffff',
                boxShadow: '0 4px 12px rgba(88, 101, 242, 0.35)',
              }}
            >
              <Lock size={20} />
            </div>
            <div>
              <div style={{ fontSize: '0.94rem', fontWeight: '700', color: '#ffffff', marginBottom: '3px' }}>
                Sign In with Discord to Comment
              </div>
              <div style={{ fontSize: '0.80rem', color: '#94a3b8', maxWidth: '420px' }}>
                Verify your Discord identity to join the Syndicate discussion, ask questions, and share client configs.
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => signInWithDiscord(window.location.pathname)}
            style={{
              padding: '10px 18px',
              borderRadius: '10px',
              border: 'none',
              background: '#5865F2',
              color: '#ffffff',
              fontSize: '0.86rem',
              fontWeight: '700',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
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
            <DiscordIcon size={16} color="#ffffff" />
            <span>Sign In with Discord</span>
          </button>
        </div>
      )}

      {/* Comments List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        {loading ? (
          <div style={{ textAlign: 'center', padding: '24px', color: '#64748b', fontSize: '0.86rem' }}>
            Loading comments...
          </div>
        ) : comments.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '32px 20px', color: '#64748b' }}>
            <MessageSquare size={28} style={{ margin: '0 auto 8px auto', opacity: 0.4 }} />
            <div style={{ fontSize: '0.90rem', color: '#94a3b8', fontWeight: '600' }}>
              No comments yet
            </div>
            <div style={{ fontSize: '0.80rem', marginTop: '4px' }}>
              Be the first verified Discord user to leave a comment!
            </div>
          </div>
        ) : (
          comments.map((comment) => {
            const isLiked = Boolean(likedMap[comment.id]);
            const canDelete =
              isAdmin ||
              (user && (user.id === comment.author_id || user.discord_id === comment.author_discord_id));

            return (
              <div
                key={comment.id}
                style={{
                  background: comment.is_pinned ? 'rgba(88, 101, 242, 0.05)' : '#0b1120',
                  border: comment.is_pinned ? '1px solid rgba(88, 101, 242, 0.3)' : '1px solid #162035',
                  borderRadius: '12px',
                  padding: '16px',
                  transition: 'border-color 0.15s ease',
                }}
              >
                {/* Author row */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <img
                      src={comment.author_avatar || 'https://cdn.discordapp.com/embed/avatars/0.png'}
                      alt={comment.author_name}
                      style={{
                        width: '28px',
                        height: '28px',
                        borderRadius: '50%',
                        objectFit: 'cover',
                        border: '1px solid #1e2f4a',
                      }}
                      onError={(e) => {
                        e.currentTarget.src = 'https://cdn.discordapp.com/embed/avatars/0.png';
                      }}
                    />

                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span style={{ fontSize: '0.88rem', fontWeight: '700', color: '#ffffff' }}>
                          {comment.author_name}
                        </span>

                        <span
                          style={{
                            fontSize: '0.66rem',
                            fontWeight: '700',
                            color: '#5865F2',
                            background: 'rgba(88, 101, 242, 0.12)',
                            padding: '1px 5px',
                            borderRadius: '4px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '3px',
                          }}
                        >
                          <DiscordIcon size={10} color="#5865F2" />
                          Discord
                        </span>

                        {comment.is_pinned && (
                          <span
                            style={{
                              fontSize: '0.66rem',
                              fontWeight: '700',
                              color: '#38bdf8',
                              background: 'rgba(56, 189, 248, 0.12)',
                              padding: '1px 6px',
                              borderRadius: '4px',
                            }}
                          >
                            PINNED
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: '0.72rem', color: '#64748b' }}>
                        {timeAgo(comment.created_at)}
                      </div>
                    </div>
                  </div>

                  {/* Actions: Delete if authorized */}
                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => handleDelete(comment.id)}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: '#64748b',
                        cursor: 'pointer',
                        padding: '4px',
                        display: 'flex',
                        alignItems: 'center',
                        transition: 'color 0.15s ease',
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.color = '#ef4444')}
                      onMouseLeave={(e) => (e.currentTarget.style.color = '#64748b')}
                      title="Delete comment"
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>

                {/* Content */}
                <div
                  style={{
                    fontSize: '0.88rem',
                    color: '#cbd5e1',
                    lineHeight: '1.55',
                    whiteSpace: 'pre-line',
                    wordBreak: 'break-word',
                    marginBottom: '12px',
                  }}
                >
                  {comment.content}
                </div>

                {/* Footer: Upvote / Like button */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <button
                    type="button"
                    onClick={() => handleLike(comment.id)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      padding: '4px 10px',
                      borderRadius: '999px',
                      background: isLiked ? 'rgba(239, 68, 68, 0.15)' : '#131e36',
                      border: isLiked ? '1px solid rgba(239, 68, 68, 0.35)' : '1px solid #1e2f4a',
                      color: isLiked ? '#f87171' : '#94a3b8',
                      fontSize: '0.76rem',
                      fontWeight: '600',
                      cursor: isLiked ? 'default' : 'pointer',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    <Heart size={12} fill={isLiked ? '#ef4444' : 'none'} color={isLiked ? '#ef4444' : '#94a3b8'} />
                    <span>{comment.likes_count || 0}</span>
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

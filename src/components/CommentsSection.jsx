import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  ChevronUp,
  ChevronDown,
  Smile,
  CornerDownRight,
  Trash2,
  Lock,
  X
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabaseClient';

function DiscordIcon({ size = 14, color = 'currentColor' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
      <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994.021-.041.001-.09-.041-.106a13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.061 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.893.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
    </svg>
  );
}

function formatCommentTime(dateString) {
  if (!dateString) return '5:59 AM';
  const d = new Date(dateString);
  if (isNaN(d.getTime())) return '5:59 AM';
  return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true });
}

const COMMON_EMOJIS = ['😊', '🔥', '💀', '👍', '👎', '❤️', '⚡', '😎', '😂', '🙄', '✨', '💜'];

const INITIAL_SCREENSHOT_COMMENTS = [
  {
    id: 'shot-1',
    author_name: 'kiba',
    author_avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100',
    author_level: 1,
    author_role: 'MEMBER',
    content: 'donut slop',
    score: 0,
    created_at: new Date(Date.now() - 3600000 * 2).toISOString(),
    replies: [],
  },
  {
    id: 'shot-2',
    author_name: 'Koala',
    author_avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100',
    author_level: 1,
    author_role: 'MEMBER',
    content: 'clickgui bind is K, not right shift',
    score: 0,
    created_at: new Date(Date.now() - 3600000 * 3).toISOString(),
    replies: [],
  },
  {
    id: 'shot-3',
    author_name: 'christmas zal',
    author_avatar: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=100',
    author_level: 1,
    author_role: 'MEMBER',
    content: 'bad',
    score: -1,
    created_at: new Date(Date.now() - 3600000 * 4).toISOString(),
    replies: [],
  },
  {
    id: 'shot-4',
    author_name: 'zSleeping',
    author_avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100',
    author_level: 1,
    author_role: 'MEMBER',
    content: 'click gui isnt working for me',
    score: 0,
    created_at: new Date(Date.now() - 3600000 * 5).toISOString(),
    replies: [
      {
        id: 'reply-seed-1',
        author_name: 'rain',
        author_avatar: 'https://ooxshxykdujgxcyezofo.supabase.co/storage/v1/object/public/client-images/rain-avatar.jpg',
        author_level: 1,
        author_role: 'ADMIN',
        content: '@zSleeping make sure you extract the jar to your .minecraft/mods folder and run Fabric 1.21.11!',
        score: 3,
        created_at: new Date(Date.now() - 3600000 * 4.5).toISOString(),
      }
    ],
  },
  {
    id: 'shot-5',
    author_name: 'Skiddy',
    author_avatar: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=100',
    author_level: 1,
    author_role: 'MEMBER',
    content: 'Mid',
    score: 0,
    created_at: new Date(Date.now() - 3600000 * 6).toISOString(),
    replies: [],
  },
  {
    id: 'shot-6',
    author_name: 'Ghost',
    author_avatar: 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=100',
    author_level: 1,
    author_role: 'MEMBER',
    content: 'Bad',
    score: 4,
    created_at: new Date(Date.now() - 3600000 * 7).toISOString(),
    replies: [],
  },
  {
    id: 'shot-7',
    author_name: 'Raidentypo',
    author_avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=100',
    author_level: 1,
    author_role: 'MEMBER',
    content: 'Good',
    score: -4,
    created_at: new Date(Date.now() - 3600000 * 8).toISOString(),
    replies: [],
  },
];

export default function CommentsSection({ resourceId, resourceTitle }) {
  const { user, profile, isDiscordAuthenticated, signInWithDiscord, isAdmin } = useAuth();

  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [commentText, setCommentText] = useState('');
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [replyingToId, setReplyingToId] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // User vote tracking: { [commentId]: 1 | -1 | 0 }
  const [userVotes, setUserVotes] = useState(() => {
    try {
      const saved = localStorage.getItem('syndicate_comment_votes');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const storageKey = useMemo(() => `syndicate_comments_v2_${resourceId || 'default'}`, [resourceId]);
  const textareaRef = useRef(null);

  // Load comments with persistence
  useEffect(() => {
    let active = true;
    async function load() {
      try {
        setLoading(true);

        // 1. Try local storage first
        const local = localStorage.getItem(storageKey);
        if (local) {
          try {
            const parsed = JSON.parse(local);
            if (Array.isArray(parsed) && parsed.length > 0) {
              if (active) {
                setComments(parsed);
                setLoading(false);
                return;
              }
            }
          } catch {}
        }

        // 2. Try Supabase
        if (resourceId) {
          try {
            const { data } = await supabase
              .from('comments')
              .select('*')
              .eq('resource_id', String(resourceId))
              .order('created_at', { ascending: false });

            if (data && data.length > 0 && active) {
              const mapped = data.map((d) => ({
                id: d.id,
                author_name: d.author_name,
                author_avatar: d.author_avatar,
                author_level: 1,
                author_role: d.author_role || 'MEMBER',
                content: d.content,
                score: d.likes_count || 0,
                created_at: d.created_at,
                replies: Array.isArray(d.replies) ? d.replies : [],
              }));
              setComments(mapped);
              localStorage.setItem(storageKey, JSON.stringify(mapped));
              setLoading(false);
              return;
            }
          } catch {}
        }

        // 3. Fallback to screenshot seed comments
        if (active) {
          setComments(INITIAL_SCREENSHOT_COMMENTS);
          try {
            localStorage.setItem(storageKey, JSON.stringify(INITIAL_SCREENSHOT_COMMENTS));
          } catch {}
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [resourceId, storageKey]);

  // Insert emoji
  const handleInsertEmoji = (emoji, isReply = false) => {
    if (isReply) {
      setReplyText((prev) => prev + emoji);
    } else {
      setCommentText((prev) => prev + emoji);
      if (textareaRef.current) textareaRef.current.focus();
    }
    setShowEmojiPicker(false);
  };

  // Post top-level comment
  const handlePostComment = async (e) => {
    if (e) e.preventDefault();

    if (!isDiscordAuthenticated) {
      signInWithDiscord(window.location.pathname);
      return;
    }

    const trimmed = commentText.trim();
    if (!trimmed) return;

    setSubmitting(true);
    const authorName = profile?.username || user?.user_metadata?.username || 'Member';
    const authorAvatar = profile?.avatar_url || 'https://cdn.discordapp.com/embed/avatars/0.png';

    const newComment = {
      id: `c_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      author_name: authorName,
      author_avatar: authorAvatar,
      author_discord_id: user?.discord_id || profile?.discord_id || null,
      author_level: 1,
      author_role: isAdmin ? 'ADMIN' : 'MEMBER',
      content: trimmed,
      score: 0,
      created_at: new Date().toISOString(),
      replies: [],
    };

    const nextComments = [newComment, ...comments];
    setComments(nextComments);
    setCommentText('');
    setShowEmojiPicker(false);

    try {
      localStorage.setItem(storageKey, JSON.stringify(nextComments));
    } catch {}

    // Save to Supabase if table exists
    try {
      await supabase.from('comments').insert({
        resource_id: String(resourceId || 'client'),
        author_id: user?.id || `usr_${Date.now()}`,
        author_name: authorName,
        author_avatar: authorAvatar,
        author_discord_id: user?.discord_id || null,
        content: trimmed,
        likes_count: 0,
      });
    } catch (_e) {}

    setSubmitting(false);
  };

  // Post reply to a comment
  const handlePostReply = async (parentCommentId, targetAuthor) => {
    if (!isDiscordAuthenticated) {
      signInWithDiscord(window.location.pathname);
      return;
    }

    const trimmed = replyText.trim();
    if (!trimmed) return;

    const authorName = profile?.username || user?.user_metadata?.username || 'Member';
    const authorAvatar = profile?.avatar_url || 'https://cdn.discordapp.com/embed/avatars/0.png';

    const newReply = {
      id: `r_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      author_name: authorName,
      author_avatar: authorAvatar,
      author_discord_id: user?.discord_id || profile?.discord_id || null,
      author_level: 1,
      author_role: isAdmin ? 'ADMIN' : 'MEMBER',
      content: trimmed.startsWith(`@${targetAuthor}`) ? trimmed : `@${targetAuthor} ${trimmed}`,
      score: 0,
      created_at: new Date().toISOString(),
    };

    const nextComments = comments.map((c) => {
      if (c.id === parentCommentId) {
        return {
          ...c,
          replies: [...(c.replies || []), newReply],
        };
      }
      return c;
    });

    setComments(nextComments);
    setReplyText('');
    setReplyingToId(null);

    try {
      localStorage.setItem(storageKey, JSON.stringify(nextComments));
    } catch {}
  };

  // Upvote / Downvote handler (applies to top comment or reply)
  const handleVote = (commentId, replyId, direction) => {
    const key = replyId ? `${commentId}_${replyId}` : commentId;
    const currentVote = userVotes[key] || 0;

    let delta = 0;
    let nextVote = 0;

    if (direction === 'up') {
      if (currentVote === 1) {
        // Toggle off
        delta = -1;
        nextVote = 0;
      } else if (currentVote === -1) {
        delta = 2;
        nextVote = 1;
      } else {
        delta = 1;
        nextVote = 1;
      }
    } else {
      if (currentVote === -1) {
        // Toggle off
        delta = 1;
        nextVote = 0;
      } else if (currentVote === 1) {
        delta = -2;
        nextVote = -1;
      } else {
        delta = -1;
        nextVote = -1;
      }
    }

    const nextVotes = { ...userVotes, [key]: nextVote };
    setUserVotes(nextVotes);
    try {
      localStorage.setItem('syndicate_comment_votes', JSON.stringify(nextVotes));
    } catch {}

    setComments((prev) => {
      const updated = prev.map((c) => {
        if (!replyId && c.id === commentId) {
          return { ...c, score: (c.score || 0) + delta };
        }
        if (replyId && c.id === commentId && Array.isArray(c.replies)) {
          return {
            ...c,
            replies: c.replies.map((r) =>
              r.id === replyId ? { ...r, score: (r.score || 0) + delta } : r
            ),
          };
        }
        return c;
      });
      try {
        localStorage.setItem(storageKey, JSON.stringify(updated));
      } catch {}
      return updated;
    });
  };

  // Delete comment / reply
  const handleDeleteComment = (commentId, replyId = null) => {
    if (!window.confirm('Delete this comment?')) return;

    setComments((prev) => {
      let updated;
      if (replyId) {
        updated = prev.map((c) => {
          if (c.id === commentId && Array.isArray(c.replies)) {
            return { ...c, replies: c.replies.filter((r) => r.id !== replyId) };
          }
          return c;
        });
      } else {
        updated = prev.filter((c) => c.id !== commentId);
      }
      try {
        localStorage.setItem(storageKey, JSON.stringify(updated));
      } catch {}
      return updated;
    });
  };

  return (
    <div
      style={{
        marginTop: '28px',
        padding: '0 4px',
        fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      }}
    >
      {/* -------------------------------------------------------------
          1. TOP INPUT AREA: Textarea + Post comment button
          ------------------------------------------------------------- */}
      <div style={{ marginBottom: '32px' }}>
        <div
          style={{
            position: 'relative',
            background: '#121927',
            border: '1px solid #1e293d',
            borderRadius: '10px',
            overflow: 'hidden',
            boxShadow: '0 2px 8px rgba(0, 0, 0, 0.25)',
          }}
        >
          <textarea
            ref={textareaRef}
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            placeholder="Write a comment"
            rows={3}
            style={{
              width: '100%',
              background: 'transparent',
              border: 'none',
              outline: 'none',
              padding: '16px 48px 16px 18px',
              color: '#cbd5e1',
              fontSize: '0.90rem',
              lineHeight: '1.5',
              fontFamily: 'monospace, Consolas, Courier New, sans-serif',
              resize: 'none',
              minHeight: '82px',
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                handlePostComment();
              }
            }}
          />

          {/* Emoji Smiley Button at bottom-right of textarea */}
          <button
            type="button"
            onClick={() => setShowEmojiPicker(!showEmojiPicker)}
            style={{
              position: 'absolute',
              right: '12px',
              bottom: '12px',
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
            title="Add Emoji"
            onMouseEnter={(e) => (e.currentTarget.style.color = '#cbd5e1')}
            onMouseLeave={(e) => (e.currentTarget.style.color = '#64748b')}
          >
            <Smile size={18} />
          </button>

          {/* Quick Emoji Dropdown */}
          {showEmojiPicker && (
            <div
              style={{
                position: 'absolute',
                right: '10px',
                bottom: '44px',
                background: '#0a0f1d',
                border: '1px solid #1e293d',
                borderRadius: '8px',
                padding: '6px 8px',
                display: 'flex',
                gap: '6px',
                boxShadow: '0 8px 24px rgba(0, 0, 0, 0.6)',
                zIndex: 10,
              }}
            >
              {COMMON_EMOJIS.map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => handleInsertEmoji(em)}
                  style={{
                    background: 'none',
                    border: 'none',
                    fontSize: '16px',
                    cursor: 'pointer',
                    padding: '2px',
                  }}
                >
                  {em}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Post comment button row */}
        <div style={{ marginTop: '12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <button
            type="button"
            onClick={handlePostComment}
            disabled={submitting || !commentText.trim()}
            style={{
              padding: '9px 24px',
              borderRadius: '8px',
              border: 'none',
              background: commentText.trim() ? '#475a7c' : '#2b3648',
              color: commentText.trim() ? '#ffffff' : '#64748b',
              fontSize: '0.86rem',
              fontWeight: '700',
              cursor: commentText.trim() ? 'pointer' : 'not-allowed',
              transition: 'all 0.15s ease',
              boxShadow: commentText.trim() ? '0 2px 8px rgba(0, 0, 0, 0.3)' : 'none',
            }}
            onMouseEnter={(e) => {
              if (commentText.trim()) e.currentTarget.style.background = '#556b92';
            }}
            onMouseLeave={(e) => {
              if (commentText.trim()) e.currentTarget.style.background = '#475a7c';
            }}
          >
            Post comment
          </button>

          {/* Discord Verification Indicator */}
          {!isDiscordAuthenticated && (
            <div
              onClick={() => signInWithDiscord(window.location.pathname)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '0.76rem',
                color: '#818cf8',
                cursor: 'pointer',
                background: 'rgba(88, 101, 242, 0.1)',
                border: '1px solid rgba(88, 101, 242, 0.25)',
                padding: '4px 10px',
                borderRadius: '6px',
              }}
            >
              <DiscordIcon size={12} color="#5865F2" />
              <span>Sign in with Discord to unlock commenting</span>
            </div>
          )}
        </div>
      </div>

      {/* -------------------------------------------------------------
          2. COMMENTS LIST (Exact Visual Matching to Screenshot)
          ------------------------------------------------------------- */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
        {comments.map((comment) => {
          const voteKey = comment.id;
          const userVote = userVotes[voteKey] || 0;
          const isReplying = replyingToId === comment.id;
          const score = comment.score || 0;

          // Color calculation: green if > 0, red if < 0, gray if 0
          const scoreColor = score > 0 ? '#22c55e' : score < 0 ? '#ef4444' : '#94a3b8';

          return (
            <div key={comment.id} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                {/* Round Avatar */}
                <img
                  src={comment.author_avatar || 'https://cdn.discordapp.com/embed/avatars/0.png'}
                  alt={comment.author_name}
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '50%',
                    objectFit: 'cover',
                    flexShrink: 0,
                    backgroundColor: '#162238',
                  }}
                  onError={(e) => {
                    e.currentTarget.src = 'https://cdn.discordapp.com/embed/avatars/0.png';
                  }}
                />

                {/* Main Content Column */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  {/* Top Metadata Row: username | (1) | [MEMBER] | 5:59 AM */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '7px', flexWrap: 'wrap', lineHeight: 1.2 }}>
                    <span style={{ fontSize: '0.86rem', fontWeight: '700', color: '#e2e8f0' }}>
                      {comment.author_name}
                    </span>

                    {/* Level Pill Badge (1) */}
                    <span
                      style={{
                        fontSize: '0.66rem',
                        fontWeight: '700',
                        color: '#cbd5e1',
                        background: '#1a2335',
                        border: '1px solid #23314a',
                        padding: '1px 6px',
                        borderRadius: '999px',
                        lineHeight: '1.2',
                      }}
                    >
                      {comment.author_level || 1}
                    </span>

                    {/* Role Pill Badge (MEMBER / ADMIN) */}
                    <span
                      style={{
                        fontSize: '0.64rem',
                        fontWeight: '700',
                        color: comment.author_role === 'ADMIN' ? '#38bdf8' : '#7c8ba1',
                        background: comment.author_role === 'ADMIN' ? 'rgba(56, 189, 248, 0.15)' : '#162238',
                        border: comment.author_role === 'ADMIN' ? '1px solid rgba(56, 189, 248, 0.3)' : '1px solid #1f2e48',
                        padding: '1px 7px',
                        borderRadius: '6px',
                        textTransform: 'uppercase',
                        letterSpacing: '0.04em',
                      }}
                    >
                      {comment.author_role || 'MEMBER'}
                    </span>

                    {/* Timestamp */}
                    <span style={{ fontSize: '0.74rem', color: '#64748b' }}>
                      {formatCommentTime(comment.created_at)}
                    </span>

                    {/* Delete button for author/admin */}
                    {(isAdmin || (user && user.user_metadata?.username === comment.author_name)) && (
                      <button
                        type="button"
                        onClick={() => handleDeleteComment(comment.id)}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: '#475569',
                          cursor: 'pointer',
                          padding: 0,
                          marginLeft: 'auto',
                        }}
                        title="Delete"
                        onMouseEnter={(e) => (e.currentTarget.style.color = '#ef4444')}
                        onMouseLeave={(e) => (e.currentTarget.style.color = '#475569')}
                      >
                        <Trash2 size={12} />
                      </button>
                    )}
                  </div>

                  {/* Comment Text Message */}
                  <div
                    style={{
                      fontSize: '0.90rem',
                      color: '#ffffff',
                      fontWeight: '500',
                      marginTop: '4px',
                      marginBottom: '6px',
                      wordBreak: 'break-word',
                      lineHeight: '1.45',
                    }}
                  >
                    {comment.content}
                  </div>

                  {/* Action Row: ^ score v Reply */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.78rem' }}>
                    {/* Upvote caret */}
                    <button
                      type="button"
                      onClick={() => handleVote(comment.id, null, 'up')}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: userVote === 1 ? '#22c55e' : '#64748b',
                        cursor: 'pointer',
                        padding: '1px 3px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '0.80rem',
                        transition: 'color 0.15s ease',
                      }}
                      title="Upvote"
                      onMouseEnter={(e) => (e.currentTarget.style.color = '#22c55e')}
                      onMouseLeave={(e) => (e.currentTarget.style.color = userVote === 1 ? '#22c55e' : '#64748b')}
                    >
                      <ChevronUp size={14} />
                    </button>

                    {/* Score */}
                    <span style={{ fontWeight: '700', fontSize: '0.80rem', color: scoreColor, minWidth: '12px', textAlign: 'center' }}>
                      {score}
                    </span>

                    {/* Downvote caret */}
                    <button
                      type="button"
                      onClick={() => handleVote(comment.id, null, 'down')}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: userVote === -1 ? '#ef4444' : '#64748b',
                        cursor: 'pointer',
                        padding: '1px 3px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '0.80rem',
                        transition: 'color 0.15s ease',
                      }}
                      title="Downvote"
                      onMouseEnter={(e) => (e.currentTarget.style.color = '#ef4444')}
                      onMouseLeave={(e) => (e.currentTarget.style.color = userVote === -1 ? '#ef4444' : '#64748b')}
                    >
                      <ChevronDown size={14} />
                    </button>

                    {/* Reply button */}
                    <button
                      type="button"
                      onClick={() => {
                        if (!isDiscordAuthenticated) {
                          signInWithDiscord(window.location.pathname);
                          return;
                        }
                        setReplyingToId(isReplying ? null : comment.id);
                        setReplyText(`@${comment.author_name} `);
                      }}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: isReplying ? '#38bdf8' : '#7c8ba1',
                        fontSize: '0.78rem',
                        fontWeight: '600',
                        cursor: 'pointer',
                        padding: '1px 6px',
                        marginLeft: '4px',
                        transition: 'color 0.15s ease',
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.color = '#ffffff')}
                      onMouseLeave={(e) => (e.currentTarget.style.color = isReplying ? '#38bdf8' : '#7c8ba1')}
                    >
                      Reply
                    </button>
                  </div>

                  {/* ---------------------------------------------------------
                      INLINE REPLY BOX
                      --------------------------------------------------------- */}
                  {isReplying && (
                    <div
                      style={{
                        marginTop: '10px',
                        marginBottom: '8px',
                        padding: '10px 14px',
                        background: '#121927',
                        border: '1px solid #1f2e48',
                        borderRadius: '8px',
                        animation: 'fadeIn 0.15s ease-out',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px', fontSize: '0.76rem', color: '#94a3b8' }}>
                        <CornerDownRight size={13} style={{ color: '#38bdf8' }} />
                        <span>Replying to <strong style={{ color: '#ffffff' }}>@{comment.author_name}</strong></span>
                      </div>

                      <div style={{ position: 'relative' }}>
                        <textarea
                          value={replyText}
                          onChange={(e) => setReplyText(e.target.value)}
                          placeholder="Write a reply..."
                          rows={2}
                          autoFocus
                          style={{
                            width: '100%',
                            background: '#0d131f',
                            border: '1px solid #1a273e',
                            borderRadius: '6px',
                            padding: '8px 12px',
                            color: '#cbd5e1',
                            fontSize: '0.84rem',
                            outline: 'none',
                            resize: 'none',
                            fontFamily: 'inherit',
                          }}
                        />
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '8px', marginTop: '8px' }}>
                        <button
                          type="button"
                          onClick={() => {
                            setReplyingToId(null);
                            setReplyText('');
                          }}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: '#64748b',
                            fontSize: '0.78rem',
                            cursor: 'pointer',
                            padding: '4px 10px',
                          }}
                        >
                          Cancel
                        </button>

                        <button
                          type="button"
                          onClick={() => handlePostReply(comment.id, comment.author_name)}
                          disabled={!replyText.trim()}
                          style={{
                            padding: '5px 14px',
                            borderRadius: '6px',
                            border: 'none',
                            background: replyText.trim() ? '#475a7c' : '#232d3d',
                            color: replyText.trim() ? '#ffffff' : '#64748b',
                            fontSize: '0.78rem',
                            fontWeight: '700',
                            cursor: replyText.trim() ? 'pointer' : 'not-allowed',
                          }}
                        >
                          Reply
                        </button>
                      </div>
                    </div>
                  )}

                  {/* ---------------------------------------------------------
                      NESTED REPLIES LIST
                      --------------------------------------------------------- */}
                  {Array.isArray(comment.replies) && comment.replies.length > 0 && (
                    <div
                      style={{
                        marginTop: '12px',
                        paddingLeft: '14px',
                        borderLeft: '2px solid #1e293b',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '14px',
                      }}
                    >
                      {comment.replies.map((reply) => {
                        const replyVoteKey = `${comment.id}_${reply.id}`;
                        const rVote = userVotes[replyVoteKey] || 0;
                        const rScore = reply.score || 0;
                        const rScoreColor = rScore > 0 ? '#22c55e' : rScore < 0 ? '#ef4444' : '#94a3b8';

                        return (
                          <div key={reply.id} style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                            <img
                              src={reply.author_avatar || 'https://cdn.discordapp.com/embed/avatars/0.png'}
                              alt={reply.author_name}
                              style={{
                                width: '26px',
                                height: '26px',
                                borderRadius: '50%',
                                objectFit: 'cover',
                                flexShrink: 0,
                                backgroundColor: '#162238',
                              }}
                              onError={(e) => {
                                e.currentTarget.src = 'https://cdn.discordapp.com/embed/avatars/0.png';
                              }}
                            />

                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', lineHeight: 1.2 }}>
                                <span style={{ fontSize: '0.82rem', fontWeight: '700', color: '#e2e8f0' }}>
                                  {reply.author_name}
                                </span>

                                <span
                                  style={{
                                    fontSize: '0.62rem',
                                    fontWeight: '700',
                                    color: '#cbd5e1',
                                    background: '#1a2335',
                                    border: '1px solid #23314a',
                                    padding: '1px 5px',
                                    borderRadius: '999px',
                                  }}
                                >
                                  {reply.author_level || 1}
                                </span>

                                <span
                                  style={{
                                    fontSize: '0.62rem',
                                    fontWeight: '700',
                                    color: reply.author_role === 'ADMIN' ? '#38bdf8' : '#7c8ba1',
                                    background: reply.author_role === 'ADMIN' ? 'rgba(56, 189, 248, 0.15)' : '#162238',
                                    border: reply.author_role === 'ADMIN' ? '1px solid rgba(56, 189, 248, 0.3)' : '1px solid #1f2e48',
                                    padding: '1px 6px',
                                    borderRadius: '6px',
                                    textTransform: 'uppercase',
                                  }}
                                >
                                  {reply.author_role || 'MEMBER'}
                                </span>

                                <span style={{ fontSize: '0.70rem', color: '#64748b' }}>
                                  {formatCommentTime(reply.created_at)}
                                </span>

                                {(isAdmin || (user && user.user_metadata?.username === reply.author_name)) && (
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteComment(comment.id, reply.id)}
                                    style={{
                                      background: 'none',
                                      border: 'none',
                                      color: '#475569',
                                      cursor: 'pointer',
                                      padding: 0,
                                      marginLeft: 'auto',
                                    }}
                                    title="Delete"
                                    onMouseEnter={(e) => (e.currentTarget.style.color = '#ef4444')}
                                    onMouseLeave={(e) => (e.currentTarget.style.color = '#475569')}
                                  >
                                    <Trash2 size={11} />
                                  </button>
                                )}
                              </div>

                              <div
                                style={{
                                  fontSize: '0.86rem',
                                  color: '#ffffff',
                                  fontWeight: '500',
                                  marginTop: '3px',
                                  marginBottom: '5px',
                                  wordBreak: 'break-word',
                                  lineHeight: '1.4',
                                }}
                              >
                                {reply.content}
                              </div>

                              {/* Upvote & Downvote on reply */}
                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.74rem' }}>
                                <button
                                  type="button"
                                  onClick={() => handleVote(comment.id, reply.id, 'up')}
                                  style={{
                                    background: 'none',
                                    border: 'none',
                                    color: rVote === 1 ? '#22c55e' : '#64748b',
                                    cursor: 'pointer',
                                    padding: '1px 3px',
                                    display: 'flex',
                                    alignItems: 'center',
                                  }}
                                >
                                  <ChevronUp size={13} />
                                </button>

                                <span style={{ fontWeight: '700', fontSize: '0.76rem', color: rScoreColor }}>
                                  {rScore}
                                </span>

                                <button
                                  type="button"
                                  onClick={() => handleVote(comment.id, reply.id, 'down')}
                                  style={{
                                    background: 'none',
                                    border: 'none',
                                    color: rVote === -1 ? '#ef4444' : '#64748b',
                                    cursor: 'pointer',
                                    padding: '1px 3px',
                                    display: 'flex',
                                    alignItems: 'center',
                                  }}
                                >
                                  <ChevronDown size={13} />
                                </button>

                                <button
                                  type="button"
                                  onClick={() => {
                                    if (!isDiscordAuthenticated) {
                                      signInWithDiscord(window.location.pathname);
                                      return;
                                    }
                                    setReplyingToId(comment.id);
                                    setReplyText(`@${reply.author_name} `);
                                  }}
                                  style={{
                                    background: 'none',
                                    border: 'none',
                                    color: '#7c8ba1',
                                    fontSize: '0.74rem',
                                    fontWeight: '600',
                                    cursor: 'pointer',
                                    padding: '1px 5px',
                                  }}
                                  onMouseEnter={(e) => (e.currentTarget.style.color = '#ffffff')}
                                  onMouseLeave={(e) => (e.currentTarget.style.color = '#7c8ba1')}
                                >
                                  Reply
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

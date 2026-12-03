import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Heart,
  Lock,
  Plus,
  Search,
} from 'lucide-react';
import { useWorkSphereStore } from '../store/useWorkSphereStore';
import { HERO_LANDING_IMAGE } from './creativePostsSeed';
import { LAVENDER_PALETTE, type CreativePost, type CreativePostCategory } from '../types/domain';
import { Modal } from '../components/Modal';
import { formatShortDate } from '../utils/dates';

const POST_CATEGORIES: ('All' | CreativePostCategory)[] = [
  'All',
  'Design Systems',
  'Deep Focus',
  'Visual Planning',
  'Habit Craft',
  'Knowledge',
];

const COVER_OPTIONS = [
  { label: 'Prism Studio', url: '/src/assets/images/landing_hero_creative_1795754000289.jpg' },
  { label: 'Color Notebooks', url: '/src/assets/images/post_creative_systems_1795753998395.jpg' },
  { label: 'Golden Focus Desk', url: '/src/assets/images/post_deep_focus_ritual_1795753999172.jpg' },
  { label: 'Modular Blocks', url: '/src/assets/images/post_visual_kanban_1795753999002.jpg' },
  { label: 'Botanical Studio', url: '/src/assets/images/post_habit_garden_1795753999757.jpg' },
];

function ResilientPostImage({
  src,
  alt,
  accentColor,
  className,
}: {
  src: string;
  alt: string;
  accentColor: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex items-center justify-center ${className ?? ''}`}
        style={{
          background: `linear-gradient(135deg, ${accentColor} 0%, #EC4899 55%, #F97316 100%)`,
        }}
      >
        <BookOpen className="h-10 w-10 text-white/85" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export function LandingPage() {
  const currentUser = useWorkSphereStore((s) => s.currentUser);
  const creativePosts = useWorkSphereStore((s) => s.creativePosts);
  const activePostId = useWorkSphereStore((s) => s.activePostId);
  const publishPostModalOpen = useWorkSphereStore((s) => s.publishPostModalOpen);

  const requestEnterWorkspace = useWorkSphereStore((s) => s.requestEnterWorkspace);
  const requestOpenPost = useWorkSphereStore((s) => s.requestOpenPost);
  const requestPublishPost = useWorkSphereStore((s) => s.requestPublishPost);
  const setActivePostId = useWorkSphereStore((s) => s.setActivePostId);
  const setPublishPostModalOpen = useWorkSphereStore((s) => s.setPublishPostModalOpen);
  const addCreativePost = useWorkSphereStore((s) => s.addCreativePost);
  const toggleLikeCreativePost = useWorkSphereStore((s) => s.toggleLikeCreativePost);
  const signOutAccount = useWorkSphereStore((s) => s.signOutAccount);

  const [selectedCategory, setSelectedCategory] = useState<'All' | CreativePostCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Publish form state
  const [title, setTitle] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [body, setBody] = useState('');
  const [category, setCategory] = useState<CreativePostCategory>('Design Systems');
  const [accentColor, setAccentColor] = useState<string>(LAVENDER_PALETTE[0].hex);
  const [coverImage, setCoverImage] = useState<string>(COVER_OPTIONS[0].url);

  const filteredPosts = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return creativePosts
      .filter((p) => (selectedCategory === 'All' ? true : p.category === selectedCategory))
      .filter(
        (p) =>
          !q ||
          p.title.toLowerCase().includes(q) ||
          p.excerpt.toLowerCase().includes(q) ||
          p.authorName.toLowerCase().includes(q)
      );
  }, [creativePosts, selectedCategory, searchQuery]);

  const activePost: CreativePost | null = useMemo(
    () => creativePosts.find((p) => p.id === activePostId) ?? null,
    [creativePosts, activePostId]
  );

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    await addCreativePost({
      title,
      excerpt,
      body,
      category,
      accentColor,
      coverImage,
    });
    setTitle('');
    setExcerpt('');
    setBody('');
  };

  return (
    <div className="min-h-screen bg-[var(--ws-bg)] text-[var(--ws-text)]">
      {/* Top Bar Contract: 3 exact zones separated by gap-8 */}
      <header className="sticky top-0 z-30 border-b border-[var(--ws-border)] bg-[var(--ws-surface)]/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-8 px-6 lg:px-10">
          {/* Zone 1: Single-line Brand wordmark */}
          <a
            href="#top"
            className="font-display text-lg font-extrabold tracking-tight text-[var(--ws-text)] whitespace-nowrap shrink-0"
          >
            WorkSphere
          </a>

          {/* Zone 2: 4 concise single-line nav links */}
          <nav className="hidden items-center gap-7 text-sm font-medium text-[var(--ws-text-secondary)] md:flex">
            <a
              href="#featured"
              className="transition-colors hover:text-[#7C3AED] whitespace-nowrap shrink-0"
            >
              Featured
            </a>
            <a
              href="#posts"
              className="transition-colors hover:text-[#EC4899] whitespace-nowrap shrink-0"
            >
              Creative Posts
            </a>
            <a
              href="#workflows"
              className="transition-colors hover:text-[#F97316] whitespace-nowrap shrink-0"
            >
              Workflows
            </a>
            <button
              type="button"
              onClick={requestPublishPost}
              className="transition-colors hover:text-[#7C3AED] whitespace-nowrap shrink-0"
            >
              Publish Story
            </button>
          </nav>

          {/* Zone 3: 1 primary CTA */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={requestEnterWorkspace}
              className="flex h-10 items-center gap-2 rounded-xl ws-gradient-accent px-5 text-xs font-semibold text-white shadow-sm transition-opacity hover:opacity-95 whitespace-nowrap shrink-0"
            >
              <span>{currentUser ? 'Open Workspace' : 'Enter WorkSphere'}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section — Balanced 2-Column Editorial Split */}
      <section id="top" className="mx-auto max-w-[1280px] px-6 pb-12 pt-10 lg:px-10 lg:pt-14">
        <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
          <div className="flex flex-col justify-between rounded-3xl border border-[var(--ws-border)] ws-gradient-hero p-8 lg:col-span-6 lg:p-10">
            <div>
              <p className="text-xs font-semibold text-[#7C3AED] dark:text-[#C084FC]">
                Creative Journal · Personal Productivity Operating System
              </p>
              <h1
                className="mt-4 font-display font-extrabold leading-[1.08] tracking-tight text-[var(--ws-text)]"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)' }}
              >
                Vibrant ideas meet{' '}
                <span className="ws-gradient-text">focused execution.</span>
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-[var(--ws-text-secondary)]">
                Explore curated creative essays, studio rituals, and visual planning playbooks—then
                step straight into your local-first workspace uniting Kanban projects, calendars,
                knowledge notes, habits, and focus sessions.
              </p>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={requestEnterWorkspace}
                className="flex h-12 items-center gap-2.5 rounded-xl ws-gradient-accent px-6 text-sm font-semibold text-white shadow-md transition-opacity hover:opacity-95 whitespace-nowrap"
              >
                <span>{currentUser ? `Continue as ${currentUser.name.split(' ')[0]}` : 'Sign In & Enter Workspace'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>

              {currentUser ? (
                <button
                  type="button"
                  onClick={signOutAccount}
                  className="text-sm font-semibold text-[var(--ws-text-secondary)] transition-colors hover:text-[#BE123C] whitespace-nowrap"
                >
                  Sign Out
                </button>
              ) : (
                <a
                  href="#posts"
                  className="text-sm font-semibold text-[#7C3AED] transition-colors hover:text-[#EC4899] whitespace-nowrap"
                >
                  Browse {creativePosts.length} creative posts
                </a>
              )}
            </div>
          </div>

          <div className="overflow-hidden rounded-3xl border border-[var(--ws-border)] bg-[var(--ws-surface)] lg:col-span-6">
            <ResilientPostImage
              src={HERO_LANDING_IMAGE}
              alt="Sunlit creative studio workspace bathed in electric violet, coral orange, and magenta light"
              accentColor="#7C3AED"
              className="h-72 w-full object-cover lg:h-full"
            />
          </div>
        </div>

        {/* Full-Width 4-Column Impact Strip below Hero Split */}
        <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="ws-card p-5">
            <p className="font-mono text-2xl font-bold tabular-nums text-[#7C3AED]">
              {creativePosts.length}
            </p>
            <p className="mt-1 text-xs font-medium text-[var(--ws-text-secondary)]">
              Creative posts & workflow playbooks
            </p>
          </div>
          <div className="ws-card p-5">
            <p className="font-mono text-2xl font-bold tabular-nums text-[#EC4899]">14</p>
            <p className="mt-1 text-xs font-medium text-[var(--ws-text-secondary)]">
              Integrated productivity workspaces
            </p>
          </div>
          <div className="ws-card p-5">
            <p className="font-mono text-2xl font-bold tabular-nums text-[#F97316]">100%</p>
            <p className="mt-1 text-xs font-medium text-[var(--ws-text-secondary)]">
              Local-first IndexedDB storage
            </p>
          </div>
          <div className="ws-card p-5">
            <p className="font-mono text-2xl font-bold tabular-nums text-[#10B981]">Ctrl+K</p>
            <p className="mt-1 text-xs font-medium text-[var(--ws-text-secondary)]">
              Instant command & search navigation
            </p>
          </div>
        </div>
      </section>

      {/* All Creative Posts Section */}
      <section id="posts" className="mx-auto max-w-[1280px] px-6 py-10 lg:px-10">
        <div id="featured" className="flex flex-col justify-between gap-5 border-b border-[var(--ws-border)] pb-6 md:flex-row md:items-end">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-[var(--ws-text)] lg:text-3xl">
              All Creative Posts
            </h2>
            <p className="mt-1.5 text-sm text-[var(--ws-text-secondary)]">
              Select any story to read in full{!currentUser ? ' — sign in required to enter posts and workspace' : ''}.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ws-text-secondary)]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search posts or authors..."
                className="h-10 w-56 rounded-xl border border-[var(--ws-border)] bg-[var(--ws-surface)] pl-9 pr-3 text-xs text-[var(--ws-text)] focus:border-[#7C3AED] focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={requestPublishPost}
              className="flex h-10 items-center gap-1.5 rounded-xl border border-[#EC4899]/40 bg-[var(--ws-surface)] px-4 text-xs font-semibold text-[#EC4899] transition-colors hover:bg-[#FCE7F3] whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              <span>Publish Post</span>
            </button>
          </div>
        </div>

        {/* Interactive Category Filter Segmented Controls */}
        <div className="mt-5 flex flex-wrap items-center gap-1.5 rounded-xl bg-[var(--ws-surface-soft)] p-1.5">
          {POST_CATEGORIES.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[var(--ws-surface)] text-[#7C3AED] shadow-sm'
                    : 'text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Asymmetric Creative Posts Grid */}
        {filteredPosts.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-[var(--ws-border)] bg-[var(--ws-surface)] py-14 text-center">
            <p className="font-display text-base font-bold text-[var(--ws-text)]">
              No creative posts match &ldquo;{searchQuery}&rdquo;
            </p>
            <p className="mt-1 text-sm text-[var(--ws-text-secondary)]">
              Try another category or publish a new post to the showcase.
            </p>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredPosts.map((post, idx) => {
              const isLead = idx === 0 && selectedCategory === 'All' && !searchQuery;
              return (
                <article
                  key={post.id}
                  onClick={() => requestOpenPost(post.id)}
                  className={`group ws-card flex cursor-pointer flex-col overflow-hidden transition-transform duration-200 hover:-translate-y-0.5 hover:border-[#A855F7] ${
                    isLead ? 'md:col-span-2 lg:col-span-2' : ''
                  }`}
                >
                  <div className={`relative overflow-hidden ${isLead ? 'h-64 lg:h-72' : 'h-52'}`}>
                    <ResilientPostImage
                      src={post.coverImage}
                      alt={post.title}
                      accentColor={post.accentColor}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                    <div
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-16"
                      style={{
                        background:
                          'linear-gradient(to top, rgba(30, 19, 51, 0.55), rgba(30, 19, 51, 0))',
                      }}
                    />
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-6">
                    <div>
                      {/* Clean unboxed metadata with typographic separators */}
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--ws-text-secondary)]">
                        <span className="font-semibold" style={{ color: post.accentColor }}>
                          {post.category}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{post.authorName}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{post.readTimeMinutes} min read</span>
                      </div>

                      <h3
                        className={`mt-2.5 font-display font-bold leading-snug text-[var(--ws-text)] transition-colors group-hover:text-[#7C3AED] ${
                          isLead ? 'text-xl lg:text-2xl' : 'text-lg'
                        }`}
                      >
                        {post.title}
                      </h3>

                      <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-[var(--ws-text-secondary)]">
                        {post.excerpt}
                      </p>
                    </div>

                    <div className="mt-5 flex items-center justify-between border-t border-[var(--ws-border)] pt-4 text-xs">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-[#7C3AED]">
                        {!currentUser && <Lock className="h-3.5 w-3.5 text-[#EC4899]" />}
                        <span>{currentUser ? 'Read Full Post' : 'Sign in to Read'}</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </span>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          void toggleLikeCreativePost(post.id);
                        }}
                        aria-label={`Like ${post.title}`}
                        className="inline-flex items-center gap-1.5 font-mono tabular-nums text-[var(--ws-text-secondary)] hover:text-[#EC4899]"
                      >
                        <Heart
                          className={`h-4 w-4 ${
                            post.likedByCurrentUser ? 'fill-[#EC4899] text-[#EC4899]' : ''
                          }`}
                        />
                        <span>{post.likes}</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Numbered Workflows Capability Section */}
      <section id="workflows" className="mx-auto max-w-[1280px] px-6 py-12 lg:px-10">
        <div className="ws-card p-8 lg:p-10">
          <div className="flex flex-col justify-between gap-6 border-b border-[var(--ws-border)] pb-8 lg:flex-row lg:items-end">
            <div>
              <h2 className="font-display text-2xl font-bold text-[var(--ws-text)]">
                Inside the WorkSphere Operating System
              </h2>
              <p className="mt-1.5 max-w-2xl text-sm text-[var(--ws-text-secondary)]">
                Every creative post translates directly into live tools ready inside your private workspace after sign-in.
              </p>
            </div>
            <button
              type="button"
              onClick={requestEnterWorkspace}
              className="flex h-11 items-center gap-2 rounded-xl ws-gradient-accent px-5 text-xs font-semibold text-white whitespace-nowrap shrink-0"
            >
              <span>{currentUser ? 'Go to Dashboard' : 'Sign In to Enter'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-3">
            <div>
              <h3 className="font-display text-base font-bold text-[#7C3AED]">
                01. Spatial Tasks & Gantt Projects
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--ws-text-secondary)]">
                Switch between drag-and-drop Kanban boards, priority matrices, dependency checks,
                and portfolio Gantt timelines without losing context.
              </p>
            </div>
            <div>
              <h3 className="font-display text-base font-bold text-[#EC4899]">
                02. Focus Studio & Time Tracking
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--ws-text-secondary)]">
                Run ambient Pomodoro cycles with a live distraction log and reload-resilient project
                timers that feed directly into your analytics.
              </p>
            </div>
            <div>
              <h3 className="font-display text-base font-bold text-[#F97316]">
                03. Linked Knowledge & Automations
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--ws-text-secondary)]">
                Connect notes with [[backlinks]], track 12-week habit heatmaps, and build local
                event-condition-action workflow rules.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="border-t border-[var(--ws-border)] bg-[var(--ws-surface)]">
        <div className="mx-auto flex max-w-[1280px] flex-col items-center justify-between gap-4 px-6 py-8 text-xs text-[var(--ws-text-secondary)] sm:flex-row lg:px-10">
          <span className="font-display font-bold text-[var(--ws-text)]">WorkSphere</span>
          <span>Local-first personal productivity OS · All accounts and data stay on your device</span>
          <button
            type="button"
            onClick={requestEnterWorkspace}
            className="font-semibold text-[#7C3AED] hover:underline"
          >
            {currentUser ? 'Open Workspace' : 'Sign In'}
          </button>
        </div>
      </footer>

      {/* Creative Post Full Reader Modal (Protected by Login Gate) */}
      <Modal
        open={Boolean(activePost)}
        onClose={() => setActivePostId(null)}
        title={activePost?.title ?? ''}
        subtitle={
          activePost
            ? `${activePost.category} · ${activePost.authorName} (${activePost.authorRole}) · ${formatShortDate(activePost.publishedAt.slice(0, 10))} · ${activePost.readTimeMinutes} min read`
            : undefined
        }
        maxWidth="max-w-3xl"
      >
        {activePost && (
          <div className="space-y-5">
            <div className="overflow-hidden rounded-2xl border border-[var(--ws-border)]">
              <ResilientPostImage
                src={activePost.coverImage}
                alt={activePost.title}
                accentColor={activePost.accentColor}
                className="h-64 w-full object-cover"
              />
            </div>

            <div className="space-y-4 text-sm leading-relaxed text-[var(--ws-text)]">
              {activePost.body.split('\n\n').map((para, idx) => (
                <p key={idx}>{para}</p>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--ws-border)] pt-4">
              <button
                type="button"
                onClick={() => void toggleLikeCreativePost(activePost.id)}
                className="flex items-center gap-2 rounded-xl border border-[var(--ws-border)] px-4 py-2 text-xs font-semibold text-[var(--ws-text)] hover:border-[#EC4899]"
              >
                <Heart
                  className={`h-4 w-4 ${
                    activePost.likedByCurrentUser ? 'fill-[#EC4899] text-[#EC4899]' : ''
                  }`}
                />
                <span className="font-mono tabular-nums">{activePost.likes} Likes</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActivePostId(null);
                  requestEnterWorkspace();
                }}
                className="flex items-center gap-2 rounded-xl ws-gradient-accent px-5 py-2.5 text-xs font-semibold text-white"
              >
                <span>Apply Inside WorkSphere</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Publish New Creative Post Modal (Protected by Login Gate) */}
      <Modal
        open={publishPostModalOpen}
        onClose={() => setPublishPostModalOpen(false)}
        title="Publish a Creative Post"
        subtitle="Share a workflow playbook, studio ritual, or visual system to the WorkSphere landing showcase."
      >
        <form onSubmit={handlePublish} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold">Post Title</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Designing a High-Energy Weekly Creative Sprint"
              className="w-full rounded-xl border border-[var(--ws-border)] bg-[var(--ws-bg)] px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold">Short Excerpt</label>
            <input
              type="text"
              required
              value={excerpt}
              onChange={(e) => setExcerpt(e.target.value)}
              placeholder="One-sentence summary shown on the landing feed..."
              className="w-full rounded-xl border border-[var(--ws-border)] bg-[var(--ws-bg)] px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as CreativePostCategory)}
                className="w-full rounded-xl border border-[var(--ws-border)] bg-[var(--ws-bg)] px-3 py-2 text-xs"
              >
                {POST_CATEGORIES.filter((c) => c !== 'All').map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold">Cover Artwork</label>
              <select
                value={coverImage}
                onChange={(e) => setCoverImage(e.target.value)}
                className="w-full rounded-xl border border-[var(--ws-border)] bg-[var(--ws-bg)] px-3 py-2 text-xs"
              >
                {COVER_OPTIONS.map((opt) => (
                  <option key={opt.url} value={opt.url}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold">Vibrant Accent Color</label>
            <div className="flex flex-wrap gap-2">
              {LAVENDER_PALETTE.map((swatch) => (
                <button
                  key={swatch.hex}
                  type="button"
                  onClick={() => setAccentColor(swatch.hex)}
                  title={swatch.name}
                  className={`h-7 w-7 rounded-full ${
                    accentColor === swatch.hex ? 'ring-2 ring-[#1E1333] ring-offset-2' : ''
                  }`}
                  style={{ backgroundColor: swatch.hex }}
                />
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold">Full Story</label>
            <textarea
              rows={5}
              required
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Write your creative guide or reflection..."
              className="w-full rounded-xl border border-[var(--ws-border)] bg-[var(--ws-bg)] p-3.5 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-[var(--ws-border)] pt-4">
            <button
              type="button"
              onClick={() => setPublishPostModalOpen(false)}
              className="rounded-xl border border-[var(--ws-border)] px-4 py-2 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl ws-gradient-accent px-5 py-2 text-xs font-semibold text-white"
            >
              Publish Post
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

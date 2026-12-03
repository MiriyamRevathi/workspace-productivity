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


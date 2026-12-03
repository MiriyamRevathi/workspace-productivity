import type { CreativePost } from '../types/domain';
import { addDays, toDateKey } from '../utils/dates';

export const HERO_LANDING_IMAGE =
  '/src/assets/images/landing_hero_creative_1795754000289.jpg';

export function createInitialCreativePosts(): CreativePost[] {
  const today = toDateKey();
  return [
    {
      id: 'post_creative_systems',
      title: 'Designing Color-Coded Creative Systems That Actually Stick',
      excerpt:
        'How tactile notebook hierarchies, vivid visual anchors, and single-screen priorities turn messy project ideas into shipped work.',
      body: `Most personal productivity systems collapse under monochrome monotony. When every card, note, and milestone looks identical, your eye stops distinguishing urgent creative breakthroughs from routine admin.\n\nStart by assigning four vivid semantic lanes across your projects: Electric Violet for core craft, Hot Magenta for client launches, Bright Tangerine for deep writing, and Vivid Emerald for health and learning rituals.\n\nPair each project with at most three visible milestones per month. Inside WorkSphere, your Kanban board, Gantt timeline, and weekly analytics all inherit those exact project hues so you can read your workload balance in under two seconds.`,
      category: 'Design Systems',
      authorName: 'Maya Lin',
      authorRole: 'Creative Systems Director',
      readTimeMinutes: 5,
      coverImage: '/src/assets/images/post_creative_systems_1795753998395.jpg',
      accentColor: '#7C3AED',
      likes: 128,
      likedByCurrentUser: false,
      publishedAt: `${addDays(today, -1)}T09:30:00.000Z`,
      featured: true,
    },
    {
      id: 'post_deep_focus_ritual',
      title: 'The Golden-Hour 50/10 Ritual for Uninterrupted Studio Flow',
      excerpt:
        'Replace fragmented multitasking with a warm-lit countdown ritual, distraction parking lot, and deliberate closing shutdown.',
      body: `Creative momentum rarely survives a morning spent inside chat threads. Instead of fighting willpower, build an environmental cue that marks the start of deep work.\n\nBefore starting your timer in Focus Studio, pick a single concrete deliverable—never a vague category like "work on portfolio". Whenever an unrelated reminder pops into your mind, capture it in one line inside the Distraction Log and return immediately to the canvas.\n\nAfter two 50-minute cycles, review the parked items and convert only the truly valuable ones into tomorrow's tasks.`,
      category: 'Deep Focus',
      authorName: 'Devon Ortiz',
      authorRole: 'Product Architect',
      readTimeMinutes: 4,
      coverImage: '/src/assets/images/post_deep_focus_ritual_1795753999172.jpg',
      accentColor: '#F97316',
      likes: 94,
      likedByCurrentUser: false,
      publishedAt: `${addDays(today, -2)}T14:15:00.000Z`,
      featured: false,
    },
    {
      id: 'post_visual_kanban',
      title: 'Spatial Kanban: Treating Your Weekly Tasks Like Modular Blocks',
      excerpt:
        'Limit work-in-progress to three active blocks and map dependencies visually before committing them to your calendar.',
      body: `A bloated to-do list hides reality because every line looks equally cheap to add. When you move tasks onto a 5-stage spatial Kanban board and attach realistic minute estimates, constraints become immediately visible.\n\nDrag your highest-leverage cards straight from the task list onto your Calendar Studio week view. Any overlapping time blocks trigger an instant conflict alert so your schedule reflects actual hours rather than wishful thinking.`,
      category: 'Visual Planning',
      authorName: 'Sora Takahashi',
      authorRole: 'Design Engineer',
      readTimeMinutes: 6,
      coverImage: '/src/assets/images/post_visual_kanban_1795753999002.jpg',
      accentColor: '#EC4899',
      likes: 112,
      likedByCurrentUser: false,
      publishedAt: `${addDays(today, -3)}T11:00:00.000Z`,
      featured: false,
    },
    {
      id: 'post_habit_garden',
      title: 'Cultivating a 12-Week Creative Habit Garden Without Burnout',
      excerpt:
        'Why weekday missed-day patterns tell you more than streak anxiety—and how to design resilient routines that bend without breaking.',
      body: `Perfectionist streak counters punish a single busy Thursday and trigger complete abandonment. A healthier approach treats habits like a living studio garden evaluated across a 12-week heatmap.\n\nLook at your Missed-Day Analysis chart at the end of each week. If Wednesday consistently shows gaps, shrink Wednesday's habit scope to a 10-minute minimum viable version instead of skipping it altogether.`,
      category: 'Habit Craft',
      authorName: 'Nadia Benali',
      authorRole: 'Behavioral Designer',
      readTimeMinutes: 5,
      coverImage: '/src/assets/images/post_habit_garden_1795753999757.jpg',
      accentColor: '#10B981',
      likes: 86,
      likedByCurrentUser: false,
      publishedAt: `${addDays(today, -4)}T16:45:00.000Z`,
      featured: false,
    },
    {
      id: 'post_wiki_knowledge',
      title: 'Building a Linked Creative Knowledge Vault With Backlinks',
      excerpt:
        'Turn fleeting reading notes, studio critiques, and project retros into a searchable personal wiki that compounds over years.',
      body: `Isolated documents quickly become digital attics. Whenever you capture a synthesis note in the Knowledge Base, connect it to at least one existing concept using [[double-bracket links]].\n\nOver a single quarter, your Backlinks footer reveals unexpected connections between client work, technical research, and personal essays—turning raw notes into original creative output.`,
      category: 'Knowledge',
      authorName: 'Julian Mercer',
      authorRole: 'Independent Writer',
      readTimeMinutes: 4,
      coverImage: '/src/assets/images/landing_hero_creative_1795754000289.jpg',
      accentColor: '#A855F7',
      likes: 73,
      likedByCurrentUser: false,
      publishedAt: `${addDays(today, -5)}T10:20:00.000Z`,
      featured: false,
    },
    {
      id: 'post_friday_review',
      title: 'The 20-Minute Vibrant Friday Reset for Solo Builders',
      excerpt:
        'Close open loops, roll unfinished deliverables forward intentionally, and celebrate measurable weekly progress.',
      body: `A week without a closing ritual bleeds stress into the weekend. Set a recurring Friday afternoon block inside Calendar Studio and open the Review & Planning Studio.\n\nScan your auto-aggregated Completed Task Summary, roll any unfinished commitments forward with one click, inspect Goal Progress checkpoints, and write three sentences capturing what energized you most.`,
      category: 'Visual Planning',
      authorName: 'Camila Reyes',
      authorRole: 'Studio Founder',
      readTimeMinutes: 3,
      coverImage: '/src/assets/images/post_creative_systems_1795753998395.jpg',
      accentColor: '#F59E0B',
      likes: 64,
      likedByCurrentUser: false,
      publishedAt: `${addDays(today, -6)}T17:10:00.000Z`,
      featured: false,
    },
  ];
}

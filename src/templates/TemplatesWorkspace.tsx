import React, { useState } from 'react';
import { ArrowRight, Check, LayoutTemplate } from 'lucide-react';
import { PRODUCTIVITY_TEMPLATES, type ProductivityTemplate } from './templateLibrary';
import { useWorkSphereStore } from '../store/useWorkSphereStore';

export function TemplatesWorkspace() {
  const applyTemplate = useWorkSphereStore((s) => s.applyTemplate);
  const [category, setCategory] = useState<string>('All');
  const [applyingId, setApplyingId] = useState<string | null>(null);

  const categories = ['All', 'Planning', 'Projects', 'Academic', 'Growth', 'Knowledge', 'Freelance'];

  const filtered =
    category === 'All'
      ? PRODUCTIVITY_TEMPLATES
      : PRODUCTIVITY_TEMPLATES.filter((t) => t.category === category);

  const handleApply = async (tpl: ProductivityTemplate) => {
    setApplyingId(tpl.id);
    await applyTemplate(tpl);
    setApplyingId(null);
  };

  return (
    <div className="mx-auto max-w-[1360px] space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-bold text-[var(--ws-text)]">
            Actionable Productivity Blueprints
          </h2>
          <p className="text-xs text-[var(--ws-text-secondary)]">
            Apply any template to immediately scaffold real projects, tasks, notes, habits, or goals in your local workspace.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-xl bg-[var(--ws-surface-soft)] p-1">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                category === cat
                  ? 'bg-[var(--ws-surface)] text-[#6D4CC3] shadow-sm'
                  : 'text-[var(--ws-text-secondary)]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
        {filtered.map((tpl) => (
          <article key={tpl.id} className="ws-card flex flex-col justify-between p-5">
            <div>
              <div className="flex items-center justify-between text-xs text-[var(--ws-text-secondary)]">
                <span className="font-semibold text-[#6D4CC3] dark:text-[#C8B2FF]">
                  {tpl.category}
                </span>
                <LayoutTemplate className="h-4 w-4 text-[#A78BFA]" />
              </div>

              <h3 className="mt-2 font-display text-base font-bold text-[var(--ws-text)]">
                {tpl.name}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--ws-text-secondary)]">
                {tpl.description}
              </p>

              <div className="mt-4 space-y-1.5 border-t border-[var(--ws-border)] pt-3">
                <p className="text-[11px] font-semibold text-[var(--ws-text-secondary)]">
                  Creates in Workspace
                </p>
                {tpl.includes.map((inc) => (
                  <div key={inc} className="flex items-center gap-2 text-xs text-[var(--ws-text)]">
                    <Check className="h-3.5 w-3.5 shrink-0 text-[var(--ws-success-text)]" />
                    <span>{inc}</span>
                  </div>
                ))}
              </div>
            </div>

            <button
              type="button"
              disabled={applyingId === tpl.id}
              onClick={() => handleApply(tpl)}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#6D4CC3] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#5B3BB0] disabled:opacity-60"
            >
              <span>{applyingId === tpl.id ? 'Applying...' : 'Use Template'}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </article>
        ))}
      </div>
    </div>
  );
}

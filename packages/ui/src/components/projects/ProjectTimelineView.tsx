import { CheckCircle2, Circle, Clock } from 'lucide-react';
import { PROJECT_TIMELINE_STATUS_LABELS } from '@gmt/content';
import type { ProjectMediaItem, ProjectTimelineEntry } from '@gmt/core';

export interface ProjectTimelineViewProps {
  timeline: ProjectTimelineEntry[];
  media?: ProjectMediaItem[];
}

export function ProjectTimelineView({ timeline, media = [] }: ProjectTimelineViewProps) {
  const ordered = [...timeline]
    .filter((entry) => entry.title.trim())
    .sort((a, b) => a.order - b.order);

  if (ordered.length === 0) return null;

  return (
    <ol className="relative space-y-5 border-l border-[#1E3249] pl-6">
      {ordered.map((entry) => {
        const linkedMedia = (entry.mediaIds ?? [])
          .map((id) => media.find((m) => m.id === id && m.visible !== false))
          .filter((m): m is ProjectMediaItem => Boolean(m));

        const StatusIcon =
          entry.status === 'completed'
            ? CheckCircle2
            : entry.status === 'in_progress'
              ? Clock
              : Circle;

        const iconColor =
          entry.status === 'completed'
            ? 'text-[#38BDF8]'
            : entry.status === 'in_progress'
              ? 'text-[#FBBF24]'
              : 'text-[#64748B]';

        return (
          <li key={entry.id} className="relative">
            <span
              className="absolute -left-[33px] top-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#07111C]"
              aria-hidden="true"
            >
              <StatusIcon className={`h-4 w-4 ${iconColor}`} />
            </span>

            <div className="rounded-lg border border-[#1E3249] bg-[#0D1B2A] p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <p className="font-['IBM_Plex_Mono'] text-[#38BDF8]">{entry.stage}</p>
                <div className="flex items-center gap-3 text-[#94A3B8]">
                  <span>{PROJECT_TIMELINE_STATUS_LABELS[entry.status]}</span>
                  {entry.date && (
                    <span className="font-['IBM_Plex_Mono'] tabular-nums">{entry.date}</span>
                  )}
                </div>
              </div>

              <h3 className="mt-1.5 font-['Manrope'] text-sm font-semibold text-[#F8FAFC]">
                {entry.title}
              </h3>

              {entry.description && (
                <p className="mt-1.5 text-xs leading-relaxed text-[#CBD5E1]">
                  {entry.description}
                </p>
              )}

              {linkedMedia.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {linkedMedia.map((item) => (
                    <a
                      key={item.id}
                      href={`#media-${item.id}`}
                      className="inline-flex items-center rounded border border-[#26405D] bg-[#07111C] px-2.5 py-1 text-[11px] font-medium text-[#CBD5E1] transition-colors hover:border-[#38BDF8] hover:text-[#38BDF8]"
                    >
                      {item.title}
                    </a>
                  ))}
                </div>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

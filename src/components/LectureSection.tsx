import React from 'react';

// 강의 순서대로 돌아가며 쓰는 색 (strong: 번호·테두리, soft: 머리글 배경)
const LECTURE_COLORS = [
  { strong: '#00806a', soft: '#dff3ec' },
  { strong: '#c2561f', soft: '#fde8da' },
  { strong: '#6d4fc4', soft: '#ebe5fb' },
  { strong: '#1f6fb2', soft: '#dfeefa' },
  { strong: '#b03a6b', soft: '#fbe3ed' },
];

/** 강의 하나를 번호와 색 머리글로 구분해 보여주는 틀 (편집·상세 화면 공용) */
export function LectureSection({
  index,
  title,
  meta,
  label,
  action,
  children,
}: {
  index: number;
  title: string;
  meta?: string;
  label: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  const color = LECTURE_COLORS[index % LECTURE_COLORS.length];
  return (
    <section
      aria-label={label}
      className="rounded-2xl border-2 bg-white overflow-hidden"
      style={{ borderColor: color.strong }}
    >
      <header className="flex items-center gap-3 px-4 py-3" style={{ background: color.soft }}>
        <span
          className="shrink-0 px-3 py-1 rounded-full text-sm font-bold text-white"
          style={{ background: color.strong }}
        >
          강의 {index + 1}
        </span>
        <div className="min-w-0 flex-1">
          <h5 className="text-base font-bold text-slate-900 break-words">{title}</h5>
          {meta && <p className="text-xs text-slate-600 mt-0.5">{meta}</p>}
        </div>
        {action}
      </header>
      <div className="p-4 space-y-3">{children}</div>
    </section>
  );
}

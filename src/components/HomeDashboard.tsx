import React, { useMemo } from 'react';
import { ArrowUpRight, Paperclip, Pin, Plus } from 'lucide-react';
import { CategoryItem, EduRecord, LabStage, TrainingDivision } from '../types/edufolio';
import { COLOR_PALETTE, DynamicIcon } from '../utils/uiTheme';

// Pastel 2-slot pair; always shown with text labels + values (never colour alone)
export const DIVISION_COLORS: Record<TrainingDivision, string> = {
  직무연수: '#8fcdb6',
  자율연수: '#f9b48a',
};

const LAB_STAGES: LabStage[] = ['아이디어', '예비실험', '수정보완', '완성/수업적용'];

export function divisionOf(r: EduRecord): TrainingDivision {
  return r.payload?.trainingDivision === '자율연수' ? '자율연수' : '직무연수';
}

/** 최신순: 활동 날짜 내림차순, 같은 날이면 나중에 만든 기록 먼저 */
export function byLatest(a: EduRecord, b: EduRecord): number {
  return (
    (b.date || '').localeCompare(a.date || '') ||
    (b.createdAt || '').localeCompare(a.createdAt || '')
  );
}

export const NO_GROUP = '모임 미지정';

/** 연구회 이름 (괄호 속 풀이는 생략): "신과람 (신나는 과학을…)" → "신과람" */
export function plcGroupOf(r: EduRecord): string {
  return (r.payload?.groupName || '').trim() || NO_GROUP;
}

export function shortGroupName(name: string): string {
  return name.replace(/\s*\(.*\)\s*$/, '') || name;
}

/** 기록이 있는 연구회 목록 — 가장 최근 활동이 있는 모임 먼저 */
export function plcGroupsOf(records: EduRecord[]): { name: string; list: EduRecord[] }[] {
  const map = new Map<string, EduRecord[]>();
  for (const r of [...records].sort(byLatest)) {
    const g = plcGroupOf(r);
    if (!map.has(g)) map.set(g, []);
    map.get(g)!.push(r);
  }
  return Array.from(map, ([name, list]) => ({ name, list })).sort(
    (a, b) => Number(a.name === NO_GROUP) - Number(b.name === NO_GROUP) || byLatest(a.list[0], b.list[0])
  );
}

export function PlcGroupTabs({
  records,
  value,
  onChange,
}: {
  records: EduRecord[];
  value: string;
  onChange: (v: string) => void;
}) {
  const tabs = [{ name: 'all', list: records }, ...plcGroupsOf(records)];
  return (
    <div className="flex flex-wrap gap-2 sm:gap-3">
      {tabs.map((t) => {
        const active = value === t.name;
        return (
          <button
            key={t.name}
            type="button"
            onClick={() => onChange(t.name)}
            aria-pressed={active}
            title={t.name === 'all' ? undefined : t.name}
            className={`min-w-[120px] rounded-card border px-4 py-3 text-left pressable ${
              active
                ? 'border-ink bg-ink text-white'
                : 'border-hairline bg-white text-ink hover:bg-cream-soft'
            }`}
          >
            <span className="block text-xs sm:text-sm font-medium">
              {t.name === 'all' ? '전체 모임' : shortGroupName(t.name)}
            </span>
            <span className="mt-1 flex items-baseline gap-1">
              <span className="display text-[24px] tabular-nums">{t.list.length}</span>
              <span className={`text-xs ${active ? 'text-white/60' : 'text-ink-muted'}`}>회</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function sumHours(list: EduRecord[]) {
  return list.reduce((acc, r) => acc + (Number(r.payload?.hours) || 0), 0);
}

interface HomeDashboardProps {
  records: EduRecord[];
  categories: CategoryItem[];
  selectedYear: string;
  availableYears: number[];
  onChangeYear: (year: string) => void;
  onOpenCategory: (categoryId: string, division?: TrainingDivision) => void;
  onOpenRecord: (id: string) => void;
  onNewRecord: (categoryId: string) => void;
}

export function HomeDashboard({
  records,
  categories,
  selectedYear,
  availableYears,
  onChangeYear,
  onOpenCategory,
  onOpenRecord,
  onNewRecord,
}: HomeDashboardProps) {
  const yearRecords = useMemo(
    () =>
      selectedYear === 'all'
        ? records
        : records.filter((r) => String(r.year) === selectedYear),
    [records, selectedYear]
  );

  const catById = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);
  const trainingRecs = yearRecords.filter(
    (r) => catById.get(r.categoryId)?.templateType === 'training'
  );
  const totalHours = sumHours(trainingRecs);
  const totalFiles = yearRecords.reduce((a, r) => a + (r.attachments?.length || 0), 0);


  const recent = useMemo(
    () =>
      [...yearRecords]
        .sort(byLatest)
        .slice(0, 6),
    [yearRecords]
  );


  return (
    <div className="space-y-10 animate-fade-in">
      {/* ── Hero ─────────────────────────────────────────── */}
      <section className="pt-6 sm:pt-8 grid gap-4 lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-7 space-y-4">
          <p className="text-base text-ink-body leading-relaxed">
            기록 <b className="font-semibold text-ink">{yearRecords.length}건</b> · 연수{' '}
            <b className="font-semibold text-ink">{totalHours}시간</b> · 첨부파일{' '}
            <b className="font-semibold text-ink">{totalFiles}개</b>
          </p>
        </div>

        <div className="lg:col-span-5 lg:flex lg:justify-end">
          <div className="inline-flex flex-wrap gap-1 rounded-full bg-cream-card p-1">
            {['all', ...availableYears.map(String)].map((y) => (
              <button
                key={y}
                type="button"
                onClick={() => onChangeYear(y)}
                className={`pill h-8 px-3.5 ${selectedYear === y ? 'pill-active' : 'pill-idle'}`}
              >
                {y === 'all' ? '전체 기간' : `${y}년`}
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-12 -mx-4 px-4 sm:mx-0 sm:px-0 flex items-center gap-2 overflow-x-auto sm:flex-wrap [scrollbar-width:none]">
          <span className="text-sm text-ink-muted mr-1 whitespace-nowrap">빠른 기록</span>
          {categories.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => onNewRecord(c.id)}
              className="pill h-9 border border-hairline bg-white text-ink hover:bg-cream-soft pressable"
            >
              <Plus className="w-3.5 h-3.5" />
              {shortName(c.name)}
            </button>
          ))}
        </div>
      </section>

      {/* ── Category feature cards ───────────────────────── */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((cat, idx) => (
          <FeatureCard
            key={cat.id}
            category={cat}
            records={yearRecords.filter((r) => r.categoryId === cat.id)}
            delay={idx * 40}
            onOpen={() => onOpenCategory(cat.id)}
            onOpenDivision={(d) => onOpenCategory(cat.id, d)}
          />
        ))}
      </section>

      {/* ── Recent ─────────────────────────────────────── */}
      <section>
        <div className="space-y-3">
        <h2 className="display text-[22px] text-ink px-1">최근 기록</h2>
        {recent.length === 0 ? (
          <div className="card p-10 text-center text-sm text-ink-muted">
            아직 기록이 없어요. 위의 <b>+</b> 버튼으로 첫 기록을 남겨 보세요.
          </div>
        ) : (
          <div className="card divide-y divide-hairline-soft overflow-hidden">
            {recent.map((r) => {
              const cat = catById.get(r.categoryId);
              const pal = COLOR_PALETTE[cat?.color || 'indigo'];
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => onOpenRecord(r.id)}
                  className="w-full flex items-center gap-4 px-5 py-4 text-left hover:bg-cream-soft pressable"
                >
                  <span
                    className={`w-10 h-10 shrink-0 rounded-xl flex items-center justify-center ${pal.feature}`}
                  >
                    <DynamicIcon name={cat?.icon || 'Folder'} className="w-[18px] h-[18px]" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5 text-sm font-semibold text-ink">
                      {r.pinned && <Pin className="w-3.5 h-3.5 shrink-0 text-ink-muted" />}
                      <span className="truncate">{r.title}</span>
                    </span>
                    <span className="block text-xs text-ink-muted mt-0.5 truncate">
                      {cat?.name} · {r.date}
                      {cat?.templateType === 'training' && r.payload?.hours
                        ? ` · ${divisionOf(r)} ${r.payload.hours}h`
                        : ''}
                      {cat?.templateType === 'grad' && r.payload?.gradSemester
                        ? ` · ${r.payload.gradSemester}`
                        : ''}
                    </span>
                  </span>
                  {r.attachments?.length > 0 && (
                    <span className="hidden sm:inline-flex items-center gap-1 text-xs text-ink-muted">
                      <Paperclip className="w-3.5 h-3.5" />
                      {r.attachments.length}
                    </span>
                  )}
                  <ArrowUpRight className="w-4 h-4 shrink-0 text-ink-soft" />
                </button>
              );
            })}
          </div>
        )}
        </div>
      </section>
    </div>
  );
}

function shortName(name: string) {
  return name.replace(/\s*\(.*\)\s*/g, '').trim();
}

/* ───────────────────────── Feature card ───────────────────────── */

function FeatureCard({
  category,
  records,
  delay,
  onOpen,
  onOpenDivision,
}: {
  category: CategoryItem;
  records: EduRecord[];
  delay: number;
  onOpen: () => void;
  onOpenDivision: (d: TrainingDivision) => void;
}) {
  const pal = COLOR_PALETTE[category.color || 'indigo'];
  const dark = pal.featureDark;
  const sub = dark ? 'text-white/70' : 'text-ink/60';
  const chip = dark ? 'bg-white/15 hover:bg-white/25' : 'bg-white/45 hover:bg-white/70';
  const t = category.templateType;

  let metric: React.ReactNode;
  let detail: React.ReactNode = null;

  if (t === 'training') {
    const j = records.filter((r) => divisionOf(r) === '직무연수');
    const a = records.filter((r) => divisionOf(r) === '자율연수');
    metric = (
      <>
        {sumHours(records)}
        <span className="text-lg font-medium ml-1 opacity-70">시간</span>
      </>
    );
    detail = (
      <div className="flex gap-2">
        {(
          [
            ['직무연수', j],
            ['자율연수', a],
          ] as [TrainingDivision, EduRecord[]][]
        ).map(([d, list]) => (
          <span
            key={d}
            role="button"
            tabIndex={0}
            onClick={(e) => {
              e.stopPropagation();
              onOpenDivision(d);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.stopPropagation();
                onOpenDivision(d);
              }
            }}
            className={`flex-1 rounded-xl px-3 py-2 text-left pressable cursor-pointer ${chip}`}
          >
            <span className={`block text-[11px] font-medium ${sub}`}>{d}</span>
            <span className="block text-sm font-semibold tabular-nums">
              {sumHours(list)}h · {list.length}건
            </span>
          </span>
        ))}
      </div>
    );
  } else if (t === 'lab') {
    const done = records.filter((r) => r.payload?.stage === '완성/수업적용').length;
    metric = (
      <>
        {done}
        <span className="text-lg font-medium ml-1 opacity-70">/ {records.length} 완성</span>
      </>
    );
    detail = (
      <div className="grid grid-cols-4 gap-1.5">
        {LAB_STAGES.map((s) => {
          const n = records.filter((r) => (r.payload?.stage || '아이디어') === s).length;
          return (
            <div key={s} className={`rounded-lg px-2 py-1.5 ${chip}`}>
              <span className={`block text-[10px] leading-tight ${sub} truncate`}>
                {s.replace('/수업적용', '')}
              </span>
              <span className="block text-sm font-semibold tabular-nums">{n}</span>
            </div>
          );
        })}
      </div>
    );
  } else if (t === 'grad') {
    const credits = records.reduce((a, r) => a + (Number(r.payload?.credits) || 0), 0);
    const semesters = Array.from(
      new Set(records.map((r) => r.payload?.gradSemester).filter(Boolean))
    ).sort().reverse();
    metric = (
      <>
        {records.length}
        <span className="text-lg font-medium ml-1 opacity-70">건</span>
      </>
    );
    detail = (
      <p className={`text-sm ${sub}`}>
        {credits > 0 ? `누적 ${credits}학점 · ` : ''}
        {semesters[0] ? `최근 ${semesters[0]}` : '수업·세미나·논문 공부를 기록하세요'}
      </p>
    );
  } else if (t === 'plc') {
    const groups = new Set(records.map((r) => r.payload?.groupName).filter(Boolean));
    metric = (
      <>
        {records.length}
        <span className="text-lg font-medium ml-1 opacity-70">회 모임</span>
      </>
    );
    detail = <p className={`text-sm ${sub}`}>참여 모임 {groups.size}곳</p>;
  } else {
    metric = (
      <>
        {records.length}
        <span className="text-lg font-medium ml-1 opacity-70">건</span>
      </>
    );
    detail = (
      <p className={`text-sm ${sub} truncate`}>
        {records[0]?.title ? `최근: ${records[0].title}` : category.description}
      </p>
    );
  }

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(e) => e.key === 'Enter' && onOpen()}
      style={{ animationDelay: `${delay}ms` }}
      className={`group relative rounded-feature p-6 min-h-[210px] flex flex-col justify-between gap-5 cursor-pointer animate-fade-up pressable hover:shadow-lift ${pal.feature}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span
            className={`w-9 h-9 rounded-xl flex items-center justify-center ${
              dark ? 'bg-white/15' : 'bg-white/50'
            }`}
          >
            <DynamicIcon name={category.icon} className="w-[18px] h-[18px]" />
          </span>
          <span className="text-[15px] font-semibold leading-snug">{category.name}</span>
        </div>
        <ArrowUpRight
          className={`w-5 h-5 shrink-0 transition-opacity opacity-40 group-hover:opacity-100`}
        />
      </div>
      <div className="space-y-3">
        <p className="display text-[40px]">{metric}</p>
        {detail}
      </div>
    </div>
  );
}

export function TrainingDivisionTabs({
  records,
  value,
  onChange,
}: {
  records: EduRecord[];
  value: 'all' | TrainingDivision;
  onChange: (v: 'all' | TrainingDivision) => void;
}) {
  const j = records.filter((r) => divisionOf(r) === '직무연수');
  const a = records.filter((r) => divisionOf(r) === '자율연수');
  const tabs: { key: 'all' | TrainingDivision; label: string; list: EduRecord[]; color?: string }[] = [
    { key: 'all', label: '전체 연수', list: records },
    { key: '직무연수', label: '직무연수', list: j, color: DIVISION_COLORS['직무연수'] },
    { key: '자율연수', label: '자율연수', list: a, color: DIVISION_COLORS['자율연수'] },
  ];
  return (
    <div className="grid grid-cols-3 gap-2 sm:gap-3">
      {tabs.map((t) => {
        const active = value === t.key;
        return (
          <button
            key={t.key}
            type="button"
            onClick={() => onChange(t.key)}
            aria-pressed={active}
            className={`rounded-card border p-3 sm:p-4 text-left pressable ${
              active
                ? 'border-ink bg-ink text-white'
                : 'border-hairline bg-white text-ink hover:bg-cream-soft'
            }`}
          >
            <span className="flex items-center gap-2 text-xs sm:text-sm font-medium">
              {t.color && (
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: t.color }} />
              )}
              {t.label}
            </span>
            <span className="mt-1.5 flex items-baseline gap-1.5">
              <span className="display text-[24px] sm:text-[30px] tabular-nums">{sumHours(t.list)}h</span>
              <span className={`text-xs ${active ? 'text-white/60' : 'text-ink-muted'}`}>
                {t.list.length}건
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}


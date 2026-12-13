import React, { useMemo, useState } from 'react';
import { ArrowUpRight, Paperclip, Pin, Plus } from 'lucide-react';
import { CategoryItem, EduRecord, LabStage, TrainingDivision } from '../types/edufolio';
import { COLOR_PALETTE, DynamicIcon } from '../utils/uiTheme';

// Validated 2-slot categorical pair (light surface): CVD ΔE 9.4, normal ΔE 28.1
export const DIVISION_COLORS: Record<TrainingDivision, string> = {
  직무연수: '#00806a',
  자율연수: '#e8743a',
};

const LAB_STAGES: LabStage[] = ['아이디어', '예비실험', '수정보완', '완성/수업적용'];
const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1);

export function divisionOf(r: EduRecord): TrainingDivision {
  return r.payload?.trainingDivision === '자율연수' ? '자율연수' : '직무연수';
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
  onOpenMonth: (year: number, month: number) => void;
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
  onOpenMonth,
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
  const trainingCat = categories.find((c) => c.templateType === 'training');
  const trainingRecs = yearRecords.filter(
    (r) => catById.get(r.categoryId)?.templateType === 'training'
  );
  const jikmu = trainingRecs.filter((r) => divisionOf(r) === '직무연수');
  const jayul = trainingRecs.filter((r) => divisionOf(r) === '자율연수');
  const totalHours = sumHours(trainingRecs);
  const totalFiles = yearRecords.reduce((a, r) => a + (r.attachments?.length || 0), 0);

  const chartYear =
    selectedYear !== 'all'
      ? Number(selectedYear)
      : availableYears[0] || new Date().getFullYear();

  const recent = useMemo(
    () =>
      [...yearRecords]
        .sort(
          (a, b) =>
            Number(b.pinned) - Number(a.pinned) ||
            (b.updatedAt || b.date).localeCompare(a.updatedAt || a.date)
        )
        .slice(0, 6),
    [yearRecords]
  );

  const yearLabel = selectedYear === 'all' ? '전체 기간' : `${selectedYear}년`;

  return (
    <div className="space-y-10 animate-fade-in">
      {/* ── Hero ─────────────────────────────────────────── */}
      <section className="pt-4 sm:pt-8 grid gap-6 lg:grid-cols-12 lg:items-end">
        <div className="lg:col-span-7 space-y-4">
          <p className="eyebrow text-ink-muted">{yearLabel} 성장 기록</p>
          <h1 className="display text-[34px] sm:text-[48px] text-ink">
            배우고, 실험하고,
            <br />
            기록하는 선생님.
          </h1>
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

      {/* ── Charts row ──────────────────────────────────── */}
      <section className="grid gap-4 lg:grid-cols-3">
        <MonthlyChart
          records={records.filter((r) => r.year === chartYear)}
          year={chartYear}
          onSelectMonth={(m) => onOpenMonth(chartYear, m)}
        />

        <div className="card p-6 space-y-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="eyebrow text-ink-muted">연수 이수</p>
              <p className="display text-[40px] text-ink mt-1">
                {totalHours}
                <span className="text-lg font-medium text-ink-muted ml-1">시간</span>
              </p>
            </div>
            {trainingCat && (
              <button
                type="button"
                onClick={() => onOpenCategory(trainingCat.id)}
                className="p-2 rounded-full hover:bg-cream-card text-ink-muted hover:text-ink pressable"
                title="연수 기록 보기"
              >
                <ArrowUpRight className="w-5 h-5" />
              </button>
            )}
          </div>

          {/* Stacked split bar: 직무 / 자율 */}
          <div className="flex h-3 w-full gap-[2px] rounded-full overflow-hidden bg-cream-card">
            {totalHours > 0 &&
              (['직무연수', '자율연수'] as TrainingDivision[]).map((d) => {
                const h = sumHours(d === '직무연수' ? jikmu : jayul);
                if (!h) return null;
                return (
                  <div
                    key={d}
                    title={`${d} ${h}시간`}
                    className="h-full origin-left animate-grow-x"
                    style={{ width: `${(h / totalHours) * 100}%`, background: DIVISION_COLORS[d] }}
                  />
                );
              })}
          </div>

          <div className="space-y-1">
            {(['직무연수', '자율연수'] as TrainingDivision[]).map((d) => {
              const list = d === '직무연수' ? jikmu : jayul;
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => trainingCat && onOpenCategory(trainingCat.id, d)}
                  className="w-full flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 hover:bg-cream-soft pressable text-left"
                >
                  <span className="flex items-center gap-2.5 text-sm font-medium text-ink">
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ background: DIVISION_COLORS[d] }}
                    />
                    {d}
                    <span className="text-ink-soft font-normal">{list.length}건</span>
                  </span>
                  <span className="text-sm font-semibold text-ink tabular-nums">
                    {sumHours(list)}h
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── Recent ─────────────────────────────────────── */}
      <section className="space-y-4">
        <div className="flex items-end justify-between">
          <h2 className="display text-[24px] text-ink">최근 기록</h2>
        </div>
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

/* ───────────────────────── Monthly chart ───────────────────────── */

function MonthlyChart({
  records,
  year,
  onSelectMonth,
}: {
  records: EduRecord[];
  year: number;
  onSelectMonth: (month: number) => void;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const counts = MONTHS.map(
    (m) => records.filter((r) => Number(r.date?.slice(5, 7)) === m).length
  );
  const max = Math.max(1, ...counts);
  const total = counts.reduce((a, b) => a + b, 0);
  const H = 168;

  return (
    <div className="card p-6 lg:col-span-2 space-y-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="eyebrow text-ink-muted">{year}년 월별 활동</p>
          <p className="display text-[40px] text-ink mt-1">
            {total}
            <span className="text-lg font-medium text-ink-muted ml-1">건</span>
          </p>
        </div>
        <p className="text-xs text-ink-muted pt-1 text-right">
          막대를 누르면 그 달의 기록을 볼 수 있어요
        </p>
      </div>

      <div className="relative" onMouseLeave={() => setHover(null)}>
        {/* recessive gridlines */}
        <div className="absolute inset-x-0 top-0 border-t border-dashed border-hairline" style={{ top: 0 }} />
        <div className="absolute inset-x-0 border-t border-hairline" style={{ top: H }} />
        <span className="absolute -top-2 right-0 bg-white pl-1 text-[10px] text-ink-soft tabular-nums">
          {max}
        </span>

        <div className="grid grid-cols-12 gap-1.5 sm:gap-2" style={{ height: H }}>
          {MONTHS.map((m, i) => {
            const c = counts[i];
            const h = c ? Math.max(6, (c / max) * (H - 8)) : 0;
            const active = hover === m;
            return (
              <button
                key={m}
                type="button"
                disabled={!c}
                onMouseEnter={() => setHover(m)}
                onFocus={() => setHover(m)}
                onBlur={() => setHover(null)}
                onClick={() => onSelectMonth(m)}
                className="relative h-full flex items-end justify-center disabled:cursor-default"
                aria-label={`${m}월 ${c}건`}
              >
                {active && c > 0 && (
                  <span className="absolute z-10 -translate-x-1/2 left-1/2 whitespace-nowrap rounded-lg bg-ink px-2.5 py-1.5 text-xs font-medium text-white shadow-lift pointer-events-none"
                    style={{ bottom: h + 8 }}
                  >
                    {m}월 · {c}건
                  </span>
                )}
                <span
                  className="block w-full max-w-[28px] rounded-t-[4px] origin-bottom animate-grow transition-colors"
                  style={{
                    height: h,
                    animationDelay: `${i * 25}ms`,
                    background: active ? '#0a0a0a' : '#1a3a3a',
                    opacity: hover && !active ? 0.45 : 1,
                  }}
                />
              </button>
            );
          })}
        </div>
        <div className="grid grid-cols-12 gap-1.5 sm:gap-2 mt-2">
          {MONTHS.map((m) => (
            <span
              key={m}
              className={`text-center text-[11px] tabular-nums ${
                hover === m ? 'text-ink font-semibold' : 'text-ink-soft'
              }`}
            >
              {m}
            </span>
          ))}
        </div>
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


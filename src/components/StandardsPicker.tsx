import React, { useMemo, useState } from 'react';
import { Check, ChevronDown, Search, X } from 'lucide-react';
import { CURRICULUM_2022_SUBJECTS, SelectedStandard } from '../types/edufolio';
import { ACHIEVEMENT_STANDARDS } from '../data/achievementStandards';

interface StandardsPickerProps {
  subject: string;
  onSubjectChange: (subject: string) => void;
  selected: SelectedStandard[];
  onChange: (next: SelectedStandard[]) => void;
  accent?: 'amber' | 'emerald';
}

/** 교과 선택 → 그 교과의 2022 개정 성취기준을 영역별로 골라 담는 선택기 */
export function StandardsPicker({
  subject,
  onSubjectChange,
  selected,
  onChange,
  accent = 'amber',
}: StandardsPickerProps) {
  const [query, setQuery] = useState('');
  const [openAreas, setOpenAreas] = useState<Record<string, boolean>>({});
  const areas = ACHIEVEMENT_STANDARDS[subject] || [];
  const selectedCodes = useMemo(() => new Set(selected.map((s) => s.code)), [selected]);

  const activeChip =
    accent === 'amber' ? 'bg-amber-500 text-white border-amber-500' : 'bg-emerald-600 text-white border-emerald-600';

  const toggle = (code: string, content: string) => {
    if (selectedCodes.has(code)) onChange(selected.filter((s) => s.code !== code));
    else onChange([...selected, { code, content }].sort((a, b) => a.code.localeCompare(b.code)));
  };

  const q = query.trim();
  const filtered = areas
    .map((a) => ({
      ...a,
      items: q ? a.items.filter((i) => (i.code + i.content + a.area).includes(q)) : a.items,
    }))
    .filter((a) => a.items.length > 0);

  return (
    <div className="space-y-3">
      {/* 1) 교과 */}
      <div>
        <p className="text-xs font-bold text-slate-700 mb-1.5">교과</p>
        <div className="flex flex-wrap gap-1.5">
          {CURRICULUM_2022_SUBJECTS.map((subj) => (
            <button
              key={subj}
              type="button"
              onClick={() => {
                if (subj === subject) return;
                onSubjectChange(subj);
                setQuery('');
                setOpenAreas({});
              }}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                subject === subj ? activeChip : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
              }`}
            >
              {subj}
            </button>
          ))}
        </div>
      </div>

      {/* 2) 선택한 성취기준 */}
      {selected.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-xs font-bold text-slate-700">선택한 성취기준 ({selected.length})</p>
          {selected.map((s) => (
            <div
              key={s.code}
              className="flex items-start gap-2 rounded-xl bg-white border border-slate-200 px-3 py-2 text-xs leading-relaxed"
            >
              <span className="font-bold text-slate-900 shrink-0">{s.code}</span>
              <span className="text-slate-700 flex-1">{s.content}</span>
              <button
                type="button"
                onClick={() => onChange(selected.filter((x) => x.code !== s.code))}
                className="p-0.5 text-slate-400 hover:text-rose-600 shrink-0"
                aria-label={`${s.code} 선택 해제`}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* 3) 성취기준 목록 */}
      {subject && (
        <div className="rounded-xl border border-slate-200 bg-white">
          <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-slate-100">
            <p className="text-xs font-bold text-slate-700">{subject} 성취기준</p>
            {areas.length > 0 && (
              <div className="relative w-44">
                <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="키워드 검색"
                  className="w-full h-8 pl-8 pr-2 rounded-lg border border-slate-200 text-xs focus:outline-none focus:border-slate-500"
                />
              </div>
            )}
          </div>

          {areas.length === 0 ? (
            <p className="px-3 py-4 text-xs text-slate-500">이 교과의 성취기준 데이터가 없습니다.</p>
          ) : filtered.length === 0 ? (
            <p className="px-3 py-4 text-xs text-slate-500">검색 결과가 없습니다.</p>
          ) : (
            <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
              {filtered.map((a) => {
                const open = q ? true : openAreas[a.area] ?? false;
                const count = a.items.filter((i) => selectedCodes.has(i.code)).length;
                return (
                  <div key={a.area}>
                    <button
                      type="button"
                      onClick={() => setOpenAreas((p) => ({ ...p, [a.area]: !open }))}
                      className="w-full flex items-center justify-between gap-2 px-3 py-2.5 text-left hover:bg-slate-50"
                    >
                      <span className="text-xs font-semibold text-slate-800">
                        {a.area}
                        <span className="ml-1.5 text-slate-400 font-normal">{a.items.length}</span>
                        {count > 0 && (
                          <span className="ml-1.5 text-amber-700 font-semibold">· {count}개 선택</span>
                        )}
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`}
                      />
                    </button>
                    {open && (
                      <div className="pb-1.5">
                        {a.items.map((i) => {
                          const on = selectedCodes.has(i.code);
                          return (
                            <button
                              key={i.code}
                              type="button"
                              onClick={() => toggle(i.code, i.content)}
                              className={`w-full flex items-start gap-2.5 px-3 py-2 text-left text-xs leading-relaxed transition-colors ${
                                on ? 'bg-amber-50' : 'hover:bg-slate-50'
                              }`}
                            >
                              <span
                                className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                                  on ? 'bg-slate-900 border-slate-900 text-white' : 'border-slate-300 bg-white'
                                }`}
                              >
                                {on && <Check className="w-3 h-3" />}
                              </span>
                              <span>
                                <span className="font-semibold text-slate-900">{i.code}</span>{' '}
                                <span className="text-slate-700">{i.content}</span>
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
          <p className="px-3 py-1.5 text-[10px] text-slate-400 border-t border-slate-100">
            출처: 교육부 고시 제2022-33호 과학과 교육과정 원문 (데이터: k-curriculum-2022, CC BY 4.0)
          </p>
        </div>
      )}
    </div>
  );
}

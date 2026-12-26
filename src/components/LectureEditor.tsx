import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import {
  AttachmentItem,
  ExternalLinkItem,
  TrainingLecture,
  itemsInLecture,
  replaceInLecture,
} from '../types/edufolio';
import { SmartDropzone } from './SmartDropzone';
import { EMPTY_LINK_DRAFT, LinkDraft, MultiLinkEditor } from './MultiLinkManager';

interface LectureEditorProps {
  lectures: TrainingLecture[];
  setLectures: React.Dispatch<React.SetStateAction<TrainingLecture[]>>;
  attachments: AttachmentItem[];
  setAttachments: React.Dispatch<React.SetStateAction<AttachmentItem[]>>;
  links: ExternalLinkItem[];
  setLinks: React.Dispatch<React.SetStateAction<ExternalLinkItem[]>>;
  linkDrafts: Record<string, LinkDraft>;
  setLinkDrafts: React.Dispatch<React.SetStateAction<Record<string, LinkDraft>>>;
  onMoveAttachment: (id: string, lectureId?: string) => void;
  onPreviewAttachment: (attachments: AttachmentItem[], index: number) => void;
}

const inputClass = 'w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm';

/** 하나의 연수에서 들은 여러 강의를 강의별 메모·파일·링크와 함께 편집한다. */
export function LectureEditor({
  lectures,
  setLectures,
  attachments,
  setAttachments,
  links,
  setLinks,
  linkDrafts,
  setLinkDrafts,
  onMoveAttachment,
  onPreviewAttachment,
}: LectureEditorProps) {
  const patch = (id: string, change: Partial<TrainingLecture>) =>
    setLectures((prev) => prev.map((l) => (l.id === id ? { ...l, ...change } : l)));

  const addLecture = () =>
    setLectures((prev) => [
      ...prev,
      {
        id: `lec_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        title: '',
        date: '',
        instructor: '',
        notes: '',
      },
    ]);

  const removeLecture = (lecture: TrainingLecture, label: string) => {
    const itemCount =
      itemsInLecture(attachments, lectures, lecture.id).length +
      itemsInLecture(links, lectures, lecture.id).length;
    const hasContent = lecture.title.trim() || lecture.notes.trim() || itemCount > 0;
    if (
      hasContent &&
      !window.confirm(
        `'${label}'을(를) 삭제할까요?${itemCount > 0 ? '\n이 강의의 파일과 링크는 공통으로 옮겨집니다.' : ''}`
      )
    )
      return;
    setLectures((prev) => prev.filter((l) => l.id !== lecture.id));
  };

  // 강의 입력칸에서 Enter를 눌러 기록 전체가 저장되는 것을 막는다
  const blockEnter = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.nativeEvent.isComposing) e.preventDefault();
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h4 className="text-xs font-bold text-slate-700">들은 강의</h4>
          <p className="text-[11px] text-slate-500 mt-0.5">
            한 연수에서 여러 강의를 들었다면 강의별로 내용과 자료를 나눠 적으세요.
          </p>
        </div>
        <button
          type="button"
          onClick={addLecture}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-slate-900 text-white text-xs font-semibold shrink-0"
        >
          <Plus className="w-3.5 h-3.5" /> 강의 추가
        </button>
      </div>

      {lectures.map((lecture, idx) => {
        const label = lecture.title.trim() || `강의 ${idx + 1}`;
        const files = itemsInLecture(attachments, lectures, lecture.id);
        return (
          <section
            key={lecture.id}
            aria-label={`강의 ${idx + 1}`}
            className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700">강의 {idx + 1}</span>
              <button
                type="button"
                onClick={() => removeLecture(lecture, label)}
                aria-label={`강의 ${idx + 1} 삭제`}
                className="p-1 text-slate-400 hover:text-rose-600"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              aria-label="강의명"
              value={lecture.title}
              onChange={(e) => patch(lecture.id, { title: e.target.value })}
              onKeyDown={blockEnter}
              placeholder="강의명"
              className={`${inputClass} font-semibold`}
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                aria-label="강사"
                value={lecture.instructor}
                onChange={(e) => patch(lecture.id, { instructor: e.target.value })}
                onKeyDown={blockEnter}
                placeholder="강사 · 소속 (선택)"
                className={inputClass}
              />
              <input
                type="date"
                aria-label="강의 날짜"
                value={lecture.date}
                onChange={(e) => patch(lecture.id, { date: e.target.value })}
                onKeyDown={blockEnter}
                className={inputClass}
              />
            </div>
            <textarea
              rows={3}
              aria-label="강의 내용"
              value={lecture.notes}
              onChange={(e) => patch(lecture.id, { notes: e.target.value })}
              placeholder="이 강의에서 배운 내용"
              className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm"
            />
            <details open={files.length > 0 || undefined}>
              <summary className="cursor-pointer text-xs font-semibold text-slate-700">
                이 강의의 파일{files.length > 0 ? ` (${files.length})` : ' 첨부'}
              </summary>
              <div className="pt-3">
                <SmartDropzone
                  attachments={files}
                  onChange={(next) =>
                    setAttachments((prev) => replaceInLecture(prev, lectures, lecture.id, next))
                  }
                  onPreview={(i) => onPreviewAttachment(files, i)}
                  templateType="training"
                  initialTag="활동지"
                  lectures={lectures}
                  onMove={onMoveAttachment}
                  compact
                />
              </div>
            </details>
            <div>
              <p className="text-xs font-semibold text-slate-700 mb-2">이 강의의 링크</p>
              <MultiLinkEditor
                links={itemsInLecture(links, lectures, lecture.id)}
                onChange={(next) =>
                  setLinks((prev) => replaceInLecture(prev, lectures, lecture.id, next))
                }
                draft={linkDrafts[lecture.id] || EMPTY_LINK_DRAFT}
                onDraftChange={(draft) =>
                  setLinkDrafts((prev) => ({ ...prev, [lecture.id]: draft }))
                }
              />
            </div>
          </section>
        );
      })}
    </div>
  );
}

import React, { useEffect, useState } from 'react';
import {
  Calendar,
  Paperclip,
  History,
  UploadCloud,
  Pin,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Eye,
  Plus,
} from 'lucide-react';
import { AttachmentItem, CategoryItem, EduRecord } from '../types/edufolio';
import { COLOR_PALETTE, DynamicIcon } from '../utils/uiTheme';
import { resolveAttachmentUrl, uploadFileAttachment } from '../services/storageManager';
import { MultiLinkList } from './MultiLinkManager';
import { shortGroupName } from './HomeDashboard';
import { getTagOptions } from './SmartDropzone';

interface RecordCardProps {
  record: EduRecord;
  category: CategoryItem;
  onSelect: () => void;
  onQuickUpdate: () => void;
  onUpdateRecord: (updated: EduRecord) => Promise<void>;
  onPreviewAttachment: (attachments: AttachmentItem[], index: number) => void;
}

export function RecordCard({
  record,
  category,
  onSelect,
  onQuickUpdate,
  onUpdateRecord,
  onPreviewAttachment,
}: RecordCardProps) {
  const [isDragOver, setIsDragOver] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [heroThumb, setHeroThumb] = useState<string | null>(null);

  const pal = COLOR_PALETTE[category?.color || 'indigo'];
  const templateType = category?.templateType || 'custom';
  const latestVersion = record.versionHistory?.[0]?.version || 'v1.0';

  useEffect(() => {
    let active = true;
    async function loadHero() {
      const firstImg = record.attachments.find((a) =>
        a.mimeType.startsWith('image/')
      );
      if (!firstImg) {
        if (active) setHeroThumb(null);
        return;
      }
      if (firstImg.previewDataUrl) {
        if (active) setHeroThumb(firstImg.previewDataUrl);
        return;
      }
      const url = await resolveAttachmentUrl(firstImg);
      if (active) setHeroThumb(url || null);
    }
    loadHero();
    return () => {
      active = false;
    };
  }, [record.attachments]);

  const handleCardDrop = async (fileList: FileList) => {
    const files = Array.from(fileList);
    if (files.length === 0) return;

    setIsUploading(true);
    const uploaded: AttachmentItem[] = [];
    for (const file of files) {
      const att = await uploadFileAttachment(
        file,
        getTagOptions(templateType)[0].value
      );
      uploaded.push(att);
    }

    const updated: EduRecord = {
      ...record,
      attachments: [...record.attachments, ...uploaded],
      updatedAt: new Date().toISOString(),
    };
    await onUpdateRecord(updated);
    setIsUploading(false);
  };

  const successCount = record.attachments.filter((a) => a.tag === '실험성공').length;
  const failCount = record.attachments.filter((a) => a.tag === '실험실패').length;

  return (
    <div
      onDragOver={(e) => {
        if (!e.dataTransfer.types.includes('Files')) return;
        e.preventDefault();
        e.stopPropagation();
        if (!isDragOver) setIsDragOver(true);
      }}
      onDragLeave={(e) => {
        e.preventDefault();
        e.stopPropagation();
        // Ignore leave events fired when moving between child elements (prevents flicker)
        if (e.currentTarget.contains(e.relatedTarget as Node)) return;
        setIsDragOver(false);
      }}
      onDrop={async (e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragOver(false);
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
          await handleCardDrop(e.dataTransfer.files);
        }
      }}
      onClick={onSelect}
      className={`group relative rounded-card bg-white border cursor-pointer flex flex-col overflow-hidden pressable ${
        isDragOver
          ? 'border-ink ring-4 ring-ink/10'
          : 'border-hairline hover:border-slate-300 hover:shadow-lift'
      }`}
    >
      {/* Drag-and-Drop Overlay directly on Card */}
      {isDragOver && (
        <div className="absolute inset-0 z-30 bg-ink/85 flex flex-col items-center justify-center text-white p-6 text-center pointer-events-none">
          <div className="w-12 h-12 rounded-2xl bg-white/15 flex items-center justify-center mb-2.5">
            <UploadCloud className="w-6 h-6 text-white" />
          </div>
          <p className="text-sm font-bold">여기에 파일을 놓아 바로 첨부하세요</p>
        </div>
      )}

      {/* Optional Thumbnail Header */}
      {heroThumb && (
        <div className="relative h-36 w-full bg-cream-card overflow-hidden border-b border-hairline">
          <img
            src={heroThumb}
            alt={record.title}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent" />

          <div className="absolute bottom-2.5 left-3.5 right-3.5 flex items-center justify-between text-white text-xs">
            <div className="flex items-center gap-1.5">
              {successCount > 0 && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-600/90 text-white text-[11px] font-semibold">
                  <CheckCircle2 className="w-3 h-3" /> 성공 {successCount}
                </span>
              )}
              {failCount > 0 && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-600/90 text-white text-[11px] font-semibold">
                  <AlertTriangle className="w-3 h-3" /> 시행착오 {failCount}
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onPreviewAttachment(record.attachments, 0);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/90 hover:bg-white text-ink text-[11px] font-semibold transition-colors"
            >
              <Eye className="w-3 h-3" /> 미리보기
            </button>
          </div>
        </div>
      )}

      {/* Card Body */}
      <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
        <div className="space-y-2.5">
          {/* Top Meta Row */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0 flex-wrap">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold ${pal.feature}`}
              >
                <DynamicIcon name={category?.icon || 'Folder'} className="w-3.5 h-3.5" />
                {category?.name}
              </span>

              {templateType === 'lab' && record.payload.stage && (
                <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 font-bold text-[11px]">
                  {record.payload.stage}
                </span>
              )}

              {templateType === 'training' && record.payload.hours > 0 && (
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-semibold text-[11px] ${
                    record.payload.trainingDivision === '자율연수'
                      ? 'bg-orange-50 text-orange-800'
                      : 'bg-indigo-50 text-indigo-700'
                  }`}
                >
                  <Clock className="w-3 h-3" /> {record.payload.trainingDivision || '직무연수'} · {record.payload.hours}h
                </span>
              )}

              {templateType === 'training' && (record.payload.lectures?.length ?? 0) > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-semibold text-[11px]">
                  강의 {record.payload.lectures?.length}개
                </span>
              )}

              {templateType === 'grad' && (
                <span className="px-2 py-0.5 rounded-full bg-violet-50 text-violet-800 font-semibold text-[11px] truncate max-w-[160px]">
                  {record.payload.gradType || '수업'}
                  {record.payload.gradSemester ? ` · ${record.payload.gradSemester}` : ''}
                </span>
              )}

              {templateType === 'plc' && record.payload.groupName && (
                <span
                  title={record.payload.groupName}
                  className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold text-[11px] truncate max-w-[140px]"
                >
                  {shortGroupName(record.payload.groupName)}
                </span>
              )}

              {(templateType === 'lab' || templateType === 'plc') &&
                record.payload.gradeSubject && (
                  <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-bold text-[11px]">
                    {record.payload.gradeSubject}
                  </span>
                )}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {record.pinned && (
                <Pin className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />
              )}
              <span className="text-xs text-slate-400 font-medium">{record.date}</span>
            </div>
          </div>

          {/* Title */}
          <h3 className="text-base font-semibold tracking-tight text-ink line-clamp-2 leading-snug">
            {record.title}
          </h3>

          {/* Summary */}
          {record.summary && (
            <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
              {record.summary}
            </p>
          )}
        </div>

        {/* Footer: Links + Attachments & Version */}
        <div className="space-y-2.5 pt-3 border-t border-hairline-soft">
          {record.links?.length > 0 && (
            <div onClick={(e) => e.stopPropagation()}>
              <MultiLinkList links={record.links.slice(0, 2)} compact />
            </div>
          )}

          <div className="flex items-center justify-between text-xs text-slate-500">
            <div className="flex items-center gap-3 font-medium">
              <span className="inline-flex items-center gap-1">
                <Paperclip className="w-3.5 h-3.5 text-slate-400" />
                파일 {record.attachments.length}
              </span>
              {templateType !== 'training' && (
                <span className="inline-flex items-center gap-1">
                  <History className="w-3.5 h-3.5 text-slate-400" />
                  {latestVersion}
                </span>
              )}
            </div>

            {templateType !== 'training' && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onQuickUpdate();
                }}
                className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-cream-card hover:bg-ink text-ink hover:text-white text-xs font-semibold transition-colors"
              >
                <Plus className="w-3.5 h-3.5" /> 업데이트
              </button>
            )}
          </div>

          {isUploading && (
            <div className="text-[11px] font-bold text-ink-muted text-center">
              파일 첨부 중...
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

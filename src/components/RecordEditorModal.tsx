import React, { useEffect, useState } from 'react';
import {
  X,
  Plus,
  Trash2,
  FlaskConical,
  GraduationCap,
  Users,
  Sparkles,
  Pin,
  BookOpen,
  CheckSquare,
  Square,
  Paperclip,
  Link2,
} from 'lucide-react';
import {
  AttachmentItem,
  CategoryItem,
  ChecklistItem,
  CURRICULUM_2022_SUBJECTS,
  EduRecord,
  ExternalLinkItem,
  GRAD_RECORD_TYPES,
  GradRecordType,
  LabStage,
  SelectedStandard,
  TrialLog,
  TRAINING_TYPES,
  TrainingDivision,
  TrainingLecture,
  TrainingType,
  itemsInLecture,
  replaceInLecture,
  normalizeTrainingType,
} from '../types/edufolio';
import { SmartDropzone, getTagOptions } from './SmartDropzone';
import { StandardsPicker } from './StandardsPicker';
import { ACHIEVEMENT_STANDARDS } from '../data/achievementStandards';
import { LectureEditor } from './LectureEditor';
import { EMPTY_LINK_DRAFT, LinkDraft, MultiLinkEditor, withLinkDraft } from './MultiLinkManager';
import {
  getSavedPlcGroups,
  savePlcGroups,
  uploadFileAttachment,
} from '../services/storageManager';

interface RecordEditorModalProps {
  categories: CategoryItem[];
  initialCategoryId: string;
  editingRecord?: EduRecord | null;
  onSave: (record: EduRecord) => Promise<void>;
  onPreviewAttachment: (attachments: AttachmentItem[], index: number) => void;
  onClose: () => void;
}

const LAB_STAGES: LabStage[] = ['아이디어', '예비실험', '수정보완', '완성/수업적용'];

export function RecordEditorModal({
  categories,
  initialCategoryId,
  editingRecord,
  onSave,
  onPreviewAttachment,
  onClose,
}: RecordEditorModalProps) {
  const [categoryId, setCategoryId] = useState(
    editingRecord?.categoryId || initialCategoryId || 'lab'
  );
  const [title, setTitle] = useState(editingRecord?.title || '');
  const [date, setDate] = useState(
    editingRecord?.date || new Date().toISOString().slice(0, 10)
  );
  const [tagsInput, setTagsInput] = useState(
    editingRecord?.tags?.join(', ') || ''
  );
  const [summary, setSummary] = useState(editingRecord?.summary || '');
  const [pinned, setPinned] = useState(editingRecord?.pinned || false);

  // 1. Training Payload (직무연수 vs 자율연수 구분 포함)
  const [trainingDivision, setTrainingDivision] = useState<TrainingDivision>(
    editingRecord?.payload?.trainingDivision || '직무연수'
  );
  const [institution, setInstitution] = useState(
    editingRecord?.payload?.institution || ''
  );
  const [hours, setHours] = useState<number>(
    editingRecord?.payload?.hours ?? 15
  );
  const [trainingType, setTrainingType] = useState<TrainingType>(
    normalizeTrainingType(editingRecord?.payload?.trainingType)
  );
  const [keyLearnings, setKeyLearnings] = useState(
    editingRecord?.payload?.keyLearnings || ''
  );
  const [classroomIdeas, setClassroomIdeas] = useState(
    editingRecord?.payload?.classroomIdeas || ''
  );

  const [lectures, setLectures] = useState<TrainingLecture[]>(
    editingRecord?.payload?.lectures || []
  );
  const [lectureLinkDrafts, setLectureLinkDrafts] = useState<Record<string, LinkDraft>>({});

  // 2. PLC Payload (신과람 & 추가/삭제 가능한 교학공 프리셋 선택)
  const [plcGroups, setPlcGroups] = useState<string[]>(getSavedPlcGroups());
  const [groupName, setGroupName] = useState(
    editingRecord?.payload?.groupName || getSavedPlcGroups()[0] || '신과람 (신나는 과학을 만드는 사람들)'
  );
  const [newPlcGroupName, setNewPlcGroupName] = useState('');
  const [participants, setParticipants] = useState(
    editingRecord?.payload?.participants || ''
  );
  const [topic, setTopic] = useState(editingRecord?.payload?.topic || '');
  const [sharedContent, setSharedContent] = useState(
    editingRecord?.payload?.sharedContent || ''
  );
  const [meetingMinutes, setMeetingMinutes] = useState(
    editingRecord?.payload?.meetingMinutes || ''
  );

  // 3. Lab Payload (2022 개정 교육과정 화학/통합과학/과탐실 교과 선택)
  const [gradeSubject, setGradeSubject] = useState(
    editingRecord?.payload?.gradeSubject || '화학'
  );
  const [unitName, setUnitName] = useState(
    editingRecord?.payload?.unitName || ''
  );
  const [stage, setStage] = useState<LabStage>(
    editingRecord?.payload?.stage || '예비실험'
  );
  const [hypothesis, setHypothesis] = useState(
    editingRecord?.payload?.hypothesis || ''
  );
  // 준비물 체크리스트 (예전 기본 예시 항목은 제외하고 불러옴)
  const [materialsChecklist, setMaterialsChecklist] = useState<ChecklistItem[]>(
    (editingRecord?.payload?.materialsChecklist || []).filter(
      (m) => m.text !== '주요 시약 및 센서 장비 점검'
    )
  );
  const [newMaterialText, setNewMaterialText] = useState('');

  const handleAddChecklistItem = () => {
    const text = newMaterialText.trim();
    if (!text) return;
    setMaterialsChecklist((prev) => [
      ...prev,
      { id: `chk_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`, text, checked: false },
    ]);
    setNewMaterialText('');
  };
  const [achievementStandards, setAchievementStandards] = useState<SelectedStandard[]>(
    editingRecord?.payload?.achievementStandards || []
  );
  const [trialLogs, setTrialLogs] = useState<TrialLog[]>(editingRecord?.payload?.trialLogs || []);
  const [procedure, setProcedure] = useState(
    editingRecord?.payload?.procedure || ''
  );
  const [observationsData, setObservationsData] = useState(
    editingRecord?.payload?.observationsData || ''
  );
  const [trialAndErrorNotes, setTrialAndErrorNotes] = useState(
    editingRecord?.payload?.trialAndErrorNotes || ''
  );
  const [improvementTips, setImprovementTips] = useState(
    editingRecord?.payload?.improvementTips || ''
  );
  const [safetyNotes, setSafetyNotes] = useState(
    editingRecord?.payload?.safetyNotes || ''
  );

  // 4. Custom Payload
  const [organizationOrRole, setOrganizationOrRole] = useState(
    editingRecord?.payload?.organizationOrRole || ''
  );
  const [status, setStatus] = useState<LabStage>(
    editingRecord?.payload?.status || '완성/수업적용'
  );
  const [keyPoints, setKeyPoints] = useState(
    editingRecord?.payload?.keyPoints || ''
  );
  const [outcomes, setOutcomes] = useState(
    editingRecord?.payload?.outcomes || ''
  );

  // 5. Graduate Study Payload (대학원 학습)
  const [gradSchool, setGradSchool] = useState(
    editingRecord?.payload?.gradSchool || localStorage.getItem('edufolio_grad_school') || ''
  );
  const [gradMajor, setGradMajor] = useState(
    editingRecord?.payload?.gradMajor || localStorage.getItem('edufolio_grad_major') || ''
  );
  const [gradSemester, setGradSemester] = useState(
    editingRecord?.payload?.gradSemester ||
      `${new Date().getFullYear()}-${new Date().getMonth() < 7 ? 1 : 2}학기`
  );
  const [gradType, setGradType] = useState<GradRecordType>(
    editingRecord?.payload?.gradType || '수업'
  );
  const [courseName, setCourseName] = useState(editingRecord?.payload?.courseName || '');
  const [professor, setProfessor] = useState(editingRecord?.payload?.professor || '');
  const [credits, setCredits] = useState<number>(editingRecord?.payload?.credits ?? 0);
  const [studyNotes, setStudyNotes] = useState(editingRecord?.payload?.studyNotes || '');
  const [applicationNotes, setApplicationNotes] = useState(
    editingRecord?.payload?.applicationNotes || ''
  );

  // Attachments & Links
  const [attachments, setAttachments] = useState<AttachmentItem[]>(
    editingRecord?.attachments || []
  );
  const [links, setLinks] = useState<ExternalLinkItem[]>(
    editingRecord?.links || []
  );
  const [pasteToast, setPasteToast] = useState<string | null>(null);
  const [showFiles, setShowFiles] = useState(false);
  const [linkDraft, setLinkDraft] = useState(EMPTY_LINK_DRAFT);
  const [showLinks, setShowLinks] = useState(Boolean(editingRecord?.links?.length));

  const selectedCategory =
    categories.find((c) => c.id === categoryId) || categories[0];
  const templateType = selectedCategory?.templateType || 'custom';

  // 강의가 있는 연수에서는 아래쪽 파일·링크 영역이 '공통' 자료만 다룬다
  const activeLectures = templateType === 'training' ? lectures : [];
  const commonAttachments = itemsInLecture(attachments, activeLectures);
  const commonLinks = itemsInLecture(links, activeLectures);
  const commonLabel = activeLectures.length > 0 ? '공통 ' : '';
  const moveAttachment = (id: string, lectureId?: string) =>
    setAttachments((prev) => prev.map((a) => (a.id === id ? { ...a, lectureId } : a)));

  // Support Ctrl+V / Cmd+V clipboard image/file paste directly inside the editor modal
  useEffect(() => {
    const handlePaste = async (e: ClipboardEvent) => {
      if (!e.clipboardData || !e.clipboardData.files.length) return;
      const files = Array.from(e.clipboardData.files);
      if (files.length === 0) return;

      setPasteToast(`클립보드에서 이미지/파일 ${files.length}개 붙여넣기 업로드 중...`);
      const uploaded: AttachmentItem[] = [];
      for (const f of files) {
        const namedFile =
          f.name && f.name !== 'image.png'
            ? f
            : new File(
                [f],
                `캡처이미지_${new Date().toISOString().slice(11, 19).replace(/:/g, '')}.png`,
                { type: f.type || 'image/png' }
              );
        const att = await uploadFileAttachment(
          namedFile,
          getTagOptions(templateType)[0].value
        );
        uploaded.push(att);
      }
      setAttachments((prev) => [...prev, ...uploaded]);
      setShowFiles(true);
      setPasteToast(`✓ 클립보드 파일 ${uploaded.length}개가 즉시 첨부되었습니다!`);
      setTimeout(() => setPasteToast(null), 3000);
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [templateType]);

  const handleAddPlcGroup = () => {
    const trimmed = newPlcGroupName.trim();
    if (!trimmed) return;
    if (!plcGroups.includes(trimmed)) {
      const next = [...plcGroups, trimmed];
      setPlcGroups(next);
      savePlcGroups(next);
    }
    setGroupName(trimmed);
    setNewPlcGroupName('');
  };

  const handleRemovePlcGroup = (target: string) => {
    if (target.includes('신과람')) {
      alert('매년 참여하시는 기본 연구회(신과람)는 고정 항목입니다.');
      return;
    }
    const next = plcGroups.filter((g) => g !== target);
    setPlcGroups(next);
    savePlcGroups(next);
    if (groupName === target) {
      setGroupName(next[0] || '신과람 (신나는 과학을 만드는 사람들)');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const parsedYear = parseInt(date.slice(0, 4), 10) || new Date().getFullYear();
    const parsedTags = tagsInput
      .split(',')
      .map((t) => t.trim().replace(/^#/, ''))
      .filter(Boolean);

    const nowIso = new Date().toISOString();
    let finalLinks = withLinkDraft(links, linkDraft);
    for (const lecture of activeLectures) {
      const draft = lectureLinkDrafts[lecture.id];
      if (!draft) continue;
      const own = itemsInLecture(finalLinks, lectures, lecture.id);
      finalLinks = replaceInLecture(finalLinks, lectures, lecture.id, withLinkDraft(own, draft));
    }
    // 아무것도 적지 않은 강의는 빼고, 제목만 빠졌으면 순번으로 채운다
    const finalLectures = lectures
      .filter(
        (l) =>
          [l.title, l.instructor, l.notes, l.date].some((v) => v.trim()) ||
          [...attachments, ...finalLinks].some((i) => i.lectureId === l.id)
      )
      .map((l, i) => ({ ...l, title: l.title.trim() || `강의 ${i + 1}` }));
    const record: EduRecord = {
      id:
        editingRecord?.id ||
        `rec_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      categoryId,
      title: title.trim(),
      date,
      year: parsedYear,
      tags: parsedTags,
      summary: summary.trim(),
      pinned,
      payload: {
        trainingDivision,
        institution,
        hours: Number(hours) || 0,
        trainingType,
        keyLearnings,
        classroomIdeas,
        lectures: finalLectures,
        certificateAttached: attachments.some((a) => a.tag === '이수증'),
        groupName,
        participants,
        topic,
        sharedContent,
        meetingMinutes,
        gradeSubject,
        stage,
        hypothesis,
        achievementStandards,
        trialLogs: trialLogs.filter((t) => t.content.trim() || t.label.trim()),
        unitName:
          achievementStandards.length > 0
            ? Array.from(
                new Set(
                  achievementStandards
                    .map((st) =>
                      (ACHIEVEMENT_STANDARDS[gradeSubject] || []).find((ar) =>
                        ar.items.some((i) => i.code === st.code)
                      )?.area
                    )
                    .filter(Boolean)
                )
              ).join(', ')
            : unitName,
        materialsChecklist,
        procedure,
        observationsData,
        trialAndErrorNotes,
        improvementTips,
        safetyNotes,
        organizationOrRole,
        status,
        keyPoints,
        outcomes,
        gradSchool,
        gradMajor,
        gradSemester,
        gradType,
        courseName,
        professor,
        credits: Number(credits) || 0,
        studyNotes,
        applicationNotes,
      },
      attachments,
      links: finalLinks,
      versionHistory: editingRecord?.versionHistory?.length
        ? editingRecord.versionHistory
        : [
            {
              id: `ver_${Date.now()}`,
              version: 'v1.0',
              date,
              note: '최초 기록 작성 및 파일 아카이브 등록',
              attachments: [...attachments],
              links: [...finalLinks],
            },
          ],
      createdAt: editingRecord?.createdAt || nowIso,
      updatedAt: nowIso,
    };

    if (templateType === 'grad') {
      // Remember school/major so the next graduate record is pre-filled
      if (gradSchool) localStorage.setItem('edufolio_grad_school', gradSchool);
      if (gradMajor) localStorage.setItem('edufolio_grad_major', gradMajor);
    }

    await onSave(record);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-3 sm:p-6 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-4xl w-full overflow-hidden my-auto max-h-[92vh] flex flex-col animate-fade-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            {templateType === 'lab' ? (
              <FlaskConical className="w-5 h-5 text-amber-400" />
            ) : templateType === 'training' ? (
              <GraduationCap className="w-5 h-5 text-indigo-400" />
            ) : templateType === 'plc' ? (
              <Users className="w-5 h-5 text-emerald-400" />
            ) : templateType === 'grad' ? (
              <BookOpen className="w-5 h-5 text-violet-300" />
            ) : (
              <Sparkles className="w-5 h-5 text-rose-400" />
            )}
            <div>
              <h2 className="font-bold text-base sm:text-lg">
                {editingRecord?.title ? '기록 수정' : '새 기록'}
              </h2>
              <p className="text-xs text-slate-400">
                파일은 끌어다 놓거나 Ctrl+V로 바로 첨부할 수 있어요.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {pasteToast && (
          <div className="bg-indigo-600 text-white text-xs font-bold px-6 py-2 text-center animate-pulse">
            {pasteToast}
          </div>
        )}

        {/* Scrollable Form Body */}
        <form
          onSubmit={handleSubmit}
          className="p-6 space-y-6 overflow-y-auto flex-1"
        >
          {/* Common Top Section */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-200">
            <div className="sm:col-span-4">
              <label className="block text-xs font-bold text-slate-700 mb-1">
                활동 카테고리 *
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold focus:border-indigo-600 focus:outline-none"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-5">
              <label className="block text-xs font-bold text-slate-700 mb-1">
                활동 일자 / 기준일 *
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-3 flex items-end">
              <button
                type="button"
                onClick={() => setPinned(!pinned)}
                className={`w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold transition ${
                  pinned
                    ? 'bg-amber-50 border-amber-300 text-amber-800'
                    : 'bg-white border-slate-300 text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Pin className="w-3.5 h-3.5" />
                {pinned ? '상단 고정됨 ★' : '상단 고정하기'}
              </button>
            </div>

            <div className="sm:col-span-12">
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {templateType === 'training'
                  ? '연수명 *'
                  : templateType === 'grad'
                  ? '제목 (무엇을 공부했나요?) *'
                  : templateType === 'plc'
                  ? '모임 주제 *'
                  : templateType === 'lab'
                  ? '자료 · 실험명 *'
                  : '제목 *'}
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  templateType === 'training'
                    ? '예: AI·디지털 센서 활용 탐구실험 직무연수'
                    : templateType === 'grad'
                    ? '예: 과학교육론 — 개념변화 학습 모형 정리'
                    : templateType === 'plc'
                    ? '예: 11월 정기 모임 - 탐구 실험 루브릭 나눔'
                    : '예: 산화·환원 SSC 한천 젤 전기분해 실험 키트 개발'
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold focus:border-indigo-600 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-12">
              <label className="block text-xs font-bold text-slate-700 mb-1">
                핵심 한 줄 요약
              </label>
              <input
                type="text"
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="카드 목록에 표시될 핵심 요약 내용을 입력하세요"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-indigo-600 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-12">
              <label className="block text-xs font-bold text-slate-700 mb-1">
                검색 태그 (쉼표로 구분)
              </label>
              <input
                type="text"
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                placeholder="예: 화학, 통합과학1, 과탐실1, MBL센서, 예비실험완료"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-indigo-600 focus:outline-none"
              />
            </div>
          </div>

          {/* ================================================================
              1. 직무·자율 연수 (Training) 특화 섹션 - 직무 vs 자율 선택 버튼 포함!
             ================================================================ */}
          {templateType === 'training' && (
            <div className="space-y-4 p-5 rounded-2xl border border-indigo-200 bg-indigo-50/30">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-indigo-950 flex items-center gap-2">
                  <GraduationCap className="w-4 h-4 text-indigo-600" />
                  직무·자율 연수 상세 정보
                </h3>

                {/* 직무연수 vs 자율연수 구분 토글 */}
                <div className="flex items-center gap-1.5 bg-white p-1 rounded-xl border border-indigo-200">
                  {(['직무연수', '자율연수'] as TrainingDivision[]).map((div) => (
                    <button
                      key={div}
                      type="button"
                      onClick={() => setTrainingDivision(div)}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-extrabold transition ${
                        trainingDivision === div
                          ? div === '직무연수'
                            ? 'bg-[#00806a] text-white'
                            : 'bg-[#e8743a] text-white'
                          : 'text-slate-600 hover:bg-indigo-50'
                      }`}
                    >
                      {div}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    연수 기관
                  </label>
                  <input
                    type="text"
                    value={institution}
                    onChange={(e) => setInstitution(e.target.value)}
                    placeholder="예: 서울특별시교육청융합과학교육원"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    이수 시간 (시간)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={0.5}
                    value={hours}
                    onChange={(e) => setHours(parseFloat(e.target.value) || 0)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-bold text-indigo-700"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    연수 형태
                  </label>
                  <select
                    value={trainingType}
                    onChange={(e) => setTrainingType(e.target.value as TrainingType)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    {TRAINING_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {type}연수
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  핵심 배움 요약
                </label>
                <textarea
                  rows={3}
                  value={keyLearnings}
                  onChange={(e) => setKeyLearnings(e.target.value)}
                  placeholder="연수에서 배운 핵심 내용과 인사이트를 기록하세요"
                  className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  수업 적용 아이디어
                </label>
                <textarea
                  rows={3}
                  value={classroomIdeas}
                  onChange={(e) => setClassroomIdeas(e.target.value)}
                  placeholder="실제 화학/통합과학 수업이나 실험 수행평가에 어떻게 적용할지 적어보세요"
                  className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm"
                />
              </div>

              <LectureEditor
                lectures={lectures}
                setLectures={setLectures}
                attachments={attachments}
                setAttachments={setAttachments}
                links={links}
                setLinks={setLinks}
                linkDrafts={lectureLinkDrafts}
                setLinkDrafts={setLectureLinkDrafts}
                onMoveAttachment={moveAttachment}
                onPreviewAttachment={onPreviewAttachment}
              />
            </div>
          )}

          {/* ================================================================
              2. 연구회 · 교학공 (PLC) 특화 섹션 - 신과람 고정 + 교학공 이름 추가/삭제 선택기
             ================================================================ */}
          {templateType === 'plc' && (
            <div className="space-y-4 p-5 rounded-2xl border border-emerald-200 bg-emerald-50/30">
              <h3 className="text-sm font-bold text-emerald-950 flex items-center gap-2">
                <Users className="w-4 h-4 text-emerald-600" />
                연구회(신과람) · 교사학습공동체 활동 기록
              </h3>

              {/* 연구회 / 교학공 원클릭 선택 및 추가/제거 매니저 */}
              <div className="bg-white p-4 rounded-xl border border-emerald-200/90 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-extrabold text-slate-800">
                    연구회 / 교학공 선택 (클릭하여 선택 · 매년 바뀌는 교학공을 추가/삭제하세요)
                  </label>
                  <span className="text-[11px] font-bold text-emerald-700">
                    선택됨: {groupName}
                  </span>
                </div>

                {/* Preset Pills */}
                <div className="flex flex-wrap gap-2">
                  {plcGroups.map((grp) => {
                    const isSelected = groupName === grp;
                    const isSingwaram = grp.includes('신과람');
                    return (
                      <div
                        key={grp}
                        className={`inline-flex items-center rounded-xl border text-xs font-bold transition overflow-hidden ${
                          isSelected
                            ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-emerald-50'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setGroupName(grp)}
                          className="px-3 py-1.5 text-left"
                        >
                          {isSingwaram ? `★ ${grp}` : grp}
                        </button>
                        {!isSingwaram && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRemovePlcGroup(grp);
                            }}
                            className={`px-2 py-1.5 border-l transition ${
                              isSelected
                                ? 'border-emerald-500 text-emerald-100 hover:bg-emerald-700 hover:text-white'
                                : 'border-slate-200 text-slate-400 hover:bg-rose-50 hover:text-rose-600'
                            }`}
                            title="이 교학공 이름 목록에서 제거"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Add new PLC group input */}
                <div className="flex gap-2 pt-1">
                  <input
                    type="text"
                    value={newPlcGroupName}
                    onChange={(e) => setNewPlcGroupName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddPlcGroup();
                      }
                    }}
                    placeholder="새 교학공/연구회 이름 추가 (예: 2026 에듀테크 화학 교학공)"
                    className="flex-1 rounded-xl border border-slate-300 px-3 py-1.5 text-xs sm:text-sm focus:border-emerald-600 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleAddPlcGroup}
                    className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shrink-0"
                  >
                    + 목록에 추가
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    선택된 모임명 (직접 수정도 가능)
                  </label>
                  <input
                    type="text"
                    value={groupName}
                    onChange={(e) => setGroupName(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-bold text-emerald-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    참여 교사
                  </label>
                  <input
                    type="text"
                    value={participants}
                    onChange={(e) => setParticipants(e.target.value)}
                    placeholder="예: 신과람 화학분과 교사 8명"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  모임 연구 주제
                </label>
                <input
                  type="text"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="예: 2022 개정 화학 반응의 세계 SSC 키트 공동 개발"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                />
              </div>

              {/* 관련 교과 → 성취기준 (선택) */}
              <div className="bg-white/70 p-4 rounded-xl border border-emerald-200/90">
                <StandardsPicker
                  subject={gradeSubject}
                  onSubjectChange={(subj) => {
                    setGradeSubject(subj);
                    setAchievementStandards([]);
                  }}
                  selected={achievementStandards}
                  onChange={setAchievementStandards}
                  accent="emerald"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  공동 연구 및 수업 나눔 내용
                </label>
                <textarea
                  rows={3}
                  value={sharedContent}
                  onChange={(e) => setSharedContent(e.target.value)}
                  placeholder="선생님들과 나눈 수업 사례, 실험 팁, 피드백 내용을 기록하세요"
                  className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  회의록 및 차기 일정
                </label>
                <textarea
                  rows={3}
                  value={meetingMinutes}
                  onChange={(e) => setMeetingMinutes(e.target.value)}
                  placeholder="결정 사항, 역할 분담, 다음 모임 일정을 정리하세요"
                  className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm"
                />
              </div>
            </div>
          )}

          {/* ================================================================
              3. 교육자료 개발 - 실험 중심 (2022 개정 교육과정 화학/통합과학/과탐실 버튼 선택)
             ================================================================ */}
          {templateType === 'lab' && (
            <div className="space-y-4 p-5 rounded-2xl border border-amber-200 bg-amber-50/30">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-amber-950 flex items-center gap-2">
                  <FlaskConical className="w-4 h-4 text-amber-600" />
                  실험 중심 교육자료 개발 (2022 개정 교육과정)
                </h3>

                {/* Stage Pill Selector */}
                <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-amber-200">
                  {LAB_STAGES.map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStage(st)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${
                        stage === st
                          ? 'bg-amber-600 text-white shadow-sm'
                          : 'text-slate-600 hover:bg-amber-50'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              {/* 교과 → 성취기준 선택 (실험 목표 대신 성취기준이 기록됨) */}
              <div className="bg-white/70 p-4 rounded-xl border border-amber-200/80">
                <StandardsPicker
                  subject={gradeSubject}
                  onSubjectChange={(subj) => {
                    setGradeSubject(subj);
                    setAchievementStandards([]);
                  }}
                  selected={achievementStandards}
                  onChange={setAchievementStandards}
                />
              </div>

              {/* 준비물 체크리스트 */}
              <div className="bg-white/70 p-4 rounded-xl border border-amber-200/80 space-y-2.5">
                <label className="block text-xs font-bold text-slate-700">준비물 · 시약 체크리스트</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newMaterialText}
                    onChange={(e) => setNewMaterialText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddChecklistItem();
                      }
                    }}
                    placeholder="준비물 입력 후 Enter (예: 0.1M 황산 구리 수용액, 아연판)"
                    className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                  />
                  <button
                    type="button"
                    onClick={handleAddChecklistItem}
                    className="inline-flex items-center gap-1 px-3.5 rounded-xl bg-slate-900 text-white text-xs font-semibold shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" /> 추가
                  </button>
                </div>
                {materialsChecklist.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {materialsChecklist.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white border border-slate-200 text-sm"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setMaterialsChecklist((prev) =>
                              prev.map((m) => (m.id === item.id ? { ...m, checked: !m.checked } : m))
                            )
                          }
                          className="flex items-center gap-2 flex-1 text-left"
                        >
                          {item.checked ? (
                            <CheckSquare className="w-4 h-4 text-emerald-600 shrink-0" />
                          ) : (
                            <Square className="w-4 h-4 text-slate-400 shrink-0" />
                          )}
                          <span className={item.checked ? 'line-through text-slate-400' : 'text-slate-800'}>
                            {item.text}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setMaterialsChecklist((prev) => prev.filter((m) => m.id !== item.id))}
                          className="p-0.5 text-slate-400 hover:text-rose-600"
                          aria-label={`${item.text} 삭제`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">실험 절차</label>
                <textarea
                  rows={4}
                  value={procedure}
                  onChange={(e) => setProcedure(e.target.value)}
                  placeholder={'1. 시료 준비\n2. 변인 통제 조건\n3. 측정 및 기록 방법'}
                  className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-emerald-800 mb-1">
                  ✓ 성공한 실험 결과 · 데이터
                </label>
                <textarea
                  rows={4}
                  value={observationsData}
                  onChange={(e) => setObservationsData(e.target.value)}
                  placeholder="최종적으로 성공한 조건과 측정값, 관찰 결과를 기록하세요"
                  className="w-full rounded-xl border border-emerald-200 bg-white p-3 text-sm"
                />
              </div>

              {/* 시행착오: 성공 이전의 시도들을 차수별로 */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold text-rose-700">
                    시행착오 기록 (성공 이전의 시도 · 데이터)
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setTrialLogs([
                        ...trialLogs,
                        {
                          id: `trial_${Date.now()}`,
                          label: `${trialLogs.length + 1}차 시도`,
                          date: new Date().toISOString().slice(0, 10),
                          content: '',
                        },
                      ])
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white border border-rose-200 text-rose-700 text-xs font-semibold hover:bg-rose-50"
                  >
                    <Plus className="w-3.5 h-3.5" /> 시도 추가
                  </button>
                </div>
                {trialLogs.length === 0 && (
                  <p className="text-xs text-slate-500 px-1">
                    성공하기 전의 예비실험 조건, 측정값, 실패 원인 등을 차수별로 남겨 두세요.
                  </p>
                )}
                {trialLogs.map((t, idx) => (
                  <div key={t.id} className="rounded-xl border border-rose-200 bg-white p-3 space-y-2">
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={t.label}
                        onChange={(e) =>
                          setTrialLogs(trialLogs.map((x) => (x.id === t.id ? { ...x, label: e.target.value } : x)))
                        }
                        className="w-32 rounded-lg border border-slate-200 px-2 py-1 text-xs font-semibold"
                      />
                      <input
                        type="date"
                        value={t.date}
                        onChange={(e) =>
                          setTrialLogs(trialLogs.map((x) => (x.id === t.id ? { ...x, date: e.target.value } : x)))
                        }
                        className="rounded-lg border border-slate-200 px-2 py-1 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => setTrialLogs(trialLogs.filter((x) => x.id !== t.id))}
                        className="ml-auto p-1 text-slate-400 hover:text-rose-600"
                        aria-label={`${idx + 1}번째 시도 삭제`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <textarea
                      rows={3}
                      value={t.content}
                      onChange={(e) =>
                        setTrialLogs(trialLogs.map((x) => (x.id === t.id ? { ...x, content: e.target.value } : x)))
                      }
                      placeholder="이때의 조건, 측정 데이터, 결과와 실패 원인"
                      className="w-full rounded-lg border border-slate-200 p-2.5 text-sm"
                    />
                  </div>
                ))}
                {trialAndErrorNotes && (
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      이전에 작성한 시행착오 메모
                    </label>
                    <textarea
                      rows={3}
                      value={trialAndErrorNotes}
                      onChange={(e) => setTrialAndErrorNotes(e.target.value)}
                      className="w-full rounded-xl border border-rose-200 bg-white p-3 text-sm"
                    />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">수업 적용 팁</label>
                  <textarea
                    rows={3}
                    value={improvementTips}
                    onChange={(e) => setImprovementTips(e.target.value)}
                    placeholder="학생 실험 성공률을 높이는 노하우"
                    className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">안전 주의사항</label>
                  <textarea
                    rows={3}
                    value={safetyNotes}
                    onChange={(e) => setSafetyNotes(e.target.value)}
                    placeholder="시약 취급, 폐수 처리, 화상·유리기구 주의"
                    className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm"
                  />
                </div>
              </div>
            </div>
          )}

          {/* ================================================================
              4. 자유 확장 카테고리 (Custom) 섹션
             ================================================================ */}
          {templateType === 'custom' && (
            <div className="space-y-4 p-5 rounded-2xl border border-violet-200 bg-violet-50/30">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-violet-950 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-violet-600" />
                  {selectedCategory?.name} 상세 기록
                </h3>
                <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-violet-200">
                  {LAB_STAGES.map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStatus(st)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${
                        status === st
                          ? 'bg-violet-600 text-white shadow-sm'
                          : 'text-slate-600 hover:bg-violet-50'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  주관 기관 / 담당 역할 / 참여 대상
                </label>
                <input
                  type="text"
                  value={organizationOrRole}
                  onChange={(e) => setOrganizationOrRole(e.target.value)}
                  placeholder="예: 과학전람회 지도교사 / 에듀테크 선도교사단 컨설턴트"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  주요 활동 내용
                </label>
                <textarea
                  rows={3}
                  value={keyPoints}
                  onChange={(e) => setKeyPoints(e.target.value)}
                  placeholder="주요 추진 내용과 과정을 상세히 기록하세요"
                  className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  산출물 성과 및 향후 계획
                </label>
                <textarea
                  rows={3}
                  value={outcomes}
                  onChange={(e) => setOutcomes(e.target.value)}
                  placeholder="활동 성과, 수상/발표 내역, 추후 보완할 점을 기록하세요"
                  className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm"
                />
              </div>
            </div>
          )}

          {/* ================================================================
              5. 대학원 학습 (Graduate Study) 섹션
             ================================================================ */}
          {templateType === 'grad' && (
            <div className="space-y-4 p-5 rounded-2xl border border-violet-200 bg-violet-50/40">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-violet-950 flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-violet-600" />
                  대학원 학습 기록
                </h3>
                <div className="flex flex-wrap items-center gap-1 bg-white p-1 rounded-xl border border-violet-200">
                  {GRAD_RECORD_TYPES.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setGradType(t)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                        gradType === t
                          ? 'bg-violet-600 text-white'
                          : 'text-slate-600 hover:bg-violet-50'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">대학원</label>
                  <input
                    type="text"
                    value={gradSchool}
                    onChange={(e) => setGradSchool(e.target.value)}
                    placeholder="예: ○○대학교 교육대학원"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">전공 / 과정</label>
                  <input
                    type="text"
                    value={gradMajor}
                    onChange={(e) => setGradMajor(e.target.value)}
                    placeholder="예: 화학교육 전공 (석사)"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                <div className="sm:col-span-5">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {gradType === '논문·연구' ? '논문 / 연구 주제' : '과목명 · 세미나명'}
                  </label>
                  <input
                    type="text"
                    value={courseName}
                    onChange={(e) => setCourseName(e.target.value)}
                    placeholder={gradType === '논문·연구' ? '예: 고등학생 화학 반응 오개념 연구' : '예: 과학교육론 특강'}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="block text-xs font-bold text-slate-700 mb-1">학기</label>
                  <input
                    type="text"
                    value={gradSemester}
                    onChange={(e) => setGradSemester(e.target.value)}
                    placeholder="2026-1학기"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">교수</label>
                  <input
                    type="text"
                    value={professor}
                    onChange={(e) => setProfessor(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">학점</label>
                  <input
                    type="number"
                    min={0}
                    step={1}
                    value={credits}
                    onChange={(e) => setCredits(parseFloat(e.target.value) || 0)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">공부한 내용</label>
                <textarea
                  rows={5}
                  value={studyNotes}
                  onChange={(e) => setStudyNotes(e.target.value)}
                  placeholder="강의·세미나·읽은 논문에서 배운 핵심 개념, 이론, 인상 깊은 내용을 자유롭게 정리하세요"
                  className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm leading-relaxed"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  수업·현장 적용 및 성찰
                </label>
                <textarea
                  rows={3}
                  value={applicationNotes}
                  onChange={(e) => setApplicationNotes(e.target.value)}
                  placeholder="배운 내용을 내 수업이나 학교 현장에 어떻게 연결할지 적어보세요"
                  className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm leading-relaxed"
                />
              </div>
            </div>
          )}

          {/* 파일 · 링크: 누르면 펼쳐짐 */}
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setShowFiles((v) => !v)}
                aria-expanded={showFiles}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full border text-sm font-semibold transition-colors ${
                  showFiles ? 'bg-slate-900 text-white border-slate-900' : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Paperclip className="w-4 h-4" />
                {commonLabel}파일 첨부{commonAttachments.length > 0 ? ` (${commonAttachments.length})` : ''}
              </button>
              <button
                type="button"
                onClick={() => setShowLinks((v) => !v)}
                aria-expanded={showLinks}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full border text-sm font-semibold transition-colors ${
                  showLinks ? 'bg-slate-900 text-white border-slate-900' : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Link2 className="w-4 h-4" />
                {commonLabel}링크 추가{commonLinks.length > 0 ? ` (${commonLinks.length})` : ''}
              </button>
            </div>

            {showFiles && (
              <div className="animate-fade-in">
                <SmartDropzone
                  attachments={commonAttachments}
                  onChange={(next) =>
                    setAttachments((prev) => replaceInLecture(prev, activeLectures, undefined, next))
                  }
                  onPreview={(idx) => onPreviewAttachment(commonAttachments, idx)}
                  templateType={templateType}
                  lectures={activeLectures}
                  onMove={moveAttachment}
                />
              </div>
            )}

            {showLinks && (
              <div className="animate-fade-in">
                <MultiLinkEditor
                  links={commonLinks}
                  onChange={(next) =>
                    setLinks((prev) => replaceInLecture(prev, activeLectures, undefined, next))
                  }
                  draft={linkDraft}
                  onDraftChange={setLinkDraft}
                />
              </div>
            )}
          </div>

          {/* Footer Submit */}
          <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 text-sm font-semibold hover:bg-slate-50"
            >
              취소
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-bold shadow-md transition"
            >
              <Plus className="w-4 h-4" />
              {editingRecord ? '수정 내용 저장' : '아카이브에 저장'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

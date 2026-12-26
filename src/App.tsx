import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Columns3,
  Edit3,
  LayoutGrid,
  List,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  UploadCloud,
  X,
} from 'lucide-react';
import {
  AttachmentItem,
  CategoryItem,
  CloudConfig,
  CURRICULUM_2022_SUBJECTS,
  EduRecord,
  GRAD_RECORD_TYPES,
  LabStage,
  SyncStatus,
  TrainingDivision,
} from './types/edufolio';
import {
  DEFAULT_CATEGORIES,
  GRAD_CATEGORY,
  SAMPLE_RECORD_IDS,
  emptyPayload,
} from './data/sampleData';
import {
  NOTION_2026_IMPORT_KEY,
  NOTION_2026_RECORDS,
  NOTION_PLC_GROUPS,
  WEBAPP_CATEGORY,
} from './data/notion2026';
import { isFirebaseConfigured } from './firebaseConfig';
import {
  AuthUser,
  ImportBundle,
  applyImportBundle,
  reconcileImportBeforeLink,
  clearLocalData,
  linkDeviceToAccount,
  signInWithGoogle,
  signOutGoogle,
  watchAuthState,
  deleteCategoryFromCloud,
  deleteLocalCategory,
  deleteLocalRecord,
  deleteRecordFromCloud,
  getAllLocalCategories,
  getAllLocalRecords,
  getCloudConfig,
  saveCloudConfig,
  saveLocalCategory,
  saveLocalRecord,
  subscribeToFirestoreRealtime,
  syncCategoryToCloud,
  syncRecordToCloud,
  uploadFileAttachment,
} from './services/storageManager';
import { COLOR_PALETTE, DynamicIcon } from './utils/uiTheme';
import { RecordCard } from './components/RecordCard';
import { RecordEditorModal } from './components/RecordEditorModal';
import { RecordDetailModal } from './components/RecordDetailModal';
import { QuickUpdateModal } from './components/QuickUpdateModal';
import { CategoryManagerModal } from './components/CategoryManagerModal';
import { CloudSettingsModal } from './components/CloudSettingsModal';
import { MediaViewerModal } from './components/MediaViewerModal';
import { ExportBackupBar } from './components/ExportBackupBar';
import {
  DIVISION_COLORS,
  HomeDashboard,
  PlcGroupTabs,
  TrainingDivisionTabs,
  byLatest,
  divisionOf,
  plcGroupOf,
  plcGroupsOf,
  shortGroupName,
  sumHours,
} from './components/HomeDashboard';

const LAB_STAGES: LabStage[] = ['아이디어', '예비실험', '수정보완', '완성/수업적용'];

type Page = 'home' | 'records';
type ListView = 'gallery' | 'table' | 'kanban';

const NOTION_IMPORT_BUNDLE: ImportBundle = {
  key: NOTION_2026_IMPORT_KEY,
  records: NOTION_2026_RECORDS,
  categories: [WEBAPP_CATEGORY],
  plcGroups: NOTION_PLC_GROUPS,
};

export function App() {
  const [categories, setCategories] = useState<CategoryItem[]>(DEFAULT_CATEGORIES);
  const [records, setRecords] = useState<EduRecord[]>([]);

  // Navigation
  const [page, setPage] = useState<Page>('home');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [listView, setListView] = useState<ListView>('gallery');

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedYear, setSelectedYear] = useState<string>('all');
  const [selectedMonth, setSelectedMonth] = useState<number | null>(null);
  const [selectedTrainingDiv, setSelectedTrainingDiv] = useState<'all' | TrainingDivision>('all');
  const [selectedSubjectFilter, setSelectedSubjectFilter] = useState<string>('all');
  const [selectedPlcGroup, setSelectedPlcGroup] = useState<string>('all');
  const [selectedSemester, setSelectedSemester] = useState<string>('all');
  const [selectedGradType, setSelectedGradType] = useState<string>('all');

  // Cloud & Realtime Sync state
  const [cloudConfig, setCloudConfig] = useState<CloudConfig>(getCloudConfig());
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('local');
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [authReady, setAuthReady] = useState(!isFirebaseConfigured());
  const [showAccountMenu, setShowAccountMenu] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Modals
  const [showCloudModal, setShowCloudModal] = useState(false);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState<CategoryItem | null>(null);
  const [showEditorModal, setShowEditorModal] = useState(false);
  const [editingRecord, setEditingRecord] = useState<EduRecord | null>(null);
  const [editorCategoryId, setEditorCategoryId] = useState<string | null>(null);
  const [activeDetailRecordId, setActiveDetailRecordId] = useState<string | null>(null);
  const [quickUpdateRecord, setQuickUpdateRecord] = useState<EduRecord | null>(null);
  const [viewerState, setViewerState] = useState<{
    attachments: AttachmentItem[];
    index: number;
  } | null>(null);

  const [globalDragOverlay, setGlobalDragOverlay] = useState(false);
  const quickFileInputRef = useRef<HTMLInputElement | null>(null);

  const anyModalOpen =
    showEditorModal ||
    Boolean(activeDetailRecordId) ||
    Boolean(quickUpdateRecord) ||
    showCloudModal ||
    showCategoryModal ||
    Boolean(viewerState);

  // Lock background scroll while a modal is open (scrollbar-gutter keeps width stable)
  useEffect(() => {
    document.documentElement.classList.toggle('modal-open', anyModalOpen);
  }, [anyModalOpen]);

  const activeDetailRecord = useMemo(
    () => records.find((r) => r.id === activeDetailRecordId) || null,
    [records, activeDetailRecordId]
  );

  // ───────────────────────── Data loading ─────────────────────────
  const loadFromStorage = useCallback(async () => {
    let localCats = await getAllLocalCategories();
    if (localCats.length === 0) {
      for (const c of DEFAULT_CATEGORIES) await saveLocalCategory(c);
      localCats = [...DEFAULT_CATEGORIES];
      localStorage.setItem('edufolio_grad_added_v1', 'true');
    } else {
      const plcCat = localCats.find((c) => c.id === 'plc');
      if (plcCat && plcCat.name.includes('교사학습공동체')) {
        plcCat.name = '연구회 · 교학공';
        await saveLocalCategory(plcCat);
      }
      // One-time migration: add the 대학원 학습 category for existing users
      if (
        !localStorage.getItem('edufolio_grad_added_v1') &&
        !localCats.some((c) => c.templateType === 'grad' || c.id === 'grad')
      ) {
        await saveLocalCategory(GRAD_CATEGORY);
        localCats = [...localCats, GRAD_CATEGORY].sort(
          (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)
        );
        if (getCloudConfig().enabled) syncCategoryToCloud(GRAD_CATEGORY);
      }
      localStorage.setItem('edufolio_grad_added_v1', 'true');
    }
    setCategories(localCats);

    // One-time cleanup: remove the demo/tester records that older versions seeded
    if (!localStorage.getItem('edufolio_samples_cleared_v1')) {
      for (const id of SAMPLE_RECORD_IDS) await deleteLocalRecord(id);
      localStorage.setItem('edufolio_samples_cleared_v1', 'true');
    }
    const localRecs = await getAllLocalRecords();
    setRecords(localRecs);
  }, []);

  const initialLoadRef = useRef<Promise<void> | null>(null);
  useEffect(() => {
    initialLoadRef.current = loadFromStorage();
  }, [loadFromStorage]);

  // 노션 「2026학년도 연구회 및 교학공」 기록을 계정(또는 이 브라우저)에 한 번만 추가
  const importRunningRef = useRef(false);
  const runNotionImport = useCallback(async () => {
    if (importRunningRef.current) return;
    importRunningRef.current = true;
    try {
      // Default categories must be seeded first, or the import's category would block seeding
      await initialLoadRef.current;
      const added = await applyImportBundle(NOTION_IMPORT_BUNDLE);
      if (added > 0) {
        await loadFromStorage();
        setToast(`노션 2026 연구회·교학공 기록 ${added}건을 가져왔어요.`);
        setTimeout(() => setToast(null), 4000);
      }
    } catch (err) {
      console.warn('Notion import failed', err);
    } finally {
      importRunningRef.current = false;
    }
  }, [loadFromStorage]);

  useEffect(() => {
    // Without Firebase there is no auth callback, so import into this browser right away
    if (!isFirebaseConfigured()) runNotionImport();
  }, [runNotionImport]);

  // Google account login → link this device to the account vault
  useEffect(() => {
    const unsub = watchAuthState(async (user) => {
      setAuthUser(user);
      setAuthReady(true);
      if (user) {
        const flag = `edufolio_linked_${user.uid}`;
        if (!localStorage.getItem(flag)) {
          await reconcileImportBeforeLink(NOTION_IMPORT_BUNDLE);
          setSyncStatus('syncing');
          setToast('계정의 기록을 불러오는 중...');
          const res = await linkDeviceToAccount(SAMPLE_RECORD_IDS);
          setToast(null);
          if (res.ok) localStorage.setItem(flag, 'true');
          else {
            setSyncStatus('error');
            setToast('클라우드 연결에 실패했어요. 잠시 후 다시 시도해 주세요.');
            setTimeout(() => setToast(null), 4000);
          }
          await loadFromStorage();
        }
      }
      setCloudConfig(getCloudConfig());
      await runNotionImport();
    });
    return () => {
      if (unsub) unsub();
    };
  }, [loadFromStorage, runNotionImport]);

  const handleSignIn = async () => {
    try {
      await signInWithGoogle();
    } catch (err: any) {
      setToast(`로그인 실패: ${err?.code || err?.message || '알 수 없는 오류'}`);
      setTimeout(() => setToast(null), 5000);
    }
  };

  const handleSignOut = async () => {
    if (
      !window.confirm(
        '로그아웃하면 이 기기에 저장된 기록이 지워집니다.\n클라우드(계정)에는 그대로 남아 있어 다시 로그인하면 불러옵니다.'
      )
    )
      return;
    const uid = authUser?.uid;
    setShowAccountMenu(false);
    await signOutGoogle();
    await clearLocalData();
    if (uid) localStorage.removeItem(`edufolio_linked_${uid}`);
    setCloudConfig(getCloudConfig());
    await loadFromStorage();
  };

  useEffect(() => {
    if (
      !cloudConfig.enabled ||
      !cloudConfig.apiKey ||
      !cloudConfig.projectId ||
      !cloudConfig.secretKey
    ) {
      setSyncStatus('local');
      return;
    }
    const unsubscribe = subscribeToFirestoreRealtime(cloudConfig, {
      onRecordsUpdated: async () => {
        await loadFromStorage();
      },
      onCategoriesUpdated: async () => {
        await loadFromStorage();
      },
      onStatusChange: (st) => setSyncStatus(st),
    });
    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, [cloudConfig, loadFromStorage]);

  // ───────────────────────── Mutations ─────────────────────────
  const handleSaveRecord = useCallback(
    async (record: EduRecord) => {
      if (cloudConfig.enabled) setSyncStatus('syncing');
      await saveLocalRecord(record);
      await loadFromStorage();
      if (cloudConfig.enabled) {
        const ok = await syncRecordToCloud(record);
        setSyncStatus(ok ? 'cloud' : 'error');
      }
    },
    [cloudConfig.enabled, loadFromStorage]
  );

  const handleDeleteRecord = useCallback(
    async (id: string) => {
      if (cloudConfig.enabled) setSyncStatus('syncing');
      await deleteLocalRecord(id);
      await loadFromStorage();
      if (cloudConfig.enabled) {
        const ok = await deleteRecordFromCloud(id);
        setSyncStatus(ok ? 'cloud' : 'error');
      }
    },
    [cloudConfig.enabled, loadFromStorage]
  );

  const handleSaveCategory = useCallback(
    async (cat: CategoryItem) => {
      if (cloudConfig.enabled) setSyncStatus('syncing');
      await saveLocalCategory(cat);
      await loadFromStorage();
      if (cloudConfig.enabled) {
        const ok = await syncCategoryToCloud(cat);
        setSyncStatus(ok ? 'cloud' : 'error');
      }
    },
    [cloudConfig.enabled, loadFromStorage]
  );

  const handleDeleteCategory = useCallback(
    async (id: string) => {
      if (cloudConfig.enabled) setSyncStatus('syncing');
      await deleteLocalCategory(id);
      if (selectedCategoryId === id) {
        setSelectedCategoryId('all');
        setPage('home');
      }
      await loadFromStorage();
      if (cloudConfig.enabled) {
        const ok = await deleteCategoryFromCloud(id);
        setSyncStatus(ok ? 'cloud' : 'error');
      }
    },
    [cloudConfig.enabled, loadFromStorage, selectedCategoryId]
  );

  // ───────────────────────── Navigation helpers ─────────────────────────
  const resetSubFilters = () => {
    setSelectedTrainingDiv('all');
    setSelectedSubjectFilter('all');
    setSelectedPlcGroup('all');
    setSelectedSemester('all');
    setSelectedGradType('all');
    setSelectedMonth(null);
  };

  const goHome = () => {
    setPage('home');
    setSelectedCategoryId('all');
    setSearchQuery('');
    resetSubFilters();
    window.scrollTo({ top: 0 });
  };

  const openCategory = (categoryId: string, division?: TrainingDivision) => {
    setPage('records');
    setSelectedCategoryId(categoryId);
    resetSubFilters();
    if (division) setSelectedTrainingDiv(division);
    window.scrollTo({ top: 0 });
  };

  const openNewRecord = (categoryId?: string) => {
    setEditingRecord(null);
    setEditorCategoryId(categoryId || null);
    setShowEditorModal(true);
  };

  const defaultNewCategoryId =
    selectedCategoryId !== 'all'
      ? selectedCategoryId
      : categories.find((c) => c.templateType === 'lab')?.id || categories[0]?.id || 'lab';

  // ───────────────────────── Quick file capture ─────────────────────────
  const createRecordFromFiles = useCallback(
    (uploaded: AttachmentItem[], title: string, tag: string, summary: string) => {
      const today = new Date().toISOString().slice(0, 10);
      setEditingRecord({
        id: `rec_${Date.now()}`,
        categoryId: defaultNewCategoryId,
        title,
        date: today,
        year: new Date().getFullYear(),
        tags: [tag],
        summary,
        pinned: false,
        payload: emptyPayload(),
        attachments: uploaded,
        links: [],
        versionHistory: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
      setEditorCategoryId(null);
      setShowEditorModal(true);
    },
    [defaultNewCategoryId]
  );

  useEffect(() => {
    const onGlobalPaste = async (e: ClipboardEvent) => {
      if (anyModalOpen) return;
      if (!e.clipboardData || !e.clipboardData.files.length) return;
      const files = Array.from(e.clipboardData.files);
      setToast(`클립보드 파일 ${files.length}개를 불러오는 중...`);
      const uploaded: AttachmentItem[] = [];
      for (const f of files) {
        const named =
          f.name && f.name !== 'image.png'
            ? f
            : new File(
                [f],
                `클립보드캡처_${new Date().toISOString().slice(11, 19).replace(/:/g, '')}.png`,
                { type: f.type || 'image/png' }
              );
        uploaded.push(await uploadFileAttachment(named, '활동지'));
      }
      setToast(null);
      createRecordFromFiles(
        uploaded,
        `붙여넣은 자료 (${uploaded[0]?.name || '캡처 이미지'})`,
        '빠른첨부',
        'Ctrl+V 붙여넣기로 만든 기록입니다.'
      );
    };
    window.addEventListener('paste', onGlobalPaste);
    return () => window.removeEventListener('paste', onGlobalPaste);
  }, [anyModalOpen, createRecordFromFiles]);

  const handleFilesDrop = async (fileList: FileList) => {
    const files = Array.from(fileList);
    if (files.length === 0) return;
    setToast(`파일 ${files.length}개 처리 중...`);
    const uploaded: AttachmentItem[] = [];
    for (const f of files) uploaded.push(await uploadFileAttachment(f, '활동지'));
    setToast(null);
    createRecordFromFiles(
      uploaded,
      files[0].name.replace(/\.[^/.]+$/, ''),
      '드래그앤드롭',
      `${files.length}개의 파일로 만든 기록입니다.`
    );
  };

  // ───────────────────────── Derived data ─────────────────────────
  const categoryMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);
  const currentCategory = selectedCategoryId !== 'all' ? categoryMap.get(selectedCategoryId) : undefined;
  const currentTemplate = currentCategory?.templateType;

  const availableYears = useMemo(() => {
    const years = new Set<number>(records.map((r) => r.year));
    return Array.from(years).sort((a, b) => b - a);
  }, [records]);

  // Records narrowed by category + year + month + search (before sub-tab filters)
  const scopedRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return records.filter((rec) => {
      if (selectedCategoryId !== 'all' && rec.categoryId !== selectedCategoryId) return false;
      if (selectedYear !== 'all' && String(rec.year) !== selectedYear) return false;
      if (selectedMonth && Number(rec.date?.slice(5, 7)) !== selectedMonth) return false;
      if (q) {
        const hay = [
          rec.title,
          rec.summary,
          ...(rec.tags || []),
          JSON.stringify(rec.payload || {}),
          ...(rec.attachments || []).map((a) => a.name),
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [records, selectedCategoryId, selectedYear, selectedMonth, searchQuery]);

  const filteredRecords = useMemo(() => {
    return scopedRecords.filter((rec) => {
      if (currentTemplate === 'plc' && selectedPlcGroup !== 'all') {
        if (plcGroupOf(rec) !== selectedPlcGroup) return false;
      }
      if (currentTemplate === 'training' && selectedTrainingDiv !== 'all') {
        if (divisionOf(rec) !== selectedTrainingDiv) return false;
      }
      if ((currentTemplate === 'lab' || currentTemplate === 'plc') && selectedSubjectFilter !== 'all') {
        if ((rec.payload?.gradeSubject || '') !== selectedSubjectFilter) return false;
      }
      if (currentTemplate === 'grad') {
        if (selectedSemester !== 'all' && rec.payload?.gradSemester !== selectedSemester) return false;
        if (selectedGradType !== 'all' && (rec.payload?.gradType || '수업') !== selectedGradType)
          return false;
      }
      return true;
    }).sort(byLatest);
  }, [
    scopedRecords,
    currentTemplate,
    selectedPlcGroup,
    selectedTrainingDiv,
    selectedSubjectFilter,
    selectedSemester,
    selectedGradType,
  ]);

  const gradSemesters = useMemo(
    () =>
      Array.from(
        new Set(scopedRecords.map((r) => r.payload?.gradSemester).filter(Boolean) as string[])
      )
        .sort()
        .reverse(),
    [scopedRecords]
  );

  const kanbanAllowed = !currentTemplate || currentTemplate === 'lab' || currentTemplate === 'custom';
  const effectiveView: ListView = listView === 'kanban' && !kanbanAllowed ? 'gallery' : listView;

  // Search jumps to the record list so results are visible right away
  const onSearchChange = (v: string) => {
    setSearchQuery(v);
    if (v.trim() && page === 'home') {
      setPage('records');
      setSelectedCategoryId('all');
      resetSubFilters();
    }
  };

  const syncLabel =
    syncStatus === 'cloud'
      ? '동기화됨'
      : syncStatus === 'syncing'
      ? '동기화 중'
      : syncStatus === 'error'
      ? '연결 확인'
      : '이 기기에 저장';
  const syncDot =
    syncStatus === 'cloud'
      ? 'bg-emerald-500'
      : syncStatus === 'syncing'
      ? 'bg-sky-500'
      : syncStatus === 'error'
      ? 'bg-amber-500'
      : 'bg-slate-300';

  // ───────────────────────── Render ─────────────────────────
  return (
    <div
      onDragOver={(e) => {
        if (anyModalOpen || !e.dataTransfer.types.includes('Files')) return;
        e.preventDefault();
        if (!globalDragOverlay) setGlobalDragOverlay(true);
      }}
      onDragLeave={(e) => {
        if (e.currentTarget.contains(e.relatedTarget as Node)) return;
        setGlobalDragOverlay(false);
      }}
      onDrop={async (e) => {
        if (anyModalOpen || !e.dataTransfer.types.includes('Files')) return;
        e.preventDefault();
        setGlobalDragOverlay(false);
        if (e.dataTransfer.files?.length) await handleFilesDrop(e.dataTransfer.files);
      }}
      className="min-h-screen flex flex-col bg-canvas text-ink"
    >
      <input
        ref={quickFileInputRef}
        type="file"
        multiple
        className="hidden"
        onChange={async (e) => {
          if (e.target.files?.length) {
            await handleFilesDrop(e.target.files);
            e.target.value = '';
          }
        }}
      />

      {globalDragOverlay && (
        <div className="fixed inset-4 z-50 rounded-feature border-2 border-dashed border-ink bg-canvas/90 flex flex-col items-center justify-center pointer-events-none animate-fade-in">
          <div className="w-16 h-16 rounded-2xl bg-ink text-white flex items-center justify-center mb-4">
            <UploadCloud className="w-8 h-8" />
          </div>
          <h2 className="display text-[28px]">여기에 놓으면 새 기록이 만들어져요</h2>
          <p className="text-sm text-ink-muted mt-2">기록 카드 위에 놓으면 그 기록에 바로 첨부됩니다.</p>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-3 rounded-full bg-ink text-white text-sm font-medium shadow-lift flex items-center gap-2 animate-fade-up">
          <Sparkles className="w-4 h-4 text-brand-ochre" />
          {toast}
        </div>
      )}

      {/* ─────────────── Header ─────────────── */}
      <header className="sticky top-0 z-30 bg-canvas/95 backdrop-blur border-b border-hairline">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center gap-3 sm:gap-6">
          <button
            type="button"
            onClick={goHome}
            className="flex items-center gap-2.5 shrink-0 rounded-xl pressable"
            title="전체 대시보드로"
          >
            <span className="w-9 h-9 rounded-xl bg-ink text-white flex items-center justify-center text-lg font-semibold tracking-tighter">
              e
            </span>
            <span className="text-xl font-semibold tracking-[-0.04em] text-ink">Edufolio</span>
          </button>

          <div className="flex-1 max-w-md relative">
            <Search className="w-4 h-4 text-ink-soft absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="기록 검색"
              className="w-full h-10 pl-10 pr-9 rounded-xl bg-white border border-hairline text-sm placeholder:text-ink-soft focus:outline-none focus:border-ink transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-full text-ink-soft hover:text-ink"
                aria-label="검색어 지우기"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0 ml-auto">
            {isFirebaseConfigured() ? (
              !authReady ? (
                <span className="w-[96px]" />
              ) : authUser ? (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setShowAccountMenu((v) => !v)}
                    className="inline-flex items-center gap-2 h-10 pl-1.5 pr-3 rounded-xl hover:bg-cream-card pressable"
                    title={authUser.email || ''}
                  >
                    {authUser.photoURL ? (
                      <img
                        src={authUser.photoURL}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="w-7 h-7 rounded-full"
                      />
                    ) : (
                      <span className="w-7 h-7 rounded-full bg-brand-lavender flex items-center justify-center text-xs font-semibold">
                        {(authUser.displayName || authUser.email || '?').slice(0, 1)}
                      </span>
                    )}
                    {syncStatus === 'syncing' ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin text-ink-muted" />
                    ) : (
                      <span className={`w-2 h-2 rounded-full ${syncDot}`} />
                    )}
                  </button>
                  {showAccountMenu && (
                    <>
                      <div className="fixed inset-0 z-40" onClick={() => setShowAccountMenu(false)} />
                      <div className="absolute right-0 top-12 z-50 w-64 card shadow-lift p-2 animate-fade-in">
                        <div className="px-3 py-2.5">
                          <p className="text-sm font-semibold truncate">{authUser.displayName || '내 계정'}</p>
                          <p className="text-xs text-ink-muted truncate">{authUser.email}</p>
                          <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-ink-body">
                            <span className={`w-2 h-2 rounded-full ${syncDot}`} />
                            {syncStatus === 'cloud'
                              ? '모든 기기와 동기화됨'
                              : syncStatus === 'syncing'
                              ? '동기화 중...'
                              : syncStatus === 'error'
                              ? '연결 확인 필요'
                              : '연결 중...'}
                          </p>
                        </div>
                        <div className="h-px bg-hairline-soft my-1" />
                        <button
                          type="button"
                          onClick={handleSignOut}
                          className="w-full text-left px-3 py-2 rounded-lg text-sm hover:bg-cream-soft"
                        >
                          로그아웃
                        </button>
                      </div>
                    </>
                  )}
                </div>
              ) : (
                <button type="button" onClick={handleSignIn} className="btn-secondary h-10 px-3.5">
                  <GoogleMark />
                  <span className="hidden sm:inline">로그인하고 동기화</span>
                  <span className="sm:hidden">로그인</span>
                </button>
              )
            ) : (
              <button
                type="button"
                onClick={() => setShowCloudModal(true)}
                className="hidden sm:inline-flex items-center gap-2 h-10 px-3.5 rounded-xl text-sm text-ink-muted hover:bg-cream-card hover:text-ink pressable"
                title="클라우드 동기화 설정"
              >
                {syncStatus === 'syncing' ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <span className={`w-2 h-2 rounded-full ${syncDot}`} />
                )}
                <span className="w-[84px] text-left whitespace-nowrap">{syncLabel}</span>
              </button>
            )}
            <button type="button" onClick={() => openNewRecord()} className="btn-primary h-10 px-4">
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">새 기록</span>
            </button>
          </div>
        </div>

        {/* Category navigation */}
        <nav className="max-w-6xl mx-auto px-4 sm:px-6 h-12 flex items-center gap-1 overflow-x-auto [scrollbar-width:none]">
          <button
            type="button"
            onClick={goHome}
            className={`pill ${page === 'home' ? 'pill-active' : 'pill-idle'}`}
          >
            대시보드
          </button>
          <button
            type="button"
            onClick={() => openCategory('all')}
            className={`pill ${
              page === 'records' && selectedCategoryId === 'all' ? 'pill-active' : 'pill-idle'
            }`}
          >
            전체 기록
            <span className="text-xs opacity-60 tabular-nums">{records.length}</span>
          </button>
          <span className="w-px h-5 bg-hairline mx-1 shrink-0" />
          {categories.map((cat) => {
            const active = page === 'records' && selectedCategoryId === cat.id;
            const count = records.filter((r) => r.categoryId === cat.id).length;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => openCategory(cat.id)}
                className={`pill ${active ? 'pill-active' : 'pill-idle'}`}
              >
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ background: COLOR_PALETTE[cat.color || 'indigo'].hex }}
                />
                {cat.name.replace(/\s*\(.*\)\s*/g, '')}
                <span className="text-xs opacity-60 tabular-nums">{count}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => {
              setEditingCategory(null);
              setShowCategoryModal(true);
            }}
            className="pill pill-idle"
            title="카테고리 추가"
          >
            <Plus className="w-4 h-4" />
          </button>
        </nav>
      </header>

      {/* ─────────────── Main ─────────────── */}
      <main className="max-w-6xl w-full mx-auto px-4 sm:px-6 pb-24 flex-1">
        {page === 'home' ? (
          <HomeDashboard
            records={records}
            categories={categories}
            selectedYear={selectedYear}
            availableYears={availableYears}
            onChangeYear={setSelectedYear}
            onOpenCategory={openCategory}
            onOpenRecord={setActiveDetailRecordId}
            onNewRecord={openNewRecord}
          />
        ) : (
          <div className="pt-6 sm:pt-8 space-y-6 animate-fade-in" key={selectedCategoryId}>
            {/* Category hero band */}
            {currentCategory ? (
              <CategoryBand
                category={currentCategory}
                count={scopedRecords.length}
                onNew={() => openNewRecord(currentCategory.id)}
                onEdit={() => {
                  setEditingCategory(currentCategory);
                  setShowCategoryModal(true);
                }}
              />
            ) : (
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="eyebrow text-ink-muted">All records</p>
                  <h1 className="display text-[32px] sm:text-[40px] mt-1">
                    {searchQuery ? `“${searchQuery}” 검색 결과` : '전체 기록'}
                  </h1>
                </div>
              </div>
            )}

            {/* Category-specific sub tabs */}
            {currentTemplate === 'training' && (
              <TrainingDivisionTabs
                records={scopedRecords}
                value={selectedTrainingDiv}
                onChange={setSelectedTrainingDiv}
              />
            )}

            {currentTemplate === 'plc' && (
              <PlcGroupTabs
                records={scopedRecords}
                value={selectedPlcGroup}
                onChange={setSelectedPlcGroup}
              />
            )}

            {currentTemplate === 'grad' && (
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex flex-wrap gap-1 rounded-full bg-cream-card p-1">
                  {['all', ...GRAD_RECORD_TYPES].map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setSelectedGradType(t)}
                      className={`pill h-8 px-3.5 ${selectedGradType === t ? 'pill-active' : 'pill-idle'}`}
                    >
                      {t === 'all' ? '전체 유형' : t}
                    </button>
                  ))}
                </div>
                {gradSemesters.length > 0 && (
                  <select
                    value={selectedSemester}
                    onChange={(e) => setSelectedSemester(e.target.value)}
                    className="h-10 rounded-xl border border-hairline bg-white px-3 text-sm focus:outline-none focus:border-ink"
                  >
                    <option value="all">모든 학기</option>
                    {gradSemesters.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            )}

            {/* Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex gap-1 rounded-xl bg-cream-card p-1">
                  {(
                    [
                      ['gallery', LayoutGrid, '카드'],
                      ['table', List, '목록'],
                      ...(kanbanAllowed ? [['kanban', Columns3, '단계별']] : []),
                    ] as [ListView, typeof LayoutGrid, string][]
                  ).map(([key, Icon, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setListView(key)}
                      className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-sm font-medium transition-colors ${
                        effectiveView === key ? 'bg-white text-ink shadow-soft' : 'text-ink-muted hover:text-ink'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      {label}
                    </button>
                  ))}
                </div>

                {selectedMonth && (
                  <button
                    type="button"
                    onClick={() => setSelectedMonth(null)}
                    className="pill h-10 bg-ink text-white"
                  >
                    {selectedYear !== 'all' ? `${selectedYear}년 ` : ''}
                    {selectedMonth}월
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {(currentTemplate === 'lab' || currentTemplate === 'plc') && (
                  <select
                    value={selectedSubjectFilter}
                    onChange={(e) => setSelectedSubjectFilter(e.target.value)}
                    className="h-10 rounded-xl border border-hairline bg-white px-3 text-sm focus:outline-none focus:border-ink"
                  >
                    <option value="all">모든 교과</option>
                    {CURRICULUM_2022_SUBJECTS.map((subj) => (
                      <option key={subj} value={subj}>
                        {subj}
                      </option>
                    ))}
                  </select>
                )}
                <select
                  value={selectedYear}
                  onChange={(e) => {
                    setSelectedYear(e.target.value);
                    setSelectedMonth(null);
                  }}
                  className="h-10 rounded-xl border border-hairline bg-white px-3 text-sm focus:outline-none focus:border-ink"
                >
                  <option value="all">전체 연도</option>
                  {availableYears.map((yr) => (
                    <option key={yr} value={String(yr)}>
                      {yr}년
                    </option>
                  ))}
                </select>
                <ExportBackupBar
                  records={filteredRecords}
                  categories={categories}
                  onAfterImport={loadFromStorage}
                />
              </div>
            </div>

            {/* Content */}
            {filteredRecords.length === 0 ? (
              <EmptyState
                onNew={() => openNewRecord(currentCategory?.id)}
                onUpload={() => quickFileInputRef.current?.click()}
              />
            ) : currentTemplate === 'plc' && selectedPlcGroup === 'all' ? (
              <div className="space-y-10">
                {plcGroupsOf(filteredRecords).map((g) => (
                  <section key={g.name} className="space-y-4">
                    <button
                      type="button"
                      onClick={() => setSelectedPlcGroup(g.name)}
                      className="flex items-baseline gap-2 group"
                      title={`${g.name}만 보기`}
                    >
                      <h3 className="text-lg font-semibold group-hover:underline">
                        {shortGroupName(g.name)}
                      </h3>
                      <span className="text-sm text-ink-muted tabular-nums">{g.list.length}회</span>
                    </button>
                    {effectiveView === 'table' ? (
                      <RecordTable
                        records={g.list}
                        categoryMap={categoryMap}
                        showTrainingTotals={false}
                        onOpen={setActiveDetailRecordId}
                        onQuickUpdate={setQuickUpdateRecord}
                      />
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {g.list.map((rec) => (
                          <RecordCard
                            key={rec.id}
                            record={rec}
                            category={categoryMap.get(rec.categoryId) || DEFAULT_CATEGORIES[0]}
                            onSelect={() => setActiveDetailRecordId(rec.id)}
                            onQuickUpdate={() => setQuickUpdateRecord(rec)}
                            onUpdateRecord={handleSaveRecord}
                            onPreviewAttachment={(attachments, index) =>
                              setViewerState({ attachments, index })
                            }
                          />
                        ))}
                      </div>
                    )}
                  </section>
                ))}
              </div>
            ) : effectiveView === 'gallery' ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredRecords.map((rec) => (
                  <RecordCard
                    key={rec.id}
                    record={rec}
                    category={categoryMap.get(rec.categoryId) || DEFAULT_CATEGORIES[0]}
                    onSelect={() => setActiveDetailRecordId(rec.id)}
                    onQuickUpdate={() => setQuickUpdateRecord(rec)}
                    onUpdateRecord={handleSaveRecord}
                    onPreviewAttachment={(attachments, index) => setViewerState({ attachments, index })}
                  />
                ))}
              </div>
            ) : effectiveView === 'table' ? (
              <RecordTable
                records={filteredRecords}
                categoryMap={categoryMap}
                showTrainingTotals={!currentTemplate || currentTemplate === 'training'}
                onOpen={setActiveDetailRecordId}
                onQuickUpdate={setQuickUpdateRecord}
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
                {LAB_STAGES.map((stageName) => {
                  const stageRecords = filteredRecords.filter(
                    (r) => (r.payload?.stage || r.payload?.status || '완성/수업적용') === stageName
                  );
                  return (
                    <div
                      key={stageName}
                      onDragOver={(e) => {
                        if (e.dataTransfer.types.includes('text/record-id')) e.preventDefault();
                      }}
                      onDrop={async (e) => {
                        const id = e.dataTransfer.getData('text/record-id');
                        if (!id) return;
                        e.stopPropagation();
                        const target = records.find((r) => r.id === id);
                        if (target) {
                          await handleSaveRecord({
                            ...target,
                            payload: { ...target.payload, stage: stageName, status: stageName },
                            updatedAt: new Date().toISOString(),
                          });
                        }
                      }}
                      className="rounded-card bg-cream-soft border border-hairline p-3 flex flex-col gap-2 min-h-[360px]"
                    >
                      <div className="flex items-center justify-between px-1 py-1">
                        <h4 className="text-sm font-semibold">{stageName}</h4>
                        <span className="text-xs text-ink-muted tabular-nums">{stageRecords.length}</span>
                      </div>
                      {stageRecords.map((rec) => {
                        const cat = categoryMap.get(rec.categoryId);
                        return (
                          <div
                            key={rec.id}
                            draggable
                            onDragStart={(e) => e.dataTransfer.setData('text/record-id', rec.id)}
                            onClick={() => setActiveDetailRecordId(rec.id)}
                            className="bg-white rounded-xl p-3.5 border border-hairline hover:border-slate-300 cursor-grab active:cursor-grabbing pressable space-y-1.5"
                          >
                            <span className="text-[11px] text-ink-muted">{cat?.name}</span>
                            <h5 className="text-sm font-semibold line-clamp-2">{rec.title}</h5>
                            <div className="flex justify-between text-[11px] text-ink-soft">
                              <span>{rec.date}</span>
                              <span>{rec.versionHistory?.[0]?.version || 'v1.0'}</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </main>

      {/* ─────────────── Modals ─────────────── */}
      {showCloudModal && (
        <CloudSettingsModal
          config={cloudConfig}
          syncStatus={syncStatus}
          onSaveConfig={(next) => {
            saveCloudConfig(next);
            setCloudConfig(next);
          }}
          onAfterFullSync={loadFromStorage}
          onClose={() => setShowCloudModal(false)}
        />
      )}

      {showCategoryModal && (
        <CategoryManagerModal
          categories={categories}
          editingCategory={editingCategory}
          onSaveCategory={handleSaveCategory}
          onDeleteCategory={handleDeleteCategory}
          onClose={() => {
            setShowCategoryModal(false);
            setEditingCategory(null);
          }}
        />
      )}

      {showEditorModal && (
        <RecordEditorModal
          categories={categories}
          initialCategoryId={editorCategoryId || defaultNewCategoryId}
          editingRecord={editingRecord}
          onSave={handleSaveRecord}
          onPreviewAttachment={(attachments, index) => setViewerState({ attachments, index })}
          onClose={() => {
            setShowEditorModal(false);
            setEditingRecord(null);
            setEditorCategoryId(null);
          }}
        />
      )}

      {activeDetailRecord && (
        <RecordDetailModal
          record={activeDetailRecord}
          category={categoryMap.get(activeDetailRecord.categoryId) || DEFAULT_CATEGORIES[0]}
          onUpdateRecord={handleSaveRecord}
          onEditClick={() => {
            setEditingRecord(activeDetailRecord);
            setActiveDetailRecordId(null);
            setShowEditorModal(true);
          }}
          onQuickUpdateClick={() => setQuickUpdateRecord(activeDetailRecord)}
          onDeleteRecord={handleDeleteRecord}
          onPreviewAttachment={(attachments, index) => setViewerState({ attachments, index })}
          onClose={() => setActiveDetailRecordId(null)}
        />
      )}

      {quickUpdateRecord && (
        <QuickUpdateModal
          record={quickUpdateRecord}
          templateType={categoryMap.get(quickUpdateRecord.categoryId)?.templateType}
          onSaveRecord={handleSaveRecord}
          onPreviewAttachment={(attachments, index) => setViewerState({ attachments, index })}
          onClose={() => setQuickUpdateRecord(null)}
        />
      )}

      {viewerState && (
        <MediaViewerModal
          attachments={viewerState.attachments}
          initialIndex={viewerState.index}
          onClose={() => setViewerState(null)}
        />
      )}
    </div>
  );
}

/* ───────────────────────── Sub components ───────────────────────── */

function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" className="w-4 h-4" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

function CategoryBand({
  category,
  count,
  onNew,
  onEdit,
}: {
  category: CategoryItem;
  count: number;
  onNew: () => void;
  onEdit: () => void;
}) {
  const pal = COLOR_PALETTE[category.color || 'indigo'];
  return (
    <section
      className={`rounded-feature p-6 sm:p-8 flex flex-col sm:flex-row sm:items-end justify-between gap-6 ${pal.feature}`}
    >
      <div className="space-y-3 min-w-0">
        <span
          className={`w-11 h-11 rounded-2xl flex items-center justify-center ${
            pal.featureDark ? 'bg-white/15' : 'bg-white/50'
          }`}
        >
          <DynamicIcon name={category.icon} className="w-5 h-5" />
        </span>
        <h1 className="display text-[30px] sm:text-[40px]">{category.name}</h1>
        <p className={`text-sm max-w-xl ${pal.featureDark ? 'text-white/75' : 'text-ink/65'}`}>
          {category.description} · {count}건
        </p>
      </div>
      <div className="flex gap-2 shrink-0">
        <button
          type="button"
          onClick={onEdit}
          className={`inline-flex items-center justify-center h-11 w-11 rounded-xl pressable ${
            pal.featureDark ? 'bg-white/15 hover:bg-white/25' : 'bg-white/45 hover:bg-white/70'
          }`}
          title="카테고리 편집"
        >
          <Edit3 className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={onNew}
          className="inline-flex items-center gap-2 h-11 px-5 rounded-xl bg-white text-ink text-sm font-semibold hover:bg-canvas pressable"
        >
          <Plus className="w-4 h-4" /> 기록 추가
        </button>
      </div>
    </section>
  );
}

function EmptyState({ onNew, onUpload }: { onNew: () => void; onUpload: () => void }) {
  return (
    <div className="rounded-feature bg-cream-soft border border-hairline p-12 text-center space-y-4">
      <h3 className="display text-[24px]">아직 기록이 없어요</h3>
      <p className="text-sm text-ink-muted">
        새 기록을 작성하거나, 파일을 화면 아무 곳에나 끌어다 놓으세요.
      </p>
      <div className="flex justify-center gap-2">
        <button type="button" onClick={onNew} className="btn-primary">
          <Plus className="w-4 h-4" /> 새 기록
        </button>
        <button type="button" onClick={onUpload} className="btn-secondary">
          <UploadCloud className="w-4 h-4" /> 파일로 시작
        </button>
      </div>
    </div>
  );
}

function RecordTable({
  records,
  categoryMap,
  showTrainingTotals,
  onOpen,
  onQuickUpdate,
}: {
  records: EduRecord[];
  categoryMap: Map<string, CategoryItem>;
  showTrainingTotals: boolean;
  onOpen: (id: string) => void;
  onQuickUpdate: (r: EduRecord) => void;
}) {
  const training = records.filter((r) => categoryMap.get(r.categoryId)?.templateType === 'training');
  return (
    <div className="card overflow-hidden">
      <div className="px-5 py-3 border-b border-hairline flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="font-semibold">{records.length}건</span>
        {showTrainingTotals && training.length > 0 && (
          <span className="flex items-center gap-4 text-ink-muted">
            {(['직무연수', '자율연수'] as TrainingDivision[]).map((d) => (
              <span key={d} className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full" style={{ background: DIVISION_COLORS[d] }} />
                {d} <b className="text-ink font-semibold">{sumHours(training.filter((r) => divisionOf(r) === d))}h</b>
              </span>
            ))}
          </span>
        )}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="text-xs text-ink-muted border-b border-hairline-soft">
              <th className="py-3 px-5 font-medium">일자</th>
              <th className="py-3 px-5 font-medium">제목</th>
              <th className="py-3 px-5 font-medium">분류</th>
              <th className="py-3 px-5 font-medium">세부</th>
              <th className="py-3 px-5 font-medium text-right">파일</th>
              <th className="py-3 px-5" />
            </tr>
          </thead>
          <tbody className="divide-y divide-hairline-soft">
            {records.map((rec) => {
              const cat = categoryMap.get(rec.categoryId);
              const t = cat?.templateType;
              const detail =
                t === 'training'
                  ? `${divisionOf(rec)} · ${rec.payload.hours || 0}h${
                      rec.payload.lectures?.length ? ` · 강의 ${rec.payload.lectures.length}개` : ''
                    }`
                  : t === 'grad'
                  ? [rec.payload.gradType, rec.payload.gradSemester].filter(Boolean).join(' · ')
                  : t === 'plc'
                  ? rec.payload.groupName
                  : rec.payload.stage || rec.payload.status;
              return (
                <tr
                  key={rec.id}
                  onClick={() => onOpen(rec.id)}
                  className="hover:bg-cream-soft cursor-pointer transition-colors"
                >
                  <td className="py-3.5 px-5 whitespace-nowrap text-ink-muted tabular-nums">{rec.date}</td>
                  <td className="py-3.5 px-5 font-medium max-w-xs truncate">{rec.title}</td>
                  <td className="py-3.5 px-5 whitespace-nowrap">
                    <span className="inline-flex items-center gap-1.5 text-ink-body">
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ background: COLOR_PALETTE[cat?.color || 'indigo'].hex }}
                      />
                      {cat?.name}
                    </span>
                  </td>
                  <td className="py-3.5 px-5 whitespace-nowrap text-ink-body">{detail || '-'}</td>
                  <td className="py-3.5 px-5 text-right text-ink-muted tabular-nums">
                    {rec.attachments.length}
                  </td>
                  <td className="py-3.5 px-5 text-right">
                    {t !== 'training' && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onQuickUpdate(rec);
                        }}
                        className="px-3 py-1 rounded-full bg-cream-card hover:bg-ink hover:text-white text-xs font-medium transition-colors"
                      >
                        업데이트
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default App;

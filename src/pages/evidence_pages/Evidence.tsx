import { useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { FolderOpen, Loader2, SearchX, Upload, X } from 'lucide-react';
import { Card, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Label } from '../../components/ui/Label';
import { SearchSelect } from '../../components/ui/SearchSelect';
import { Skeleton } from '../../components/ui/Skeleton';
import { Notice } from '../../components/ui/Notice';
import { cn } from '../../lib/cn';
import { useAuthData } from '../../hooks/useAuthData';
import type { UserRole } from '../../features/slices/authSlice';
import {
  useGetEvidenceList,
  type EvidenceContextKind,
  type IEvidence,
  type IGetEvidenceListParams,
} from '../../api_service/evidence_api/evidenceApi'; // adjust path
import { EvidenceCard } from './EvidenceCard';
import { EvidencePreviewModal } from './EvidencePreviewModal';
import { CONTEXT_FILTER_OPTIONS, needsRefId } from './evidenceUtils';
import useDebounce from '../../hooks/useDebounce';
import { EvidenceUploadModal } from './EvidenceUploadModal';

// Mirrors WRITE_ROLES in the evidence hooks file (export it there and import to avoid drift).
const WRITE_ROLES: UserRole[] = ['owner', 'admin', 'cto'];

type KindFilter = EvidenceContextKind | 'all';

const GRID = 'grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4';

const StatCard = ({ label, value }: { label: string; value: number }) => (
  <Card>
    <CardContent className="flex flex-col gap-1 p-4 sm:p-4">
      <span className="text-xs font-medium uppercase tracking-wide text-muted">{label}</span>
      <span className="text-2xl font-semibold text-heading">{value}</span>
    </CardContent>
  </Card>
);

const EvidenceSkeleton = () => (
  <div className={GRID} aria-busy="true" aria-label="Loading evidence">
    {Array.from({ length: 8 }).map((_, i) => (
      <Card key={i}>
        <Skeleton className="aspect-4/3 w-full rounded-b-none rounded-t-xl" />
        <div className="flex flex-col gap-3 p-4">
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-3 w-1/3" />
          <div className="flex gap-2">
            <Skeleton className="h-5 w-14 rounded-full" />
            <Skeleton className="h-5 w-24 rounded-full" />
          </div>
        </div>
      </Card>
    ))}
  </div>
);

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}

const EmptyState = ({ icon, title, description, action }: EmptyStateProps) => (
  <Card>
    <CardContent className="flex flex-col items-center gap-3 py-12 text-center sm:py-16">
      <div className="flex size-14 items-center justify-center rounded-full bg-table-header text-muted">
        {icon}
      </div>
      <div className="max-w-sm">
        <p className="text-base font-semibold text-heading">{title}</p>
        <p className="mt-1 text-sm text-muted">{description}</p>
      </div>
      {action}
    </CardContent>
  </Card>
);

const Evidence = () => {
  const { projectId } = useParams() as { projectId: string };
  const { currentRole } = useAuthData();
  const canUpload = !!currentRole && WRITE_ROLES.includes(currentRole);

  const [kind, setKind] = useState<KindFilter>('all');
  const [refIdInput, setRefIdInput] = useState('');
  const debouncedRefId = useDebounce(refIdInput.trim(), 400);

  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [selected, setSelected] = useState<IEvidence | null>(null);

  const params = useMemo<IGetEvidenceListParams>(() => {
    const p: IGetEvidenceListParams = {};
    if (kind !== 'all') {
      p.contextKind = kind;
      if (needsRefId(kind) && debouncedRefId) p.contextRefId = debouncedRefId;
    }
    return p;
  }, [kind, debouncedRefId]);

  const { data, isLoading, isError, error, refetch, isFetching } = useGetEvidenceList(projectId, params);

  const evidence = useMemo(() => data ?? [], [data]);
  const isFiltered = kind !== 'all';

  const stats = useMemo(() => {
    const count = (t: string) => evidence.filter((e) => (e.proof?.type ?? 'other') === t).length;
    return { total: evidence.length, images: count('image'), pdfs: count('pdf'), videos: count('video') };
  }, [evidence]);

  const clearFilters = () => {
    setKind('all');
    setRefIdInput('');
  };

  const openUpload = () => setIsUploadOpen(true);

  const uploadButton = canUpload && (
    <Button type="button" onClick={openUpload} className="w-full sm:w-auto">
      <Upload className="mr-2 size-4" />
      Upload evidence
    </Button>
  );

  return (
    <div className="flex flex-col gap-5">
      {/* Page header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-heading sm:text-xl">Evidence</h2>
          <p className="text-sm text-muted">
            Tamper-evident proof files attached to gates, lots, controls and forms.
          </p>
        </div>
        {uploadButton}
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Total files" value={stats.total} />
        <StatCard label="Images" value={stats.images} />
        <StatCard label="PDFs" value={stats.pdfs} />
        <StatCard label="Videos" value={stats.videos} />
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="grid gap-4 p-4 sm:grid-cols-2 sm:p-4 lg:grid-cols-[16rem_1fr_auto] lg:items-end">
          <SearchSelect
            label="Context"
            options={CONTEXT_FILTER_OPTIONS}
            value={kind}
            onChange={(opt) => {
              setKind(opt.value as KindFilter);
              setRefIdInput('');
            }}
            isClearable={false}
          />

          <div className={cn('flex flex-col gap-1.5', !needsRefId(kind) && 'hidden sm:flex')}>
            <Label htmlFor="evidence-filter-ref">Reference ID</Label>
            <Input
              id="evidence-filter-ref"
              placeholder={needsRefId(kind) ? 'e.g. CLS-01' : 'Select a context to filter by ID'}
              value={refIdInput}
              onChange={(e) => setRefIdInput(e.target.value)}
              disabled={!needsRefId(kind)}
              autoComplete="off"
            />
          </div>

          <Button
            type="button"
            variant="outline"
            onClick={clearFilters}
            disabled={!isFiltered && !refIdInput}
            className="w-full lg:w-auto"
          >
            <X className="mr-2 size-4" />
            Clear
          </Button>
        </CardContent>
      </Card>

      {/* Results */}
      {isLoading ? (
        <EvidenceSkeleton />
      ) : isError ? (
        <Notice tone="danger" title="Unable to load evidence">
          <span>{error.message}</span>
          <Button
            type="button"
            variant="outline"
            onClick={() => refetch()}
            disabled={isFetching}
            className="w-fit"
          >
            {isFetching && <Loader2 className="mr-2 size-4 animate-spin" />}
            Try again
          </Button>
        </Notice>
      ) : evidence.length === 0 ? (
        isFiltered ? (
          <EmptyState
            icon={<SearchX className="size-6" />}
            title="No evidence matches these filters"
            description="Try a different context or reference ID."
            action={
              <Button type="button" variant="outline" onClick={clearFilters}>
                Clear filters
              </Button>
            }
          />
        ) : (
          <EmptyState
            icon={<FolderOpen className="size-6" />}
            title="No evidence uploaded yet"
            description={
              canUpload
                ? 'Upload photos, documents or videos to build the audit trail for this project.'
                : 'Evidence uploaded for this project will appear here.'
            }
            action={uploadButton || undefined}
          />
        )
      ) : (
        <div className={cn(GRID, isFetching && 'opacity-60 transition-opacity')}>
          {evidence.map((item) => (
            <EvidenceCard key={item._id} evidence={item} onOpen={setSelected} />
          ))}
        </div>
      )}

      <EvidenceUploadModal
        open={isUploadOpen}
        projectId={projectId}
        onClose={() => setIsUploadOpen(false)}
      />
      <EvidencePreviewModal evidence={selected} onClose={() => setSelected(null)} />
    </div>
  );
};

export default Evidence;
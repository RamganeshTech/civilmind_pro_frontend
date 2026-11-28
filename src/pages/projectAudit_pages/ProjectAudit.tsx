import { useState, type ReactNode } from 'react';
import { useParams } from 'react-router-dom';
import { AlertCircle, History, RefreshCw } from 'lucide-react';

import { TableContainer, THead, Th, TBody, Tr, Td } from '../../components/ui/Table';
import { SideModal } from '../../components/ui/SideModal';
import { Skeleton } from '../../components/ui/Skeleton';
import { Button } from '../../components/ui/Button';
import { PageHeader } from '../../components/ui/PageHeader';
import { cn } from '../../lib/cn';
import {
  useGetProjectAuditLogs,
  useGetProjectAuditLogById,
} from '../../api_service/projectAudit_api/projectAuditApi'; // adjust path

const LIMIT = 20;

const formatAction = (action: string) => {
  const s = action.replace(/_/g, ' ').toLowerCase();
  return s.charAt(0).toUpperCase() + s.slice(1);
};

const formatDateTime = (d?: string) =>
  d
    ? new Date(d).toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '—';

const DetailRow = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="flex flex-col gap-0.5 border-b border-border py-2.5 last:border-0">
    <span className="text-[11px] font-medium uppercase tracking-wide text-muted">{label}</span>
    <div className="break-words text-sm text-body">{children}</div>
  </div>
);

const ListSkeleton = () => (
  <div className="flex flex-col gap-2" aria-busy="true" aria-label="Loading audit logs">
    {Array.from({ length: 6 }).map((_, i) => (
      <Skeleton key={i} className="h-12 w-full rounded-lg" />
    ))}
  </div>
);

const AuditDetail = ({ projectId, auditId }: { projectId: string; auditId: string }) => {
  const { data: log, isLoading, isError, error } = useGetProjectAuditLogById(projectId, auditId);

  if (isLoading) {
    return (
      <div className="flex flex-col gap-3">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
    );
  }

  if (isError || !log) {
    return (
      <div
        role="alert"
        className="flex items-center gap-2 rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger"
      >
        <AlertCircle className="size-4 shrink-0" />
        <span>{error?.message ?? 'Audit entry not found'}</span>
      </div>
    );
  }

  const hasMeta = !!log.meta && Object.keys(log.meta).length > 0;

  return (
    <div className="flex flex-col">
      <DetailRow label="Action">
        <span className="inline-flex rounded-full bg-primary/10 px-2 py-0.5 font-mono text-xs font-medium text-primary">
                   {log.type}
        </span>
      </DetailRow>
      <DetailRow label="Description">{log.message || '—'}</DetailRow>

      <DetailRow label="Performed by">{log.actor?.actorName || '—'}</DetailRow>
      <DetailRow label="Role">{log.actor?.actorRole || '—'}</DetailRow>
      <DetailRow label="Date & time">{formatDateTime(log.createdAt)}</DetailRow>
      <DetailRow label="Audit ID">
        <span className="font-mono text-xs">{log._id}</span>
      </DetailRow>
      {log.hash && (
        <DetailRow label="Hash">
          <span className="font-mono text-xs">{log.hash}</span>
        </DetailRow>
      )}
      {log.prevHash && (
        <DetailRow label="Previous hash">
          <span className="font-mono text-xs">{log.prevHash}</span>
        </DetailRow>
      )}
            {hasMeta && (
        <DetailRow label="Details">
          <pre className="max-h-64 overflow-auto rounded-lg border border-border bg-table-header p-3 text-xs">
            {JSON.stringify(log.meta, null, 2)}
          </pre>
        </DetailRow>
      )}
    </div>
  );
};

const ProjectAudit = () => {
  const { projectId } = useParams() as { projectId: string };
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const { data, isLoading, isError, error, refetch, isFetching } = useGetProjectAuditLogs(
    projectId,
    { page, limit: LIMIT }
  );

  if (isLoading) return <ListSkeleton />;

  if (isError) {
    return (
      <div
        role="alert"
        className="flex items-start gap-3 rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger"
      >
        <AlertCircle className="mt-0.5 size-4 shrink-0" />
        <div className="flex min-w-0 flex-col gap-2">
          <p className="font-medium">Unable to load audit logs</p>
          <span>{error.message}</span>
          <Button
            type="button"
            variant="outline"
            leftIcon={<RefreshCw className={cn('size-4', isFetching && 'animate-spin')} />}
            onClick={() => refetch()}
            disabled={isFetching}
            className="w-fit"
          >
            Try again
          </Button>
        </div>
      </div>
    );
  }

  const logs = data?.logs ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / LIMIT));

  return (
    <>
      <section aria-labelledby="project-audit-heading" className="flex flex-col gap-2.5">
        <PageHeader
          id="project-audit-heading"
          icon={History}
          title="Project Audit Trail"
          description="Every approval, upload and change recorded for this project."
        />

        {logs.length === 0 ? (
          <div className="rounded-xl border border-border bg-surface py-8 text-center text-sm text-muted">
            No audit entries recorded for this project yet.
          </div>
        ) : (
          <>
            <TableContainer ariaLabel="Project audit log" caption="List of audit entries for this project">
              <THead>
                <tr>
                  <Th className="w-12">S.No</Th>
                  <Th>Action</Th>
                  <Th>Description</Th>
                  <Th>Performed by</Th>
                  <Th>Role</Th>
                  <Th>Date & time</Th>
                </tr>
              </THead>
              <TBody>
                {logs.map((log, idx) => (
                  <Tr
                    key={log._id}
                    onClick={() => setSelectedId(log._id)}
                                        ariaLabel={`View audit entry: ${formatAction(log.type)}`}
                  >
                    <Td className="text-muted">{(page - 1) * LIMIT + idx + 1}</Td>
                    <Td>
                      <span className="inline-flex rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                        {formatAction(log.type)}
                      </span>
                    </Td>
                    <Td className="max-w-[280px] truncate">{log.message || '—'}</Td>
                    <Td>{log.actor?.actorName || '—'}</Td>
                    <Td className="text-xs text-muted">{log.actor?.actorRole || '—'}</Td>
                    <Td className="text-xs text-muted">{formatDateTime(log.createdAt)}</Td>
                  </Tr>
                ))}
              </TBody>
            </TableContainer>

            <div className="flex items-center justify-between gap-2 text-xs text-muted">
              <span>
                Page {page} of {totalPages} · {total} entries
              </span>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page <= 1 || isFetching}
                >
                  Previous
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page >= totalPages || isFetching}
                >
                  Next
                </Button>
              </div>
            </div>
          </>
        )}
      </section>

      <SideModal
        isOpen={!!selectedId}
        onClose={() => setSelectedId(null)}
        title="Audit entry"
      >
        {selectedId && <AuditDetail projectId={projectId} auditId={selectedId} />}
      </SideModal>
    </>
  );
};

export default ProjectAudit;
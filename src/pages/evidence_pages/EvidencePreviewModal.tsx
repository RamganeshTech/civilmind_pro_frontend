import { Copy, ExternalLink } from 'lucide-react';
import { Modal } from '../../components/ui/Modal';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { toast } from '../../components/ui/toast/Toast';
import type { IEvidence } from '../../api_service/evidence_api/evidenceApi'; // adjust path
import {
    FILE_TYPE_META,
    formatDateTime,
    getContextText,
    getUploaderName,
} from './evidenceUtils';

interface EvidencePreviewModalProps {
    evidence: IEvidence | null;
    onClose: () => void;
}

const Viewer = ({ evidence }: { evidence: IEvidence }) => {
    const proof = evidence.proof;
    const name = proof?.originalName || 'Evidence file';
    const meta = FILE_TYPE_META[proof?.type ?? 'other'];
    const Icon = meta.icon;

    if (!proof?.url) {
        return (
            <div className="flex h-48 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-table-header text-sm text-muted">
                <Icon className="size-8" strokeWidth={1.5} />
                File link unavailable
            </div>
        );
    }

    if (proof.type === 'image') {
        return (
            <div className="flex max-h-[55vh] items-center justify-center overflow-hidden rounded-xl border border-border bg-table-header">
                <img src={proof.url} alt={name} className="max-h-[55vh] w-full object-contain" />
            </div>
        );
    }
    if (proof.type === 'pdf') {
        return (
            <iframe
                src={proof.url}
                title={name}
                className="h-[55vh] w-full rounded-xl border border-border bg-table-header"
            />
        );
    }
    if (proof.type === 'video') {
        return (
            <video
                src={proof.url}
                controls
                className="max-h-[55vh] w-full rounded-xl border border-border bg-heading"
            />
        );
    }
    return (
        <div className="flex h-48 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-table-header text-sm text-muted">
            <Icon className="size-8" strokeWidth={1.5} />
            Preview not available for this file type
        </div>
    );
};

const Detail = ({ label, children }: { label: string; children: React.ReactNode }) => (
    <div className="flex flex-col gap-0.5">
        <dt className="text-xs font-medium uppercase tracking-wide text-muted">{label}</dt>
        <dd className="min-w-0 break-words text-sm text-body">{children}</dd>
    </div>
);

export const EvidencePreviewModal = ({ evidence, onClose }: EvidencePreviewModalProps) => {
    const handleCopyHash = async () => {
        if (!evidence) return;
        try {
            await navigator.clipboard.writeText(evidence.sha256);
            toast.success('SHA-256 copied');
        } catch {
            toast.error('Unable to copy to clipboard');
        }
    };

    const openInNewTab = () => {
        if (evidence?.proof?.url) window.open(evidence.proof.url, '_blank', 'noopener,noreferrer');
    };

    const meta = FILE_TYPE_META[evidence?.proof?.type ?? 'other'];

    return (
        <Modal
            open={!!evidence}
            onClose={onClose}
            size="xl"
            title={evidence?.proof?.originalName || 'Evidence'}
            subtitle={evidence ? `Uploaded ${formatDateTime(evidence.createdAt)}` : undefined}
            footer={
                <>
                    <Button type="button" variant="outline" onClick={onClose} className="w-full sm:w-auto">
                        Close
                    </Button>
                    <Button
                        type="button"
                        onClick={openInNewTab}
                        disabled={!evidence?.proof?.url}
                        className="w-full sm:w-auto"
                    >
                        <ExternalLink className="mr-2 size-4" />
                        Open in new tab
                    </Button>
                </>
            }
        >
            {evidence && (
                <div className="flex flex-col gap-5">
                    <Viewer evidence={evidence} />

                    <dl className="grid gap-4 sm:grid-cols-2">
                        <Detail label="Type">
                            {/* <Badge tone={meta.tone}>{meta.label}</Badge> */}
                            <Badge variant={meta.variant} size="sm" role="presentation">
                                {meta.label}
                            </Badge>
                        </Detail>
                        <Detail label="Context">{getContextText(evidence)}</Detail>
                        <Detail label="Uploaded by">
                            {getUploaderName(evidence)}
                            <span className="ml-1.5 text-muted">({evidence.uploadedByRole})</span>
                        </Detail>
                        <Detail label="Uploaded at">{formatDateTime(evidence.createdAt)}</Detail>
                        <div className="sm:col-span-2">
                            <Detail label="SHA-256 (integrity fingerprint)">
                                <div className="flex items-start gap-2">
                                    <code className="min-w-0 flex-1 break-all rounded-md border border-border bg-table-header px-2.5 py-1.5 font-mono text-xs text-body">
                                        {evidence.sha256}
                                    </code>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        aria-label="Copy SHA-256"
                                        onClick={handleCopyHash}
                                        className="size-8 shrink-0 p-0"
                                    >
                                        <Copy className="size-4" />
                                    </Button>
                                </div>
                            </Detail>
                        </div>
                    </dl>
                </div>
            )}
        </Modal>
    );
};
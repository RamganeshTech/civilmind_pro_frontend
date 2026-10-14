import { useState } from 'react';
import { Fingerprint } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import type { IEvidence } from '../../api_service/evidence_api/evidenceApi'; // adjust path
import {
    FILE_TYPE_META,
    formatDateTime,
    getContextText,
    getUploaderName,
    shortHash,
} from './evidenceUtils';

interface EvidenceCardProps {
    evidence: IEvidence;
    onOpen: (evidence: IEvidence) => void;
}

export const EvidenceCard = ({ evidence, onOpen }: EvidenceCardProps) => {
    const [imageFailed, setImageFailed] = useState(false);

    const proof = evidence.proof;
    const meta = FILE_TYPE_META[proof?.type ?? 'other'];
    const TypeIcon = meta.icon;
    const name = proof?.originalName || 'Untitled file';
    const showImage = proof?.type === 'image' && !!proof.url && !imageFailed;

    return (
        <Card className="flex flex-col transition-shadow hover:shadow-md">
            {/* Native button: the whole card body is one accessible click target */}
            <button
                type="button"
                onClick={() => onOpen(evidence)}
                aria-label={`View evidence ${name}`}
                className="flex flex-1 flex-col rounded-t-xl text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
                <div className="flex aspect-4/3 w-full items-center justify-center overflow-hidden rounded-t-xl border-b border-border bg-table-header">
                    {showImage ? (
                        <img
                            src={proof.url}
                            alt={name}
                            loading="lazy"
                            onError={() => setImageFailed(true)}
                            className="size-full object-cover"
                        />
                    ) : (
                        <div className="flex flex-col items-center gap-2 text-muted">
                            <TypeIcon className="size-10" strokeWidth={1.5} />
                            <span className="text-xs font-medium uppercase tracking-wide">{meta.label}</span>
                        </div>
                    )}
                </div>

                <div className="flex flex-col gap-3 p-4">
                    <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-heading" title={name}>
                            {name}
                        </p>
                        <p className="mt-0.5 text-xs text-muted">{formatDateTime(evidence.createdAt)}</p>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                        {/* <Badge tone={meta.tone}>{meta.label}</Badge>
            <Badge>{getContextText(evidence)}</Badge> */}

                        <Badge variant={meta.variant} size="sm" role="presentation">
                            {meta.label}
                        </Badge>
                        <Badge size="sm" role="presentation" className="max-w-full">
                            <span className="truncate">{getContextText(evidence)}</span>
                        </Badge>
                    </div>
                </div>
            </button>

            <div className="mt-auto flex items-center justify-between gap-3 border-t border-border px-4 py-2.5 text-xs text-muted">
                <span className="truncate" title={`${getUploaderName(evidence)} (${evidence.uploadedByRole})`}>
                    {getUploaderName(evidence)}
                </span>
                <span className="flex shrink-0 items-center gap-1 font-mono" title={evidence.sha256}>
                    <Fingerprint className="size-3.5" />
                    {shortHash(evidence.sha256)}
                </span>
            </div>
        </Card>
    );
};
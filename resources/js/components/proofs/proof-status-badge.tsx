import { cn } from '@/lib/utils';
import { isApproved, type ProofRecord } from '@/lib/proofs';

export function ProofStatusBadge({
    status,
    className,
}: {
    status: ProofRecord['status'];
    className?: string;
}) {
    const approved = isApproved({ status });

    return (
        <span
            className={cn(
                'inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 text-[11px] font-semibold',
                approved
                    ? 'bg-leaf-tint text-leaf'
                    : 'bg-amber-tint text-amber-ink',
                className,
            )}
        >
            <span
                aria-hidden="true"
                className={cn(
                    'size-1.5 rounded-full',
                    approved ? 'bg-leaf-dot' : 'bg-amber',
                )}
            />
            {approved ? 'Approved' : 'In review'}
        </span>
    );
}

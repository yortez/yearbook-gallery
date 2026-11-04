import { cn } from '@/lib/utils';
import { PROOF_FILTERS, type ProofFilter } from '@/lib/proofs';

export function ProofFilterList({
    value,
    counts,
    onChange,
    className,
}: {
    value: ProofFilter;
    counts: Record<ProofFilter, number>;
    onChange: (filter: ProofFilter) => void;
    className?: string;
}) {
    return (
        <div
            role="group"
            aria-label="Filter proofs by status"
            className={cn('flex flex-wrap items-center gap-2', className)}
        >
            {PROOF_FILTERS.map((filter) => {
                const active = filter.id === value;

                return (
                    <button
                        key={filter.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => onChange(filter.id)}
                        className={cn(
                            'flex h-8 items-center gap-1.5 rounded-full px-3.5 text-[12px] transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ink/20',
                            active
                                ? 'bg-ink font-medium text-paper'
                                : 'border border-line bg-sheet text-ink-body hover:border-ink/40',
                        )}
                    >
                        {filter.label}
                        <span
                            className={cn(
                                'tabular-nums',
                                active ? 'text-paper/60' : 'text-ink-muted',
                            )}
                        >
                            {counts[filter.id]}
                        </span>
                    </button>
                );
            })}
        </div>
    );
}

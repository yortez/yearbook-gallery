import { Head, Link } from '@inertiajs/react';
import {
    Copy,
    Ellipsis,
    FileText,
    FileUp,
    Search,
    SearchX,
    Upload,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { ProofChecklistProgress } from '@/components/proofs/proof-checklist-progress';
import { ProofFilterList } from '@/components/proofs/proof-filter-list';
import { ProofStatusBadge } from '@/components/proofs/proof-status-badge';
import { ProofUploadDialog } from '@/components/proofs/proof-upload-dialog';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import {
    countProofs,
    groupProofsByYear,
    matchesFilter,
    matchesQuery,
    pluralizeProofs,
    proofFileUrl,
    proofStatistics,
    type ProofFilter,
    type ProofRecord,
} from '@/lib/proofs';
import { cn } from '@/lib/utils';
import { dashboard } from '@/routes';

function ProofRow({
    proof,
    checklistTotal,
    onCopyLink,
}: {
    proof: ProofRecord;
    checklistTotal: number;
    onCopyLink: (proof: ProofRecord) => void;
}) {
    return (
        <tr className="border-t border-line-soft transition-colors hover:bg-veil/40">
            <td className="px-4 py-2.5">
                <Link
                    href={proofFileUrl(proof)}
                    target="_blank"
                    rel="noreferrer"
                    className="group flex items-center gap-3 rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ink/20"
                >
                    <span
                        aria-hidden="true"
                        className="grid size-9 shrink-0 place-items-center rounded-[5px] border border-line bg-paper text-ink-soft transition-colors group-hover:border-ink/30 group-hover:text-ink"
                    >
                        <FileText className="size-4" />
                    </span>
                    <span className="min-w-0">
                        <span className="block truncate text-[13px] leading-5 font-semibold text-ink-body group-hover:text-ink">
                            {proof.title}
                        </span>
                        <span className="block text-[11px] text-ink-muted">
                            {proof.revision || 'Original proof'}
                        </span>
                    </span>
                </Link>
            </td>
            <td className="px-3 py-2.5 text-[12.5px] text-ink-soft">
                {proof.section}
            </td>
            <td className="px-3 py-2.5">
                <ProofChecklistProgress
                    checked={proof.checkedItems}
                    total={checklistTotal}
                />
            </td>
            <td className="px-3 py-2.5 text-[12px]">
                {proof.openIssues === 0 ? (
                    <span className="text-ink-faint">None</span>
                ) : (
                    <span className="font-medium text-rust">
                        {proof.openIssues} open
                    </span>
                )}
            </td>
            <td className="px-3 py-2.5">
                <ProofStatusBadge status={proof.status} />
            </td>
            <td className="px-3 py-2.5 text-[12px] text-ink-muted tabular-nums">
                {proof.updatedAt ?? 'Just now'}
            </td>
            <td className="px-2 py-2.5">
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            aria-label={`Actions for ${proof.title}`}
                            className="size-7 rounded-full px-0 text-ink-muted hover:bg-veil hover:text-ink"
                        >
                            <Ellipsis className="size-4" aria-hidden="true" />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-44">
                        <DropdownMenuItem asChild>
                            <Link
                                href={proofFileUrl(proof)}
                                target="_blank"
                                rel="noreferrer"
                            >
                                Open proof
                            </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem
                            onSelect={() => onCopyLink(proof)}
                            className="text-ink-body"
                        >
                            <Copy className="size-3.5" aria-hidden="true" />
                            Copy link
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            </td>
        </tr>
    );
}

export default function Dashboard({
    proofs,
    checklistTotal,
}: {
    proofs: ProofRecord[];
    checklistTotal: number;
}) {
    const [activeFilter, setActiveFilter] = useState<ProofFilter>('all');
    const [search, setSearch] = useState('');
    const [uploadOpen, setUploadOpen] = useState(false);

    const statistics = useMemo(() => proofStatistics(proofs), [proofs]);

    const filterCounts = useMemo(
        () => ({
            all: countProofs(proofs, 'all'),
            in_review: countProofs(proofs, 'in_review'),
            approved: countProofs(proofs, 'approved'),
        }),
        [proofs],
    );

    const visibleProofs = useMemo(
        () =>
            proofs.filter(
                (proof) =>
                    matchesFilter(proof, activeFilter) &&
                    matchesQuery(proof, search),
            ),
        [proofs, activeFilter, search],
    );

    const yearGroups = useMemo(
        () => groupProofsByYear(visibleProofs),
        [visibleProofs],
    );

    const isFiltered = activeFilter !== 'all' || search.trim() !== '';

    const statItems = [
        { label: 'Proofs', value: statistics.total, tone: 'text-ink' },
        {
            label: 'In review',
            value: statistics.inReview,
            tone: 'text-amber-ink',
        },
        { label: 'Approved', value: statistics.approved, tone: 'text-leaf' },
        { label: 'Open notes', value: statistics.openNotes, tone: 'text-rust' },
    ];

    function clearFilters() {
        setActiveFilter('all');
        setSearch('');
    }

    function copyProofLink(proof: ProofRecord) {
        if (typeof window === 'undefined') {
            return;
        }

        navigator.clipboard
            .writeText(
                new URL(proofFileUrl(proof), window.location.origin).href,
            )
            .then(() => toast.success('Proof link copied'))
            .catch(() => toast.error('Could not copy the link'));
    }

    return (
        <>
            <Head title="Proof library" />
            <main className="min-h-full bg-paper px-5 py-7 text-ink sm:px-7 lg:px-9 lg:py-8">
                <div className="mx-auto w-full max-w-[1500px]">
                    <header className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between lg:gap-10">
                        <div>
                            <h1 className="text-[30px] leading-none font-semibold tracking-[-0.025em] text-ink sm:text-[34px]">
                                Proof library
                            </h1>
                            <dl className="mt-5 flex flex-wrap items-stretch gap-y-3">
                                {statItems.map((item, index) => (
                                    <div
                                        key={item.label}
                                        className={cn(
                                            'flex flex-col-reverse gap-1',
                                            index === 0
                                                ? 'pr-5'
                                                : 'border-l border-line px-5',
                                        )}
                                    >
                                        <dt className="text-[11px] font-medium tracking-[0.14em] text-ink-muted uppercase">
                                            {item.label}
                                        </dt>
                                        <dd
                                            className={cn(
                                                'text-[26px] leading-none font-semibold tracking-[-0.02em] tabular-nums',
                                                item.tone,
                                            )}
                                        >
                                            {item.value}
                                        </dd>
                                    </div>
                                ))}
                            </dl>
                        </div>

                        <div className="flex w-full shrink-0 flex-col gap-2 sm:flex-row sm:items-center lg:w-auto lg:pt-1">
                            <div className="relative w-full sm:w-60">
                                <Search
                                    aria-hidden="true"
                                    className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-muted"
                                />
                                <Input
                                    value={search}
                                    onChange={(event) =>
                                        setSearch(event.target.value)
                                    }
                                    placeholder="Search proofs"
                                    aria-label="Search proofs"
                                    className="h-10 w-full rounded-md border-line bg-white pr-3 pl-9 text-[13px] text-ink shadow-none placeholder:text-ink-faint focus-visible:border-ink focus-visible:ring-ink/15"
                                />
                            </div>
                            <Button
                                type="button"
                                onClick={() => setUploadOpen(true)}
                                className="h-10 gap-2 rounded-md bg-ink px-4 text-[13px] font-medium text-paper hover:bg-ink-body"
                            >
                                <FileUp className="size-4" aria-hidden="true" />
                                Upload proof
                            </Button>
                        </div>
                    </header>

                    <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
                        <ProofFilterList
                            value={activeFilter}
                            counts={filterCounts}
                            onChange={setActiveFilter}
                        />
                        <p className="text-[12px] text-ink-muted tabular-nums">
                            {isFiltered
                                ? `${visibleProofs.length} of ${pluralizeProofs(statistics.total)}`
                                : pluralizeProofs(statistics.total)}
                        </p>
                    </div>

                    <div className="mt-4 overflow-hidden rounded-lg border border-line bg-sheet">
                        {yearGroups.length > 0 ? (
                            <div className="overflow-x-auto">
                                <table className="w-full min-w-[900px] border-collapse text-left">
                                    <caption className="sr-only">
                                        Proofs grouped by school year
                                    </caption>
                                    <thead>
                                        <tr className="bg-veil text-[10px] font-semibold tracking-[0.13em] text-ink-muted uppercase">
                                            <th
                                                scope="col"
                                                className="px-4 py-2.5 font-semibold"
                                            >
                                                Proof
                                            </th>
                                            <th
                                                scope="col"
                                                className="px-3 py-2.5 font-semibold"
                                            >
                                                Section
                                            </th>
                                            <th
                                                scope="col"
                                                className="px-3 py-2.5 font-semibold"
                                            >
                                                Review checks
                                            </th>
                                            <th
                                                scope="col"
                                                className="px-3 py-2.5 font-semibold"
                                            >
                                                Open notes
                                            </th>
                                            <th
                                                scope="col"
                                                className="px-3 py-2.5 font-semibold"
                                            >
                                                Status
                                            </th>
                                            <th
                                                scope="col"
                                                className="px-3 py-2.5 font-semibold"
                                            >
                                                Updated
                                            </th>
                                            <th
                                                scope="col"
                                                className="w-12 px-2 py-2.5"
                                            >
                                                <span className="sr-only">
                                                    Actions
                                                </span>
                                            </th>
                                        </tr>
                                    </thead>

                                    {yearGroups.map((group) => (
                                        <tbody key={group.schoolYear}>
                                            <tr className="bg-veil/70">
                                                <th
                                                    scope="colgroup"
                                                    colSpan={7}
                                                    className="border-t border-line px-4 py-2 text-left font-normal"
                                                >
                                                    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                                                        <span className="text-[15px] font-semibold tracking-[-0.01em] text-ink tabular-nums">
                                                            {group.schoolYear}
                                                        </span>
                                                        <span className="text-[11px] text-ink-muted tabular-nums">
                                                            {pluralizeProofs(
                                                                group.proofs
                                                                    .length,
                                                            )}
                                                        </span>
                                                        <span
                                                            aria-hidden="true"
                                                            className="h-3 w-px bg-line"
                                                        />
                                                        <span className="text-[11px] text-ink-muted tabular-nums">
                                                            {group.inReview} in
                                                            review
                                                        </span>
                                                        <span
                                                            aria-hidden="true"
                                                            className="h-3 w-px bg-line"
                                                        />
                                                        <span className="text-[11px] text-ink-muted tabular-nums">
                                                            {group.approved}{' '}
                                                            approved
                                                        </span>
                                                    </div>
                                                </th>
                                            </tr>
                                            {group.proofs.map((proof) => (
                                                <ProofRow
                                                    key={proof.id}
                                                    proof={proof}
                                                    checklistTotal={
                                                        checklistTotal
                                                    }
                                                    onCopyLink={copyProofLink}
                                                />
                                            ))}
                                        </tbody>
                                    ))}
                                </table>
                            </div>
                        ) : (
                            <div className="flex min-h-64 flex-col items-center justify-center px-6 py-12 text-center">
                                <span
                                    aria-hidden="true"
                                    className="mb-3 grid size-10 place-items-center rounded-md border border-line bg-paper text-ink-soft"
                                >
                                    <SearchX className="size-4" />
                                </span>
                                <h2 className="text-[14px] font-semibold text-ink">
                                    {statistics.total === 0
                                        ? 'Your proof library is ready'
                                        : 'No proofs match this view'}
                                </h2>
                                <p className="mt-1 max-w-sm text-[12.5px] leading-6 text-ink-muted">
                                    {statistics.total === 0
                                        ? 'Upload a yearbook PDF to start a print review.'
                                        : 'Try a different search term or status filter.'}
                                </p>
                                {statistics.total === 0 ? (
                                    <Button
                                        type="button"
                                        onClick={() => setUploadOpen(true)}
                                        className="mt-4 h-9 rounded-md bg-ink px-4 text-[13px] font-medium text-paper hover:bg-ink-body"
                                    >
                                        Upload proof
                                    </Button>
                                ) : (
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={clearFilters}
                                        className="mt-4 h-9 rounded-md border-line px-4 text-[13px] text-ink-body hover:border-ink/40 hover:bg-transparent"
                                    >
                                        Clear filters
                                    </Button>
                                )}
                            </div>
                        )}
                    </div>

                    <div className="mt-5 flex flex-col items-start gap-3.5 rounded-lg border-t-2 border-rust bg-sheet px-4 py-3.5 ring-1 ring-line sm:flex-row sm:items-center">
                        <span
                            aria-hidden="true"
                            className="grid size-9 shrink-0 place-items-center rounded-md border border-line bg-white text-ink"
                        >
                            <FileUp className="size-4" />
                        </span>
                        <p className="text-[12.5px] leading-5 text-ink-body">
                            <span className="font-semibold text-ink">
                                Add a proof
                            </span>{' '}
                            — drop a PDF, then set the title, school year,
                            section and revision. Up to 50 MB.
                        </p>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setUploadOpen(true)}
                            className="h-9 shrink-0 gap-1.5 rounded-md border-line bg-white px-3.5 text-[12.5px] font-medium text-ink-body hover:border-ink/40 hover:bg-white sm:ml-auto"
                        >
                            <Upload className="size-3.5" aria-hidden="true" />
                            Choose PDF
                        </Button>
                    </div>
                </div>
            </main>

            <ProofUploadDialog open={uploadOpen} onOpenChange={setUploadOpen} />
        </>
    );
}

Dashboard.layout = {
    breadcrumbs: [
        {
            title: 'Dashboard',
            href: dashboard(),
        },
    ],
};

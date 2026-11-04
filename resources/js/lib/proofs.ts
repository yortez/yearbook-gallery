export type ProofRecord = {
    id: number;
    title: string;
    schoolYear: number;
    section: string;
    revision: string | null;
    status: string;
    openIssues: number;
    checkedItems: number;
    updatedAt: string | null;
};

export type ProofFilter = 'all' | 'in_review' | 'approved';

export type ProofYearGroup = {
    schoolYear: number;
    proofs: ProofRecord[];
    inReview: number;
    approved: number;
};

export type ProofStatistics = {
    total: number;
    inReview: number;
    approved: number;
    openNotes: number;
};

export const PROOF_FILTERS: { id: ProofFilter; label: string }[] = [
    { id: 'all', label: 'All proofs' },
    { id: 'in_review', label: 'In review' },
    { id: 'approved', label: 'Approved' },
];

export function isApproved(proof: Pick<ProofRecord, 'status'>): boolean {
    return proof.status === 'approved';
}

/**
 * A proof is either approved or still in review; the table treats every
 * non-approved status as "in review" so unknown statuses never disappear.
 */
export function matchesFilter(
    proof: ProofRecord,
    filter: ProofFilter,
): boolean {
    if (filter === 'all') {
        return true;
    }

    return filter === 'approved' ? isApproved(proof) : !isApproved(proof);
}

export function matchesQuery(proof: ProofRecord, query: string): boolean {
    const needle = query.trim().toLowerCase();

    if (needle === '') {
        return true;
    }

    return `${proof.title} ${proof.section} ${proof.schoolYear} ${proof.revision ?? ''}`
        .toLowerCase()
        .includes(needle);
}

export function countProofs(
    proofs: ProofRecord[],
    filter: ProofFilter,
): number {
    return proofs.filter((proof) => matchesFilter(proof, filter)).length;
}

export function proofStatistics(proofs: ProofRecord[]): ProofStatistics {
    return proofs.reduce<ProofStatistics>(
        (statistics, proof) => ({
            total: statistics.total + 1,
            inReview: statistics.inReview + (isApproved(proof) ? 0 : 1),
            approved: statistics.approved + (isApproved(proof) ? 1 : 0),
            openNotes: statistics.openNotes + proof.openIssues,
        }),
        { total: 0, inReview: 0, approved: 0, openNotes: 0 },
    );
}

/**
 * Groups proofs under their school year, newest year first, while keeping the
 * order the server sent inside each year.
 */
export function groupProofsByYear(proofs: ProofRecord[]): ProofYearGroup[] {
    const buckets = new Map<number, ProofRecord[]>();

    for (const proof of proofs) {
        const bucket = buckets.get(proof.schoolYear) ?? [];
        bucket.push(proof);
        buckets.set(proof.schoolYear, bucket);
    }

    return [...buckets.entries()]
        .sort(([firstYear], [secondYear]) => secondYear - firstYear)
        .map(([schoolYear, rows]) => ({
            schoolYear,
            proofs: rows,
            inReview: rows.filter((row) => !isApproved(row)).length,
            approved: rows.filter((row) => isApproved(row)).length,
        }));
}

/**
 * A proof is a PDF, so the record links straight to its private file route.
 */
export function proofFileUrl(proof: ProofRecord): string {
    return `/proofs/${proof.id}/file`;
}

export function pluralizeProofs(count: number): string {
    return count === 1 ? '1 proof' : `${count} proofs`;
}

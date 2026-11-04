import { Head, Link } from '@inertiajs/react';
import { ArrowUpRight, BookOpen, Search } from 'lucide-react';
import { useState } from 'react';
import PdfFirstPagePreview from '@/components/pdf-first-page-preview';

type PublicLayout = {
    id: number;
    title: string;
    schoolYear: number;
    section: string;
    fileUrl: string;
};

export default function PublicYearbook({
    layouts,
}: {
    layouts: PublicLayout[];
}) {
    const [search, setSearch] = useState('');
    const [selectedYear, setSelectedYear] = useState('all');
    const years = [...new Set(layouts.map((layout) => layout.schoolYear))].sort(
        (first, second) => second - first,
    );
    const visibleLayouts = layouts.filter((layout) => {
        const matchesSearch =
            `${layout.title} ${layout.section} ${layout.schoolYear}`
                .toLowerCase()
                .includes(search.trim().toLowerCase());

        return (
            matchesSearch &&
            (selectedYear === 'all' || `${layout.schoolYear}` === selectedYear)
        );
    });

    return (
        <>
            <Head title="Yearbook library" />
            <main className="min-h-screen bg-[#f3f1e9] px-4 py-6 text-[#202923] sm:px-7 lg:px-10 lg:py-9">
                <div className="mx-auto max-w-370">
                    <header className="flex items-center justify-between border-b border-[#d6d7cd] pb-5">
                        <Link
                            href="/yearbooks"
                            className="text-sm font-bold tracking-[0.2em] text-[#203b2c]"
                        >
                            PRIMUS
                        </Link>
                        <span className="text-xs font-medium tracking-[0.14em] text-[#788179] uppercase">
                            The yearbook library
                        </span>
                    </header>

                    <section className="grid gap-8 border-b border-[#d6d7cd] py-9 md:grid-cols-[minmax(0,1fr)_auto] md:items-end md:py-14">
                        <div>
                            <p className="mb-3 text-[10px] font-semibold tracking-[0.2em] text-[#bd704c] uppercase">
                                Stories worth keeping
                            </p>
                            <h1 className="max-w-3xl font-serif text-4xl leading-[1.05] text-[#203b2c] sm:text-5xl lg:text-6xl">
                                The years,{' '}
                                <span className="italic">in print.</span>
                            </h1>
                            <p className="mt-4 max-w-xl text-sm leading-6 text-[#687168]">
                                Browse yearbooks shared by the PRIMUS community.
                            </p>
                        </div>
                        <div className="flex items-center gap-3 border-l-2 border-[#c87551] py-1 pl-4 text-sm text-[#526056]">
                            <BookOpen
                                className="size-4 text-[#52715d]"
                                aria-hidden="true"
                            />
                            <span>
                                <strong className="font-semibold text-[#203b2c]">
                                    {layouts.length}
                                </strong>{' '}
                                {layouts.length === 1 ? 'edition' : 'editions'}
                            </span>
                        </div>
                    </section>

                    <section aria-label="Published yearbooks" className="pt-7">
                        <div className="flex flex-col gap-3 border-b border-[#d6d7cd] pb-4 sm:flex-row sm:items-center sm:justify-between">
                            <h2 className="font-serif text-2xl text-[#203b2c]">
                                Browse editions
                            </h2>
                            <div className="flex flex-col gap-3 sm:flex-row">
                                <label className="flex h-10 items-center gap-2 border border-[#d4d7ce] bg-white px-3 sm:w-64">
                                    <Search
                                        className="size-4 shrink-0 text-[#7b857d]"
                                        aria-hidden="true"
                                    />
                                    <span className="sr-only">
                                        Search yearbooks
                                    </span>
                                    <input
                                        value={search}
                                        onChange={(event) =>
                                            setSearch(event.target.value)
                                        }
                                        className="w-full bg-transparent text-sm outline-none placeholder:text-[#9aa19b]"
                                        placeholder="Search editions…"
                                    />
                                </label>
                                <label className="flex h-10 items-center gap-2 border border-[#d4d7ce] bg-white px-3 text-sm text-[#58645b]">
                                    <span className="sr-only">
                                        Filter by year
                                    </span>
                                    <select
                                        value={selectedYear}
                                        onChange={(event) =>
                                            setSelectedYear(event.target.value)
                                        }
                                        className="h-full min-w-28 bg-transparent outline-none"
                                    >
                                        <option value="all">All years</option>
                                        {years.map((year) => (
                                            <option key={year} value={year}>
                                                {year}
                                            </option>
                                        ))}
                                    </select>
                                </label>
                            </div>
                        </div>

                        {visibleLayouts.length > 0 ? (
                            <div className="grid gap-x-5 gap-y-8 pt-6 sm:grid-cols-2 lg:grid-cols-3">
                                {visibleLayouts.map((layout) => (
                                    <article
                                        key={layout.id}
                                        className="group min-w-0"
                                    >
                                        <Link
                                            href={layout.fileUrl}
                                            target="_blank"
                                            rel="noreferrer"
                                            aria-label={`Open ${layout.title} yearbook`}
                                            className="relative block aspect-[1.34/1] overflow-hidden border border-[#d5d8cf] bg-[#e6e5dc] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#52715d]"
                                        >
                                            <PdfFirstPagePreview
                                                title={layout.title}
                                                url={layout.fileUrl}
                                            />
                                            <span className="absolute inset-0 bg-[#203b2c]/0 transition-colors group-hover:bg-[#203b2c]/10" />
                                            <span className="absolute right-3 bottom-3 flex size-9 items-center justify-center bg-[#f3f1e9] text-[#203b2c] opacity-0 transition-opacity group-hover:opacity-100">
                                                <ArrowUpRight
                                                    className="size-4"
                                                    aria-hidden="true"
                                                />
                                            </span>
                                        </Link>
                                        <div className="flex items-start justify-between gap-3 pt-3">
                                            <div className="min-w-0">
                                                <h3 className="truncate text-sm font-semibold text-[#283c2e]">
                                                    {layout.title}
                                                </h3>
                                                <p className="mt-1 truncate text-xs text-[#788179]">
                                                    {layout.section}{' '}
                                                    <span className="px-1 text-[#bd704c]">
                                                        /
                                                    </span>{' '}
                                                    {layout.schoolYear}
                                                </p>
                                            </div>
                                            <span className="shrink-0 pt-0.5 text-xs font-medium text-[#52715d]">
                                                View yearbook
                                            </span>
                                        </div>
                                    </article>
                                ))}
                            </div>
                        ) : (
                            <div className="flex min-h-72 flex-col items-center justify-center px-6 text-center">
                                <span className="mb-4 flex size-12 items-center justify-center bg-[#e6ebe3] text-[#52715d]">
                                    <BookOpen
                                        className="size-5"
                                        aria-hidden="true"
                                    />
                                </span>
                                <h3 className="font-serif text-xl text-[#283c2e]">
                                    {layouts.length === 0
                                        ? 'The collection is getting started.'
                                        : 'No editions found.'}
                                </h3>
                                <p className="mt-2 max-w-sm text-sm leading-6 text-[#7a847c]">
                                    {layouts.length === 0
                                        ? 'Published yearbooks will appear here.'
                                        : 'Try a different title, section, or year.'}
                                </p>
                            </div>
                        )}
                    </section>

                    <footer className="mt-14 border-t border-[#d6d7cd] py-5 text-xs tracking-[0.14em] text-[#788179] uppercase">
                        PRIMUS <span className="px-1 text-[#bd704c]">/</span>{' '}
                        Yearbook archive
                    </footer>
                </div>
            </main>
        </>
    );
}

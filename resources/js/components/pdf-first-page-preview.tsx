import { FileText } from 'lucide-react';
// The default pdf.js build calls Map.prototype.getOrInsertComputed, which no
// browser has shipped yet; the legacy build carries that polyfill.
import {
    getDocument,
    GlobalWorkerOptions,
} from 'pdfjs-dist/legacy/build/pdf.mjs';
import workerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';
import { useEffect, useRef, useState } from 'react';

GlobalWorkerOptions.workerSrc = workerUrl;

type Props = {
    title: string;
    url: string;
};

export default function PdfFirstPagePreview({ title, url }: Props) {
    const containerRef = useRef<HTMLDivElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [status, setStatus] = useState<'loading' | 'ready' | 'error'>(
        'loading',
    );

    useEffect(() => {
        let cancelled = false;
        let renderTask: { cancel: () => void } | undefined;
        let loadingTask: ReturnType<typeof getDocument> | undefined;
        let resizeObserver: ResizeObserver | undefined;

        const renderFirstPage = async () => {
            try {
                loadingTask = getDocument({ url });
                const document = await loadingTask.promise;
                const page = await document.getPage(1);
                const container = containerRef.current;

                if (cancelled || !container) {
                    return;
                }

                const baseViewport = page.getViewport({ scale: 1 });

                const renderAtCurrentSize = async () => {
                    const canvas = canvasRef.current;
                    const canvasContext = canvas?.getContext('2d');

                    if (
                        cancelled ||
                        !canvas ||
                        !canvasContext ||
                        !container.clientWidth ||
                        !container.clientHeight
                    ) {
                        return;
                    }

                    renderTask?.cancel();
                    const scale = Math.min(
                        container.clientWidth / baseViewport.width,
                        container.clientHeight / baseViewport.height,
                    );
                    const viewport = page.getViewport({ scale });
                    const outputScale = Math.min(
                        window.devicePixelRatio || 1,
                        2,
                    );

                    canvas.width = Math.floor(viewport.width * outputScale);
                    canvas.height = Math.floor(viewport.height * outputScale);
                    canvas.style.width = `${Math.floor(viewport.width)}px`;
                    canvas.style.height = `${Math.floor(viewport.height)}px`;

                    const task = page.render({
                        canvas,
                        viewport,
                        transform:
                            outputScale === 1
                                ? undefined
                                : [outputScale, 0, 0, outputScale, 0, 0],
                    });
                    renderTask = task;

                    try {
                        await task.promise;

                        if (!cancelled) {
                            setStatus('ready');
                        }
                    } catch (error) {
                        if (
                            !cancelled &&
                            !(
                                error instanceof Error &&
                                error.name === 'RenderingCancelledException'
                            )
                        ) {
                            setStatus('error');
                        }
                    }
                };

                resizeObserver = new ResizeObserver(() => {
                    void renderAtCurrentSize();
                });
                resizeObserver.observe(container);
                await renderAtCurrentSize();
            } catch {
                if (!cancelled) {
                    setStatus('error');
                }
            }
        };

        const container = containerRef.current;

        if (container && 'IntersectionObserver' in window) {
            const observer = new IntersectionObserver(
                (entries) => {
                    if (entries.some((entry) => entry.isIntersecting)) {
                        observer.disconnect();
                        void renderFirstPage();
                    }
                },
                { rootMargin: '160px' },
            );

            observer.observe(container);

            return () => {
                cancelled = true;
                observer.disconnect();
                resizeObserver?.disconnect();
                renderTask?.cancel();
                void loadingTask?.destroy();
            };
        }

        void renderFirstPage();

        return () => {
            cancelled = true;
            resizeObserver?.disconnect();
            renderTask?.cancel();
            void loadingTask?.destroy();
        };
    }, [url]);

    return (
        <div
            ref={containerRef}
            role="img"
            aria-label={`${title} first page preview`}
            aria-busy={status === 'loading'}
            className="absolute inset-0 grid place-items-center overflow-hidden bg-veil"
        >
            <canvas
                ref={canvasRef}
                aria-hidden="true"
                className={`pointer-events-none ${status === 'ready' ? '' : 'invisible'}`}
            />
            {status !== 'ready' && (
                <span className="absolute flex flex-col items-center gap-2 px-4 text-center text-xs text-ink-muted">
                    {status === 'error' && (
                        <FileText
                            className="size-6 text-ink-faint"
                            aria-hidden="true"
                        />
                    )}
                    {status === 'loading'
                        ? 'Loading preview'
                        : 'Preview unavailable'}
                </span>
            )}
        </div>
    );
}

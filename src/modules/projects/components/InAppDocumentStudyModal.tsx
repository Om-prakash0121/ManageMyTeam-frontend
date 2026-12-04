'use client';

import type { ProjectDocumentDto, ProjectDocumentPreviewDto } from '@/contracts';
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Eye,
  FileText,
  Lock,
  Maximize2,
  Minimize2,
  Presentation,
  Sheet,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { apiClient } from '../../../shared/api/client';

interface InAppDocumentStudyModalProps {
  projectId: string;
  document: ProjectDocumentDto | null;
  onClose: () => void;
}

interface PreviewResponse {
  document: ProjectDocumentDto;
  preview: ProjectDocumentPreviewDto;
}

function PdfCanvasViewer({
  data,
  scale,
}: {
  data: ArrayBuffer;
  scale: number;
}) {
  const [numPages, setNumPages] = useState(0);
  const [rendering, setRendering] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    const canvasesContainer = containerRef.current;
    if (!canvasesContainer) return;

    const renderPdf = async () => {
      setRendering(true);
      setErrorMsg(null);
      canvasesContainer.innerHTML = '';

      try {
        const pdfjsLib = await import('pdfjs-dist');
        pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

        const loadingTask = pdfjsLib.getDocument({ data: data.slice(0) });
        const pdfDoc = await loadingTask.promise;
        if (cancelled) {
          await loadingTask.destroy();
          return;
        }
        setNumPages(pdfDoc.numPages);

        const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;

        for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum += 1) {
          if (cancelled) break;
          const page = await pdfDoc.getPage(pageNum);
          const viewport = page.getViewport({ scale });

          const wrapper = window.document.createElement('div');
          wrapper.className =
            'relative mx-auto rounded-lg border border-[var(--border)] bg-white shadow-md overflow-hidden';
          wrapper.style.width = `${Math.floor(viewport.width)}px`;

          const pageTag = window.document.createElement('div');
          pageTag.className =
            'bg-slate-100 border-b border-slate-200 px-3 py-1 text-[10px] font-mono text-slate-500 flex justify-between';
          pageTag.textContent = `Page ${pageNum} of ${pdfDoc.numPages}`;

          const canvas = window.document.createElement('canvas');
          canvas.width = Math.floor(viewport.width * dpr);
          canvas.height = Math.floor(viewport.height * dpr);
          canvas.style.width = `${Math.floor(viewport.width)}px`;
          canvas.style.height = `${Math.floor(viewport.height)}px`;
          canvas.className = 'block pointer-events-none select-none';

          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            await page.render({
              canvas,
              canvasContext: ctx,
              viewport,
            }).promise;
          }

          wrapper.appendChild(pageTag);
          wrapper.appendChild(canvas);
          canvasesContainer.appendChild(wrapper);
        }
      } catch {
        if (!cancelled) {
          setErrorMsg('Unable to render PDF pages inside the study viewer.');
        }
      } finally {
        if (!cancelled) {
          setRendering(false);
        }
      }
    };

    void renderPdf();

    return () => {
      cancelled = true;
    };
  }, [data, scale]);

  return (
    <div className="space-y-4">
      {rendering && (
        <div className="flex items-center justify-center py-6 text-xs text-[var(--text-muted)]">
          <span className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-brand-400 border-t-transparent" />
          Rendering PDF pages in read-only canvas...
        </div>
      )}
      {errorMsg && (
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-500">
          {errorMsg}
        </div>
      )}
      {numPages > 0 && !rendering && (
        <div className="text-center text-[11px] font-mono text-[var(--text-muted)]">
          {numPages} {numPages === 1 ? 'page' : 'pages'} · View-only canvas
        </div>
      )}
      <div ref={containerRef} className="space-y-4 pb-4" />
    </div>
  );
}

/**
 * Protected In-App Document Study Viewer.
 * Renders PDFs, PPTX slide decks, DOCX documents, spreadsheets, images, and text
 * natively inside the application with download/save/print controls disabled.
 */
export function InAppDocumentStudyModal({
  projectId,
  document,
  onClose,
}: InAppDocumentStudyModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<ProjectDocumentPreviewDto | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [pdfBytes, setPdfBytes] = useState<ArrayBuffer | null>(null);
  const [zoom, setZoom] = useState(1.1);
  const [slideIdx, setSlideIdx] = useState(0);
  const [sheetIdx, setSheetIdx] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Intercept save/print shortcuts and handle Escape key
  useEffect(() => {
    if (!document) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && ['s', 'p'].includes(e.key.toLowerCase())) {
        e.preventDefault();
        e.stopPropagation();
        toast('Downloads and printing are disabled — view-only study mode', { icon: '🔒' });
        return;
      }
      if (e.key === 'Escape') {
        if (isFullscreen) {
          setIsFullscreen(false);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [document, isFullscreen, onClose]);

  // Load preview metadata and protected content
  useEffect(() => {
    if (!document) return;
    let active = true;
    let createdBlobUrl: string | null = null;

    const loadDocument = async () => {
      setLoading(true);
      setError(null);
      setPreview(null);
      setImageUrl(null);
      setPdfBytes(null);
      setSlideIdx(0);
      setSheetIdx(0);
      setZoom(1.1);

      try {
        const previewRes = await apiClient.get<{ data: PreviewResponse }>(
          `/projects/${projectId}/documents/${document.id}/preview`,
        );
        if (!active) return;
        const p = previewRes.data.data.preview;
        setPreview(p);

        if (p.kind === 'image') {
          const binRes = await apiClient.get<ArrayBuffer>(
            `/projects/${projectId}/documents/${document.id}/content`,
            { responseType: 'arraybuffer' },
          );
          if (!active) return;
          const blob = new Blob([binRes.data], {
            type: document.mimeType || 'image/png',
          });
          createdBlobUrl = URL.createObjectURL(blob);
          setImageUrl(createdBlobUrl);
        } else if (p.kind === 'pdf') {
          const binRes = await apiClient.get<ArrayBuffer>(
            `/projects/${projectId}/documents/${document.id}/content`,
            { responseType: 'arraybuffer' },
          );
          if (!active) return;
          setPdfBytes(binRes.data);
        }
      } catch {
        if (active) {
          setError('Failed to open document in study viewer.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void loadDocument();

    return () => {
      active = false;
      if (createdBlobUrl) {
        URL.revokeObjectURL(createdBlobUrl);
      }
    };
  }, [projectId, document]);

  if (!document) return null;

  const canZoom = preview?.kind === 'pdf' || preview?.kind === 'image';

  return (
    <div
      className="study-viewer-protected fixed inset-0 z-[100] flex items-center justify-center bg-black/75 backdrop-blur-sm p-2 sm:p-4"
      onContextMenu={(e) => e.preventDefault()}
      onDragStart={(e) => e.preventDefault()}
    >
      <div
        className={`flex flex-col rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] shadow-2xl overflow-hidden transition-all ${
          isFullscreen ? 'h-full w-full' : 'h-[90vh] w-full max-w-5xl'
        }`}
      >
        {/* Top Study Bar (No Download Button) */}
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--bg-elevated)] px-4 py-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-brand-500/25 bg-brand-500/10 text-brand-500">
              <Eye className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-[var(--text-primary)] truncate">
                  {document.fileName}
                </h3>
                <span className="shrink-0 rounded border border-[var(--border)] bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-[var(--text-secondary)]">
                  {document.fileExt || 'FILE'}
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
                <Lock className="h-3 w-3 text-amber-500" />
                <span>In-app study mode · Downloads disabled</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {canZoom && (
              <div className="flex items-center rounded-md border border-[var(--border)] bg-[var(--bg-surface)] p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.15).toFixed(2))))}
                  className="rounded p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                  title="Zoom out"
                >
                  <ZoomOut className="h-3.5 w-3.5" />
                </button>
                <span className="px-2 font-mono text-[11px] text-[var(--text-secondary)]">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(2.2, Number((z + 0.15).toFixed(2))))}
                  className="rounded p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                  title="Zoom in"
                >
                  <ZoomIn className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => setIsFullscreen((f) => !f)}
              className="flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition"
              title={isFullscreen ? 'Exit Full Screen' : 'Full Screen'}
            >
              {isFullscreen ? (
                <Minimize2 className="h-3.5 w-3.5" />
              ) : (
                <Maximize2 className="h-3.5 w-3.5" />
              )}
            </button>

            <button
              type="button"
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-red-500/10 hover:text-red-400 transition"
              title="Close viewer"
              aria-label="Close viewer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {document.remark && (
          <div className="shrink-0 border-b border-[var(--border)] bg-[var(--bg-elevated)]/60 px-4 py-2 text-xs text-[var(--text-secondary)]">
            <span className="font-semibold text-[var(--text-primary)]">Purpose / Remark: </span>
            <span>{document.remark}</span>
          </div>
        )}

        {/* Viewer Body */}
        <div
          className="relative flex-1 overflow-auto bg-[var(--bg-app)] p-4 sm:p-6 select-none"
          onCopy={(e) => e.preventDefault()}
        >
          {loading ? (
            <div className="flex h-full items-center justify-center text-xs text-[var(--text-muted)]">
              <span className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-brand-400 border-t-transparent" />
              Preparing document for in-app study...
            </div>
          ) : error ? (
            <div className="mx-auto max-w-md rounded-xl border border-red-500/30 bg-red-500/10 p-6 text-center text-xs text-red-400">
              {error}
            </div>
          ) : preview?.kind === 'image' && imageUrl ? (
            <div className="flex min-h-full items-center justify-center">
              <div
                className="relative inline-block rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] p-2 shadow-lg overflow-hidden"
                onContextMenu={(e) => e.preventDefault()}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={imageUrl}
                  alt={document.fileName}
                  draggable={false}
                  style={{
                    transform: `scale(${zoom})`,
                    transformOrigin: 'center center',
                  }}
                  className="max-h-[72vh] w-auto object-contain pointer-events-none select-none transition-transform duration-150"
                />
                {/* Protective invisible overlay prevents right-click Save Image As / dragging */}
                <div
                  className="absolute inset-0 z-10 bg-transparent"
                  onContextMenu={(e) => e.preventDefault()}
                  onDragStart={(e) => e.preventDefault()}
                />
              </div>
            </div>
          ) : preview?.kind === 'pdf' && pdfBytes ? (
            <PdfCanvasViewer data={pdfBytes} scale={zoom} />
          ) : preview?.kind === 'html' ? (
            <div className="mx-auto max-w-3xl rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] p-6 sm:p-8 shadow-sm">
              <div
                className="prose prose-sm dark:prose-invert max-w-none text-sm leading-relaxed text-[var(--text-primary)] [&_h1]:text-xl [&_h1]:font-bold [&_h1]:mb-3 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:mt-5 [&_h2]:mb-2 [&_h3]:text-base [&_h3]:font-semibold [&_p]:mb-3 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:mb-3 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:mb-3 [&_table]:w-full [&_table]:border-collapse [&_table]:my-4 [&_td]:border [&_td]:border-[var(--border)] [&_td]:p-2 [&_th]:border [&_th]:border-[var(--border)] [&_th]:bg-[var(--bg-elevated)] [&_th]:p-2"
                dangerouslySetInnerHTML={{ __html: preview.html }}
              />
            </div>
          ) : preview?.kind === 'slides' ? (
            <div className="mx-auto max-w-4xl space-y-4">
              {/* Slide Controls */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] px-4 py-2.5">
                <div className="flex items-center gap-2 text-xs font-medium text-[var(--text-primary)]">
                  <Presentation className="h-4 w-4 text-brand-500" />
                  <span>
                    Slide {slideIdx + 1} of {preview.slides.length}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={slideIdx <= 0}
                    onClick={() => setSlideIdx((i) => Math.max(0, i - 1))}
                    className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)] disabled:opacity-40"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    <span>Prev</span>
                  </button>
                  <button
                    type="button"
                    disabled={slideIdx >= preview.slides.length - 1}
                    onClick={() => setSlideIdx((i) => Math.min(preview.slides.length - 1, i + 1))}
                    className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)] disabled:opacity-40"
                  >
                    <span>Next</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Active Slide Canvas */}
              {(() => {
                const activeSlide = preview.slides[slideIdx];
                if (!activeSlide) return null;
                return (
                  <div className="space-y-3">
                    <div className="min-h-[340px] rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] p-6 sm:p-10 shadow-md flex flex-col justify-between">
                      <div>
                        <div className="mb-4 flex items-center justify-between border-b border-[var(--border-muted)] pb-3">
                          <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-brand-500">
                            Slide {activeSlide.slideNumber}
                          </span>
                          <span className="text-[11px] text-[var(--text-muted)]">
                            {document.fileName}
                          </span>
                        </div>
                        {activeSlide.title && (
                          <h2 className="text-xl font-bold text-[var(--text-primary)] mb-4">
                            {activeSlide.title}
                          </h2>
                        )}
                        <ul className="space-y-2.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                          {activeSlide.paragraphs.map((p, idx) => (
                            <li key={idx} className="flex items-start gap-2.5">
                              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" />
                              <span>{p}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    {activeSlide.notes && (
                      <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] p-4">
                        <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-1">
                          Speaker Notes
                        </div>
                        <p className="whitespace-pre-wrap text-xs leading-relaxed text-[var(--text-secondary)]">
                          {activeSlide.notes}
                        </p>
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Slide Jump Pills */}
              <div className="flex flex-wrap gap-1.5 pt-1">
                {preview.slides.map((s, idx) => (
                  <button
                    key={s.slideNumber}
                    type="button"
                    onClick={() => setSlideIdx(idx)}
                    className={`rounded-md border px-2.5 py-1 font-mono text-xs transition ${
                      idx === slideIdx
                        ? 'border-brand-500 bg-brand-500 text-white font-semibold'
                        : 'border-[var(--border)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-brand-500/40'
                    }`}
                  >
                    {s.slideNumber}
                  </button>
                ))}
              </div>
            </div>
          ) : preview?.kind === 'sheets' ? (
            <div className="mx-auto max-w-5xl space-y-3">
              {preview.sheets.length > 1 && (
                <div className="flex flex-wrap gap-1.5">
                  {preview.sheets.map((sh, idx) => (
                    <button
                      key={sh.name}
                      type="button"
                      onClick={() => setSheetIdx(idx)}
                      className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1 text-xs font-medium transition ${
                        idx === sheetIdx
                          ? 'border-brand-500 bg-brand-500/10 text-brand-500'
                          : 'border-[var(--border)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                      }`}
                    >
                      <Sheet className="h-3.5 w-3.5" />
                      <span>{sh.name}</span>
                    </button>
                  ))}
                </div>
              )}

              <div className="overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--bg-surface)]">
                <table className="w-full text-left text-xs border-collapse">
                  <tbody>
                    {(preview.sheets[sheetIdx]?.rows ?? []).map((row, rIdx) => (
                      <tr
                        key={rIdx}
                        className={
                          rIdx === 0
                            ? 'bg-[var(--bg-elevated)] font-semibold text-[var(--text-primary)]'
                            : 'border-t border-[var(--border-muted)] text-[var(--text-secondary)]'
                        }
                      >
                        {row.map((cell, cIdx) => (
                          <td key={cIdx} className="px-3 py-2 border-r border-[var(--border-muted)] last:border-r-0">
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : preview?.kind === 'text' ? (
            <div className="mx-auto max-w-4xl rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] p-5 shadow-sm">
              <div className="mb-3 flex items-center gap-2 text-xs text-[var(--text-muted)] border-b border-[var(--border-muted)] pb-2">
                <FileText className="h-3.5 w-3.5 text-brand-500" />
                <span>Read-only Text View</span>
              </div>
              <pre className="whitespace-pre-wrap break-words font-mono text-xs leading-relaxed text-[var(--text-primary)]">
                {preview.text}
              </pre>
            </div>
          ) : (
            <div className="mx-auto max-w-md rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] p-8 text-center space-y-2.5">
              <AlertTriangle className="mx-auto h-8 w-8 text-amber-500" />
              <h4 className="text-sm font-semibold text-[var(--text-primary)]">
                Preview Unavailable
              </h4>
              <p className="text-xs leading-relaxed text-[var(--text-muted)]">
                {preview?.kind === 'unsupported'
                  ? preview.message
                  : 'This document format cannot be rendered inline. Downloads are disabled.'}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

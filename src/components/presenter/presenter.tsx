'use client';

import { ArrowLeft, ArrowRight, Expand, Minimize, Minus, Pencil, Plus, Redo2, Trash2, Undo2 } from 'lucide-react';
import { useEffect, useEffectEvent, useRef, useState, type PointerEvent } from 'react';
import { LessonFigure, type FigureData } from '@/components/lesson-figure';
import { Button } from '@/components/ui/button';

export type SlideData = {
  id: string;
  title: string;
  points: string[];
  figure?: FigureData;
  question?: { prompt: string; answer: string };
};

type Point = { x: number; y: number };
type Stroke = Point[];
type Marks = Record<string, Stroke[]>;

function readPosition(event: PointerEvent<SVGSVGElement>): Point {
  const rect = event.currentTarget.getBoundingClientRect();
  const normalize = (offset: number, size: number) => Math.round(1000 * Math.max(0, Math.min(1, offset / size)));
  return { x: normalize(event.clientX - rect.left, rect.width), y: normalize(event.clientY - rect.top, rect.height) };
}

export default function Presenter({ code, title, slides, onClose }: {
  code: string;
  title: string;
  slides: SlideData[];
  onClose: () => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const draft = useRef<{ slide: string; pointer: number; points: Stroke } | null>(null);
  const [index, setIndex] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);
  const [pen, setPen] = useState(false);
  const [zoom, setZoom] = useState(100);
  const [marks, setMarks] = useState<Marks>({});
  const [redo, setRedo] = useState<Marks>({});
  const [activeStroke, setActiveStroke] = useState<Stroke>([]);
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const slide = slides[index];
  const slideMarks = marks[slide.id] ?? [];
  const redoMarks = redo[slide.id] ?? [];

  function goTo(next: number) {
    draft.current = null;
    setActiveStroke([]);
    setIndex(Math.max(0, Math.min(slides.length - 1, next)));
    setZoom(100);
  }

  const handleKeys = useEffectEvent((event: KeyboardEvent) => {
    if (event.key === 'Escape' && !document.fullscreenElement) {
      event.preventDefault();
      onClose();
      return;
    }
    if (event.target instanceof HTMLElement && event.target.closest('select, input, textarea, [contenteditable]')) return;
    const keyIndex = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: slides.length - 1 };
    if (Object.hasOwn(keyIndex, event.key)) {
      event.preventDefault();
      goTo(keyIndex[event.key as keyof typeof keyIndex]);
    }
  });

  useEffect(() => {
    root.current?.focus();
    const keyListener = (event: KeyboardEvent) => handleKeys(event);
    const syncFullscreen = () => setFullscreen(document.fullscreenElement === root.current);
    window.addEventListener('keydown', keyListener);
    document.addEventListener('fullscreenchange', syncFullscreen);
    return () => {
      window.removeEventListener('keydown', keyListener);
      document.removeEventListener('fullscreenchange', syncFullscreen);
    };
  }, []);

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement === root.current) await document.exitFullscreen();
      else await root.current?.requestFullscreen?.();
    } catch {
      // The fixed presentation stays usable when the browser declines fullscreen.
    }
  }

  function startStroke(event: PointerEvent<SVGSVGElement>) {
    if (!pen || event.button !== 0 || draft.current) return;
    const points = [readPosition(event)];
    event.currentTarget.setPointerCapture(event.pointerId);
    draft.current = { slide: slide.id, pointer: event.pointerId, points };
    setActiveStroke(points);
  }

  function moveStroke(event: PointerEvent<SVGSVGElement>) {
    const current = draft.current;
    if (!current || current.pointer !== event.pointerId) return;
    current.points = [...current.points, readPosition(event)];
    setActiveStroke(current.points);
  }

  function finishStroke(event: PointerEvent<SVGSVGElement>) {
    const current = draft.current;
    if (!current || current.pointer !== event.pointerId) return;
    draft.current = null;
    setActiveStroke([]);
    if (event.type !== 'pointerup') return;
    setMarks((old) => ({ ...old, [current.slide]: [...(old[current.slide] ?? []), current.points] }));
    setRedo((old) => ({ ...old, [current.slide]: [] }));
  }

  function undoStroke() {
    const last = slideMarks.at(-1);
    if (!last) return;
    setMarks({ ...marks, [slide.id]: slideMarks.slice(0, -1) });
    setRedo({ ...redo, [slide.id]: [...redoMarks, last] });
  }

  function redoStroke() {
    const last = redoMarks.at(-1);
    if (!last) return;
    setMarks({ ...marks, [slide.id]: [...slideMarks, last] });
    setRedo({ ...redo, [slide.id]: redoMarks.slice(0, -1) });
  }

  return (
    <div ref={root} className="presenter" tabIndex={-1} role="dialog" aria-modal="true" aria-label="Trình chiếu bài học">
      <header className="presenter-top">
        <Button variant="dark" onClick={onClose}><ArrowLeft aria-hidden="true" size={17} /> Về bài đọc</Button>
        <div className="presenter-breadcrumb"><span className="mono">{code}</span><span>{title}</span></div>
        <Button variant="dark" size="icon" onClick={toggleFullscreen} aria-label={fullscreen ? 'Thoát toàn màn hình' : 'Toàn màn hình'} title={fullscreen ? 'Thoát toàn màn hình' : 'Toàn màn hình'}>
          {fullscreen ? <Minimize aria-hidden="true" size={19} /> : <Expand aria-hidden="true" size={19} />}
        </Button>
      </header>

      <div className="presenter-viewport">
        <div className="slide-paper" style={{ zoom: zoom / 100 }}>
          <div className={`slide-body ${slide.figure ? 'slide-with-figure' : ''}`}>
            <div className="slide-copy">
              <p className="slide-index mono">{code} <span>·</span> {String(index + 1).padStart(2, '0')}</p>
              <h1 aria-live="polite">{slide.title}</h1>
              <ul>{slide.points.map((point) => <li key={point}>{point}</li>)}</ul>
              {slide.question ? (
                <div className="slide-question">
                  <p>{slide.question.prompt}</p>
                  <Button variant="secondary" aria-expanded={Boolean(revealed[slide.id])} onClick={() => setRevealed({ ...revealed, [slide.id]: !revealed[slide.id] })}>
                    {revealed[slide.id] ? 'Ẩn giải thích' : 'Hiện giải thích'}
                  </Button>
                  {revealed[slide.id] ? <p className="slide-answer">{slide.question.answer}</p> : null}
                </div>
              ) : null}
            </div>
            {slide.figure ? <LessonFigure figure={slide.figure} className="slide-figure" /> : null}
          </div>
          <svg className={`annotation-layer ${pen ? 'annotation-enabled' : ''}`} aria-hidden="true" viewBox="0 0 1000 1000" preserveAspectRatio="none" onPointerDown={startStroke} onPointerMove={moveStroke} onPointerUp={finishStroke} onPointerCancel={finishStroke} onLostPointerCapture={finishStroke}>
            {[...slideMarks, activeStroke].map((stroke, strokeIndex) => stroke.length ? (
              <polyline key={strokeIndex} points={stroke.map(({ x, y }) => `${x},${y}`).join(' ') + (stroke.length === 1 ? ` ${stroke[0].x + 0.1},${stroke[0].y}` : '')} vectorEffect="non-scaling-stroke" />
            ) : null)}
          </svg>
        </div>
      </div>

      <footer className="presenter-controls">
        <div className="control-group">
          <Button variant="dark" size="icon" disabled={index === 0} onClick={() => goTo(index - 1)} title="Màn trước" aria-label="Màn trước"><ArrowLeft aria-hidden="true" size={19} /></Button>
          <select aria-label="Chọn màn chiếu" value={index} onChange={(event) => goTo(Number(event.target.value))}>
            {slides.map((item, itemIndex) => <option key={item.id} value={itemIndex}>{itemIndex + 1}/{slides.length} · {item.title}</option>)}
          </select>
          <Button variant="dark" size="icon" disabled={index === slides.length - 1} onClick={() => goTo(index + 1)} title="Màn tiếp" aria-label="Màn tiếp"><ArrowRight aria-hidden="true" size={19} /></Button>
        </div>
        <div className="control-group" aria-label="Phóng hình">
          <Button variant="dark" size="icon" disabled={zoom <= 75} onClick={() => setZoom((value) => value - 25)} aria-label="Thu nhỏ" title="Thu nhỏ"><Minus aria-hidden="true" size={18} /></Button>
          <Button variant="dark" className="mono" onClick={() => setZoom(100)} aria-label="Đặt độ phóng về 100 phần trăm" title="Đặt lại độ phóng">{zoom}%</Button>
          <Button variant="dark" size="icon" disabled={zoom >= 200} onClick={() => setZoom((value) => value + 25)} aria-label="Phóng to" title="Phóng to"><Plus aria-hidden="true" size={18} /></Button>
        </div>
        <div className="control-group" aria-label="Chú thích">
          <Button variant="dark" size="icon" onClick={() => setPen(!pen)} aria-pressed={pen} aria-label="Bút chú thích" title="Bút chú thích"><Pencil aria-hidden="true" size={18} /></Button>
          <Button variant="dark" size="icon" disabled={!slideMarks.length} onClick={undoStroke} aria-label="Hoàn tác nét chú thích" title="Hoàn tác"><Undo2 aria-hidden="true" size={18} /></Button>
          <Button variant="dark" size="icon" disabled={!redoMarks.length} onClick={redoStroke} aria-label="Làm lại nét chú thích" title="Làm lại"><Redo2 aria-hidden="true" size={18} /></Button>
          <Button variant="dark" size="icon" disabled={!slideMarks.length} onClick={() => { setMarks({ ...marks, [slide.id]: [] }); setRedo({ ...redo, [slide.id]: [] }); }} aria-label="Xóa chú thích màn hiện tại" title="Xóa chú thích"><Trash2 aria-hidden="true" size={17} /></Button>
        </div>
      </footer>
    </div>
  );
}

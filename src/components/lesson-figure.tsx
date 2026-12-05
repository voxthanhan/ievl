export type FigureData = {
  id: string;
  src: string;
  title: string;
  label: string;
  alt: string;
  note: string;
};

export function LessonFigure({ figure, className = '' }: { figure: FigureData; className?: string }) {
  return (
    <figure className={`lesson-figure ${className}`}>
      <div className="figure-board"><img src={figure.src} alt={figure.alt} /></div>
      <figcaption><strong>{figure.label}</strong> {figure.title}<span>{figure.note}</span></figcaption>
    </figure>
  );
}

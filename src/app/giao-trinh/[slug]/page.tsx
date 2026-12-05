import { lessons } from '@content';
import { ArrowUpRight, FileText } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { ComponentType } from 'react';
import * as jsxRuntime from 'react/jsx-runtime';
import { LessonExperience } from '@/components/lesson-experience';
import { LessonFigure } from '@/components/lesson-figure';
import { SiteHeader } from '@/components/site-header';

type PageProps = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return lessons.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const lesson = lessons.find((entry) => entry.slug === slug);
  return lesson ? { title: lesson.title, description: lesson.summary } : {};
}

export default async function LessonPage({ params }: PageProps) {
  const { slug } = await params;
  const lesson = lessons.find((entry) => entry.slug === slug);
  if (!lesson) notFound();

  // Velite compiles repository-owned lessons at build time. Only render their code on the server.
  const Body = new Function(lesson.body)(jsxRuntime).default as ComponentType<{
    components: { Diagram: ComponentType<{ id: string }> };
  }>;
  const figures = new Map(lesson.figures.map((figure) => [figure.id, figure]));
  const cover = lesson.figures[0];
  const slides = lesson.presentation.map((slide) => ({ ...slide, figure: slide.figure ? figures.get(slide.figure) : undefined }));

  function Diagram({ id }: { id: string }) {
    const figure = figures.get(id);
    if (!figure) throw new Error(`${slug}: missing figure ${id}`);
    return <LessonFigure figure={figure} />;
  }

  return (
    <LessonExperience code={lesson.lessonCode} title={lesson.title} slides={slides} header={<SiteHeader />} cover={cover ? <LessonFigure figure={cover} className="cover-figure" /> : undefined}>
      <aside className="lesson-sidebar">
        <Link className="sidebar-module" href="/giao-trinh"><span className="mono">{lesson.moduleCode}</span>{lesson.moduleTitle}<ArrowUpRight aria-hidden="true" size={16} /></Link>
        <nav className="lesson-toc" aria-label="Mục lục bài học">
          <h2>Nội dung bài</h2>
          <ul>{lesson.toc.map((item) => <li key={item.url}><a href={item.url}>{item.title}</a></li>)}</ul>
        </nav>
      </aside>
      <article className="lesson-content">
        <div className="article-intro">
          <span>{lesson.section}</span>
          <p>{lesson.summary}</p>
        </div>
        <div className="prose-content"><Body components={{ Diagram }} /></div>
        <footer className="source-note">
          <FileText aria-hidden="true" size={19} />
          <div><strong>Nguồn giáo trình</strong><p>{lesson.source.originalFile ?? lesson.source.file} · {lesson.source.section}</p>
            {lesson.status === 'preview' ? <p>Bản mẫu chờ duyệt chuyên môn trước khi dùng trên lớp.</p> : null}
          </div>
        </footer>
      </article>
    </LessonExperience>
  );
}

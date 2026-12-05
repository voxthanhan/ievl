import { lessons } from '@content';
import { ArrowUpRight, BookOpen } from 'lucide-react';
import Link from 'next/link';
import { SiteHeader } from '@/components/site-header';

export default function Curriculum() {
  return (
    <>
      <SiteHeader />
      <main className="catalog" id="main">
        <div className="catalog-heading">
          <span className="catalog-icon"><BookOpen aria-hidden="true" size={26} /></span>
          <h1>Giáo trình</h1>
          <p>Đọc bài học và mở chế độ trình chiếu cho lớp.</p>
        </div>
        <div className="catalog-lessons" aria-label="Bài học">
          {lessons.toSorted((first, second) => first.lessonCode.localeCompare(second.lessonCode, 'vi')).map((lesson) => (
            <Link className="catalog-card" href={`/giao-trinh/${lesson.slug}`} key={lesson.slug}>
              <span className="catalog-card-copy">
                <span className="mono">{lesson.lessonCode} · {lesson.moduleTitle}</span>
                <h2>{lesson.title}</h2>
                <span>{lesson.summary}</span>
              </span>
              <ArrowUpRight aria-hidden="true" size={23} />
            </Link>
          ))}
        </div>
      </main>
    </>
  );
}

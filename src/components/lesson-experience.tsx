'use client';

import { Presentation } from 'lucide-react';
import dynamic from 'next/dynamic';
import { useRef, useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import type { SlideData } from '@/components/presenter/presenter';

const Presenter = dynamic(() => import('@/components/presenter/presenter'));

type LessonExperienceProps = {
  code: string;
  title: string;
  slides: SlideData[];
  header: ReactNode;
  cover?: ReactNode;
  children: ReactNode;
};

export function LessonExperience({ code, title, slides, header, cover, children }: LessonExperienceProps) {
  const [presenting, setPresenting] = useState(false);
  const slideButton = useRef<HTMLButtonElement>(null);

  function closePresenter() {
    setPresenting(false);
    requestAnimationFrame(() => slideButton.current?.focus());
  }

  return (
    <>
      <div inert={presenting}>
        {header}
        <main className="lesson-shell" id="main">
          <div className="lesson-banner">
            <div className="lesson-banner-copy">
              <p className="lesson-code mono">{code}</p>
              <h1>{title}</h1>
              <div className="banner-actions">
                {slides.length > 0 ? (
                  <Button ref={slideButton} onClick={() => setPresenting(true)}>
                    <Presentation aria-hidden="true" size={19} /> Trình chiếu
                  </Button>
                ) : null}
                <Button variant="secondary" asChild><a href="#noi-dung">Đọc bài</a></Button>
              </div>
            </div>
            {cover}
          </div>
          <div className="lesson-columns" id="noi-dung">{children}</div>
        </main>
      </div>
      {presenting ? <Presenter code={code} title={title} slides={slides} onClose={closePresenter} /> : null}
    </>
  );
}

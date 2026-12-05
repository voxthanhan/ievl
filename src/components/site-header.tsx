import { BookOpen, CircuitBoard } from 'lucide-react';
import Link from 'next/link';

export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="site-header-inner">
        <Link className="brand" href="/giao-trinh">
          <span className="brand-icon"><CircuitBoard aria-hidden="true" size={22} /></span>
          <span><strong>IEVL</strong><span className="brand-name">Điện công nghiệp</span></span>
        </Link>
        <nav aria-label="Điều hướng chính">
          <Link className="header-link" href="/giao-trinh"><BookOpen aria-hidden="true" size={17} /> Giáo trình</Link>
        </nav>
      </div>
    </header>
  );
}

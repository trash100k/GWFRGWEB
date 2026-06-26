// Stub service page for each branch. Clicking a racked blade routes here.
// Intentionally minimal — a placeholder for the real service content.

import { Link, useParams } from 'react-router-dom';
import { BRANCHES } from '../components/ForgeHero/config';

export default function ServicePage() {
  const { slug } = useParams();
  const branch = BRANCHES.find((b) => b.slug === slug);

  return (
    <main className="service-page">
      <Link to="/" className="service-back">
        ← BACK TO THE FORGE
      </Link>

      <div className="service-body">
        <span className="service-eyebrow">FOUR BRANCHES · ONE FORGE</span>
        <h1 className="service-title">{branch?.label ?? 'UNKNOWN BRANCH'}</h1>
        {branch?.sub ? <p className="service-sub">{branch.sub}</p> : null}

        {branch?.items?.length ? (
          <ul className="service-items">
            {branch.items.map((item) => (
              <li key={item} className="service-item">
                {item}
              </li>
            ))}
          </ul>
        ) : null}

        <p className="service-note">
          This branch page is a placeholder wired to the rack. Drop the real
          {branch ? ` ${branch.label.toLowerCase()} ` : ' service '}
          content here.
        </p>
      </div>
    </main>
  );
}

/*************************************************
 * CineCircle
 * AboutPage.tsx
 * Created by Sarankumar on 14/12/2024
 * Copyright ©
 *************************************************/

import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, Film } from "lucide-react";

export function AboutPage() {
  const render_heading = () => (
    <div className="page-heading">
      <div>
        <div className="eyebrow">CREDITS & SOURCES</div>
        <h1>Stories have their sources.</h1>
        <p>A little transparency about what powers this space.</p>
      </div>
    </div>
  );

  const render_credits = () => (
    <section className="credits-card">
      <div className="credits-brand">
        <span className="credits-icon"><Film size={28} /></span>
        <div>
          <b>Movie information & imagery</b>
          <span>Catalogue details and posters are provided by the OMDb API.</span>
        </div>
      </div>
      <p className="omdb-notice">
        Movie ratings shown in CineCircle are community ratings from real users of this platform.
        IMDb ratings displayed alongside are sourced from OMDb and belong to their respective owners.
      </p>
      <a className="button button-quiet" href="https://www.omdbapi.com" target="_blank" rel="noreferrer">
        Visit OMDb API <ArrowRight size={14} />
      </a>
      <small>CineCircle is not affiliated with or endorsed by OMDb or IMDb.</small>
    </section>
  );

  return (
    <div className="page-content about-page">
      {render_heading()}
      {render_credits()}
      <Link className="back-link" to="/discover"><ArrowLeft size={15} /> Back to discovering</Link>
    </div>
  );
}

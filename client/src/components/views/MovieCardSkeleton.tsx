/*************************************************
 * CineCircle
 * MovieCardSkeleton.tsx
 * Created by Sarankumar on 14/12/2024
 * Copyright ©
 *************************************************/

type MovieGridSkeletonProps = {
  count?: number;
};

/** Single card-shaped skeleton that matches MovieCard exactly. */
export function MovieCardSkeleton() {
  return (
    <div className="movie-card-skeleton" aria-hidden="true">
      <div className="skel-poster" />
      <div className="skel-line" />
      <div className="skel-line short" />
    </div>
  );
}

/** Full grid of skeleton cards — drop in wherever a movie-grid would appear. */
export function MovieGridSkeleton({ count = 10 }: MovieGridSkeletonProps) {
  return (
    <div className="movie-grid" aria-busy="true" aria-label="Loading movies…">
      {Array.from({ length: count }).map((_, i) => (
        <MovieCardSkeleton key={i} />
      ))}
    </div>
  );
}

/** Skeleton for the trending featured-film hero block. */
export function TrendingFeatureSkeleton() {
  return (
    <div className="skel-feature" aria-hidden="true">
      <div className="skel-poster" />
      <div className="skel-body">
        <div className="skel-line" />
        <div className="skel-line" />
        <div className="skel-line" />
        <div className="skel-line" />
        <div className="skel-line" />
      </div>
    </div>
  );
}

/** Skeleton for the feed aside spotlight card. */
export function SpotlightSkeleton() {
  return (
    <div className="skel-spotlight" aria-hidden="true">
      <div className="skel-poster" />
      <div className="skel-body">
        <div className="skel-line" />
        <div className="skel-line" />
      </div>
    </div>
  );
}

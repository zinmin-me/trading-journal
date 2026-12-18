'use client';

import {AlertTriangle, RotateCcw} from 'lucide-react';

export default function ErrorPage({error, reset}: {error: Error; reset: () => void}) {
  return (
    <div className="panel empty" role="alert">
      <span className="empty-icon"><AlertTriangle aria-hidden="true" /></span>
      <h2>Something went wrong</h2>
      <p>{error.message || 'The workspace could not be loaded. Please try again.'}</p>
      <button className="button" onClick={reset}><RotateCcw aria-hidden="true" /> Try again</button>
    </div>
  );
}

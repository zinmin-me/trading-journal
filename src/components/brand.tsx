import Link from 'next/link';

function TradeonMark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none">
        <path d="M5 7.25h9.75M10 7.25v10.5" />
        <path d="m14 15.5 2.25-2.25 1.65 1.65L21 11.8" />
        <path d="M18.2 11.8H21v2.8" />
      </svg>
    </span>
  );
}

export function Brand({href}: {href?: string}) {
  const content = (
    <>
      <TradeonMark />
      <span className="brand-name">Trade<span>on</span></span>
    </>
  );

  return href
    ? <Link className="brand" href={href} aria-label="Tradeon home">{content}</Link>
    : <div className="brand" aria-label="Tradeon">{content}</div>;
}

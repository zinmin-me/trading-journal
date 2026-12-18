export default function Loading() {
  return (
    <div className="content" aria-label="Loading your workspace" aria-busy="true">
      <div className="loading-stack">
        <div className="skeleton" style={{minHeight: 88, width: '48%'}} />
        <div className="grid grid-4">
          {Array.from({length: 4}, (_, index) => <div className="skeleton" key={index} />)}
        </div>
        <div className="skeleton" style={{minHeight: 310}} />
      </div>
    </div>
  );
}

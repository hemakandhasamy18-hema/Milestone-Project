export default function ProductSkeleton() {
  return (
    <div className="card skeleton" aria-hidden="true">
      <div className="card-image sk-block" />
      <div className="card-body">
        <div className="sk-line" />
        <div className="sk-line short" />
        <div className="sk-line btn-sk" />
      </div>
    </div>
  );
}
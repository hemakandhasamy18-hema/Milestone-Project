export default function ErrorMessage({ message, onRetry }) {
  return (
    <div className="center-box" role="alert">
      <h2>We couldn't load this</h2>
      <p>{message}. Check your connection and try again.</p>
      {onRetry && <button className="btn" onClick={onRetry}>Try again</button>}
    </div>
  );
}
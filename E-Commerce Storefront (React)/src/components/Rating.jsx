export default function Rating({ rate, count }) {
  return (
    <span className="rating" title={`${rate} out of 5`}>
      <span className="star" aria-hidden="true">★</span> {rate?.toFixed(1)}
      <small>({count})</small>
    </span>
  );
}
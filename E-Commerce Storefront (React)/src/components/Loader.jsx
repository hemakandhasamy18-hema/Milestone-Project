export default function Loader({ label = "Loading..." }) {
  return (
    <div className="center-box" role="status">
      <div className="spinner" />
      <p>{label}</p>
    </div>
  );
}
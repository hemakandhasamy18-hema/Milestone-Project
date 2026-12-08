import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div className="center-box">
      <h1>404</h1>
      <p>We couldn't find that page.</p>
      <Link to="/" className="btn">Go to products</Link>
    </div>
  );
}
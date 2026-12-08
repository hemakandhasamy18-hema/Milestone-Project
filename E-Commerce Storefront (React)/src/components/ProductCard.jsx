import { Link } from "react-router-dom";
import { useCart } from "../context/CartContext.jsx";
import Rating from "./Rating.jsx";

export default function ProductCard({ product }) {
  const { addToCart } = useCart();

  return (
    <article className="card">
      <Link to={`/product/${product.id}`} className="card-image" aria-label={product.title}>
        <img src={product.image} alt={product.title} loading="lazy" />
      </Link>
      <div className="card-body">
        <span className="card-category">{product.category}</span>
        <h3 className="card-title">
          <Link to={`/product/${product.id}`}>{product.title}</Link>
        </h3>
        <div className="card-meta">
          <strong className="price">${product.price.toFixed(2)}</strong>
          <Rating rate={product.rating.rate} count={product.rating.count} />
        </div>
        <button className="btn block" onClick={() => addToCart(product)}>Add to cart</button>
      </div>
    </article>
  );
}
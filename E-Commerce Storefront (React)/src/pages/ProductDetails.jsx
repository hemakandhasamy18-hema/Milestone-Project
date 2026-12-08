import { Link, useParams } from "react-router-dom";
import useFetch from "../hooks/useFetch.js";
import { useCart } from "../context/CartContext.jsx";
import Loader from "../components/Loader.jsx";
import ErrorMessage from "../components/ErrorMessage.jsx";
import Rating from "../components/Rating.jsx";

export default function ProductDetails() {
  const { id } = useParams();
  const { data: product, loading, error, retry } = useFetch(`https://fakestoreapi.com/products/${id}`);
  const { addToCart } = useCart();

  if (loading) return <Loader label="Loading product..." />;
  if (error) return <ErrorMessage message={error} onRetry={retry} />;
  // The API returns an empty body for unknown ids
  if (!product || !product.id) {
    return (
      <div className="center-box">
        <h2>Product not found</h2>
        <Link to="/" className="btn">Back to products</Link>
      </div>
    );
  }

  return (
    <section className="details">
      <Link to="/" className="back">← All products</Link>
      <div className="details-grid">
        <div className="details-image">
          <img src={product.image} alt={product.title} />
        </div>
        <div className="details-info">
          <span className="category">{product.category}</span>
          <h1>{product.title}</h1>
          <Rating rate={product.rating.rate} count={product.rating.count} />
          <p className="price big">${product.price.toFixed(2)}</p>
          <p>{product.description}</p>
          <button className="btn large" onClick={() => addToCart(product)}>Add to cart</button>
        </div>
      </div>
    </section>
  );
}
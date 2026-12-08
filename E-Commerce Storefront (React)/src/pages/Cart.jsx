import { Link } from "react-router-dom";
import { useCart } from "../context/CartContext.jsx";
import CartItem from "../components/CartItem.jsx";

export default function Cart() {
  const { items, total, count, clear } = useCart();

  if (items.length === 0) {
    return (
      <div className="center-box">
        <h2>Your cart is empty</h2>
        <p>Add something you like and it will show up here.</p>
        <Link to="/" className="btn">Continue Shopping</Link>
      </div>
    );
  }

  return (
    <section>
      <h1>Your cart</h1>
      <ul className="cart-list">
        {items.map((item) => (
          <CartItem key={item.id} item={item} />
        ))}
      </ul>
      <div className="summary">
        <p>{count} {count === 1 ? "item" : "items"}</p>
        <p className="grand"><span>Total</span> <strong>${total.toFixed(2)}</strong></p>
        <Link to="/checkout" className="btn block large">Proceed to Checkout</Link>
        <div className="summary-actions">
          <button className="link-btn" onClick={clear}>Clear cart</button>
          <Link to="/" className="btn secondary">Continue Shopping</Link>
        </div>
      </div>
    </section>
  );
}
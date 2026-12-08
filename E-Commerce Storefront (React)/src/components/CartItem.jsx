import { Link } from "react-router-dom";
import { useCart } from "../context/CartContext.jsx";

export default function CartItem({ item }) {
  const { increase, decrease, remove } = useCart();

  return (
    <li className="cart-item">
      <img src={item.image} alt={item.title} />
      <div className="cart-info">
        <Link to={`/product/${item.id}`}>{item.title}</Link>
        <span>${item.price.toFixed(2)} each</span>
        <div className="qty">
          <button onClick={() => decrease(item.id)} aria-label="Decrease quantity">−</button>
          <span>{item.qty}</span>
          <button onClick={() => increase(item.id)} aria-label="Increase quantity">+</button>
        </div>
      </div>
      <div className="cart-side">
        <strong>${(item.price * item.qty).toFixed(2)}</strong>
        <button className="link-btn" onClick={() => remove(item.id)}>Remove</button>
      </div>
    </li>
  );
}
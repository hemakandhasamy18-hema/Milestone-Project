import { Link, Navigate, useLocation } from "react-router-dom";

function getOrder(location) {
  if (location.state?.order) return location.state.order;
  try {
    const saved = localStorage.getItem("storefront-last-order");
    return saved ? JSON.parse(saved) : null;
  } catch {
    return null;
  }
}

export default function OrderSuccess() {
  const location = useLocation();
  const order = getOrder(location);

  if (!order) return <Navigate to="/" replace />;

  const { customer } = order;

  return (
    <section className="success">
      <div className="success-icon" aria-hidden="true">✓</div>
      <h1>Thank you, {customer.name.split(" ")[0]}. Your order is placed.</h1>
      <p className="muted">
        Order <strong>{order.id}</strong> · a confirmation would be sent to {customer.email}
      </p>

      <div className="panel success-card">
        <h2>Items</h2>
        <ul className="summary-items">
          {order.items.map((item) => (
            <li key={item.id}>
              <img src={item.image} alt="" />
              <span className="summary-title">{item.title}</span>
              <span className="summary-qty">×{item.qty}</span>
              <strong>${(item.price * item.qty).toFixed(2)}</strong>
            </li>
          ))}
        </ul>
        <dl className="totals">
          <div><dt>Subtotal</dt><dd>${order.subtotal.toFixed(2)}</dd></div>
          <div><dt>Shipping</dt><dd>{order.shipping === 0 ? "Free" : `$${order.shipping.toFixed(2)}`}</dd></div>
          <div className="grand-row"><dt>Total</dt><dd>${order.total.toFixed(2)}</dd></div>
        </dl>

        <h2>Delivering to</h2>
        <p>
          {customer.name}<br />
          {customer.address}, {customer.city} {customer.zip}<br />
          {customer.phone}
        </p>
        <p className="muted">
          Payment: {order.method === "cod" ? "Cash on delivery" : "Card (demo)"}
        </p>
      </div>

      <Link to="/" className="btn large">Continue Shopping</Link>
    </section>
  );
}
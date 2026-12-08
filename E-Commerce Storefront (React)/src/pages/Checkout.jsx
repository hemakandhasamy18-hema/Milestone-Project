import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext.jsx";

const FREE_SHIPPING_OVER = 50;
const SHIPPING_FEE = 4.99;
const ORDER_KEY = "storefront-last-order";

const initialValues = {
  name: "", email: "", phone: "", address: "", city: "", zip: "",
  method: "cod", cardNumber: "", expiry: "", cvv: "",
};

function validate(v) {
  const e = {};
  if (v.name.trim().length < 2) e.name = "Enter your full name";
  if (!/^\S+@\S+\.\S+$/.test(v.email)) e.email = "Enter a valid email address";
  if (!/^\d{10}$/.test(v.phone.replace(/\s/g, ""))) e.phone = "Enter a 10-digit phone number";
  if (v.address.trim().length < 5) e.address = "Enter your street address";
  if (v.city.trim().length < 2) e.city = "Enter your city";
  if (!/^\d{5,6}$/.test(v.zip)) e.zip = "Enter a 5 or 6 digit PIN / ZIP code";
  if (v.method === "card") {
    if (!/^\d{16}$/.test(v.cardNumber.replace(/\s/g, ""))) e.cardNumber = "Enter a 16-digit card number";
    if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(v.expiry)) e.expiry = "Use the format MM/YY";
    if (!/^\d{3,4}$/.test(v.cvv)) e.cvv = "Enter 3 or 4 digits";
  }
  return e;
}

function Field({ label, name, values, errors, onChange, ...rest }) {
  return (
    <div className={`field ${errors[name] ? "has-error" : ""}`}>
      <label htmlFor={name}>{label}</label>
      <input id={name} name={name} value={values[name]} onChange={onChange} {...rest} />
      {errors[name] && <span className="error-text">{errors[name]}</span>}
    </div>
  );
}

export default function Checkout() {
  const { items, total: subtotal, clear } = useCart();
  const navigate = useNavigate();
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [processing, setProcessing] = useState(false);

  if (items.length === 0) return <Navigate to="/cart" replace />;

  const shipping = subtotal >= FREE_SHIPPING_OVER ? 0 : SHIPPING_FEE;
  const total = subtotal + shipping;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const found = validate(values);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setProcessing(true);
    // Simulated payment: no real money moves and card details are never stored.
    setTimeout(() => {
      const order = {
        id: "ORD-" + Date.now().toString(36).toUpperCase(),
        date: new Date().toISOString(),
        items,
        subtotal,
        shipping,
        total,
        method: values.method,
        customer: {
          name: values.name.trim(),
          email: values.email.trim(),
          phone: values.phone.trim(),
          address: values.address.trim(),
          city: values.city.trim(),
          zip: values.zip.trim(),
        },
      };
      try {
        localStorage.setItem(ORDER_KEY, JSON.stringify(order));
      } catch {
        /* order still shown via router state */
      }
      navigate("/order-success", { replace: true, state: { order } });
      clear();
    }, 1200);
  };

  const fieldProps = { values, errors, onChange: handleChange };

  return (
    <section>
      <h1>Checkout</h1>
      <form className="checkout-grid" onSubmit={handleSubmit} noValidate>
        <div className="checkout-main">
          <div className="panel">
            <h2>Delivery details</h2>
            <div className="field-grid">
              <Field label="Full name" name="name" autoComplete="name" {...fieldProps} />
              <Field label="Email" name="email" type="email" autoComplete="email" {...fieldProps} />
              <Field label="Phone" name="phone" type="tel" inputMode="numeric" autoComplete="tel" {...fieldProps} />
              <Field label="City" name="city" autoComplete="address-level2" {...fieldProps} />
              <div className="span-2">
                <Field label="Street address" name="address" autoComplete="street-address" {...fieldProps} />
              </div>
              <Field label="PIN / ZIP code" name="zip" inputMode="numeric" autoComplete="postal-code" {...fieldProps} />
            </div>
          </div>

          <div className="panel">
            <h2>Payment</h2>
            <p className="notice">Demo store: no real payment is taken. Don't enter real card details.</p>
            <div className="method-list" role="radiogroup" aria-label="Payment method">
              <label className={`method ${values.method === "cod" ? "selected" : ""}`}>
                <input type="radio" name="method" value="cod" checked={values.method === "cod"} onChange={handleChange} />
                Cash on delivery
              </label>
              <label className={`method ${values.method === "card" ? "selected" : ""}`}>
                <input type="radio" name="method" value="card" checked={values.method === "card"} onChange={handleChange} />
                Credit or debit card
              </label>
            </div>
            {values.method === "card" && (
              <div className="field-grid card-fields">
                <div className="span-2">
                  <Field label="Card number" name="cardNumber" inputMode="numeric" placeholder="1234 5678 9012 3456" autoComplete="off" {...fieldProps} />
                </div>
                <Field label="Expiry" name="expiry" placeholder="MM/YY" autoComplete="off" {...fieldProps} />
                <Field label="CVV" name="cvv" inputMode="numeric" type="password" autoComplete="off" {...fieldProps} />
              </div>
            )}
          </div>
        </div>

        <aside className="panel order-summary">
          <h2>Order summary</h2>
          <ul className="summary-items">
            {items.map((item) => (
              <li key={item.id}>
                <img src={item.image} alt="" />
                <span className="summary-title">{item.title}</span>
                <span className="summary-qty">×{item.qty}</span>
                <strong>${(item.price * item.qty).toFixed(2)}</strong>
              </li>
            ))}
          </ul>
          <dl className="totals">
            <div><dt>Subtotal</dt><dd>${subtotal.toFixed(2)}</dd></div>
            <div><dt>Shipping</dt><dd>{shipping === 0 ? "Free" : `$${shipping.toFixed(2)}`}</dd></div>
            <div className="grand-row"><dt>Total</dt><dd>${total.toFixed(2)}</dd></div>
          </dl>
          <button className="btn block large" type="submit" disabled={processing}>
            {processing ? "Placing order..." : `Place order · $${total.toFixed(2)}`}
          </button>
          <Link to="/cart" className="back-link">← Back to cart</Link>
        </aside>
      </form>
    </section>
  );
}
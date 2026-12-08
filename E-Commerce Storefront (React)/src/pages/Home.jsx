import { useMemo, useState } from "react";
import useFetch from "../hooks/useFetch.js";
import ProductCard from "../components/ProductCard.jsx";
import ProductSkeleton from "../components/ProductSkeleton.jsx";
import Filters from "../components/Filters.jsx";
import ErrorMessage from "../components/ErrorMessage.jsx";

const API = "https://fakestoreapi.com";

export default function Home() {
  const products = useFetch(`${API}/products`);
  const categories = useFetch(`${API}/products/categories`);

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [sort, setSort] = useState("default");

  const visible = useMemo(() => {
    if (!products.data) return [];
    let list = products.data.filter(
      (p) =>
        (category === "all" || p.category === category) &&
        p.title.toLowerCase().includes(search.trim().toLowerCase())
    );
    if (sort === "asc") list = [...list].sort((a, b) => a.price - b.price);
    if (sort === "desc") list = [...list].sort((a, b) => b.price - a.price);
    return list;
  }, [products.data, search, category, sort]);

  if (products.error) return <ErrorMessage message={products.error} onRetry={products.retry} />;

  return (
    <section>
      <div className="hero">
        <h1>Everyday things, well chosen.</h1>
        <p>Clothing, jewelry and electronics. Browse, compare and fill your cart.</p>
      </div>

      <Filters
        search={search} onSearch={setSearch}
        categories={categories.data || []} category={category} onCategory={setCategory}
        sort={sort} onSort={setSort}
      />

      {products.loading ? (
        <div className="grid">
          {Array.from({ length: 8 }, (_, i) => (
            <ProductSkeleton key={i} />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <div className="center-box">
          <h2>No matches</h2>
          <p>Try a different search or pick another category.</p>
        </div>
      ) : (
        <>
          <p className="result-count">{visible.length} {visible.length === 1 ? "product" : "products"}</p>
          <div className="grid">
            {visible.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
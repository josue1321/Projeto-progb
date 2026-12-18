import { useState, type FormEvent } from "react";
import { api } from "../../api";
import { useLoad } from "../../hooks/useLoad";
import { useAct } from "../../hooks/useAct";
import Err from "../../components/Err";
import Pager from "../../components/Pager";
import { PlusIcon, PencilIcon, TrashIcon } from "../../components/icons";
import { money } from "../../lib/format";
import type { Paged, Product } from "../../types";
import type { SectionProps } from "../store/types";
import ProductForm from "./ProductForm";

export default function Products({ store, can }: SectionProps) {
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [edit, setEdit] = useState<Partial<Product> | null>(null);
  const base = `/stores/${store.id}/products`;
  const [d, load, e1] = useLoad(
    () =>
      api<Paged<Product>>(
        `${base}?search=${encodeURIComponent(q)}&page=${page}&pageSize=10`,
      ),
    [q, page],
  );
  const [run, error] = useAct();
  const manage = can("products.manage");

  const save = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const body = {
      name: String(f.get("name")),
      description: String(f.get("description")),
      price: Number(f.get("price")),
      stockQuantity: Number(f.get("stock")),
    };
    const id = edit?.id;
    void run(async () => {
      await api(id ? `${base}/${id}` : base, {
        method: id ? "PUT" : "POST",
        body,
      });
      setEdit(null);
      await load();
    });
  };
  const remove = (p: Product) =>
    confirm(`Excluir "${p.name}"?`) &&
    run(async () => {
      await api(`${base}/${p.id}`, { method: "DELETE" });
      await load();
    });

  return (
    <div className="card">
      <div className="row">
        <input
          placeholder="Buscar produtos…"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(1);
          }}
        />
        {manage && (
          <button onClick={() => setEdit({})}>
            <PlusIcon /> Novo produto
          </button>
        )}
      </div>
      <Err e={e1 || error} />
      {edit && (
        <ProductForm
          product={edit}
          error={error}
          onClose={() => setEdit(null)}
          onSave={save}
        />
      )}
      {d?.items.map((p) => (
        <div className="row" key={p.id}>
          <span>
            <b>{p.name}</b> <span className="muted">{p.description}</span>
          </span>
          <span>{money(p.price)}</span>
          <span className="tag">estoque {p.stockQuantity}</span>
          {manage && (
            <>
              <button
                className="ghost ib"
                title="Editar"
                aria-label="Editar"
                onClick={() => setEdit(p)}
              >
                <PencilIcon />
              </button>
              <button
                className="danger ib"
                title="Excluir"
                aria-label="Excluir"
                onClick={() => remove(p)}
              >
                <TrashIcon />
              </button>
            </>
          )}
        </div>
      ))}
      {d && <Pager {...d} label="produtos" onPage={setPage} />}
    </div>
  );
}

import { type FormEvent } from "react";
import Err from "../../components/Err";
import Modal from "../../components/Modal";
import type { Product } from "../../types";

type Props = {
  product: Partial<Product>;
  error: string;
  onClose: () => void;
  onSave: (e: FormEvent<HTMLFormElement>) => void;
};

export default function ProductForm({
  product,
  error,
  onClose,
  onSave,
}: Props) {
  return (
    <Modal
      title={product.id ? "Editar produto" : "Novo produto"}
      onClose={onClose}
    >
      <form className="stack" onSubmit={onSave}>
        <label className="field">
          Nome
          <input
            name="name"
            defaultValue={product.name}
            maxLength={200}
            required
            autoFocus
          />
        </label>
        <div className="grid">
          <label className="field">
            Preço
            <input
              name="price"
              type="number"
              step="0.01"
              min="0"
              defaultValue={product.price}
              required
            />
          </label>
          <label className="field">
            Estoque
            <input
              name="stock"
              type="number"
              min="0"
              defaultValue={product.stockQuantity}
              required
            />
          </label>
        </div>
        <label className="field">
          Descrição
          <textarea
            name="description"
            defaultValue={product.description}
            maxLength={2000}
          />
        </label>
        <Err e={error} />
        <div className="row end">
          <button type="button" className="ghost" onClick={onClose}>
            Cancelar
          </button>
          <button>Salvar</button>
        </div>
      </form>
    </Modal>
  );
}

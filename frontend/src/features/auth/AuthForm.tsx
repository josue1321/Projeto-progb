import { useState, type FormEvent } from "react";
import { api } from "../../api";
import { useAct } from "../../hooks/useAct";
import Err from "../../components/Err";
import BrandMark from "../../components/BrandMark";
import PasswordInput from "./PasswordInput";
import type { Auth as AuthData } from "../../types";

export default function AuthForm({
  onAuth,
}: {
  onAuth: (a: AuthData) => void;
}) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [mismatch, setMismatch] = useState("");
  const [run, error] = useAct();

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const { confirmPassword, ...body } = Object.fromEntries(
      new FormData(e.currentTarget),
    );
    if (mode === "register" && confirmPassword !== body.password) {
      setMismatch("As senhas não coincidem.");
      return;
    }
    setMismatch("");
    void run(async () =>
      onAuth(await api<AuthData>(`/auth/${mode}`, { method: "POST", body })),
    );
  };

  return (
    <main className="auth-shell">
      <form className="card auth" onSubmit={submit}>
        <div className="auth-brand">
          <BrandMark />
          <b>Giro</b>
        </div>
        <div>
          <p className="eyebrow">
            {mode === "login" ? "Bem-vindo de volta" : "Comece agora"}
          </p>
          <h1>
            {mode === "login" ? "Entrar no Giro" : "Criar sua conta"}
          </h1>
          <p className="muted">
            {mode === "login"
              ? "Informe seus dados para continuar no seu espaço de trabalho."
              : "Configure seu perfil e comece a montar sua loja."}
          </p>
        </div>
        <div className="auth-fields">
          {mode === "register" && (
            <input
              name="name"
              placeholder="Nome completo"
              maxLength={50}
              required
            />
          )}
          <input
            name="email"
            type="email"
            placeholder="Endereço de e-mail"
            required
          />
          <PasswordInput name="password" placeholder="Senha (mín. 8)" />
          {mode === "register" && (
            <PasswordInput
              name="confirmPassword"
              placeholder="Confirmar senha"
            />
          )}
        </div>
        <Err e={mismatch || error} />
        <button className="auth-submit">
          {mode === "login" ? "Entrar" : "Criar conta"}
        </button>
        <button
          type="button"
          className="link-button"
          onClick={() => {
            setMode(mode === "login" ? "register" : "login");
            setMismatch("");
          }}
        >
          {mode === "login"
            ? "Novo no Giro? Criar uma conta"
            : "Já tem uma conta? Entrar"}
        </button>
      </form>
    </main>
  );
}

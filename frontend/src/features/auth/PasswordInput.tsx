import { useState } from "react";
import { EyeIcon } from "../../components/icons";

export default function PasswordInput({
  name,
  placeholder,
}: {
  name: string;
  placeholder: string;
}) {
  const [show, setShow] = useState(false);
  return (
    <div className="pw">
      <input
        name={name}
        type={show ? "text" : "password"}
        placeholder={placeholder}
        minLength={8}
        required
      />
      <button
        type="button"
        onClick={() => setShow(!show)}
        aria-label={show ? "Hide password" : "Show password"}
      >
        <EyeIcon off={!show} />
      </button>
    </div>
  );
}

export const Err = ({ e }: { e?: string }) =>
  e ? <p className="err">{e}</p> : null;

export default Err;

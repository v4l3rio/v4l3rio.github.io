import { useEffect, useState } from "react";

/** True on phone widths, after mount. Only for what CSS cannot do: making a swipe strip reachable by keyboard. */
export function usePhone() {
  const [phone, setPhone] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(max-width: 760px)");
    const update = () => setPhone(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return phone;
}

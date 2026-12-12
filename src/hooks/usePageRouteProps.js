import { useLocalStorageState } from "./useLocalStorageState";
import { useLanguage } from "./useLanguage";
import { useT } from "./useT";

export function usePageRouteProps() {
  const [theme] = useLocalStorageState("theme", "light");
  const { lang, setLang } = useLanguage();
  const t = useT(lang);

  // setLang (Ticket #506): added for Route Weather's own header language
  // button, which needs the SAME useLanguage() instance that already
  // drives this page's `lang` — a second, disconnected useLocalStorageState
  // would write storage without updating this page's render. Every other
  // existing consumer of usePageRouteProps destructures only the fields it
  // already used; this additional field is inert for them.
  return { lang, theme, t, setLang };
}

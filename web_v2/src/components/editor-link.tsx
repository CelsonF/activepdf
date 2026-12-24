import { Link } from "@tanstack/react-router";
import type { Locale } from "@/lib/i18n";
import { persistLocale } from "@/lib/stored-locale";

interface Props extends Omit<React.ComponentProps<"a">, "href"> {
  locale: Locale;
}

/** Link para o editor, que abre no idioma da página de onde a pessoa veio. */
export function EditorLink({ locale, onClick, ...props }: Props) {
  return (
    <Link
      to="/tool"
      onClick={(e) => {
        onClick?.(e);
        persistLocale(locale);
      }}
      {...props}
    />
  );
}

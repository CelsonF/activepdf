import { LanguageMenu } from "@/components/language-menu";
import { localePath, type Locale } from "@/lib/i18n";

interface Props {
  current: Locale;
  /** Which page we are on so links keep the user on the same page in the target language. */
  page: "/" | "/dashboard";
  className?: string;
}

export function LanguageSwitcher({ current, page, className }: Props) {
  return (
    <LanguageMenu
      current={current}
      hrefFor={(locale) => localePath(locale, page)}
      className={className}
    />
  );
}

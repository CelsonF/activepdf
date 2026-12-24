import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Check, ShieldCheck } from "lucide-react";
import { EditorLink } from "@/components/editor-link";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { BASE_URL } from "@/lib/i18n";
import { ogImageMeta, ogImageUrl } from "@/lib/route-heads";

const URL = `${BASE_URL}/blog/como-criar-apostilas-interativas-pdf`;
const TITLE = "Como criar apostilas interativas em PDF (sem upload) — Grifo";
const DESC =
  "Guia prático para professores: transforme PDFs estáticos em apostilas interativas no navegador, com campos preenchíveis, sem upload e sem cadastro.";
const PUBLISHED = "2026-06-13";
const OG_IMAGE = ogImageUrl({
  eyebrow: "Grifo · Blog",
  title: "Apostilas interativas em PDF, sem upload",
  desc: "Guia prático para professores transformarem PDFs estáticos em prática preenchível.",
});

export const Route = createFileRoute("/blog/como-criar-apostilas-interativas-pdf")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "article" },
      { property: "og:url", content: URL },
      { property: "article:published_time", content: PUBLISHED },
      { name: "twitter:title", content: TITLE },
      { name: "twitter:description", content: DESC },
      ...ogImageMeta(OG_IMAGE, TITLE),
    ],
    links: [{ rel: "canonical", href: URL }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Article",
          headline: "Como criar apostilas interativas em PDF (sem upload)",
          description: DESC,
          datePublished: PUBLISHED,
          dateModified: PUBLISHED,
          inLanguage: "pt-BR",
          author: { "@type": "Organization", name: "Grifo" },
          publisher: { "@type": "Organization", name: "Grifo" },
          mainEntityOfPage: URL,
        }),
      },
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "HowTo",
          name: "Como tornar uma apostila em PDF interativa",
          description:
            "Passo a passo para converter um PDF estático em uma apostila interativa preenchível diretamente no navegador.",
          totalTime: "PT5M",
          step: [
            {
              "@type": "HowToStep",
              name: "Abrir o PDF",
              text: "Arraste o PDF da apostila para o editor do Grifo — o arquivo é processado localmente no navegador, sem upload.",
            },
            {
              "@type": "HowToStep",
              name: "Adicionar campos",
              text: "Desenhe campos de texto, caixas de seleção, datas e números sobre as perguntas do PDF.",
            },
            {
              "@type": "HowToStep",
              name: "Testar o preenchimento",
              text: "Preencha como um aluno para validar tamanhos, fontes e a ordem dos campos.",
            },
            {
              "@type": "HowToStep",
              name: "Exportar PDF preenchido",
              text: "Exporte como PDF achatado ou PNG para enviar à turma ou guardar como gabarito.",
            },
          ],
        }),
      },
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: [
            {
              "@type": "Question",
              name: "Como tornar uma apostila interativa?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Abra o PDF em um editor que permita sobrepor campos preenchíveis (texto, checkbox, data, número) sobre a página renderizada e exporte o resultado como PDF achatado.",
              },
            },
            {
              "@type": "Question",
              name: "Preciso enviar o PDF para um servidor?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Não. No Grifo o PDF é aberto e processado localmente no navegador — nada é enviado para servidores, o que preserva a privacidade dos alunos.",
              },
            },
            {
              "@type": "Question",
              name: "Funciona em substituição ao Liveworksheets ou I Love PDF?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Sim. O Grifo cobre o caso de uso de criar fichas e apostilas interativas, sem cadastro e sem upload, exportando um PDF preenchido pronto para entrega.",
              },
            },
          ],
        }),
      },
    ],
  }),
  component: BlogPost,
});

const BENEFITS = [
  "Sem reescrever a prova em outro formato (Forms, Docs, etc).",
  "Funciona offline, no navegador do aluno.",
  "Preserva o layout original do PDF — fórmulas, figuras e diagramação.",
  "Privacidade: nenhum arquivo sai do dispositivo.",
] as const;

function BlogPost() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-ink">
      <SiteHeader locale="pt" showLanguages={false} />
      <main className="flex-1 px-5 py-12 sm:px-8 md:py-20">
        <article className="mx-auto max-w-2xl">
          <p className="eyebrow">
            Guia · 5 min de leitura · <time dateTime={PUBLISHED}>13 jun 2026</time>
          </p>
          <h1 className="font-display mt-5 text-4xl leading-[1.08] md:text-5xl md:leading-[1.08]">
            Como criar <span className="text-highlight-mark mx-0">apostilas interativas</span> em
            PDF, sem upload
          </h1>
          <p className="mt-7 text-xl leading-relaxed text-muted-foreground">
            Professores perdem horas reformatando provas e apostilas para que alunos possam
            responder no computador. Este guia mostra como transformar qualquer PDF — mesmo
            escaneado — em uma apostila interativa preenchível direto no navegador, sem instalar
            nada, sem subir arquivos para a nuvem e sem cadastro.
          </p>

          <ArticleSection title="Por que tornar uma apostila interativa?">
            <p>
              Uma apostila interativa elimina a impressão, padroniza a entrega das respostas e
              funciona em qualquer dispositivo. Para o aluno, é responder no próprio PDF; para o
              professor, é receber um arquivo único, legível e fácil de arquivar.
            </p>
            <ul className="mt-6 grid gap-3">
              {BENEFITS.map((benefit) => (
                <li key={benefit} className="flex gap-3">
                  <Check className="mt-1 h-5 w-5 shrink-0 text-pen-green" aria-hidden /> {benefit}
                </li>
              ))}
            </ul>
          </ArticleSection>

          <ArticleSection title="Passo a passo">
            <ol className="mt-2">
              <Step n={1} title="Abra o PDF no editor">
                No{" "}
                <EditorLink
                  locale="pt"
                  className="font-medium text-ink underline underline-offset-4"
                >
                  editor do Grifo
                </EditorLink>
                , arraste o PDF da apostila. Ele é renderizado localmente — diferente de I Love PDF,
                PDF Filler ou Liveworksheets, nada é enviado para servidores externos.
              </Step>
              <Step n={2} title="Adicione os campos sobre as perguntas">
                Escolha <strong>Texto</strong>, <strong>Caixa</strong>, <strong>Data</strong> ou{" "}
                <strong>Número</strong> e desenhe o campo exatamente sobre o espaço de resposta.
                Ajuste fonte e tamanho — o conteúdo do aluno fica alinhado ao PDF original.
              </Step>
              <Step n={3} title="Teste como aluno">
                Troque para <strong>Preencher</strong> e responda você mesmo uma vez, para conferir
                a ordem dos campos e se as caixas comportam respostas longas. Pequenos ajustes agora
                evitam retrabalho depois.
              </Step>
              <Step n={4} title="Exporte o PDF para a turma">
                Em Exportar, escolha <strong>Exportar com campos para preencher</strong>. Cada aluno
                abre o arquivo, responde e devolve um único PDF — pronto para correção.
              </Step>
            </ol>
          </ArticleSection>

          <aside className="mt-16 rounded-2xl border-2 border-ink bg-surface p-6 sm:p-8">
            <ShieldCheck className="h-7 w-7 text-primary" aria-hidden />
            <h2 className="mt-4 text-xl font-semibold">
              Por que “sem upload” importa em sala de aula
            </h2>
            <p className="mt-3 leading-relaxed text-foreground/80">
              Apostilas costumam conter nome, idade e respostas de menores. Ferramentas que sobem o
              PDF para um servidor processam — e às vezes armazenam — esses dados. O Grifo roda 100%
              no navegador: o PDF e as respostas nunca saem do dispositivo do aluno.
            </p>
          </aside>

          <ArticleSection title="Perguntas frequentes">
            <dl className="divide-y divide-border border-y border-border">
              <Faq q="Como tornar uma apostila interativa?">
                Abra o PDF em um editor que permita sobrepor campos preenchíveis (texto, caixa,
                data, número) sobre a página e exporte o resultado com os campos.
              </Faq>
              <Faq q="Funciona com PDF escaneado?">
                Sim. Como os campos são desenhados sobre a página, não é necessário que o PDF tenha
                texto selecionável.
              </Faq>
              <Faq q="Preciso de cadastro?">
                Não. O Grifo abre direto no navegador, sem login e sem instalação.
              </Faq>
              <Faq q="É grátis?">
                Sim, o editor é gratuito para uso individual de professores e alunos.
              </Faq>
            </dl>
          </ArticleSection>

          <div className="mt-14 flex flex-wrap gap-3">
            <Button asChild size="lg">
              <EditorLink locale="pt">
                Abrir o editor <ArrowRight aria-hidden />
              </EditorLink>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link to="/">Voltar ao início</Link>
            </Button>
          </div>
        </article>
      </main>
      <SiteFooter locale="pt" />
    </div>
  );
}

function ArticleSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-16">
      <h2 className="font-display text-2xl md:text-3xl">{title}</h2>
      <div className="mt-5 text-lg leading-relaxed text-foreground/80">{children}</div>
    </section>
  );
}

interface StepProps {
  n: number;
  title: string;
  children: React.ReactNode;
}

/** A linha à esquerda liga um passo ao seguinte e termina no último. */
function Step({ n, title, children }: StepProps) {
  return (
    <li className="relative flex gap-5 pb-10 last:pb-0 [&:last-child>span:first-child]:hidden">
      <span aria-hidden className="absolute bottom-0 left-[1.0625rem] top-10 w-0.5 bg-border" />
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary font-mono text-sm font-medium text-primary-foreground">
        {n}
      </span>
      <div className="min-w-0">
        <h3 className="pt-1 text-lg font-semibold text-ink">{title}</h3>
        <p className="mt-2">{children}</p>
      </div>
    </li>
  );
}

function Faq({ q, children }: { q: string; children: React.ReactNode }) {
  return (
    <div className="py-5">
      <dt className="font-semibold text-ink">{q}</dt>
      <dd className="mt-1.5 text-base">{children}</dd>
    </div>
  );
}

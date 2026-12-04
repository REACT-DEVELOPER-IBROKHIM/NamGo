"use client";

import type { AssistantCard, ContactsCard, PriceCard } from "@namgo/shared";
import { PhoneIcon } from "@/components/icons";
import { formatAmount, HOME_CURRENCY } from "@/lib/currency";
import { useLocale, useT } from "@/lib/i18n/client";

export function ReplyCard({ card }: { card: AssistantCard }) {
  return card.kind === "price" ? <PriceRange card={card} /> : <ContactList card={card} />;
}

function PriceRange({ card }: { card: PriceCard }) {
  const t = useT();
  const locale = useLocale();
  const amount = (n: number) => formatAmount(n, HOME_CURRENCY, locale);

  return (
    <section className="rounded-22 bg-card p-4">
      <header className="flex items-start justify-between gap-3">
        <h3 className="text-meta text-ink-muted">{card.title}</h3>
        {card.source === "demo" && (
          <span className="flex-none rounded-pill bg-sun-soft px-2.5 py-1 text-badge tracking-normal">
            {t.guide.demo}
          </span>
        )}
      </header>
      <p className="pt-2 font-display text-stat-value tabular-nums">
        {amount(card.min)} – {amount(card.max)}{" "}
        <span className="text-label text-ink-muted">{t.guide.som}</span>
      </p>
      <p className="text-meta text-ink-muted">{card.unit}</p>
      {card.tips.length > 0 && (
        <ul className="mt-3 flex flex-col gap-1.5 border-t border-line pt-3">
          {card.tips.map((tip) => (
            <li key={tip} className="flex gap-2 text-reason text-ink-body">
              <span
                aria-hidden="true"
                className="mt-1.75 size-1.5 flex-none rounded-full bg-coral"
              />
              {tip}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function ContactList({ card }: { card: ContactsCard }) {
  const t = useT();
  return (
    <section className="rounded-22 bg-card p-4">
      <h3 className="text-meta text-ink-muted">{card.title}</h3>
      <ul className="mt-1 divide-y divide-line">
        {card.contacts.map((c) => (
          <li key={c.phone} className="flex items-center justify-between gap-3 py-3 last:pb-0">
            <div className="min-w-0">
              <p className="text-card-title">{c.name}</p>
              {c.note && <p className="pt-0.5 text-meta text-ink-muted">{c.note}</p>}
            </div>
            <a
              href={`tel:${c.phone}`}
              aria-label={t.guide.call(c.phone)}
              className="flex h-10 flex-none items-center gap-1.5 rounded-pill bg-coral px-4 text-button-md font-bold text-ink tabular-nums transition-transform duration-150 ease-out motion-safe:active:scale-95"
            >
              <PhoneIcon width={16} height={16} />
              {c.phone}
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

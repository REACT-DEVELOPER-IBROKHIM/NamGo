"use client";

import { useRef, useState } from "react";
import { CloseIcon, CurrencyIcon, SwapIcon, TrendIcon } from "@/components/icons";
import {
  BANKNOTES,
  convert,
  currencyName,
  type ExchangeRate,
  type ExchangeRates,
  formatAmount,
  formatInput,
  HOME_CURRENCY,
  parseAmount,
  roundFor,
} from "@/lib/currency";
import { formatDay } from "@/lib/format";
import { useLocale, useT } from "@/lib/i18n/client";
import type { Locale } from "@/lib/i18n/config";

const STORAGE_KEY = "namgo:currency";
const DEFAULT_AMOUNT = 100_000;

// Only the currency is remembered: the sheet always opens on "what does this price cost me"
function savedCode(rates: ExchangeRate[], locale: Locale) {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved && rates.some((r) => r.code === saved)) return saved;
  return locale === "ru" ? "RUB" : "USD";
}

export function CurrencyConverter({ rates }: { rates: ExchangeRates }) {
  const t = useT();
  const locale = useLocale();
  const dialog = useRef<HTMLDialogElement>(null);
  const [code, setCode] = useState("USD");
  const [toForeign, setToForeign] = useState(true);
  const [amountText, setAmountText] = useState("");

  const rate = rates.rates.find((r) => r.code === code) ?? rates.rates[0];
  const [from, to] = toForeign ? [HOME_CURRENCY, rate.code] : [rate.code, HOME_CURRENCY];
  const result = convert(parseAmount(amountText, locale), rate.rate, toForeign);

  const setSom = (amount: number) => {
    setToForeign(true);
    setAmountText(formatInput(String(amount), HOME_CURRENCY, locale));
  };

  // Storage is read on open, not during render, so server and client HTML match
  const open = () => {
    setCode(savedCode(rates.rates, locale));
    setSom(DEFAULT_AMOUNT);
    dialog.current?.showModal();
  };

  // Animated by hand: Safari can't transition a dialog out of the top layer, so it'd vanish on close()
  const close = () => {
    const el = dialog.current;
    if (!el?.open || el.dataset.closing !== undefined) return;
    const done = () => {
      el.close();
      delete el.dataset.closing;
    };
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return done();
    el.dataset.closing = "";
    el.addEventListener("transitionend", (e) => e.target === el && done(), { once: true });
  };

  const pickCurrency = (next: string) => {
    setCode(next);
    localStorage.setItem(STORAGE_KEY, next);
  };

  // The result becomes the new amount, so the two numbers just trade places
  const swap = () => {
    setAmountText(formatInput(String(roundFor(result, to)), to, locale));
    setToForeign(!toForeign);
  };

  return (
    <>
      <button
        type="button"
        onClick={open}
        aria-label={t.currency.open}
        aria-haspopup="dialog"
        className="flex size-10 items-center justify-center rounded-pill border-[1.5px] border-ink transition-transform duration-150 ease-out motion-safe:active:scale-95"
      >
        <CurrencyIcon />
      </button>

      {/* Clicks on the dialog itself land on the backdrop: the content fills it edge to edge */}
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: Esc already closes a modal dialog */}
      <dialog
        ref={dialog}
        aria-labelledby="currency-title"
        onClick={(e) => e.target === e.currentTarget && close()}
        onCancel={(e) => {
          e.preventDefault();
          close();
        }}
        className="inset-x-0 bottom-0 m-0 mx-auto mt-auto max-h-[92dvh] w-full max-w-app translate-y-full overflow-y-auto overscroll-contain rounded-t-32 bg-sand text-ink transition-[translate] duration-400 ease-[cubic-bezier(0.32,0.72,0,1)] backdrop:bg-ink/0 backdrop:transition-[background-color] backdrop:duration-400 open:not-data-closing:translate-y-0 open:not-data-closing:backdrop:bg-ink/40 starting:open:translate-y-full starting:open:backdrop:bg-ink/0 data-closing:duration-250 data-closing:ease-[cubic-bezier(0.4,0,1,1)] data-closing:backdrop:duration-250 motion-reduce:transition-none"
      >
        <div className="px-5 pt-3 pb-[max(24px,env(safe-area-inset-bottom))]">
          <div aria-hidden="true" className="mx-auto h-1.25 w-10 rounded-pill bg-rail" />
          <header className="flex items-center justify-between pt-3">
            <h2 id="currency-title" className="font-display text-form-title">
              {t.currency.title}
            </h2>
            <button
              type="button"
              onClick={close}
              aria-label={t.currency.close}
              className="flex size-10 items-center justify-center rounded-pill bg-card transition-transform duration-150 ease-out motion-safe:active:scale-95"
            >
              <CloseIcon />
            </button>
          </header>

          <CurrencyChips
            label={t.currency.yourCurrency}
            rates={rates.rates}
            selected={rate.code}
            onSelect={pickCurrency}
          />

          <div className="relative mt-4 rounded-28 bg-card">
            <label className="block p-5 pb-6">
              <CurrencyLabel code={from} locale={locale} />
              <input
                inputMode="decimal"
                autoComplete="off"
                enterKeyHint="done"
                value={amountText}
                onChange={(e) => setAmountText(formatInput(e.target.value, from, locale))}
                onFocus={(e) => e.target.select()}
                placeholder="0"
                className="mt-1 w-full bg-transparent font-display text-heading-1 tabular-nums outline-none placeholder:text-rail"
              />
            </label>
            <div className="relative h-px bg-line">
              <button
                type="button"
                onClick={swap}
                aria-label={t.currency.swap}
                className="on-dark absolute top-1/2 right-5 flex size-11 -translate-y-1/2 items-center justify-center rounded-pill bg-ink text-on-dark transition-transform duration-300 ease-[cubic-bezier(0.3,0.7,0.3,1)] motion-safe:active:scale-90"
              >
                <SwapIcon />
              </button>
            </div>
            <div className="p-5 pt-6">
              <CurrencyLabel code={to} locale={locale} />
              <output
                aria-live="polite"
                className="mt-1 block truncate font-display text-heading-1 tabular-nums"
              >
                {formatAmount(result, to, locale)}
              </output>
            </div>
          </div>

          <RateLine rate={rate} locale={locale} today={t.currency.today} />

          <Banknotes
            title={t.currency.banknotes(rate.code)}
            rate={rate}
            locale={locale}
            onPick={setSom}
          />

          <p className="pt-5 text-meta text-ink-muted">
            {t.currency.source(formatDay(rates.date, locale))}
          </p>
        </div>
      </dialog>
    </>
  );
}

function CurrencyLabel({ code, locale }: { code: string; locale: Locale }) {
  return (
    <span className="flex items-baseline gap-2">
      <span className="text-eyebrow">{code}</span>
      <span className="truncate text-meta text-ink-muted">{currencyName(code, locale)}</span>
    </span>
  );
}

type ChipsProps = {
  label: string;
  rates: ExchangeRate[];
  selected: string;
  onSelect: (code: string) => void;
};

function CurrencyChips({ label, rates, selected, onSelect }: ChipsProps) {
  return (
    // Floated legend lays out like a heading; min-w-0 keeps the fieldset from growing to fit every chip
    <fieldset className="min-w-0 pt-5">
      <legend className="float-left w-full pb-2.5 text-eyebrow uppercase text-ink-muted">
        {label}
      </legend>
      {/* Bleeds to the sheet edges so the row scrolls under them instead of clipping at the padding */}
      <div className="-mx-5 clear-left flex gap-2 overflow-x-auto px-5 [scrollbar-width:none]">
        {rates.map(({ code }) => {
          const active = code === selected;
          return (
            <button
              key={code}
              type="button"
              aria-pressed={active}
              onClick={() => onSelect(code)}
              className={`h-10 flex-none rounded-pill px-4 text-button-md transition-colors duration-150 ${
                active ? "on-dark bg-festival text-on-dark" : "bg-card text-ink hover:bg-line"
              }`}
            >
              {code}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

type RateLineProps = { rate: ExchangeRate; locale: Locale; today: (change: string) => string };

// Change is in so'm per unit: up means the so'm got weaker, so it's shown as fact, not good or bad news
function RateLine({ rate, locale, today }: RateLineProps) {
  const change = new Intl.NumberFormat(locale, {
    maximumFractionDigits: 2,
    signDisplay: "exceptZero",
  }).format(rate.diff);
  return (
    <p className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-1 pt-3.5 text-meta">
      <span className="font-bold tabular-nums">
        1 {rate.code} = {formatAmount(rate.rate, HOME_CURRENCY, locale)} {HOME_CURRENCY}
      </span>
      {rate.diff !== 0 && (
        <span className="flex items-center gap-1 text-ink-muted tabular-nums">
          <TrendIcon className={rate.diff < 0 ? "-scale-y-100" : undefined} />
          {today(change)}
        </span>
      )}
    </p>
  );
}

type BanknotesProps = {
  title: string;
  rate: ExchangeRate;
  locale: Locale;
  onPick: (note: number) => void;
};

function Banknotes({ title, rate, locale, onPick }: BanknotesProps) {
  return (
    <section aria-label={title} className="pt-6">
      <h3 className="pb-2.5 text-eyebrow uppercase text-ink-muted">{title}</h3>
      <ul className="grid grid-cols-2 gap-2">
        {BANKNOTES.map((note) => (
          <li key={note}>
            <button
              type="button"
              onClick={() => onPick(note)}
              className="flex w-full flex-col items-start rounded-20 bg-card px-4 py-3 text-left transition-transform duration-150 ease-out motion-safe:active:scale-[0.97]"
            >
              <span className="text-card-title tabular-nums">
                {formatAmount(note, HOME_CURRENCY, locale)}
              </span>
              <span className="pt-0.5 text-meta text-ink-muted tabular-nums">
                ≈{" "}
                {formatAmount(
                  roundFor(convert(note, rate.rate, true), rate.code),
                  rate.code,
                  locale,
                )}{" "}
                {rate.code}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

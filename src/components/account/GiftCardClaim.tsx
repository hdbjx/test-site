"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";

/**
 * "Add a gift card" on the account page. Takes the code from the card (or the sticker link)
 * and attaches it to this account. Arriving from a card's QR page (/account?claim=ED-…)
 * fills the code in and adds it straight away.
 */
export function GiftCardClaim() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  async function add(value: string) {
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/gift-cards/claim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: value }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) throw new Error(data.error || "We couldn't add that card. Try again.");
      const left = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(Number(data.balanceCents || 0) / 100);
      setMsg({ ok: true, text: data.already ? `${data.code} is already on your account.` : `Added ${data.code}. ${left} is ready to use.` });
      setCode("");
      router.refresh();
    } catch (err) {
      setMsg({ ok: false, text: err instanceof Error ? err.message : "We couldn't add that card. Try again." });
    } finally {
      setBusy(false);
    }
  }

  // From a card's QR page: /account?claim=ED-XXXX-XXXX-XXXX
  useEffect(() => {
    const url = new URL(window.location.href);
    const claim = url.searchParams.get("claim");
    if (!claim) return;
    url.searchParams.delete("claim");
    window.history.replaceState(null, "", url.pathname + url.search + url.hash);
    setOpen(true);
    setCode(claim);
    void add(claim);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (code.trim()) void add(code.trim());
  }

  if (!open) {
    return (
      <button type="button" className="acct-btn acct-btn-ghost" onClick={() => { setOpen(true); requestAnimationFrame(() => inputRef.current?.focus()); }}>
        Add a gift card <span aria-hidden="true">+</span>
      </button>
    );
  }

  return (
    <form className="acct-gift-claim" onSubmit={onSubmit}>
      <label htmlFor="acct-gift-code">Gift card code</label>
      <div>
        <input
          ref={inputRef}
          id="acct-gift-code"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="ED-XXXX-XXXX-XXXX"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          inputMode="text"
          maxLength={80}
        />
        <button className="acct-btn acct-btn-ink" disabled={busy || !code.trim()}>{busy ? "Adding…" : "Add"}</button>
      </div>
      <p className={msg ? (msg.ok ? "is-ok" : "is-error") : undefined} role={msg ? "status" : undefined}>
        {msg?.text ?? "It’s on the card’s sticker or in the gift card email."}
      </p>
    </form>
  );
}

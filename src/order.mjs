// Order message for the catalogue. This file runs in Node (tests) and is copied into the page,
// so it must not import anything.

/** 2500 with 3 decimals -> "2.500". Integers only, so sums never drift. */
export function formatAmount(minor, decimals) {
  const s = String(minor).padStart(decimals + 1, "0");
  return decimals ? `${s.slice(0, -decimals)}.${s.slice(-decimals)}` : s;
}

export function formatMoney(minor, currency) {
  const amount = formatAmount(minor, currency.decimals);
  return currency.symbolFirst ? `${currency.symbol} ${amount}` : `${amount} ${currency.symbol}`;
}

/** A quantity typed by the customer, in any digits: whole number from 0 to 99. */
export function clampQuantity(value) {
  // Arabic-Indic and Persian digits become 0-9, and the Arabic decimal separator a dot.
  const latin = String(value)
    .replace(/[\u0660-\u0669\u06f0-\u06f9]/g, (d) => String(d.charCodeAt(0) & 15))
    .replace("\u066b", ".");
  const n = Math.floor(Number(latin));
  return Number.isFinite(n) ? Math.min(99, Math.max(0, n)) : 0;
}

export function orderTotal(lines) {
  return lines.reduce((sum, line) => sum + line.price * line.quantity, 0);
}

export function orderMessage({ lines, labels, currency, customer = "", note = "" }) {
  const out = [labels.greeting];
  for (const line of lines) {
    out.push(`- ${line.quantity} × ${line.name} = ${formatMoney(line.price * line.quantity, currency)}`);
  }
  out.push(`${labels.total}: ${formatMoney(orderTotal(lines), currency)}`);
  if (customer.trim()) out.push(`${labels.customer}: ${customer.trim()}`);
  if (note.trim()) out.push(`${labels.note}: ${note.trim()}`);
  return out.join("\n");
}

/** number: digits only, or "" to let the customer choose the chat (used by demo pages). */
export function orderUrl(number, message) {
  // Half of a surrogate pair (an emoji cut by a length limit) would make encodeURIComponent throw.
  const text = message.replace(/\p{Surrogate}/gu, "�");
  return `https://wa.me/${number.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`;
}

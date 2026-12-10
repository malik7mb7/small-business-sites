import { test } from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { formatAmount, formatMoney, clampQuantity, orderTotal, orderMessage, orderUrl } from "../src/order.mjs";
import { clientScript } from "../src/templates/catalogue.mjs";

const JOD = { decimals: 3, symbol: "JOD", symbolFirst: true };

test("amounts", () => {
  assert.equal(formatAmount(2500, 3), "2.500");
  assert.equal(formatAmount(5, 3), "0.005");
  assert.equal(formatAmount(0, 2), "0.00");
  assert.equal(formatMoney(100, JOD), "JOD 0.100");
  assert.equal(formatMoney(100, { decimals: 2, symbol: "ر.س", symbolFirst: false }), "1.00 ر.س");
});

test("quantities stay between 0 and 99", () => {
  assert.deepEqual(["3", "-1", "500", "2.9", "", "x", Infinity].map(clampQuantity), [3, 0, 99, 2, 0, 0, 0]);
});

test("message lists the lines, the total and what the customer wrote", () => {
  const lines = [{ name: "Tea", price: 100, quantity: 3 }, { name: "Coffee", price: 200, quantity: 1 }];
  assert.equal(orderTotal(lines), 500);
  const labels = { greeting: "Hello:", total: "Total", customer: "Name", note: "Notes" };
  assert.equal(
    orderMessage({ lines, labels, currency: JOD, customer: " Sami ", note: "  " }),
    "Hello:\n- 3 × Tea = JOD 0.300\n- 1 × Coffee = JOD 0.200\nTotal: JOD 0.500\nName: Sami",
  );
});

test("the link encodes the message and keeps only digits of the number", () => {
  const url = new URL(orderUrl("+962790000000", "a&b#c=d?e\nمرحباً"));
  assert.equal(url.origin + url.pathname, "https://wa.me/962790000000");
  assert.equal(url.searchParams.get("text"), "a&b#c=d?e\nمرحباً");
  assert.deepEqual([...url.searchParams.keys()], ["text"]);
  assert.ok(orderUrl("", "x").startsWith("https://wa.me/?text="));
});

test("half an emoji does not break the link", () => {
  assert.equal(new URL(orderUrl("1", "a\ud83d")).searchParams.get("text"), "a�");
});

test("the script put in the page is valid JavaScript", () => {
  const code = clientScript();
  assert.doesNotMatch(code, /^export |^import /m);
  assert.doesNotMatch(code, /<\/script|<!--/i);
  assert.doesNotThrow(() => new vm.Script(code));
});

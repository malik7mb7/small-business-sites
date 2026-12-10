const order = document.getElementById("order");
const goods = [...document.querySelectorAll(".good")];
const send = document.getElementById("send");
const currency = {
  decimals: Number(order.dataset.decimals),
  symbol: order.dataset.symbol,
  symbolFirst: order.dataset.symbolFirst === "1",
};

function update() {
  const lines = [];
  for (const good of goods) {
    const quantity = clampQuantity(good.querySelector("input").value);
    good.classList.toggle("chosen", quantity > 0);
    if (quantity > 0) lines.push({ name: good.dataset.name, price: Number(good.dataset.price), quantity });
  }
  document.getElementById("count").textContent = lines.reduce((n, line) => n + line.quantity, 0);
  document.getElementById("sum").textContent = formatMoney(orderTotal(lines), currency);
  const preview = document.getElementById("preview");
  document.getElementById("empty").hidden = lines.length > 0;
  preview.hidden = lines.length === 0;
  if (lines.length === 0) {
    preview.textContent = "";
    send.removeAttribute("href");
    send.setAttribute("aria-disabled", "true");
    return;
  }
  const message = orderMessage({
    lines,
    currency,
    labels: order.dataset,
    customer: document.getElementById("customer").value,
    note: document.getElementById("note").value,
  });
  preview.textContent = message;
  send.href = orderUrl(order.dataset.number, message);
  send.removeAttribute("aria-disabled");
}

for (const good of goods) {
  const input = good.querySelector("input");
  for (const button of good.querySelectorAll("button")) {
    button.addEventListener("click", () => {
      input.value = clampQuantity(clampQuantity(input.value) + Number(button.dataset.step));
      update();
    });
  }
  input.addEventListener("change", () => {
    input.value = clampQuantity(input.value);
    update();
  });
  input.addEventListener("input", update);
}
for (const id of ["customer", "note"]) document.getElementById(id).addEventListener("input", update);
document.documentElement.classList.add("js");
update();

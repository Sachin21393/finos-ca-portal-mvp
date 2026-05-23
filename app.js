const clients = {
  ravi: {
    name: "Ravi Sharma",
    link: "finos.app/upload/ravi-itr-2026",
    status: "Awaiting 3 documents",
    docs: [
      ["Form 16", "Salary TDS certificate from employer", true],
      ["AIS statement", "Income Tax portal income summary", true],
      ["Form 26AS", "Tax credit statement", true],
      ["Bank statements", "All savings accounts for FY 2025-26", true],
      ["80C proofs", "ELSS, PPF, LIC, PF, tuition fee", true],
      ["Rent receipts", "Required for HRA exemption", false],
      ["Landlord PAN", "Needed when rent is above Rs 8,333/month", false],
      ["Home loan interest", "Only if claiming housing deduction", false],
      ["Capital gains report", "Broker report if shares or mutual funds sold", true],
      ["Other income details", "Freelance, rent, or foreign income", true]
    ]
  },
  ananya: {
    name: "Ananya Foods LLP",
    link: "finos.app/upload/ananya-gst-tds",
    status: "GST invoices pending",
    docs: [
      ["Sales register", "Month-wise outward supplies", true],
      ["Purchase register", "Vendor invoices and ITC data", true],
      ["GSTR-2B", "Auto-drafted input credit statement", false],
      ["Bank statements", "Current account reconciliation", true],
      ["TDS challans", "Tax deposited for the quarter", false],
      ["Expense bills", "Rent, utilities, software, logistics", true]
    ]
  },
  meera: {
    name: "Meera Nair",
    link: "finos.app/upload/meera-capital-gains",
    status: "Capital gains report missing",
    docs: [
      ["Form 16", "Salary TDS certificate from employer", true],
      ["Broker P&L", "Equity and F&O transaction summary", false],
      ["Mutual fund statement", "Capital gains summary", false],
      ["AIS statement", "Income Tax portal income summary", true],
      ["Bank statements", "All savings accounts for FY 2025-26", true],
      ["80C proofs", "Investment proofs", true]
    ]
  }
};

let activeClient = "ravi";

const money = (value) => `Rs ${new Intl.NumberFormat("en-IN", {
  maximumFractionDigits: 0
}).format(Math.max(0, Math.round(value)))}`;

function renderDocs() {
  const client = clients[activeClient];
  const complete = client.docs.filter((doc) => doc[2]).length;
  const percent = Math.round((complete / client.docs.length) * 100);

  document.getElementById("clientName").textContent = client.name;
  document.getElementById("clientStatus").textContent = client.status;
  document.getElementById("progressValue").textContent = `${percent}%`;
  document.getElementById("progressBar").style.width = `${percent}%`;
  document.getElementById("demoLink").textContent = client.link;

  const rows = client.docs.map(([title, desc, done]) => `
    <div class="doc-row ${done ? "done" : "pending"}">
      <i>${done ? "OK" : "!"}</i>
      <div><b>${title}</b><span>${desc}</span></div>
      <span>${done ? "Uploaded" : "Pending"}</span>
    </div>
  `).join("");

  document.getElementById("checklist").innerHTML = rows;
  document.getElementById("clientDocs").innerHTML = rows;
}

function taxFromSlabs(income, regime) {
  const slabs = regime === "new"
    ? [[300000, 0], [300000, 0.05], [300000, 0.10], [300000, 0.15], [300000, 0.20], [Infinity, 0.30]]
    : [[250000, 0], [250000, 0.05], [500000, 0.20], [Infinity, 0.30]];

  let left = Math.max(0, income);
  let tax = 0;
  for (const [size, rate] of slabs) {
    const taxable = Math.min(left, size);
    tax += taxable * rate;
    left -= taxable;
    if (left <= 0) break;
  }
  return tax * 1.04;
}

function calculateTax() {
  const salary = Number(document.getElementById("salary").value || 0);
  const basic = Number(document.getElementById("basic").value || 0) * 12;
  const hra = Number(document.getElementById("hra").value || 0) * 12;
  const rent = Number(document.getElementById("rent").value || 0) * 12;
  const ded80c = Math.min(150000, Number(document.getElementById("ded80c").value || 0));
  const isMetro = document.getElementById("metro").value === "metro";

  const hraExemption = Math.max(0, Math.min(
    hra,
    rent - (basic * 0.10),
    basic * (isMetro ? 0.50 : 0.40)
  ));

  const standardDeduction = 50000;
  const oldIncome = salary - standardDeduction - ded80c - hraExemption;
  const newIncome = salary - standardDeduction;
  const oldTax = taxFromSlabs(oldIncome, "old");
  const newTax = taxFromSlabs(newIncome, "new");
  const oldWins = oldTax < newTax;
  const saved = Math.abs(newTax - oldTax);

  document.getElementById("oldTax").textContent = money(oldTax);
  document.getElementById("newTax").textContent = money(newTax);
  document.getElementById("hraExempt").textContent = money(hraExemption);
  document.getElementById("recommendation").textContent = oldWins ? "Old regime saves more" : "New regime saves more";
  document.getElementById("savingsText").textContent = `You save ${money(saved)} by choosing the ${oldWins ? "old" : "new"} regime.`;
  document.getElementById("hraDocs").textContent = rent / 12 > 8333
    ? "Collect rent receipts, rental agreement, and landlord PAN because monthly rent is above Rs 8,333."
    : "Collect rent receipts. Landlord PAN is usually not required below Rs 8,333 monthly rent.";
}

document.querySelectorAll(".client").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".client").forEach((item) => item.classList.remove("active"));
    button.classList.add("active");
    activeClient = button.dataset.client;
    renderDocs();
  });
});

document.getElementById("copyLink").addEventListener("click", async () => {
  const toast = document.getElementById("toast");
  try {
    await navigator.clipboard.writeText(clients[activeClient].link);
  } catch (_) {}
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 1600);
});

document.getElementById("mockUpload").addEventListener("click", () => {
  const next = clients[activeClient].docs.find((doc) => !doc[2]);
  if (next) {
    next[2] = true;
    clients[activeClient].status = "New upload needs CA verification";
    renderDocs();
  }
});

document.querySelectorAll("#taxForm input, #taxForm select").forEach((input) => {
  input.addEventListener("input", calculateTax);
});

renderDocs();
calculateTax();

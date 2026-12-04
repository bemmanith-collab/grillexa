const { badRequest } = require('./stock');

// A line prices from the catalogue unless it sets its own price.
//
// A blank price means "use the catalogue". It used to arrive as "" and
// `Number('') || 0` turned it into 0 — a real bill saved at ₹0.00 with the
// stock correctly deducted and no error shown to anyone. Nothing rejected a
// negative price either, so a bill could subtract from the day's takings.
//
// Every role can override for a negotiated price (Sales too, since 04/12/2026),
// but only with a finite, non-negative number.
//
// billedPrices is what this bill already charged for a product, passed in by
// an edit. Correcting a phone number on a bill must not silently change what
// the customer was charged: the bill keeps its number, so a printed copy in
// someone's hand has to keep matching it. Without this, a SALES edit repriced
// every line to the catalogue and quietly erased a negotiated discount. It's
// read from the saved bill. A product that wasn't on the bill before is new,
// and prices from the catalogue.
async function resolveLines(tx, lines, billedPrices = new Map()) {
  const ids = [...new Set(lines.map((l) => Number(l.productId)))];
  if (ids.some((id) => !Number.isInteger(id) || id <= 0)) {
    throw badRequest('Each line needs a valid productId');
  }

  const products = await tx.product.findMany({ where: { id: { in: ids } } });
  const byId = new Map(products.map((p) => [p.id, p]));

  return lines.map((l) => {
    const productId = Number(l.productId);
    const product = byId.get(productId);
    if (!product) throw badRequest(`Product ${productId} no longer exists`);

    // Quantity is an Int in the schema; a fractional one reaches Prisma and
    // comes back as a 500 naming the model's internals.
    const quantity = Number(l.quantity);
    if (!Number.isInteger(quantity) || quantity <= 0) {
      throw badRequest(`${product.name}: quantity must be a whole number greater than zero`);
    }

    let unitPrice = billedPrices.has(productId) ? billedPrices.get(productId) : product.price;
    const supplied = l.unitPrice;
    const wantsOverride = supplied !== undefined && supplied !== null && supplied !== '';
    if (wantsOverride) {
      const n = Number(supplied);
      if (!Number.isFinite(n) || n < 0) {
        throw badRequest(`${product.name}: unit price must be a number of zero or more`);
      }
      unitPrice = n;
    }

    return { ...l, productId, quantity, unitPrice, product };
  });
}

// The prices a saved bill already charged, for handing back to resolveLines
// on an edit. First line wins if the same product appears twice: only
// an edit that puts one product on a bill at two prices sends both
// explicitly anyway.
function billedPricesOf(lines) {
  const byProduct = new Map();
  for (const line of lines) {
    if (!byProduct.has(line.productId)) byProduct.set(line.productId, line.unitPrice);
  }
  return byProduct;
}

module.exports = { resolveLines, billedPricesOf };

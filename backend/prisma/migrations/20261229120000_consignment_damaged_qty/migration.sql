-- Damaged goods handed back at settlement. A subset of returnedQty, so the
-- consignment_item_qty_bounds CHECK and every remaining-qty formula hold as is.
ALTER TABLE "ConsignmentItem" ADD COLUMN "damagedQty" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "SettlementLine" ADD COLUMN "damagedQty" INTEGER NOT NULL DEFAULT 0;

-- A store on hold is hidden from lists and pickers until an Admin releases it.
ALTER TABLE "Store" ADD COLUMN "onHold" BOOLEAN NOT NULL DEFAULT false;

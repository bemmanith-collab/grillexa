-- A user on hold cannot sign in and is hidden from the Users list until an Admin releases them.
ALTER TABLE "User" ADD COLUMN "onHold" BOOLEAN NOT NULL DEFAULT false;

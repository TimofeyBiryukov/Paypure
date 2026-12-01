-- An email being handed to SMTP. Claimed and committed before the send, so a slow or crashed
-- send can never leave it `queued` and be delivered twice.
ALTER TYPE "EmailStatus" ADD VALUE 'sending' AFTER 'waiting_for_pdf';

ALTER TABLE "outbound_emails" ADD COLUMN "claimed_at" TIMESTAMPTZ;

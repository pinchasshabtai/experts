CREATE TYPE "TransactionStatus" AS ENUM ('IN_PROGRESS', 'COMPLETION_REPORTED', 'DISPUTED', 'COMPLETED', 'CANCELLED');
CREATE TYPE "DisputeStatus" AS ENUM ('OPEN', 'UNDER_REVIEW', 'RESOLVED', 'CLOSED');

CREATE TABLE "Transaction" (
    "id" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "professionalProfileId" TEXT NOT NULL,
    "serviceRequestId" TEXT NOT NULL,
    "quoteId" TEXT NOT NULL,
    "agreedAmountAgorot" BIGINT NOT NULL,
    "finalAmountAgorot" BIGINT,
    "status" "TransactionStatus" NOT NULL DEFAULT 'IN_PROGRESS',
    "professionalReportedAt" TIMESTAMP(3),
    "customerRespondedAt" TIMESTAMP(3),
    "autoCompleteAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Transaction_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "TransactionStatusHistory" (
    "id" TEXT NOT NULL,
    "transactionId" TEXT NOT NULL,
    "previousStatus" "TransactionStatus",
    "nextStatus" "TransactionStatus" NOT NULL,
    "actorId" TEXT NOT NULL,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TransactionStatusHistory_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "TransactionConfirmation" (
    "id" TEXT NOT NULL,
    "transactionId" TEXT NOT NULL,
    "professionalConfirmed" BOOLEAN NOT NULL DEFAULT false,
    "customerConfirmed" BOOLEAN NOT NULL DEFAULT false,
    "professionalAmountAgorot" BIGINT,
    "customerAmountAgorot" BIGINT,
    "paymentMethod" TEXT,
    "paymentDate" TIMESTAMP(3),
    "professionalReportedAt" TIMESTAMP(3),
    "customerRespondedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TransactionConfirmation_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Dispute" (
    "id" TEXT NOT NULL,
    "transactionId" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "status" "DisputeStatus" NOT NULL DEFAULT 'OPEN',
    "resolution" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Dispute_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Transaction_serviceRequestId_key" ON "Transaction"("serviceRequestId");
CREATE UNIQUE INDEX "Transaction_quoteId_key" ON "Transaction"("quoteId");
CREATE INDEX "Transaction_customerId_idx" ON "Transaction"("customerId");
CREATE INDEX "Transaction_professionalProfileId_idx" ON "Transaction"("professionalProfileId");
CREATE INDEX "Transaction_status_idx" ON "Transaction"("status");
CREATE INDEX "Transaction_autoCompleteAt_idx" ON "Transaction"("autoCompleteAt");
CREATE INDEX "TransactionStatusHistory_transactionId_idx" ON "TransactionStatusHistory"("transactionId");
CREATE INDEX "TransactionStatusHistory_createdAt_idx" ON "TransactionStatusHistory"("createdAt");
CREATE INDEX "TransactionConfirmation_transactionId_idx" ON "TransactionConfirmation"("transactionId");
CREATE INDEX "Dispute_transactionId_idx" ON "Dispute"("transactionId");
CREATE INDEX "Dispute_customerId_idx" ON "Dispute"("customerId");
CREATE INDEX "Dispute_status_idx" ON "Dispute"("status");

ALTER TABLE "Transaction" ADD CONSTRAINT "Transaction_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Transaction" ADD CONSTRAINT "Transaction_professionalProfileId_fkey" FOREIGN KEY ("professionalProfileId") REFERENCES "ProfessionalProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Transaction" ADD CONSTRAINT "Transaction_serviceRequestId_fkey" FOREIGN KEY ("serviceRequestId") REFERENCES "ServiceRequest"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Transaction" ADD CONSTRAINT "Transaction_quoteId_fkey" FOREIGN KEY ("quoteId") REFERENCES "Quote"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "TransactionStatusHistory" ADD CONSTRAINT "TransactionStatusHistory_transactionId_fkey" FOREIGN KEY ("transactionId") REFERENCES "Transaction"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "TransactionConfirmation" ADD CONSTRAINT "TransactionConfirmation_transactionId_fkey" FOREIGN KEY ("transactionId") REFERENCES "Transaction"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Dispute" ADD CONSTRAINT "Dispute_transactionId_fkey" FOREIGN KEY ("transactionId") REFERENCES "Transaction"("id") ON DELETE CASCADE ON UPDATE CASCADE;

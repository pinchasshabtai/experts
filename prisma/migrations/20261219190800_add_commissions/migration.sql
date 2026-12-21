CREATE TYPE "CommissionStatus" AS ENUM ('OPEN', 'PAID', 'OVERDUE', 'CANCELLED', 'VOID');
CREATE TYPE "CommissionPaymentStatus" AS ENUM ('PENDING', 'PROCESSING', 'PAID', 'FAILED', 'REFUNDED', 'CANCELLED');

CREATE TABLE "Commission" (
    "id" TEXT NOT NULL,
    "transactionId" TEXT NOT NULL,
    "professionalProfileId" TEXT NOT NULL,
    "transactionAmountAgorot" BIGINT NOT NULL,
    "commissionRateBasisPoints" INTEGER NOT NULL,
    "commissionAmountAgorot" BIGINT NOT NULL,
    "dueAt" TIMESTAMP(3) NOT NULL,
    "status" "CommissionStatus" NOT NULL DEFAULT 'OPEN',
    "idempotencyKey" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Commission_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "CommissionPayment" (
    "id" TEXT NOT NULL,
    "commissionId" TEXT NOT NULL,
    "amountAgorot" BIGINT NOT NULL,
    "status" "CommissionPaymentStatus" NOT NULL DEFAULT 'PENDING',
    "provider" TEXT NOT NULL,
    "providerPaymentId" TEXT,
    "paidAt" TIMESTAMP(3),
    "failureReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CommissionPayment_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "PaymentMethod" (
    "id" TEXT NOT NULL,
    "professionalProfileId" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "providerTokenId" TEXT NOT NULL,
    "consentGranted" BOOLEAN NOT NULL DEFAULT false,
    "consentVersion" TEXT,
    "consentedAt" TIMESTAMP(3),
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PaymentMethod_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "PaymentProviderEvent" (
    "id" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "eventType" TEXT NOT NULL,
    "payloadHash" TEXT NOT NULL,
    "processed" BOOLEAN NOT NOT NULL DEFAULT false,
    "receivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PaymentProviderEvent_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "BankTransfer" (
    "id" TEXT NOT NULL,
    "commissionId" TEXT NOT NULL,
    "amountAgorot" BIGINT NOT NULL,
    "reference" TEXT NOT NULL,
    "approvedById" TEXT NOT NULL,
    "approvedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BankTransfer_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Commission_transactionId_key" ON "Commission"("transactionId");
CREATE UNIQUE INDEX "Commission_idempotencyKey_key" ON "Commission"("idempotencyKey");
CREATE INDEX "Commission_professionalProfileId_idx" ON "Commission"("professionalProfileId");
CREATE INDEX "Commission_status_idx" ON "Commission"("status");
CREATE INDEX "Commission_dueAt_idx" ON "Commission"("dueAt");
CREATE INDEX "CommissionPayment_commissionId_idx" ON "CommissionPayment"("commissionId");
CREATE INDEX "CommissionPayment_status_idx" ON "CommissionPayment"("status");
CREATE INDEX "CommissionPayment_providerPaymentId_idx" ON "CommissionPayment"("providerPaymentId");
CREATE UNIQUE INDEX "PaymentMethod_provider_providerTokenId_key" ON "PaymentMethod"("provider", "providerTokenId");
CREATE INDEX "PaymentMethod_professionalProfileId_idx" ON "PaymentMethod"("professionalProfileId");
CREATE INDEX "PaymentMethod_active_idx" ON "PaymentMethod"("active");
CREATE UNIQUE INDEX "PaymentProviderEvent_provider_eventId_key" ON "PaymentProviderEvent"("provider", "eventId");
CREATE INDEX "PaymentProviderEvent_processed_idx" ON "PaymentProviderEvent"("processed");
CREATE INDEX "BankTransfer_commissionId_idx" ON "BankTransfer"("commissionId");
CREATE INDEX "BankTransfer_approvedById_idx" ON "BankTransfer"("approvedById");

ALTER TABLE "Commission" ADD CONSTRAINT "Commission_professionalProfileId_fkey" FOREIGN KEY ("professionalProfileId") REFERENCES "ProfessionalProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Commission" ADD CONSTRAINT "Commission_transactionId_fkey" FOREIGN KEY ("transactionId") REFERENCES "Transaction"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "CommissionPayment" ADD CONSTRAINT "CommissionPayment_commissionId_fkey" FOREIGN KEY ("commissionId") REFERENCES "Commission"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PaymentMethod" ADD CONSTRAINT "PaymentMethod_professionalProfileId_fkey" FOREIGN KEY ("professionalProfileId") REFERENCES "ProfessionalProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

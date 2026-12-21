-- CreateEnum
CREATE TYPE "ServiceRequestStatus" AS ENUM ('NEW', 'VIEWED', 'CONTACT_REVEAL', 'CONTACTED', 'QUOTE_SENT', 'ACCEPTED', 'REJECTED', 'CONVERTED_TO_TRANSACTION', 'CLOSED');

-- CreateTable
CREATE TABLE "ServiceRequest" (
    "id" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "professionalProfileId" TEXT NOT NULL,
    "categoryId" TEXT,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "city" TEXT,
    "region" TEXT,
    "preferredDate" TIMESTAMP(3),
    "status" "ServiceRequestStatus" NOT NULL DEFAULT 'NEW',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ServiceRequest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ServiceRequestStatusHistory" (
    "id" TEXT NOT NULL,
    "requestId" TEXT NOT NULL,
    "previous" "ServiceRequestStatus",
    "next" "ServiceRequestStatus" NOT NULL,
    "actorId" TEXT NOT NULL,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ServiceRequestStatusHistory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ContactReveal" (
    "id" TEXT NOT NULL,
    "customerId" TEXT NOT NOT NULL,
    "professionalProfileId" TEXT NOT NULL,
    "serviceRequestId" TEXT NOT NULL,
    "revealedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revealedPhone" TEXT,
    "revealedWhatsapp" TEXT,
    "source" TEXT NOT NULL,
    "idempotencyKey" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ContactReveal_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ContactRevealAttempt" (
    "id" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "professionalProfileId" TEXT,
    "serviceRequestId" TEXT,
    "success" BOOLEAN NOT NULL,
    "reason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ContactRevealAttempt_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ServiceRequest_customerId_idx" ON "ServiceRequest"("customerId");
CREATE INDEX "ServiceRequest_professionalProfileId_idx" ON "ServiceRequest"("professionalProfileId");
CREATE INDEX "ServiceRequest_categoryId_idx" ON "ServiceRequest"("categoryId");
CREATE INDEX "ServiceRequest_status_idx" ON "ServiceRequest"("status");
CREATE INDEX "ServiceRequest_createdAt_idx" ON "ServiceRequest"("createdAt");
CREATE INDEX "ServiceRequestStatusHistory_requestId_idx" ON "ServiceRequestStatusHistory"("requestId");
CREATE INDEX "ServiceRequestStatusHistory_createdAt_idx" ON "ServiceRequestStatusHistory"("createdAt");
CREATE UNIQUE INDEX "ContactReveal_idempotencyKey_key" ON "ContactReveal"("idempotencyKey");
CREATE INDEX "ContactReveal_customerId_idx" ON "ContactReveal"("customerId");
CREATE INDEX "ContactReveal_professionalProfileId_idx" ON "ContactReveal"("professionalProfileId");
CREATE INDEX "ContactReveal_serviceRequestId_idx" ON "ContactReveal"("serviceRequestId");
CREATE INDEX "ContactReveal_revealedAt_idx" ON "ContactReveal"("revealedAt");
CREATE INDEX "ContactRevealAttempt_customerId_idx" ON "ContactRevealAttempt"("customerId");
CREATE INDEX "ContactRevealAttempt_createdAt_idx" ON "ContactRevealAttempt"("createdAt");
CREATE INDEX "ContactRevealAttempt_professionalProfileId_idx" ON "ContactRevealAttempt"("professionalProfileId");

-- AddForeignKey
ALTER TABLE "ServiceRequest" ADD CONSTRAINT "ServiceRequest_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ServiceRequest" ADD CONSTRAINT "ServiceRequest_professionalProfileId_fkey" FOREIGN KEY ("professionalProfileId") REFERENCES "ProfessionalProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ServiceRequest" ADD CONSTRAINT "ServiceRequest_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "ServiceRequestStatusHistory" ADD CONSTRAINT "ServiceRequestStatusHistory_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "ServiceRequest"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ContactReveal" ADD CONSTRAINT "ContactReveal_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ContactReveal" ADD CONSTRAINT "ContactReveal_professionalProfileId_fkey" FOREIGN KEY ("professionalProfileId") REFERENCES "ProfessionalProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ContactReveal" ADD CONSTRAINT "ContactReveal_serviceRequestId_fkey" FOREIGN KEY ("serviceRequestId") REFERENCES "ServiceRequest"("id") ON DELETE CASCADE ON UPDATE CASCADE;

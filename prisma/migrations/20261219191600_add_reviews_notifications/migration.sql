CREATE TYPE "ReviewStatus" AS ENUM ('PUBLISHED', 'HIDDEN', 'REMOVED');
CREATE TYPE "EmailStatus" AS ENUM ('QUEUED', 'SENT', 'FAILED');
CREATE TYPE "ComplaintStatus" AS ENUM ('OPEN', 'UNDER_REVIEW', 'RESOLVED', 'CLOSED');

CREATE TABLE "Review" (
 "id" TEXT NOT NULL, "transactionId" TEXT NOT NULL, "customerId" TEXT NOT NULL, "professionalProfileId" TEXT NOT NULL,
 "rating" INTEGER NOT NULL, "text" TEXT, "status" "ReviewStatus" NOT NULL DEFAULT 'PUBLISHED',
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
 CONSTRAINT "Review_pkey" PRIMARY KEY ("id"));

CREATE TABLE "Notification" (
 "id" TEXT NOT NULL, "userId" TEXT NOT NULL, "type" TEXT NOT NULL, "title" TEXT NOT NULL, "body" TEXT NOT NULL,
 "link" TEXT, "readAt" TIMESTAMP(3), "dedupeKey" TEXT, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT "Notification_pkey" PRIMARY KEY ("id"));

CREATE TABLE "EmailTemplate" (
 "id" TEXT NOT NULL, "key" TEXT NOT NULL, "subject" TEXT NOT NULL, "htmlBody" TEXT NOT NULL,
 "active" BOOLEAN NOT NULL DEFAULT true, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 "updatedAt" TIMESTAMP(3) NOT NULL, CONSTRAINT "EmailTemplate_pkey" PRIMARY KEY ("id"));

CREATE TABLE "EmailLog" (
 "id" TEXT NOT NULL, "templateKey" TEXT, "recipientEmail" TEXT NOT NULL, "subject" TEXT NOT NULL,
 "status" "EmailStatus" NOT NULL DEFAULT 'QUEUED', "attempts" INTEGER NOT NULL DEFAULT 0,
 "providerId" TEXT, "error" TEXT, "dedupeKey" TEXT,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
 CONSTRAINT "EmailLog_pkey" PRIMARY KEY ("id"));

CREATE TABLE "Complaint" (
 "id" TEXT NOT NULL, "customerId" TEXT NOT NULL, "professionalProfileId" TEXT,
 "subject" TEXT NOT NULL, "description" TEXT NOT NULL, "status" "ComplaintStatus" NOT NULL DEFAULT 'OPEN',
 "resolution" TEXT, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 "updatedAt" TIMESTAMP(3) NOT NULL, CONSTRAINT "Complaint_pkey" PRIMARY KEY ("id"));

CREATE TABLE "AuditLog" (
 "id" TEXT NOT NULL, "actorId" TEXT, "action" TEXT NOT NULL, "objectType" TEXT NOT NULL,
 "objectId" TEXT, "metadata" JSONB, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id"));

CREATE TABLE "SystemSetting" (
 "id" TEXT NOT NULL, "key" TEXT NOT NULL, "value" JSONB NOT NULL,
 "updatedAt" TIMESTAMP(3) NOT NULL, CONSTRAINT "SystemSetting_pkey" PRIMARY KEY ("id"));

CREATE UNIQUE INDEX "Review_transactionId_key" ON "Review"("transactionId");
CREATE INDEX "Review_professionalProfileId_idx" ON "Review"("professionalProfileId");
CREATE INDEX "Review_status_idx" ON "Review"("status");
CREATE UNIQUE INDEX "Notification_dedupeKey_key" ON "Notification"("dedupeKey");
CREATE INDEX "Notification_userId_idx" ON "Notification"("userId");
CREATE INDEX "Notification_readAt_idx" ON "Notification"("readAt");
CREATE UNIQUE INDEX "EmailTemplate_key_key" ON "EmailTemplate"("key");
CREATE UNIQUE INDEX "EmailLog_dedupeKey_key" ON "EmailLog"("dedupeKey");
CREATE INDEX "EmailLog_status_idx" ON "EmailLog"("status");
CREATE INDEX "EmailLog_recipientEmail_idx" ON "EmailLog"("recipientEmail");
CREATE INDEX "Complaint_customerId_idx" ON "Complaint"("customerId");
CREATE INDEX "Complaint_status_idx" ON "Complaint"("status");
CREATE INDEX "AuditLog_actorId_idx" ON "AuditLog"("actorId");
CREATE INDEX "AuditLog_action_idx" ON "AuditLog"("action");
CREATE INDEX "AuditLog_objectType_idx" ON "AuditLog"("objectType");
CREATE INDEX "AuditLog_createdAt_idx" ON "AuditLog"("createdAt");
CREATE UNIQUE INDEX "SystemSetting_key_key" ON "SystemSetting"("key");

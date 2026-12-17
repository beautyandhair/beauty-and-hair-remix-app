-- CreateTable
CREATE TABLE "LaicyChangeLog" (
    "id" SERIAL NOT NULL,
    "changedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "shop" TEXT NOT NULL,
    "phoneNumberId" TEXT NOT NULL,
    "fromAssistantId" TEXT,
    "fromAssistantName" TEXT,
    "toAssistantId" TEXT NOT NULL,
    "toAssistantName" TEXT NOT NULL,
    "reason" TEXT,
    "staffUserId" BIGINT,
    "staffName" TEXT,
    "staffEmail" TEXT,

    CONSTRAINT "LaicyChangeLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "LaicyChangeLog_changedAt_idx" ON "LaicyChangeLog"("changedAt" DESC);


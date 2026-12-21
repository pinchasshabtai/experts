import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";

import { prisma } from "@/lib/db/prisma";
import { hashProviderPayload } from "@/lib/payments/hash";

export async function POST(request: Request) {
  const secret = process.env.PAYMENT_WEBHOOK_SECRET;
  if (!secret) {
    return NextResponse.json({ error: "Webhook secret not configured" }, { status: 503 });
  }

  const rawBody = await request.text();
  const signature = request.headers.get("x-payment-signature") ?? "";
  const expected = createHmac("sha256", secret)
    .update(rawBody)
    .digest("hex");

  const signatureBuffer = Buffer.from(signature, "utf8");
  const expectedBuffer = Buffer.from(expected, "utf8");
  if (
    signatureBuffer.length !== expectedBuffer.length ||
    !timingSafeEqual(signatureBuffer, expectedBuffer)
  ) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  let event: {
    provider?: string;
    eventId?: string;
    eventType?: string;
    paymentId?: string;
  };
  try {
    event = JSON.parse(rawBody) as typeof event;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (
    event.provider !== "SANDBOX" ||
    !event.eventId ||
    !event.eventType ||
    (event.eventType !== "payment.succeeded" &&
      event.eventType !== "payment.failed")
  ) {
    return NextResponse.json({ error: "Unsupported event" }, { status: 400 });
  }

  const provider = event.provider;
  const eventId = event.eventId;
  const eventType = event.eventType;

  const payloadHash = hashProviderPayload(rawBody);
  const providerEvent = await prisma.paymentProviderEvent.findUnique({
    where: {
      provider_eventId: {
        provider,
        eventId,
      },
    },
  });
  if (providerEvent?.processed) {
    return NextResponse.json({ received: true, duplicate: true });
  }

  await prisma.$transaction(async (tx) => {
    if (providerEvent) {
      await tx.paymentProviderEvent.update({
        where: { id: providerEvent.id },
        data: {
          processed: true,
          payloadHash,
        },
      });
    } else {
      await tx.paymentProviderEvent.create({
        data: {
              provider,
              eventId,
              eventType,
          payloadHash,
          processed: true,
        },
      });
    }

    if (event.eventType === "payment.succeeded" && event.paymentId) {
      const payment = await tx.commissionPayment.findUnique({
        where: { id: event.paymentId },
      });
      if (payment) {
        await tx.commissionPayment.update({
          where: { id: payment.id },
          data: {
            status: "PAID",
            paidAt: new Date(),
          },
        });
        await tx.commission.update({
          where: { id: payment.commissionId },
          data: { status: "PAID" },
        });
      }
    }
  });

  return NextResponse.json({ received: true });
}

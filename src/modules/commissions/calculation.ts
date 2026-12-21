export const COMMISSION_RATE_BASIS_POINTS = 500;

export function calculateCommissionAgorot(transactionAmountAgorot: bigint): bigint {
  if (transactionAmountAgorot < 0n) {
    throw new Error("סכום העסקה אינו יכול להיות שלילי");
  }

  const numerator =
    transactionAmountAgorot *
    BigInt(COMMISSION_RATE_BASIS_POINTS);
  return (numerator + 5000n) / 10000n;
}

// Email/X payments on Arc are on for everyone. Kill switch: set NEXT_PUBLIC_ARC_ESCROW=0 in Vercel and redeploy.
export const arcEscrowOn = (): boolean => process.env.NEXT_PUBLIC_ARC_ESCROW !== "0";

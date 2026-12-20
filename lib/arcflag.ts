// Email/X payments on Arc stay off for everyone until verified. Open /send?arcescrow=1 once to test on this browser.
export const arcEscrowOn = (): boolean => {
  try {
    if (new URLSearchParams(window.location.search).get("arcescrow") === "1") localStorage.setItem("cashpay_arc_escrow", "1");
    return process.env.NEXT_PUBLIC_ARC_ESCROW === "1" || localStorage.getItem("cashpay_arc_escrow") === "1";
  } catch { return false; }
};

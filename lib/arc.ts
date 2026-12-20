import { encodeFunctionData, parseAbi } from "viem";
import { encodeTransfer } from "@/lib/money";

// Arc predeployed Multicall3From (docs.arc.io): batches calls in ONE transaction and keeps the sender as msg.sender.
export const ARC_MULTICALL3FROM = "0x522fAf9A91c41c443c66765030741e4AaCe147D0";

const ABI = parseAbi([
  "function aggregate3((address target, bool allowFailure, bytes callData)[] calls) returns ((bool success, bytes returnData)[] returnData)",
]);

// allowFailure = false: if one transfer fails, the whole batch reverts (all or nothing).
export function encodeArcBatch(token: string, items: { to: string; units: bigint }[]): string {
  const calls = items.map((i) => ({
    target: token as `0x${string}`,
    allowFailure: false,
    callData: encodeTransfer(i.to, i.units) as `0x${string}`,
  }));
  return encodeFunctionData({ abi: ABI, functionName: "aggregate3", args: [calls] });
}

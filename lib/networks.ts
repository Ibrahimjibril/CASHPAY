import { TOKENS as TEMPO_TOKENS, type Token } from "@/lib/tokens";

export type NetworkId = "arc" | "tempo";
export const NETWORK_IDS: NetworkId[] = ["arc", "tempo"];
export const DEFAULT_NETWORK: NetworkId = "arc";
export const PAYMENT_EXPIRY_DAYS = 15;

export type NetworkConfig = {
  id: NetworkId;
  name: string;
  chainId: number;
  rpcUrl: string;
  explorer: string;
  gas: "usdc-native" | "fee-token";
  tokens: Token[];
  defaultToken: string;
};

// Official Arc USDC (ERC-20 interface, 6 decimals). Never accept a token address from the client.
const ARC_USDC: Token = {
  symbol: "USDC",
  name: "USD Coin",
  sub: "Native USDC on Arc",
  address: "0x3600000000000000000000000000000000000000",
  decimals: 6,
};

export const NETWORKS: Record<NetworkId, NetworkConfig> = {
  arc: {
    id: "arc",
    name: "Arc Mainnet",
    chainId: 5042,
    rpcUrl: process.env.ARC_RPC_URL || "https://rpc.mainnet.arc.io",
    explorer: process.env.ARC_EXPLORER_URL || "https://explorer.arc.io",
    gas: "usdc-native",
    tokens: [ARC_USDC],
    defaultToken: "USDC",
  },
  tempo: {
    id: "tempo",
    name: "Tempo Mainnet",
    chainId: Number(process.env.NEXT_PUBLIC_TEMPO_CHAIN_ID || "4217"),
    rpcUrl: process.env.TEMPO_RPC_URL || "https://rpc.tempo.xyz",
    explorer: process.env.TEMPO_EXPLORER_URL || "https://explore.mainnet.tempo.xyz",
    gas: "fee-token",
    tokens: TEMPO_TOKENS,
    defaultToken: "OUSD",
  },
};

export const isNetworkId = (s: unknown): s is NetworkId => s === "arc" || s === "tempo";
export const parseNetwork = (s: unknown): NetworkId | null => (isNetworkId(s) ? s : null);
export const getNetwork = (id: NetworkId) => NETWORKS[id];

export const tokenOn = (id: NetworkId, symbol?: string | null) =>
  NETWORKS[id].tokens.find((t) => t.symbol === symbol) || null;

export const tokenByAddressOn = (id: NetworkId, addr?: string | null) =>
  NETWORKS[id].tokens.find((t) => t.address.toLowerCase() === String(addr || "").toLowerCase()) || null;

export const explorerTxUrl = (id: NetworkId, hash: string) => `${NETWORKS[id].explorer}/tx/${hash}`;

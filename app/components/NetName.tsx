"use client";
import { useNetwork } from "@/lib/useNetwork";
import { NETWORKS } from "@/lib/networks";

export default function NetName() {
  const [n] = useNetwork();
  return <>{NETWORKS[n].name.replace(" Mainnet", "")}</>;
}

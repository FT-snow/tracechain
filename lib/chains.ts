export type ChainCode = "BTC" | "ETH" | "BSC" | "TRX";

export const CHAINS: Record<
  ChainCode,
  { name: string; tx: string; explorer: string }
> = {
  ETH: { name: "Ethereum", tx: "https://etherscan.io/tx/", explorer: "Etherscan" },
  BTC: { name: "Bitcoin", tx: "https://mempool.space/tx/", explorer: "mempool.space" },
  BSC: { name: "BNB Smart Chain", tx: "https://bscscan.com/tx/", explorer: "BscScan" },
  TRX: { name: "Tron", tx: "https://tronscan.org/#/transaction/", explorer: "Tronscan" },
};

export const CHAIN_CODES = Object.keys(CHAINS) as ChainCode[];

/** The trace API reports Tron as TRON on live hops and TRX elsewhere. */
export function chainCode(raw: string): ChainCode | null {
  const c = raw.toUpperCase();
  if (c === "TRON") return "TRX";
  return c in CHAINS ? (c as ChainCode) : null;
}

export function chainName(raw: string): string {
  const c = chainCode(raw);
  return c ? CHAINS[c].name : raw.toUpperCase();
}

export function explorerTx(chain: string, txHash: string): string | null {
  const c = chainCode(chain);
  return c && txHash ? CHAINS[c].tx + txHash : null;
}

/** Same address formats as the trace API, but null instead of a silent ETH default. */
export function detectChainCode(address: string): ChainCode | null {
  if (/^0x[a-fA-F0-9]{40}$/.test(address)) return "ETH";
  if (/^(bc1|[13])[a-zA-HJ-NP-Z0-9]{25,62}$/.test(address)) return "BTC";
  if (/^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(address)) return "TRX";
  return null;
}

export function addressProblem(address: string): string | null {
  if (!address) return "Paste a wallet address first.";
  if (detectChainCode(address)) return null;
  if (/^0x/i.test(address))
    return `An Ethereum or BNB Smart Chain address is 0x followed by 40 characters (0-9, a-f). This one has ${address.length - 2} after 0x.`;
  return "This is not a Bitcoin, Ethereum, BNB Smart Chain or Tron address. Check for missing or extra characters.";
}

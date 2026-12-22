export interface Hop {
  from: string;
  to: string;
  amount: number;
  chain: string;
  txHash: string;
  timestamp: number;
  hopNumber: number;
  type: "wallet" | "exchange" | "mixer" | "victim";
  label?: string;
}

const SAMPLE_WALLETS = [
  "0x5c1e07b3a94d2f86e0b17c3da5f8264e90bd9a7f",
  "0x8fd2416ce07ba35918d4f0c62be97a31540cde12",
  "0x31ba95e4470cd6f82e1509ab7c43fd286be0a764",
  "0xe60479cd1b3f82a5d9760e4cb218fa53970d4c3b",
];

/**
 * Made-up wallets and transactions for the public pages. Only the last address is
 * real: it is the Binance entry in the exchange registry. The score follows the
 * live formula in app/api/trace/route.ts.
 */
export const SAMPLE_TRACE = {
  address: SAMPLE_WALLETS[0],
  chain: "ETH",
  hops: [
    { to: SAMPLE_WALLETS[1], amount: 2.4, time: "2026-01-12T09:14:00Z", tx: "0x4b7e90c2" },
    { to: SAMPLE_WALLETS[2], amount: 2.38, time: "2026-01-12T09:41:00Z", tx: "0xd013f86a" },
    { to: SAMPLE_WALLETS[3], amount: 2.35, time: "2026-01-12T11:06:00Z", tx: "0x72ac5e19" },
    {
      to: "0xDFd5293D8e347dFe59E90eFd55b2956a1343963d",
      amount: 2.33,
      time: "2026-01-12T11:52:00Z",
      tx: "0x9e6b04d7",
    },
  ].map((h, i, all) => ({
    from: i === 0 ? SAMPLE_WALLETS[0] : all[i - 1].to,
    to: h.to,
    amount: h.amount,
    chain: "ETH",
    txHash: h.tx,
    timestamp: Date.parse(h.time),
    hopNumber: i + 1,
  })),
  exchange: "Binance",
  riskScore: 90,
};

/**
 * Unedited hops from a live /api/trace run on 22 December 2026. Both transactions
 * were checked against mempool.space the same day.
 */
export const RECORDED_TRACE = {
  address: "1P5ZEDWTKTFGxQjZphgWPQUpe554WKDfHQ",
  chain: "BTC",
  recordedOn: "22 December 2026",
  riskScore: 47,
  hops: [
    {
      from: "1P5ZEDWTKTFGxQjZphgWPQUpe554WKDfHQ",
      to: "1FzWLkAahHooV3kzTgyx6qsswXJ6sCXkSR",
      amount: 8465.597852,
      chain: "BTC",
      txHash: "034fa326436fc39176541d7e07e14bedc88daa6b77766c92daed6f56ebd5bae3",
      timestamp: 1658370001000,
      hopNumber: 1,
    },
    {
      from: "1FzWLkAahHooV3kzTgyx6qsswXJ6sCXkSR",
      to: "1LQoWist8KkaUXSPKZHNvEyfrEkPHzSsCd",
      amount: 29234,
      chain: "BTC",
      txHash: "b3912be4fd8e9193fe6a9cb2e50a38a1a7256831413860f10c6ca19e722d946c",
      timestamp: 1658376107000,
      hopNumber: 2,
    },
  ],
};

export const demoCorrelations = [
  {
    id: "cor_01",
    walletCluster: ["0x28C6c06298d514Db089934071355E5743bf21d60"],
    caseIds: ["case_01", "case_04", "case_09"],
    strength: 88,
    note: "Three cases end at the same Binance wallet",
  },
  {
    id: "cor_02",
    walletCluster: ["0x7a9b...c3d4"],
    caseIds: ["case_02", "case_07"],
    strength: 76,
    note: "Two cases share one wallet",
  },
];

export type Severity = "danger" | "normal" | "safe";

export const demoHeatmap: {
  state: string;
  district: string;
  count: number;
  severity: Severity;
}[] = [
  { state: "DL", district: "Delhi", count: 42, severity: "danger" },
  { state: "HR", district: "Gurugram", count: 36, severity: "normal" },
  { state: "MH", district: "Mumbai", count: 51, severity: "danger" },
  { state: "KA", district: "Bengaluru", count: 33, severity: "normal" },
  { state: "TN", district: "Chennai", count: 27, severity: "normal" },
  { state: "UP", district: "Lucknow", count: 24, severity: "normal" },
  { state: "GJ", district: "Ahmedabad", count: 19, severity: "safe" },
  { state: "WB", district: "Kolkata", count: 22, severity: "normal" },
  { state: "RJ", district: "Jaipur", count: 15, severity: "safe" },
  { state: "MP", district: "Bhopal", count: 12, severity: "safe" },
];

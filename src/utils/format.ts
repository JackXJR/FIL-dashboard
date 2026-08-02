// 数字 / 日期格式化工具

/** 1 EiB = 1024^6 bytes */
const EIB = 1_152_921_504_606_846_976n;

/** 1 FIL = 10^18 attoFIL */
const ATTO = 10n ** 18n;

/** 千分位整数 */
export function formatInt(n: number): string {
  return Math.round(n).toLocaleString("en-US");
}

/** 带符号百分比，保留 1 位小数。如 -7.6% */
export function formatPct(n: number, withSign = true): string {
  const v = n.toFixed(1);
  if (!withSign) return `${v}%`;
  return n > 0 ? `+${v}%` : `${v}%`;
}

/** 带符号整数变化量。如 -851 */
export function formatDelta(n: number): string {
  return n > 0 ? `+${formatInt(n)}` : formatInt(n);
}

/** 将秒级时间戳格式化为 YYYY.MM */
export function formatYearMonth(ts: number): string {
  const d = new Date(ts * 1000);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  return `${y}.${m}`;
}

/** 将秒级时间戳格式化为 YYYY-MM-DD */
export function formatDate(ts: number): string {
  const d = new Date(ts * 1000);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** 相对当前时间的人话描述 */
export function formatRelative(ts: number): string {
  const diff = ts * 1000 - Date.now();
  const days = Math.round(diff / 86400000);
  const rtf = new Intl.RelativeTimeFormat("zh-CN", { numeric: "auto" });
  if (Math.abs(days) >= 30) {
    return rtf.format(Math.round(days / 30), "month");
  }
  return rtf.format(days, "day");
}

/** 将 BigInt 字节数换算为 EiB（number），保留指定小数位。BigInt 运算避免精度丢失 */
export function bytesToEiB(bytes: bigint, decimals = 2): number {
  const scale = 10n ** BigInt(decimals);
  return Number((bytes * scale) / EIB) / Number(scale);
}

/** 格式化为 "1.45 EiB" 字符串 */
export function formatEiB(value: number, decimals = 2): string {
  return `${value.toFixed(decimals)} EiB`;
}

/** 将 attoFIL（bigint）换算为 FIL（number），保留指定小数位。BigInt 运算避免精度丢失 */
export function attoToFIL(atto: bigint, decimals = 2): number {
  const scale = 10n ** BigInt(decimals);
  return Number((atto * scale) / ATTO) / Number(scale);
}

/** 将 attoFIL/TiB（number）换算为 FIL/TiB（number） */
export function perTiBAttoToFIL(attoPerTiB: number, decimals = 6): number {
  const v = attoPerTiB / 1e18;
  const p = 10 ** decimals;
  return Math.round(v * p) / p;
}

/** 格式化为 "0.004447 FIL" 字符串 */
export function formatFIL(fil: number, decimals = 6): string {
  return `${fil.toFixed(decimals)} FIL`;
}

/** 紧凑 FIL 格式化：如 "1.84M FIL"、"3,250 FIL" */
export function formatCompactFIL(fil: number, decimals = 2): string {
  if (fil >= 1e9) return `${(fil / 1e9).toFixed(decimals)}B FIL`;
  if (fil >= 1e6) return `${(fil / 1e6).toFixed(decimals)}M FIL`;
  if (fil >= 1e3) return `${(fil / 1e3).toFixed(decimals)}K FIL`;
  return `${fil.toFixed(decimals)} FIL`;
}

/** 紧凑 USD 格式化：如 "$1.41B"、"$648.7M"、"$46.57M" */
export function formatUSD(amount: number, decimals = 2): string {
  if (amount >= 1e9) return `$${(amount / 1e9).toFixed(decimals)}B`;
  if (amount >= 1e6) return `$${(amount / 1e6).toFixed(decimals)}M`;
  if (amount >= 1e3) return `$${(amount / 1e3).toFixed(decimals)}K`;
  return `$${amount.toFixed(decimals)}`;
}

/** 紧凑数字格式化（无单位）：如 "898.5M"、"364.2M" */
export function formatCompactNumber(n: number, decimals = 2): string {
  if (n >= 1e9) return `${(n / 1e9).toFixed(decimals)}B`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(decimals)}M`;
  if (n >= 1e3) return `${(n / 1e3).toFixed(decimals)}K`;
  return n.toFixed(decimals);
}



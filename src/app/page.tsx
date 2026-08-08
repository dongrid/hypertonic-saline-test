"use client";

import { useState, useMemo } from "react";
import AppShell from "@/components/AppShell";

// Reference band data from: Endocrine Journal, 2019 doi: 10.1507/endocrj.EJ19-0224
// Control group 95% CI upper boundary (Na mEq/L → AVP pg/mL)
const CONTROL_UPPER: [number, number][] = [
  [135,1.1036],[136,1.3076],[137,1.5125],[138,1.7182],[139,1.9248],
  [140,2.1323],[141,2.3406],[142,2.5499],[143,2.7599],[144,2.9708],
  [145,3.1826],[146,3.3952],[147,3.6087],[148,3.8230],[149,4.0382],
  [150,4.2542],[151,4.4709],[152,4.6885],[153,4.9068],[154,5.1259],
  [155,5.3457],[156,5.5663],[157,5.7876],[158,6.0095],[159,6.2322],
  [160,6.4555],[161,6.6795],[162,6.9041],[163,7.1293],[164,7.3551],[165,7.5814],
];
const CONTROL_LOWER: [number, number][] = [
  [135,0],[136,0],[137,0],[138,0],[139,0],
  [140,0],[141,0],[142,0],[143,0],[144,0],
  [145,0],[146,0.1103],[147,0.3116],[148,0.5119],[149,0.7112],
  [150,0.9096],[151,1.1071],[152,1.3036],[153,1.4993],[154,1.6940],
  [155,1.8879],[156,2.0809],[157,2.2731],[158,2.4645],[159,2.6552],
  [160,2.8450],[161,3.0341],[162,3.2225],[163,3.4103],[164,3.5973],[165,3.7837],
];
const CDI_UPPER: [number, number][] = [
  [135,0.9638],[136,0.9720],[137,0.9804],[138,0.9889],[139,0.9978],
  [140,1.0069],[141,1.0162],[142,1.0258],[143,1.0356],[144,1.0457],
  [145,1.0560],[146,1.0666],[147,1.0774],[148,1.0885],[149,1.0998],
  [150,1.1114],[151,1.1233],[152,1.1354],[153,1.1478],[154,1.1604],
  [155,1.1733],[156,1.1864],[157,1.1998],[158,1.2134],[159,1.2273],
  [160,1.2414],[161,1.2558],[162,1.2703],[163,1.2851],[164,1.3002],[165,1.3154],
];
const CDI_LOWER: [number, number][] = [
  [135,0],[136,0.0141],[137,0.0291],[138,0.0438],[139,0.0582],
  [140,0.0725],[141,0.0865],[142,0.1002],[143,0.1137],[144,0.1270],
  [145,0.1400],[146,0.1527],[147,0.1652],[148,0.1775],[149,0.1895],
  [150,0.2012],[151,0.2126],[152,0.2238],[153,0.2348],[154,0.2455],
  [155,0.2559],[156,0.2661],[157,0.2760],[158,0.2857],[159,0.2952],
  [160,0.3044],[161,0.3134],[162,0.3221],[163,0.3306],[164,0.3389],[165,0.3470],
];

const TIME_LABELS = ["0 分", "30 分", "60 分", "90 分", "120 分"];
const EXAMPLE_NA  = [139, 142, 145, 149, 152];
const EXAMPLE_AVP = [0.8, 1.2, 1.8, 2.0, 2.5];

function linReg(xs: number[], ys: number[]): { slope: number; intercept: number } | null {
  const n = xs.length;
  if (n < 2) return null;
  const mx = xs.reduce((a, b) => a + b, 0) / n;
  const my = ys.reduce((a, b) => a + b, 0) / n;
  const num = xs.reduce((s, x, i) => s + (x - mx) * (ys[i] - my), 0);
  const den = xs.reduce((s, x) => s + (x - mx) ** 2, 0);
  if (den === 0) return null;
  const slope = num / den;
  const intercept = my - slope * mx;
  return { slope, intercept };
}

// ── SVG chart ──────────────────────────────────────────────────────────────
const VB = { w: 580, h: 360 };
const PAD = { top: 20, right: 32, bottom: 52, left: 52 };
const PW = VB.w - PAD.left - PAD.right;
const PH = VB.h - PAD.top - PAD.bottom;
const X0 = PAD.left;
const Y1 = PAD.top + PH;
const NA_MIN = 134, NA_MAX = 166, AVP_MAX = 8;

function tx(na: number)  { return X0 + (na - NA_MIN) / (NA_MAX - NA_MIN) * PW; }
function ty(avp: number) { return Y1 - avp / AVP_MAX * PH; }

function pts(data: [number, number][]) {
  return data.map(([na, avp], i) => `${i === 0 ? "M" : "L"}${tx(na).toFixed(1)},${ty(avp).toFixed(1)}`).join(" ");
}
function band(upper: [number, number][], lower: [number, number][]) {
  const fwd = pts(upper);
  const rev = [...lower].reverse().map(([na, avp]) => `L${tx(na).toFixed(1)},${ty(avp).toFixed(1)}`).join(" ");
  return `${fwd} ${rev} Z`;
}

const inputCls =
  "w-full rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 " +
  "text-slate-800 dark:text-slate-100 px-3 py-2 text-sm text-right tabular-nums " +
  "focus:outline-none focus:ring-2 focus:ring-blue-500";

export default function Home() {
  const [naInputs,  setNaInputs]  = useState<string[]>(EXAMPLE_NA.map(String));
  const [avpInputs, setAvpInputs] = useState<string[]>(EXAMPLE_AVP.map(String));

  const rows = useMemo(() => {
    return TIME_LABELS.map((label, i) => {
      const na  = parseFloat(naInputs[i]);
      const avp = parseFloat(avpInputs[i]);
      return {
        label,
        na:  isNaN(na)  ? null : na,
        avp: isNaN(avp) ? null : avp,
        avpTooLow: !isNaN(avp) && avp < 0.4,
      };
    });
  }, [naInputs, avpInputs]);

  const calc = useMemo(() => {
    const valid = rows.filter((r) => r.na !== null && r.avp !== null);
    if (valid.length < 2) return null;
    const xs = valid.map((r) => r.na as number);
    const ys = valid.map((r) => r.avp as number);
    const reg = linReg(xs, ys);
    if (!reg) return null;
    const avpAt149 = reg.slope * 149 + reg.intercept;
    return { ...reg, avpAt149, points: valid };
  }, [rows]);

  function updateNa(i: number, v: string)  { setNaInputs((p)  => { const n = [...p]; n[i] = v; return n; }); }
  function updateAvp(i: number, v: string) { setAvpInputs((p) => { const n = [...p]; n[i] = v; return n; }); }

  const slopeCDI    = calc ? calc.slope    <= 0.1  : null;
  const avpAt149CDI = calc ? calc.avpAt149 <= 1.0  : null;

  const yTicks = [0, 1, 2, 3, 4, 5, 6, 7, 8];
  const xTicks = [135, 140, 145, 149, 150, 155, 160, 165];

  return (
    <AppShell
      title="高張食塩水負荷試験"
      subtitle="血漿 AVP と血清 Na の線形回帰による CDI 判定"
      maxWidth="6xl"
    >
      <div className="grid grid-cols-1 lg:grid-cols-[300px_1fr] gap-6">

        {/* ── 左: 入力 ── */}
        <div className="flex flex-col gap-4">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-5 shadow-sm">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
              血清 Na 濃度・血漿 AVP 濃度の実測値
            </p>
            <p className="text-xs text-amber-600 dark:text-amber-400 mb-4">
              ※ AVP が 0.4 pg/mL 未満の場合は <span className="font-semibold">0.4</span> を入力
            </p>

            {/* header */}
            <div className="grid grid-cols-[64px_1fr_1fr] gap-2 mb-1">
              <div />
              <p className="text-xs text-center text-slate-400 dark:text-slate-500">Na<br/>(mEq/L)</p>
              <p className="text-xs text-center text-slate-400 dark:text-slate-500">AVP<br/>(pg/mL)</p>
            </div>

            <div className="flex flex-col gap-2">
              {TIME_LABELS.map((label, i) => (
                <div key={label} className="grid grid-cols-[64px_1fr_1fr] gap-2 items-center">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300 text-right pr-1">
                    {label}
                  </span>
                  <input
                    type="number"
                    value={naInputs[i]}
                    onChange={(e) => updateNa(i, e.target.value)}
                    step={0.1}
                    placeholder="139"
                    className={inputCls}
                  />
                  <div className="relative">
                    <input
                      type="number"
                      value={avpInputs[i]}
                      onChange={(e) => updateAvp(i, e.target.value)}
                      step={0.1}
                      min={0.4}
                      placeholder="0.8"
                      className={`${inputCls} ${rows[i].avpTooLow ? "border-amber-400 ring-1 ring-amber-400" : ""}`}
                    />
                    {rows[i].avpTooLow && (
                      <span className="absolute -bottom-4 right-0 text-[10px] text-amber-500">→ 0.4 を入力</span>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <button
              onClick={() => { setNaInputs(EXAMPLE_NA.map(String)); setAvpInputs(EXAMPLE_AVP.map(String)); }}
              className="mt-6 w-full py-1.5 rounded-lg text-xs text-slate-400 dark:text-slate-500 border border-slate-200 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
            >
              サンプルデータを入力
            </button>
            <button
              onClick={() => { setNaInputs(Array(5).fill("")); setAvpInputs(Array(5).fill("")); }}
              className="mt-2 w-full py-1.5 rounded-lg text-xs text-slate-400 dark:text-slate-500 border border-slate-200 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
            >
              クリア
            </button>
          </div>

          {/* 有効データ点数 */}
          {calc && (
            <div className="rounded-xl border border-slate-100 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 px-4 py-3">
              <p className="text-xs text-slate-400 dark:text-slate-500">
                有効データ点数: <span className="font-semibold text-slate-600 dark:text-slate-300">{calc.points.length}</span> 点
              </p>
            </div>
          )}
        </div>

        {/* ── 右: 結果 + グラフ ── */}
        <div className="flex flex-col gap-4">

          {/* 判定結果 */}
          {calc ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* 傾き */}
              <ResultCard
                label="回帰直線の傾き"
                value={calc.slope.toFixed(4)}
                unit=""
                threshold="≦ 0.1 で CDI 陽性"
                isCdi={slopeCDI!}
                sens="感度 100%"
                spec="特異度 77%"
              />
              {/* AVP@149 */}
              <ResultCard
                label={<>Na = 149 mEq/L 時の<br/>AVP 予測値</>}
                value={calc.avpAt149.toFixed(2)}
                unit="pg/mL"
                threshold="≦ 1.0 pg/mL で CDI 陽性"
                isCdi={avpAt149CDI!}
                sens="感度 99%"
                spec="特異度 95%"
              />
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-5 shadow-sm text-center text-sm text-slate-400 dark:text-slate-500">
              Na と AVP を 2 点以上入力すると判定を表示します
            </div>
          )}

          {/* グラフ */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-4 sm:p-5 shadow-sm">
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-3">
              血漿 AVP – 血清 Na 関係図
            </p>
            <div className="overflow-x-auto">
              <svg
                viewBox={`0 0 ${VB.w} ${VB.h}`}
                className="w-full"
                style={{ minWidth: 320 }}
                aria-label="AVP vs Na scatter plot"
              >
                {/* bands */}
                <path d={band(CONTROL_UPPER, CONTROL_LOWER)} fill="#3b82f6" fillOpacity={0.08} />
                <path d={band(CDI_UPPER, CDI_LOWER)} fill="#ef4444" fillOpacity={0.12} />

                {/* band outlines */}
                <path d={pts(CONTROL_UPPER)} fill="none" stroke="#3b82f6" strokeWidth={1} strokeOpacity={0.4} strokeDasharray="4 2" />
                <path d={pts(CDI_UPPER)} fill="none" stroke="#ef4444" strokeWidth={1.5} strokeOpacity={0.6} />

                {/* threshold: AVP=1.0 at Na=135–165 */}
                <line
                  x1={tx(134)} y1={ty(1.0)} x2={tx(166)} y2={ty(1.0)}
                  stroke="#ef4444" strokeWidth={1} strokeDasharray="5 3" strokeOpacity={0.7}
                />
                <text x={tx(134) + 3} y={ty(1.0) - 4} fontSize={9} fill="#ef4444" fillOpacity={0.8}>
                  AVP = 1.0 pg/mL
                </text>

                {/* threshold: Na=149 vertical */}
                <line
                  x1={tx(149)} y1={PAD.top} x2={tx(149)} y2={Y1}
                  stroke="#94a3b8" strokeWidth={1} strokeDasharray="4 3" strokeOpacity={0.5}
                />
                <text x={tx(149) + 2} y={PAD.top + 10} fontSize={9} fill="#94a3b8">
                  Na=149
                </text>

                {/* axes */}
                <line x1={X0} y1={PAD.top} x2={X0} y2={Y1} stroke="#cbd5e1" strokeWidth={1} />
                <line x1={X0} y1={Y1} x2={X0 + PW} y2={Y1} stroke="#cbd5e1" strokeWidth={1} />

                {/* Y ticks */}
                {yTicks.map((v) => (
                  <g key={v}>
                    <line x1={X0 - 4} y1={ty(v)} x2={X0} y2={ty(v)} stroke="#cbd5e1" strokeWidth={1} />
                    <text x={X0 - 6} y={ty(v) + 4} textAnchor="end" fontSize={10} fill="#94a3b8">{v}</text>
                    {v > 0 && (
                      <line x1={X0} y1={ty(v)} x2={X0 + PW} y2={ty(v)} stroke="#e2e8f0" strokeWidth={0.5} />
                    )}
                  </g>
                ))}
                {/* Y label */}
                <text
                  x={12}
                  y={PAD.top + PH / 2}
                  textAnchor="middle"
                  fontSize={10}
                  fill="#94a3b8"
                  transform={`rotate(-90, 12, ${PAD.top + PH / 2})`}
                >
                  血漿 AVP (pg/mL)
                </text>

                {/* X ticks */}
                {xTicks.map((v) => (
                  <g key={v}>
                    <line x1={tx(v)} y1={Y1} x2={tx(v)} y2={Y1 + 4} stroke="#cbd5e1" strokeWidth={1} />
                    <text x={tx(v)} y={Y1 + 14} textAnchor="middle" fontSize={10} fill="#94a3b8">{v}</text>
                  </g>
                ))}
                {/* X label */}
                <text x={X0 + PW / 2} y={VB.h - 4} textAnchor="middle" fontSize={10} fill="#94a3b8">
                  血清 Na (mEq/L)
                </text>

                {/* regression line */}
                {calc && (() => {
                  const x1 = Math.max(NA_MIN, Math.min(...calc.points.map((p) => p.na!)) - 2);
                  const x2 = Math.min(NA_MAX, Math.max(...calc.points.map((p) => p.na!)) + 2);
                  const y1 = calc.slope * x1 + calc.intercept;
                  const y2 = calc.slope * x2 + calc.intercept;
                  const clampedY1 = Math.max(-1, Math.min(AVP_MAX + 1, y1));
                  const clampedY2 = Math.max(-1, Math.min(AVP_MAX + 1, y2));
                  return (
                    <line
                      x1={tx(x1)} y1={ty(clampedY1)}
                      x2={tx(x2)} y2={ty(clampedY2)}
                      stroke="#6366f1" strokeWidth={2} strokeDasharray="6 3"
                    />
                  );
                })()}

                {/* predicted AVP@149 point */}
                {calc && calc.avpAt149 >= 0 && calc.avpAt149 <= AVP_MAX && (
                  <circle
                    cx={tx(149)} cy={ty(calc.avpAt149)}
                    r={5}
                    fill={avpAt149CDI ? "#ef4444" : "#3b82f6"}
                    stroke="white" strokeWidth={1.5}
                  />
                )}

                {/* data points */}
                {rows.map((r, i) =>
                  r.na !== null && r.avp !== null && r.avp >= 0 && r.avp <= AVP_MAX ? (
                    <g key={i}>
                      <circle
                        cx={tx(r.na)} cy={ty(r.avp)}
                        r={5}
                        fill="#6366f1" stroke="white" strokeWidth={1.5}
                      />
                      <text
                        x={tx(r.na) + 7} y={ty(r.avp) + 4}
                        fontSize={9} fill="#6366f1"
                      >
                        {TIME_LABELS[i].replace(" 分", "'")}
                      </text>
                    </g>
                  ) : null
                )}

                {/* legend */}
                <g transform={`translate(${X0 + 4}, ${PAD.top + 4})`}>
                  <rect width={8} height={8} fill="#3b82f6" fillOpacity={0.2} stroke="#3b82f6" strokeWidth={0.8} />
                  <text x={12} y={7.5} fontSize={9} fill="#64748b">正常対照域</text>
                  <rect y={12} width={8} height={8} fill="#ef4444" fillOpacity={0.2} stroke="#ef4444" strokeWidth={0.8} />
                  <text x={12} y={19.5} fontSize={9} fill="#64748b">CDI 域</text>
                  <line x1={0} y1={30} x2={8} y2={30} stroke="#6366f1" strokeWidth={2} strokeDasharray="4 2" />
                  <text x={12} y={33} fontSize={9} fill="#64748b">回帰直線</text>
                </g>
              </svg>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}

interface ResultCardProps {
  label: React.ReactNode;
  value: string;
  unit: string;
  threshold: string;
  isCdi: boolean;
  sens: string;
  spec: string;
}

function ResultCard({ label, value, unit, threshold, isCdi, sens, spec }: ResultCardProps) {
  return (
    <div className={`rounded-2xl border p-5 shadow-sm ${
      isCdi
        ? "border-red-300 dark:border-red-700 bg-red-50 dark:bg-red-950/40"
        : "border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/30"
    }`}>
      <p className="text-xs text-slate-500 dark:text-slate-400 mb-2 leading-snug">{label}</p>
      <div className="flex items-baseline gap-1.5 mb-2">
        <span className="text-2xl font-bold tabular-nums text-slate-800 dark:text-slate-100">{value}</span>
        {unit && <span className="text-xs text-slate-400">{unit}</span>}
      </div>
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
        isCdi
          ? "bg-red-100 dark:bg-red-900/60 text-red-700 dark:text-red-300"
          : "bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300"
      }`}>
        {isCdi ? "CDI 陽性の可能性" : "CDI 陰性の可能性"}
      </span>
      <p className="mt-2 text-[10px] text-slate-400 dark:text-slate-500">{threshold}</p>
      <p className="text-[10px] text-slate-400 dark:text-slate-500">{sens}・{spec}</p>
    </div>
  );
}

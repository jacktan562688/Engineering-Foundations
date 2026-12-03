# -*- coding: utf-8 -*-
"""
analyze.py —— T3 描述统计 + T5 科学计算（scipy 三项）
=======================================================
输入：data/weather_clean.csv
输出：data/stats.csv（分月）· data/stats_season.csv（分季）· data/stats_overall.csv（整体 + 拟合参数 + 补充核验值）
     终端打印的关键数字 = README / 文档 / 视频结论的数据来源

scipy 使用（≥2 项，本脚本含前两项）：
1. scipy.stats.pearsonr         —— 气温与"是否降水"的相关性（0/1 变量 → point-biserial 的等价做法）
2. scipy.optimize.curve_fit     —— 日均温的年周期正弦拟合 + 线性趋势
（第 3 项 scipy.signal.savgol_filter 在 plot.py 中用于平滑曲线）

运行：python code/analyze.py（项目根目录下执行）
"""
from pathlib import Path

import numpy as np
import pandas as pd
from scipy.optimize import curve_fit
from scipy.stats import pearsonr

ROOT = Path(__file__).resolve().parents[1]
CLEAN = ROOT / "data" / "weather_clean.csv"


def load_clean():
    df = pd.read_csv(CLEAN, encoding="utf-8-sig", parse_dates=["date"])
    return df.set_index("date").sort_index()


def overall_stats(df):
    s = {}
    s["记录天数"] = len(df)
    s["区间"] = f"{df.index.min():%Y-%m-%d} ~ {df.index.max():%Y-%m-%d}"
    for col, name in [("high", "最高气温"), ("low", "最低气温"), ("mean_temp", "日均温")]:
        s[f"{name}·全年均值(℃)"] = round(df[col].mean(), 1)
        s[f"{name}·中位数(℃)"] = round(df[col].median(), 1)
        s[f"{name}·标准差(℃)"] = round(df[col].std(), 2)
        s[f"{name}·最低(℃)"] = round(df[col].min(), 1)
        s[f"{name}·最高(℃)"] = round(df[col].max(), 1)
    s["≥35℃ 高温日数"] = int((df["high"] >= 35).sum())
    s["≥37℃ 酷热日数"] = int((df["high"] >= 37).sum())
    s["降水日数（等级≥1）"] = int((df["rain_level"] > 0).sum())
    s["暴雨日数（等级=4）"] = int((df["rain_level"] == 4).sum())
    return s


def monthly_stats(df):
    m = df.resample("ME").agg(
        均高温=("high", "mean"),
        均低温=("low", "mean"),
        月均温=("mean_temp", "mean"),
        日均温标准差=("mean_temp", "std"),
        日均温中位数=("mean_temp", "median"),
        日高温中位数=("high", "median"),
        月内最高=("high", "max"),
        月内最低=("low", "min"),
        降水日数=("rain_level", lambda s: int((s > 0).sum())),
        暴雨日数=("rain_level", lambda s: int((s >= 4).sum())),
        高温日数=("high", lambda s: int((s >= 35).sum())),
    )
    m.index = m.index.strftime("%Y-%m")
    m.index.name = "月份"
    return m.round(2)


def season_stats(df):
    key = df.index.year.astype(str) + "Q" + df.index.quarter.astype(str)
    s = df.groupby(key).agg(
        天数=("mean_temp", "size"),
        日均温=("mean_temp", "mean"),
        均高温=("high", "mean"),
        均低温=("low", "mean"),
        日均温中位数=("mean_temp", "median"),
        降水日数=("rain_level", lambda x: int((x > 0).sum())),
        高温日数=("high", lambda x: int((x >= 35).sum())),
    )
    s.index.name = "季度"
    return s.round(2)


def temp_rain_corr(df):
    """气温 vs 是否降水（0/1）的 Pearson 相关（等价于 point-biserial 相关）。"""
    flag = (df["rain_level"] > 0).astype(int)
    r, p = pearsonr(df["high"], flag)
    return r, p


def fit_season_curve(df):
    """日均温的年周期正弦拟合：y = a·sin(2π(x-φ)/365.25) + c；返回参数与关键日期。"""
    t = np.arange(len(df), dtype=float)
    y = df["mean_temp"].to_numpy(dtype=float)

    def annual(x, a, phi, c):
        return a * np.sin(2 * np.pi * (x - phi) / 365.25) + c

    popt, _ = curve_fit(annual, t, y, p0=[9.0, 100.0, 18.0], maxfev=20000)
    a, phi, c = popt
    grid = np.arange(0, len(df))
    vals = annual(grid, *popt)
    warm_date = df.index[int(grid[np.argmax(vals)])]
    cool_date = df.index[int(grid[np.argmin(vals)])]
    rmse = float(np.sqrt(np.mean((annual(t, *popt) - y) ** 2)))
    # 线性趋势必须先"去季节化"：直接对原始日均温做线性拟合，斜率会被季节峰谷污染
    # （本数据直接拟合会得到约 +20 ℃/年 的荒谬值）。正确做法：减去正弦周期后再拟合残差。
    resid = y - annual(t, *popt)
    slope = float(np.polyfit(t, resid, 1)[0] * 365.25)
    ss_res = float(np.sum((y - annual(t, *popt)) ** 2))
    ss_tot = float(np.sum((y - y.mean()) ** 2))
    r2 = 1.0 - ss_res / ss_tot
    return dict(振幅=round(a, 2), 相位=round(phi, 1), 基线=round(c, 2),
                RMSE=round(rmse, 2), R2=round(r2, 3),
                拟合最暖日=f"{warm_date:%m-%d}", 拟合最冷日=f"{cool_date:%m-%d}",
                去季节化线性趋势=f"{slope:+.2f} ℃/年（仅一年数据，仅作参考）")


def longest_dry_run(df):
    """最长连续无降水区间（rain_level == 0 视为无降水）。"""
    best_len, best_start, best_end = 0, None, None
    cur_len, cur_start = 0, None
    for d, lv in df["rain_level"].items():
        if lv == 0:
            if cur_len == 0:
                cur_start = d
            cur_len += 1
            if cur_len > best_len:
                best_len, best_start, best_end = cur_len, cur_start, d
        else:
            cur_len = 0
    return best_len, best_start, best_end


def supplementary_stats(df):
    """报告表 4-1 / 结论引用、但常规汇总未覆盖的补充数值（全部由本数据集直接计算）。"""
    rain = df["rain_level"] > 0
    n = len(df)
    m = monthly_stats(df)
    hot78 = int(m["高温日数"].get("2026-07", 0) + m["高温日数"].get("2026-08", 0))
    dry_len, dry_start, dry_end = longest_dry_run(df)
    hot_max, low_min = df["high"].max(), df["low"].min()
    hot_days = df[df["high"] == hot_max]
    cool_days = df[df["low"] == low_min]
    hottest = m["月均温"].idxmax()
    coldest = m["月均温"].idxmin()
    return {
        "降水日占比": f"{int(rain.sum())}/{n} = {rain.sum() / n:.1%}",
        "最长连续无降水": f"{dry_len} 天（{dry_start:%Y-%m-%d} ~ {dry_end:%Y-%m-%d}）",
        "降水日均高温(℃)": round(df.loc[rain, "high"].mean(), 2),
        "非降水日均高温(℃)": round(df.loc[~rain, "high"].mean(), 2),
        "降水日-非降水日均高温差(℃)": round(df.loc[~rain, "high"].mean() - df.loc[rain, "high"].mean(), 2),
        "7+8 月高温日合计": hot78,
        f"最高温 {hot_max}℃ 出现天数": f"{len(hot_days)} 天（最早 {hot_days.index.min():%Y-%m-%d}）",
        f"最低温 {low_min}℃ 出现天数": f"{len(cool_days)} 天（最早 {cool_days.index.min():%Y-%m-%d}）",
        "最热月月均温(2 位小数)": f"{hottest}：{m.loc[hottest, '月均温']:.2f} ℃",
        "最冷月月均温(2 位小数)": f"{coldest}：{m.loc[coldest, '月均温']:.2f} ℃",
    }


def main():
    df = load_clean()
    print(f"[analyze.py] 数据：{len(df)} 天（{df.index.min():%Y-%m-%d} ~ {df.index.max():%Y-%m-%d}）")

    print("\n===== T3-1 整体统计 =====")
    ov = overall_stats(df)
    for k, v in ov.items():
        print(f"  {k}: {v}")

    print("\n===== T3-2 分月统计（保存 stats.csv）=====")
    ms = monthly_stats(df)
    print(ms.to_string())
    hottest = ms["月均温"].idxmax()
    coldest = ms["月均温"].idxmin()
    print(f"  → 最热月：{hottest}（月均温 {ms.loc[hottest, '月均温']}℃）｜最冷月：{coldest}（月均温 {ms.loc[coldest, '月均温']}℃）")
    print(f"  → 降水最多月：{ms['降水日数'].idxmax()}（{int(ms['降水日数'].max())} 天）"
          f"｜高温日全部集中在：{sorted(ms[ms['高温日数'] > 0].index.tolist())}")

    print("\n===== T3-3 分季统计（保存 stats_season.csv）=====")
    ss = season_stats(df)
    print(ss.to_string())

    print("\n===== T5-1 scipy.stats.pearsonr：气温 × 是否降水 =====")
    r, p = temp_rain_corr(df)
    print(f"  pearsonr(最高气温, 是否降水) → r = {r:.3f}, p = {p:.4f}")
    print("  （降水为 0/1 变量，此处等价于 point-biserial 相关）")

    print("\n===== T5-2 scipy.optimize.curve_fit：年周期正弦拟合 =====")
    fit = fit_season_curve(df)
    for k, v in fit.items():
        print(f"  {k}: {v}")

    print("\n===== T3-4 报告表 4-1 / 结论支撑数值（逐格可对照）=====")
    supp = supplementary_stats(df)
    for k, v in supp.items():
        print(f"  {k}: {v}")

    # 落盘
    ms.to_csv(ROOT / "data" / "stats.csv", encoding="utf-8-sig")
    ss.to_csv(ROOT / "data" / "stats_season.csv", encoding="utf-8-sig")
    merged = {**ov, **supp}
    pd.DataFrame({"指标": list(merged.keys()), "数值": [str(v) for v in merged.values()]}).to_csv(
        ROOT / "data" / "stats_overall.csv", index=False, encoding="utf-8-sig")
    print("\n- 已保存：stats.csv / stats_season.csv / stats_overall.csv")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

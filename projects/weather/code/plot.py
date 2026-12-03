# -*- coding: utf-8 -*-
"""
plot.py —— T4 可视化（≥3 类图 + 一张多子图总览）
==================================================
输入：data/weather_clean.csv
输出：figs/ 下 6 张 png：
  fig1_timeseries.png        时序折线（日均温 + 7 日滑动平均 + savgol 平滑 + 高温日标记）
  fig2_monthly_mean_bar.png  月均温柱状图（带数值标注）
  fig3_box_by_month.png      各月气温箱线图
  fig4_rain_by_month.png     各月降水日数（按等级堆叠）
  fig5_temp_hist.png         日均温分布直方图
  fig6_overview_2x2.png      2×2 多子图总览（必做）

scipy 使用（第 3 项）：scipy.signal.savgol_filter 平滑日均温曲线

运行：python code/plot.py（项目根目录下执行；30 秒内应生成 6 张图且无中文乱码）
"""
from pathlib import Path

import matplotlib

matplotlib.use("Agg")  # 直接出图存盘，不弹窗（视频演示也可直接运行）
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from matplotlib import font_manager
from scipy.signal import savgol_filter

ROOT = Path(__file__).resolve().parents[1]
FIGS = ROOT / "figs"
CLEAN = ROOT / "data" / "weather_clean.csv"


def setup_cn_font():
    """Windows 中文字体：按可用性自动挑选，避免方框乱码。"""
    available = {f.name for f in font_manager.fontManager.ttflist}
    prefer = ["Microsoft YaHei", "SimHei", "SimSun", "Arial Unicode MS"]
    chosen = [name for name in prefer if name in available]
    plt.rcParams["font.sans-serif"] = chosen + ["DejaVu Sans"]
    plt.rcParams["axes.unicode_minus"] = False
    if chosen:
        print(f"- 中文字体：{chosen[0]}（备选 {chosen[1:]}）")
    else:
        print("!! 未找到中文字体，图形可能乱码 —— 请安装中文字体后重试")


def load_clean():
    return (
        pd.read_csv(CLEAN, encoding="utf-8-sig", parse_dates=["date"])
        .set_index("date")
        .sort_index()
    )


def monthly_mean(df):
    m = df.resample("ME").agg(月均温=("mean_temp", "mean")).round(2)
    m.index = m.index.strftime("%Y-%m")
    return m


def _month_labels(index_like):
    return [f"{m[-2:]}月" for m in index_like]


def plot_timeseries(ax, df):
    ax.plot(df.index, df["mean_temp"], lw=0.9, color="#8ecae6", alpha=0.75, label="日均温")
    ax.plot(df.index, df["mean_temp"].rolling(7, center=True).mean(), lw=1.8,
            color="#f0b429", label="7 日滑动平均")
    ax.plot(df.index, savgol_filter(df["mean_temp"].to_numpy(), 15, 2), lw=1.6,
            color="#e63946", alpha=0.85, label="savgol 平滑（scipy）")
    hot = df[df["high"] >= 35]
    ax.scatter(hot.index, hot["mean_temp"], s=14, color="#9d0208", zorder=5, label="高温日（≥35℃）")
    ax.set_title("重庆日均温时序（2025-10 ~ 2026-09）")
    ax.set_ylabel("气温（℃）")
    ax.legend(loc="upper right", fontsize=8)
    ax.grid(alpha=0.25)


def plot_monthly_bar(ax, monthly):
    x = np.arange(len(monthly))
    bars = ax.bar(x, monthly["月均温"], color="#f4a261", edgecolor="#e76f51")
    ax.bar_label(bars, fmt="%.1f", fontsize=8, padding=2)
    ax.set_xticks(x)
    ax.set_xticklabels(_month_labels(monthly.index), fontsize=8)
    ax.set_title("各月平均气温")
    ax.set_ylabel("气温（℃）")
    ax.grid(axis="y", alpha=0.25)


def plot_box(ax, df):
    months = sorted(df.index.month.unique())
    data = [df.loc[df.index.month == m, "mean_temp"].to_numpy() for m in months]
    labels = [f"{m}月" for m in months]
    try:
        ax.boxplot(data, tick_labels=labels, showmeans=True)
    except TypeError:  # 兼容旧版 matplotlib
        ax.boxplot(data, labels=labels, showmeans=True)
    ax.set_title("各月气温分布（箱线图）")
    ax.set_ylabel("气温（℃）")
    ax.tick_params(axis="x", labelsize=8)
    ax.grid(axis="y", alpha=0.25)


def plot_rain(ax, df, monthly):
    ax_idx = monthly.index
    piv = (
        df.assign(ym=df.index.strftime("%Y-%m"))
        .groupby(["ym", "rain_level"]).size().unstack(fill_value=0)
        .reindex(ax_idx, fill_value=0)
    )
    names = {1: "小雨/阵雨", 2: "中雨/雷阵雨", 3: "大雨", 4: "暴雨", 5: "雪"}
    colors = {1: "#a8dadc", 2: "#457b9d", 3: "#1d3557", 4: "#e63946", 5: "#bdb2ff"}
    bottom = np.zeros(len(ax_idx))
    for lv in [1, 2, 3, 4, 5]:
        if lv in piv.columns and piv[lv].sum() > 0:
            ax.bar(np.arange(len(ax_idx)), piv[lv], bottom=bottom,
                   label=f"{lv}级·{names[lv]}", color=colors[lv])
            bottom += piv[lv].to_numpy()
    ax.set_xticks(np.arange(len(ax_idx)))
    ax.set_xticklabels(_month_labels(ax_idx), fontsize=8)
    ax.set_title("各月降水日数（按降水等级堆叠）")
    ax.set_ylabel("天数")
    ax.legend(fontsize=8)
    ax.grid(axis="y", alpha=0.25)


def plot_hist(ax, df):
    mean_v = df["mean_temp"].mean()
    median_v = df["mean_temp"].median()
    ax.hist(df["mean_temp"], bins=24, color="#90be6d", edgecolor="white")
    ax.axvline(mean_v, color="#f94144", ls="--", lw=1.5, label=f"均值 {mean_v:.1f}℃")
    ax.axvline(median_v, color="#577590", ls=":", lw=1.5, label=f"中位数 {median_v:.1f}℃")
    ax.set_title("日均温分布（直方图）")
    ax.set_xlabel("日均温（℃）")
    ax.set_ylabel("天数")
    ax.legend(fontsize=8)
    ax.grid(axis="y", alpha=0.25)


def main():
    print("[plot.py] 开始出图……")
    setup_cn_font()
    FIGS.mkdir(exist_ok=True)
    df = load_clean()
    monthly = monthly_mean(df)

    saved = []

    def save(fig, name):
        path = FIGS / name
        fig.savefig(path, dpi=150, bbox_inches="tight")
        plt.close(fig)
        saved.append(name)
        print(f"  - 已生成 {name}")

    fig, ax = plt.subplots(figsize=(12, 4.5))
    plot_timeseries(ax, df)
    fig.tight_layout()
    save(fig, "fig1_timeseries.png")

    fig, ax = plt.subplots(figsize=(10, 4))
    plot_monthly_bar(ax, monthly)
    fig.tight_layout()
    save(fig, "fig2_monthly_mean_bar.png")

    fig, ax = plt.subplots(figsize=(10, 4))
    plot_box(ax, df)
    fig.tight_layout()
    save(fig, "fig3_box_by_month.png")

    fig, ax = plt.subplots(figsize=(10, 4))
    plot_rain(ax, df, monthly)
    fig.tight_layout()
    save(fig, "fig4_rain_by_month.png")

    fig, ax = plt.subplots(figsize=(10, 4))
    plot_hist(ax, df)
    fig.tight_layout()
    save(fig, "fig5_temp_hist.png")

    # 多子图总览（必做）
    fig, axes = plt.subplots(2, 2, figsize=(14, 9))
    plot_timeseries(axes[0, 0], df)
    plot_monthly_bar(axes[0, 1], monthly)
    plot_box(axes[1, 0], df)
    plot_rain(axes[1, 1], df, monthly)
    fig.suptitle("重庆近一年天气数据总览（2025-10 ~ 2026-09）", fontsize=14)
    fig.tight_layout(rect=[0, 0, 1, 0.97])
    save(fig, "fig6_overview_2x2.png")

    print(f"- 共 {len(saved)} 张图 -> {FIGS}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

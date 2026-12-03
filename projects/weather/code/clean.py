# -*- coding: utf-8 -*-
"""
clean.py —— T2 数据清洗（重庆天气 · 2025-10 ~ 2026-09）
========================================================
输入：data/weather_raw.csv（fetch_data.py 产出的原始数据）
输出：data/weather_clean.csv（干净、可直接统计分析的 DataFrame）

输出字段：
- date          日期（datetime，唯一且连续）
- high / low    最高 / 最低气温（int，℃）
- mean_temp     日均温 = (high + low) / 2（全项目统一口径）
- weather_day / weather_night   白天 / 夜间天气状况（原始文本）
- rain_level    降水等级 0–5（由天气状况文本编码；本站无降水量 mm 字段的替代口径）
- wind_day      白天风力风向（原始文本，如"东北风 1-3级"）
- wind_level    风力等级（白天/夜间取较高者；"1-3级" → 3）

降水等级映射（须在文档中如实说明其为"文本推断的等级"）：
  0 无降水（晴 / 多云 / 阴 / 雾…）· 1 小雨 · 2 中雨 / 阵雨 / 雷阵雨 · 3 大雨 · 4 暴雨 · 5 雪 / 雨夹雪

运行：python code/clean.py（项目根目录下执行）
"""
import re
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "data" / "weather_raw.csv"
OUT = ROOT / "data" / "weather_clean.csv"

# 顺序即优先级：从强到弱匹配（"大暴雨"必须先于"暴雨"之前的其他规则命中）
RAIN_RULES = [
    (4, ("大暴雨", "特大暴雨", "暴雨")),
    (3, ("大雨",)),
    (2, ("中雨", "雷阵雨", "阵雨")),
    (1, ("小雨",)),
    (5, ("雪",)),
]
DRY_WORDS = ("晴", "多云", "阴", "雾", "霾", "浮尘", "扬沙", "沙尘")


def classify_rain(weather):
    """单个天气文本 → 降水等级；无法识别的文本返回 None（供词汇审计）。"""
    if not isinstance(weather, str) or not weather.strip():
        return 0
    w = weather.strip()
    for level, keywords in RAIN_RULES:
        if any(k in w for k in keywords):
            return level
    if any(k in w for k in DRY_WORDS):
        return 0
    return None


def load_raw():
    df = pd.read_csv(RAW, encoding="utf-8-sig", dtype={"日期": str})
    print(f"- 读取原始数据：{len(df)} 行 × {df.shape[1]} 列")
    return df


def parse_date(df):
    df = df.copy()
    df["date"] = pd.to_datetime(df["日期"], format="%Y年%m月%d日", errors="coerce")
    bad = df["date"].isna().sum()
    if bad:
        print("!! 日期解析失败行：")
        print(df.loc[df["date"].isna(), ["日期"]].to_string(index=False))
        raise ValueError(f"{bad} 行日期解析失败")
    # 校验：日期与「月份」列一致
    ym = df["date"].dt.strftime("%Y%m").astype(int)
    mismatch = int((ym != df["月份"]).sum())
    print(f"- 日期解析：{bad} 行失败；与月份列不一致 {mismatch} 行（应为 0）")
    return df


def split_temps(df):
    t = df["气温"].str.extract(r"(-?\d+)\s*℃\s*/\s*(-?\d+)\s*℃")
    na = t[0].isna() | t[1].isna()
    if na.any():
        print("!! 气温解析失败行：")
        print(df.loc[na, ["日期", "气温"]].to_string(index=False))
        raise ValueError("气温解析失败")
    df["high"] = t[0].astype(int)
    df["low"] = t[1].astype(int)
    df["mean_temp"] = (df["high"] + df["low"]) / 2
    print(f"- 气温拆分：high {df['high'].min()}~{df['high'].max()}℃ ｜ low {df['low'].min()}~{df['low'].max()}℃")
    return df


def encode_rain(df):
    parts = df["天气状况"].str.split("/", n=1, expand=True)
    df["weather_day"] = parts[0].str.strip()
    df["weather_night"] = parts[1].fillna(parts[0]).str.strip()

    lv_day = df["weather_day"].map(classify_rain)
    lv_night = df["weather_night"].map(classify_rain)
    unknown = sorted(set(df.loc[lv_day.isna() | lv_night.isna(), "天气状况"]))
    if unknown:
        print("!! 未识别的天气文本（请补充映射规则）：", unknown)
    # 全天取白天/夜间较强的一档
    df["rain_level"] = (
        pd.concat([lv_day.fillna(0), lv_night.fillna(0)], axis=1).max(axis=1).astype(int)
    )
    # 词汇审计（写进笔记，供文档说明编码依据）
    audit = (
        df.groupby("weather_day").size().reset_index(name="天数")
        .assign(等级=lambda x: x["weather_day"].map(classify_rain))
        .sort_values("天数", ascending=False)
    )
    print("- 天气词汇 → 降水等级对照（白天；完整表见运行日志）：")
    print(audit.to_string(index=False))
    print(f"- 降水日数（等级≥1）：{int((df['rain_level'] > 0).sum())} 天"
          f"｜暴雨（等级=4）：{int((df['rain_level'] == 4).sum())} 天")
    return df


def parse_wind(df):
    """风力文字 → 数值等级（白天/夜间取较高的最大级；"1-3级" → 3 级）。"""
    def level(s):
        if not isinstance(s, str):
            return float("nan")
        m = re.search(r"(\d+)\s*-\s*(\d+)\s*级", s)
        if m:
            return int(m.group(2))
        m2 = re.search(r"(\d+)\s*级", s)
        return int(m2.group(1)) if m2 else float("nan")

    parts = df["风力风向"].str.split("/", n=1, expand=True)
    df["wind_day"] = parts[0].str.strip()
    lv = pd.concat([parts[0].map(level), parts[1].fillna(parts[0]).map(level)], axis=1).max(axis=1)
    df["wind_level"] = lv.astype("Int64")
    print(f"- 风力解析：wind_level {df['wind_level'].min()}~{df['wind_level'].max()} 级"
          f"｜缺失 {int(df['wind_level'].isna().sum())} 行")
    return df


def check_quality(df):
    df = df.sort_values("date").reset_index(drop=True)
    dup = int(df["date"].duplicated().sum())
    full = pd.date_range(df["date"].min(), df["date"].max(), freq="D")
    missing = full.difference(pd.DatetimeIndex(df["date"]))
    na = int(df[["high", "low", "mean_temp", "rain_level"]].isna().sum().sum())
    print(f"- 质量核查：{len(df)} 行（应为 365）｜重复日期 {dup}｜日期缺口 {len(missing)}｜数值缺失 {na}")
    if len(missing):
        print("  缺口日期：", [d.strftime("%Y-%m-%d") for d in missing])
    cnt = df.groupby(df["date"].dt.strftime("%Y-%m")).size()
    print("- 分月行数：", " ".join(f"{k}:{v}" for k, v in cnt.items()))
    return df


def save_clean(df, path):
    cols = ["date", "high", "low", "mean_temp", "weather_day", "weather_night",
            "rain_level", "wind_day", "wind_level"]
    out = df[cols]
    out.to_csv(path, index=False, encoding="utf-8-sig")
    return out


def main():
    print("[clean.py] 开始清洗……")
    df = load_raw()
    df = parse_date(df)
    df = split_temps(df)
    df = encode_rain(df)
    df = parse_wind(df)
    df = check_quality(df)
    out = save_clean(df, OUT)
    print(f"- 已保存：{OUT}（{len(out)} 行 × {out.shape[1]} 列）")
    print("------ 抽查 head ------")
    print(out.head(3).to_string(index=False))
    print("------ 抽查 tail ------")
    print(out.tail(2).to_string(index=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

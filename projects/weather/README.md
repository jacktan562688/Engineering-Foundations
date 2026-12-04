<p>
  <a href="../../README.md">← 返回作品集首页</a>
  &nbsp;·&nbsp;
  <a href="https://jacktan562688.github.io/Engineering-Foundations/#weather">在线交互 6 图画廊 ↗</a>
</p>

# 重庆一年的气温与降水日（2025-10 ~ 2026-09）

<p>
  <img src="https://img.shields.io/badge/Python_3-e6f1fc?style=flat-square&logo=python&logoColor=0055a4" alt="Python 3">
  <img src="https://img.shields.io/badge/Records-365_Days-0055a4?style=flat-square&labelColor=e6f1fc" alt="365 Days">
  <img src="https://img.shields.io/badge/Hot_Days_(%E2%89%A535%C2%B0C)-52_Days-d97706?style=flat-square&labelColor=e6f1fc" alt="52 Hot Days">
  <img src="https://img.shields.io/badge/Rain_Days-171_Days_(46.8%25)-2b7bc8?style=flat-square&labelColor=e6f1fc" alt="171 Rain Days">
</p>

从 2025 年 10 月 1 日至 2026 年 9 月 30 日，整理并清洗重庆 365 条逐日气象记录：全年最高气温达到或超过 35 °C 共 **52 天**，365 天日最高/最低温平均值为 **20.6 °C**，天气描述含降水的天数共 **171 天（46.8%）**。

## 📈 核心统计摘要

| 统计项 | 数值 | 口径说明 |
| --- | --- | --- |
| 覆盖周期 | `2025-10-01` ~ `2026-09-30` | 连续 365 条逐日观测，源自天气后报 12 个月表 |
| 年均日极值温度 | **20.6 °C** | 由每日最高温与最低温取均值计算，不同于逐小时观测均温 |
| 最冷月 / 最热月均值 | **8.9 °C**（1 月）/ **33.0 °C**（7 月） | 按月度分组统计 |
| 高温日（≥35 °C） | **52 天** | 集中分布在 7 月与 8 月 |
| 降水日 | **171 天（46.8%）** | 依据天气文字描述分级编码（小雨至暴雨），不含实际降水量 |

## 🔄 数据清洗与分析管线

```mermaid
%%{init: {'theme': 'neutral'}}%%
flowchart LR
  A["data/weather_raw.csv<br/>12 个月原始表 (365 条)"] --> B["code/clean.py<br/>日期标准化 · 温度数值化 · 降水编码"]
  B --> C["data/weather_clean.csv"]
  C --> D["code/analyze.py<br/>月度 / 季节 / 年度汇总"]
  D --> E["stats.csv / stats_season.csv<br/>stats_overall.csv"]
  C --> F["code/plot.py<br/>批量绘制 6 张分析图"]
  E --> F
```

## 🖼️ 六张分析图总览

<table>
  <tr>
    <td width="50%" align="center">
      <img src="figs/fig1_timeseries.png" alt="重庆逐日气温、滑动平均与高温日" width="100%">
      <sub><strong>Fig 1 ·</strong> 逐日最高/最低温、滑动平均与高温日标记</sub>
    </td>
    <td width="50%" align="center">
      <img src="figs/fig2_monthly_mean_bar.png" alt="各月平均气温柱状图" width="100%">
      <sub><strong>Fig 2 ·</strong> 各月平均气温柱状图</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="figs/fig3_box_by_month.png" alt="各月气温分布箱线图" width="100%">
      <sub><strong>Fig 3 ·</strong> 各月气温分布箱线图</sub>
    </td>
    <td width="50%" align="center">
      <img src="figs/fig4_rain_by_month.png" alt="各月降水日数堆叠图" width="100%">
      <sub><strong>Fig 4 ·</strong> 各月降水等级堆叠图</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="figs/fig5_temp_hist.png" alt="全年气温频数分布直方图" width="100%">
      <sub><strong>Fig 5 ·</strong> 全年日均温分布直方图</sub>
    </td>
    <td width="50%" align="center">
      <img src="figs/fig6_overview_2x2.png" alt="重庆近一年天气数据总览四联图" width="100%">
      <sub><strong>Fig 6 ·</strong> 四联综合总览图</sub>
    </td>
  </tr>
</table>

## 🧪 离线复现

在本目录运行以下命令（首次安装依赖需要网络，后续均基于随仓库保存的 CSV 离线复跑；中文字体将影响图中中文渲染效果）：

```sh
python -m pip install -r requirements.txt
python run_all.py
```

**数据与产出索引**：[逐日输入](data/weather_raw.csv) · [清洗结果](data/weather_clean.csv) · [月统计](data/stats.csv) · [季节统计](data/stats_season.csv) · [年度统计](data/stats_overall.csv) · [六图目录](figs/)

> [!NOTE]
> 数据于 2026-10-16 整理自[天气后报 · 重庆历史天气](https://www.tianqihoubao.com/lishi/chongqing.html)。降水等级由天气文字描述编码得到，无法换算为毫米级降水量；单年样本不足以估计长期气候趋势。2026-12-02 离线重跑后，四份输出 CSV 与课程提交版一致。

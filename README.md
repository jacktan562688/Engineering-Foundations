<div align="center">

<a href="https://jacktan562688.github.io/Engineering-Foundations/">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/readme-hero-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="docs/assets/readme-hero-light.svg">
    <img alt="重庆大学 · 工程基础课程作品集" src="docs/assets/readme-hero-light.svg" width="100%">
  </picture>
</a>

<br>

<a href="https://jacktan562688.github.io/Engineering-Foundations/">
  <img src="https://readme-typing-svg.demolab.com/?font=JetBrains+Mono&weight=500&size=15&duration=3200&pause=1400&color=0055A4&center=true&vCenter=true&width=680&height=36&lines=Five-Bar+Plotclock+%C2%B7+3D+Kinematics+%C2%B7+301+Verified+Poses;ESP32+MicroPython+LED+%C2%B7+30+ms+Debounce+%C2%B7+2.0s+%E2%86%94+0.5s;Chongqing+Weather+ETL+%C2%B7+365+Days+%C2%B7+52+Hot+Days+%C2%B7+6+Charts" alt="动态工程摘要" />
</a>

<p>
  <a href="https://github.com/jacktan562688/Engineering-Foundations/actions/workflows/verify.yml">
    <img src="https://img.shields.io/github/actions/workflow/status/jacktan562688/Engineering-Foundations/verify.yml?branch=main&style=for-the-badge&logo=githubactions&logoColor=ffffff&label=CI%20Verify&color=0055a4" alt="CI Verify">
  </a>
  <a href="https://jacktan562688.github.io/Engineering-Foundations/">
    <img src="https://img.shields.io/website?url=https%3A%2F%2Fjacktan562688.github.io%2FEngineering-Foundations%2F&up_message=LIVE&down_message=CHECK&style=for-the-badge&logo=githubpages&logoColor=ffffff&label=3D%20Portfolio&color=2b7bc8" alt="3D Portfolio">
  </a>
  <a href="https://github.com/jacktan562688/Engineering-Foundations/commits/main">
    <img src="https://img.shields.io/github/last-commit/jacktan562688/Engineering-Foundations?style=for-the-badge&logo=git&logoColor=0055a4&label=Updated&labelColor=e5f1fc&color=4c97df" alt="Last Commit">
  </a>
  <img src="https://img.shields.io/github/repo-size/jacktan562688/Engineering-Foundations?style=for-the-badge&label=Repo%20Size&labelColor=e5f1fc&color=6cb0ec" alt="Repo Size">
</p>

<p>
  <img src="https://img.shields.io/badge/ESP32-e6f1fc?style=flat-square&logo=espressif&logoColor=0055a4" alt="ESP32">
  <img src="https://img.shields.io/badge/MicroPython-e6f1fc?style=flat-square&logo=micropython&logoColor=0055a4" alt="MicroPython">
  <img src="https://img.shields.io/badge/Python_3-e6f1fc?style=flat-square&logo=python&logoColor=0055a4" alt="Python 3">
  <img src="https://img.shields.io/badge/Three.js-e6f1fc?style=flat-square&logo=threedotjs&logoColor=0055a4" alt="Three.js">
  <img src="https://img.shields.io/badge/Pandas_%26_Matplotlib-e6f1fc?style=flat-square&logo=pandas&logoColor=0055a4" alt="Pandas and Matplotlib">
</p>

<p>
  <a href="https://jacktan562688.github.io/Engineering-Foundations/"><strong>在线交互作品集 ↗</strong></a>
  &nbsp;·&nbsp;
  <a href="https://jacktan562688.github.io/Engineering-Foundations/plotclock-studio/"><strong>写字钟网页控制台 ↗</strong></a>
  &nbsp;·&nbsp;
  <a href="#-三大实践项目">三大实践项目</a>
  &nbsp;·&nbsp;
  <a href="#-工程全景与数据流">工程全景</a>
  &nbsp;·&nbsp;
  <a href="#-图表与硬件速查">图表与实拍</a>
  &nbsp;·&nbsp;
  <a href="#-在本地复验">本地复验</a>
</p>

</div>

<p align="center">
  <img src="docs/assets/section-divider.svg" alt="" width="100%">
</p>

重庆大学《工程基础》课程的三个完整实践项目，覆盖**平面五连杆运动控制**、**ESP32 嵌入式按键调速**与**重庆逐日气象清洗分析**。仓库同时保留可运行的源码、原始/输出数据、实物记录与离线可用的三维展示页，方便直接核对与复现。

> [!TIP]
> **直接体验交互展示**：打开 [在线作品集](https://jacktan562688.github.io/Engineering-Foundations/)（或克隆后直接双击本地 [`docs/index.html`](docs/index.html)），即可拖动旋转写字小贱钟 3D 模型、操作 ESP32 按键调速 LED 实时仿真面板，并切换浏览重庆全年 6 张气象分析图。

---

## 🧭 三大实践项目

<table>
  <tr>
    <td width="33.3%" valign="top">
      <a href="https://jacktan562688.github.io/Engineering-Foundations/#mechanism">
        <img src="docs/plotclock-preview.jpg" alt="写字小贱钟三维五连杆模型预览" width="100%">
      </a>
      <h3 align="center">写字小贱钟</h3>
      <p>两只 SG90 驱动平面五连杆定位笔尖，第三只舵机负责抬落笔。样机保留 Z 字与笑脸书写实拍，网页三维模型同步复现 <strong>301 个</strong>固件运动学姿态。</p>
      <ul>
        <li>轴距 <code>26 mm</code> · 主动臂 <code>35 mm</code></li>
        <li>配套 7 工作区 Web Serial 控制台 + 标定页</li>
        <li>离线测试 <strong>8 Python + 2 Web 通过</strong></li>
      </ul>
      <p align="center">
        <a href="https://jacktan562688.github.io/Engineering-Foundations/#mechanism"><code>3D 模型 ↗</code></a>
        &nbsp;
        <a href="https://jacktan562688.github.io/Engineering-Foundations/plotclock-studio/"><code>网页控制台 ↗</code></a>
        &nbsp;
        <a href="projects/plotclock/WEB_CONTROL.md"><code>控制说明 →</code></a>
      </p>
    </td>
    <td width="33.3%" valign="top">
      <a href="https://jacktan562688.github.io/Engineering-Foundations/#led">
        <img src="docs/led.jpg" alt="ESP32 与面包板按键调速 LED 实拍" width="100%">
      </a>
      <h3 align="center">按键调速 LED</h3>
      <p>ESP32 运行 MicroPython，每 <strong>5 ms</strong> 轮询按键输入，连续稳定 <strong>30 ms</strong> 才判定有效按下；按住不放仅切换一档，松开后可再次切回。</p>
      <ul>
        <li>默认慢闪：<code>2.0 s</code>（亮/灭各 1 s）</li>
        <li>切档快闪：<code>0.5 s</code>（亮/灭各 0.25 s）</li>
        <li>模拟时钟已验证消抖与防连发</li>
      </ul>
      <p align="center">
        <a href="https://jacktan562688.github.io/Engineering-Foundations/#led"><code>实时仿真面板 ↗</code></a>
        &nbsp;
        <a href="projects/led/"><code>接线与源码 →</code></a>
      </p>
    </td>
    <td width="33.3%" valign="top">
      <a href="https://jacktan562688.github.io/Engineering-Foundations/#weather">
        <img src="docs/assets/weather/fig6_overview_2x2.png" alt="重庆近一年天气数据总览四联图" width="100%">
      </a>
      <h3 align="center">重庆天气数据分析</h3>
      <p>清洗 2025-10 至 2026-09 共 <strong>365 天</strong>公开气象记录，完成月度与季节统计，并自动输出 6 张分析图表，四份 CSV 离线复跑完全一致。</p>
      <ul>
        <li>日极值均值：<code>20.6 °C</code></li>
        <li>高温日（≥35 °C）：<strong>52 天</strong></li>
        <li>含降水记录：<strong>171 天</strong>（46.8%）</li>
      </ul>
      <p align="center">
        <a href="https://jacktan562688.github.io/Engineering-Foundations/#weather"><code>6 图交互画廊 ↗</code></a>
        &nbsp;
        <a href="projects/weather/"><code>数据与脚本 →</code></a>
      </p>
    </td>
  </tr>
</table>

<p align="center">
  <img src="docs/assets/section-divider.svg" alt="" width="100%">
</p>

## 🏗️ 工程全景与数据流

```mermaid
%%{init: {'theme': 'neutral'}}%%
flowchart LR
  subgraph M1["01 · 写字小贱钟 (Plotclock)"]
    direction TB
    G["glyphs.py<br/>数字折线字形"] --> F["fit_layout.py<br/>工作区适配"]
    F --> K["kinematics.py<br/>五连杆逆运动学"]
    K --> P["plotter.py<br/>路径预检 & PWM 抬落笔"]
  end

  subgraph M2["02 · 按键调速 LED (ESP32)"]
    direction TB
    B["GPIO0 上拉按键<br/>5 ms 轮询"] --> D["30 ms 稳定消抖<br/>单次边沿锁定"]
    D --> L["GPIO2 LED 翻转<br/>2.0 s ↔ 0.5 s"]
  end

  subgraph M3["03 · 重庆天气分析 (Python)"]
    direction TB
    R["weather_raw.csv<br/>365 条逐日记录"] --> C["clean.py<br/>字段清洗与编码"]
    C --> A["analyze.py<br/>月度 / 季节统计"]
    A --> V["plot.py<br/>生成 6 张分析图"]
  end

  P --> W["docs/index.html<br/>Three.js 3D · LED 仿真 · 6 图画廊"]
  P --> S["docs/plotclock-studio/<br/>Web Serial 控制台 & 标定页"]
  L --> W
  V --> W
```

---

## 🖼️ 图表与硬件速查

<details open>
<summary><strong>🖥️ 展开查看：写字小贱钟网页控制台（Plot Clock Studio）与位置标定页</strong></summary>
<br>
<table>
  <tr>
    <td width="50%" align="center">
      <a href="https://jacktan562688.github.io/Engineering-Foundations/plotclock-studio/">
        <img src="docs/assets/plotclock-studio-preview.jpg" alt="小贱钟机械臂网页控制台主界面" width="100%">
      </a>
      <sub><strong>Plot Clock Studio ·</strong> 手动控制、时间书写、汉字工作台、自由画布与桌面伙伴（<a href="https://jacktan562688.github.io/Engineering-Foundations/plotclock-studio/">在线体验 ↗</a>）</sub>
    </td>
    <td width="50%" align="center">
      <a href="https://jacktan562688.github.io/Engineering-Foundations/plotclock-studio/%E6%A0%87%E5%AE%9A.html">
        <img src="docs/assets/plotclock-calibration-preview.jpg" alt="小贱钟舵机位置标定页" width="100%">
      </a>
      <sub><strong>位置标定页 ·</strong> 5 µs 步进微调与姿态记录（<a href="projects/plotclock/WEB_CONTROL.md">完整控制说明 →</a>）</sub>
    </td>
  </tr>
</table>
</details>

<details>
<summary><strong>📊 展开查看：重庆天气全套 6 张分析图（2 × 3 画廊）</strong></summary>
<br>
<table>
  <tr>
    <td width="50%" align="center">
      <img src="projects/weather/figs/fig1_timeseries.png" alt="逐日气温与高温日时序图" width="100%">
      <sub><strong>Fig 1 ·</strong> 逐日最高/最低温、滑动平均与 ≥35 °C 高温日</sub>
    </td>
    <td width="50%" align="center">
      <img src="projects/weather/figs/fig2_monthly_mean_bar.png" alt="各月平均气温柱状图" width="100%">
      <sub><strong>Fig 2 ·</strong> 各月平均气温对比（1 月 8.9 °C → 7 月 33.0 °C）</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="projects/weather/figs/fig3_box_by_month.png" alt="各月气温分布箱线图" width="100%">
      <sub><strong>Fig 3 ·</strong> 各月气温离散程度与极值箱线分布</sub>
    </td>
    <td width="50%" align="center">
      <img src="projects/weather/figs/fig4_rain_by_month.png" alt="各月降水日数堆叠图" width="100%">
      <sub><strong>Fig 4 ·</strong> 按天气描述等级堆叠的各月降水日数（共 171 天）</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="projects/weather/figs/fig5_temp_hist.png" alt="全年气温频数分布直方图" width="100%">
      <sub><strong>Fig 5 ·</strong> 全年日均温频数分布特征</sub>
    </td>
    <td width="50%" align="center">
      <img src="projects/weather/figs/fig6_overview_2x2.png" alt="重庆近一年天气数据总览四联图" width="100%">
      <sub><strong>Fig 6 ·</strong> 四联综合总览视图</sub>
    </td>
  </tr>
</table>
</details>

<details>
<summary><strong>🦾 展开查看：写字小贱钟样机实拍与 ESP32 引脚参数</strong></summary>
<br>
<table>
  <tr>
    <td width="38%" align="center">
      <img src="projects/plotclock/robot.jpg" alt="写字小贱钟样机实拍" width="100%">
      <sub>课程演示样机（紫色楔形底座 · 蓝色 SG90 · 白色连杆）</sub>
    </td>
    <td width="62%" valign="top">
      <table>
        <thead>
          <tr><th>模块 / 通道</th><th>ESP32 引脚</th><th>提交版参数</th></tr>
        </thead>
        <tbody>
          <tr><td>写字钟 · 左主动臂</td><td><code>GPIO25</code></td><td>轴距 26 mm，臂长 35 mm</td></tr>
          <tr><td>写字钟 · 右主动臂</td><td><code>GPIO26</code></td><td>写字板范围 74 × 47 mm</td></tr>
          <tr><td>写字钟 · 抬落笔舵机</td><td><code>GPIO27</code></td><td>落笔 1140 µs / 抬笔 1340 µs</td></tr>
          <tr><td>调速 LED · 按键输入</td><td><code>GPIO0</code></td><td>内部上拉，5 ms 轮询，30 ms 消抖</td></tr>
          <tr><td>调速 LED · 输出指示</td><td><code>GPIO2</code></td><td>经限流电阻接 LED，2.0 s ↔ 0.5 s</td></tr>
        </tbody>
      </table>
      <p>更多标定系数与源码说明见 <a href="projects/plotclock/README.md">写字钟文档</a> 与 <a href="projects/led/README.md">LED 文档</a>。</p>
    </td>
  </tr>
</table>
</details>

<details>
<summary><strong>🗂️ 展开查看：仓库目录结构与模块职责</strong></summary>

```text
Engineering-Foundations/
├── .github/workflows/verify.yml   # 自动运行写字钟单元测试与天气产物完整性检查
├── docs/                          # GitHub Pages 离线可用交互作品集
│   ├── index.html                 # 主页面（3D 写字钟 · LED 实时仿真 · 6 图画廊）
│   ├── showcase.css               # 视觉样式与响应式布局
│   ├── plotclock-model.js         # 写字钟三维几何建模（与固件参数同步）
│   ├── plotclock-view.js          # Three.js 场景与 OrbitControls 控制
│   ├── mechanism.js               # 301 个采样姿态播放与降级 SVG 联动
│   ├── interactive.js             # LED 按键仿真、天气 6 图切换与命令复制
│   ├── plotclock-studio/          # 原版写字钟 Web Serial 控制台、标定页与 2 项网页测试
│   ├── assets/                    # 双主题 README 矢量横幅、封面、控制台预览与 6 张天气图
│   └── vendor/                    # 本地打包的 Three.js 与许可说明
└── projects/
    ├── plotclock/                 # 写字小贱钟固件（8 项 unittest）、网页控制说明与实拍
    ├── led/                       # ESP32 MicroPython 按键调速程序与实拍
    └── weather/                   # 重庆天气原始/清洗 CSV、分析脚本与 6 张图
```

</details>

<p align="center">
  <img src="docs/assets/section-divider.svg" alt="" width="100%">
</p>

## 🧪 在本地复验

下载仓库后，直接用浏览器打开 [`docs/index.html`](docs/index.html) 即可离线体验完整展示页。以下命令均从仓库根目录运行：

### 1. 写字钟运动控制与网页控制台（8 项 Python + 2 项 Web 测试）

```sh
python -B -m unittest discover -s projects/plotclock/firmware -v
cd docs/plotclock-studio && node --test test_hanzi_plain.cjs test_placement_ui.cjs
```

覆盖字形排版、轨迹边界预检、模拟 PWM 抬落笔顺序，以及网页端汉字简洁单线与自动布局 UI 检查；本地启动串口控制网页可运行 `python -B docs/plotclock-studio/server.py`（详见 [网页控制说明](projects/plotclock/WEB_CONTROL.md)）。

### 2. 重庆天气分析（重跑统计与六图输出）

```sh
python -m pip install -r projects/weather/requirements.txt
python -B projects/weather/run_all.py
```

首次安装依赖需联网，后续直接读取仓库内 `data/weather_raw.csv` 离线清洗、统计并绘制六张图，四份输出 CSV 与课程提交版一致。

> [!NOTE]
> **实测与仿真边界说明**
> - **写字小贱钟**：网页三维外壳按实拍近似重建，连续时钟书写精度、有效写字范围与笔压仍需实物进一步测量。
> - **按键调速 LED**：消抖、长按防重触发与两档周期切换已通过模拟时钟验证，实物周期尚无仪器实测记录。
> - **重庆天气分析**：降水日按公开天气文字描述编码统计，原始数据不含降水量；单年记录不用于推断长期气候趋势。

展示页使用随仓库分发的 Three.js 与 OrbitControls，详见 [第三方组件、版本与许可](docs/vendor/README.md)。

<br>

<p align="center">
  <img src="https://capsule-render.vercel.app/api?type=waving&color=0:b9dcfa,55:4e97db,100:0055a4&height=110&section=footer&text=Chongqing%20University%20%C2%B7%20Engineering%20Foundations&fontSize=17&fontColor=ffffff&fontAlignY=72" alt="Footer Wave" width="100%" />
</p>

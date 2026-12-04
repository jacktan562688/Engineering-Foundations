"""电脑本地网页服务器：把 web/ 文件夹的页面提供给浏览器。

这个 Python 程序只负责启动 HTTP 静态文件服务并打开浏览器；舵机命令仍
由浏览器的 app.js 通过 Web Serial 直接发送给 ESP32。
"""
from http.server import ThreadingHTTPServer

from pathlib import Path
import sys
sys.path.insert(0, str(Path(__file__).resolve().parent))
from wifi_bridge import PlotClockHandler
import os
import subprocess
import threading
import webbrowser

# 把工作目录设为本文件所在的 web 文件夹，浏览器访问 / 时就能找到 index.html。
# 仅监听本机地址，其他网络设备不能访问这个控制页面。
# 创建服务器后再打开网页，避免浏览器比服务器启动得快。
os.chdir(Path(__file__).resolve().parent)
address = 'http://127.0.0.1:8765/'
try:
    server = ThreadingHTTPServer(('127.0.0.1', 8765), PlotClockHandler)
except OSError as error:
    print('本地服务启动失败：', error, flush=True)
    print('请先关闭已经打开的小贱钟网页启动窗口，再重新双击。', flush=True)
    raise SystemExit(1)

# 服务器线程在后台提供 HTML/CSS/JS 文件；主线程继续负责寻找并打开浏览器。
threading.Thread(target=server.serve_forever, daemon=True).start()
print('网页控制台：' + address, flush=True)
print('请保持此窗口打开；关闭 Thonny 后连接 ESP32。', flush=True)

# 按常见安装位置寻找 Edge/Chrome；没找到时再让操作系统选择默认浏览器。
candidates = [
    Path(os.environ.get('ProgramFiles(x86)', r'C:\Program Files (x86)')) / 'Microsoft/Edge/Application/msedge.exe',
    Path(os.environ.get('ProgramFiles', r'C:\Program Files')) / 'Microsoft/Edge/Application/msedge.exe',
    Path(os.environ.get('ProgramFiles', r'C:\Program Files')) / 'Google/Chrome/Application/chrome.exe',
    Path(os.environ.get('LOCALAPPDATA', '')) / 'Google/Chrome/Application/chrome.exe',
]
opened = False
for browser in candidates:
    if browser.is_file():
        try:
            subprocess.Popen([str(browser), '--new-tab', address])
            print('正在自动打开浏览器：' + browser.name, flush=True)
            opened = True
            break
        except OSError:
            continue
if not opened:
    opened = webbrowser.open(address)
    if not opened:
        print('无法自动打开浏览器，请手动用 Chrome 或 Edge 打开：' + address, flush=True)

try:
    # 等待服务线程；关闭启动窗口或按 Ctrl+C 可结束程序。
    while True:
        threading.Event().wait(3600)
except KeyboardInterrupt:
    server.shutdown()
    server.server_close()

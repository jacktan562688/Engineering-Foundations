from http.server import SimpleHTTPRequestHandler
import http.client
import json

class PlotClockHandler(SimpleHTTPRequestHandler):
    def do_POST(self):
        if self.path != '/plotclock-api':
            self.send_error(404)
            return
        if self.headers.get('Origin') != 'http://127.0.0.1:8765':
            self.send_error(403)
            return
        try:
            size = int(self.headers.get('Content-Length', '0'))
        except ValueError:
            size = 0
        if not 0 < size <= 4096:
            self.send_error(413)
            return
        body = self.rfile.read(size)
        # 固定转发到设备热点，浏览器无需直接跨域访问 ESP32。
        device = http.client.HTTPConnection('192.168.4.1', timeout=300)
        try:
            device.request('POST', '/api', body, {'Content-Type': 'application/json'})
            response = device.getresponse()
            data = response.read(8193)
            if response.status != 200 or len(data) > 8192:
                raise ValueError('设备拒绝了请求')
            json.loads(data)
            status = 200
        except (OSError, http.client.HTTPException, ValueError):
            status = 502
            data = json.dumps({'ok': False, 'error': '设备未返回有效响应。请检查 PlotClock 热点；若刚发送动作，请先观察设备状态。'}).encode()
        finally:
            device.close()
        self.send_response(status)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Cache-Control', 'no-store')
        self.send_header('Content-Length', str(len(data)))
        self.end_headers()
        self.wfile.write(data)

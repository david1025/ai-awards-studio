"""Loopback-only optional Ark voice service. No keys, audio or signed URLs are persisted."""
import argparse
import json
import re
import ssl
import threading
import sys
from pathlib import Path
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.request import build_opener, HTTPRedirectHandler, HTTPSHandler, ProxyHandler
import ark

class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None

def request_payload(data):
    if not isinstance(data, dict) or data.get("confirm") is not True:
        raise ValueError("请明确确认在线配音可能计费")
    key=data.get("key")
    if not isinstance(key,str) or not re.fullmatch(r"[!-~]{6,512}",key):
        raise ValueError("API Key 格式无效")
    text=data.get("text")
    if not isinstance(text,str) or not 1<=len(text.strip())<=800:
        raise ValueError("配音文稿应为 1–800 字")
    voice=data.get("voice")
    if voice not in ark.VOICES[1:]:
        raise ValueError("不支持的预设音色")
    prompt=("以自然清晰的正式典礼主持人声音朗读原文，保持自然语速。"
            "只输出单人纯人声，不添加音乐、掌声、音效、环境声或混响。"
            "英文名称和数字准确，逐字朗读，不添加其他词语。朗读原文：“"+text.strip()+"”")
    payload=ark.payload(dict(model=ark.MODEL,voice=voice,text=text.strip(),prompt=prompt,
                             speech_rate=0,loudness_rate=0,pitch_rate=0))
    return key,payload

busy=threading.Lock()

class Handler(BaseHTTPRequestHandler):
    def log_message(self,*args):
        return
    def respond(self,status,body,mime="application/json"):
        if not isinstance(body,bytes):
            body=json.dumps(body,ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header("Content-Type",mime)
        self.send_header("Content-Length",str(len(body)))
        self.send_header("Cache-Control","no-store")
        self.send_header("X-Content-Type-Options","nosniff")
        self.end_headers()
        try:
            self.wfile.write(body)
        except (BrokenPipeError,ConnectionResetError):
            pass
    def do_POST(self):
        allowed="http://127.0.0.1:"+str(self.server.server_port)
        if self.path!="/api/voice" or self.headers.get("Host")!="127.0.0.1:"+str(self.server.server_port) or self.headers.get("Origin")!=allowed:
            return self.respond(403,{"error":"仅允许从本地工作台调用"})
        if self.headers.get("Content-Type","").split(";")[0]!="application/json":
            return self.respond(415,{"error":"请求格式错误"})
        try:
            length=int(self.headers.get("Content-Length","0"))
            if not 1<=length<=64*1024:
                raise ValueError("请求过大或为空")
            key,payload=request_payload(json.loads(self.rfile.read(length)))
        except (ValueError,TypeError,UnicodeError):
            return self.respond(400,{"error":"请核对文稿、密钥、音色和计费确认"})
        if not busy.acquire(blocking=False):
            return self.respond(409,{"error":"已有配音请求运行，不重复提交"})
        try:
            paths=ssl.get_default_verify_paths()
            tls=ssl.create_default_context(cafile="/etc/ssl/cert.pem") if sys.platform=="darwin" and not (paths.cafile or paths.capath) and Path("/etc/ssl/cert.pem").exists() else ssl.create_default_context()
            opener=build_opener(ProxyHandler({}),NoRedirect(),HTTPSHandler(context=tls))
            raw=ark.generate(payload,key,opener)
            return self.respond(200,raw,"audio/wav")
        except RuntimeError as e:
            return self.respond(502,{"error":str(e)+"，请核对方舟用量后再决定是否重试"})
        except Exception:
            return self.respond(502,{"error":"连接异常，请先核查方舟用量，不要盲目重试"})
        finally:
            busy.release()

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port",type=int,default=8765)
    args=parser.parse_args()
    with ThreadingHTTPServer(("127.0.0.1",args.port),Handler) as server:
        print("Voice service listening on http://127.0.0.1:"+str(args.port),flush=True)
        server.serve_forever()
if __name__=="__main__":
    main()

import json,ipaddress,socket,base64,io,wave
from urllib.parse import urlsplit
from urllib.request import Request
from urllib.error import HTTPError
API="https://ark.cn-beijing.volces.com/api/v3/contents/generations"
MODEL="doubao-seed-audio-1-5-261128"
HOST="ark-acg-cn-beijing.tos-cn-beijing.volces.com"
VOICES=['','zh_male_m191_uranus_bigtts','zh_male_ruyayichen_uranus_bigtts','zh_male_ruyaqingnian_uranus_bigtts']
def payload(d):
    if d['model']!=MODEL or d['voice'] not in VOICES:raise ValueError('请检查方舟模型和音色')
    cfg={'sample_rate':44100}
    for k,lo,hi in [('speech_rate',-50,100),('loudness_rate',-50,100),('pitch_rate',-12,12)]:
        v=d.get(k)
        if type(v)!=int or not lo<=v<=hi:raise ValueError('语速音量或音调范围错误')
        cfg[k]=v
    prompt=d['prompt'].strip();body=d['text'].strip()
    if not prompt or not body or len(body)>1200 or len(prompt)>10000 or not prompt.endswith(body+chr(8221)):raise ValueError('提示词或文稿长度不合规')
    parts=[dict(type='text',text=prompt)]
    if d.get('reference_wav'):
        if d['voice']:raise ValueError('参考音频和预设音色不能同时使用')
        raw=d['reference_wav']
        if not isinstance(raw,bytes) or not 44<=len(raw)<=15*1024**2:raise ValueError('参考音频大小不合规')
        try:
            with wave.open(io.BytesIO(raw),'rb') as f:
                if not 2<=f.getnframes()/f.getframerate()<=30:raise ValueError('参考人声须2–30秒')
        except (wave.Error,EOFError,ZeroDivisionError) as e:raise ValueError('参考音频格式无效') from e
        parts.insert(0,dict(type='audio_url',audio_url=dict(url='data:audio/wav;base64,'+base64.b64encode(raw).decode('ascii')),role='reference_audio'))
    elif d['voice']:parts.append(dict(type='audio_url',audio_url=dict(url='speaker://'+d['voice']),role='reference_audio'))
    return dict(model=MODEL,content=parts,output_format='wav',audio_config=cfg,watermark=False)
# Only trust the exact Ark TOS host. A system TUN can map both Ark hosts
# to synthetic addresses. HTTPS hostname verification stays mandatory.
def addresses(host):
    return {ipaddress.ip_address(a[4][0]) for a in socket.getaddrinfo(host,443,type=socket.SOCK_STREAM)}
def virtual(ip):
    return ip in ipaddress.ip_network('198.18.0.0/15') or ip in ipaddress.ip_network('2001:2::/48')
def public(host):
    if host!=HOST:return False
    ips=addresses(host)
    if not ips:return False
    if all(ip.is_global and not ip.is_multicast for ip in ips):return True
    peer=addresses(urlsplit(API).hostname)
    return all((ip.is_global and not ip.is_multicast) or
        (virtual(ip) and any(virtual(other) and other.version==ip.version and other!=ip for other in peer))
        for ip in ips)
def download(url,opener):
    try:
        u=urlsplit(url)
        if u.scheme!='https' or u.netloc not in (HOST,HOST+':443') or not u.path.startswith('/') or u.fragment or not u.query:
            raise RuntimeError('下载地址未通过方舟域名或签名检查')
        if not public(HOST):raise RuntimeError('方舟下载地址解析异常，请检查代理设置')
        with opener.open(Request(url),timeout=120) as response:
            audio=response.read(128*1024**2+1)
        if len(audio)>128*1024**2 or audio[:4]!=b'RIFF' or audio[8:12]!=b'WAVE':
            raise RuntimeError('方舟未返回有效 WAV 或文件过大')
        return audio
    except HTTPError as e:raise RuntimeError('方舟下载返回 HTTP '+str(e.code)) from None
    except (OSError,ValueError,TypeError):raise RuntimeError('方舟音频下载失败，请检查连接') from None
def generate(payload,key,opener,remember=None):
    req=Request(API,data=json.dumps(payload,ensure_ascii=False).encode(),headers={'Content-Type':'application/json','Authorization':'Bearer '+key},method='POST')
    phase='方舟生成'
    try:
        with opener.open(req,timeout=420) as response:
            obj=json.loads(response.read(1048576))
        if obj.get('error'):raise RuntimeError('方舟生成失败，请核对模型授权与用量')
        audios=obj['content']['audios']
        if not isinstance(audios,list) or len(audios)!=1:raise RuntimeError('方舟未返回单条音轨')
        url=audios[0]['url']
        if not isinstance(url,str) or key in url:raise RuntimeError('方舟下载链接无效')
        u=urlsplit(url)
        if u.scheme!='https' or u.netloc not in (HOST,HOST+':443') or not u.query or u.fragment:
            raise RuntimeError('方舟返回的域名或签名不符合预期，请先核对用量')
        if remember:remember(url)
        return download(url,opener)
    except HTTPError as e:raise RuntimeError(phase+'返回 HTTP '+str(e.code)) from None
    except (OSError,ValueError,KeyError,TypeError,AttributeError):raise RuntimeError(phase+'失败，请核对连接和响应格式') from None

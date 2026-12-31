import unittest
import voice_server
class PayloadTests(unittest.TestCase):
    def params(self):
        return dict(confirm=True,key="example-placeholder",text="年度协作奖。",voice="zh_male_m191_uranus_bigtts")
    def test_valid_payload(self):
        key,payload=voice_server.request_payload(self.params())
        self.assertEqual(key,"example-placeholder")
        self.assertEqual(payload["model"],voice_server.ark.MODEL)
        self.assertNotIn(key,str(payload))
        self.assertEqual(payload["audio_config"]["speech_rate"],0)
    def test_confirmation_required(self):
        d=self.params();d["confirm"]=False
        with self.assertRaises(ValueError):voice_server.request_payload(d)
    def test_invalid_voice_rejected(self):
        d=self.params();d["voice"]="untrusted"
        with self.assertRaises(ValueError):voice_server.request_payload(d)
    def test_invalid_text_rejected(self):
        d=self.params();d["text"]=""
        with self.assertRaises(ValueError):voice_server.request_payload(d)

class LocalRouteTests(unittest.TestCase):
    def test_loopback_origin_confirmation_and_provider_response(self):
        from threading import Thread
        from urllib.request import Request,urlopen
        from urllib.error import HTTPError
        from unittest.mock import patch
        import json
        with voice_server.ThreadingHTTPServer(("127.0.0.1",0),voice_server.Handler) as server:
            thread=Thread(target=server.serve_forever,daemon=True)
            thread.start()
            base="http://127.0.0.1:"+str(server.server_port)
            data=dict(confirm=True,key="example-placeholder",text="测试。",voice="zh_male_m191_uranus_bigtts")
            def req(origin,body):
                return Request(base+"/api/voice",data=json.dumps(body).encode(),headers={"Content-Type":"application/json","Origin":origin})
            try:
                with patch("voice_server.ark.generate",return_value=b"RIFFTESTWAVE") as generate:
                    with self.assertRaises(HTTPError) as err:urlopen(req("https://untrusted.invalid",data))
                    self.assertEqual(err.exception.code,403)
                    with self.assertRaises(HTTPError) as err:urlopen(req(base,{**data,"confirm":False}))
                    self.assertEqual(err.exception.code,400)
                    generate.assert_not_called()
                    with urlopen(req(base,data)) as res:
                        self.assertEqual(res.status,200);self.assertEqual(res.read(),b"RIFFTESTWAVE")
                        self.assertEqual(res.headers["Cache-Control"],"no-store")
                    generate.assert_called_once()
            finally:
                server.shutdown();thread.join()

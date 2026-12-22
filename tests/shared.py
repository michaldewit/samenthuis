import urllib.error
from pathlib import Path
import os, http.cookiejar, json, urllib.request, time
url=os.getenv('ST_ORIGIN','http://127.0.0.1:8080')
def user(name):
    client=urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
    def call(path, body=None, csrf=''):
        return client.open(urllib.request.Request(url+'/api/v1/'+path,json.dumps(body).encode() if body else None,{'Origin':url,'X-CSRF':csrf,'Content-Type':'application/json'}),timeout=2)
    call('session',dict(Name=name,Password='synthetisch-'+name+'!'))
    return call
a=user('Ada')
time.sleep(1.1)
b=user('Bo')
s=json.load(a('snapshot'))['session']
stream=b('events')
def event():
    while line:=stream.readline():
        if line.startswith(b'data:'):return int(line.split()[1])
assert event()==s['Rev']
action=json.loads(Path("api/voorbeeld.json").read_text())
action["Epoch"]=s["Epoch"]
for bad in (dict(action,Kind="complete"),dict(action,Minutes=1441),dict(action,User="Bo")):
    try:
        a("actions",bad,s["CSRF"])
        raise AssertionError("schema")
    except urllib.error.HTTPError as e:
        assert e.code==400
start=time.monotonic()
for _ in range(2):
    assert json.load(a("actions",action,s["CSRF"]))=={"ID":action["ID"],"Rev":s["Rev"]+1}
assert event()==s['Rev']+1
assert any(t['id']=='start' and t['status']=='done' for t in json.load(b('snapshot'))['tasks'])
elapsed=time.monotonic()-start
assert elapsed<2
print('OK SSE',round(elapsed,3))

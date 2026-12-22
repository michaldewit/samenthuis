"""Losse modelproef, geen server. Uitvoeren met python3 tests/controle.py."""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from threading import Barrier
from tempfile import TemporaryDirectory
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo
import sqlite3, json
from contextlib import closing

ROOT = Path(__file__).resolve().parents[1]
tasks = json.loads((ROOT/'data/taken.nl.json').read_text(encoding='utf-8'))['tasks']
assert [t['id'] for t in tasks] == [f'T{i:02}' for i in range(1,53)]
assert all(t['checklist'] and t['title'] and not t['enabled'] for t in tasks)
assert sum(t['trial'] for t in tasks) == 12
assert [(t['id'], t['rule']['after']) for t in tasks if 'after' in t['rule']] == [('T09','T35'),('T36','T09')]
print('OK  52 sjablonen, 12 proeftaken, 2 wasovergangen')

def connect(path):
    c = sqlite3.connect(path,timeout=5,isolation_level=None)
    c.execute('PRAGMA foreign_keys=ON')
    return c

def check(path):
    with closing(connect(path)) as db:
        db.execute('PRAGMA journal_mode=WAL')
        db.executescript((ROOT/'db/001_core.sql').read_text(encoding='utf-8'))
        for i,k in enumerate('AB',1):
            db.execute("INSERT INTO member(id,seat,name,login,password_hash) VALUES(?,?,?,?, 'DUMMY')",(k,i,k,k))
        for t in tasks:
            db.execute("INSERT INTO task(id,title,category,checklist,minutes,load) VALUES(?,?,?,?,?,?)",
                       (t['id'],t['title'],t['category'],json.dumps(t['checklist']),t['minutes'],t['load']))
            db.execute('INSERT INTO schedule VALUES(?,?,?,NULL,?,?,?,NULL)',
                       ('s'+t['id'],t['id'],'2026-12-01',json.dumps(t['rule']),t['rotation'],t['missed']))
        def add(i,slot):
            db.execute("INSERT INTO occurrence(id,schedule_id,original_day,slot,due_at,snapshot) VALUES(?,'sT39','2026-12-22',?,0,'{}')",(i,slot))
        for i in range(100):
            add(str(i),'extra-'+str(i))
        add('am','ochtend')
        add('pm','avond')
        def do(person,op,oid,gate=None,fail=False):
            # Eén vaste opdrachtsoort in de proef. oid vervangt hier de payloadhash.
            with closing(connect(path)) as c:
                if gate: gate.wait(timeout=10)
                c.execute('BEGIN IMMEDIATE')
                old=c.execute('SELECT payload_hash,result FROM receipt WHERE actor=? AND action_id=?',(person,op)).fetchone()
                if old: return json.loads(old[1]) if old[0]==oid else 'reused'
                changed=c.execute("UPDATE occurrence SET status='done',version=version+1 WHERE id=? AND status='open' AND version=1",(oid,)).rowcount
                result='already'
                if changed:
                    c.execute('INSERT INTO completion VALUES(?,?,?,?,0,0,NULL,NULL)',(oid,oid,person,person))
                    c.execute('INSERT INTO effort VALUES(?,?,7,1)',(oid,person))
                    if fail: raise RuntimeError('simulated')
                    rev=c.execute('UPDATE home SET rev=rev+1 RETURNING rev').fetchone()[0]
                    c.execute("INSERT INTO activity VALUES(?,?,?,'done',0,'{}')",(rev,person,oid))
                    result='ok'
                c.execute('INSERT INTO receipt VALUES(?,?,?,?,?,0)',(person,op,oid,json.dumps(result),200))
                c.commit()
                return result
        with ThreadPoolExecutor(2) as pool:
            for i in map(str,range(100)):
                gate=Barrier(2)
                jobs=[pool.submit(do,p,i,i,gate) for p in 'AB']
                replies=[j.result() for j in jobs]
                assert sorted(replies)==['already','ok']
                assert replies==[do(p,i,i) for p in 'AB']
        assert db.execute('SELECT count(*),sum(minutes) FROM effort').fetchone()==(100,700)
        assert db.execute('SELECT rev FROM home').fetchone()==(100,)
        assert do('A','0','am')=='reused'
        print('OK  100 gelijktijdige paren, 200 herhalingen, 100 mutaties, 700 minuten, verkeerd hergebruik geweigerd')
        try: do('A','break','am',fail=True)
        except RuntimeError as err: assert str(err)=='simulated'
        else: raise AssertionError('fout niet geïnjecteerd')
        assert db.execute("SELECT status FROM occurrence WHERE id='am'").fetchone()==('open',)
        assert do('A','break','am')=='ok'
        assert db.execute("SELECT status FROM occurrence WHERE id='pm'").fetchone()==('open',)
        assert do('B','dinner','pm')=='ok'
        try: db.execute("INSERT INTO completion VALUES('xx','pm','A','A',0,0,NULL,NULL)")
        except sqlite3.IntegrityError: pass
        else: raise AssertionError('dubbele afronding')
        print('OK  terugdraaien, aparte tijdvakken en uniek actieve afronding')
        for id in ('oud','nieuw'):
            db.execute("INSERT INTO grocery VALUES(?,'Melk','melk','1 L','open',1,'A',0)",(id,))
            if id=='oud': db.execute("UPDATE grocery SET state='bought',version=2 WHERE id='oud'")
        assert not db.execute("UPDATE grocery SET state='bought' WHERE id='oud' AND version=1").rowcount
        assert db.execute("SELECT state FROM grocery WHERE id='nieuw'").fetchone()==('open',)
        with closing(connect(str(path)+'.bak')) as target:
            db.backup(target)
            assert target.execute('PRAGMA integrity_check').fetchone()==('ok',)
            assert not target.execute('PRAGMA foreign_key_check').fetchall()
            assert target.execute('SELECT count(*) FROM activity').fetchone()==(102,)
        print('OK  oude aankoop laat nieuwe aankoop open, back-up leesbaar en consistent')

if __name__=='__main__':
    if not __debug__: raise SystemExit('Voer zonder -O uit')
    with TemporaryDirectory() as tmp: check(Path(tmp)/'test.sqlite')
    tz=ZoneInfo('Europe/Amsterdam')
    for month,day,hours in [(3,27,23),(10,30,25)]:
        now=datetime(2027,month,day,8,tzinfo=tz)
        then=now+timedelta(days=1)
        assert then.hour==8 and then.timestamp()-now.timestamp()==hours*3600
    print('OK  lokale 08.00 uur in Amsterdam blijft gelijk bij 23 en 25 uur')

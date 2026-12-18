"""Interact with the real APK using the Android emulator's accessibility tree.
No debug interface, remote script evaluation, fabricated score or direct runtime calls.
"""
from pathlib import Path
import json, re, subprocess, sys, time, xml.etree.ElementTree as ET
out=Path(sys.argv[1]); out.mkdir(parents=True,exist_ok=True)
PKG='org.liter.exportshowcase'
ACT=PKG+'/org.liter.game.MainActivity'
def adb(*args, timeout=30):
    p=subprocess.run(['adb',*args],check=True,timeout=timeout,stdout=subprocess.PIPE,stderr=subprocess.PIPE)
    return p.stdout
def tree():
    adb('shell','uiautomator','dump','/sdcard/liter-window.xml',timeout=40)
    xml=adb('exec-out','cat','/sdcard/liter-window.xml')
    (out/'latest-window.xml').write_bytes(xml)
    return ET.fromstring(xml)
def element(text,timeout=60,stable_button=False):
    until=time.monotonic()+timeout
    last=None
    waited_for_launcher=False
    previous=None
    while time.monotonic()<until:
        try:
            nodes=list(tree().iter('node'))
            # A slow emulator boot may put the Pixel Launcher ANR over the
            # game. Only choose Wait for that system prompt, once per lookup.
            # Do not dismiss an ANR in the exported game or count it as a tap.
            if not waited_for_launcher and any(n.get('package')=='android' and n.get('text')=="Pixel Launcher isn't responding" for n in nodes):
                wait=next((n for n in nodes if n.get('package')=='android' and n.get('text')=='Wait'),None)
                if wait is not None:
                    screen('launcher-anr.png')
                    tap_node(wait)
                    previous=None
                    waited_for_launcher=True
                    print('Waited for Pixel Launcher system dialog')
                    continue
            # Never mistake the launcher or a system notification for the game.
            match=next((node for node in nodes if node.get('package')==PKG and
                        text in (node.get('text','').strip(),node.get('content-desc','').strip())),None)
            if match is not None and not stable_button:
                return match
            # The activity switches to landscape and the launcher can briefly
            # own focus. Require the same actionable bounds on two fresh dumps
            # before sending exactly one start tap. Never retry a game tap.
            if match is not None and match.get('clickable')=='true' and match.get('enabled')=='true':
                bounds=match.get('bounds')
                if bounds and previous==bounds:
                    (out/'ready-to-start.xml').write_bytes((out/'latest-window.xml').read_bytes())
                    return match
                previous=bounds
            else:
                previous=None
        except (subprocess.SubprocessError,ET.ParseError) as e:
            previous=None
            last=str(e)
        time.sleep(1)
    raise AssertionError(f'Visible accessibility label not found: {text!r}; last dump error={last}')
def tap(text):
    tap_node(element(text))
def tap_node(node):
    bounds=re.fullmatch(r'\[(\d+),(\d+)\]\[(\d+),(\d+)\]',node.attrib['bounds'])
    assert bounds, node.attrib
    l,t,r,b=map(int,bounds.groups()); assert r>l and b>t
    adb('shell','input','tap',str((l+r)//2),str((t+b)//2))
def screen(name):
    (out/name).write_bytes(adb('exec-out','screencap','-p'))
def start():
    adb('shell','am','start','-W','-n',ACT)
try:
    adb('logcat','-c')
    start()
    tap_node(element('НАЧАТЬ ИГРУ',stable_button=True))
    element('Счёт: 0')
    tap('Вперёд'); element('Счёт: 1')
    tap('Вперёд'); element('Счёт: 2')
    screen('score-two.png')
    # Real background and relaunch; keep the process and gameplay state.
    pid_before=adb('shell','pidof',PKG).decode().strip()
    adb('shell','input','keyevent','KEYCODE_HOME'); time.sleep(1)
    start()
    pid_after=adb('shell','pidof',PKG).decode().strip()
    assert pid_before and pid_before==pid_after, (pid_before,pid_after)
    element('Счёт: 2')
    tap('Вперёд'); element('Счёт: 3')
    screen('score-three.png')
    result={'platform':'Android 35 emulator, not physical device','android':adb('shell','getprop','ro.build.version.release').decode().strip(),'pid':pid_after,'checks':['installed actual APK','real touch start','two touch button actions and displayed score','native background/resume preserves process and score','third touch action visible score'],'passed':True}
    (out/'result.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf-8')
    print('Native Android emulator PASS: real APK installed, touch scores 0→1→2, background/resume, then score 3.')
finally:
    try: screen('final.png')
    except Exception: pass
    try: (out/'logcat.txt').write_bytes(adb('logcat','-d','-t','2000',timeout=40))
    except Exception: pass

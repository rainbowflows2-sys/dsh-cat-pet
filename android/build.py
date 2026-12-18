#!/usr/bin/env python3
"""Build GreenCatPet-android-1.0.0.apk WITHOUT Gradle (aapt2 -> javac -> d8 -> zipalign -> apksigner).

Requirements:
  * Android SDK with platform `android-34` and build-tools `34.0.0`
    (set ANDROID_HOME or ANDROID_SDK_ROOT; default: <workspace>/.android-sdk)
  * JDK 17 on PATH (javac, and `java` for d8.bat). JDK 25 makes d8 crash; use 17.
  * Python 3 (stdlib only)
  * keystore at android/keystore/greencat.keystore (store/key pass: greencat)

Usage:  python android/build.py
Output: android/build/GreenCatPet-android-1.0.0.apk
"""

import os, sys, re, shutil, subprocess, zipfile, glob

sys.stdout.reconfigure(encoding='utf-8')
ad = os.path.dirname(os.path.abspath(__file__))
repo = os.path.dirname(ad)
sdk = os.environ.get('ANDROID_HOME') or os.environ.get('ANDROID_SDK_ROOT') or os.path.join(os.path.dirname(repo), '.android-sdk')
bt = os.path.join(sdk, 'build-tools', '34.0.0')
jar = os.path.join(sdk, 'platforms', 'android-34', 'android.jar')
print('sdk', sdk, os.path.isdir(bt), os.path.isfile(jar))
print('tools:', os.listdir(bt)[:20])

build = os.path.join(ad, 'build')
if os.path.isdir(build): shutil.rmtree(build)
os.makedirs(build)
# stage assets
www = os.path.join(ad, 'app', 'src', 'main', 'assets', 'www')
if os.path.isdir(www): shutil.rmtree(www)
os.makedirs(www)
for f in ['shim.js', 'boot.js']:
    shutil.copyfile(os.path.join(repo, 'standalone', f), os.path.join(www, f))
shutil.copyfile(os.path.join(repo, 'client.js'), os.path.join(www, 'pet-client.js'))
for f in ['index.html', 'mobile.js']:
    shutil.copyfile(os.path.join(ad, 'www', f), os.path.join(www, f))
print('staged assets:', [(x, os.path.getsize(os.path.join(www, x))) for x in os.listdir(www)])

def run(cmd, **kw):
    print('>', ' '.join(cmd)[:220])
    r = subprocess.run(cmd, capture_output=True, text=True, encoding='utf-8', errors='replace', **kw)
    if r.returncode != 0:
        print('STDOUT:', r.stdout[-3000:]); print('STDERR:', r.stderr[-3000:]); raise SystemExit('FAILED: ' + cmd[0])
    if r.stdout.strip(): print('  ', r.stdout.strip()[-400:])
    if r.stderr.strip(): print('  [err]', r.stderr.strip()[-400:])
    return r

res_zip = os.path.join(build, 'res.zip')
run([os.path.join(bt, 'aapt2.exe'), 'compile', '--dir', os.path.join(ad, 'app/src/main/res'), '-o', res_zip])
base_apk = os.path.join(build, 'base.apk')
gen = os.path.join(build, 'gen'); os.makedirs(gen, exist_ok=True)
run([os.path.join(bt, 'aapt2.exe'), 'link', '-o', base_apk, '-I', jar, '--manifest', os.path.join(ad, 'app/src/main/AndroidManifest.xml'), '-A', os.path.join(ad, 'app/src/main/assets'), '-R', res_zip, '--java', gen, '--auto-add-overlay'])
print('gen files:', glob.glob(gen + '/**/*.java', recursive=True))
classes = os.path.join(build, 'classes'); os.makedirs(classes)
srcs = glob.glob(os.path.join(ad, 'app/src/main/java/**/*.java'), recursive=True) + glob.glob(gen + '/**/*.java', recursive=True)
run(['javac', '--release', '8', '-encoding', 'UTF-8', '-cp', jar, '-d', classes] + srcs)
dexdir = os.path.join(build, 'dex'); os.makedirs(dexdir)
class_files = glob.glob(classes + '/**/*.class', recursive=True)
run(['cmd', '/c', os.path.join(bt, 'd8.bat'), '--release', '--min-api', '24', '--lib', jar, '--output', dexdir] + class_files)
dex = os.path.join(dexdir, 'classes.dex')
print('dex size:', os.path.getsize(dex))
unaligned = os.path.join(build, 'unaligned.apk')
shutil.copyfile(base_apk, unaligned)
with zipfile.ZipFile(unaligned, 'a', zipfile.ZIP_DEFLATED) as z:
    z.write(dex, 'classes.dex')
aligned = os.path.join(build, 'aligned.apk')
run([os.path.join(bt, 'zipalign.exe'), '-f', '-p', '4', unaligned, aligned])
manifest_text = open(os.path.join(ad, 'app/src/main/AndroidManifest.xml'), encoding='utf-8').read()
ver = re.search(r'android:versionName="([^"]+)"', manifest_text).group(1)
out = os.path.join(build, 'GreenCatPet-android-%s.apk' % ver)
run(['cmd', '/c', os.path.join(bt, 'apksigner.bat'), 'sign', '--ks', os.path.join(ad, 'keystore', 'greencat.keystore'), '--ks-pass', 'pass:greencat', '--key-pass', 'pass:greencat', '--out', out, aligned])
print('APK:', out, os.path.getsize(out))



"""Portable build. Only the named project directories are eligible for packaging."""
from __future__ import annotations
import argparse, hashlib, os, pathlib, subprocess, sys, tempfile, zipfile
P = pathlib.Path
ROOT = P(__file__).resolve().parents[1]
PROJECT = 'pianpian-stars'
FILES = ['AGENTS.md','AI_HANDOFF.md','README.md','START.html','package.json']
DIRS = ['art','catalog','config','docs','play','qa','src','tools','vendor']
ALLOWED = {'.md','.html','.css','.json','.js','.cjs','.py','.png','.jpg','.webp','.txt','.ttf','.woff2','.csv','.xlsx'}
def digest(b):
    return hashlib.sha256(b).hexdigest()
def validate_name(p):
    if not p or p.startswith('/') or '\\' in p or ':' in p or any(x in ('','.','..') for x in p.split('/')) or '\n' in p or '\r' in p:
        raise ValueError('文件名无效 '+p)
def collect(base,dirs):
    for name in dirs:
        folder=base/name
        if not folder.is_dir() or folder.is_symlink() or not folder.resolve().is_relative_to(base):
            raise ValueError('请检查目录 '+str(folder))
        for path in sorted(folder.rglob('*')):
            rel=path.relative_to(base)
            if path.is_symlink() or not path.resolve().is_relative_to(base):
                raise ValueError('不打包外部链接 '+str(rel))
            if not path.is_file() or any(k.startswith(('.','~')) or k in ('node_modules','__pycache__') for k in rel.parts):
                continue
            if path.suffix.lower() not in ALLOWED or path.name in ('desktop.ini','Thumbs.db'):
                continue
            yield rel.as_posix(),path
def verify(file):
    with zipfile.ZipFile(file) as z:
        entries=z.namelist()
        if len(entries)!=len(set(n.casefold() for n in entries)):
            raise ValueError('压缩包存在重复路径')
        stub=PROJECT+'/'
        for n in entries:
            validate_name(n)
            if not n.startswith(stub):
                raise ValueError('路径超出项目目录')
        raw=z.read(stub+'SHA256SUMS').decode('utf-8').splitlines()
        lookup={}
        for row in raw:
            h,f=row.split('  ',1)
            if f in lookup:
                raise ValueError('清单中出现重复文件 '+f)
            lookup[f]=h
        if set(lookup)!={n[len(stub):] for n in entries if n!=stub+'SHA256SUMS'}:
            raise ValueError('文件清单和压缩包不一致')
        for f in ['play/index.html','play/cats.html','config/story.json','catalog/GameTables.xlsx','tools/build.cjs',*FILES]:
            if f not in lookup:
                raise ValueError('缺少 '+f)
        for name,want in lookup.items():
            if digest(z.read(stub+name))!=want:
                raise ValueError('校验未通过 '+name)
        print('已逐项核对',len(lookup),'个文件，另附 SHA256SUMS。')
def build(extra=None):
    for command in ['tools/build.cjs','tools/catalog.cjs','tools/check.cjs','qa/shoulder.cjs']:
        subprocess.run(['node',command],cwd=ROOT,check=True)
    files=[(n,ROOT/n) for n in FILES]
    for name in ('.gitattributes','.gitignore'):
        if (ROOT/name).is_file():
            files.append((name,ROOT/name))
    files+=list(collect(ROOT,DIRS))
    if extra is not None:
        base=extra.resolve(strict=True)
        if not base.is_dir():
            raise ValueError('附加资料应为目录')
        for src in sorted(base.rglob('*')):
            if src.is_symlink() or not src.resolve().is_relative_to(base):
                raise ValueError('附件含外部链接')
            rel=src.relative_to(base)
            if any(k.startswith(('.','~')) or k in ('node_modules','__pycache__') for k in rel.parts):
                continue
            if src.is_file() and src.suffix.lower() in {'.jpg','.mp4','.png','.md','.html','.txt','.json'}:
                files.append(('extras/'+rel.as_posix(),src))
    out=ROOT/'releases'
    out.mkdir(exist_ok=True)
    target=out/(PROJECT+('-full' if extra is not None else '')+'.zip')
    with tempfile.TemporaryDirectory(dir=out) as folder:
        tmp=P(folder)/'build.zip'
        with zipfile.ZipFile(tmp,'w',zipfile.ZIP_DEFLATED,compresslevel=7) as z:
            def put(n,b):
                validate_name(n)
                row=zipfile.ZipInfo(PROJECT+'/'+n,date_time=(2026,12,20,0,0,0))
                row.external_attr=0o100644<<16
                compressed=n.lower().endswith(('.png','.jpg','.webp','.mp4','.xlsx','.woff2'))
                z.writestr(row,b,compress_type=zipfile.ZIP_STORED if compressed else zipfile.ZIP_DEFLATED,compresslevel=7)
            manifest=[]
            for name,f in sorted(files):
                if not name.startswith('extras/') and (f.is_symlink() or not f.resolve().is_relative_to(ROOT)):
                    raise ValueError('文件超出项目目录 '+name)
                b=f.read_bytes()
                put(name,b)
                manifest.append(digest(b)+'  '+name+'\n')
            put('SHA256SUMS',''.join(manifest).encode('utf-8'))
        verify(tmp)
        os.replace(tmp,target)
    print('输出',target.name,target.stat().st_size,'B')
    print('SHA-256',digest(target.read_bytes()))
    return target
if __name__=='__main__':
    parser=argparse.ArgumentParser(description='构建便携工程，或只读核对已有压缩包。')
    mode=parser.add_mutually_exclusive_group()
    mode.add_argument('--verify',type=P)
    mode.add_argument('--extras',type=P,help='只在本地完整交接包加入指定资料目录。')
    args=parser.parse_args()
    try:
        if args.verify:verify(args.verify)
        else:build(args.extras)
    except Exception as e:
        sys.exit('交付校验未通过。'+str(e))

"""Read the tuning workbook without Office. Compare with the shipped baseline, then opt in to write JSON."""
from __future__ import annotations
import argparse, datetime, json, math, pathlib, posixpath, re, shutil, subprocess, sys, tempfile
import zipfile, xml.etree.ElementTree as ET

ROOT = pathlib.Path(__file__).resolve().parents[1]
CONFIG = ROOT / 'config'
NS = '{http://schemas.openxmlformats.org/spreadsheetml/2006/main}'
REL = '{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id'
def js(cmd, *args):
    p = subprocess.run(['node', *cmd, *map(str, args)], cwd=ROOT, text=True,
                       encoding='utf-8', stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    if p.returncode:
        msg=p.stderr.strip()
        short=re.search(r'^(?:AssertionError(?: \[[^\]]+\])?|Error|TypeError|RangeError|SyntaxError): (.+)',msg,re.MULTILINE)
        raise ValueError(short.group(1) if short else msg[:800])
    return p.stdout
def rows_in_book(file):
    with zipfile.ZipFile(file) as z:
        if sum(i.file_size for i in z.infolist()) > 32*1024*1024:
            raise ValueError('请使用未嵌入其他附件的项目配表。')
        def xml(p):
            b = z.read(p)
            if b'<!DOCTYPE' in b or b'<!ENTITY' in b:
                raise ValueError('不支持带外部声明的工作簿。')
            return ET.fromstring(b)
        def full(el):
            return ''.join(n.text or '' for n in el.iter(NS+'t')).replace('\r\n','\n')
        shared = [full(x) for x in xml('xl/sharedStrings.xml')] if 'xl/sharedStrings.xml' in z.namelist() else []
        paths = {x.attrib['Id']:posixpath.normpath(posixpath.join('xl', x.attrib['Target'])).lstrip('/')
                 for x in xml('xl/_rels/workbook.xml.rels') if x.attrib.get('TargetMode') != 'External'}
        for sheet in xml('xl/workbook.xml').iter(NS+'sheet'):
            title=sheet.attrib['name']
            i=sheet.attrib[REL]
            if i not in paths or not paths[i].startswith('xl/worksheets/'):
                continue
            result={}
            for row in xml(paths[i]).iter(NS+'row'):
                n=int(row.attrib.get('r',0))
                if n<8:
                    continue
                record={}
                for c in row.findall(NS+'c'):
                    tag=c.attrib.get('t','n')
                    ref=c.attrib['r']
                    if c.find(NS+'f') is not None:
                        raise ValueError(f'{title} {ref} 含公式，请粘贴为值后导入。')
                    raw=c.findtext(NS+'v')
                    if tag=='inlineStr':
                        v=full(c)
                    elif raw is None:
                        continue
                    elif tag=='s':
                        v=shared[int(raw)]
                    elif tag=='n':
                        v=float(raw)
                        if not math.isfinite(v):
                            raise ValueError(f'{title} {ref} 数值无效。')
                        if v.is_integer():
                            v=int(v)
                    elif tag=='str':
                        v=raw
                    else:
                        raise ValueError(f'{title} {ref} 请使用纯文本或数值。')
                    record[re.sub(r'\d+$','',ref)]=v
                if record:
                    result[n]=record
            yield title,result
def loadfile(f):
    return json.loads(f.read_text(encoding='utf-8-sig'))
def update(cfg, key, value):
    obj=cfg
    parts=key.split('.')
    for p in parts[:-1]:
        obj=obj[int(p) if isinstance(obj,list) else p]
    obj[int(parts[-1]) if isinstance(obj,list) else parts[-1]]=value
def parse(file, tables):
    sheets=dict(rows_in_book(file))
    seen={}
    for tbl in tables:
        k, name=tbl['key'], tbl['name']
        if k in ['index','images','scenes']:
            continue
        if name not in sheets:
            raise ValueError('缺工作表 '+name)
        expected={r[0 if k=='notes' else 6]:r for r in tbl['rows']}
        for row,rec in sheets[name].items():
            code=rec.get('B' if k=='notes' else 'H')
            if code not in expected:
                raise ValueError(f'{name} 第 {row} 行的编号或字段路径已变更或重复。')
            item=expected.pop(code)
            if k=='notes':
                for col,field in zip('CDEF',['midi','beats','bell','harmony']):
                    seen['music.notes.'+str(int(code)-1)+'.'+field]=rec.get(col)
            else:
                if rec.get('B')!=item[0]:
                    raise ValueError(f'{name} 第 {row} 行项目名称不匹配，请保持名称和字段路径对应。')
                seen[code]=rec.get('C')
        if expected:
            raise ValueError(f'{name} 缺行 {list(expected)[:3]}')
    return seen
def current_values(tables):
    out={}
    for t in tables:
        if t['key'] in ['images','scenes','index']:
            continue
        for row in t['rows']:
            if t['key']=='notes':
                for j,k in enumerate(['midi','beats','bell','harmony']):
                    out['music.notes.'+str(row[0]-1)+'.'+k]=row[j+1]
            else:
                out[row[6]]=row[1]
    return out
def main():
    parser=argparse.ArgumentParser(description='预览或导入参数，默认只读。')
    parser.add_argument('workbook',nargs='?',type=pathlib.Path,default=ROOT/'catalog/GameTables.xlsx')
    parser.add_argument('--apply',action='store_true',help='备份配置后写入更改并重建')
    parser.add_argument('--prefer-sheet',action='store_true',help='如有冲突，以表格为准。先不加 --apply 看差异。')
    args=parser.parse_args()
    tables=json.loads(js(['tools/catalog.cjs','--describe']))
    before=loadfile(ROOT/'catalog/baseline.json')
    current=current_values(tables)
    sheet=parse(args.workbook,tables)
    if sorted(sheet)!=sorted(before) or sorted(sheet)!=sorted(current):
        raise ValueError('字段结构已改变，请重新对齐模板。')
    changes={}
    conflicts=[]
    for key,val in sheet.items():
        origin,live=before[key],current[key]
        if val is None or isinstance(val,str)!=isinstance(origin,str):
            raise ValueError('值为空或类型无效 '+key)
        if val==origin or val==live:
            continue
        if live!=origin:
            conflicts.append(key)
        print(key,repr(live),'->',repr(val))
        changes[key]=val
    if conflicts and not args.prefer_sheet:
        raise ValueError('两边均有修改 '+', '.join(conflicts)+'。请核对后决定是否加 --prefer-sheet。')
    if not changes:
        print('没有需要写入的修改。已核对 %d 个值。'%len(sheet));return
    saved={f.stem:f.read_bytes() for f in CONFIG.glob('*.json')}
    cfg={k:json.loads(v.decode('utf-8-sig')) for k,v in saved.items()}
    for key,val in changes.items():
        update(cfg,key,val)
    groups=sorted(set(k.split('.')[0] for k in changes))
    if 'cats' in groups:
        print('模型参数有变动，请核对猫咪边界，并按美术手册更新 AO 和兼容图集。')
    with tempfile.TemporaryDirectory(prefix='pianpian-check-') as td:
        for k,obj in cfg.items():
            (pathlib.Path(td)/(k+'.json')).write_text(json.dumps(obj,ensure_ascii=False,indent=2)+'\n',encoding='utf8',newline='\n')
        js(['-e',"const S=require('./tools/settings.cjs');require('./tools/build.cjs').assemble(S.load(process.argv[1]))"],td)
        if not args.apply:
            print('预检通过，共 %d 项。尚未写入，确认后加 --apply。'%len(changes));return
        backup=ROOT/'.aitest'/('backup-'+datetime.datetime.now().strftime('%Y%m%d-%H%M%S-%f'))
        if any((CONFIG/(k+'.json')).read_bytes()!=v for k,v in saved.items()):
            raise ValueError('预检期间配置发生变化，请重新预检。')
        shutil.copytree(CONFIG,backup)
        try:
            for k in groups:
                fname=k+'.json'
                tmp=CONFIG/(fname+'.writing')
                shutil.copyfile(pathlib.Path(td)/fname,tmp)
                tmp.replace(CONFIG/fname)
            js(['tools/build.cjs'])
            js(['tools/catalog.cjs'])
        except Exception:
            for k in groups:
                (CONFIG/(k+'.json')).write_bytes(saved[k])
            js(['tools/build.cjs'])
            js(['tools/catalog.cjs'])
            raise
        print('已应用并重建。备份位置',backup.relative_to(ROOT))
if __name__=='__main__':
    try:
        main()
    except Exception as e:
        sys.exit('导入停止。'+str(e))

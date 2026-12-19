# Subset the open-source fonts to the characters actually used in the game.
from fontTools.ttLib import TTFont
from fontTools import subset
import pathlib as pl, re
here = pl.Path(__file__).parent.parent.resolve()
sample = ''.join((here/'src'/s).read_text('utf-8') for s in ['page.html','main.js','score.js','design.css','effects.js','sparks.js','song.js'])
chars = ''.join(sorted(set(re.sub(r"[^\u3000-\u9fff\uff01-\uff63\u00B7\u2014\u2018\u2019\u201c\u201d\u2026\u00B0\u00D7]",'',sample))))+'1234567890'
extra = (here/'config/story.json').read_text('utf-8')+(here/'config/journey.json').read_text('utf-8')
chars = ''.join(sorted(set(chars + ''.join(re.findall(r'[\u3000-\u9fff\uff01-\uff63]',extra)))))
for name in ['ZCOOLKuaiLe','MaShanZheng']:
    font=TTFont(here/'art'/'fonts'/f'{name}.ttf', recalcTimestamp=False)
    if name=='MaShanZheng': chars='贾翩生日快乐星'
    options = subset.Options()
    options.name_IDs = [0,1,2,3,4,5,6,13,14]
    options.drop_tables += ['DSIG']
    missing = [g for g in chars if ord(g) not in font.getBestCmap()]
    s = subset.Subsetter(options=options)
    s.populate(text=chars)
    s.subset(font)
    for row in font["name"].names:
        if row.nameID in [1,3,4,6]:
            row.string=('Oasis-'+name).encode(row.getEncoding())
    font.flavor="woff2"
    font.save(here/'art'/'fonts'/f'{name}.woff2')
    print(f'{name}: {len(chars)} characters. Using system fallback for', ''.join(missing))

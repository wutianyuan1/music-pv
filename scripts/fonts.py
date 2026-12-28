"""Build the film's self-contained font subsets. Requires fonttools and brotli."""
import re
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools import subset
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.recordingPen import DecomposingRecordingPen

root = Path(__file__).resolve().parents[1]
target = root / 'src/data'
names = re.search(r"export const mansions='([^']+)'", (root/'src/astrolabe.ts').read_text()).group(1)
ui = '吹梦到西洲图画壁入播放暂停西洲梦静音切换歌词全屏退出隐藏显示控制栏进度调节音量回到开头案印题记书绘月琴曲演唱作词云水光江海更漏松香大漠琉璃金楼墨尽飞白二十八宿鲲鲸甲乙丙丁羽赤道一卷万象归山河岁时四季金石山水纸本设色西洲之印声相思星汉长明丙午仲秋终青龙朱雀白虎玄武辰天北极夜春秋情一物事人念'
# Preserve the existing glyph sets outside the astrolabe.
letters = (root/'lyrics.lrc').read_text() + ui + names.translate(str.maketrans('虛婁畢參張軫','虚娄毕参张轸'))
chars = set(x for x in letters if '\u4e00' <= x <= '\u9fff')
for source, family, weight, need in [
    ('ma-shan-zheng','XizhouKai',400,chars),
    ('zhi-mang-xing','XizhouCao',400,set(ui)),
    ('noto-serif-sc','XizhouSong',500,chars | set('終風')),
]:
    folder = root/'node_modules/@fontsource'/source/'files'
    base = f'{source}-chinese-simplified-{weight}-normal'
    order = ['.notdef']
    glyphs = {'.notdef':TTGlyphPen(None).glyph()}
    metrics = {'.notdef':(1000,0)}
    cmap = {}
    orig = TTFont(folder/(base+'.woff2'))
    for path in [folder/(base+'.woff2'),*sorted(folder.glob(base+'-*.woff2'))]:
        f = TTFont(path)
        index = f.getBestCmap()
        todo = sorted(need.intersection(map(chr,index)) - set(map(chr,cmap)))
        if not todo:
            continue
        table = f.getGlyphSet()
        for c in todo:
            name = 'uni%04X' % ord(c)
            old = index[ord(c)]
            pen = DecomposingRecordingPen(table)
            table[old].draw(pen)
            output = TTGlyphPen(None)
            pen.replay(output)
            order.append(name)
            cmap[ord(c)] = name
            metrics[name] = f['hmtx'][old]
            glyphs[name] = output.glyph()
        if len(cmap) == len(need):
            break
    fb = FontBuilder(orig['head'].unitsPerEm,isTTF=True)
    fb.setupGlyphOrder(order)
    fb.setupCharacterMap(cmap)
    fb.setupGlyf(glyphs)
    fb.setupHorizontalMetrics(metrics)
    asc, desc = orig['hhea'].ascent, orig['hhea'].descent
    fb.setupHorizontalHeader(ascent=asc,descent=desc)
    fb.setupNameTable(dict(familyName=family,styleName='Regular',psName=family,fullName=family,
                           copyright=orig['name'].getDebugName(0) or '',licenseDescription='SIL Open Font License 1.1'))
    fb.setupOS2(sTypoAscender=asc,sTypoDescender=desc,usWinAscent=asc,usWinDescent=-desc)
    fb.setupPost()
    fb.font.flavor='woff2'
    fb.save(target/(family+'.woff2'))
    print(family,len(cmap),'missing:', ''.join(need-set(map(chr,cmap))) or 'none')

# Keep the entire ring in one traditional hand. Ma Shan Zheng lacks six of the names.
stars = target/'XizhouXingkai.woff2'
collection = next(Path('/System/Library/AssetsV2').glob('com_apple_MobileAsset_Font*/*/AssetData/Xingkai.ttc'), None)
if collection:
    font = TTFont(collection, fontNumber=1)  # STXingkaiTC-Bold
    options = subset.Options()
    options.drop_tables += ['morx','feat','meta']
    cut = subset.Subsetter(options)
    cut.populate(text=names)
    cut.subset(font)
    font.flavor = 'woff2'
    font.save(stars)
cmap = TTFont(stars).getBestCmap()
missing = ''.join(c for c in names if ord(c) not in cmap)
print('XizhouXingkai',len(names)-len(missing),'missing:', missing or 'none')
if missing:
    raise ValueError('Missing lunar mansions: '+missing)

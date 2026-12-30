"""Build the game, or refresh only its UI using the assets in this checkout."""
import argparse
import hashlib
import io
from pathlib import Path
import shutil

TOOLS = Path(__file__).resolve().parents[1]


def stamp(data):
    return hashlib.sha256(data).hexdigest()[:12]


def put(out, name, data, ext):
    name = f'{name}.{stamp(data)}.{ext}'
    (out / name).write_bytes(data)
    return name


def existing(out, name, ext):
    path, = out.glob(f'{name}.*.{ext}')
    expected = f'{name}.{stamp(path.read_bytes())}.{ext}'
    if path.relative_to(out).as_posix() != expected:
        raise ValueError(f'Incorrect hash for {path}')
    return expected


def pixel_font(src, out):
    from fontTools import subset
    from fontTools.ttLib import TTFont

    chars = set(chr(c) for c in range(32, 127)) | set('×·…—“”‘’！？，。：；（）《》、　←→')
    for path in [*src.glob('*.html'), *src.glob('*.js')]:
        chars.update(path.read_text(encoding='utf-8'))
    font = TTFont('fusion/fusion-pixel-12px-proportional-zh_hans.ttf.woff2')
    options = subset.Options()
    options.layout_features = ['*']
    options.name_IDs = ['*']
    sub = subset.Subsetter(options)
    sub.populate(text=''.join(sorted(chars)))
    sub.subset(font)
    for record in font['name'].names:
        if record.nameID in (1, 4, 16):
            record.string = 'LuccaPixel'
        elif record.nameID in (3, 6):
            record.string = 'LuccaPixel-Regular'
    font.flavor = 'woff2'
    buffer = io.BytesIO()
    font.save(buffer)
    shutil.copy('fusion/OFL.txt', out / 'fonts/OFL-fusion.txt')
    return put(out, 'fonts/pixel', buffer.getvalue(), 'woff2')


def build(ui_only):
    src = TOOLS / 'src'
    out = TOOLS.parents[1] / 'www/pinyin' if ui_only else Path('site/pinyin')
    assets = {'DATA': ('data', 'js'), 'CHARS': ('chars', 'js'), 'PIXEL': ('fonts/pixel', 'woff2')}
    if ui_only:
        files = {key: existing(out, *asset) for key, asset in assets.items()}
    else:
        (out / 'fonts').mkdir(parents=True, exist_ok=True)
        files = {
            'DATA': put(out, 'data', Path('build_data.js').read_bytes(), 'js'),
            'CHARS': put(out, 'chars', Path('chars_data.js').read_bytes(), 'js'),
            'PIXEL': pixel_font(src, out),
        }
    files['CSS'] = put(out, 'app', (src / 'app.css').read_bytes(), 'css')
    files['JS'] = put(out, 'app', (src / 'app.js').read_bytes(), 'js')
    html = (src / 'index.html').read_text(encoding='utf-8')
    for key, name in files.items():
        html = html.replace('{{' + key + '}}', name)
    (out / 'index.html').write_text(html, encoding='utf-8')
    # Retire only superseded generated assets, after writing the new entry.
    managed = [('app', 'css'), ('app', 'js')]
    if not ui_only:
        managed.extend(assets.values())
    for name, ext in managed:
        for path in out.glob(f'{name}.{"[0-9a-f]" * 12}.{ext}'):
            if path.relative_to(out).as_posix() not in files.values():
                path.unlink()
    print(*files.values())


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--ui-only', action='store_true', help='reuse checked-in data, characters and pixel font')
    build(parser.parse_args().ui_only)

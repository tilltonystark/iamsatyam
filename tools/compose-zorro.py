"""Builds the composed Zorro case-study masters from the raw Figma exports in
media-src/case-studies/zorro-src/ (Zorro design file UiJzih0gTpxRHUAvuJpe1b).
Run: python3 tools/compose-zorro.py, then npm run images."""
from PIL import Image
SRC = 'media-src/case-studies/zorro-src/'
OUT = 'media-src/case-studies/'
WELL = (237, 237, 237)  # --bg-sunken

def load(n): return Image.open(SRC + n).convert('RGB')

def crop_to(img, ratio, align='top'):
    """Crop to width/height ratio, keeping full width (or full height)."""
    w, h = img.size
    if w / h > ratio:
        nw = round(h * ratio); x = (w - nw) // 2
        return img.crop((x, 0, x + nw, h))
    nh = round(w / ratio); y = 0 if align == 'top' else (h - nh) // 2
    return img.crop((0, y, w, y + nh))

def in_well(img, size, pad):
    """Centre a UI card on the sunken well, never enlarging it."""
    W, H = size
    s = min((W - 2 * pad) / img.width, (H - 2 * pad) / img.height, 1)
    card = img.resize((round(img.width * s), round(img.height * s)), Image.LANCZOS)
    c = Image.new('RGB', size, WELL)
    c.paste(card, ((W - card.width) // 2, (H - card.height) // 2))
    return c

def save(img, name, size):
    img.resize(size, Image.LANCZOS).save(OUT + name + '@3x.png'); print(name, size)

# Evidence: the B7 bug detail, expected vs actual above the recording and timeline.
e = load('b7-detail.png').crop((0, 0, 2000, 500))  # stop above the recording
save(e, 'zorro-evidence', (2358, round(2358 * 500 / 2000)))

# Bulk selection: drop the review caption and outer padding of the T3.8 board.
b = load('t3-8-bulk.png'); s = b.width / 1440
b = b.crop((round(21 * s), round(77 * s), b.width - round(21 * s), b.height - round(21 * s)))
save(b, 'zorro-bulk', (2358, round(2358 * b.height / b.width)))

# Small states, one half-width tile each (385 x 241).
tile = (1155, 723)
# 2x exports of 1440 x 900 screens; zoom into the message (960 x 601 at 1x).
save(in_well(load('t2-empty.png').crop((1100, 540, 2380, 1342)), tile, 60), 'zorro-state-empty', tile)
save(crop_to(load('suite-empty.png'), 1155 / 723, 'centre'), 'zorro-state-suite', tile)
n = load('t3-2-no-results.png'); s = n.width / 696
n = n.crop((round(21 * s), round(77 * s), n.width - round(21 * s), n.height - round(21 * s)))
save(in_well(n, tile, 60), 'zorro-state-no-results', tile)
save(in_well(load('b9-run-failed.png').crop((430, 540, 1710, 1342)), tile, 60), 'zorro-state-run-failed', tile)

# Before / after (385 x 440 each).
half = (1155, 1320)
save(crop_to(load('b7-findings.png'), 385 / 440), 'zorro-report-before', half)
# After: the product-area report frame, exported on its own at ~3x (884 px wide) by Satyam.
save(crop_to(load('report-after.png'), 385 / 440), 'zorro-report-after', half)

# Motion: stage illustrations beside the input-needed card (its own message and action).
save(load('stage-illustrations.png'), 'zorro-stages', half)
c = load('credentials.png')
box = Image.eval(c.convert('L'), lambda v: 255 if v > 200 else 0).getbbox()  # drop the dark backdrop
c = c.crop(box)
for cx, cy in ((0, 0), (c.width - 40, 0), (0, c.height - 40), (c.width - 40, c.height - 40)):
    for x in range(cx, cx + 40):  # the backdrop shows in the card's rounded corners
        for y in range(cy, cy + 40):
            if sum(c.getpixel((x, y))) < 300: c.putpixel((x, y), WELL)
save(in_well(c, half, 60), 'zorro-credentials', half)

# Working vs waiting (385 x 268 each).
pair = (1155, 804)
save(crop_to(load('activity-log.png'), 1155 / 804), 'zorro-agent-working', pair)
save(load('agent-input-panel.png'), 'zorro-agent-input', pair)  # Website file crop: activity panel paused on Waiting

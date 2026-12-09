"""產生原創 SVG 貼紙（Y2K、手繪塗鴉、像素三種風格），版權屬於本專案，可自由使用。
用法：python3 tools/make_stickers.py <輸出資料夾>
"""
import math, random, sys, os

OUT = sys.argv[1] if len(sys.argv) > 1 else 'public/stickers'
INK = '#2a2440'

def save(style, name, body, vb='0 0 100 100'):
    os.makedirs(f'{OUT}/{style}', exist_ok=True)
    with open(f'{OUT}/{style}/{name}.svg', 'w', encoding='utf-8') as f:
        f.write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}">{body}</svg>')

# ───────── Y2K：鉻金屬、全像、閃光 ─────────
def grad(id_, stops, x2=1, y2=1):
    s = ''.join(f'<stop offset="{o}" stop-color="{c}"/>' for o, c in stops)
    return f'<linearGradient id="{id_}" x1="0" y1="0" x2="{x2}" y2="{y2}">{s}</linearGradient>'

CHROME = [(0, '#ffffff'), (0.35, '#c7d0e8'), (0.5, '#8d97b5'), (0.62, '#eef2ff'), (1, '#9aa6c8')]
HOLO = [(0, '#ffd6f5'), (0.3, '#c8b6ff'), (0.6, '#a6f0ff'), (1, '#fff3b0')]
PINK = [(0, '#fff0fa'), (0.5, '#ff8fd0'), (1, '#ff4fa8')]

def sparkle(cx, cy, r, k=0.12):
    a = r * k
    return (f'M{cx},{cy-r} Q{cx+a},{cy-a} {cx+r},{cy} Q{cx+a},{cy+a} {cx},{cy+r} '
            f'Q{cx-a},{cy+a} {cx-r},{cy} Q{cx-a},{cy-a} {cx},{cy-r}Z')

def star(cx, cy, R, r, n=5, rot=-90):
    pts = []
    for i in range(n * 2):
        ang = math.radians(rot + i * 180 / n)
        rr = R if i % 2 == 0 else r
        pts.append(f'{cx + rr*math.cos(ang):.1f},{cy + rr*math.sin(ang):.1f}')
    return 'M' + ' L'.join(pts) + 'Z'

def heart_path(cx, cy, s):
    return (f'M{cx},{cy+s*0.9} C{cx-s*1.3},{cy+s*0.1} {cx-s*1.1},{cy-s*0.95} {cx},{cy-s*0.35} '
            f'C{cx+s*1.1},{cy-s*0.95} {cx+s*1.3},{cy+s*0.1} {cx},{cy+s*0.9}Z')

def y2k():
    o = f'stroke="{INK}" stroke-width="2.5" stroke-linejoin="round"'
    save('y2k', 'chrome-sparkle', f'<defs>{grad("g",CHROME)}</defs><path d="{sparkle(50,50,46)}" fill="url(#g)" {o}/>')
    save('y2k', 'holo-sparkle', f'<defs>{grad("g",HOLO)}</defs><path d="{sparkle(50,50,46,0.18)}" fill="url(#g)" {o}/>')
    save('y2k', 'sparkle-trio', f'<defs>{grad("g",CHROME)}{grad("h",HOLO)}</defs>'
         f'<path d="{sparkle(38,56,34)}" fill="url(#g)" {o}/><path d="{sparkle(76,22,18)}" fill="url(#h)" {o}/><path d="{sparkle(78,78,12)}" fill="url(#h)" {o}/>')
    save('y2k', 'holo-star', f'<defs>{grad("g",HOLO)}</defs><path d="{star(53,55,44,20)}" fill="{INK}"/><path d="{star(50,52,44,20)}" fill="url(#g)" {o}/>')
    save('y2k', 'chrome-star', f'<defs>{grad("g",CHROME,0,1)}</defs><path d="{star(50,54,46,22)}" fill="url(#g)" {o}/><path d="M38,30 L44,40" stroke="#fff" stroke-width="4" stroke-linecap="round"/>')
    save('y2k', 'chrome-heart', f'<defs>{grad("g",CHROME)}</defs><path d="{heart_path(50,48,38)}" fill="url(#g)" {o}/><ellipse cx="34" cy="34" rx="7" ry="4" fill="#fff" transform="rotate(-35 34 34)"/>')
    save('y2k', 'pink-heart', f'<defs>{grad("g",PINK)}</defs><path d="{heart_path(50,48,38)}" fill="url(#g)" {o}/><path d="{sparkle(74,26,12)}" fill="#fff" {o}/>')
    save('y2k', 'starburst-new', f'<path d="{star(50,50,48,36,14)}" fill="#ff4fa8" {o}/><text x="50" y="58" text-anchor="middle" font-family="Arial Black,Arial" font-weight="900" font-size="24" fill="#fff" stroke="{INK}" stroke-width="1.2">NEW!</text>')
    save('y2k', 'smiley', f'<circle cx="50" cy="50" r="44" fill="#ffe14d" {o}/><ellipse cx="37" cy="40" rx="5" ry="9" fill="{INK}"/><ellipse cx="63" cy="40" rx="5" ry="9" fill="{INK}"/><path d="M28,58 Q50,82 72,58" fill="none" stroke="{INK}" stroke-width="4" stroke-linecap="round"/>')
    save('y2k', 'butterfly', f'<defs>{grad("g",HOLO)}</defs><g {o} fill="url(#g)"><path d="M50,50 C30,10 4,20 10,42 C14,56 36,56 50,50Z"/><path d="M50,50 C70,10 96,20 90,42 C86,56 64,56 50,50Z"/><path d="M50,52 C34,60 18,80 32,88 C42,92 48,72 50,52Z"/><path d="M50,52 C66,60 82,80 68,88 C58,92 52,72 50,52Z"/></g><path d="M50,30 L50,78" stroke="{INK}" stroke-width="4" stroke-linecap="round"/>')
    petals = ''.join(f'<ellipse cx="50" cy="24" rx="11" ry="20" fill="#fff" {o} transform="rotate({i*45} 50 50)"/>' for i in range(8))
    save('y2k', 'daisy', petals + f'<circle cx="50" cy="50" r="13" fill="#ffcf3f" {o}/>')
    save('y2k', 'planet', f'<defs>{grad("g",HOLO)}</defs><circle cx="50" cy="50" r="28" fill="url(#g)" {o}/><ellipse cx="50" cy="54" rx="46" ry="12" fill="none" stroke="{INK}" stroke-width="2.5" transform="rotate(-15 50 54)"/><path d="{sparkle(84,18,9)}" fill="#fff" {o}/>')
    save('y2k', 'lightning', f'<path d="M58,4 L22,56 L46,56 L38,96 L80,40 L54,40 Z" fill="#fff04d" {o}/>')
    save('y2k', 'cherries', f'<path d="M34,64 Q46,30 66,12 M66,12 Q70,40 68,62" fill="none" stroke="{INK}" stroke-width="3"/><circle cx="32" cy="70" r="16" fill="#ff3d6e" {o}/><circle cx="68" cy="68" r="16" fill="#ff3d6e" {o}/><circle cx="27" cy="64" r="4" fill="#fff"/><circle cx="63" cy="62" r="4" fill="#fff"/>')

# ───────── 手繪塗鴉：抖動線條＋錯位色塊（risograph 感） ─────────
def wobble(points, rnd, amp=1.6, closed=True):
    pts = [(x + rnd.uniform(-amp, amp), y + rnd.uniform(-amp, amp)) for x, y in points]
    d = f'M{pts[0][0]:.1f},{pts[0][1]:.1f} ' + ' '.join(f'L{x:.1f},{y:.1f}' for x, y in pts[1:])
    return d + (' Z' if closed else '')

def sample(fn, n=48):
    return [fn(i / n) for i in range(n)]

def doodle(name, outline, fill, extra='', closed=True, seed=1):
    rnd = random.Random(seed)
    body = f'<path d="{wobble(outline, rnd, 1.0, closed)}" fill="{fill}" transform="translate(4 4)"/>' if fill else ''
    for k in range(2):  # 描兩次：手繪感
        body += f'<path d="{wobble(outline, rnd, 1.4, closed)}" fill="none" stroke="{INK}" stroke-width="{2.6 - k*0.9}" stroke-linecap="round" stroke-linejoin="round"/>'
    save('doodle', name, body + extra)

def doodles():
    st = lambda R, r, n=5: [((50 + (R if i % 2 == 0 else r) * math.cos(math.radians(-90 + i * 180 / n))), (50 + (R if i % 2 == 0 else r) * math.sin(math.radians(-90 + i * 180 / n)))) for i in range(n * 2)]
    doodle('star', st(42, 18), '#ffd84d')
    doodle('heart', sample(lambda t: (50 + 30 * (16 * math.sin(2*math.pi*t) ** 3) / 16, 46 - 30 * (13 * math.cos(2*math.pi*t) - 5 * math.cos(4*math.pi*t) - 2 * math.cos(6*math.pi*t) - math.cos(8*math.pi*t)) / 16), 60), '#ff8fa3', seed=2)
    doodle('flower', sample(lambda t: (50 + (30 + 12 * math.cos(12 * math.pi * t)) * math.cos(2*math.pi*t), 50 + (30 + 12 * math.cos(12 * math.pi * t)) * math.sin(2*math.pi*t)), 90), '#b9a6ff', f'<circle cx="50" cy="50" r="9" fill="#ffd84d" stroke="{INK}" stroke-width="2"/>', seed=3)
    rays = ''.join(f'<path d="M{50+30*math.cos(a):.1f},{50+30*math.sin(a):.1f} L{50+44*math.cos(a):.1f},{50+44*math.sin(a):.1f}" stroke="{INK}" stroke-width="2.6" stroke-linecap="round"/>' for a in [i * math.pi / 5 for i in range(10)])
    doodle('sun', sample(lambda t: (50 + 22 * math.cos(2*math.pi*t), 50 + 22 * math.sin(2*math.pi*t))), '#ffb347', rays, seed=4)
    doodle('cloud', sample(lambda t: (50 + (34 + 6 * math.cos(10*math.pi*t)) * math.cos(2*math.pi*t), 52 + (20 + 5 * math.cos(10*math.pi*t)) * math.sin(2*math.pi*t)), 80), '#a6d8ff', seed=5)
    doodle('moon', sample(lambda t: (50 + 36 * math.cos(math.pi*(0.5 + 2*t)), 50 + 36 * math.sin(math.pi*(0.5 + 2*t))) if t < 0.5 else (60 + 26 * math.cos(math.pi*(1.5 - 2*(t-0.5))), 50 + 28 * math.sin(math.pi*(1.5 - 2*(t-0.5)))), 60), '#fff1a8', seed=6)
    doodle('sparkle', [(50, 8), (56, 44), (92, 50), (56, 56), (50, 92), (44, 56), (8, 50), (44, 44)], '#9be7d8', seed=7)
    doodle('swirl', sample(lambda t: (50 + 38 * t * math.cos(6*math.pi*t), 50 + 38 * t * math.sin(6*math.pi*t)), 70), None, closed=False, seed=8)
    doodle('gift', [(18, 40), (82, 40), (82, 88), (18, 88)], '#ff8fa3', f'<path d="M50,40 L50,88 M14,40 L86,40 M50,40 C36,18 22,30 50,40 C64,18 78,30 50,40" fill="none" stroke="{INK}" stroke-width="2.4" stroke-linecap="round"/>', seed=9)
    flake = ''.join(f'<path d="M50,50 L{50+40*math.cos(a):.1f},{50+40*math.sin(a):.1f} M{50+26*math.cos(a)+8*math.cos(a+1.2):.1f},{50+26*math.sin(a)+8*math.sin(a+1.2):.1f} L{50+26*math.cos(a):.1f},{50+26*math.sin(a):.1f} L{50+26*math.cos(a)+8*math.cos(a-1.2):.1f},{50+26*math.sin(a)+8*math.sin(a-1.2):.1f}" fill="none" stroke="{INK}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>' for a in [i * math.pi / 3 for i in range(6)])
    save('doodle', 'snowflake', f'<circle cx="54" cy="54" r="30" fill="#cfeaff"/>' + flake)
    doodle('smile', sample(lambda t: (50 + 40 * math.cos(2*math.pi*t), 50 + 40 * math.sin(2*math.pi*t))), '#ffe066', f'<circle cx="38" cy="42" r="4" fill="{INK}"/><circle cx="62" cy="42" r="4" fill="{INK}"/><path d="M34,60 Q50,74 66,60" fill="none" stroke="{INK}" stroke-width="3" stroke-linecap="round"/>', seed=10)
    doodle('arrow', [(10, 70), (30, 48), (52, 60), (78, 30)], None, f'<path d="M64,28 L80,28 L78,44" fill="none" stroke="{INK}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>', closed=False, seed=11)

# ───────── 像素：16×16 彩色點陣 ─────────
PIX = {
    'heart': ('....RR...RR.....|...RWRR.RRRR....|..RWRRRRRRRRR...|..RRRRRRRRRRR...|..RRRRRRRRRRR...|...RRRRRRRRR....|....RRRRRRR.....|.....RRRRR......|......RRR.......|.......R........', {'R': '#ff4f7b', 'W': '#ffffff'}),
    'star': ('.......Y........|......YYY.......|......YYY.......|.YYYYYYWYYYYY...|..YYYYYYYYYYY...|....YYYYYYY.....|....YYYYYYY.....|...YYYY.YYYY....|...YYY...YYY....|..YY.......YY...', {'Y': '#ffd23f', 'W': '#ffffff'}),
    'sparkle': ('......P.........|......P.........|.....PWP........|.PPPPWWWPPPP....|.....PWP........|......P.........|......P.......C.|.............CWC|..............C.', {'P': '#c58bff', 'W': '#ffffff', 'C': '#62e0ff'}),
    'mushroom': ('.....RRRRRR.....|...RRWWRRRRRR...|..RRWWWRRRWWRR..|..RRRRRRRRWWRR..|.RRWWRRRRRRRRRR.|.RRWWRRRRRRWWRR.|..RRRRRRRRRRRR..|.....WWWWWW.....|.....WKWWKW.....|.....WWWWWW.....|......WWWW......', {'R': '#ff5a5a', 'W': '#fff6e8', 'K': '#2a2440'}),
    'cat': ('..K.........K...|..KK.......KK...|..KOK.....KOK...|..KOOKKKKKOOK...|..KOOOOOOOOOK...|..KOKOOOOKOOK...|..KOOOOPOOOOK...|..KOOOKOKOOOK...|...KOOOOOOOK....|....KKKKKKK.....', {'K': '#2a2440', 'O': '#ffb26b', 'P': '#ff7aa8'}),
    'gift': ('......R..R......|.....R.RR.R.....|......RRRR......|..GGGGGRRGGGGG..|..GGGGGRRGGGGG..|..RRRRRRRRRRRR..|...GGGGRRGGGG...|...GGGGRRGGGG...|...GGGGRRGGGG...|...GGGGRRGGGG...|...GGGGRRGGGG...', {'R': '#ff4f7b', 'G': '#3fbf7f'}),
    'snowflake': ('.......B........|.....B.B.B......|......BBB.......|..B....B....B...|...B...B...B....|BBBBBBBWBBBBBBB.|...B...B...B....|..B....B....B...|......BBB.......|.....B.B.B......|.......B........', {'B': '#6cc4ff', 'W': '#ffffff'}),
    'cloud': ('................|.....WWWW.......|....WWWWWW.WW...|..WWWWWWWWWWWW..|.WWWWWWWWWWWWWW.|.WWWWWWWWWWWWWW.|..LLLLLLLLLLLL..', {'W': '#ffffff', 'L': '#bcd6ff'}),
}

def pixels():
    for name, (art, pal) in PIX.items():
        rows = art.split('|')
        rects = ''
        for y, row in enumerate(rows):
            for x, ch in enumerate(row):
                if ch in pal:
                    rects += f'<rect x="{x}" y="{y + (16 - len(rows)) // 2}" width="1.02" height="1.02" fill="{pal[ch]}"/>'
        save('pixel', name, f'<g shape-rendering="crispEdges">{rects}</g>', '0 0 16 16')

y2k(); doodles(); pixels()
print('done')

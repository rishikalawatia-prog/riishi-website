#!/usr/bin/env python3
"""Render a branded LinkedIn infographic (1080x1350 PNG) from a JSON spec.

Usage: python3 render.py spec.json out.png

Spec fields:
  brand:    "riishi" | "dbbs" | "aafina" | "futureyou" | "skilligen"
  layout:   "steps" | "checklist" | "compare" | "statement"
  kicker:   short label above the title (optional), e.g. "OPERATIONS LESSON"
  title:    headline, max ~60 characters
  subtitle: one line under the title (optional)
  items:    steps/checklist: list of {"head": "...", "text": "..."} (3-5 items)
            compare: {"left": {"label": "...", "points": [...]}, "right": {"label": "...", "points": [...]}}
            statement: list with one {"head": "big statement", "text": "supporting line"}
  cta:      closing line in the footer (optional), e.g. "Take the free Health Check"
  size:     "portrait" (1080x1350, LinkedIn / Instagram / Facebook feed, default) |
            "square" (1080x1080) | "story" (1080x1920, Instagram / Facebook / WhatsApp story)
Everything (logos, fonts) is local, so it works without network access.
"""
import base64, html, json, pathlib, sys

HERE = pathlib.Path(__file__).resolve().parent


def data_uri(name, mime, folder='logos'):
    return 'data:%s;base64,%s' % (mime, base64.b64encode((HERE / folder / name).read_bytes()).decode())


SIZES = {'portrait': (1080, 1350), 'square': (1080, 1080), 'story': (1080, 1920)}


def brand_fonts():
    """FutureYou brand kit fonts (Fraunces headings, Inter text), embedded so renders match the kit anywhere."""
    css = "@font-face{font-family:'Fraunces';font-weight:400 800;src:url(%s) format('woff2')}" % data_uri('Fraunces-SemiBold.woff2', 'font/woff2', 'fonts')
    for w, n in ((400, 'Regular'), (600, 'SemiBold'), (700, 'Bold'), (800, 'ExtraBold')):
        css += "@font-face{font-family:'Inter';font-weight:%d;src:url(%s) format('opentype')}" % (w, data_uri('Inter-%s.otf' % n, 'font/otf', 'fonts'))
    return css


BRANDS = {
    'riishi': dict(
        bg='#0B1A3A', panel='rgba(255,255,255,.05)', line='rgba(255,255,255,.12)', text='#FFFFFF', muted='#B9C4DA',
        accent='#7CD65C', accent_text='#0B1A3A', num_bg='#7CD65C', num_text='#0B1A3A', head_font='Montserrat',
        header='<img class="mark" src="{m}"><div class="who"><b>Riishi Kalawatia</b><span>Operations &amp; Strategy</span></div>',
        logo=('riishi-mark-white.svg', 'image/svg+xml'), site='riishikalawatia.com',
        backdrop='radial-gradient(900px 600px at 90% -10%, rgba(124,214,92,.18), transparent 60%), radial-gradient(700px 500px at -10% 110%, rgba(124,214,92,.10), transparent 60%)'),
    'dbbs': dict(
        bg='#FFFFFF', panel='#F3F7FF', line='#DCE6FB', text='#0E1E4A', muted='#4A5A80',
        accent='#1D4ED8', accent_text='#FFFFFF', num_bg='linear-gradient(135deg,#6EE7A0,#1D4ED8)', num_text='#FFFFFF', head_font='Montserrat',
        header='<img class="wordmark" src="{m}"><div class="who light"><span>Data Brilliance Business Solutions</span></div>',
        logo=('dbbs-white.png', 'image/png'), site='dbbsgroup.com',
        band='linear-gradient(100deg,#8EE6A0 0%,#3B82F6 55%,#1D4ED8 100%)', backdrop='none'),
    'aafina': dict(
        bg='#0B1B33', panel='rgba(255,255,255,.05)', line='rgba(255,255,255,.12)', text='#FFFFFF', muted='#C2CAD8',
        accent='#E8792B', accent_text='#FFFFFF', num_bg='#E8792B', num_text='#FFFFFF', head_font='Inter',
        header='<img class="mark" src="{m}"><div class="who"><b style="letter-spacing:.14em;font-family:Inter,sans-serif;font-weight:600">AAFINA</b><span style="letter-spacing:.2em">Technologies</span></div>',
        logo=('aafina-mark.svg', 'image/svg+xml'), site='aafinatech.com',
        backdrop='radial-gradient(900px 600px at 95% -10%, rgba(232,121,43,.18), transparent 60%)'),
    'futureyou': dict(  # FutureYou Brand Kit v1.0: teal leads, clay used sparingly, warm cream
        bg='#FAF6F0', panel='#FFFDF9', line='#E8DDCC', text='#1F2A2A', muted='#4A5552',
        accent='#2575FD', accent_text='#FFFFFF', num_bg='#2575FD', num_text='#FFFFFF', head_font='Fraunces',
        head_weight=600, accent2='#FC5A3B', fonts=True, fy_colours=True,
        header='<img class="mark" src="{m}"><div class="who"><b style="color:#1F2A2A;font-family:Fraunces,Georgia,serif;font-weight:600;font-size:40px;letter-spacing:-.03em">Future<span class="fyg" style="display:inline;font-size:40px;letter-spacing:-.03em;text-transform:none;margin:0">You</span></b><span style="color:#2575FD;font-size:15px;font-weight:800;letter-spacing:.14em">Human Readiness Layer &bull; Skilligen&trade; HDI</span></div>',
        logo=('futureyou-mark.png', 'image/png'), site='futureyou.global',
        backdrop='radial-gradient(900px 600px at 100% -10%, rgba(37,117,253,.08), transparent 60%), radial-gradient(700px 500px at -10% 110%, rgba(252,125,25,.08), transparent 60%)'),
    'skilligen': dict(  # Skilligen HDI brand (skilligenhdi.com): slate dark #0B1120, gold #C5A059, logo mark magenta/blue/yellow
        bg='#0B1120', panel='rgba(255,255,255,.035)', line='rgba(197,160,89,.22)', text='#FFFFFF', muted='#C1C6DB',
        accent='#C5A059', accent_text='#0B1120', num_bg='#C5A059', num_text='#0B1120', head_font='Fraunces',
        head_weight=600, fonts=True, sk_style=True,
        header='<img class="mark" src="{m}"><div class="who"><b style="font-family:Inter,sans-serif;font-weight:800;font-size:34px;letter-spacing:.12em;color:#fff">SKILLIGEN<sup style="font-size:.45em;font-weight:700;letter-spacing:0;vertical-align:super">&trade;</sup> <span style="display:inline;font-size:34px;font-weight:400;letter-spacing:.08em;color:#C5A059;text-transform:none;margin:0">HDI</span></b><span style="font-size:15px;font-weight:600;letter-spacing:.22em;color:#C1C6DB">Intent &middot; Clarity &middot; Consistency &middot; Trust</span></div>',
        logo=('skilligen-mark.svg', 'image/svg+xml'), site='skilligenhdi.com',
        backdrop='radial-gradient(rgba(255,255,255,.05) 1px, transparent 1.4px) 0 0/26px 26px, radial-gradient(900px 650px at 100% -5%, rgba(96,86,240,.20), transparent 60%), radial-gradient(700px 500px at -10% 110%, rgba(197,160,89,.10), transparent 60%)'),
}

CHECK = '<svg viewBox="0 0 24 24" width="30" height="30"><circle cx="12" cy="12" r="11" fill="{c}"/><path d="M7 12.5l3.2 3.2L17 9" fill="none" stroke="{t}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>'


def e(s):
    return html.escape(str(s or ''))


def body(spec, B):
    lay, items = spec.get('layout', 'steps'), spec.get('items', [])
    if lay == 'steps':
        return '<div class="list">' + ''.join(
            '<div class="row"><div class="num">%d</div><div><h3>%s</h3><p>%s</p></div></div>' % (i + 1, e(x.get('head')), e(x.get('text')))
            for i, x in enumerate(items[:5])) + '</div>'
    if lay == 'checklist':
        chk = CHECK.format(c=B['accent'], t=B['accent_text'])
        return '<div class="list">' + ''.join(
            '<div class="row"><div class="chk">%s</div><div><h3>%s</h3><p>%s</p></div></div>' % (chk, e(x.get('head')), e(x.get('text')))
            for x in items[:6]) + '</div>'
    if lay == 'compare':
        L, R = items.get('left', {}), items.get('right', {})
        col = lambda c, cls: '<div class="col %s"><div class="lab">%s</div>%s</div>' % (cls, e(c.get('label')), ''.join('<p>%s</p>' % e(p) for p in c.get('points', [])[:5]))
        return '<div class="cmp">%s<div class="arrow">&rarr;</div>%s</div>' % (col(L, 'l'), col(R, 'r'))
    if lay == 'statement':
        x = items[0] if items else {}
        return '<div class="stmt"><div class="q">&ldquo;</div><h2>%s</h2><p>%s</p></div>' % (e(x.get('head')), e(x.get('text')))
    raise SystemExit('unknown layout ' + lay)


def build(spec):
    B = BRANDS[spec.get('brand', 'riishi')]
    W, H = SIZES[spec.get('size', 'portrait')]
    hw = B.get('head_weight', 800)
    m = data_uri(*B['logo'])
    head = B['header'].format(m=m)
    light = spec.get('brand') == 'dbbs'
    css = (brand_fonts() if B.get('fonts') else '') + f"""
*{{margin:0;padding:0;box-sizing:border-box}}
body{{width:{W}px;height:{H}px;background:{B['bg']};color:{B['text']};font-family:Inter,'DejaVu Sans',sans-serif;overflow:hidden}}
.page{{position:relative;width:{W}px;height:{H}px;display:flex;flex-direction:column;background:{B['backdrop']}}}
.top{{display:flex;align-items:center;gap:22px;padding:{'46px 72px' if light else '64px 72px 0'};{('background:' + B['band']) if light else ''}}}
.mark{{width:84px;height:84px}} .wordmark{{height:58px}}
.who b{{display:block;font-family:{B['head_font']},Inter,sans-serif;font-size:32px;font-weight:700;color:#fff}}
.who span{{display:block;font-size:20px;letter-spacing:.08em;text-transform:uppercase;color:{'#E8F0FF' if light else B['muted']};margin-top:4px}}
.who.light span{{color:#fff;letter-spacing:.22em;font-size:17px}}
.main{{flex:1;padding:{'56px' if light else '64px'} 72px 0;display:flex;flex-direction:column}}
.kicker{{display:inline-block;align-self:flex-start;font-size:20px;font-weight:700;letter-spacing:.14em;color:{B['accent']};text-transform:uppercase;margin-bottom:22px}}
h1{{font-family:{B['head_font']},Inter,sans-serif;font-size:66px;line-height:1.08;font-weight:{hw};letter-spacing:-.01em}}
.sub{{font-size:28px;line-height:1.4;color:{B['muted']};margin-top:22px}}
.list{{margin-top:48px;display:flex;flex-direction:column;gap:22px}}
.row{{display:flex;gap:26px;align-items:flex-start;padding:24px 28px;border-radius:20px;background:{B['panel']};border:1px solid {B['line']};{'box-shadow:0 2px 10px rgba(31,42,42,.05)' if spec.get('brand')=='futureyou' else ''}}}
.num{{flex:none;width:58px;height:58px;border-radius:50%;background:{B['num_bg']};color:{B['num_text']};font:800 28px {B['head_font']},Inter,sans-serif;display:flex;align-items:center;justify-content:center}}
.chk{{flex:none;padding-top:6px}}
.row h3{{font-family:{B['head_font']},Inter,sans-serif;font-size:31px;font-weight:{min(hw, 700)};line-height:1.2}}
.row p{{font-size:24px;line-height:1.45;color:{B['muted']};margin-top:6px}}
.cmp{{margin:auto 0;padding:40px 0;display:grid;grid-template-columns:1fr 70px 1fr;gap:0;align-items:stretch}}
.col{{border-radius:22px;padding:34px 30px;border:1px solid {B['line']};background:{B['panel']}}}
.col.r{{border:2px solid {B['accent']}}}
.lab{{font:800 26px {B['head_font']},Inter,sans-serif;letter-spacing:.06em;text-transform:uppercase;margin-bottom:22px;color:{B['muted']}}}
.col.r .lab{{color:{B['accent']}}}
.col p{{font-size:25px;line-height:1.4;padding:14px 0;border-top:1px solid {B['line']}}}
.arrow{{display:flex;align-items:center;justify-content:center;font-size:46px;color:{B.get('accent2', B['accent'])};font-weight:800}}
.stmt{{margin:auto 0;padding:30px 0}} .stmt .q{{font:800 160px/0.8 Georgia,serif;color:{B.get('accent2', B['accent'])}}}
.stmt h2{{font-family:{B['head_font']},Inter,sans-serif;font-size:58px;line-height:1.18;font-weight:{hw};margin-top:10px}}
.stmt p{{font-size:30px;line-height:1.45;color:{B['muted']};margin-top:30px}}
.foot{{display:flex;align-items:center;justify-content:space-between;gap:30px;padding:30px 72px 52px}}
.cta{{font-size:24px;font-weight:700;color:{B['accent_text']};background:{B['accent']};padding:16px 26px;border-radius:999px;max-width:640px}}
.site{{font-size:24px;font-weight:600;color:{B['muted']};letter-spacing:.02em}}
"""
    if B.get('fy_colours'):  # FutureYou: the FY logo's colours (cyan, blue, violet, coral, orange, gold) on text and content
        G = 'linear-gradient(90deg,#00B4F5 0%,#2575FD 30%,#7537FE 55%,#FC5A3B 80%,#FCB002 100%)'
        css += (".who .fyg{background:%s;-webkit-background-clip:text;background-clip:text;color:transparent}" % G
                + ".kicker{background:%s;-webkit-background-clip:text;background-clip:text;color:transparent}" % G
                + "h1:after,.stmt h2:after{content:'';display:block;width:150px;height:7px;border-radius:4px;margin-top:22px;background:%s}" % G
                + ".cta{background:linear-gradient(90deg,#2575FD,#7537FE 55%,#FC5A3B)} .site{color:#7537FE}"
                + ".row{border-left-width:6px}"
                + "".join(".row:nth-child(%d){border-left-color:%s}.row:nth-child(%d) .num{background:%s}" % (i, c, i, c)
                          for i, c in enumerate(['#00A6E8', '#2575FD', '#7537FE', '#FC5A3B', '#F08A00'], 1))
                + ".col.r{border-color:#7537FE} .col.r .lab{color:#7537FE} .stmt .q{background:%s;-webkit-background-clip:text;background-clip:text;color:transparent}" % G)
    if B.get('sk_style'):  # Skilligen HDI: gold pill label, gold rule under the headline, logo colours on the side stripes
        css += (".kicker{border:1px solid rgba(197,160,89,.55);background:rgba(197,160,89,.08);padding:10px 18px;border-radius:10px;font-size:18px;letter-spacing:.16em}"
                "h1:after,.stmt h2:after{content:'';display:block;width:120px;height:5px;border-radius:3px;margin-top:24px;background:#C5A059}"
                ".row{border-left-width:5px}"
                + "".join(".row:nth-child(%d){border-left-color:%s}" % (i, c) for i, c in enumerate(['#EC008C', '#00AEEF', '#FDB913', '#EC008C', '#00AEEF', '#FDB913'], 1))
                + ".site{color:#C5A059;font-weight:700} .col.r{border-color:#C5A059} .stmt .q{color:#C5A059} .mark{width:92px;height:92px}")
    if B.get('fonts'):  # FutureYou: balanced headline line breaks
        css += "h1,.stmt h2{text-wrap:balance}"
    if spec.get('size') == 'story':  # tall canvas: centre the content and use larger type
        css += (".main{justify-content:center;padding-bottom:40px} h1{font-size:78px} .sub{font-size:32px}"
                ".row h3{font-size:36px} .row p{font-size:28px} .list{gap:26px} .row{padding:30px 32px}"
                ".col p{font-size:29px} .stmt h2{font-size:68px} .stmt p{font-size:34px} .num{width:66px;height:66px;font-size:32px}")
    kicker = '<div class="kicker">%s</div>' % e(spec['kicker']) if spec.get('kicker') else ''
    sub = '<p class="sub">%s</p>' % e(spec['subtitle']) if spec.get('subtitle') else ''
    cta = '<div class="cta">%s</div>' % e(spec['cta']) if spec.get('cta') else '<div></div>'
    return f"""<!DOCTYPE html><html><head><meta charset="utf-8"><style>{css}</style></head><body><div class="page">
<div class="top">{head}</div>
<div class="main">{kicker}<h1>{e(spec.get('title'))}</h1>{sub}{body(spec, B)}</div>
<div class="foot">{cta}<div class="site">{B['site']}</div></div></div></body></html>"""


def render(spec, out):
    from playwright.sync_api import sync_playwright
    page_html = build(spec)
    with sync_playwright() as p:
        kw = {}
        if pathlib.Path('/usr/bin/google-chrome').exists():
            kw['executable_path'] = '/usr/bin/google-chrome'
        b = p.chromium.launch(**kw)
        W, H = SIZES[spec.get('size', 'portrait')]
        pg = b.new_page(viewport={'width': W, 'height': H})
        pg.set_content(page_html, wait_until='load')
        pg.wait_for_timeout(300)
        # Shrink text if anything overflows the canvas.
        for _ in range(6):
            over = pg.evaluate("() => { const m=document.querySelector('.main'), f=document.querySelector('.foot'); return m.scrollHeight > m.clientHeight + 2 || f.getBoundingClientRect().bottom > window.innerHeight; }")
            if not over:
                break
            pg.evaluate("() => { document.querySelectorAll('h1,.sub,.row h3,.row p,.col p,.stmt h2,.stmt p').forEach(el => { const s=parseFloat(getComputedStyle(el).fontSize); el.style.fontSize=(s*0.92)+'px'; }); document.querySelectorAll('.list').forEach(l => l.style.gap='14px'); document.querySelectorAll('.row').forEach(r => r.style.padding='18px 24px'); }")
        pg.screenshot(path=out)
        b.close()


if __name__ == '__main__':
    spec = json.loads(pathlib.Path(sys.argv[1]).read_text())
    render(spec, sys.argv[2])
    print('saved', sys.argv[2])

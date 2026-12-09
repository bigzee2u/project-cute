from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'src'
d=(SRC / 'data.js').read_text(encoding='utf-8')
css=(SRC / 'style.css').read_text(encoding='utf-8')
js=''.join((SRC / ('app%s.js' % i)).read_text(encoding='utf-8')+'\n' for i in ('1','2','3','3b','4'))
import time
STAMP=time.strftime('%b %d %H:%M UTC',time.gmtime())
html='''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#ffffff"><meta name="referrer" content="no-referrer"><meta http-equiv="Cache-Control" content="no-cache">
<title>Skypiedia</title>
<meta name="description" content="A clean One Piece TCG deck builder: search every card, build decks, track loops, and make buy lists with TCGplayer prices.">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Skypiedia">
<meta property="og:title" content="Skypiedia · One Piece TCG deck builder">
<meta property="og:description" content="Search every card, build decks, track loops, and make buy lists with TCGplayer prices.">
<meta property="og:url" content="https://lilzeemadeit.github.io/skypiedia/">
<meta property="og:image" content="https://ebsgqefxokkgihfjrvvh.supabase.co/storage/v1/object/public/sky-themes/og-default.jpg">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Skypiedia, One Piece TCG deck builder">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="Skypiedia · One Piece TCG deck builder">
<meta name="twitter:description" content="Search every card, build decks, track loops, and make buy lists with TCGplayer prices.">
<meta name="twitter:image" content="https://ebsgqefxokkgihfjrvvh.supabase.co/storage/v1/object/public/sky-themes/og-default.jpg">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<style>%s</style></head><body><div id="app"></div>
<script>window.BUILD='%s';</script>
<script>%s</script>
<script>%s</script></body></html>'''%(css,STAMP,d,js)

(ROOT / 'index.html').write_text(html, encoding='utf-8');print(len(html)//1024,'KB')

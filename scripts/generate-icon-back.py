from pathlib import Path

from PIL import Image, ImageDraw

RENDER_SIZE = 160
OUTPUT_SIZE = 40
BG = (55, 65, 81, 255)  # #374151
FG = (255, 255, 255, 255)

scale = RENDER_SIZE / OUTPUT_SIZE
cx = RENDER_SIZE // 2
cy = RENDER_SIZE // 2

# Géométrie en pixels « sortie » (40×40), centrée sur (20, 20)
tip_x = 11
shaft_join_x = 18
shaft_end_x = 29
shaft_half_h = 1.75
head_half_h = 6

def sx(x: float) -> int:
    return int(round(x * scale))

def sy(y: float) -> int:
    return int(round(y * scale))

# Flèche gauche : pointe + tige horizontale (polygone rempli)
arrow = [
    (shaft_end_x, cy / scale - shaft_half_h),
    (shaft_end_x, cy / scale + shaft_half_h),
    (shaft_join_x, cy / scale + shaft_half_h),
    (tip_x, cy / scale),
    (shaft_join_x, cy / scale - shaft_half_h),
]
arrow_render = [(sx(x), sy(y)) for x, y in arrow]

img = Image.new('RGBA', (RENDER_SIZE, RENDER_SIZE), (0, 0, 0, 0))
draw = ImageDraw.Draw(img)

draw.ellipse((0, 0, RENDER_SIZE - 1, RENDER_SIZE - 1), fill=BG)
draw.polygon(arrow_render, fill=FG)

img = img.resize((OUTPUT_SIZE, OUTPUT_SIZE), Image.Resampling.LANCZOS)

out = Path(__file__).resolve().parents[1] / 'src' / 'assets' / 'images' / 'icon-back.png'
out.parent.mkdir(parents=True, exist_ok=True)
img.save(out, 'PNG')
print(f'saved {out} ({img.size[0]}x{img.size[1]})')

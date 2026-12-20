# Merdeka, eighth version: prepare his portrait for the shot behind the seventh son (beat 20).
# In:  public/merdeka/portrait/tunku.jpg, JIN's choice: Wikimedia Commons File:Tunku_abd_rahman.jpg
#      (430x586, grey, SHA-256 397e0b38...afdc77; see the case record). Not committed.
# Out: public/merdeka/portrait/tunku-2x.png (1288x1406, grey + alpha), read by life/childhood.tsx
#      (PORTRAIT: the photo's origin in it is (214, 234), the photo 860x1172). Not committed.
# It pads the top and the sides with the backdrop (the songkok is cut by the photo's top edge),
# bakes a soft elliptical alpha that fades the pads and the suit, and upscales 2x (Lanczos).
# Needs numpy and Pillow. Usage (from the repo root):
#   python -I scripts/prep-portrait-merdeka.py public/merdeka/portrait/tunku.jpg public/merdeka/portrait/tunku-2x.png
import sys
import numpy as np
from PIL import Image, ImageFilter

src = Image.open(sys.argv[1]).convert("L")
w, h = src.size
a = np.asarray(src).astype(np.float32)

# the backdrop along the top edge, interpolated across the songkok
top = a[:6].mean(axis=0)
light = top > 150
xs = np.arange(w)
top_fill = np.interp(xs, xs[light], top[light])
base = a.copy()
base[0, :] = np.where(light, a[0, :], top_fill)

padL = padR = int(0.25 * w)
padT = int(0.20 * h)
ext = np.pad(base, ((padT, 0), (padL, padR)), mode="edge")
ext[padT:, padL:padL + w] = a  # the photo itself untouched
# smooth the padded parts (edge replication streaks) and give them the photo's grain
blur = np.asarray(Image.fromarray(ext.clip(0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(14))).astype(np.float32)
H, W = ext.shape
yy, xx = np.mgrid[0:H, 0:W]
inside = (yy >= padT) & (xx >= padL) & (xx < padL + w)
grain = a[5:60, 5:60] - a[5:60, 5:60].mean()
rng = np.random.default_rng(7)
noise = rng.normal(0, grain.std(), size=ext.shape)
pad = blur + noise
# feather the seam: near the photo's top and side edges, the light backdrop blends into the pad
dist = np.minimum.reduce([yy - padT, xx - padL, padL + w - 1 - xx]).astype(np.float32)
wt = np.clip(dist / 10.0, 0, 1)
wt = np.where(ext > 150, wt, 1.0)  # the songkok and the suit stay sharp
wt = np.where(inside, wt, 0.0)
ext = ext * wt + pad * (1 - wt)

# alpha: an ellipse round the face (photo coords: centre 0.42w, 0.40h), times a fade of the suit
cx, cy = padL + 0.42 * w, padT + 0.40 * h
d = np.sqrt(((xx - cx) / (0.62 * w)) ** 2 + ((yy - cy) / (0.62 * h)) ** 2)
def smooth(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)
alpha = 1 - smooth(0.5, 1.04, d)
alpha *= 1 - smooth(padT + 0.70 * h, padT + 0.99 * h, yy)

out = Image.merge("LA", [Image.fromarray(ext.clip(0, 255).astype(np.uint8)), Image.fromarray((alpha * 255).clip(0, 255).astype(np.uint8))])
out = out.resize((W * 2, H * 2), Image.LANCZOS)
out.save(sys.argv[2])
print("out", out.size, "photo origin in out px:", padL * 2, padT * 2, "photo size:", w * 2, h * 2)

#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Crypto explained like I'm 10: a 40-second, 9:16 retro pixel-art reel in Arabic.

    python3 make_video.py                 # renders crypto_pixel_reel.mp4 (1080x1920, 30fps, 40s)
    python3 make_video.py --stills 2,6,30 # saves PNG previews of those seconds instead

Everything is drawn on a 270x480 pixel canvas and scaled 4x with nearest-neighbour,
so every edge is hard. Captions are drawn on a 540x960 grid (2x) with anti-aliasing off.
Arabic is shaped with arabic-reshaper and ordered right-to-left with python-bidi.
The sound effects are synthesized here (no audio files, no music, no voice).
"""
import argparse
import math
import os
import random
import subprocess
import sys
import tempfile
import wave
from functools import lru_cache
from multiprocessing import Pool, cpu_count

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageOps
import arabic_reshaper
from bidi.algorithm import get_display

HERE = os.path.dirname(os.path.abspath(__file__))
FONT_AR = os.path.join(HERE, "fonts", "NotoKufiArabic-Variable.ttf")
FONT_PX = os.path.join(HERE, "fonts", "PressStart2P-Regular.ttf")

W, H, FPS = 1080, 1920, 30
PX = 4                         # size of one art pixel on the final frame
LW, LH = W // PX, H // PX      # 270 x 480 art canvas
DURATION = 40.0
NFRAMES = int(round(DURATION * FPS))

# ------------------------------------------------------------------ palette
NAVY = (11, 10, 42)        # #0B0A2A
PURPLE = (91, 45, 158)     # #5B2D9E
PINK = (255, 111, 181)     # #FF6FB5
CYAN = (79, 216, 255)      # #4FD8FF
GOLD = (255, 210, 90)      # #FFD25A
# shades derived from the five brand colours
INK = (6, 5, 24)
NAVY2 = (22, 17, 66)
INDIGO = (38, 24, 100)
PURPLE_L = (150, 92, 220)
PINK_L = (255, 186, 224)
PINK_D = (198, 62, 142)
CYAN_L = (190, 242, 255)
BLUE = (58, 122, 236)
BLUE_D = (34, 70, 170)
GOLD_L = (255, 240, 184)
GOLD_D = (206, 134, 40)
WHITE = (255, 248, 236)
RED = (255, 62, 94)
RED_D = (160, 24, 64)
WHALE_LINE = (14, 20, 70)
FAR_B, FAR_EDGE = (34, 22, 88), (60, 38, 130)
NEAR_B, NEAR_EDGE = (15, 12, 50), (66, 38, 138)
WIN_OFF = (28, 21, 72)

BAYER = (np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) + 0.5) / 16.0


def bayer_tile(h, w, ox=0, oy=0):
    t = np.tile(BAYER, (h // 4 + 2, w // 4 + 2))
    return t[oy % 4: oy % 4 + h, ox % 4: ox % 4 + w]


# ------------------------------------------------------------------ easing
def clamp(x, a=0.0, b=1.0):
    return a if x < a else b if x > b else x


def lerp(a, b, t):
    return a + (b - a) * t


def ease_out_cubic(x):
    x = clamp(x)
    return 1 - (1 - x) ** 3


def ease_in_cubic(x):
    x = clamp(x)
    return x ** 3


def ease_in_out(x):
    x = clamp(x)
    return x * x * (3 - 2 * x)


def ease_out_back(x, s=1.9):
    x = clamp(x) - 1
    return x * x * ((s + 1) * x + s) + 1


def ease_out_bounce(x):
    x = clamp(x)
    n, d = 7.5625, 2.75
    if x < 1 / d:
        return n * x * x
    if x < 2 / d:
        x -= 1.5 / d
        return n * x * x + 0.75
    if x < 2.5 / d:
        x -= 2.25 / d
        return n * x * x + 0.9375
    x -= 2.625 / d
    return n * x * x + 0.984375


def qbez(p0, p1, p2, s):
    return ((1 - s) ** 2 * p0[0] + 2 * (1 - s) * s * p1[0] + s * s * p2[0],
            (1 - s) ** 2 * p0[1] + 2 * (1 - s) * s * p1[1] + s * s * p2[1])


def h01(*k):
    """Deterministic hash -> [0,1)."""
    return random.Random(hash(k) & 0xFFFFFFFF).random()


# ================================================================== TIMELINE
# Times are seconds. Scene-local cue times live in CUE so visuals and SFX share them.
SCENES = [
    dict(name="hook", start=0.0, end=4.0, icon="globe",
         text="تخيّل أن ترسل العملات الرقمية لصديقك في أي بلد... خلال دقائق وبدون بنك! 🌍",
         hi={"العملات": CYAN, "الرقمية": CYAN, "بنك!": PINK}),
    dict(name="title", start=4.0, end=8.0, icon=None,
         text="3 خطوات بسيطة لإرسال واستلام الكريبتو، حتى طفل عمره 10 سنوات يفهمها!",
         hi={"3": GOLD, "خطوات": CYAN, "الكريبتو،": GOLD, "10": GOLD}),
    dict(name="wallet", start=8.0, end=12.6, icon="backpack",
         text="الخطوة 1: محفظة الكريبتو، هي حقيبتك الرقمية التي تحفظ فيها عملاتك 🎒",
         hi={"الخطوة": GOLD, "1:": GOLD, "محفظة": CYAN, "الكريبتو،": CYAN}),
    dict(name="receive", start=12.6, end=17.6, icon="mailbox",
         text="الخطوة 2: للاستلام، شارك عنوان محفظتك، مثل رقم صندوق بريدك 📬",
         hi={"الخطوة": GOLD, "2:": GOLD, "عنوان": CYAN}),
    dict(name="key", start=17.6, end=21.1, icon="key",
         text="أما المفتاح السري، فلا تعطه لأحد أبداً! 🔑",
         hi={"المفتاح": PINK, "السري،": PINK, "أبداً!": GOLD}),
    dict(name="send", start=21.1, end=27.6, icon="check",
         text="الخطوة 3: للإرسال، الصق العنوان، اكتب المبلغ، وراجع العنوان مرتين! ✅",
         hi={"الخطوة": GOLD, "3:": GOLD, "مرتين!": CYAN}),
    dict(name="mistake", start=27.6, end=31.6, icon=None,
         text="لأن الخطأ لا يمكن التراجع عنه، مثل رسالة وصلت لصندوق خاطئ!",
         hi={"الخطأ": PINK, "خاطئ!": PINK}),
    dict(name="cta", start=31.6, end=35.0, icon="rocket",
         text="جرّب بمبلغ صغير أولاً... وابدأ رحلتك! 🚀",
         hi={"صغير": GOLD, "رحلتك!": CYAN}),
    # Miran Gold outro: everything Arabic except the brand name.
    dict(name="outro", start=35.0, end=40.0, icon=None, cap_cy=1040, cap_delay=0.85,
         text="تابعنا وانضم إلى مجتمع Miran Gold",
         hi={"تابعنا": PINK, "Miran Gold": GOLD}),
]
TOPIC = "كيف ترسل وتستلم الكريبتو؟"   # banner at the top of every scene before the outro
OUTRO_BUTTON = "انضم على تيليجرام"
OUTRO_LINK = "الرابط في البايو"
OUTRO_DISCLAIMER = "محتوى تعليمي فقط وليس نصيحة مالية."
LOGO_PATH = os.path.join(HERE, "assets", "miran-gold-logo.png")
SC = {s["name"]: s for s in SCENES}

# scene changes and how they are covered ("wipe" = pixel blocks, "fly" = whale drags a cloud curtain)
TRANS = [(0.0, "wipe"), (4.0, "wipe"), (8.0, "fly"), (12.6, "wipe"), (17.6, "fly"),
         (21.1, "wipe"), (27.6, "fly"), (31.6, "wipe"), (35.0, "fly")]
TH = 0.3  # half-length of a transition

SEND_K = 0.85  # the phone sequence was timed for 7.5s and is played 15% faster
CUE = dict(
    hook_coin=1.5, hook_sparkle=2.4,
    title_icons=(1.5, 1.7, 1.9), title_sparkle=2.5,
    wallet_badge=0.2, wallet_drop=0.7, wallet_coins=(1.6, 2.0, 2.4), wallet_flight=0.5,
    recv_badge=0.2, recv_lit=0.3, recv_qr=0.9, recv_coin_go=2.0, recv_coin_in=3.0,
    key_in=0.25, key_cover=1.0, key_lock_in=1.85, key_click=2.2,
    send_tap1=1.05 * SEND_K, send_screen_b=1.3 * SEND_K, send_tap_field=1.75 * SEND_K, send_paste=1.85 * SEND_K,
    send_type=(2.45 * SEND_K, 2.7 * SEND_K), send_mag1=(2.95 * SEND_K, 3.5 * SEND_K),
    send_mag2=(3.55 * SEND_K, 4.1 * SEND_K), send_check=4.15 * SEND_K,
    send_tap2=4.55 * SEND_K, send_out=4.75 * SEND_K, send_coins=5.0 * SEND_K, send_coin_gap=0.12,
    send_coin_flight=0.72, send_heart=5.75,
    mis_go=0.35, mis_land=1.15, mis_undo=2.1,
    cta_wink=(0.5, 1.0), cta_heart=1.0, cta_rocket=1.7,
    out_logo=0.25, out_word=0.55, out_button=1.55, out_link=1.95, out_disc=2.25, out_tap=3.05, out_wink=(3.5, 3.9),
)
BOUNCE_HITS = [0.15 + 0.9 * x for x in (1 / 2.75, 2 / 2.75, 2.5 / 2.75)]  # big "3" impacts


def scene_at(t):
    for s in SCENES:
        if s["start"] <= t < s["end"]:
            return s
    return SCENES[-1]


# ================================================================== SPRITES
def rgba(c, a=255):
    return tuple(c[:3]) + (a,)


def outline(im, color=INK, diag=False):
    """Pad by 1px and draw a hard 1px outline around the opaque pixels."""
    a = np.pad(np.array(im), ((1, 1), (1, 1), (0, 0)))
    m = a[..., 3] > 0
    p = np.pad(m, 1)
    dil = p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]
    if diag:
        dil |= p[:-2, :-2] | p[:-2, 2:] | p[2:, :-2] | p[2:, 2:]
    a[dil & ~m] = rgba(color)
    return Image.fromarray(a)


def from_ascii(rows, cmap):
    h, w = len(rows), max(len(r) for r in rows)
    a = np.zeros((h, w, 4), np.uint8)
    for y, r in enumerate(rows):
        for x, ch in enumerate(r):
            if ch in cmap:
                a[y, x] = rgba(cmap[ch])
    return Image.fromarray(a)


@lru_cache(None)
def whale(eye="open", fin=0, mouth="smile", tear=False):
    w, h = 58, 40
    im = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.polygon([(15, 25), (7, 16), (2, 8), (5, 6), (10, 11), (11, 3), (15, 3), (16, 14), (20, 22)], fill=rgba(BLUE))
    d.ellipse((9, 10, 52, 36), fill=rgba(BLUE))
    a = np.array(im)
    m = a[..., 3] > 0
    yy, xx = np.mgrid[0:h, 0:w]
    bt = bayer_tile(h, w)
    a[m & (((xx < 18) & (bt < 0.55)) | ((yy > 31) & (bt < 0.5)))] = rgba(BLUE_D)
    belly = m & (((xx - 37) / 17.0) ** 2 + ((yy - 37) / 10.0) ** 2 <= 1)
    a[belly] = rgba(CYAN_L)
    a[belly & ((yy == 31) | (yy == 34)) & (xx % 2 == 0)] = rgba(CYAN)
    a[m & (((xx - 31) / 9.0) ** 2 + ((yy - 13) / 2.2) ** 2 <= 1)] = rgba(CYAN)
    im = Image.fromarray(a)
    d = ImageDraw.Draw(im)
    if fin == 0:
        d.polygon([(27, 28), (35, 29), (32, 37), (26, 35)], fill=rgba(BLUE_D))
    elif fin == 1:
        d.polygon([(27, 29), (36, 25), (37, 29), (29, 32)], fill=rgba(BLUE_D))
    # eye
    if eye in ("open", "sad"):
        d.rectangle((41, 19, 43, 22), fill=rgba(INK))
        d.point((43, 19), fill=rgba(WHITE))
        if eye == "sad":
            d.point([(40, 16), (41, 16), (42, 17), (43, 17)], fill=rgba(WHALE_LINE))
    elif eye == "wink":
        d.point([(40, 21), (41, 20), (42, 19), (43, 20), (44, 21)], fill=rgba(INK))
    # cheek + mouth
    d.point([(45, 24), (46, 24)], fill=rgba(PINK))
    if mouth == "smile":
        d.point([(46, 27), (47, 28), (48, 28), (49, 27)], fill=rgba(INK))
    elif mouth == "sad":
        d.point([(46, 29), (47, 28), (48, 28), (49, 29)], fill=rgba(INK))
    elif mouth == "o":
        d.rectangle((47, 27, 48, 28), fill=rgba(INK))
    if tear:
        d.point([(42, 24), (42, 25), (41, 26), (42, 26)], fill=rgba(CYAN))
    return outline(im, WHALE_LINE)


# a 5x7 pixel crypto (bitcoin) symbol
BTC = [".#.#.", "####.", ".#..#", ".###.", ".#..#", "####.", ".#.#."]


def paint(d, rows, x, y, color):
    for j, r in enumerate(rows):
        for i, ch in enumerate(r):
            if ch == "#":
                d.point((x + i, y + j), fill=rgba(color))


@lru_cache(None)
def flipper():
    """The whale's big flipper, used to cover the private key."""
    im = Image.new("RGBA", (54, 26), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.ellipse((0, 2, 53, 25), fill=rgba(BLUE_D))
    d.ellipse((4, 3, 49, 17), fill=rgba(BLUE))
    d.line((8, 6, 30, 4), fill=rgba(CYAN))
    for x in (14, 24, 34, 44):
        d.line((x, 18, x + 3, 22), fill=rgba(WHALE_LINE))
    return outline(im, WHALE_LINE)


@lru_cache(None)
def coin_base():
    im = Image.new("RGBA", (12, 12), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.ellipse((0, 0, 11, 11), fill=rgba(GOLD_D))
    d.ellipse((1, 1, 10, 10), fill=rgba(GOLD))
    paint(d, BTC, 4, 2, GOLD_D)
    d.point([(2, 3), (2, 4)], fill=rgba(WHITE))
    return im


@lru_cache(None)
def coin_w(wq):
    if wq >= 12:
        im = coin_base()
    elif wq <= 3:
        im = Image.new("RGBA", (max(wq, 2), 12), rgba(GOLD_D))
        ImageDraw.Draw(im).line((0, 2, 0, 9), fill=rgba(GOLD))
        a = np.array(im)
        a[0, :] = 0
        a[-1, :] = 0
        im = Image.fromarray(a)
    else:
        im = coin_base().resize((wq, 12), Image.NEAREST)
    return outline(im, (90, 48, 10))


def coin(t, speed=6.0, phase=0.0):
    return coin_w(max(2, int(round(12 * abs(math.cos(t * speed + phase))))))


@lru_cache(None)
def backpack():
    im = Image.new("RGBA", (26, 30), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    for box in ((6, 3, 13, 10), (11, 1, 18, 8), (15, 4, 21, 10)):
        d.ellipse(box, fill=rgba(GOLD))
        d.point((box[0] + 2, box[1] + 1), fill=rgba(WHITE))
    d.arc((8, 0, 18, 12), 180, 360, fill=rgba(PURPLE), width=2)
    d.rounded_rectangle((2, 8, 23, 28), radius=4, fill=rgba(PURPLE_L))
    a = np.array(im)
    yy, xx = np.mgrid[0:30, 0:26]
    bt = bayer_tile(30, 26)
    a[(a[..., 3] > 0) & (np.all(a[..., :3] == PURPLE_L, axis=2)) & (((xx < 6) & (bt < 0.6)) | ((yy > 25) & (bt < 0.5)))] = rgba(PURPLE)
    im = Image.fromarray(a)
    d = ImageDraw.Draw(im)
    d.rectangle((3, 8, 22, 10), fill=rgba(PINK_D))
    d.rounded_rectangle((3, 11, 22, 15), radius=2, fill=rgba(PINK))
    d.rectangle((11, 14, 14, 17), fill=rgba(GOLD))
    d.point((12, 15), fill=rgba(GOLD_D))
    d.rounded_rectangle((7, 19, 18, 26), radius=2, fill=rgba(PINK))
    d.line((7, 19, 18, 19), fill=rgba(PINK_L))
    d.line((5, 16, 5, 26), fill=rgba(PURPLE))
    d.line((20, 16, 20, 26), fill=rgba(PURPLE))
    paint(d, BTC, 10, 19, GOLD)
    return outline(im)


@lru_cache(None)
def mailbox(lit=False, flag_up=False, face=None, tone="pink"):
    if tone == "pink":
        body, light, dark = (PINK_L, WHITE, PINK) if lit else (PINK, PINK_L, PINK_D)
    else:
        body, light, dark = (120, 100, 172), (160, 140, 206), (82, 64, 132)
    im = Image.new("RGBA", (32, 44), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rectangle((13, 24, 18, 42), fill=rgba(PURPLE))
    d.rectangle((13, 24, 14, 42), fill=rgba(INDIGO))
    d.rectangle((9, 41, 22, 43), fill=rgba(PURPLE_L))
    d.ellipse((3, 4, 27, 18), fill=rgba(body))
    d.rectangle((3, 11, 27, 25), fill=rgba(body))
    d.rectangle((22, 9, 27, 25), fill=rgba(dark))
    d.line((5, 8, 8, 6), fill=rgba(light))
    d.line((4, 10, 4, 22), fill=rgba(light))
    d.rectangle((8, 12, 19, 13), fill=rgba(INK))
    if flag_up:
        d.rectangle((28, 3, 29, 17), fill=rgba(GOLD_D))
        d.rectangle((29, 3, 31, 7), fill=rgba(RED))
    else:
        d.rectangle((27, 15, 31, 16), fill=rgba(GOLD_D))
        d.rectangle((29, 16, 31, 20), fill=rgba(RED))
    if face == "sad":
        d.rectangle((9, 17, 10, 18), fill=rgba(INK))
        d.rectangle((16, 17, 17, 18), fill=rgba(INK))
        d.point([(10, 23), (11, 22), (12, 21), (13, 21), (14, 21), (15, 22), (16, 23)], fill=rgba(INK))
        d.point([(9, 20), (9, 21)], fill=rgba(CYAN))
    elif face == "happy":
        d.point([(9, 18), (10, 17), (11, 18), (15, 18), (16, 17), (17, 18)], fill=rgba(INK))
        d.point([(11, 21), (12, 22), (13, 22), (14, 22), (15, 21)], fill=rgba(INK))
        d.point([(8, 20), (18, 20)], fill=rgba(PINK_D if lit else WHITE))
    return outline(im)


@lru_cache(None)
def key_sprite():
    im = Image.new("RGBA", (30, 14), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.ellipse((1, 1, 12, 12), fill=rgba(GOLD))
    d.rectangle((11, 5, 27, 8), fill=rgba(GOLD))
    d.rectangle((20, 9, 21, 11), fill=rgba(GOLD))
    d.rectangle((24, 9, 26, 12), fill=rgba(GOLD))
    d.line((12, 8, 27, 8), fill=rgba(GOLD_D))
    d.arc((1, 1, 12, 12), 20, 160, fill=rgba(GOLD_D))
    d.line((13, 5, 26, 5), fill=rgba(GOLD_L))
    d.point([(4, 2), (3, 3), (2, 4)], fill=rgba(WHITE))
    d.ellipse((4, 4, 9, 9), fill=(0, 0, 0, 0))
    return outline(im, (110, 60, 14))


@lru_cache(None)
def padlock(locked=True):
    im = Image.new("RGBA", (20, 26), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    top = 5 if locked else 0
    steel, steel_d = (214, 206, 236), PURPLE_L
    d.rectangle((6, top, 13, top + 2), fill=rgba(steel))
    d.rectangle((4, top + 2, 6, 14), fill=rgba(steel))
    d.rectangle((13, top + 2, 15, 14 if locked else top + 8), fill=rgba(steel))
    d.line((5, top + 3, 5, 13), fill=rgba(WHITE))
    d.line((15, top + 3, 15, 14 if locked else top + 8), fill=rgba(steel_d))
    d.rounded_rectangle((1, 12, 18, 25), radius=2, fill=rgba(RED))
    d.rectangle((2, 23, 17, 25), fill=rgba(RED_D))
    d.line((3, 14, 3, 19), fill=rgba(PINK_L))
    d.rectangle((9, 16, 10, 18), fill=rgba(INK))
    d.rectangle((9, 19, 10, 21), fill=rgba(INK))
    d.point([(8, 17), (11, 17)], fill=rgba(INK))
    return outline(im)


@lru_cache(None)
def magnifier():
    im = Image.new("RGBA", (20, 22), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.line((11, 11, 17, 19), fill=rgba(GOLD_D), width=3)
    d.line((12, 11, 18, 19), fill=rgba(GOLD), width=1)
    d.ellipse((0, 0, 13, 13), fill=rgba(WHITE))
    a = np.array(im)
    yy, xx = np.mgrid[0:22, 0:20]
    inner = ((xx - 6.5) ** 2 + (yy - 6.5) ** 2) <= 4.6 ** 2
    bt = bayer_tile(22, 20)
    a[inner] = 0
    a[inner & (bt < 0.3)] = rgba(CYAN_L)
    a[inner & (((xx - 4.5) ** 2 + (yy - 4.0) ** 2) <= 1.3)] = rgba(WHITE)
    return outline(Image.fromarray(a))


HAND = [
    "...##......",
    "..#ww#.....",
    "..#ww#.....",
    "..#ww###...",
    "..#ww#ww##.",
    ".##ww#ww#w#",
    "#ww#wwwwwww#",
    "#wwwwwwwwww#",
    ".#wwwwwwwww#",
    "..#wwwwwwww#",
    "..#wwwwwww#.",
    "...#wwwwww#.",
    "...#pppppp#.",
    "...########.",
]


@lru_cache(None)
def hand():
    return from_ascii(HAND, {"#": INK, "w": WHITE, "p": PINK})


HEART = [
    ".##...##.",
    "#o##.####",
    "#o#######",
    "#########",
    ".#######.",
    "..#####..",
    "...###...",
    "....#....",
]


@lru_cache(None)
def heart():
    return outline(from_ascii(HEART, {"#": PINK, "o": PINK_L}))


TICK = ["......#", ".....##", "#...##.", "##.##..", ".###...", "..#...."]


@lru_cache(None)
def tick(color=CYAN):
    return outline(from_ascii(TICK, {"#": color}))


@lru_cache(None)
def xmark():
    im = Image.new("RGBA", (13, 13), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.line((1, 1, 11, 11), fill=rgba(RED), width=3)
    d.line((11, 1, 1, 11), fill=rgba(RED), width=3)
    return outline(im, (60, 6, 24))


@lru_cache(None)
def rocket():
    im = Image.new("RGBA", (14, 22), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.polygon([(3, 13), (0, 19), (3, 18)], fill=rgba(PINK))
    d.polygon([(10, 13), (13, 19), (10, 18)], fill=rgba(PINK))
    d.ellipse((3, 1, 10, 19), fill=rgba(WHITE))
    a = np.array(im)
    yy, xx = np.mgrid[0:22, 0:14]
    a[(a[..., 3] > 0) & np.all(a[..., :3] == WHITE, axis=2) & (yy < 6)] = rgba(RED)
    a[(a[..., 3] > 0) & np.all(a[..., :3] == WHITE, axis=2) & (xx > 8)] = rgba((214, 206, 236))
    im = Image.fromarray(a)
    d = ImageDraw.Draw(im)
    d.ellipse((5, 7, 8, 10), fill=rgba(CYAN))
    d.point((6, 8), fill=rgba(WHITE))
    d.rectangle((5, 18, 8, 19), fill=rgba(PURPLE_L))
    return outline(im)


# ---- 14x14 caption icons standing in for the emoji (drawn, not a font)
@lru_cache(None)
def icon(name):
    im = Image.new("RGBA", (14, 14), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    if name == "globe":
        d.ellipse((0, 0, 13, 13), fill=rgba(BLUE))
        a = np.array(im)
        yy, xx = np.mgrid[0:14, 0:14]
        inside = a[..., 3] > 0
        land = (((xx - 4) / 3.2) ** 2 + ((yy - 4) / 2.6) ** 2 <= 1) | (((xx - 9) / 2.5) ** 2 + ((yy - 9) / 3.5) ** 2 <= 1) | \
               (((xx - 3) / 1.6) ** 2 + ((yy - 10) / 1.4) ** 2 <= 1)
        a[inside & land] = rgba(CYAN)
        a[inside & ~land & (xx + yy > 19) & (bayer_tile(14, 14) < 0.5)] = rgba(BLUE_D)
        im = Image.fromarray(a)
        ImageDraw.Draw(im).point([(3, 2), (2, 3)], fill=rgba(WHITE))
    elif name == "backpack":
        d.arc((4, 0, 9, 5), 180, 360, fill=rgba(PURPLE))
        d.ellipse((3, 1, 7, 5), fill=rgba(GOLD))
        d.rounded_rectangle((1, 3, 12, 13), radius=3, fill=rgba(PURPLE_L))
        d.rectangle((2, 4, 11, 6), fill=rgba(PINK))
        d.rectangle((4, 8, 9, 12), fill=rgba(PINK))
        d.point((6, 6), fill=rgba(GOLD))
    elif name == "mailbox":
        d.rectangle((6, 9, 7, 13), fill=rgba(PURPLE_L))
        d.ellipse((0, 1, 12, 9), fill=rgba(PINK))
        d.rectangle((0, 5, 12, 10), fill=rgba(PINK))
        d.rectangle((10, 3, 12, 10), fill=rgba(PINK_D))
        d.line((3, 6, 8, 6), fill=rgba(INK))
        d.rectangle((12, 0, 13, 3), fill=rgba(RED))
    elif name == "key":
        d.ellipse((0, 3, 6, 9), fill=rgba(GOLD))
        d.point((3, 6), fill=(0, 0, 0, 0))
        d.rectangle((6, 5, 13, 7), fill=rgba(GOLD))
        d.rectangle((10, 8, 11, 9), fill=rgba(GOLD))
        d.rectangle((12, 8, 13, 10), fill=rgba(GOLD))
        d.point([(1, 4)], fill=rgba(WHITE))
    elif name == "check":
        d.rounded_rectangle((0, 0, 13, 13), radius=2, fill=rgba(CYAN))
        d.rectangle((0, 11, 13, 13), fill=rgba((40, 150, 210)))
        d.line((3, 7, 5, 9), fill=rgba(WHITE), width=2)
        d.line((5, 9, 10, 3), fill=rgba(WHITE), width=2)
    elif name == "rocket":
        d.polygon([(3, 8), (1, 12), (4, 11)], fill=rgba(PINK))
        d.polygon([(10, 8), (12, 12), (9, 11)], fill=rgba(PINK))
        d.ellipse((4, 0, 9, 12), fill=rgba(WHITE))
        d.rectangle((4, 0, 9, 3), fill=rgba(RED))
        d.ellipse((5, 0, 8, 1), fill=(0, 0, 0, 0))
        d.point([(5, 1), (8, 1)], fill=(0, 0, 0, 0))
        d.rectangle((5, 5, 8, 7), fill=rgba(CYAN))
        d.rectangle((5, 12, 8, 13), fill=rgba(GOLD))
    return outline(im)


# ---- pixel text in Press Start 2P (numbers / address), rendered at its native 8px grid
PS8 = ImageFont.truetype(FONT_PX, 8, layout_engine=ImageFont.Layout.BASIC)


@lru_cache(None)
def px_text(s, color, scale=1, line=None):
    w = int(PS8.getlength(s)) + 2
    im = Image.new("RGBA", (w, 10), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.fontmode = "1"
    d.text((1, 1), s, font=PS8, fill=rgba(color))
    im = im.crop(im.getbbox() or (0, 0, 1, 1))
    if scale != 1:
        im = im.resize((im.width * scale, im.height * scale), Image.NEAREST)
    return outline(im, line) if line else im


@lru_cache(None)
def big_three():
    m = px_text("3", WHITE, 8)
    a = np.array(m)
    on = a[..., 3] > 0
    h, w = on.shape
    yy = np.mgrid[0:h, 0:w][0]
    bt = bayer_tile(h, w)
    col = np.zeros((h, w, 4), np.uint8)
    col[on] = rgba(GOLD)
    col[on & (yy < h * 0.3) & (bt < (0.3 - yy / h) * 3.4)] = rgba(GOLD_L)
    col[on & (yy > h * 0.7) & (bt < (yy / h - 0.7) * 3.0)] = rgba(GOLD_D)
    out = np.zeros((h + 12, w + 12, 4), np.uint8)
    for k, c in ((8, PURPLE), (4, PINK)):
        out[k:k + h, k:k + w][on] = rgba(c)
    out[0:h, 0:w][on] = col[on]
    return outline(Image.fromarray(out), INK)


@lru_cache(None)
def badge(n):
    im = Image.new("RGBA", (28, 28), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.ellipse((0, 0, 27, 27), fill=rgba(GOLD_D))
    d.ellipse((1, 1, 26, 25), fill=rgba(GOLD))
    d.arc((3, 3, 24, 24), 200, 260, fill=rgba(GOLD_L), width=2)
    t = px_text(str(n), NAVY, 2)
    im.paste(t, ((28 - t.width) // 2 + 1, (27 - t.height) // 2), t)
    return outline(im)


@lru_cache(None)
def qr_sprite():
    rng = random.Random(42)
    n = 25
    q = np.array([[rng.random() < 0.5 for _ in range(n)] for _ in range(n)])
    for (oy, ox) in ((0, 0), (0, n - 7), (n - 7, 0)):
        q[oy:oy + 8 if oy == 0 else n, ox:ox + 8 if ox == 0 else n] = False
        f = np.zeros((7, 7), bool)
        f[0, :] = f[-1, :] = f[:, 0] = f[:, -1] = True
        f[2:5, 2:5] = True
        q[oy:oy + 7, ox:ox + 7] = f
    q[6, 8:n - 8] = (np.arange(8, n - 8) % 2 == 0)
    q[8:n - 8, 6] = (np.arange(8, n - 8) % 2 == 0)
    a = np.zeros((n + 4, n + 4, 4), np.uint8)
    a[...] = rgba(WHITE)
    a[2:-2, 2:-2][q] = rgba(INK)
    im = Image.fromarray(a).resize(((n + 4) * 2, (n + 4) * 2), Image.NEAREST)
    return outline(im, CYAN)


# ================================================================== BACKGROUND
def build_sky():
    stops = [(0, NAVY), (110, NAVY), (230, NAVY2), (320, INDIGO), (430, PURPLE)]
    bt = bayer_tile(LH, LW)
    sky = np.zeros((LH, LW, 3), np.uint8)
    for y in range(LH):
        for i in range(len(stops) - 1):
            y0, c0 = stops[i]
            y1, c1 = stops[i + 1]
            if y < y1 or i == len(stops) - 2:
                tt = clamp((y - y0) / (y1 - y0))
                break
        sky[y] = np.where((bt[y] < tt)[:, None], np.array(c1), np.array(c0))
    return sky


def build_moon():
    size, c, R = 64, 31.5, 17
    yy, xx = np.mgrid[0:size, 0:size]
    d = np.hypot(xx - c, yy - c)
    bt = bayer_tile(size, size)
    a = np.zeros((size, size, 4), np.uint8)
    halo1 = (d > R) & (d <= R + 4) & (bt < 0.45)
    halo2 = (d > R + 4) & (d <= R + 9) & (bt < 0.16)
    a[halo1 | halo2] = rgba(PURPLE_L)
    disc = d <= R
    a[disc] = rgba(GOLD_L)
    s = ((c - xx) * 0.6 + (yy - c) * 0.8) / R
    a[disc & (bt < (s - 0.15) * 1.6)] = rgba(GOLD)
    for cx, cy, r in ((24, 26, 3.2), (36, 38, 4.2), (38, 22, 2.2), (27, 40, 1.8)):
        cd = np.hypot(xx - cx, yy - cy)
        a[disc & (cd <= r)] = rgba(GOLD)
        a[disc & (cd <= r) & (yy - cy > r * 0.3)] = rgba(GOLD_D)
    return a


def make_cloud(w, h, seed, tones):
    rng = random.Random(seed)
    base = h - 3
    n = rng.randint(4, 6)
    circles = []
    for i in range(n):
        f = i / (n - 1)
        r = h * rng.uniform(0.30, 0.42) * (1.15 - 0.6 * abs(f - 0.5))
        cx = 4 + r * 0.6 + (w - 8 - r * 1.2) * f + rng.uniform(-2, 2)
        circles.append((cx, base - r * 0.55, r))
    for _ in range(2):
        r = h * rng.uniform(0.32, 0.45)
        circles.append((w * rng.uniform(0.35, 0.65), base - r * 1.05, r))
    yy, xx = np.mgrid[0:h, 0:w]
    light = np.full((h, w), -9.0)
    for cx, cy, r in circles:
        dd = np.hypot(xx - cx, yy - cy)
        inside = dd <= r
        val = -(yy - cy) / r * 0.85 + (xx - cx) / r * 0.3
        light = np.where(inside, np.maximum(light, val), light)
    mask = (light > -9) & (yy <= base)
    v = (light + 0.85) / 1.7 * (len(tones) - 1)
    idx = np.clip(np.floor(v + bayer_tile(h, w)), 0, len(tones) - 1).astype(int)
    a = np.zeros((h, w, 4), np.uint8)
    pal = np.array([rgba(t) for t in tones], np.uint8)
    a[mask] = pal[idx[mask]]
    return a


def blit(arr, spr, x, y):
    """Paste an RGBA numpy sprite (binary alpha) onto an RGB numpy canvas."""
    h, w = spr.shape[:2]
    x0, y0 = max(0, x), max(0, y)
    x1, y1 = min(arr.shape[1], x + w), min(arr.shape[0], y + h)
    if x0 >= x1 or y0 >= y1:
        return
    s = spr[y0 - y:y1 - y, x0 - x:x1 - x]
    m = s[..., 3] > 127
    arr[y0:y1, x0:x1][m] = s[..., :3][m]


NEAR_SPEC = [(-6, 12, 300), (12, 68, 258), (68, 82, 292), (82, 98, 280), (98, 176, 268),
             (176, 202, 288), (202, 262, 254), (262, 278, 296)]
ROOF_L, ROOF_C, ROOF_R = (40, 258), (137, 268), (232, 254)   # (centre x, roof y)


def build_city():
    rng = random.Random(11)
    far = np.zeros((LH, LW, 4), np.uint8)
    near = np.zeros((LH, LW, 4), np.uint8)
    wins = []      # x, y, w, h, colour index, layer
    lights = []    # antenna lights: x, y, phase
    x = -8
    while x < LW:
        w = rng.randint(16, 30)
        top = rng.randint(200, 246)
        far[top:, max(0, x):max(0, x + w)] = rgba(FAR_B)
        far[top, max(0, x):max(0, x + w)] = rgba(FAR_EDGE)
        if 0 <= x + w - 1 < LW:
            far[top:, x + w - 1] = rgba(FAR_EDGE)
        if rng.random() < 0.3 and 0 <= x + w // 2 < LW:
            ah = rng.randint(5, 10)
            far[top - ah:top, x + w // 2] = rgba(FAR_EDGE)
            lights.append((x + w // 2, top - ah - 1, rng.random() * 6, 0))
        for wy in range(top + 4, LH - 2, 5):
            for wx in range(x + 3, x + w - 3, 4):
                if 0 <= wx < LW and rng.random() < 0.2:
                    wins.append((wx, wy, 1, 2, rng.choice([5, 5, 6, 7]), 0))
        x += w + rng.randint(-2, 1)
    for (x0, x1, top) in NEAR_SPEC:
        xa, xb = max(0, x0), min(LW, x1)
        near[top:, xa:xb] = rgba(NEAR_B)
        near[top:top + 2, xa:xb] = rgba(NEAR_EDGE)
        if x1 - 1 < LW:
            near[top:, x1 - 1] = rgba(NEAR_EDGE)
        near[top + 2, xa:xb] = rgba(INK)
        hero = (x1 - x0) > 50
        if not hero and rng.random() < 0.8 and 0 <= (x0 + x1) // 2 < LW:
            cx = (x0 + x1) // 2
            ah = rng.randint(8, 14)
            near[top - ah:top, cx] = rgba(NEAR_EDGE)
            near[top - 3:top, cx - 2:cx + 3] = rgba(NEAR_EDGE)
            lights.append((cx, top - ah - 1, rng.random() * 6, 1))
        for wy in range(top + 7, LH - 3, 8):
            for wx in range(x0 + 4, x1 - 5, 6):
                if 0 <= wx < LW - 2:
                    near[wy:wy + 3, wx:wx + 2] = rgba(WIN_OFF)
                    wins.append((wx, wy, 2, 3, rng.choice([0, 0, 0, 1, 2]), 1))
    return far, near, wins, lights


WIN_COLORS = np.array([GOLD, CYAN, PINK, GOLD_L, CYAN_L, PURPLE_L, PINK_D, (180, 130, 60)], np.uint8)


def build_windows(wins):
    rng = np.random.RandomState(5)
    n = len(wins)
    info = dict(
        x=np.array([w[0] for w in wins]), y=np.array([w[1] for w in wins]),
        col=np.array([w[4] for w in wins]), layer=np.array([w[5] for w in wins]),
        base=rng.rand(n) < np.where(np.array([w[5] for w in wins]) == 1, 0.55, 1.0),
        kind=rng.choice([0, 1, 2], size=n, p=[0.62, 0.33, 0.05]),
        period=rng.uniform(2.5, 7.0, n), phase=rng.uniform(0, 10, n))
    py, px, pid = [], [], []
    for i, (x, y, w, h, c, l) in enumerate(wins):
        for yy in range(y, min(LH, y + h)):
            for xx in range(x, min(LW, x + w)):
                py.append(yy)
                px.append(xx)
                pid.append(i)
    info["py"], info["px"], info["pid"] = np.array(py), np.array(px), np.array(pid)
    return info


SKY = build_sky()
MOON = build_moon()
FAR_CITY, NEAR_CITY, _wins, ANT_LIGHTS = build_city()
WIN = build_windows(_wins)
FAR_MASK = FAR_CITY[..., 3] > 0
NEAR_MASK = NEAR_CITY[..., 3] > 0
FAR_WIN = WIN["layer"][WIN["pid"]] == 0
CLOUD_LAYERS = []  # (sprite, x0, y, speed, depth)
for depth, (n, cw, ch, ys, spd, tones) in enumerate([
        (3, 52, 16, (92, 150), 2.5, [NAVY2, INDIGO, PURPLE, PURPLE_L]),
        (3, 72, 22, (150, 200), 5.0, [INDIGO, PURPLE, PURPLE_L, PINK_D]),
        (2, 98, 28, (196, 226), 9.0, [PURPLE, PURPLE_L, PINK, PINK_L]),
        (2, 120, 32, (-6, 18), 14.0, [PURPLE, PURPLE_L, PINK, PINK_L])]):
    for i in range(n):
        spr = make_cloud(cw, ch, depth * 10 + i, tones)
        CLOUD_LAYERS.append((spr, (LW + cw + 60) * i / n + depth * 37, ys[0] + (ys[1] - ys[0]) * ((i * 0.618) % 1), spd, depth))

MOON_C = (214, 88)
STARS = []
_r = random.Random(3)
while len(STARS) < 95:
    x, y = _r.randrange(2, LW - 2), _r.randrange(2, 250)
    if math.hypot(x - MOON_C[0], y - MOON_C[1]) < 30:
        continue
    STARS.append((x, y, _r.random() * 6.28, _r.uniform(1.2, 3.5), 1 if _r.random() < 0.18 else 0,
                  _r.choice([WHITE, WHITE, CYAN_L, PINK_L, GOLD_L])))


def draw_clouds(arr, t, depth):
    for spr, x0, y, spd, dp in CLOUD_LAYERS:
        if dp != depth:
            continue
        w = spr.shape[1]
        span = LW + w + 60
        x = int(((x0 + spd * t) % span) - w)
        blit(arr, spr, x, int(y))


def background(t, cta_u=None):
    arr = SKY.copy()
    for (x, y, ph, sp, kind, col) in STARS:
        b = 0.5 + 0.5 * math.sin(ph + t * sp)
        if cta_u is not None:
            b = min(1.0, b + 0.25)
        if b > 0.72:
            arr[y, x] = col
            if kind == 1 and b > 0.82:
                arr[y - 1, x] = arr[y + 1, x] = arr[y, x - 1] = arr[y, x + 1] = PURPLE_L
        elif b > 0.35:
            arr[y, x] = PURPLE_L
    blit(arr, MOON, MOON_C[0] - 32, MOON_C[1] - 32)
    draw_clouds(arr, t, 0)
    arr[FAR_MASK] = FAR_CITY[..., :3][FAR_MASK]
    draw_clouds(arr, t, 1)
    draw_clouds(arr, t, 2)
    arr[NEAR_MASK] = NEAR_CITY[..., :3][NEAR_MASK]
    # windows
    base, kind = WIN["base"], WIN["kind"]
    lit = base.copy()
    slow = kind == 1
    lit[slow] = base[slow] ^ (((t + WIN["phase"][slow]) % WIN["period"][slow]) < WIN["period"][slow] * 0.35)
    fl = kind == 2
    lit[fl] = base[fl] & ((np.sin(t * 23 + WIN["phase"][fl] * 7) + np.sin(t * 7.3 + WIN["phase"][fl])) > -0.9)
    cols = WIN_COLORS[WIN["col"]]
    if cta_u is not None:
        wave_ = np.sin(WIN["x"] * 0.09 + WIN["y"] * 0.04 - cta_u * 7.0)
        near = WIN["layer"] == 1
        lit = np.where(near, wave_ > -0.2, lit)
        cols = np.where((near & (wave_ > 0.6))[:, None], WIN_COLORS[(WIN["col"] + int(cta_u * 5)) % 3], cols)
    on = lit[WIN["pid"]]
    arr[WIN["py"][on], WIN["px"][on]] = cols[WIN["pid"][on]]
    for (x, y, ph, layer) in ANT_LIGHTS:
        if 0 <= x < LW and ((t * 0.9 + ph) % 2.0) < 0.7:
            arr[y, x] = RED if layer else PINK
            if layer and 0 < x < LW - 1:
                arr[y, x - 1] = arr[y, x + 1] = RED_D
    draw_clouds(arr, t, 3)
    return arr


# ================================================================== ARABIC TEXT
RESHAPER = arabic_reshaper.ArabicReshaper(configuration={"delete_harakat": False})
CAP_AR = ImageFont.truetype(FONT_AR, 31, layout_engine=ImageFont.Layout.BASIC)
CAP_AR.set_variation_by_axes([900])
CAP_NUM = ImageFont.truetype(FONT_PX, 24, layout_engine=ImageFont.Layout.BASIC)


def strip_emoji(s):
    return "".join(ch for ch in s if ord(ch) < 0x2190 or 0xFB50 <= ord(ch) <= 0xFEFF).replace("️", "").strip()


def is_latin(word):
    return all(ord(c) < 128 for c in word)


def visual(word):
    """One logical word -> its visual (left-to-right drawable) form."""
    if is_latin(word):
        return get_display(word, base_dir="R")
    return get_display(RESHAPER.reshape(word), base_dir="R")


def text_stamp(word, color, ar_font, num_font, stroke=2, shadow=3):
    """Render one word at half-res with no anti-aliasing. Returns (RGBA image, advance, pad, baseline_y).
    Digits use the pixel font (Press Start 2P); Arabic letters and punctuation use Noto Kufi Arabic."""
    vis = visual(word)
    runs = []  # (text, font) in visual left-to-right order
    for ch in vis:
        f = num_font if ord(ch) < 128 and (ch.isalnum() or ch == " ") else ar_font
        if runs and runs[-1][1] is f:
            runs[-1][0] += ch
        else:
            runs.append([ch, f])
    asc, desc = ar_font.getmetrics()
    advs = [int(round(f.getlength(tx))) for tx, f in runs]
    adv = sum(advs)
    pad = stroke + 2
    im = Image.new("RGBA", (adv + pad * 2, asc + desc + pad * 2 + shadow), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.fontmode = "1"
    base = asc + pad
    for layer in ("shadow", "main"):
        if layer == "shadow" and not shadow:
            continue
        x = pad
        for (tx, f), a in zip(runs, advs):
            if layer == "shadow":
                d.text((x, base + shadow), tx, font=f, fill=rgba(PURPLE), anchor="ls",
                       stroke_width=stroke, stroke_fill=rgba(PURPLE))
            else:
                d.text((x, base), tx, font=f, fill=rgba(color), anchor="ls", stroke_width=stroke, stroke_fill=rgba(INK))
            x += a
    return im, adv, pad, base


@lru_cache(None)
def label_full(text, size, color, stroke=1):
    """A single RTL line for in-scene UI, returned as a full-res RGBA numpy array (2x grid)."""
    ar = ImageFont.truetype(FONT_AR, size, layout_engine=ImageFont.Layout.BASIC)
    ar.set_variation_by_axes([900])
    num = ImageFont.truetype(FONT_PX, 8 * max(1, size // 10), layout_engine=ImageFont.Layout.BASIC)
    stamps = [text_stamp(w, color, ar, num, stroke, 0) for w in text.split()]
    gap = int(ar.getlength(" "))
    total = sum(s[1] for s in stamps) + gap * (len(stamps) - 1)
    hh = max(s[0].height for s in stamps)
    im = Image.new("RGBA", (total + 8, hh), (0, 0, 0, 0))
    x = total + 4
    for st, adv, pad, base in stamps:
        x -= adv
        im.paste(st, (x - pad, 0), st)
        x -= gap
    im = im.crop(im.getbbox())
    return np.array(im.resize((im.width * 2, im.height * 2), Image.NEAREST))


CAP_MAXW = 452       # half-res px
CAP_LINE = 50
CAP_PADX, CAP_PADY = 22, 14
CAP_CY = 1468        # caption box centre on the final frame
ICON_SCALE = 2


def wrap_balanced(widths, gap, maxw):
    def greedy(limit):
        lines, cur, cw = [], [], 0
        for i, w in enumerate(widths):
            add = w + (gap if cur else 0)
            if cur and cw + add > limit:
                lines.append(cur)
                cur, cw = [i], w
            else:
                cur.append(i)
                cw += add
        if cur:
            lines.append(cur)
        return lines
    lines = greedy(maxw)
    n = len(lines)
    lo, hi = max(widths), maxw
    while lo < hi:
        mid = (lo + hi) // 2
        if len(greedy(mid)) <= n:
            hi = mid
        else:
            lo = mid + 1
    return greedy(lo)


def group_latin(words):
    """Keep consecutive English words (e.g. the brand name) together as one left-to-right run."""
    out = []
    for w in words:
        latin_word = any("a" <= ch.lower() <= "z" for ch in w)
        if latin_word and out and any("a" <= ch.lower() <= "z" for ch in out[-1]):
            out[-1] += " " + w
        else:
            out.append(w)
    return out


def build_caption(scene):
    words = group_latin(strip_emoji(scene["text"]).split())
    items = []
    for w in words:
        st, adv, pad, base = text_stamp(w, scene["hi"].get(w, WHITE), CAP_AR, CAP_NUM)
        items.append(dict(img=st, adv=adv, pad=pad, base=base))
    if scene["icon"]:
        ic = icon(scene["icon"])
        ic = ic.resize((ic.width * ICON_SCALE, ic.height * ICON_SCALE), Image.NEAREST)
        items.append(dict(img=ic, adv=ic.width, pad=0, base=None, icon=True))
    gap = int(CAP_AR.getlength(" ")) + 2
    lines = wrap_balanced([it["adv"] for it in items], gap, CAP_MAXW)
    widths = [sum(items[i]["adv"] for i in ln) + gap * (len(ln) - 1) for ln in lines]
    bw = max(widths) + CAP_PADX * 2
    bh = CAP_LINE * len(lines) + CAP_PADY * 2 + 6
    asc = CAP_AR.getmetrics()[0]
    for li, ln in enumerate(lines):
        right = bw // 2 + widths[li] // 2
        baseline = CAP_PADY + li * CAP_LINE + int(asc * 0.92)
        x = right
        for i in ln:
            it = items[i]
            x -= it["adv"]
            if it.get("icon"):
                it["pos"] = (x, baseline - it["img"].height + 6)
            else:
                it["pos"] = (x - it["pad"], baseline - it["base"])
            it["box"] = (x, baseline - 30, x + it["adv"], baseline + 4)
            x -= gap
    # box
    box = Image.new("RGBA", (bw + 6, bh + 6), (0, 0, 0, 0))
    d = ImageDraw.Draw(box)
    d.rectangle((6, 6, bw + 5, bh + 5), fill=(6, 5, 24, 140))
    d.rectangle((0, 0, bw - 1, bh - 1), fill=rgba(PURPLE_L))
    d.rectangle((3, 3, bw - 4, bh - 4), fill=rgba(INK))
    d.rectangle((5, 5, bw - 6, bh - 6), fill=(11, 10, 42, 226))
    for (x, y) in ((0, 0), (bw - 2, 0), (0, bh - 2), (bw - 2, bh - 2)):
        d.rectangle((x, y, x + 1, y + 1), fill=(0, 0, 0, 0))
    for (x, y) in ((8, 8), (bw - 11, 8), (8, bh - 11), (bw - 11, bh - 11)):
        d.rectangle((x, y, x + 2, y + 2), fill=rgba(PINK))
    d.line((12, 3, bw * 0.38, 3), fill=rgba(PINK_L))
    d.line((bw * 0.62, bh - 4, bw - 12, bh - 4), fill=rgba(CYAN))
    n = len(items)
    cap_in = scene["start"] + scene.get("cap_delay", 0.3 if scene["start"] == 0 else 0.25)
    step = min(0.12, 1.15 / n)
    for k, it in enumerate(items):
        it["t"] = cap_in + 0.14 + k * step
    cap_out = scene["end"] - 0.32 if scene["end"] < DURATION - 0.01 else None
    return dict(box=box, items=items, cap_in=cap_in, cap_out=cap_out, bw=bw, bh=bh, cy=scene.get("cap_cy", CAP_CY))


CAPTIONS = [build_caption(s) for s in SCENES]


def draw_sparkle(d, x, y, size, color=WHITE, core=WHITE):
    x, y = int(x), int(y)
    for k in range(1, size + 1):
        c = color if k > 1 else core
        d.point([(x + k, y), (x - k, y), (x, y + k), (x, y - k)], fill=c)
    d.point((x, y), fill=core)


def caption_layer(cap, t):
    """Returns (full-res RGBA array, x, y) or None."""
    if t < cap["cap_in"]:
        return None
    u = t - cap["cap_in"]
    scale = lerp(0.35, 1.0, ease_out_back(u / 0.28, 2.4))
    alpha = clamp(u / 0.12)
    if cap["cap_out"] is not None and t > cap["cap_out"]:
        v = (t - cap["cap_out"]) / 0.2
        if v >= 1:
            return None
        scale *= 1 - ease_in_cubic(v) * 0.75
        alpha *= 1 - v
    canvas = cap["box"].copy()
    d = ImageDraw.Draw(canvas)
    for k, it in enumerate(cap["items"]):
        dt = t - it["t"]
        if dt < 0:
            continue
        rise = int(round(8 * (1 - ease_out_cubic(dt / 0.16))))
        x, y = it["pos"]
        if it.get("icon"):
            s = ease_out_back(dt / 0.25, 2.6)
            if s <= 0.05:
                continue
            ic = it["img"]
            if s != 1:
                ic = ic.resize((max(1, int(ic.width * s)), max(1, int(ic.height * s))), Image.NEAREST)
            bob = int(round(2 * math.sin(t * 5)))
            canvas.paste(ic, (x + (it["img"].width - ic.width) // 2, y + (it["img"].height - ic.height) // 2 + bob), ic)
        else:
            canvas.paste(it["img"], (x, y + rise), it["img"])
        if dt < 0.4:
            x0, y0, x1, y1 = it["box"]
            for j in range(3):
                g = (dt / 0.4)
                sz = int(round(3 * math.sin(math.pi * clamp(g * 1.2 - j * 0.12))))
                if sz <= 0:
                    continue
                sx = lerp(x0, x1, h01(k, j, 1))
                sy = y0 + (y1 - y0) * h01(k, j, 2) - g * 8
                draw_sparkle(d, sx, sy, sz, [GOLD, CYAN, PINK_L][j], WHITE)
    a = np.array(canvas)
    a = a.repeat(2, 0).repeat(2, 1)
    if abs(scale - 1) > 1e-3:
        im = Image.fromarray(a)
        im = im.resize((max(2, int(im.width * scale) // 2 * 2), max(2, int(im.height * scale) // 2 * 2)), Image.NEAREST)
        a = np.array(im)
    if alpha < 1:
        a = a.copy()
        a[..., 3] = (a[..., 3] * alpha).astype(np.uint8)
    return a, W // 2 - a.shape[1] // 2, cap["cy"] - a.shape[0] // 2


# ================================================================== SCENE HELPERS
class Ctx:
    def __init__(self, arr, t, u):
        self.img = Image.fromarray(arr)
        self.d = ImageDraw.Draw(self.img)
        self.t, self.u = t, u
        self.ov = []          # full-res RGBA overlays: (array, x, y)
        self.shake = (0, 0)


def put(c, spr, cx, cy, scale=1.0, flip=False, anchor="c", sx=None, sy=None):
    if flip:
        spr = ImageOps.mirror(spr)
    fx = scale if sx is None else sx
    fy = scale if sy is None else sy
    if fx != 1 or fy != 1:
        spr = spr.resize((max(1, int(round(spr.width * fx))), max(1, int(round(spr.height * fy)))), Image.NEAREST)
    x = int(round(cx - spr.width / 2))
    y = int(round(cy - spr.height / 2)) if anchor == "c" else int(round(cy - spr.height))
    c.img.paste(spr, (x, y), spr)
    return x, y, spr


def halo(c, spr, x, y, R, color, strength):
    """Dithered glow ring around a placed sprite."""
    m = np.array(spr)[..., 3] > 0
    mp = np.pad(m, R)
    ring = np.zeros(mp.shape, np.int16)
    cur = mp.copy()
    for k in range(1, R + 1):
        p = np.pad(cur, 1)
        dil = cur | p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]
        if k % 2 == 0:
            dil |= p[:-2, :-2] | p[:-2, 2:] | p[2:, :-2] | p[2:, 2:]
        ring[dil & ~cur] = k
        cur = dil
    h, w = ring.shape
    bt = bayer_tile(h, w, x - R, y - R)
    on = (ring > 0) & (bt < strength * (1 - (ring - 1) / R))
    a = np.zeros((h, w, 4), np.uint8)
    a[on] = rgba(color)
    g = Image.fromarray(a)
    c.img.paste(g, (x - R, y - R), g)


def wbob(t, amp=2.0, f=2.4, ph=0.0):
    return int(round(amp * math.sin(t * f + ph)))


def fin_state(t):
    return 1 if int(t * 5) % 2 else 0


def sparkle_ring(c, cx, cy, r, t, n=5, colors=(GOLD, WHITE, CYAN, PINK_L)):
    for i in range(n):
        ang = i / n * 6.283 + t * 1.3
        life = (t * 1.6 + i * 0.37) % 1.0
        sz = int(round(3 * math.sin(math.pi * life)))
        if sz > 0:
            draw_sparkle(c.d, cx + math.cos(ang) * r, cy + math.sin(ang) * r * 0.8, sz, colors[i % len(colors)], WHITE)


def burst(c, cx, cy, dt, n=8, dist=26, dur=0.45, colors=(GOLD, WHITE, PINK_L, CYAN)):
    if not 0 <= dt < dur:
        return
    g = dt / dur
    for i in range(n):
        ang = i / n * 6.283 + 0.3
        r = dist * ease_out_cubic(g)
        sz = int(round(3 * (1 - g))) + 1
        draw_sparkle(c.d, cx + math.cos(ang) * r, cy + math.sin(ang) * r, sz, colors[i % len(colors)], WHITE)


def pop_scale(dt, dur=0.3):
    return ease_out_back(dt / dur, 2.4) if dt >= 0 else 0.0


def put_badge(c, n, cx, cy, t0):
    s = pop_scale(c.u - t0)
    if s > 0.05:
        put(c, badge(n), cx, cy + wbob(c.t, 1, 3), s)


BADGE_POS = (244, 76)


def put_coin(c, cx, cy, t, scale=1, phase=0.0, speed=6.0):
    put(c, coin(t, speed, phase), cx, cy, scale)


def speed_lines(c, cx, cy, u, strength):
    for i in range(16):
        ang = i / 16 * 6.283 + 0.2
        r0 = 30 + ((u * 260 + i * 41) % 150)
        ln = 6 + 10 * strength
        col = WHITE if i % 3 == 0 else PURPLE_L
        x0, y0 = cx + math.cos(ang) * r0, cy + math.sin(ang) * r0
        x1, y1 = cx + math.cos(ang) * (r0 + ln), cy + math.sin(ang) * (r0 + ln)
        c.d.line((int(x0), int(y0), int(x1), int(y1)), fill=col)


def dust(c, cx, cy, dt, dur=0.45):
    if not 0 <= dt < dur:
        return
    g = dt / dur
    for side in (-1, 1):
        for k in range(3):
            x = cx + side * (6 + k * 7 + 26 * ease_out_cubic(g))
            y = cy - 2 - k * 2 - 4 * g
            r = int(round((3 - k * 0.6) * (1 - g))) + 1
            c.d.rectangle((int(x) - r, int(y) - r, int(x) + r, int(y) + r), fill=PURPLE_L if k else PINK_L)


# ================================================================== SCENES
def scene_hook(c):
    u, t = c.u, c.t
    p = ease_out_cubic(u / 1.6)
    if u < 1.9:
        speed_lines(c, 135, 150, u, 1 - clamp(u / 1.9))
    scale = lerp(0.3, 2.0, p)
    wx, wy = lerp(205, 160, p), lerp(98, 148, p) + wbob(t)
    put(c, whale(fin=fin_state(t)), wx, wy, scale, flip=True)
    dt = u - CUE["hook_coin"]
    if dt >= 0:
        s = pop_scale(dt) * 2
        cx, cy = 66, 150 + wbob(t, 3, 3.2, 1)
        if s > 0.1:
            x, y, spr = put(c, coin(t, 5), cx, cy, s)
            halo(c, spr, x, y, 4, GOLD, 0.35 + 0.15 * math.sin(t * 6))
            put(c, coin(t, 5), cx, cy, s)
        burst(c, cx, cy, dt)
        if dt > 0.3:
            sparkle_ring(c, cx, cy, 22, t)


def scene_title(c):
    u, t = c.u, c.t
    # whale orbiting the 3
    ang = u * 1.7 + 2.6
    wx, wy = 135 + 100 * math.cos(ang), 128 + 26 * math.sin(ang)
    behind = math.sin(ang) < 0
    flip = math.sin(ang) > 0
    wsc = 1.0 if behind else 1.0

    def draw_whale():
        put(c, whale(fin=fin_state(t)), wx, wy + wbob(t), wsc, flip=flip)
    if behind:
        draw_whale()
    e = ease_out_bounce((u - 0.15) / 0.9)
    three = big_three()
    land_y = 168
    by = lerp(-40, land_y, e) if u >= 0.15 else -200
    sx = sy = 1.0
    for amp, hit in zip((1.0, 0.5, 0.25), BOUNCE_HITS):
        k = u - hit
        if 0 <= k < 0.14:
            q = 1 - k / 0.14
            sx, sy = 1 + 0.22 * q * amp, 1 - 0.18 * q * amp
    if u > 1.3:
        by += wbob(t, 2, 2.2)
    if u >= 0.15:
        put(c, three, 135, by, 1.0, anchor="b", sx=sx, sy=sy)
        if u > 1.2:
            sparkle_ring(c, 135, by - 44, 52, t, 6)
    if not behind:
        draw_whale()
    # three step tiles, right to left (Arabic reading order)
    for i, (name, x) in enumerate((("backpack", 200), ("mailbox", 135), ("check", 70))):
        dt = u - CUE["title_icons"][i]
        s = pop_scale(dt)
        if s > 0.05:
            tile = Image.new("RGBA", (36, 36), rgba(NAVY2))
            td = ImageDraw.Draw(tile)
            td.rectangle((0, 0, 35, 35), outline=rgba(PURPLE_L))
            td.rectangle((1, 1, 34, 34), outline=rgba(INK))
            ic = icon(name).resize((32, 32), Image.NEAREST)
            tile.paste(ic, (2, 2), ic)
            tile = outline(tile)
            put(c, tile, x, 214 + wbob(t, 1, 3, i), s)
            num = px_text(str(i + 1), GOLD, 1, INK)
            put(c, num, x, 240, s)
        if i < 2 and dt > 0.2:
            ax = x - 30 - (int(t * 4) % 2)
            c.d.polygon([(ax - 6, 214), (ax, 208), (ax, 220)], fill=PINK, outline=INK)


def scene_wallet(c):
    u, t = c.u, c.t
    put_badge(c, 1, *BADGE_POS, CUE["wallet_badge"])
    drop = CUE["wallet_drop"]
    wy0 = 96
    wy = wy0 + wbob(t) - 14 * ease_in_out((u - drop) / 0.6)
    wx = 160
    bp = backpack()
    bp_h = bp.height * 2
    carry_y = wy0 + 34 + bp_h / 2
    g = 700.0
    land_bottom = ROOF_C[1]
    fall = land_bottom - (carry_y + bp_h / 2)
    land = drop + math.sqrt(2 * fall / g)
    if u < drop:
        bx, by = 130 + wbob(t, 1, 4), carry_y + wbob(t)
        # little string from the whale
        c.d.line((140, wy + 24, 132, by - bp_h / 2), fill=CYAN_L)
        put(c, bp, bx, by, 2)
        put(c, whale(fin=fin_state(t)), wx, wy, 2, flip=True)
        return
    put(c, whale(fin=fin_state(t), eye="open"), wx, wy, 2, flip=True)
    if u < land:
        dtf = u - drop
        by = carry_y + 0.5 * g * dtf * dtf
        put(c, bp, 130, by, 2)
        return
    k = u - land
    sx = sy = 1.0
    if k < 0.16:
        q = 1 - k / 0.16
        sx, sy = 1 + 0.2 * q, 1 - 0.16 * q
    x, y, spr = put(c, bp, 135, land_bottom, 2, anchor="b", sx=2 * sx, sy=2 * sy)
    halo(c, spr, x, y, 7, CYAN, 0.45 + 0.2 * math.sin(t * 5))
    put(c, bp, 135, land_bottom, 2, anchor="b", sx=2 * sx, sy=2 * sy)
    dust(c, 135, land_bottom, k)
    top = (135, land_bottom - bp_h + 10)
    for i, go in enumerate(CUE["wallet_coins"]):
        dt = u - go
        fl = CUE["wallet_flight"]
        if 0 <= dt < fl:
            s = ease_in_out(dt / fl)
            p = qbez((104, wy + 8), (118 - i * 6, wy - 40), top, s)
            put_coin(c, p[0], p[1], t, 1, i)
            draw_sparkle(c.d, p[0] + 6, p[1] - 6, 1, GOLD, WHITE)
        burst(c, top[0], top[1], dt - fl, 6, 16, 0.35)
    if u > CUE["wallet_coins"][-1] + 0.8:
        sparkle_ring(c, 135, land_bottom - 30, 40, t, 5)


def ticker(c, x, y, w, u, lit, text="0x7a3F9cE2b81D4f0A6e5B   "):
    c.d.rectangle((x - 1, y - 1, x + w, y + 13), fill=INK)
    c.d.rectangle((x, y, x + w - 1, y + 12), fill=NAVY if lit else INK, outline=CYAN if lit else INDIGO)
    if not lit:
        return
    strip = px_text(text + text, CYAN)
    unit = int(PS8.getlength(text))
    off = int(u * 26) % unit
    win = strip.crop((off, 0, off + w - 6, strip.height))
    c.img.paste(win, (x + 3, y + 3), win)


def scene_receive(c):
    u, t = c.u, c.t
    put_badge(c, 2, *BADGE_POS, CUE["recv_badge"])
    lit = u >= CUE["recv_lit"]
    got = u >= CUE["recv_coin_in"] + 0.12
    mb = mailbox(lit=lit, flag_up=got, face="happy" if got else None)
    x, y, spr = put(c, mb, ROOF_C[0], ROOF_C[1], 2, anchor="b")
    if lit:
        halo(c, spr, x, y, 6, PINK if int(u * 4) % 2 else GOLD, 0.35 + 0.15 * math.sin(t * 6))
        put(c, mb, ROOF_C[0], ROOF_C[1], 2, anchor="b")
    # address ticker mounted on the mailbox
    ty = y - 22
    c.d.rectangle((ROOF_C[0] - 20, ty + 13, ROOF_C[0] - 18, y + 2), fill=PURPLE)
    c.d.rectangle((ROOF_C[0] + 17, ty + 13, ROOF_C[0] + 19, y + 2), fill=PURPLE)
    ticker(c, ROOF_C[0] - 52, ty, 104, u - CUE["recv_lit"], lit)
    if lit and u - CUE["recv_lit"] < 0.25:
        burst(c, ROOF_C[0], y + 20, u - CUE["recv_lit"], 8, 34, 0.35, (PINK_L, GOLD, WHITE))
    # QR sign on the right roof
    s = pop_scale(u - CUE["recv_qr"])
    if s > 0.05:
        qr = qr_sprite()
        c.d.rectangle((ROOF_R[0] - 20, ROOF_R[1] - 12, ROOF_R[0] - 18, ROOF_R[1] - 1), fill=PURPLE)
        c.d.rectangle((ROOF_R[0] + 18, ROOF_R[1] - 12, ROOF_R[0] + 20, ROOF_R[1] - 1), fill=PURPLE)
        put(c, qr, ROOF_R[0], ROOF_R[1] - 10 - qr.height * s / 2, s)
        if u > CUE["recv_qr"] + 0.3 and int(t * 3) % 3 == 0:
            draw_sparkle(c.d, ROOF_R[0] + 24, ROOF_R[1] - 66, 2, CYAN, WHITE)
    # whale + coin
    wx, wy = 62, 92 + wbob(t)
    put(c, whale(fin=fin_state(t), eye="open"), wx, wy, 1.0 + (1.0 if True else 0), flip=False)
    go, arrive = CUE["recv_coin_go"], CUE["recv_coin_in"]
    slot = (ROOF_C[0] - 2, y + 26)
    if go <= u < arrive + 0.12:
        s = ease_in_out((u - go) / (arrive - go))
        p = qbez((wx + 52, wy + 6), (ROOF_C[0] + 10, 40), slot, s)
        shrink = 1.0 - clamp((u - arrive) / 0.12)
        for k in range(1, 4):
            q = qbez((wx + 52, wy + 6), (ROOF_C[0] + 10, 40), slot, max(0, s - k * 0.05))
            c.d.point((int(q[0]), int(q[1])), fill=[GOLD, GOLD_D, PURPLE_L][k - 1])
        if shrink > 0.05:
            put_coin(c, p[0], p[1], t, 2 * shrink if u >= arrive else 2)
    dt = u - arrive
    burst(c, slot[0], slot[1], dt, 8, 30, 0.5)
    if 0 <= dt < 1.0:
        plus = px_text("+1", GOLD, 2, INK)
        put(c, plus, ROOF_C[0] + 46, slot[1] - 18 - 20 * ease_out_cubic(dt), 1)


def scene_key(c):
    u, t = c.u, c.t
    kx, ky = 118, 152
    s = pop_scale(u - CUE["key_in"])
    if s > 0.05:
        k = key_sprite()
        x, y, spr = put(c, k, kx, ky + wbob(t, 2, 3), 3 * s)
        halo(c, spr, x, y, 7, GOLD, 0.4 + 0.15 * math.sin(t * 6))
        put(c, k, kx, ky + wbob(t, 2, 3), 3 * s)
        burst(c, kx, ky, u - CUE["key_in"], 10, 50, 0.5)
        if u < CUE["key_cover"] + 0.4:
            sparkle_ring(c, kx, ky, 56, t, 5)
    cv = CUE["key_cover"]
    m = ease_in_out((u - cv) / 0.5)
    wx, wy = lerp(222, 186, m), lerp(92, 118, m) + wbob(t)
    covering = u >= cv + 0.3
    put(c, whale(fin=2 if covering else fin_state(t), eye="open", mouth="o" if covering else "smile"), wx, wy, 2, flip=True)
    if covering:
        f = ease_out_back((u - cv - 0.3) / 0.35, 1.4)
        fl = flipper()
        fl = fl.resize((max(2, int(fl.width * 2 * f)), max(2, int(fl.height * 2 * (0.4 + 0.6 * f)))), Image.NEAREST)
        fl = fl.rotate(-12 * f, resample=Image.NEAREST, expand=True)
        root = (wx - 18, wy + 26)
        cx = lerp(root[0], kx + 2, f)
        cy = lerp(root[1], ky + 2, f)
        c.img.paste(fl, (int(cx - fl.width / 2), int(cy - fl.height / 2)), fl)
    li = CUE["key_lock_in"]
    s = pop_scale(u - li)
    if s > 0.05:
        locked = u >= CUE["key_click"]
        lx, ly = kx - 4, ky + 6
        x, y, spr = put(c, padlock(locked), lx, ly, 3 * s)
        dt = u - CUE["key_click"]
        if locked:
            halo(c, spr, x, y, 6, RED if dt < 0.5 else PINK, 0.5 if dt < 0.5 else 0.25)
            put(c, padlock(True), lx, ly, 3)
            if dt < 0.35:
                r = int(14 + 60 * ease_out_cubic(dt / 0.35))
                c.d.ellipse((lx - r, ly - r, lx + r, ly + r), outline=WHITE if dt < 0.15 else PINK)
            if dt < 0.16:
                c.shake = (2 if int(dt * 60) % 2 else -2, 1)
            burst(c, lx, ly - 30, dt, 8, 28, 0.4, (WHITE, RED, PINK_L))


# ---- step 3: the phone
SEND_HAND = [(tt * SEND_K, x, y) for tt, x, y in [
    (0.45, 160, 334), (0.95, 140, 191), (1.3, 140, 191), (1.62, 150, 126), (2.0, 150, 126),
    (2.3, 152, 170), (2.85, 232, 264), (4.25, 232, 264), (4.45, 140, 250), (4.8, 140, 250)]]


def hand_pos(u):
    ks = SEND_HAND
    if u <= ks[0][0]:
        return ks[0][1:]
    for (t0, x0, y0), (t1, x1, y1) in zip(ks, ks[1:]):
        if u <= t1:
            s = ease_in_out((u - t0) / (t1 - t0))
            return lerp(x0, x1, s), lerp(y0, y1, s)
    return ks[-1][1:]


def button(c, box, color, dark, label, pressed, off):
    x0, y0, x1, y1 = box
    dy = 2 if pressed else 0
    c.d.rectangle((x0, y0 + 2, x1, y1 + 2), fill=INK)
    c.d.rectangle((x0, y0 + dy, x1, y1 + dy), fill=dark if pressed else color, outline=INK)
    c.d.line((x0 + 1, y1 + dy - 1, x1 - 1, y1 + dy - 1), fill=dark)
    c.d.line((x0 + 2, y0 + dy + 1, x0 + 10, y0 + dy + 1), fill=WHITE)
    lab = label_full(label, 19, NAVY, 0)
    cx, cy = (x0 + x1) / 2 * PX, (y0 + y1 + 2 * dy) / 2 * PX
    c.ov.append((lab, int(cx - lab.shape[1] / 2), int(cy - lab.shape[0] / 2)))


def scene_send(c):
    u, t = c.u, c.t
    put_badge(c, 3, *BADGE_POS, 0.2)
    # rooftops: my backpack (left) and my friend's mailbox (right)
    put(c, backpack(), ROOF_L[0], ROOF_L[1], 1, anchor="b")
    first_arrive = CUE["send_coins"] + CUE["send_coin_flight"]
    got = u >= first_arrive
    mb = mailbox(lit=got, flag_up=got, face="happy" if got else None)
    mx, my, mspr = put(c, mb, ROOF_R[0], ROOF_R[1], 2, anchor="b")
    if got:
        halo(c, mspr, mx, my, 5, PINK, 0.3 + 0.1 * math.sin(t * 6))
        put(c, mb, ROOF_R[0], ROOF_R[1], 2, anchor="b")
    # whale: watches the phone, then floats over the left roof
    wm = ease_in_out((u - CUE["send_out"]) / 0.6)
    wx, wy = lerp(30, 56, wm), lerp(150, 196, wm) + wbob(t)
    put(c, whale(fin=fin_state(t)), wx, wy, 1)
    # coin stream across the skyline
    slot = (ROOF_R[0] - 2, my + 26)
    start = (ROOF_L[0], ROOF_L[1] - 30)
    ctrl = (135, 70)
    for i in range(5):
        go = CUE["send_coins"] + i * CUE["send_coin_gap"]
        dt = u - go
        fl = CUE["send_coin_flight"]
        if 0 <= dt < fl:
            s = ease_in_out(dt / fl)
            for k in range(1, 5):
                q = qbez(start, ctrl, slot, max(0, s - k * 0.04))
                c.d.point((int(q[0]), int(q[1])), fill=[GOLD, GOLD_D, PINK_D, PURPLE_L][k - 1])
            p = qbez(start, ctrl, slot, s)
            put_coin(c, p[0], p[1], t, 2 if s < 0.9 else 1, i * 0.8)
        burst(c, slot[0], slot[1], dt - fl, 6, 18, 0.3)
    hd = u - CUE["send_heart"]
    if hd >= 0:
        s = pop_scale(hd)
        put(c, heart(), ROOF_R[0], my - 22 - 10 * ease_out_cubic(hd / 0.8) + wbob(t, 2, 4), 3 * s)
        burst(c, ROOF_R[0], my - 30, hd, 8, 30, 0.45, (PINK, PINK_L, WHITE, GOLD))

    # phone
    if u < CUE["send_out"]:
        off = int(lerp(300, 0, ease_out_back(u / 0.45, 1.2)))
    else:
        off = int(lerp(0, -330, ease_in_cubic((u - CUE["send_out"]) / 0.4)))
    if off <= -320:
        return
    x0, y0, x1, y1 = 68, 58 + off, 202, 286 + off
    d = c.d
    d.rounded_rectangle((x0 + 3, y0 + 4, x1 + 3, y1 + 4), radius=10, fill=INK)
    d.rounded_rectangle((x0, y0, x1, y1), radius=10, fill=INK)
    d.rounded_rectangle((x0 + 2, y0 + 2, x1 - 2, y1 - 2), radius=9, fill=PURPLE)
    d.line((x0 + 4, y0 + 14, x0 + 4, y1 - 14), fill=PURPLE_L)
    d.line((x1 - 4, y0 + 14, x1 - 4, y1 - 14), fill=INDIGO)
    sx0, sy0, sx1, sy1 = x0 + 7, y0 + 12, x1 - 7, y1 - 12
    d.rectangle((sx0, sy0, sx1, sy1), fill=(18, 15, 58))
    bt_rows = [(sy0 + k * 2) for k in range(6)]
    for k, ry in enumerate(bt_rows):
        for rx in range(sx0 + (k % 2), sx1, 2 + k):
            d.point((rx, ry), fill=INDIGO)
    d.rectangle((x0 + 56, y0 + 5, x1 - 56, y0 + 7), fill=INK)
    tap = lambda tt: abs(u - tt) < 0.07
    if u < CUE["send_screen_b"]:
        lab = label_full("محفظة الكريبتو", 17, WHITE)
        c.ov.append((lab, int((sx0 + sx1) / 2 * PX - lab.shape[1] / 2), int((sy0 + 4) * PX)))
        put(c, coin(t, 3), sx0 + 34, sy0 + 46, 2)
        bal = px_text("25", GOLD, 2, INK)
        c.img.paste(bal, (sx0 + 52, sy0 + 38), bal)
        lab = label_full("رصيدك", 16, PINK_L)
        c.ov.append((lab, int((sx0 + sx1) / 2 * PX - lab.shape[1] / 2), int((sy0 + 66) * PX)))
        button(c, (sx0 + 10, sy0 + 108, sx1 - 10, sy0 + 132), PINK, PINK_D, "إرسال", tap(CUE["send_tap1"]), off)
        button(c, (sx0 + 10, sy0 + 142, sx1 - 10, sy0 + 166), CYAN, (40, 150, 210), "استلام", False, off)
    else:
        lab = label_full("إرسال", 19, WHITE)
        c.ov.append((lab, int((sx0 + sx1) / 2 * PX - lab.shape[1] / 2), int((sy0 + 4) * PX)))
        lab = label_full("العنوان", 16, PINK_L)
        c.ov.append((lab, int((sx1 - 6) * PX - lab.shape[1]), int((sy0 + 26) * PX)))
        checked = u >= CUE["send_check"]
        fb = (sx0 + 5, sy0 + 44, sx1 - 5, sy0 + 62)
        pasted = u >= CUE["send_paste"]
        d.rectangle(fb, fill=NAVY, outline=CYAN if checked else (PINK if pasted and u < CUE["send_paste"] + 0.2 else PURPLE_L))
        if pasted:
            a = px_text("0x7a3F..9cE2", WHITE if u < CUE["send_paste"] + 0.15 else CYAN_L)
            c.img.paste(a, (fb[0] + 4, fb[1] + 6), a)
            burst(c, (fb[0] + fb[2]) / 2, fb[1] + 9, u - CUE["send_paste"], 6, 40, 0.3)
        elif int(u * 4) % 2:
            d.rectangle((fb[0] + 4, fb[1] + 5, fb[0] + 5, fb[1] + 13), fill=CYAN)
        if CUE["send_tap_field"] - 0.05 <= u < CUE["send_paste"] + 0.5:
            chip = label_full("لصق", 14, INK, 0)
            cx0 = fb[0] + 2
            d.rectangle((cx0, fb[1] - 17, cx0 + 30, fb[1] - 3), fill=CYAN, outline=INK)
            c.ov.append((chip, int((cx0 + 15) * PX - chip.shape[1] / 2), int((fb[1] - 10) * PX - chip.shape[0] / 2)))
        lab = label_full("المبلغ", 16, PINK_L)
        c.ov.append((lab, int((sx1 - 6) * PX - lab.shape[1]), int((sy0 + 70) * PX)))
        ab = (sx0 + 5, sy0 + 88, sx1 - 5, sy0 + 114)
        d.rectangle(ab, fill=NAVY, outline=PURPLE_L)
        typed = "".join(ch for ch, tt in zip("10", CUE["send_type"]) if u >= tt)
        if typed:
            am = px_text(typed, GOLD, 2, INK)
            c.img.paste(am, (ab[0] + 6, ab[1] + 5), am)
        if pasted and u < CUE["send_mag1"][0] and int(u * 4) % 2:
            cx = ab[0] + 6 + len(typed) * 16 + 2
            d.rectangle((cx, ab[1] + 6, cx + 1, ab[1] + 20), fill=GOLD)
        put(c, coin_w(12), ab[2] - 12, (ab[1] + ab[3]) / 2, 1)
        # two magnifier passes
        for n, (m0, m1) in enumerate((CUE["send_mag1"], CUE["send_mag2"])):
            if m0 <= u < m1:
                s = ease_in_out((u - m0) / (m1 - m0))
                lx = lerp(fb[0] + 10, fb[2] - 14, s if n == 0 else 1 - s)
                ly = fb[1] + 9
                put(c, magnifier(), lx + 7, ly + 8, 2)
        for n, m1 in enumerate((CUE["send_mag1"][1], CUE["send_mag2"][1])):
            if u >= m1:
                tk = tick()
                put(c, tk, fb[0] + 6 + n * 12, fb[3] + 8, pop_scale(u - m1, 0.2))
        if checked:
            s = pop_scale(u - CUE["send_check"])
            cb = icon("check")
            put(c, cb, fb[2] - 2, fb[1] - 1, 1.5 * s)
            burst(c, fb[2] - 2, fb[1], u - CUE["send_check"], 8, 24, 0.4)
        button(c, (sx0 + 10, sy0 + 168, sx1 - 10, sy0 + 192), PINK, PINK_D, "إرسال", tap(CUE["send_tap2"]), off)
        if u >= CUE["send_tap2"] + 0.05:
            d.rectangle((sx0, sy0, sx1, sy1), outline=CYAN)
    # hand pointer
    if 0.45 * SEND_K <= u < CUE["send_out"] + 0.1:
        hx, hy = hand_pos(u)
        press = any(abs(u - tt) < 0.07 for tt in (CUE["send_tap1"], CUE["send_tap_field"], CUE["send_tap2"]))
        hs = hand()
        hs2 = hs.resize((hs.width * 2, hs.height * 2), Image.NEAREST)
        c.img.paste(hs2, (int(hx) - 6, int(hy + off + (2 if press else 0))), hs2)
        if press:
            draw_sparkle(c.d, hx, hy + off - 2, 3, WHITE, WHITE)


def scene_mistake(c):
    u, t = c.u, c.t
    land = CUE["mis_land"]
    bad = u >= land
    # right mailbox: the intended friend; left mailbox: the wrong one (coin lands there)
    gx, gy, gspr = put(c, mailbox(lit=False, face=None), ROOF_R[0], ROOF_R[1], 2, anchor="b")
    wrong = mailbox(tone="gray", flag_up=bad, face="sad" if bad else None)
    bx, by, bspr = put(c, wrong, ROOF_L[0], ROOF_L[1], 2, anchor="b")
    if bad and u - land < 0.9 and int((u - land) * 8) % 2 == 0:
        halo(c, bspr, bx, by, 5, RED, 0.6)
        put(c, wrong, ROOF_L[0], ROOF_L[1], 2, anchor="b")
    # address tags: correct ends in 9cE2, wrong one ends in 9cE3
    for (rx, ry, txt, col) in ((ROOF_R[0], gy - 14, "9cE2", CYAN), (ROOF_L[0], by - 14, "9cE3", RED)):
        c.d.rectangle((rx - 19, ry - 2, rx + 19, ry + 10), fill=INK, outline=col)
        tg = px_text(txt, col)
        c.img.paste(tg, (rx - tg.width // 2, ry + 1), tg)
    # whale tosses the coin
    sad = u >= land + 0.15
    wx, wy = 150, 92 + wbob(t)
    put(c, whale(fin=fin_state(t), eye="sad" if sad else "open", mouth="sad" if sad else "smile",
                 tear=sad and int(t * 3) % 2 == 0), wx, wy, 2, flip=True)
    go = CUE["mis_go"]
    slot = (ROOF_L[0] - 2, by + 26)
    if go <= u < land + 0.1:
        s = ease_in_out((u - go) / (land - go))
        p = qbez((wx - 50, wy + 10), (120, 70), slot, s)
        put_coin(c, p[0], p[1], t, 2 * (1 - clamp((u - land) / 0.1)) if u >= land else 2)
    if bad:
        dt = u - land
        if dt < 0.3:
            c.shake = ((3 if int(dt * 60) % 2 else -3), (2 if int(dt * 45) % 2 else -1))
        if int(dt * 6) % 2 == 0 or dt > 1.0:
            put(c, xmark(), ROOF_L[0], by - 40 + wbob(t, 2, 5), 2 * pop_scale(dt, 0.2))
        burst(c, slot[0], slot[1], dt, 8, 30, 0.4, (RED, PINK, WHITE))
    ud = u - CUE["mis_undo"]
    if ud >= 0:
        s = pop_scale(ud)
        cx, cy, r = 135, 200, int(18 * s)
        if r > 2:
            c.d.ellipse((cx - r - 4, cy - r - 4, cx + r + 4, cy + r + 4), fill=NAVY2)
            c.d.arc((cx - r, cy - r, cx + r, cy + r), 200, 500, fill=PURPLE_L, width=3)
            ax, ay = cx + int(r * math.cos(math.radians(200))), cy + int(r * math.sin(math.radians(200)))
            c.d.polygon([(ax - 6, ay - 1), (ax + 4, ay - 1), (ax - 1, ay + 7)], fill=PURPLE_L)
            c.d.ellipse((cx - r - 4, cy - r - 4, cx + r + 4, cy + r + 4), outline=RED, width=3)
            c.d.line((cx - r, cy + r, cx + r, cy - r), fill=RED, width=3)


def scene_cta(c):
    u, t = c.u, c.t
    w0, w1 = CUE["cta_wink"]
    wink = w0 <= u < w1
    wx, wy = 135, 138 + wbob(t, 3, 2.2)
    put(c, whale(fin=fin_state(t), eye="wink" if wink else "open"), wx, wy, 3, flip=False)
    if wink:
        draw_sparkle(c.d, wx + 52, wy - 24, 3, GOLD, WHITE)
    hd = u - CUE["cta_heart"]
    if hd >= 0:
        s = pop_scale(hd)
        put(c, heart(), 210, 72 + wbob(t, 3, 3), 3 * s)
        burst(c, 210, 72, hd, 10, 36, 0.5, (PINK, PINK_L, WHITE, GOLD))
        for i in range(4):
            life = ((u - CUE["cta_heart"]) * 0.7 + i * 0.25) % 1.0
            hx = 70 + i * 40 + 6 * math.sin(t * 3 + i)
            put(c, heart(), hx, 250 - life * 130, 1)
    rd = u - CUE["cta_rocket"]
    if rd >= 0:
        ry = ROOF_L[1] - 12 - 0.5 * 260 * rd * rd - 10 * rd
        rx = ROOF_L[0] + 6 * rd * rd
        for k in range(6):
            pd = rd - k * 0.08
            if pd > 0:
                py = ROOF_L[1] - 0.5 * 260 * pd * pd - 10 * pd + 4
                sz = int(2 + k * 0.6)
                c.d.rectangle((int(rx - sz + math.sin(k) * 3), int(py), int(rx + sz + math.sin(k) * 3), int(py + sz * 2)),
                              fill=PURPLE_L if k > 2 else PINK_L)
        fl = 4 + int(3 * abs(math.sin(t * 30)))
        c.d.polygon([(int(rx) - 3, int(ry) + 10), (int(rx) + 3, int(ry) + 10), (int(rx), int(ry) + 10 + fl * 2)], fill=GOLD)
        c.d.point((int(rx), int(ry) + 12), fill=WHITE)
        put(c, rocket(), rx, ry, 2)
    else:
        put(c, rocket(), ROOF_L[0], ROOF_L[1], 2, anchor="b")
    if u > 1.5:
        sparkle_ring(c, wx, wy, 80, t, 6)


# ---- topic banner (every scene before the outro)
def draw_banner(c):
    t = c.t
    lab = label_full(TOPIC, 23, GOLD_L, 2)
    tw = lab.shape[1] / PX
    drop = int(round(-60 * (1 - ease_out_back((t - 0.35) / 0.45, 1.6))))
    cx, y0, h = 135, 28 + drop, 26
    x0, x1 = int(cx - tw / 2 - 22), int(cx + tw / 2 + 22)
    d = c.d
    for side in (-1, 1):  # folded ribbon tails
        xe = x0 if side < 0 else x1
        xo = xe - side * 4
        tail_x = xe + side * 14
        d.polygon([(xo, y0 + 7), (tail_x, y0 + 7), (tail_x - side * 5, y0 + 17), (tail_x, y0 + 28), (xo, y0 + 28)],
                  fill=PINK_D, outline=INK)
        d.polygon([(xe, y0 + h), (xe - side * 4, y0 + h), (xe - side * 4, y0 + h + 4)], fill=INK)
    d.rectangle((x0 - 1, y0 - 1, x1 + 1, y0 + h + 1), fill=INK)
    d.rectangle((x0, y0, x1, y0 + h), fill=NAVY2, outline=GOLD)
    d.line((x0 + 2, y0 + 2, x1 - 2, y0 + 2), fill=INDIGO)
    d.line((x0 + 1, y0 + h - 1, x1 - 1, y0 + h - 1), fill=GOLD_D)
    for k, xx in enumerate((x0 + 11, x1 - 11)):
        put(c, coin(t, 4, k * 1.5), xx, y0 + h / 2 + 1, 1)
    c.ov.append((lab, int(cx * PX - lab.shape[1] / 2), int((y0 + h / 2 + 1) * PX - lab.shape[0] / 2)))


# ---- Miran Gold outro
@lru_cache(None)
def logo_full(size):
    return np.array(Image.open(LOGO_PATH).convert("RGBA").resize((size, size), Image.LANCZOS))


@lru_cache(None)
def gold_glyph(ch, scale=2):
    a = np.array(px_text(ch, WHITE, scale))
    on = a[..., 3] > 0
    h, w = on.shape
    yy = np.mgrid[0:h, 0:w][0]
    bt = bayer_tile(h, w)
    col = np.zeros((h + 2, w + 1, 4), np.uint8)
    col[2:, 1:][on] = rgba(PURPLE)
    body = np.zeros((h, w, 4), np.uint8)
    body[on] = rgba(GOLD)
    body[on & (bt < (0.45 - yy / h) * 2.4)] = rgba(GOLD_L)
    body[on & (bt < (yy / h - 0.6) * 2.4)] = rgba(GOLD_D)
    col[:h, :w][on] = body[on]
    return outline(Image.fromarray(col), INK)


OUTRO_C, LOGO_D = (135, 136), 380
BTN_Y = 316
_oy, _ox = np.mgrid[0:160, 0:160]
OUTRO_DIST = np.hypot(_ox - 79.5, _oy - 79.5)


def scene_outro(c):
    u, t = c.u, c.t
    cx, cy = OUTRO_C
    d = c.d
    # dithered dark panel behind the link and the disclaimer
    arr = np.array(c.img)
    bt = bayer_tile(LH, LW)
    reg = (slice(334, 394), slice(34, 236))
    m = bt[reg] < 0.6
    arr[reg][m] = INK
    c.img.paste(Image.fromarray(arr))
    # logo: pixel halo + gold ring, the real logo on top
    s = pop_scale(u - CUE["out_logo"], 0.4)
    if s > 0.02:
        R = 48 * s
        pulse = 0.55 + 0.15 * math.sin(t * 4)
        dd = OUTRO_DIST
        hb = bayer_tile(160, 160, cx - 80, cy - 80)
        ring = (dd > R + 3) & (dd < R + 18) & (hb < pulse * (1 - (dd - R - 3) / 15))
        halo_img = np.zeros((160, 160, 4), np.uint8)
        halo_img[ring] = rgba(GOLD)
        halo_img[ring & (dd > R + 10)] = rgba(GOLD_D)
        hi = Image.fromarray(halo_img)
        c.img.paste(hi, (cx - 80, cy - 80), hi)
        r = int(round(R))
        d.ellipse((cx - r - 4, cy - r - 4, cx + r + 4, cy + r + 4), fill=INK)
        d.ellipse((cx - r - 3, cy - r - 3, cx + r + 3, cy + r + 3), fill=GOLD)
        d.arc((cx - r - 3, cy - r - 3, cx + r + 3, cy + r + 3), 20, 160, fill=GOLD_D, width=2)
        d.arc((cx - r - 3, cy - r - 3, cx + r + 3, cy + r + 3), 200, 250, fill=GOLD_L, width=1)
        d.ellipse((cx - r - 1, cy - r - 1, cx + r + 1, cy + r + 1), fill=INK)
        size = max(8, int(LOGO_D * s) // 2 * 2)
        lg = logo_full(LOGO_D) if size == LOGO_D else logo_full(size)
        c.ov.append((lg, cx * PX - size // 2, cy * PX - size // 2))
        burst(c, cx, cy, u - CUE["out_logo"] - 0.1, 12, 70, 0.6)
    if u > 0.5:
        for i in range(3):
            ang = u * 1.3 + i * 2.094
            put_coin(c, cx + math.cos(ang) * 66, cy + math.sin(ang) * 62, t, 1, i)
        sparkle_ring(c, cx, cy, 76, t, 6)
    # whale friend
    w0, w1 = CUE["out_wink"]
    wx = lerp(-40, 42, ease_out_cubic((u - 0.2) / 0.8))
    put(c, whale(fin=fin_state(t), eye="wink" if w0 <= u < w1 else "open"), wx, 92 + wbob(t), 1)
    # MIRAN GOLD wordmark, letters drop in left to right
    word = "MIRAN GOLD"
    gw = [gold_glyph(ch) if ch != " " else None for ch in word]
    widths = [g.width if g else 8 for g in gw]
    total = sum(widths) + 2 * (len(word) - 1)
    x = 135 - total / 2
    for i, g in enumerate(gw):
        if g is not None:
            dt = u - CUE["out_word"] - i * 0.045
            if dt >= 0:
                yy = 210 - 14 * (1 - ease_out_back(dt / 0.25, 2.2))
                c.img.paste(g, (int(x), int(yy - g.height / 2)), g)
        x += widths[i] + 2
    # Telegram button
    bs = pop_scale(u - CUE["out_button"], 0.35)
    if bs > 0.05:
        bw, bh = 168 * bs, 26 * bs
        press = abs(u - CUE["out_tap"]) < 0.08
        dy = 2 if press else 0
        x0, y0, x1, y1 = int(135 - bw / 2), int(BTN_Y - bh / 2) + dy, int(135 + bw / 2), int(BTN_Y + bh / 2) + dy
        d.rectangle((x0 + 2, y0 + 3 - dy, x1 + 2, y1 + 3 - dy), fill=INK)
        d.rectangle((x0, y0, x1, y1), fill=(40, 150, 210) if press else CYAN, outline=INK)
        d.line((x0 + 1, y1 - 1, x1 - 1, y1 - 1), fill=(40, 150, 210))
        d.line((x0 + 3, y0 + 2, x0 + 16, y0 + 2), fill=WHITE)
        if bs > 0.95:
            px_, py_ = x1 - 16, (y0 + y1) // 2
            d.ellipse((px_ - 10, py_ - 10, px_ + 10, py_ + 10), fill=BLUE, outline=INK)
            d.polygon([(px_ - 6, py_), (px_ + 6, py_ - 6), (px_ + 3, py_ + 6), (px_ - 1, py_ + 2)], fill=WHITE)
            d.line((px_ - 1, py_ + 2, px_ + 6, py_ - 6), fill=CYAN_L)
            sh = (u - CUE["out_button"] - 0.5) % 1.6
            if sh < 0.5:
                sx_ = int(lerp(x0 + 6, x1 - 30, sh / 0.5))
                for k in range(3):
                    d.line((sx_ + k, y0 + 2, sx_ + k - 8, y1 - 2), fill=WHITE if k < 2 else CYAN_L)
            lab = label_full(OUTRO_BUTTON, 21, NAVY, 0)
            c.ov.append((lab, int(((x0 + x1 - 26) / 2) * PX - lab.shape[1] / 2), int(((y0 + y1) / 2 + 1) * PX - lab.shape[0] / 2)))
        burst(c, 135, BTN_Y, u - CUE["out_tap"], 10, 60, 0.45, (CYAN, WHITE, GOLD, PINK_L))
    # link in bio + disclaimer
    ls = pop_scale(u - CUE["out_link"])
    if ls > 0.5:
        lab = label_full(OUTRO_LINK, 19, GOLD_L, 2)
        c.ov.append((lab, W // 2 - lab.shape[1] // 2, 1388 - lab.shape[0] // 2))
        b = int(t * 4) % 2
        for xx in (135 - lab.shape[1] / 8 - 14, 135 + lab.shape[1] / 8 + 14):
            d.polygon([(int(xx) - 5, 344 + b), (int(xx) + 5, 344 + b), (int(xx), 350 + b)], fill=GOLD, outline=INK)
    if u >= CUE["out_disc"]:
        lab = label_full(OUTRO_DISCLAIMER, 13, (196, 186, 228), 1)
        c.ov.append((lab, W // 2 - lab.shape[1] // 2, 1524 - lab.shape[0] // 2))
    # the pointer taps the button
    if 2.55 <= u < 3.75:
        if u < CUE["out_tap"]:
            k = ease_in_out((u - 2.55) / 0.45)
            hx, hy = lerp(250, 150, k), lerp(440, BTN_Y + 4, k)
        else:
            k = ease_in_out((u - CUE["out_tap"] - 0.2) / 0.45)
            hx, hy = lerp(150, 250, k), lerp(BTN_Y + 4, 440, k)
        hs = hand()
        hs2 = hs.resize((hs.width * 2, hs.height * 2), Image.NEAREST)
        c.img.paste(hs2, (int(hx) - 6, int(hy) + (2 if abs(u - CUE["out_tap"]) < 0.08 else 0)), hs2)


SCENE_FN = dict(hook=scene_hook, title=scene_title, wallet=scene_wallet, receive=scene_receive,
                key=scene_key, send=scene_send, mistake=scene_mistake, cta=scene_cta, outro=scene_outro)

# ================================================================== TRANSITIONS
BS = 15
TC, TR = LW // BS, LH // BS
_rng = np.random.RandomState(9)
_noise = _rng.rand(TR, TC)
_cc, _rr = np.meshgrid(np.arange(TC), np.arange(TR))
ORDER_WIPE = (_cc / TC + _rr / TR * 0.7 + _noise * 0.35)
ORDER_WIPE = (ORDER_WIPE - ORDER_WIPE.min()) / (ORDER_WIPE.max() - ORDER_WIPE.min())
FLY_JITTER = (_noise - 0.5) * 22


def transition_layer(t):
    for b, kind in TRANS:
        if b - TH <= t < b + TH:
            p = (t - (b - TH)) / (2 * TH)
            break
    else:
        return None
    layer = Image.new("RGBA", (LW, LH), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    if kind == "wipe":
        if p < 0.5:
            amt = np.clip((p / 0.5 * 1.3 - ORDER_WIPE) * 3.4, 0, 1)
        else:
            amt = np.clip((ORDER_WIPE + 0.3 - (p - 0.5) / 0.5 * 1.3) * 3.4, 0, 1)
        cols = (PURPLE, INDIGO)
    else:
        cx = (_cc + 0.5) * BS
        if p < 0.5:
            whale_x = lerp(-80, LW + 80, p / 0.5)
            amt = np.clip((whale_x - 30 - cx + FLY_JITTER) / 28, 0, 1)
        else:
            front = lerp(-50, LW + 50, (p - 0.5) / 0.5)
            amt = np.clip((cx - front + FLY_JITTER) / 28, 0, 1)
        cols = (PINK_D, PINK)
    for r in range(TR):
        for col in range(TC):
            a = amt[r, col]
            if a <= 0:
                continue
            s = int(round(a * BS))
            if s <= 0:
                continue
            x0 = col * BS + (BS - s) // 2
            y0 = r * BS + (BS - s) // 2
            color = cols[(r + col) % 2]
            d.rectangle((x0, y0, x0 + s - 1, y0 + s - 1), fill=rgba(color))
            if s >= BS and kind == "fly" and (r * 7 + col * 3) % 5 == 0:
                d.point((x0 + 4, y0 + 4), fill=rgba(WHITE))
            if s >= BS and kind == "wipe" and (r * 5 + col * 3) % 7 == 0:
                d.point((x0 + 7, y0 + 7), fill=rgba(GOLD))
    if kind == "fly" and p < 0.55:
        wx = lerp(-80, LW + 80, p / 0.5)
        tt = t * 7
        spr = whale(fin=1 if int(tt) % 2 else 0)
        spr = spr.resize((spr.width * 3, spr.height * 3), Image.NEAREST)
        layer.paste(spr, (int(wx - spr.width / 2), int(232 + 12 * math.sin(p * 9) - spr.height / 2)), spr)
    return np.array(layer)


# ================================================================== FRAME
_yy, _xx = np.mgrid[0:LH, 0:LW]
VIGNETTE = np.clip(1.08 - 0.55 * (((_xx - LW / 2) / (LW * 0.75)) ** 2 + ((_yy - LH / 2) / (LH * 0.75)) ** 2), 0.62, 1.0)[..., None].astype(np.float32)
SCAN = np.ones((H, 1, 1), np.float32)
SCAN[3::4] = 0.86


def composite(frame, rgba_arr, x, y):
    h, w = rgba_arr.shape[:2]
    x0, y0 = max(0, x), max(0, y)
    x1, y1 = min(W, x + w), min(H, y + h)
    if x0 >= x1 or y0 >= y1:
        return
    src = rgba_arr[y0 - y:y1 - y, x0 - x:x1 - x]
    a = src[..., 3:4].astype(np.float32) / 255.0
    dst = frame[y0:y1, x0:x1]
    dst[:] = (src[..., :3] * a + dst * (1 - a)).astype(np.uint8)


def render_frame(fi):
    t = fi / FPS
    sc = scene_at(t)
    u = t - sc["start"]
    arr = background(t, u if sc["name"] == "cta" else None)
    c = Ctx(arr, t, u)
    SCENE_FN[sc["name"]](c)
    if sc["name"] != "outro":
        draw_banner(c)
    low = np.array(c.img)
    sx, sy = c.shake
    if sx or sy:
        low = np.roll(low, (sy, sx), axis=(0, 1))
    low = (low.astype(np.float32) * VIGNETTE).astype(np.uint8)
    # CRT glow from the bright pixels
    lum = low.max(axis=2).astype(np.float32)
    bright = (low.astype(np.float32) * np.clip((lum - 150) / 105, 0, 1)[..., None]).astype(np.uint8)
    glow = Image.fromarray(bright).filter(ImageFilter.GaussianBlur(3)).resize((W, H), Image.BILINEAR)
    frame = low.repeat(PX, 0).repeat(PX, 1)
    frame = np.minimum(frame.astype(np.uint16) + (np.asarray(glow, np.uint16) * 5 >> 3), 255).astype(np.uint8)
    for ov, x, y in c.ov:
        composite(frame, ov, x + sx * PX, y + sy * PX)
    for cap in CAPTIONS:
        r = caption_layer(cap, t)
        if r is not None:
            composite(frame, *r)
    tl = transition_layer(t)
    if tl is not None:
        composite(frame, tl.repeat(PX, 0).repeat(PX, 1), 0, 0)
    frame = (frame * SCAN).astype(np.uint8)
    return frame


def render_bytes(fi):
    return render_frame(fi).tobytes()


# ================================================================== AUDIO
SR = 44100


def _n(d):
    return int(d * SR)


def osc_square(freq, dur, duty=0.5):
    n = _n(dur)
    f = np.broadcast_to(np.asarray(freq, np.float64), (n,))
    ph = np.cumsum(f) / SR
    return np.where((ph % 1.0) < duty, 1.0, -1.0)


def osc_tri(freq, dur):
    n = _n(dur)
    f = np.broadcast_to(np.asarray(freq, np.float64), (n,))
    ph = np.cumsum(f) / SR % 1.0
    return 4 * np.abs(ph - 0.5) - 1


def dec(dur, tau, att=0.002):
    n = _n(dur)
    tt = np.arange(n) / SR
    e = np.exp(-tt / tau)
    a = np.clip(tt / att, 0, 1)
    return e * a


def lp(x, k):
    if k <= 1:
        return x
    return np.convolve(x, np.ones(k) / k, mode="same")


def steps(f0, f1, dur, nsteps):
    n = _n(dur)
    q = np.floor(np.linspace(0, nsteps, n, endpoint=False)) / max(1, nsteps - 1)
    return f0 + (f1 - f0) * np.clip(q, 0, 1)


def sfx(name, pitch=1.0):
    p = pitch
    if name == "blip":
        d = 0.07
        return lp(osc_square(np.linspace(880 * p, 1180 * p, _n(d)), d, 0.25) * dec(d, 0.03), 3) * 0.32
    if name == "tick":
        d = 0.018
        return lp(osc_square(2300 * p, d, 0.5) * dec(d, 0.006), 2) * 0.09
    if name == "tap":
        d = 0.035
        return lp(osc_square(np.linspace(1500, 900, _n(d)), d, 0.3) * dec(d, 0.012), 2) * 0.35
    if name == "pop":
        d = 0.08
        return lp(osc_square(np.linspace(300 * p, 780 * p, _n(d)), d, 0.5) * dec(d, 0.035), 5) * 0.24
    if name == "ding":
        a = osc_square(988 * p, 0.075, 0.5) * dec(0.075, 0.05)
        b = (osc_square(1319 * p, 0.5, 0.5) * 0.7 + osc_tri(2638 * p, 0.5) * 0.3) * dec(0.5, 0.15)
        return lp(np.concatenate([a, b]), 3) * 0.3
    if name == "sparkle":
        out = np.zeros(_n(0.36))
        for i, f in enumerate((1568, 2093, 2637, 3136, 4186)):
            s = osc_tri(f * p, 0.11) * dec(0.11, 0.045)
            o = _n(i * 0.042)
            out[o:o + len(s)] += s[:len(out) - o]
        return out * 0.22
    if name in ("whoosh", "whoosh_long"):
        d = 0.42 if name == "whoosh" else 0.8
        n = _n(d)
        rng = np.random.RandomState(int(p * 100))
        noise = rng.uniform(-1, 1, n)
        dark, bright = lp(noise, 40), lp(noise, 7)
        x = np.linspace(0, 1, n)
        env = np.sin(np.pi * np.clip(x, 0, 1) ** 0.8) ** 2
        mix = dark * (1 - env) + bright * env
        return mix * env * 0.9
    if name == "click":
        out = np.zeros(_n(0.16))
        rng = np.random.RandomState(4)
        nz = rng.uniform(-1, 1, _n(0.008))
        c1 = (nz - lp(nz, 5)) * dec(0.008, 0.003) + osc_square(1900, 0.008) * dec(0.008, 0.004) * 0.6
        c2 = osc_square(950, 0.02, 0.5) * dec(0.02, 0.007)
        th = np.sin(2 * np.pi * np.cumsum(np.linspace(140, 60, _n(0.09))) / SR) * dec(0.09, 0.03)
        out[:len(c1)] += c1 * 0.9
        o = _n(0.05)
        out[o:o + len(c2)] += c2 * 0.8
        out[o:o + len(th)] += th * 0.9
        return lp(out, 2) * 0.55
    if name == "buzz":
        def part(dd):
            x = osc_square(110, dd, 0.5) + osc_square(117, dd, 0.5) + 0.5 * osc_square(55, dd, 0.3)
            tt = np.arange(_n(dd)) / SR
            gate = (((tt * 30) % 1.0) < 0.75).astype(float)
            return lp(x * gate * dec(dd, 0.5, 0.004), 6)
        out = np.zeros(_n(0.62))
        a, b = part(0.17), part(0.34)
        out[:len(a)] += a
        o = _n(0.24)
        out[o:o + len(b)] += b
        return out * 0.2
    if name == "boing":
        d = 0.32
        n = _n(d)
        tt = np.arange(n) / SR
        f = np.linspace(170, 560, n) + 45 * np.sin(2 * np.pi * 18 * tt)
        return lp(osc_square(f, d, 0.3) * dec(d, 0.14), 4) * 0.3
    if name == "thud":
        d = 0.2
        th = np.sin(2 * np.pi * np.cumsum(np.linspace(160, 50, _n(d))) / SR) * dec(d, 0.07)
        rng = np.random.RandomState(7)
        nz = lp(rng.uniform(-1, 1, _n(d)), 30) * dec(d, 0.03)
        return (th + nz * 2) * 0.55
    if name == "power":
        d = 0.26
        return lp(osc_square(steps(300, 1500, d, 10), d, 0.25) * dec(d, 0.2), 3) * 0.22
    if name == "fall":
        d = 0.36
        return lp(osc_square(steps(1300, 350, d, 12), d, 0.25) * dec(d, 0.3), 3) * 0.16
    if name == "check":
        a = osc_square(1046 * p, 0.05, 0.25) * dec(0.05, 0.03)
        b = osc_square(1318 * p, 0.09, 0.25) * dec(0.09, 0.05)
        return lp(np.concatenate([a, b]), 3) * 0.28
    if name == "error_lo":
        d = 0.2
        return lp(osc_square(np.linspace(230, 170, _n(d)), d, 0.5) * dec(d, 0.12), 5) * 0.22
    if name == "wipe":
        d = 0.3
        return lp(osc_square(steps(1600, 420, d, 8), d, 0.5) * dec(d, 0.25), 4) * 0.11
    if name == "bling":
        a = osc_square(1760, 0.05, 0.25) * dec(0.05, 0.04)
        b = osc_square(2637, 0.16, 0.25) * dec(0.16, 0.07)
        return lp(np.concatenate([a, b]), 3) * 0.24
    raise ValueError(name)


def sfx_events():
    ev = []
    S = lambda n: SC[n]["start"]
    for b, kind in TRANS:
        if b > 0:
            ev.append((b - TH + 0.02, "wipe" if kind == "wipe" else "whoosh", 1.0, 0.8 if kind == "wipe" else 0.7))
    for cap in CAPTIONS:
        ev.append((cap["cap_in"], "pop", 1.0, 0.8))
        for it in cap["items"]:
            ev.append((it["t"], "tick", 1.0 + 0.15 * h01(it["t"]), 1.0))
    # hook
    ev += [(0.05, "whoosh_long", 1.0, 1.0), (S("hook") + CUE["hook_coin"], "ding", 1.0, 1.0),
           (S("hook") + CUE["hook_sparkle"], "sparkle", 1.0, 0.8)]
    # title
    s = S("title")
    ev += [(s + BOUNCE_HITS[0], "boing", 1.0, 1.0), (s + BOUNCE_HITS[1], "blip", 0.7, 0.6),
           (s + BOUNCE_HITS[2], "blip", 0.8, 0.45), (s + CUE["title_sparkle"], "sparkle", 1.1, 0.7)]
    for i, tt in enumerate(CUE["title_icons"]):
        ev.append((s + tt, "blip", 1.0 + 0.25 * i, 0.8))
    # wallet
    s = S("wallet")
    drop = CUE["wallet_drop"]
    bp_h = backpack().height * 2
    carry_y = 96 + 34 + bp_h / 2
    land = drop + math.sqrt(2 * (ROOF_C[1] - (carry_y + bp_h / 2)) / 700.0)
    ev += [(s + CUE["wallet_badge"], "blip", 1.3, 0.7), (s + drop, "fall", 1.0, 1.0), (s + land, "thud", 1.0, 1.0),
           (s + land + 0.05, "power", 1.0, 0.6)]
    for i, go in enumerate(CUE["wallet_coins"]):
        ev.append((s + go + CUE["wallet_flight"], "ding", 1.0 + 0.12 * i, 0.85))
    # receive
    s = S("receive")
    ev += [(s + CUE["recv_badge"], "blip", 1.3, 0.7), (s + CUE["recv_lit"], "power", 1.0, 1.0),
           (s + CUE["recv_qr"], "blip", 1.2, 0.9), (s + CUE["recv_coin_go"], "whoosh", 1.3, 0.6),
           (s + CUE["recv_coin_in"], "ding", 1.0, 1.0), (s + CUE["recv_coin_in"] + 0.15, "blip", 1.5, 0.6)]
    # key
    s = S("key")
    ev += [(s + CUE["key_in"], "sparkle", 1.0, 1.0), (s + CUE["key_in"] + 0.05, "ding", 0.9, 0.6),
           (s + CUE["key_cover"], "whoosh", 1.1, 0.8), (s + CUE["key_cover"] + 0.3, "pop", 0.7, 0.8),
           (s + CUE["key_lock_in"], "blip", 0.9, 0.7), (s + CUE["key_click"], "click", 1.0, 1.0)]
    # send
    s = S("send")
    ev += [(s + 0.02, "whoosh", 1.4, 0.5), (s + CUE["send_tap1"], "tap", 1.0, 1.0),
           (s + CUE["send_screen_b"], "blip", 1.1, 0.6), (s + CUE["send_tap_field"], "tap", 1.0, 1.0),
           (s + CUE["send_paste"], "check", 1.2, 0.7), (s + CUE["send_type"][0], "blip", 1.4, 0.7),
           (s + CUE["send_type"][1], "blip", 1.5, 0.7), (s + CUE["send_mag1"][1], "check", 1.0, 0.8),
           (s + CUE["send_mag2"][1], "check", 1.12, 0.8), (s + CUE["send_check"] + 0.05, "ding", 1.12, 0.9),
           (s + CUE["send_tap2"], "tap", 1.0, 1.0), (s + CUE["send_out"], "whoosh", 1.0, 0.8),
           (s + CUE["send_coins"], "whoosh_long", 1.6, 0.6), (s + CUE["send_heart"], "sparkle", 1.0, 0.9)]
    for i in range(5):
        ev.append((s + CUE["send_coins"] + i * CUE["send_coin_gap"] + CUE["send_coin_flight"], "ding", 1.0 + 0.1 * i, 0.6))
    # mistake
    s = S("mistake")
    ev += [(s + CUE["mis_go"], "whoosh", 1.2, 0.6), (s + CUE["mis_land"], "buzz", 1.0, 1.0),
           (s + CUE["mis_undo"], "error_lo", 1.0, 1.0)]
    # cta
    s = S("cta")
    ev += [(s + CUE["cta_wink"][0], "bling", 1.0, 1.0), (s + CUE["cta_heart"], "ding", 1.33, 0.8),
           (s + CUE["cta_heart"] + 0.05, "sparkle", 1.2, 0.8), (s + CUE["cta_rocket"], "whoosh_long", 0.9, 0.9),
           ]
    # outro
    s = S("outro")
    ev += [(s + CUE["out_logo"], "sparkle", 1.0, 1.0), (s + CUE["out_logo"] + 0.05, "ding", 0.9, 0.8),
           (s + CUE["out_button"], "power", 1.0, 0.8), (s + CUE["out_link"], "blip", 1.2, 0.7),
           (s + CUE["out_tap"], "tap", 1.0, 1.0), (s + CUE["out_tap"] + 0.04, "bling", 1.0, 0.9),
           (s + CUE["out_wink"][0], "sparkle", 1.25, 0.6)]
    for i, ch in enumerate("MIRAN GOLD"):
        if ch != " ":
            ev.append((s + CUE["out_word"] + i * 0.045, "tick", 1.0 + 0.05 * i, 1.6))
    ev.append((0.35, "pop", 1.3, 0.6))  # banner drops in
    return ev


def build_audio(path):
    n = _n(DURATION)
    mix = np.zeros(n + _n(2))
    for tt, name, pitch, vol in sfx_events():
        s = sfx(name, pitch) * vol
        o = _n(tt)
        mix[o:o + len(s)] += s
    mix = mix[:n]
    fade = _n(0.05)
    mix[-fade:] *= np.linspace(1, 0, fade)
    mix = np.tanh(mix * 1.1)
    mix = mix / max(1e-6, np.abs(mix).max()) * 0.89
    pcm = (mix * 32767).astype(np.int16)
    st = np.stack([pcm, pcm], axis=1)
    with wave.open(path, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(st.tobytes())


# ================================================================== MAIN
def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--out", default=os.path.join(HERE, "crypto_pixel_reel.mp4"))
    ap.add_argument("--stills", help="comma-separated seconds to save as PNG previews (no video)")
    ap.add_argument("--workers", type=int, default=max(1, cpu_count()))
    ap.add_argument("--crf", type=int, default=16)
    args = ap.parse_args()

    if args.stills:
        outdir = os.path.join(HERE, "previews")
        os.makedirs(outdir, exist_ok=True)
        for s in args.stills.split(","):
            fi = min(NFRAMES - 1, int(round(float(s) * FPS)))
            p = os.path.join(outdir, f"frame_{float(s):05.2f}s.png")
            Image.fromarray(render_frame(fi)).save(p)
            print("saved", p)
        return

    with tempfile.TemporaryDirectory(prefix="cryptoreel_") as tmp:
        rc = encode(args, os.path.join(tmp, "sfx.wav"))
    print(f"\nwrote {args.out}" if rc == 0 else f"\nffmpeg failed ({rc})")
    sys.exit(rc)


def encode(args, wav):
    build_audio(wav)
    cmd = ["ffmpeg", "-y", "-loglevel", "error",
           "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
           "-i", wav,
           "-map", "0:v", "-map", "1:a",
           "-c:v", "libx264", "-preset", "medium", "-tune", "animation", "-crf", str(args.crf),
           "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k",
           "-t", f"{DURATION:.3f}", "-movflags", "+faststart", args.out]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    with Pool(args.workers) as pool:
        for i, buf in enumerate(pool.imap(render_bytes, range(NFRAMES), chunksize=4)):
            proc.stdin.write(buf)
            if i % 30 == 0 or i == NFRAMES - 1:
                print(f"\rframe {i + 1}/{NFRAMES}", end="", file=sys.stderr, flush=True)
    proc.stdin.close()
    return proc.wait()


if __name__ == "__main__":
    main()

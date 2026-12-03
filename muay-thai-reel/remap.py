"""Time remap shared by the renderer and the audio builder (so picture and sound stay in sync)."""
import numpy as np
from scipy.ndimage import gaussian_filter1d
import edl


class Remap:
    """Local output time -> source time for one anchor list, with eased speed changes."""

    def __init__(self, anchors, freeze=None):
        self.anchors = anchors
        src = np.array([a[0] for a in anchors]); loc = np.array([a[1] for a in anchors])
        self.t0, self.t1 = loc[0], loc[-1]
        step = 1 / 600
        self.grid = np.arange(self.t0 - 0.3, self.t1 + 0.3, step)
        lin = np.interp(self.grid, loc, src, left=None, right=None)
        # linear extrapolation at both ends so the blur has something to eat
        s0 = (src[1] - src[0]) / (loc[1] - loc[0]); s1 = (src[-1] - src[-2]) / (loc[-1] - loc[-2])
        lin = np.where(self.grid < loc[0], src[0] + (self.grid - loc[0]) * s0, lin)
        lin = np.where(self.grid > loc[-1], src[-1] + (self.grid - loc[-1]) * s1, lin)
        self.src = gaussian_filter1d(lin, sigma=edl.RAMP_EASE / 2 / step)
        self.lin = lin
        self.freeze = freeze

    def __call__(self, t):
        if self.freeze and self.freeze[0] - 1e-6 <= t < self.freeze[1]:
            return float(np.interp(self.freeze[0], self.grid, self.lin))
        return float(np.interp(t, self.grid, self.src))

    def speed(self, t):
        d = 1 / 120
        return (self(t + d) - self(t - d)) / (2 * d)




def remap_array(anchors, freeze, lt):
    """Vectorised Remap for many local times at once (audio sample rate)."""
    rm = Remap(anchors, freeze)
    st = np.interp(lt, rm.grid, rm.src)
    if freeze:
        m = (lt >= freeze[0] - 1e-6) & (lt < freeze[1])
        st[m] = float(np.interp(freeze[0], rm.grid, rm.lin))
    return st

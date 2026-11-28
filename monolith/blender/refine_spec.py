"""Dimensions of the Bastion desk cube, in metres. Every bevel, gap and grain in the refine pass is sized from here."""
import math

EDGE = 0.4
HALF = EDGE / 2
TURN_DEGREES = 45.0  # the local (-x, -y) corner faces the camera

# Wide enough to hold a rim highlight: at 0.4 mm it was under a pixel in the wide shots.
BEVEL = 0.001
LIP_CHAMFER = 0.001
# The copper lining starts this far in from the outer faces; the lips in front of it are black.
COPPER_SETBACK = 0.0015
# A polished chamfer is never dead flat: this crown lets it pick up a line of light instead of one flat value.
LIP_CROWN = 0.00005

SLIT_FROM_TOP = 0.30
SLIT_GAP = 0.005
SLIT_DEPTH = 0.015
BODY_TOP = EDGE * (1 - SLIT_FROM_TOP) - SLIT_GAP / 2
LID_BOTTOM = BODY_TOP + SLIT_GAP
LID_LIFT = 0.08 * EDGE
# The open-state cameras stand this far above level. A sight line under the lifted lid falls LID_LIFT over
# VISIBLE_DEPTH, so nothing further in than that can be counted on to be seen.
OPEN_ELEVATION_DEGREES = 25.0
VISIBLE_DEPTH = LID_LIFT / math.tan(math.radians(OPEN_ELEVATION_DEGREES))

# The back of the slit's ceiling turns down into the lid's plug through this cove. It is the only thing a camera above
# the slit sees lit: it mirrors the channel below it, so the glow sits deep inside and fades toward the lips.
COVE_RADIUS = 0.003
COVE_SEGMENTS = 16
# Keeps the lid's plug off the body's land so the two never share a plane.
PLUG_CLEARANCE = 0.00005

# One channel for both states, cut in the slit's floor against its back wall. Its bed is the only emitter at the
# perimeter: closed, the cove above mirrors it out of the slit; lifted, it washes the channel's walls and the lid's rim.
# No sight line under 45 degrees reaches the bed.
CHANNEL_WIDTH = 0.004
CHANNEL_DEPTH = 0.009
# A second strip, low on the channel's wall under the plug: it fills the cove from deeper down, so the slit glows
# from within on top of what the copper reflects. Like the bed, nothing under 45 degrees sees it.
SLIT_STRIP_HEIGHT = 0.003
# From the slit's back wall to the first terrace: v03's land plus the channel that used to lie here.
CHANNEL_LAND = 0.007

# The deck under the lid is one level floor, as in the first lifted still (hero B8): stepped terraces read as square
# bands. It carries fine copper rings, flush with it, that step in toward the centre.
RINGS = 5
RING_PITCH = 0.009
RING_WIDTH = 0.0015
RING_OUTER = HALF - SLIT_DEPTH - CHANNEL_LAND

# Index marks sit on the second terrace, against its inner edge, where they can be seen under the lifted lid.
TICK_TERRACE = 2
TICK_PITCH = 0.002
TICK_LENGTH = 0.0025
TICK_LENGTH_TENTH = 0.0035
TICK_WIDTH = 0.00015
TICK_DEPTH = 0.0001
TICK_EDGE_GAP = 0.001
TICK_ZONE = 0.004
TICK_END_MARGIN = 0.002


def ring_radius(index):
    """Half-extent of the centre line of ring `index` (1-based, outermost first)."""
    return RING_OUTER - RING_PITCH * (index - 1)


if HALF - ring_radius(RINGS) > VISIBLE_DEPTH:
    raise ValueError('the innermost ring lies beyond the depth the open-state camera can see')

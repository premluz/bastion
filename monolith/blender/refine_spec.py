"""Dimensions of the Bastion desk cube, in metres. Every bevel, gap and grain in the refine pass is sized from here."""
EDGE = 0.4
HALF = EDGE / 2
TURN_DEGREES = 45.0  # the local (-x, -y) corner faces the camera

BEVEL = 0.0004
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
LID_LIFT = 0.035 * EDGE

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
# From the slit's back wall to the first terrace: v03's land plus the channel that used to lie here.
CHANNEL_LAND = 0.007

TERRACES = 5
TERRACE_STEP = 0.001
TERRACE_RATIO = 0.8
# Width of the chamfer's face; it is cut at 45 degrees.
TERRACE_CHAMFER = 0.0008
TERRACE_CHAMFER_LEG = TERRACE_CHAMFER / 2 ** 0.5
TERRACE_OUTER = HALF - SLIT_DEPTH - CHANNEL_LAND

# The well's floor is the emitter. At this depth no camera within 14 degrees of level sees it across the mouth.
WELL_DEPTH = 0.032
WELL_LIP = 0.0015
WELL_UNDERCUT = 0.006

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


def terrace_radius(index):
    """Outer half-extent of step `index`; index TERRACES is the mouth of the well."""
    return TERRACE_OUTER * TERRACE_RATIO ** index


def terrace_height(index):
    """Floor height of terrace `index` (1-based); 0 is the land the terraces step down from."""
    return BODY_TOP - TERRACE_STEP * index

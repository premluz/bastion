"""The opening film as data: what the vault is doing at any second. No Blender in here."""
import math

FPS = 24
DURATION = 16.5

LIFT = 0.2  # how far the lid rises; the cube is 2 tall
RINGS = 5
# Each ring starts this long after the one outside it, and takes RING_DRAW to run round from the front corner.
RING_STAGGER = 0.05
RING_DRAW = 0.35

# Slit light, as a share of its resting strength.
SLIT_SIGNAL = 1.45
SLIT_EMBER = 0.02
SPILL_CLOSED = 0.3

SIGNAL_AT, SIGNAL_TIME = 3.8, 0.2
LIFT_AT, LIFT_TIME = 4.0, 0.5
REVEAL_AT = 4.4
THINK_AT, THINK_PERIOD, THINK_LOOPS = 6.4, 2.4, 2
THINK_FADE = 0.4
THINK_FLOOR = 0.3
THINK_PEAK = 0.7
RESULT_AT, RESULT_TIME = 11.7, 0.7
RESULT_PEAK = 0.5
DIM_AT, DIM_TIME = 13.6, 0.5
LOWER_AT = 14.0
# The wave starts and ends this many rings beyond the outer and inner ring, so it enters and leaves unseen.
WAVE_LEAD = 1.5
WAVE_SPAN = RINGS - 1 + 2 * WAVE_LEAD
THINK_END = THINK_AT + THINK_PERIOD * THINK_LOOPS


def _ramp(t, start, duration):
    return min(1.0, max(0.0, (t - start) / duration))


def _ease(x):
    """Slow start, slow stop, no overshoot."""
    return x * x * (3 - 2 * x)


def _slide(t, start, duration):
    return _ease(_ramp(t, start, duration))


def _open(t):
    return _slide(t, LIFT_AT, LIFT_TIME) - _slide(t, LOWER_AT, LIFT_TIME)


def _slit(t):
    """Brightens as the signal, then gives its light to the lines while the lid is up."""
    signal = _slide(t, SIGNAL_AT, SIGNAL_TIME) - _slide(t, LIFT_AT + LIFT_TIME, LIFT_TIME)
    closed = 1.0 + (SLIT_SIGNAL - 1.0) * signal
    return closed + (SLIT_EMBER - closed) * _open(t)


def _wave(t):
    """(ring the wave sits on, its strength). Inward while thinking, one pass outward for the result."""
    if THINK_AT <= t < THINK_END:
        phase = ((t - THINK_AT) % THINK_PERIOD) / THINK_PERIOD
        edge = min(_ramp(t, THINK_AT, THINK_FADE), _ramp(THINK_END - t, 0.0, THINK_FADE))
        return -WAVE_LEAD + phase * WAVE_SPAN, THINK_PEAK * edge
    if RESULT_AT <= t < RESULT_AT + RESULT_TIME:
        phase = (t - RESULT_AT) / RESULT_TIME
        return RINGS - 1 + WAVE_LEAD - phase * WAVE_SPAN, RESULT_PEAK * math.sin(math.pi * phase)
    return 0.0, 0.0


def state(t):
    """Everything that moves, at second `t`."""
    wave, amp = _wave(t)
    thinking = _slide(t, THINK_AT, THINK_FADE) - _slide(t, RESULT_AT, RESULT_TIME)
    level = 1.0 - _slide(t, DIM_AT, DIM_TIME)
    floor = 1.0 - (1.0 - THINK_FLOOR) * thinking
    drawn = _ramp(t, REVEAL_AT, RING_DRAW + RING_STAGGER * (RINGS - 1))
    return {
        'lift': LIFT * _open(t),
        'slit': _slit(t),
        'reveal': max(0.0, t - REVEAL_AT),
        'level': level,
        'floor': floor,
        'wave': wave,
        'amp': amp,
        # Share of the warm light reaching the floor: a little from the closed slit, more from the lit lines.
        'spill': SPILL_CLOSED * _slit(t) * (1.0 - _open(t)) + drawn * level * floor * _open(t),
    }

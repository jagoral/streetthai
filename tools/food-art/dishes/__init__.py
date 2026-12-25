"""Dishes with a file of their own: draw(p, lo) returns the drawing, PAL holds the colours that only this dish has, the same in both themes."""
import more
from . import boat_noodles, khao_man_gai


def drawing(module):
    return lambda p, lo: module.draw({**p, **module.PAL}, lo)


more.MORE.update(mangai=drawing(khao_man_gai), boatpork=drawing(boat_noodles))

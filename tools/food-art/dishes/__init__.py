"""Dishes with a file of their own: draw(p, lo) returns the drawing, PAL holds the colours that only this dish has, the same in both themes."""
import more
from . import boat_noodles, hoi_tod, joke, khao_man_gai, rad_na, sticky_rice


def drawing(module):
    return lambda p, lo: module.draw({**p, **getattr(module, 'PAL', {})}, lo)


more.MORE.update(mangai=drawing(khao_man_gai), boatpork=drawing(boat_noodles), hoitod=drawing(hoi_tod), jok=drawing(joke), radna=drawing(rad_na), stickypacket=drawing(sticky_rice))

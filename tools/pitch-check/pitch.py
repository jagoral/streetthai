"""Does each one-syllable clip have the tone of its word? README.md says how to read the answer.

pitch.py <topic> [id...]   the draft clips of a Topic or Word Set, against the published ones
pitch.py --published       the published clips, each against all the others
pitch.py --lines <topic> [id...]   the pitch of every syllable of longer draft lines, to read by eye
"""
import concurrent.futures
import json
import subprocess
import sys
import urllib.request
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[2]
PACKS = ROOT / 'src/content/packs'
DRAFTS = ROOT / '.content-drafts'
CACHE = DRAFTS / 'pitch-check'
NOT_WORDS = {'thin-slice', 'tone-test'}

RATE = 16000
STEP = 160
WINDOW = 640
MIDDLE_PITCH = {'male': 112.0, 'female': 198.0}
SHAPE = {'mid': 'level or low', 'low': 'level or low', 'falling': 'falling', 'high': 'high', 'rising': 'rising'}
POINTS = 12


def lines_in(node, card=None):
    if isinstance(node, list):
        for part in node:
            yield from lines_in(part, card)
    elif isinstance(node, dict):
        card = node.get('id', card)
        for key, part in node.items():
            if key in MIDDLE_PITCH and isinstance(part, dict) and part.get('clip') and part.get('syllables'):
                yield card, key, part
            else:
                yield from lines_in(part, card)


def published_clips():
    rows = {}
    for path in sorted(PACKS.glob('*.json')):
        if path.stem in NOT_WORDS:
            continue
        for card, voice, line in lines_in(json.loads(path.read_text())):
            url = line['clip']['url']
            if len(line['syllables']) == 1 and url.startswith('http'):
                rows.setdefault(url, row(f'{path.stem}/{card}', voice, line, CACHE / url.rsplit('/', 1)[1]))
    CACHE.mkdir(parents=True, exist_ok=True)
    with concurrent.futures.ThreadPoolExecutor(12) as pool:
        list(pool.map(lambda pair: download(*pair), ((url, r['file']) for url, r in rows.items())))
    return list(rows.values())


def download(url, path):
    if path.exists():
        return
    request = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
    part = path.with_suffix('.part')
    part.write_bytes(urllib.request.urlopen(request, timeout=20).read())
    part.rename(path)


def draft_lines(topic, ids):
    pack = DRAFTS / topic / 'pack.json'
    if not pack.exists():
        sys.exit(f'{pack} is missing. Record the Topic with content:voice first.')
    found = [
        (card, voice, line, DRAFTS / topic / line['clip']['url'])
        for card, voice, line in lines_in(json.loads(pack.read_text()))
        if not line['clip']['url'].startswith('http') and (not ids or card in ids)
    ]
    absent = set(ids) - {card for card, *_ in found}
    if absent:
        sys.exit(f'No new clip in {pack} for: {", ".join(sorted(absent))}')
    return found


def row(name, voice, line, path):
    return {'name': f'{name} {voice}', 'voice': voice, 'thai': line['thai'], 'tone': line['syllables'][0]['tone'], 'file': path}


def samples(path):
    command = ['ffmpeg', '-v', 'error', '-i', str(path), '-ac', '1', '-ar', str(RATE), '-af', 'lowpass=900', '-f', 's16le', '-']
    return np.frombuffer(subprocess.run(command, capture_output=True, check=True).stdout, np.int16).astype(float)


def pitch_track(path, voice):
    """Semitones from the middle of the voice (YIN) and decibels below the loudest moment, every 10 ms."""
    sound, middle = samples(path), MIDDLE_PITCH[voice]
    low, high = int(RATE / (middle * 1.7)), int(RATE / (middle * 0.45))
    lags = np.arange(1, high + 1)
    pitch, loud = [], []
    for start in range(0, len(sound) - WINDOW - high, STEP):
        stretch = sound[start:start + WINDOW + high]
        window = stretch[:WINDOW]
        energy = np.cumsum(np.concatenate([[0], stretch**2]))
        difference = np.maximum(energy[WINDOW] + energy[lags + WINDOW] - energy[lags] - 2 * np.correlate(stretch, window, 'valid')[1:], 0)
        relative = difference * lags / np.maximum(np.cumsum(difference), 1)
        clear = np.flatnonzero(relative[low - 1:high] < 0.2)
        lag = None
        if len(clear):
            lag = low + int(clear[0])
            while lag < high and relative[lag] < relative[lag - 1]:
                lag += 1
        pitch.append(np.nan if lag is None else 12 * np.log2(RATE / lag / middle))
        loud.append(np.sqrt((window**2).mean()))
    if not loud:
        return np.array([]), np.array([])
    return np.array(pitch), 20 * np.log10(np.array(loud) / max(max(loud), 1e-6) + 1e-6)


def steady(pitch, usable):
    kept = usable.copy()
    for i in np.flatnonzero(usable):
        near = pitch[max(0, i - 4):i + 5]
        near = near[~np.isnan(near)]
        kept[i] = len(near) >= 4 and abs(pitch[i] - np.median(near)) <= 1.5
    return np.flatnonzero(kept)


def measure(clip):
    pitch, loud = pitch_track(clip['file'], clip['voice'])
    at = steady(pitch, ~np.isnan(pitch) & (loud > -11))
    if len(at) < 5:
        return None
    span = np.linspace(at[0], at[-1], POINTS)
    curve, fade = np.interp(span, at, pitch[at]), np.interp(span, np.arange(len(loud)), loud)
    length = (at[-1] - at[0]) * 10
    marks = [curve.min(), curve[-3:].mean() - curve.min(), curve[:4].max() - curve[-4:].mean()]
    return {'curve': curve, 'features': np.concatenate([curve, marks, fade[-4:] * 0.25, [length / 150]])}


def measure_all(clips):
    with concurrent.futures.ProcessPoolExecutor(6) as pool:
        return list(pool.map(measure, clips))


def chances(known, clip, measured):
    """How well a curve fits each shape, from the other words of the same voice (linear discriminant)."""
    others = [(SHAPE[c['tone']], m['features']) for c, m in known if m and c['voice'] == clip['voice'] and c['thai'] != clip['thai']]
    groups = {shape: np.array([f for s, f in others if s == shape]) for shape in dict.fromkeys(SHAPE.values())}
    groups = {shape: group for shape, group in groups.items() if len(group) > 2}
    spread = np.vstack([group - group.mean(0) for group in groups.values()])
    shared = spread.T @ spread / (len(spread) - len(groups))
    size = len(shared)
    inverse = np.linalg.inv(0.7 * shared + 0.3 * np.eye(size) * np.trace(shared) / size)
    away = {shape: measured['features'] - group.mean(0) for shape, group in groups.items()}
    score = {shape: -0.5 * gap @ inverse @ gap for shape, gap in away.items()}
    best = max(score.values())
    total = sum(np.exp(s - best) for s in score.values())
    return {shape: float(np.exp(s - best) / total) for shape, s in score.items()}


def report(clip, measured, chance):
    if chance is None:
        return f"UNMEASURED  {clip['name']}  {clip['thai']}  {clip['tone']}"
    heard = max(chance, key=chance.get)
    verdict = 'ok    ' if heard == SHAPE[clip['tone']] else 'LISTEN'
    curve = ' '.join(f'{p:.0f}' for p in measured['curve'])
    return f"{verdict}  {clip['name']}  {clip['thai']}  {clip['tone']}, sounds {heard} ({chance[heard]:.0%})  [{curve}]"


def judge(known, clips, measured):
    return [chances(known, clip, m) if m else None for clip, m in zip(clips, measured)]


def is_right(clip, chance):
    return max(chance, key=chance.get) == SHAPE[clip['tone']]


def check_published():
    clips = published_clips()
    measured = measure_all(clips)
    verdicts = judge(list(zip(clips, measured)), clips, measured)
    for clip, m, chance in zip(clips, measured, verdicts):
        if chance is None or not is_right(clip, chance):
            print(report(clip, m, chance))
    judged = [(clip, chance) for clip, chance in zip(clips, verdicts) if chance]
    print(f'{sum(is_right(*pair) for pair in judged)} of {len(judged)} measured clips have their tone, {len(clips) - len(judged)} unmeasured')


def check_drafts(topic, ids):
    clips = [row(card, voice, line, path) for card, voice, line, path in draft_lines(topic, ids) if len(line['syllables']) == 1]
    if not clips:
        sys.exit('No new one-syllable clip. Use --lines for longer lines.')
    known = published_clips()
    verdicts = judge(list(zip(known, measure_all(known))), clips, measured := measure_all(clips))
    for clip, m, chance in zip(clips, measured, verdicts):
        print(report(clip, m, chance))
    return all(chance and is_right(clip, chance) for clip, chance in zip(clips, verdicts))


def print_lines(topic, ids):
    for card, voice, line, path in draft_lines(topic, ids):
        timing = line['clip'].get('timing')
        if len(line['syllables']) == 1 or not timing:
            continue
        pitch, loud = pitch_track(path, voice)
        print(f"{card} {voice}  {line['thai']}")
        for syllable, start, end in zip(line['syllables'], timing['starts'], timing['ends']):
            inside = np.zeros(len(pitch), bool)
            inside[int(start * 100):int(end * 100)] = True
            at = steady(pitch, inside & ~np.isnan(pitch) & (loud > -26))
            curve = ' '.join(f'{p:.0f}' for p in np.interp(np.linspace(at[0], at[-1], 7), at, pitch[at])) if len(at) > 3 else 'no pitch'
            print(f"    {syllable['soundSpelling']}  {syllable['tone']}  [{curve}]")


def main(arguments):
    if arguments == ['--published']:
        check_published()
    elif arguments[:1] == ['--lines'] and len(arguments) > 1:
        print_lines(arguments[1], arguments[2:])
    elif arguments and not arguments[0].startswith('-'):
        sys.exit(0 if check_drafts(arguments[0], arguments[1:]) else 1)
    else:
        sys.exit(__doc__)


if __name__ == '__main__':
    main(sys.argv[1:])

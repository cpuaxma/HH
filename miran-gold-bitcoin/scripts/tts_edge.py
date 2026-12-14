"""Speak one line with edge-tts and save the audio plus word boundaries (OUT.json).
Usage: tts_edge.py VOICE RATE TEXT OUT.mp3"""
import asyncio, os, sys, json, certifi
if os.environ.get('EDGE_TTS_CA'):
    certifi.where = lambda: os.environ['EDGE_TTS_CA']
import edge_tts
async def main(voice, rate, text, out):
    try:
        c = edge_tts.Communicate(text, voice, rate=rate, proxy=os.environ.get('HTTPS_PROXY'), boundary='WordBoundary')
    except TypeError:
        c = edge_tts.Communicate(text, voice, rate=rate, proxy=os.environ.get('HTTPS_PROXY'))
    words = []
    with open(out, 'wb') as f:
        async for ch in c.stream():
            if ch['type'] == 'audio': f.write(ch['data'])
            elif ch['type'] == 'WordBoundary':
                words.append({'t': ch['offset']/1e7, 'd': ch['duration']/1e7, 'w': ch['text']})
    json.dump(words, open(out + '.json', 'w'), ensure_ascii=False)
asyncio.run(main(*sys.argv[1:5]))

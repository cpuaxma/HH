// SRT export, shared by the browser UI and the Node render script.
export function srtTime(s) {
  const ms = Math.round(s * 1000);
  const h = Math.floor(ms / 3600000), m = Math.floor((ms % 3600000) / 60000), sec = Math.floor((ms % 60000) / 1000), r = ms % 1000;
  const p = (n, w = 2) => String(n).padStart(w, '0');
  return `${p(h)}:${p(m)}:${p(sec)},${p(r, 3)}`;
}

export function buildSRT(config) {
  const colors = { sal: config.colors.sal, pepper: config.colors.pepper, crowd: config.colors.crowd, caption: config.colors.caption, title: config.colors.title };
  const cues = [...config.subtitles].sort((a, b) => a.start - b.start);
  return cues.map((c, i) => {
    let text = c.text;
    if (config.srtColorTags && colors[c.speaker]) text = `<font color="${colors[c.speaker]}">${text.replace(/\n/g, `</font>\n<font color="${colors[c.speaker]}">`)}</font>`;
    return `${i + 1}\n${srtTime(c.start)} --> ${srtTime(c.end)}\n${text}\n`;
  }).join('\n');
}

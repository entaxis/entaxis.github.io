// Search only the edition that supplied these links. Query text is always
// literal, including command options and punctuation in catalog paths.
export function makeSearch(rows) {
  const targets = rows.map(row => {
    const title = row.title.toLowerCase();
    const name = title.replace(/^entaxis /, '');
    const detail = [row.detail, row.keywords, row.kind].join(' ').toLowerCase();
    return { row, title, name, detail };
  });
  const starts = ['docs.html', 'examples.html', 'cli.html', 'catalog.html', 'learn.html'];
  const suggested = starts.map(href => rows.find(row => row.href === href)).filter(Boolean);
  return query => {
    const phrase = query.trim().toLowerCase().replace(/\s+/g, ' ');
    if (!phrase) return suggested;
    const words = phrase.split(' ');
    const hits = [];
    for (const { row, title, name, detail } of targets) {
      let score = phrase === name || phrase === title ? 100 : name.startsWith(phrase) ? 40 : 0;
      for (const word of words) {
        if (word === name) score += 12;
        else if (name.startsWith(word)) score += 8;
        else if (title.includes(word)) score += 5;
        else if (detail.includes(word)) score++;
        else { score = -1; break; }
      }
      if (score >= 0) hits.push({ row, score });
    }
    return hits.sort((a, b) => b.score - a.score).map(hit => hit.row);
  };
}

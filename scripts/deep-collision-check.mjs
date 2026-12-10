import { execSync } from 'child_process';
import fs from 'fs';

const TOKEN = execSync('gh auth token', { encoding: 'utf8' }).trim();

async function ghApi(path) {
  const res = await fetch(`https://api.github.com${path}`, {
    headers: {
      Authorization: `Bearer ${TOKEN}`,
      Accept: 'application/vnd.github+json',
      'User-Agent': 'morbile-collision-check',
    },
  });
  if (!res.ok) {
    throw new Error(`GitHub API ${res.status} for ${path}`);
  }
  return res.json();
}

async function mapLimit(items, limit, fn) {
  const results = new Array(items.length);
  let idx = 0;
  async function worker() {
    while (idx < items.length) {
      const i = idx++;
      results[i] = await fn(items[i], i);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}

async function main() {
  const report = {
    checkedAt: new Date().toISOString(),
    uniqueRepos: [],
    scannedSolidityRepos: 0,
    shortlist: [],
    inspected: {},
  };

  const repoSet = new Set();
  for (const q of ['refuel aevum', 'tUSD8 tQDAY']) {
    for (let page = 1; page <= 2; page++) {
      try {
        const res = await ghApi(`/search/code?q=${encodeURIComponent(q)}&per_page=100&page=${page}`);
        for (const item of res.items || []) {
          if (item.repository?.full_name) repoSet.add(item.repository.full_name);
        }
        if ((res.items || []).length < 100) break;
      } catch (e) {
        console.error('Search error for', q, page, e.message);
        break;
      }
    }
  }

  report.uniqueRepos = Array.from(repoSet);
  console.log('Unique repos from code searches:', report.uniqueRepos.length);

  await mapLimit(report.uniqueRepos, 10, async (fullName) => {
    try {
      const repoInfo = await ghApi(`/repos/${fullName}`);
      const branch = repoInfo.default_branch || 'main';
      const tree = await ghApi(`/repos/${fullName}/git/trees/${branch}?recursive=1`);
      const solFiles = (tree.tree || []).filter(
        (t) => t.type === 'blob' && t.path.endsWith('.sol') && !t.path.includes('node_modules') && !t.path.includes('lib/')
      );
      if (solFiles.length === 0) return;
      report.scannedSolidityRepos++;

      for (const sf of solFiles.slice(0, 15)) {
        const rawUrl = `https://raw.githubusercontent.com/${fullName}/${branch}/${sf.path}`;
        const code = await fetch(rawUrl).then((r) => (r.ok ? r.text() : ''));
        const hasAuth = /receiveWithAuthorization|transferWithAuthorization/.test(code);
        const hasNativeTransfer = /call\s*\{\s*value\s*:|\.transfer\s*\(/.test(code) && /msg\.value/.test(code);
        if (hasAuth && hasNativeTransfer) {
          report.shortlist.push({
            repo: fullName,
            file: sf.path,
            url: `https://github.com/${fullName}/blob/${branch}/${sf.path}`,
          });
        }
      }
    } catch {
      // skip inaccessible/empty repos
    }
  });

  for (const target of ['gasrescue/gasrescue-contracts', 'chase-manning/hype-fuel']) {
    try {
      const info = await ghApi(`/repos/${target}`);
      const branch = info.default_branch || 'main';
      const tree = await ghApi(`/repos/${target}/git/trees/${branch}?recursive=1`);
      const solPaths = (tree.tree || []).filter((t) => t.type === 'blob' && t.path.endsWith('.sol')).map((t) => t.path);
      const readme = await fetch(`https://raw.githubusercontent.com/${target}/${branch}/README.md`).then((r) => (r.ok ? r.text() : ''));
      report.inspected[target] = {
        description: info.description,
        pushed_at: info.pushed_at,
        solFiles: solPaths,
        readmeExcerpt: readme.slice(0, 1200),
      };
    } catch (e) {
      report.inspected[target] = { error: e.message };
    }
  }

  fs.writeFileSync('deep-collision-2026-12-10.json', JSON.stringify(report, null, 2));
  console.log('Scanned Solidity repos:', report.scannedSolidityRepos);
  console.log('Shortlist:', JSON.stringify(report.shortlist));
  console.log('Inspected:', Object.keys(report.inspected));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

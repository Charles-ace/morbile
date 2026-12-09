import fs from 'fs';

async function main() {
  const queries = [
    'tUSD8 tQDAY',
    'refuel aevum',
    'gas aevum',
    'EIP-3009 gas',
    'aevum-starter-kit',
  ];

  const ghResults = {};
  for (const q of queries) {
    const r = await fetch(`https://api.github.com/search/repositories?q=${encodeURIComponent(q)}&per_page=10`, {
      headers: { 'User-Agent': 'Morbile-Audit/1.0' },
    }).then(x => x.json());
    ghResults[q] = {
      total_count: r.total_count ?? 0,
      items: (r.items || []).map(i => ({
        full_name: i.full_name,
        url: i.html_url,
        description: i.description,
        pushed_at: i.pushed_at,
      })),
    };
  }

  // Also search GitHub code for tUSD8 + tQDAY or receiveWithAuthorization + aevum
  const codeQueries = ['tUSD8 tQDAY', 'refuel aevum', '44005 receiveWithAuthorization'];
  const ghCodeResults = {};
  for (const q of codeQueries) {
    const r = await fetch(`https://api.github.com/search/code?q=${encodeURIComponent(q)}&per_page=5`, {
      headers: { 'User-Agent': 'Morbile-Audit/1.0' },
    }).then(x => x.json());
    ghCodeResults[q] = {
      total_count: r.total_count ?? null,
      message: r.message || null,
      items: (r.items || []).map(i => ({
        repo: i.repository?.full_name,
        path: i.path,
        url: i.html_url,
      })),
    };
  }

  const out = {
    checkedAt: new Date().toISOString(),
    ghResults,
    ghCodeResults,
  };
  fs.writeFileSync('collision-check-2026-12-09.json', JSON.stringify(out, null, 2));
  console.log(JSON.stringify(out, null, 2));
}

main().catch(console.error);

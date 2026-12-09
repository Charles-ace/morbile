import fs from 'fs';

const EXPLORER = 'https://explorer-test.qday.info';
const KEYWORDS = [
  'refuel', 'gas', 'topup', 'swap', 'relay', 'sponsor',
  'receivewithauthorization', 'paymaster', 'poison', 'validafter',
  'cancelauthorization', 'transferwithauthorization', 'entrypoint', 'permit'
];

async function fetchJson(url) {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'Refuel-Gate1-Probe/1.0' }
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} for ${url}`);
  }
  return res.json();
}

async function listAllSmartContracts() {
  const items = [];
  let url = `${EXPLORER}/api/v2/smart-contracts`;
  let page = 0;
  while (url && page < 20) {
    page++;
    const data = await fetchJson(url);
    if (Array.isArray(data.items)) {
      items.push(...data.items);
    }
    if (data.next_page_params) {
      const params = new URLSearchParams();
      for (const [k, v] of Object.entries(data.next_page_params)) {
        params.set(k, String(v));
      }
      url = `${EXPLORER}/api/v2/smart-contracts?${params.toString()}`;
    } else {
      url = null;
    }
  }
  return items;
}

async function getMethods(addr) {
  const [readRes, writeRes] = await Promise.all([
    fetchJson(`${EXPLORER}/api/v2/smart-contracts/${addr}/methods-read`).catch(() => []),
    fetchJson(`${EXPLORER}/api/v2/smart-contracts/${addr}/methods-write`).catch(() => []),
  ]);
  const readMethods = Array.isArray(readRes) ? readRes : (readRes.items || []);
  const writeMethods = Array.isArray(writeRes) ? writeRes : (writeRes.items || []);
  return { readMethods, writeMethods };
}

async function main() {
  console.log('Fetching verified smart contracts from Blockscout...');
  const contracts = await listAllSmartContracts();
  console.log(`OBSERVED: ${contracts.length} verified smart contracts found on Blockscout.`);

  const results = [];
  const matches = [];

  for (const c of contracts) {
    const addr = c.address?.hash;
    const name = c.address?.name || c.name || 'Unknown';
    if (!addr) continue;

    const { readMethods, writeMethods } = await getMethods(addr);
    const readNames = readMethods.map(m => m.name).filter(Boolean);
    const writeNames = writeMethods.map(m => m.name).filter(Boolean);
    const allNames = [...readNames, ...writeNames];

    const haystack = `${name} ${allNames.join(' ')}`.toLowerCase();
    const matchedKeywords = KEYWORDS.filter(kw => haystack.includes(kw));

    const entry = {
      address: addr,
      name,
      compiler: c.compiler_version,
      readMethods: readNames,
      writeMethods: writeNames,
      matchedKeywords,
    };
    results.push(entry);

    if (matchedKeywords.length > 0) {
      matches.push(entry);
    }
  }

  // Also search Blockscout /api/v2/search for key terms in case unverified/named addresses exist
  const searchHits = {};
  for (const q of ['refuel', 'paymaster', 'topup', 'sponsor', 'relay']) {
    try {
      const s = await fetchJson(`${EXPLORER}/api/v2/search?q=${encodeURIComponent(q)}`);
      searchHits[q] = (s.items || []).map(i => ({
        type: i.type,
        name: i.name,
        address: i.address_hash || i.address,
      }));
    } catch (e) {
      searchHits[q] = { error: e.message };
    }
  }

  const out = {
    totalVerifiedContracts: contracts.length,
    matchedContractsCount: matches.length,
    matches,
    searchHits,
    allContracts: results,
  };

  fs.writeFileSync('g1b-sweep-results.json', JSON.stringify(out, null, 2));
  console.log(`\nMatched ${matches.length} contracts with keywords:`);
  for (const m of matches) {
    console.log(`- ${m.name} (${m.address}) [${m.matchedKeywords.join(', ')}]`);
    console.log(`  read: ${m.readMethods.join(', ')}`);
    console.log(`  write: ${m.writeMethods.join(', ')}`);
  }
  console.log('\nSearch hits:', JSON.stringify(searchHits, null, 2));
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});

import solc from 'solc';
import fs from 'fs';

const source = fs.readFileSync('ProbeReceiver.sol', 'utf8');

const standardInput = {
  language: 'Solidity',
  sources: {
    'ProbeReceiver.sol': {
      content: source,
    },
  },
  settings: {
    evmVersion: 'shanghai',
    optimizer: {
      enabled: true,
      runs: 200,
    },
    outputSelection: {
      '*': {
        '*': ['abi', 'evm.bytecode.object'],
      },
    },
  },
};

const output = JSON.parse(solc.compile(JSON.stringify(standardInput)));

if (output.errors) {
  const fatal = output.errors.filter(e => e.severity === 'error');
  for (const e of output.errors) {
    console.error(e.formattedMessage);
  }
  if (fatal.length > 0) process.exit(1);
}

const contract = output.contracts['ProbeReceiver.sol']['ProbeReceiver'];
fs.writeFileSync('ProbeReceiver.json', JSON.stringify({
  compilerVersion: solc.version(),
  standardInput,
  abi: contract.abi,
  bytecode: '0x' + contract.evm.bytecode.object,
}, null, 2));

console.log('Compiled ProbeReceiver.sol with solc', solc.version());

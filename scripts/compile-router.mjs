import solc from 'solc';
import fs from 'fs';
import path from 'path';

const source = fs.readFileSync('contracts/RefuelRouter.sol', 'utf8');

const standardInput = {
  language: 'Solidity',
  sources: {
    'contracts/RefuelRouter.sol': {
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
        '*': ['abi', 'evm.bytecode.object', 'evm.deployedBytecode.object'],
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

const contract = output.contracts['contracts/RefuelRouter.sol']['RefuelRouter'];
fs.mkdirSync('artifacts', { recursive: true });
fs.writeFileSync('artifacts/RefuelRouter.json', JSON.stringify({
  compilerVersion: solc.version(),
  standardInput,
  abi: contract.abi,
  bytecode: '0x' + contract.evm.bytecode.object,
  deployedBytecode: '0x' + contract.evm.deployedBytecode.object,
}, null, 2));

console.log('Compiled RefuelRouter.sol with solc', solc.version());
console.log('Bytecode size (bytes):', contract.evm.deployedBytecode.object.length / 2);

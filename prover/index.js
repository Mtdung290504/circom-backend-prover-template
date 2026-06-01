import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { resolveCircuitPath, colors } from './src/utils.js';
import { compileCircuit } from './src/compiler.js';
import { ensurePtau } from './src/ptau.js';
import { usePlonk } from './src/schemes/plonk.js';
import { useGroth16 } from './src/schemes/groth16.js';

const __filename = fileURLToPath(import.meta.url);

/**
 * Main function routing the ZK-SNARK pipeline
 *
 * @param {string} inputCircuitDir - Circuit directory from CLI
 * @param {'plonk' | 'groth16'} protocol - 'plonk' (default) or 'groth16'
 */
export default async function generateProof(inputCircuitDir, protocol = 'plonk') {
	const startTime = Date.now();
	try {
		const circuitDir = resolveCircuitPath(inputCircuitDir);
		console.log(`> [System] Circuit directory: ${circuitDir}`);

		if (!fs.existsSync(circuitDir))
			throw new Error(`Circuit directory not found: ${circuitDir}`);

		const outputDir = path.join(circuitDir, 'output');
		if (!fs.existsSync(outputDir)) {
			fs.mkdirSync(outputDir, { recursive: true });
		}
		// Note: Don't delete outputDir or zkey files to preserve Phase 2 cache.
		console.log(`> [System] Output directory: ${outputDir}`);

		// 2. Compile Circom circuit and get actual constraint count
		const { circuitName, constraintPower, r1csPath, wasmPath } = await compileCircuit(
			circuitDir,
			outputDir,
		);

		// 3. Download / Prepare Common Reference String (Powers of Tau) for actual constraints
		const ptauFile = await ensurePtau(constraintPower);

		// 4. Route to Protocol Setup & Prove
		if (protocol === 'plonk') {
			await usePlonk(circuitDir, outputDir, circuitName, r1csPath, wasmPath, ptauFile);
		} else if (protocol === 'groth16') {
			await useGroth16(circuitDir, outputDir, circuitName, r1csPath, wasmPath, ptauFile);
		} else {
			throw new Error(`Mismatched protocol: ${protocol}. Select 'plonk' or 'groth16'.`);
		}

		const duration = ((Date.now() - startTime) / 1000).toFixed(2);
		console.log(`\n${colors.green}> [SUCCESSFULLY]${colors.reset}`);
		console.log(`  - Protocol: ${protocol.toUpperCase()}`);
		console.log(`  - Duration: ${duration}s`);
		console.log(`  - Outputs at ${circuitDir}:`);
		console.log(`    + ${protocol}/proof.json`);
		console.log(`    + ${protocol}/public.json`);
		console.log(`    + ${protocol}/verification_key.json`);

		return true;
	} catch (err) {
		console.error(`\n${colors.red}> FAILED${colors.reset}`);
		console.error(`${colors.red}> Error: ${err}${colors.reset}`);
		return false;
	}
}

const isCLI =
	process.argv[1] &&
	(path.resolve(process.argv[1]).toLowerCase() === __filename.toLowerCase() ||
		path.resolve(process.argv[1]).toLowerCase() === path.dirname(__filename).toLowerCase());

if (isCLI) {
	const inputPath = process.argv[2];
	const protocolArg = process.argv[3] || 'plonk';

	if (!inputPath) {
		console.error('> [Usage Error] Please provide circuit directory path');
		console.error('> [Example] node ./index.js ./circuits/zkm plonk');
		console.error('> [Example] node ./index.js ./circuits/zkm groth16');
		process.exit(1);
	}

	// @ts-ignore: Not important
	generateProof(inputPath, protocolArg.toLowerCase()).then((success) => {
		process.exit(success ? 0 : 1);
	});
}

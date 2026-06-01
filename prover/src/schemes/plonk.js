import fs from 'fs';
import path from 'path';
import { validateInput } from '../utils.js';
import * as snarkjs from 'snarkjs';

/**
 * Using PLONK Proving System to generate proof
 *
 * @param {string} circuitDir
 * @param {string} outputDir
 * @param {string} circuitName
 * @param {string} r1csPath
 * @param {string} wasmPath
 * @param {string} ptauFile
 */
export async function usePlonk(circuitDir, outputDir, circuitName, r1csPath, wasmPath, ptauFile) {
	console.log('\n--> [Step 3 - PLONK] Setting up PLONK proving system...');

	const schemeDir = path.join(outputDir, 'plonk');
	if (!fs.existsSync(schemeDir)) fs.mkdirSync(schemeDir, { recursive: true });

	const zkeyFinal = path.join(schemeDir, `${circuitName}_final.zkey`);
	const vkey = path.join(schemeDir, `verification_key.json`);
	const witness = path.join(outputDir, `witness.wtns`);
	const proof = path.join(schemeDir, `proof.json`);
	const pub = path.join(schemeDir, `public.json`);
	const inputFile = path.resolve(circuitDir, 'input.json');
	validateInput(inputFile);

	// PLONK uses universal setup, so it doesn't need circuit-specific phase 2 contribution.
	// However it still creates zkey file combining r1cs and ptau. If zkey already exists, skip it.
	if (fs.existsSync(zkeyFinal) && fs.existsSync(vkey)) {
		console.log('> [Info] PLONK keys (zkey) already set up, skipping setup step');
	} else {
		console.log('\n> [PLONK] Setup: Generating circuit zkey from universal setup');
		await snarkjs.plonk.setup(r1csPath, ptauFile, zkeyFinal);
		console.log(`  ✓ Generated zkey: ${path.basename(zkeyFinal)}`);

		console.log('\n> [PLONK] Exporting verification key');
		const vKeyData = await snarkjs.zKey.exportVerificationKey(zkeyFinal);
		fs.writeFileSync(vkey, JSON.stringify(vKeyData, null, 2));
		console.log(`  ✓ Exported verification key: ${path.basename(vkey)}`);
	}

	console.log('\n> [PLONK] Generating witness (Computing signal values)');
	const inputData = JSON.parse(fs.readFileSync(inputFile, 'utf8'));
	await snarkjs.wtns.calculate(inputData, wasmPath, witness);
	console.log(`  ✓ Generated witness: ${path.basename(witness)}`);

	console.log('\n> [PLONK] Generating proof');
	const { proof: proofData, publicSignals } = await snarkjs.plonk.prove(zkeyFinal, witness);
	fs.writeFileSync(proof, JSON.stringify(proofData, null, 2));
	fs.writeFileSync(pub, JSON.stringify(publicSignals, null, 2));
	console.log(`  ✓ Generated proof: ${path.basename(proof)}`);
	console.log(`  ✓ Generated public signals: ${path.basename(pub)}`);

	console.log('\n> [PLONK] Cleaning up temporary files...');
	if (fs.existsSync(witness)) {
		fs.unlinkSync(witness);
		console.log(`  ✓ Deleted: ${path.basename(witness)}`);
	}
}

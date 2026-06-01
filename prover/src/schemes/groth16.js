import fs from 'fs';
import path from 'path';
import { validateInput } from '../utils.js';
import * as snarkjs from 'snarkjs';

/**
 * Using Groth16 Proving System to generate proof
 *
 * @param {string} circuitDir
 * @param {string} outputDir
 * @param {string} circuitName
 * @param {string} r1csPath
 * @param {string} wasmPath
 * @param {string} ptauFile
 */
export async function useGroth16(circuitDir, outputDir, circuitName, r1csPath, wasmPath, ptauFile) {
	console.log('\n--> [Step 3 - GROTH16] Setting up Groth16 proving system...');

	const schemeDir = path.join(outputDir, 'groth16');
	if (!fs.existsSync(schemeDir)) fs.mkdirSync(schemeDir, { recursive: true });

	const zkey0 = path.join(schemeDir, `${circuitName}_0000.zkey`);
	const zkeyFinal = path.join(schemeDir, `${circuitName}_final.zkey`);
	const vkey = path.join(schemeDir, `verification_key.json`);
	const witness = path.join(outputDir, `witness.wtns`);
	const proof = path.join(schemeDir, `proof.json`);
	const pub = path.join(schemeDir, `public.json`);
	const inputFile = path.resolve(circuitDir, 'input.json');
	validateInput(inputFile);

	// Check if Groth16 phase 2 (zkey) already exists
	// If already created, skip re-creating zkey to save execution time
	if (fs.existsSync(zkeyFinal) && fs.existsSync(vkey)) {
		console.log('> [Info] Groth16 Phase 2 (zkey) already created, skipping setup step');
	} else {
		console.log('\n> [Groth16] Setup Phase 2: Generating circuit-specific keys (zkey)');
		await snarkjs.zKey.newZKey(r1csPath, ptauFile, zkey0);
		console.log(`  ✓ Generated initial zkey: ${path.basename(zkey0)}`);

		console.log('\n> [Groth16] Contributing entropy to zkey');
		await snarkjs.zKey.contribute(zkey0, zkeyFinal, 'MTD-22NS-29054', '29054');
		console.log(`  ✓ Finalized zkey with entropy: ${path.basename(zkeyFinal)}`);

		console.log('\n> [Groth16] Exporting verification key');
		const vKeyData = await snarkjs.zKey.exportVerificationKey(zkeyFinal);
		fs.writeFileSync(vkey, JSON.stringify(vKeyData, null, 2));
		console.log(`  ✓ Exported verification key: ${path.basename(vkey)}`);
	}

	console.log('\n> [Groth16] Generating witness (Computing signal values)');
	const inputData = JSON.parse(fs.readFileSync(inputFile, 'utf8'));
	await snarkjs.wtns.calculate(inputData, wasmPath, witness);
	console.log(`  ✓ Generated witness: ${path.basename(witness)}`);

	console.log('\n> [Groth16] Generating proof');
	const { proof: proofData, publicSignals } = await snarkjs.groth16.prove(zkeyFinal, witness);
	fs.writeFileSync(proof, JSON.stringify(proofData, null, 2));
	fs.writeFileSync(pub, JSON.stringify(publicSignals, null, 2));
	console.log(`  ✓ Generated proof: ${path.basename(proof)}`);
	console.log(`  ✓ Generated public signals: ${path.basename(pub)}`);

	console.log('\n> [Groth16] Cleaning up temporary files...');
	[zkey0, witness].forEach((file) => {
		if (fs.existsSync(file)) {
			fs.unlinkSync(file);
			console.log(`  ✓ Deleted: ${path.basename(file)}`);
		}
	});
}

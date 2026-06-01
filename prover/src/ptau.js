import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/**
 * Download the ptau file from Hermez if it doesn't already exist.
 *
 * @param {number} power
 * @param {string} ptauDir
 * @returns {Promise<string|null>}
 */
async function downloadHermezPtau(power, ptauDir) {
	const fileName = `powersOfTau28_hez_final_${power.toString().padStart(2, '0')}.ptau`;
	const ptauFile = path.join(ptauDir, fileName);

	if (fs.existsSync(ptauFile)) {
		console.log(`> [Info] Hermez ptau file already exists (2^${power})`);
		return ptauFile;
	}

	const url = `https://storage.googleapis.com/zkevm/ptau/${fileName}`;
	console.log(`> [Info] Downloading Hermez ptau file for 2^${power} constraints...`);
	console.log(`> [Info] URL: ${url}`);

	// File tạm, xoá nếu download thất bại giữa chừng
	const tmpFile = ptauFile + '.tmp';

	try {
		const res = await fetch(url);
		if (!res.ok) throw new Error(`HTTP ${res.status} ${res.statusText}`);
		if (!res.body) throw new Error('No response body');

		// Hiện progress nếu server trả về Content-Length
		const total = parseInt(res.headers.get('content-length') ?? '0', 10);
		let downloaded = 0;
		let lastLoggedMB = 0;

		const fileStream = fs.createWriteStream(tmpFile);

		// Pipe ReadableStream (Web API) → fs.WriteStream
		const reader = res.body.getReader();
		await new Promise((resolve, reject) => {
			const pump = async () => {
				try {
					while (true) {
						const { done, value } = await reader.read();
						if (done) {
							fileStream.end();
							break;
						}

						fileStream.write(value);
						downloaded += value.byteLength;

						// Log mỗi 50MB để không spam console
						const currentMB = Math.floor(downloaded / (1024 * 1024));
						if (currentMB - lastLoggedMB >= 50) {
							lastLoggedMB = currentMB;
							const progress = total
								? ` (${((downloaded / total) * 100).toFixed(1)}%)`
								: '';
							console.log(`  ... ${currentMB} MB${progress}`);
						}
					}
					resolve(true);
				} catch (err) {
					reject(err);
				}
			};
			fileStream.on('error', reject);
			pump();
		});

		// Rename tmp -> final chỉ khi download hoàn tất
		fs.renameSync(tmpFile, ptauFile);

		const fileSize = (fs.statSync(ptauFile).size / (1024 * 1024)).toFixed(2);
		console.log(`> [Success] Downloaded ptau file (${fileSize} MB)`);
		return ptauFile;
	} catch (error) {
		// Dọn file tmp nếu có lỗi
		if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
		console.warn(`> [Warning] Failed to download Hermez ptau:`, error);
		return null;
	}
}

/**
 * @param {number} power
 */
export async function ensurePtau(power) {
	console.log(`\n> [Step 2] Preparing Powers of Tau setup (2^${power})...`);

	const ptauDir = path.join(__dirname, '..', 'powers_of_tau');
	if (!fs.existsSync(ptauDir)) fs.mkdirSync(ptauDir, { recursive: true });

	const ptauFile = await downloadHermezPtau(power, ptauDir);
	if (!ptauFile) throw new Error('Failed to download ptau file');

	return ptauFile;
}

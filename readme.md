# ZK Proving System Template for Node.js Backend

A fast, beginner-friendly Zero-Knowledge Proof proving system template for **Node.js** using **Circom** and **SnarkJS**. This template helps you compile circuits and generate ZK proofs (PLONK / Groth16) quickly with zero configuration.

**Why use this template?**

- **Quick Backend Integration**: Run and generate ZK proofs directly inside your Node.js applications or backend APIs.
- **No Setup Hassle**: Save configuration time, just write your circuit logic and run.
- **Ready-to-use Prover**: Built-in support for PLONK and Groth16 proving schemes.
- **Automated Workflow**: Automatically compiles circuits, downloads/caches Powers of Tau (PTAU) files, and estimates constraints.

---

## Quick Start

### 1. Prerequisites

You need the following tools installed:

#### Node.js & npm

```bash
# Check if installed
node --version
npm --version

# Output should be something like:
# v18.0.0 (Node)
# 9.0.0 (npm)
```

#### Circom Compiler

```bash
# Check if installed
circom --version

# Expected output:
# circom compiler 2.2.2
```

Download & Install: [https://docs.circom.io/](https://docs.circom.io/getting-started/installation/)

#### Install Dependencies

```bash
npm install
```

---

## Project Structure

```
circom-backend-prover-template/
├── circuits/              # Your Circom circuits (Optional folder - you can place your circuits anywhere)
│   └── sudoku/
│       ├── index.circom  # Main circuit file
│       ├── input.json    # Input signals for proving
│       └── output/       # Compiled outputs (auto-generated)
│
├── prover/               # Proving backend
│   ├── index.js         # Main entry point
│   └── src/
│       ├── compiler.js  # Circom compilation logic
│       ├── ptau.js      # Powers of Tau management
│       └── schemes/
│           ├── plonk.js     # PLONK proving scheme
│           └── groth16.js   # Groth16 proving scheme
│
└── powers_of_tau/        # Ceremony files (auto-downloaded)
    └── powersOfTau28_hez_final_*.ptau
```

---

## Circuit Writing Rules

1. **Folder Location**: Place your circuit **anywhere you want**
2. **File Name**: Main circuit file MUST be named `index.circom`
3. **Input File**: Add `input.json` in the same folder as `index.circom`
4. **Imports**: Any imported files are automatically detected - changes trigger recompilation

Example structures (all work):

```
circuits/my_circuit/              ← Option 1: Standard
├── index.circom
├── input.json
└── output/

/home/user/zk_project/circuit/    ← Option 2: Anywhere
├── index.circom
├── input.json
└── output/

C:\ZKP\my_circuit\               ← Option 3: Windows path
├── index.circom
├── input.json
└── output/
```

---

## Running the Prover

### Step 1: Add Input Signals

Create `input.json` in your circuit folder with your test inputs:

```json
{
    "signal_name_1": value1,
    "signal_name_2": value2
}
```

### Step 2: Run the Prover

```bash
# Using PLONK (default)
node ./prover /path/to/circuit

# Using Groth16
node ./prover /path/to/circuit groth16
```

Examples:

```bash
node ./prover ./circuits/sudoku plonk
node ./prover ../my_circuit groth16
node ./prover C:\ZKP\my_circuit plonk
```

### Step 3: Check Outputs

Proofs are saved in: `/path/to/circuit/output/<scheme>/`

**PLONK outputs:**

```
/path/to/circuit/output/plonk/
├── index_final.zkey              # Proving key
├── verification_key.json         # Verification key
├── proof.json                    # Generated proof
└── public.json                   # Public signals
```

**Groth16 outputs:**

```
/path/to/circuit/output/groth16/
├── index_final.zkey              # Proving key
├── verification_key.json         # Verification key
├── proof.json                    # Generated proof
└── public.json                   # Public signals
```

---

## How It Works

### Automatic System Setup

**Powers of Tau (PTAU) Download:**

- On first run, system automatically downloads the required `.ptau` ceremony file
- Size depends on circuit complexity (10MB - 1GB)
- Cached in `powers_of_tau/` for future runs
- No manual download needed

**Constraint Estimation:**

- System reads compiled R1CS file to get exact constraint count
- Automatically selects optimal PTAU file (Power of Tau 2^n)
- Minimal overhead - usually <= 2^n where n = smallest power covering constraints

**Compilation Caching:**

- Compiled files and setup keys are cached inside the circuit's `output/` folder to optimize performance and save time.
- If you change your circuit logic, the system automatically detects the changes and compiles again.
- If you want to force a complete re-compilation, simply delete the `output/` folder.

⚠️ **Note on PLONK Setup:** PLONK constraint estimation is not guaranteed to be 100% accurate in all environments. On rare occasions, it can cause a silent error where the setup process hangs/gets stuck for a long time. This is an unavoidable limitation of the underlying `snarkjs` tool. There is currently no fix, but it happens very rarely. If you experience this issue, switch to using `groth16` instead.

---

## API Reference

### Command Line

```bash
node ./prover <circuit-directory> [scheme]

# Examples:
node ./prover ./circuits/sudoku
node ./prover ./circuits/sudoku plonk
node ./prover ./circuits/sudoku groth16
```

**Parameters:**

- `<circuit-directory>`: Path to circuit folder (relative or absolute)
- `[scheme]`: `plonk` (default) or `groth16`

**Return Codes:**

- `0` - Success
- `1` - Failure (check console output)

### Node.js Code Import

You can also import the prover directly into your Node.js backend application:

```javascript
import generateProof from './prover/index.js';

// Inside an async function:
const success = await generateProof('./circuits/sudoku', 'plonk');
if (success) {
	console.log('Proof generated successfully!');
} else {
	console.log('Failed to generate proof.');
}
```

**Parameters:**

- `inputCircuitDir` (string): Path to your circuit folder.
- `protocol` (string): `'plonk'` (default) or `'groth16'`.

**Returns:**

- A `Promise<boolean>` that resolves to `true` on success and `false` on failure.

---

## License

ISC

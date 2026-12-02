/**
 * sdk-status.ts - pre-deploy QoreChain SDK status check.
 *
 * Derives the deployer unified account with @qorechain/sdk, checks that its
 * ML-DSA-87 key is registered, and reports the live EVM authorisation window
 * before running a deploy script. Read-only: it sends no transaction.
 */
import { deriveUnifiedAccount, fetchPqcStatus, isRegisteredPqcKey } from "@qorechain/sdk";
import { evmWindowStatus } from "@qorechain/evm";

const REST = process.env.QORE_REST_URL ?? "https://api-testnet.qore.host";

async function main(): Promise<void> {
  const mnemonic = process.env.QORE_MNEMONIC?.trim();
  const cosmosAddress = process.env.QORE_COSMOS_ADDRESS?.trim();
  if (!mnemonic && !cosmosAddress) {
    throw new Error("Set QORE_MNEMONIC or QORE_COSMOS_ADDRESS in .env before running sdk:status");
  }

  const account = mnemonic ? await deriveUnifiedAccount(mnemonic, 0) : undefined;
  const address = account?.cosmos ?? cosmosAddress!;
  console.log(`account: ${account ? `${account.evm} (${address})` : address}`);

  const pqc = await fetchPqcStatus({ rest: REST, address });
  const registered = account ? pqc.registered && isRegisteredPqcKey(pqc, account.pqc.publicKey) : pqc.registered;
  console.log(`ML-DSA-87 key: ${registered ? "registered" : "not registered for this account"}`);

  const window = await evmWindowStatus({ rest: REST, address });
  if (!window.found) {
    console.log("EVM window: none");
  } else {
    console.log(
      `EVM window: ${window.live ? "live" : "not usable"}; ${window.remainingBlocks} blocks, ${window.remainingTxs} txs, ${window.remainingValue} uqor left`,
    );
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});

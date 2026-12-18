# CashPay

**Social Internet Money.** Send, receive and manage digital dollars as easily as using the social internet.

CashPay is a stablecoin payments app that runs on **Tempo mainnet**. You can pay a **username**, an **email address**, an **X handle** or a **wallet address**. The person you pay does not need a crypto wallet or any blockchain knowledge: they sign in with an account they already use, a wallet is created for them automatically, and the money is theirs. If a payment is never claimed, it returns to the sender.

- Live app: https://www.cashpayt.xyz
- X: [@CashPay_](https://x.com/CashPay_)
- Security policy: [SECURITY.md](SECURITY.md)

**Status:** live on Tempo mainnet and used with real funds. The codebase has not been independently audited. See [Security and privacy](#security-and-privacy) and [Limitations and current scope](#limitations-and-current-scope).

## The problem

Paying someone online still means asking for bank details or a long wallet address, and if the other person has never used crypto, you cannot pay them at all. Wallet setup, addresses and network fees keep most people out of digital money.

CashPay removes those barriers. You pay an identity people already have (a username, an email or an X handle) and CashPay takes care of wallet creation, claiming and refunds.

## Key features

- **Simple sign-in.** Sign in with Google, email or X. A wallet is created for you automatically.
- **Send and receive stablecoins.** Pay in USDT, USDC, OUSD or pathUSD, with an optional message and a Max button.
- **Pay by username, email, X handle or wallet address.**
- **Claim links for new recipients.** People who are not on CashPay yet receive a link, sign in, and the money is sent to their new wallet.
- **Escrow with expiry and refunds.** Payments that are not claimed within 15 days can be returned to the sender.
- **Bulk Send.** Pay up to 20 recipients in one transaction, with one signature and one network fee.
- **Tips.** Tip CashPay users and X handles. If an X account is linked to a CashPay profile, the tip goes straight to that wallet.
- **Wallet page.** Balances for each stablecoin, your receive address, and a history that includes deposits sent from other wallets.
- **Receipts and notifications** for sent, received and claimed payments.
- **Optional fingerprint lock (passkey)** for opening the app and confirming payments.
- **Six interface languages:** English, Chinese, French, Arabic, Hindi and Hausa.

## Wallet experience

CashPay is designed to make digital money accessible to everyone, including people who have never used a crypto wallet.

Instead of asking users to connect an external wallet, CashPay provides an embedded wallet experience powered by [Privy](https://www.privy.io). Users sign in with Google, email or X, and their wallet is created and managed through Privy. They do not need to install a wallet app, manage connections or understand blockchain onboarding. CashPay never sees users' private keys.

This approach also supports CashPay's integrated payment experience, including Bulk Send, which relies on the embedded wallet infrastructure. Users can still receive money from any wallet by sharing their CashPay wallet address, and can send to any wallet address.

The goal is simple: make sending and receiving digital money feel as easy as using the social internet.

## Network and tokens

- **Network:** Tempo mainnet, chain id 4217. Default RPC: https://rpc.tempo.xyz. Explorer: https://explore.mainnet.tempo.xyz.
- **Supported stablecoins:** USDT, USDC, OUSD and pathUSD. They are TIP-20 tokens with 6 decimals, and their configuration lives in `lib/tokens.ts`.
- **Network fees** are paid in the stablecoin being sent, so users do not need a separate gas token. Payments are Tempo transactions (type `0x76`).

## How it works

1. **Sign in.** Users sign in through Privy with Google, email or X. An embedded wallet is created for them.
2. **Choose a recipient and a stablecoin.** The recipient can be a CashPay username, an email address, an X handle or a wallet address.
3. **Confirm and send.** The payment is signed by the user's wallet and sent as a Tempo transaction. If the fingerprint lock is on, the app asks for it first.
4. **Server verification.** The server reads the transaction receipt and checks the token transfer (token, sender, recipient and amount) before a payment is marked confirmed.
5. **Recipient experience.**
   - A registered CashPay user, or an X account linked to a CashPay profile, receives the money directly in their wallet.
   - A new person receives a claim link by email or through an X handle. They sign in, the server checks that their verified identity matches the recipient, and the funds are sent to their new wallet.
6. **Expiry.** If a payment is not claimed within 15 days, it can be returned to the sender.

## Bulk Send

Bulk Send pays up to **20 recipients in one Tempo transaction**, with one signature and one network fee.

- Recipients can be wallet addresses, emails, X handles or CashPay usernames in the same batch, each with its own amount and note.
- Every row is checked before sending: malformed addresses or emails, missing amounts, duplicates and your own address are rejected, and the total is compared with your balance.
- After the transaction is sent, the server verifies its receipt and records each recipient as a separate payment. Email and X recipients receive claim links.
- Bulk Send is signed with the CashPay embedded wallet.

